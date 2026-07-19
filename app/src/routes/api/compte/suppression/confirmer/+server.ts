import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { Erreurs } from '$lib/server/erreurs';
import { confirmerSuppression } from '$lib/server/rgpd/suppression';

/**
 * E-26 écran 3 : le clic sur le lien e-mail déclenche la purge. Non authentifié
 * par session (le compte va disparaître) : le jeton EST la preuve d'identité.
 */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { jeton } = await lireJson<{ jeton?: string }>(event.request);
		if (!jeton) throw Erreurs.payloadInvalide('Le jeton de confirmation est requis.');
		await confirmerSuppression(jeton);
		return json({ supprime: true });
	});
