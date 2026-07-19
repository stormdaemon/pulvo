/**
 * Réplique E-Phy locale et recherche produit hors ligne (E-10).
 * Mêmes règles de normalisation que le serveur : minuscules, sans accents.
 * Les produits retirés sont inclus mais relégués en fin de liste, marqués.
 */
import { normaliser, type BaseLocale, type EphyProduitLocal } from './db';

export interface RepliqueEphy {
	version: string;
	produits: {
		id: string;
		numero_amm: string;
		nom_commercial: string;
		etat_autorisation: 'autorise' | 'retire';
		date_retrait?: string | null;
		noms_alternatifs: string[];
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
		date_retrait: p.date_retrait ?? null
	}));
	await db.transaction('rw', db.ephy_produits, db.meta, async () => {
		await db.ephy_produits.clear();
		await db.ephy_produits.bulkAdd(lignes);
		await db.meta.put({ cle: 'version_ephy', valeur: replique.version });
	});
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
