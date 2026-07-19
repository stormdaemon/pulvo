import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { Erreurs } from '$lib/server/erreurs';
import { sqlClient } from '$lib/server/db/client';

/** Éteint la pastille bleue d'un conflit (E-14 § 4) — idempotent. */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const sql = sqlClient();
		const [membre] = await sql`
			SELECT m.exploitation_id FROM membres_exploitation m
			JOIN exploitations e ON e.id = m.exploitation_id AND e.supprime_le IS NULL
			WHERE m.utilisateur_id = ${utilisateur.id} AND m.retire_le IS NULL`;
		if (!membre) throw Erreurs.accesRefuse();
		await sql`
			UPDATE conflits_sync SET consulte_le = COALESCE(consulte_le, now())
			WHERE id = ${event.params.id!} AND exploitation_id = ${membre.exploitation_id}`;
		return json({ consulte: true });
	});
