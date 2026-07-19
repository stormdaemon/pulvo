import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { inscrire } from '$lib/server/auth/service';
import { poserCookieSession } from '$lib/server/auth/cookie';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { email, motDePasse } = await lireJson<{ email?: string; motDePasse?: string }>(
			event.request
		);
		const res = await inscrire({ email: email ?? '', motDePasse: motDePasse ?? '' });
		poserCookieSession(event.cookies, res.jetonSession);
		return json({ utilisateur: res.utilisateur }, { status: 201 });
	});
