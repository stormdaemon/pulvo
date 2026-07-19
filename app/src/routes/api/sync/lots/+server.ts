import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { traiterLot } from '$lib/server/sync/service';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const lot = await lireJson(event.request);
		return json(await traiterLot(utilisateur.id, lot));
	});
