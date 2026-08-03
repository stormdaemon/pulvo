/**
 * Base locale IndexedDB (Dexie) — la source de vérité de l'appareil.
 * Les entités du registre reflètent les lignes serveur (mêmes noms snake_case),
 * enrichies de champs locaux préfixés `_` (jamais synchronisés) :
 * - `_statut` : 'synchronise' | 'en_attente' | 'a_verifier'
 * - `_code_rejet` : raison d'un rejet serveur, traduite par l'UI (E-13).
 */
import Dexie, { type EntityTable } from 'dexie';

export type StatutLocal = 'synchronise' | 'en_attente' | 'a_verifier';

export interface ParcelleLocale {
	id: string;
	nom: string;
	surface_ha: string;
	culture: string;
	reference_ilot_pac?: string | null;
	statut_bio: 'conventionnel' | 'conversion' | 'bio';
	archivee_le?: string | null;
	verrouillee_le?: string | null;
	version: number;
	cree_le_client: string;
	modifie_le_client: string;
	supprime_le?: string | null;
	_statut: StatutLocal;
	_code_rejet?: string | null;
}

export interface TraitementLocal {
	id: string;
	parcelle_id: string;
	groupe_saisie_id: string | null;
	produit_nom: string;
	numero_amm?: string | null;
	ephy_produit_id?: string | null;
	produit_local_id?: string | null;
	produit_local?: { nom_saisi: string; amm_saisi?: string | null } | null;
	dose_valeur: string;
	dose_unite: string;
	culture: string;
	ephy_usage_id?: string | null;
	usage_libelle?: string | null;
	statut_bio: string;
	date_traitement: string;
	heure_traitement?: string | null;
	surface_traitee_ha?: string | null;
	volume_traite_l?: string | null;
	commentaire?: string | null;
	auteur_nom?: string | null;
	version: number;
	cree_le_client: string;
	modifie_le_client: string;
	supprime_le?: string | null;
	_statut: StatutLocal;
	_code_rejet?: string | null;
}

export interface ProduitLocalLocal {
	id: string;
	nom_saisi: string;
	amm_saisi?: string | null;
	statut_rapprochement?: string;
	ephy_produit_id?: string | null;
	version: number;
	cree_le_client: string;
	modifie_le_client: string;
	supprime_le?: string | null;
	_statut: StatutLocal;
}

/** File d'envoi ordonnée et rejouable (E-12) : une ligne = une opération. */
export interface OperationLocale {
	id: string; // UUID définitif dès la création — clé d'idempotence serveur
	ordre: number; // ordre strict d'application
	entiteType: 'parcelle' | 'traitement' | 'produit_local';
	entiteId: string;
	action: 'creation' | 'modification' | 'suppression' | 'restauration';
	chargeUtile: Record<string, unknown>;
	creeLe: string;
}

/** Lot en cours d'envoi : rejouer un lot interrompu = MÊME id (idempotence). */
export interface LotEnCours {
	id: string;
	operationIds: string[];
	creeLe: string;
}

/** Usage homologué E-Phy (contrat GET /api/ephy/replique). */
export interface EphyUsageLocal {
	id: string;
	libelle: string;
	culture: string;
	darJours: number | null;
	doseNum: number | null;
	doseUnite: string | null;
}

export interface EphyProduitLocal {
	id: string;
	numero_amm: string;
	nom_commercial: string;
	nom_normalise: string;
	noms_alternatifs_normalises: string[];
	noms_alternatifs: string[];
	etat_autorisation: 'autorise' | 'retire';
	date_retrait?: string | null;
	/** Non indexé : stocké pour la ligne DAR/dose homologuée (E-09). */
	usages?: EphyUsageLocal[];
}

export interface ConflitLocal {
	id: string;
	entite_type: string;
	entite_id: string;
	type: string;
	version_perdante: Record<string, unknown>;
	auteur_nom?: string | null;
	modifie_le_client?: string | null;
	detecte_le: string;
	consulte_le?: string | null;
}

/**
 * Révision locale (E-35 « Historique des modifications ») : instantané de la
 * ligne AVANT une modification faite sur cet appareil. Le serveur archive les
 * mêmes révisions à la réception de l'opération ; cette table les rend
 * consultables hors ligne, sans attendre un endpoint de lecture.
 */
export interface RevisionLocale {
	id: string;
	entite_type: 'parcelle' | 'traitement';
	entite_id: string;
	version_base: number;
	donnees: Record<string, unknown>;
	auteur_nom?: string | null;
	detecte_le: string;
}

export interface MetaLocale {
	cle: string;
	valeur: string;
}

export type BaseLocale = Dexie & {
	parcelles: EntityTable<ParcelleLocale, 'id'>;
	traitements: EntityTable<TraitementLocal, 'id'>;
	produits_locaux: EntityTable<ProduitLocalLocal, 'id'>;
	operations: EntityTable<OperationLocale, 'id'>;
	lots_en_cours: EntityTable<LotEnCours, 'id'>;
	ephy_produits: EntityTable<EphyProduitLocal, 'id'>;
	conflits: EntityTable<ConflitLocal, 'id'>;
	revisions: EntityTable<RevisionLocale, 'id'>;
	meta: EntityTable<MetaLocale, 'cle'>;
};

let base: BaseLocale | undefined;

export function ouvrirBaseLocale(): BaseLocale {
	if (base) return base;
	const db = new Dexie('pulvo') as BaseLocale;
	db.version(1).stores({
		parcelles: 'id, nom, supprime_le, _statut',
		traitements: 'id, parcelle_id, date_traitement, groupe_saisie_id, supprime_le, _statut',
		produits_locaux: 'id, nom_saisi',
		operations: 'id, ordre, entiteId',
		lots_en_cours: 'id',
		ephy_produits: 'id, numero_amm, nom_normalise',
		conflits: 'id, entite_id, consulte_le',
		meta: 'cle'
	});
	// v2 : journal local des révisions (E-35). Aucune migration de données :
	// la table naît vide, les révisions s'y accumulent aux prochaines modifications.
	db.version(2).stores({
		revisions: 'id, entite_id, detecte_le'
	});
	base = db;
	return db;
}

/** Réservé aux tests : repart d'une base vide. */
export async function reinitialiserBaseLocale(): Promise<BaseLocale> {
	if (base) {
		base.close();
		base = undefined;
	}
	await Dexie.delete('pulvo');
	return ouvrirBaseLocale();
}

/**
 * Déconnexion (E-22) : purge TOUTES les données locales de l'appareil —
 * IndexedDB et caches du service worker. Sans ça, le prochain utilisateur du
 * téléphone ouvrirait l'app sur le registre du précédent (session en cache).
 */
export async function purgerDonneesLocales(): Promise<void> {
	if (base) {
		base.close();
		base = undefined;
	}
	await Dexie.delete('pulvo');
	if (typeof caches !== 'undefined') {
		const cles = await caches.keys();
		await Promise.all(cles.map((cle) => caches.delete(cle)));
	}
}

/** Normalisation partagée par la recherche produit (mêmes règles que le serveur). */
export function normaliser(texte: string): string {
	return texte
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.trim();
}

export async function prochainOrdre(db: BaseLocale): Promise<number> {
	const derniere = await db.operations.orderBy('ordre').last();
	return (derniere?.ordre ?? 0) + 1;
}
