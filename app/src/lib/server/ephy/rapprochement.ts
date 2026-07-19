import { sqlClient } from '$lib/server/db/client';
import { archiverRevision } from '$lib/server/registre/revisions';

export interface ResultatRapprochement {
	nbRapproches: number;
	rapproches: { produitLocalId: string; ephyProduitId: string; ammSaisi: string }[];
}

/**
 * Rapprochement différé (doc 04 § 4.2) : après une synchro E-Phy réussie, parcourt
 * les produits locaux `en_attente` porteurs d'un `amm_saisi` et tente une
 * correspondance EXACTE sur `ephy_produits.numero_amm`.
 *
 * En cas de correspondance : `statut = 'rapproche'`, `ephy_produit_id` posé,
 * `rapproche_le` daté, et une révision `origine = 'rapprochement'` archivée
 * (dans la même transaction). Le `nom_saisi` n'est JAMAIS écrasé ; les
 * traitements ne sont JAMAIS réécrits — leur instantané réglementaire est intact.
 */
export async function rapprocherProduitsLocaux(): Promise<ResultatRapprochement> {
	const sql = sqlClient();

	// Candidats : file d'attente portée par l'index partiel produits_locaux_a_rapprocher.
	const candidats = await sql`
		SELECT pl.*, ep.id AS ephy_id
		FROM produits_locaux pl
		JOIN ephy_produits ep ON ep.numero_amm = pl.amm_saisi
		WHERE pl.statut_rapprochement = 'en_attente'
			AND pl.amm_saisi IS NOT NULL
			AND pl.supprime_le IS NULL`;

	const rapproches: ResultatRapprochement['rapproches'] = [];

	for (const pl of candidats) {
		const ephyProduitId = pl.ephy_id as string;
		const { ephy_id, ...ligneAvant } = pl;
		void ephy_id;

		await sql.begin(async (tx) => {
			await archiverRevision(tx, {
				exploitationId: pl.exploitation_id,
				entiteType: 'produit_local',
				entiteId: pl.id,
				ligneAvant: ligneAvant as never,
				origine: 'rapprochement',
				auteurId: null, // job automatique et silencieux
				auteurNom: null,
				appareilId: null
			});
			await tx`
				UPDATE produits_locaux SET
					statut_rapprochement = 'rapproche',
					ephy_produit_id = ${ephyProduitId},
					rapproche_le = now(),
					version = version + 1,
					modifie_le_client = now()
				WHERE id = ${pl.id}`;
		});

		rapproches.push({
			produitLocalId: pl.id as string,
			ephyProduitId,
			ammSaisi: pl.amm_saisi as string
		});
	}

	return { nbRapproches: rapproches.length, rapproches };
}
