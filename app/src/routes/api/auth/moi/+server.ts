import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { Erreurs } from '$lib/server/erreurs';
import { validerSession } from '$lib/server/auth/service';
import { lireCookieSession } from '$lib/server/auth/cookie';

export const GET: RequestHandler = (event) =>
	avecErreurs(async () => {
		// locals si le hook est passé, sinon résolution directe (tests unitaires)
		let utilisateur = event.locals.utilisateur;
		if (!utilisateur) {
			const jeton = lireCookieSession(event.cookies);
			if (jeton) utilisateur = (await validerSession(jeton))?.utilisateur;
		}
		if (!utilisateur) throw Erreurs.nonAuthentifie();
		return json({ utilisateur });
	});
