import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { reinitialiserMdp } from '$lib/server/auth/service';
import { Erreurs } from '$lib/server/erreurs';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { jeton, motDePasse } = await lireJson<{ jeton?: string; motDePasse?: string }>(
			event.request
		);
		if (!jeton) throw Erreurs.payloadInvalide('Le jeton est requis.');
		await reinitialiserMdp(jeton, motDePasse ?? '');
		return json({ reinitialise: true });
	});
