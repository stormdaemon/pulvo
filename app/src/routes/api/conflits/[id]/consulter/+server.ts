import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { exigerExploitationDe } from '$lib/server/registre/acces';
import { sqlClient } from '$lib/server/db/client';

/** Éteint la pastille bleue d'un conflit (E-14 § 4) — idempotent. */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const exploitationId = await exigerExploitationDe(utilisateur.id);
		await sqlClient()`
			UPDATE conflits_sync SET consulte_le = COALESCE(consulte_le, now())
			WHERE id = ${event.params.id!} AND exploitation_id = ${exploitationId}`;
		return json({ consulte: true });
	});
