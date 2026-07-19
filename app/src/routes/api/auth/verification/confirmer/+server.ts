import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { confirmerEmail } from '$lib/server/auth/service';
import { Erreurs } from '$lib/server/erreurs';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { jeton } = await lireJson<{ jeton?: string }>(event.request);
		if (!jeton) throw Erreurs.payloadInvalide('Le jeton est requis.');
		await confirmerEmail(jeton);
		return json({ verifie: true });
	});
