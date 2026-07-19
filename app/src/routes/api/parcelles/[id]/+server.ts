import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { modifierParcelle, supprimerParcelle } from '$lib/server/registre/parcelles';

export const PATCH: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const donnees = await lireJson(event.request);
		await modifierParcelle(utilisateur.id, event.params.id!, donnees);
		return json({ modifie: true });
	});

export const DELETE: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		await supprimerParcelle(utilisateur.id, event.params.id!);
		return new Response(null, { status: 204 });
	});
