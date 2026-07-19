/**
 * Export intégral (E-25, anti-lock-in) — `integral_json v1`.
 * Toutes les données du tenant, y compris l'historique des modifications et les
 * campagnes non consultables en formule gratuite. Schéma documenté publiquement :
 * un objet racine, une clé par table, lignes telles qu'en base (noms de colonnes
 * français, dates ISO 8601). Format versionné : toute évolution = v2.
 */
import { sqlClient } from '$lib/server/db/client';

export async function genererIntegralJson(exploitationId: string): Promise<string> {
	const sql = sqlClient();
	const [exploitation] = await sql`
		SELECT id, nom, siret, departement, production_principale, formule, cree_le
		FROM exploitations WHERE id = ${exploitationId}`;
	const [membres, parcelles, produitsLocaux, traitements, revisions, exports] = await Promise.all([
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
	]);

	return JSON.stringify(
		{
			format: 'integral_json',
			version: 1,
			documentation: 'https://pulvo.fr/aide/export-integral',
			exploitation,
			membres,
			parcelles,
			produits_locaux: produitsLocaux,
			traitements,
			historique_modifications: revisions,
			exports_generes: exports
		},
		null,
		'\t'
	);
}
