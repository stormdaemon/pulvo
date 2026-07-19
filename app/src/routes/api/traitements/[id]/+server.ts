import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { modifierTraitement, supprimerTraitement } from '$lib/server/registre/traitements';

export const PATCH: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const donnees = await lireJson(event.request);
		await modifierTraitement(utilisateur.id, event.params.id!, donnees);
		return json({ modifie: true });
	});

export const DELETE: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		await supprimerTraitement(utilisateur.id, event.params.id!);
		return new Response(null, { status: 204 });
	});
