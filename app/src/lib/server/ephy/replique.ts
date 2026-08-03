/**
 * Réplique E-Phy pour la PWA (E-10 hors ligne, doc 04 § 14) : le catalogue
 * complet des produits et de leurs usages, servi en une seule réponse JSON
 * (plusieurs Mo — compressée gzip à la demande, voir l'endpoint).
 *
 * Version : id de la dernière `ephy_synchronisations` réussie. Le serveur ne
 * conserve pas l'historique des diffs entre catalogues : tout `depuis` ≠
 * version courante renvoie donc l'instantané complet (`delta: false`) ; seul
 * `depuis` = version courante renvoie `{ delta: true, produits: [] }`.
 *
 * Charge mise en cache en mémoire, clé = version : le catalogue ne change
 * qu'au rafraîchissement quotidien, la reconstruction est donc rare (une
 * instance unique, même logique que le limiteur de débit).
 */
import { strToU8, gzipSync } from 'fflate';
import { sqlClient } from '$lib/server/db/client';
import { Erreurs } from '$lib/server/erreurs';

export interface UsageReplique {
	id: string;
	libelle: string;
	culture: string | null;
	darJours: number | null;
	doseNum: number | null;
	/** Code d'unité (`l_ha`, `kg_ha`…) — celui attendu à la création d'un traitement. */
	doseUnite: string | null;
}

export interface ProduitReplique {
	id: string;
	nom: string;
	amm: string;
	usages: UsageReplique[];
}

export interface RepliqueEphy {
	version: string | null;
	delta: boolean;
	produits: ProduitReplique[];
}

interface CacheReplique {
	version: string | null;
	json: string;
	gzip: Uint8Array;
}

let cache: CacheReplique | undefined;

/** Invalide le cache — réservé aux tests. */
export function invaliderCacheReplique(): void {
	cache = undefined;
}

/** Id (texte) de la dernière synchronisation E-Phy réussie, null si aucune. */
export async function versionCouranteEphy(): Promise<string | null> {
	const [sync] = await sqlClient()`
		SELECT id FROM ephy_synchronisations
		WHERE statut = 'succes' ORDER BY id DESC LIMIT 1`;
	return sync ? String(sync.id) : null;
}

/**
 * Catalogue complet + version courante, prêt à servir (JSON brut et sa
 * compression gzip précalculée). Tous les produits du miroir sont inclus,
 * y compris les retirés : la réplique est une copie de lecture des tables
 * `ephy_*` (doc 04 § 14) — c'est le client qui relègue les retirés.
 */
export async function obtenirReplique(): Promise<CacheReplique> {
	const sql = sqlClient();
	const version = await versionCouranteEphy();
	if (cache && cache.version === version) return cache;

	let produits: ProduitReplique[] = [];
	if (version !== null) {
		const [lignesProduits, lignesUsages] = await Promise.all([
			sql`SELECT id, nom_commercial, numero_amm FROM ephy_produits ORDER BY nom_commercial`,
			sql`SELECT id, produit_id, libelle, culture, delai_avant_recolte_jours,
					dose_retenue, dose_unite
				FROM ephy_usages ORDER BY libelle`
		]);

		const usagesParProduit = new Map<string, UsageReplique[]>();
		for (const u of lignesUsages) {
			const usage: UsageReplique = {
				id: u.id as string,
				libelle: u.libelle as string,
				culture: (u.culture as string | null) ?? null,
				darJours: u.delai_avant_recolte_jours === null ? null : Number(u.delai_avant_recolte_jours),
				doseNum: u.dose_retenue === null ? null : Number(u.dose_retenue),
				doseUnite: (u.dose_unite as string | null) ?? null
			};
			const liste = usagesParProduit.get(u.produit_id as string);
			if (liste) liste.push(usage);
			else usagesParProduit.set(u.produit_id as string, [usage]);
		}

		produits = lignesProduits.map((p) => ({
			id: p.id as string,
			nom: p.nom_commercial as string,
			amm: p.numero_amm as string,
			usages: usagesParProduit.get(p.id as string) ?? []
		}));
	}

	const charge: RepliqueEphy = { version, delta: false, produits };
	const json = JSON.stringify(charge);
	cache = { version, json, gzip: gzipSync(strToU8(json)) };
	return cache;
}

// ---------------------------------------------------------------------------
// Détail d'un produit (fiche complète)
// ---------------------------------------------------------------------------

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Produit + usages complets (tous champs du miroir) et noms alternatifs.
 * 404 `introuvable` si l'id est inconnu (ou mal formé).
 */
export async function obtenirProduitComplet(produitId: string) {
	if (!UUID_REGEX.test(produitId)) throw Erreurs.introuvable();
	const sql = sqlClient();

	const [p] = await sql`
		SELECT id, numero_amm, nom_commercial, titulaire, type_produit, gamme_usage,
			etat_autorisation, date_retrait
		FROM ephy_produits WHERE id = ${produitId}`;
	if (!p) throw Erreurs.introuvable();

	const [noms, usages] = await Promise.all([
		sql`SELECT nom FROM ephy_noms_alternatifs WHERE produit_id = ${produitId} ORDER BY nom`,
		sql`SELECT id, identifiant_usage, libelle, culture, dose_retenue, dose_unite,
				delai_avant_recolte_jours, etat
			FROM ephy_usages WHERE produit_id = ${produitId} ORDER BY libelle`
	]);

	return {
		id: p.id as string,
		numeroAmm: p.numero_amm as string,
		nomCommercial: p.nom_commercial as string,
		titulaire: (p.titulaire as string | null) ?? null,
		typeProduit: (p.type_produit as string | null) ?? null,
		gammeUsage: (p.gamme_usage as string | null) ?? null,
		etatAutorisation: p.etat_autorisation as 'autorise' | 'retire',
		dateRetrait: (p.date_retrait as string | null) ?? null,
		nomsAlternatifs: noms.map((n) => n.nom as string),
		usages: usages.map((u) => ({
			id: u.id as string,
			identifiantUsage: u.identifiant_usage as string,
			libelle: u.libelle as string,
			culture: (u.culture as string | null) ?? null,
			doseRetenue: u.dose_retenue === null ? null : Number(u.dose_retenue),
			doseUnite: (u.dose_unite as string | null) ?? null,
			delaiAvantRecolteJours:
				u.delai_avant_recolte_jours === null ? null : Number(u.delai_avant_recolte_jours),
			etat: u.etat as 'autorise' | 'retire'
		}))
	};
}
