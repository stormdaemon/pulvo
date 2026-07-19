import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { revoquerInvitation } from '$lib/server/registre/membres';

/** Révoque une invitation en attente (propriétaire uniquement). */
export const DELETE: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		await revoquerInvitation(utilisateur.id, event.params.id!);
		return json({ revoquee: true });
	});
