/**
 * Export intégral (E-25, anti-lock-in) — `integral_json v1` et `integral_csv v1`.
 * Toutes les données du tenant, y compris l'historique des modifications et les
 * campagnes non consultables en formule gratuite. Schéma documenté publiquement :
 * un objet racine, une clé par table, lignes telles qu'en base (noms de colonnes
 * français, dates ISO 8601). Format versionné : toute évolution = v2.
 *
 * La variante CSV empaquette les mêmes données dans un ZIP : un fichier par
 * table, séparateur « ; », encodage UTF-8, mêmes règles anti-injection de
 * formule que le registre CSV (`champCsv`).
 */
import { strToU8, zipSync } from 'fflate';
import { sqlClient } from '$lib/server/db/client';
import { champCsv } from './adaptateurs';

interface DonneesTenant {
	exploitation: Record<string, unknown> | undefined;
	membres: Record<string, unknown>[];
	parcelles: Record<string, unknown>[];
	produitsLocaux: Record<string, unknown>[];
	traitements: Record<string, unknown>[];
	revisions: Record<string, unknown>[];
	exports: Record<string, unknown>[];
}

async function extraireDonneesTenant(exploitationId: string): Promise<DonneesTenant> {
	const sql = sqlClient();
	const [exploitation] = (await sql`
		SELECT id, nom, siret, departement, production_principale, formule, cree_le
		FROM exploitations WHERE id = ${exploitationId}`) as Record<string, unknown>[];
	const [membres, parcelles, produitsLocaux, traitements, revisions, exports] = (await Promise.all([
		sql`SELECT m.role, m.rejoint_le, m.retire_le, u.email, u.nom_affiche
			FROM membres_exploitation m JOIN utilisateurs u ON u.id = m.utilisateur_id
			WHERE m.exploitation_id = ${exploitationId}`,
		sql`SELECT * FROM parcelles WHERE exploitation_id = ${exploitationId}`,
		sql`SELECT * FROM produits_locaux WHERE exploitation_id = ${exploitationId}`,
		sql`SELECT * FROM traitements WHERE exploitation_id = ${exploitationId}`,
		sql`SELECT * FROM revisions WHERE exploitation_id = ${exploitationId}`,
		sql`SELECT id, type, format_code, format_version, periode_debut, periode_fin,
			nb_traitements, somme_controle, origine, genere_le
			FROM exports_generes WHERE exploitation_id = ${exploitationId}`
	])) as Record<string, unknown>[][];
	return { exploitation, membres, parcelles, produitsLocaux, traitements, revisions, exports };
}

export async function genererIntegralJson(exploitationId: string): Promise<string> {
	const d = await extraireDonneesTenant(exploitationId);
	return JSON.stringify(
		{
			format: 'integral_json',
			version: 1,
			documentation: 'https://pulvo.fr/aide/export-integral',
			exploitation: d.exploitation,
			membres: d.membres,
			parcelles: d.parcelles,
			produits_locaux: d.produitsLocaux,
			traitements: d.traitements,
			historique_modifications: d.revisions,
			exports_generes: d.exports
		},
		null,
		'\t'
	);
}

// ---------------------------------------------------------------------------
// Variante CSV (ZIP) — integral_csv v1
// ---------------------------------------------------------------------------

/** Valeur brute → texte de cellule : dates ISO, jsonb sérialisé, NULL vide. */
function versTexte(v: unknown): string {
	if (v === null || v === undefined) return '';
	if (v instanceof Date) return v.toISOString();
	if (typeof v === 'object') return JSON.stringify(v);
	return String(v);
}

/**
 * Colonnes de secours quand une table est vide (sinon déduites de la première
 * ligne — l'ordre de `SELECT *` suit la définition de la table). À maintenir
 * avec le schéma ; tout changement de format = `integral_csv` v2.
 */
const COLONNES_SI_VIDE: Record<string, string[]> = {
	'exploitation.csv': [
		'id', 'nom', 'siret', 'departement', 'production_principale', 'formule', 'cree_le'
	],
	'membres.csv': ['role', 'rejoint_le', 'retire_le', 'email', 'nom_affiche'],
	'parcelles.csv': [
		'id', 'exploitation_id', 'nom', 'surface_ha', 'culture', 'reference_ilot_pac',
		'statut_bio', 'archivee_le', 'verrouillee_le', 'cree_le_client', 'modifie_le_client',
		'recu_le', 'modifie_par', 'appareil_id', 'version', 'supprime_le', 'supprime_par'
	],
	'produits_locaux.csv': [
		'id', 'exploitation_id', 'nom_saisi', 'amm_saisi', 'statut_rapprochement',
		'ephy_produit_id', 'rapproche_le', 'cree_le_client', 'modifie_le_client', 'recu_le',
		'modifie_par', 'appareil_id', 'version', 'supprime_le', 'supprime_par'
	],
	'traitements.csv': [
		'id', 'exploitation_id', 'parcelle_id', 'groupe_saisie_id', 'campagne_id', 'produit_nom',
		'numero_amm', 'ephy_produit_id', 'produit_local_id', 'dose_valeur', 'dose_unite', 'culture',
		'ephy_usage_id', 'usage_libelle', 'statut_bio', 'date_traitement', 'heure_traitement',
		'surface_traitee_ha', 'volume_traite_l', 'commentaire', 'auteur_id', 'auteur_nom',
		'cree_le_client', 'modifie_le_client', 'recu_le', 'modifie_par', 'appareil_id', 'version',
		'supprime_le', 'supprime_par'
	],
	'revisions.csv': [
		'id', 'exploitation_id', 'entite_type', 'entite_id', 'version', 'donnees', 'origine',
		'auteur_id', 'auteur_nom', 'appareil_id', 'modifie_le_client', 'recu_le'
	],
	'exports_generes.csv': [
		'id', 'type', 'format_code', 'format_version', 'periode_debut', 'periode_fin',
		'nb_traitements', 'somme_controle', 'origine', 'genere_le'
	]
};

function tableVersCsv(nomFichier: string, lignes: Record<string, unknown>[]): string {
	const colonnes = lignes.length > 0 ? Object.keys(lignes[0]) : (COLONNES_SI_VIDE[nomFichier] ?? []);
	const corps = lignes.map((l) => colonnes.map((c) => champCsv(versTexte(l[c]))).join(';'));
	return [colonnes.join(';'), ...corps].join('\n') + '\n';
}

/**
 * Génère le ZIP `integral_csv v1` : un CSV par table du tenant, mêmes données
 * que `integral_json v1`.
 *
 * Octets binaires transportés sous le type `string` — même convention que
 * `registrePdfV1` (voir pdf.ts et l'en-tête de adaptateurs.ts) : le service en
 * fait un SHA-256 et la passe à Response, qui accepte l'un comme l'autre.
 */
export async function genererIntegralCsv(exploitationId: string): Promise<string> {
	const d = await extraireDonneesTenant(exploitationId);
	const tables: Record<string, Record<string, unknown>[]> = {
		'exploitation.csv': d.exploitation ? [d.exploitation] : [],
		'membres.csv': d.membres,
		'parcelles.csv': d.parcelles,
		'produits_locaux.csv': d.produitsLocaux,
		'traitements.csv': d.traitements,
		'revisions.csv': d.revisions,
		'exports_generes.csv': d.exports
	};
	const fichiers: Record<string, Uint8Array> = {};
	for (const [nom, lignes] of Object.entries(tables)) {
		fichiers[nom] = strToU8(tableVersCsv(nom, lignes));
	}
	return zipSync(fichiers) as unknown as string;
}
