/**
 * Réplique E-Phy locale et recherche produit hors ligne (E-10).
 * Mêmes règles de normalisation que le serveur : minuscules, sans accents.
 * Les produits retirés sont inclus mais relégués en fin de liste, marqués.
 *
 * Deux chemins d'écriture :
 * - `chargerRepliqueEphy` : applique une réplique déjà en main (tests, import
 *   complet) — remplacement intégral ;
 * - `synchroniserRepliqueEphy` : consomme GET /api/ephy/replique (delta si une
 *   version est déjà stockée), appelé après connexion et au retour réseau.
 */
import { normaliser, type BaseLocale, type EphyProduitLocal, type EphyUsageLocal } from './db';

export interface RepliqueEphy {
	version: string;
	produits: {
		id: string;
		numero_amm: string;
		nom_commercial: string;
		etat_autorisation: 'autorise' | 'retire';
		date_retrait?: string | null;
		noms_alternatifs: string[];
		usages?: EphyUsageLocal[];
	}[];
}

export async function chargerRepliqueEphy(db: BaseLocale, replique: RepliqueEphy): Promise<void> {
	const lignes: EphyProduitLocal[] = replique.produits.map((p) => ({
		id: p.id,
		numero_amm: p.numero_amm,
		nom_commercial: p.nom_commercial,
		nom_normalise: normaliser(p.nom_commercial),
		noms_alternatifs: p.noms_alternatifs,
		noms_alternatifs_normalises: p.noms_alternatifs.map(normaliser),
		etat_autorisation: p.etat_autorisation,
		date_retrait: p.date_retrait ?? null,
		usages: p.usages ?? []
	}));
	await db.transaction('rw', db.ephy_produits, db.meta, async () => {
		await db.ephy_produits.clear();
		await db.ephy_produits.bulkAdd(lignes);
		await db.meta.put({ cle: 'version_ephy', valeur: replique.version });
		await db.meta.put({ cle: 'date_replique_ephy', valeur: new Date().toISOString() });
	});
}

// ---------------------------------------------------------------------------
// Synchronisation de la réplique depuis le serveur
// ---------------------------------------------------------------------------

/** Contrat de `GET /api/ephy/replique?depuis=<versionId>` (agent backend). */
interface ReponseRepliqueApi {
	version: string;
	/** true : `produits` ne contient que les changements depuis `depuis`. */
	delta: boolean;
	produits: {
		id: string;
		nom: string;
		amm: string;
		etat_autorisation?: 'autorise' | 'retire';
		date_retrait?: string | null;
		noms_alternatifs?: string[];
		usages?: {
			id: string;
			libelle: string;
			culture: string;
			darJours: number | null;
			doseNum: number | null;
			doseUnite: string | null;
		}[];
	}[];
}

export interface OptionsReplique {
	fetchFn?: typeof fetch;
	base?: string;
	/** Ignorer l'anti-rebond de 24 h (bouton « forcer » éventuel). */
	forcer?: boolean;
}

export type IssueReplique = 'complete' | 'delta' | 'a_jour' | 'echec';

/** Fraîcheur en dessous de laquelle on ne retélécharge pas (24 h). */
const ANTI_REBOND_MS = 24 * 60 * 60 * 1000;

function versProduitLocal(p: ReponseRepliqueApi['produits'][number]): EphyProduitLocal {
	const alternatifs = p.noms_alternatifs ?? [];
	return {
		id: p.id,
		numero_amm: p.amm,
		nom_commercial: p.nom,
		nom_normalise: normaliser(p.nom),
		noms_alternatifs: alternatifs,
		noms_alternatifs_normalises: alternatifs.map(normaliser),
		etat_autorisation: p.etat_autorisation ?? 'autorise',
		date_retrait: p.date_retrait ?? null,
		usages: (p.usages ?? []).map((u) => ({
			id: u.id,
			libelle: u.libelle,
			culture: u.culture,
			darJours: u.darJours ?? null,
			doseNum: u.doseNum ?? null,
			doseUnite: u.doseUnite ?? null
		}))
	};
}

/**
 * Télécharge et applique la réplique E-Phy. Sans version stockée : réplique
 * complète. Avec version : delta upserté. Silencieux par construction — la
 * recherche reste utilisable quoi qu'il arrive (E-10 hors ligne).
 */
export async function synchroniserRepliqueEphy(
	db: BaseLocale,
	options: OptionsReplique = {}
): Promise<IssueReplique> {
	const fetchFn = options.fetchFn ?? fetch;
	const base = options.base ?? '';

	if (!options.forcer) {
		const chargement = (await db.meta.get('date_replique_ephy'))?.valeur;
		if (chargement && Date.now() - new Date(chargement).getTime() < ANTI_REBOND_MS) {
			return 'a_jour';
		}
	}

	const versionStockee = (await db.meta.get('version_ephy'))?.valeur;
	const url = versionStockee
		? `${base}/api/ephy/replique?depuis=${encodeURIComponent(versionStockee)}`
		: `${base}/api/ephy/replique`;

	try {
		const reponse = await fetchFn(url);
		if (!reponse.ok) return 'echec';
		const corps = (await reponse.json()) as ReponseRepliqueApi;
		const lignes = (corps.produits ?? []).map(versProduitLocal);
		await db.transaction('rw', db.ephy_produits, db.meta, async () => {
			if (corps.delta && versionStockee) {
				// Delta : les lignes reçues remplacent leur version antérieure.
				await db.ephy_produits.bulkPut(lignes);
			} else {
				await db.ephy_produits.clear();
				await db.ephy_produits.bulkAdd(lignes);
			}
			await db.meta.put({ cle: 'version_ephy', valeur: corps.version });
			await db.meta.put({ cle: 'date_replique_ephy', valeur: new Date().toISOString() });
		});
		return corps.delta && versionStockee ? 'delta' : 'complete';
	} catch {
		return 'echec';
	}
}

/** Date de dernier chargement réussi de la réplique (null si jamais chargée). */
export async function dateRepliqueEphy(db: BaseLocale): Promise<Date | null> {
	const brut = (await db.meta.get('date_replique_ephy'))?.valeur;
	if (!brut) return null;
	const date = new Date(brut);
	return Number.isNaN(date.getTime()) ? null : date;
}

/** Réplique considérée comme périmée au-delà de `joursMax` jours (bandeau E-10). */
export async function repliquePerimee(db: BaseLocale, joursMax = 30): Promise<boolean> {
	const date = await dateRepliqueEphy(db);
	if (!date) return false; // pas de réplique : le bandeau n'a pas de sens, la recherche le dira
	return Date.now() - date.getTime() > joursMax * 24 * 60 * 60 * 1000;
}

// ---------------------------------------------------------------------------
// « Les plus utilisés » (E-10, en haut de la recherche)
// ---------------------------------------------------------------------------

/**
 * Repli côté client en attendant la table des AMM populaires seedée côté
 * serveur : une courte liste de termes très courants, MATCHÉE par nom sur la
 * réplique locale — on n'affiche jamais un produit absent de la base.
 */
const TERME_POPULAIRES = [
	'bouillie bordelaise',
	'cuprofix',
	'dithane',
	'score',
	'delan',
	'signum',
	'heliosoufre',
	'thiovit',
	'folpel',
	'luna'
];

/** Produits d'usage courant présents dans la réplique (autorisés d'abord). */
export async function produitsPopulaires(db: BaseLocale, limite = 6): Promise<EphyProduitLocal[]> {
	const trouves = new Map<string, EphyProduitLocal>();
	for (const terme of TERME_POPULAIRES) {
		if (trouves.size >= limite) break;
		const correspond = await db.ephy_produits
			.filter((p) => p.etat_autorisation === 'autorise' && p.nom_normalise.includes(terme))
			.first();
		if (correspond) trouves.set(correspond.id, correspond);
	}
	return [...trouves.values()].slice(0, limite);
}

export async function rechercherProduitLocal(
	db: BaseLocale,
	requete: string,
	limite = 20
): Promise<EphyProduitLocal[]> {
	const q = normaliser(requete);
	if (q.length < 2) return [];

	const correspond = (p: EphyProduitLocal) =>
		p.numero_amm === requete.trim() ||
		p.nom_normalise.includes(q) ||
		p.noms_alternatifs_normalises.some((n) => n.includes(q));

	const resultats = await db.ephy_produits.filter(correspond).toArray();

	// Autorisés d'abord, retirés « en fin de liste » (E-10) ; préfixe avant infixe.
	resultats.sort((a, b) => {
		if (a.etat_autorisation !== b.etat_autorisation) {
			return a.etat_autorisation === 'retire' ? 1 : -1;
		}
		const prefixeA = a.nom_normalise.startsWith(q) ? 0 : 1;
		const prefixeB = b.nom_normalise.startsWith(q) ? 0 : 1;
		if (prefixeA !== prefixeB) return prefixeA - prefixeB;
		return a.nom_commercial.localeCompare(b.nom_commercial, 'fr');
	});

	return resultats.slice(0, limite);
}
