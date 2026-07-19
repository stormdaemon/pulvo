import type { TransactionSql, Sql } from 'postgres';

export type OrigineRevision =
	| 'modification'
	| 'suppression'
	| 'restauration'
	| 'conflit'
	| 'retablissement'
	| 'rapprochement'
	| 'verrouillage';

/**
 * Archive l'état AVANT écriture d'une entité du registre (doc 04 § 4.4).
 * À appeler dans la MÊME transaction que l'écriture qu'elle précède.
 */
export async function archiverRevision(
	tx: TransactionSql | Sql,
	params: {
		exploitationId: string;
		entiteType: 'traitement' | 'parcelle' | 'produit_local';
		entiteId: string;
		ligneAvant: Record<string, unknown> & { version: number; modifie_le_client: unknown };
		origine: OrigineRevision;
		auteurId?: string | null;
		auteurNom?: string | null;
		appareilId?: string | null;
	}
) {
	await tx`
		INSERT INTO revisions (exploitation_id, entite_type, entite_id, version,
			donnees, origine, auteur_id, auteur_nom, appareil_id, modifie_le_client)
		VALUES (${params.exploitationId}, ${params.entiteType}, ${params.entiteId},
			${params.ligneAvant.version}, ${tx.json(params.ligneAvant as never)}, ${params.origine},
			${params.auteurId ?? null}, ${params.auteurNom ?? null}, ${params.appareilId ?? null},
			${params.ligneAvant.modifie_le_client as string})`;
}
