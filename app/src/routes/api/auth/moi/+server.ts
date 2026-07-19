import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';

export const GET: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		return json({ utilisateur });
	});
