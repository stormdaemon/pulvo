import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { connecter } from '$lib/server/auth/service';
import { poserCookieSession } from '$lib/server/auth/cookie';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { email, motDePasse } = await lireJson<{ email?: string; motDePasse?: string }>(
			event.request
		);
		const res = await connecter({ email: email ?? '', motDePasse: motDePasse ?? '' });
		poserCookieSession(event.cookies, res.jetonSession);
		return json({ utilisateur: res.utilisateur });
	});
