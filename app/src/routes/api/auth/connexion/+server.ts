import type { RequestHandler } from './$types';
import { avecErreurs, identifiantClient, json, limiter, lireJson } from '$lib/server/http';
import { connecter } from '$lib/server/auth/service';
import { poserCookieSession } from '$lib/server/auth/cookie';
import { reinitialiserLimite } from '$lib/server/securite/limiteur';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { email, motDePasse } = await lireJson<{ email?: string; motDePasse?: string }>(
			event.request
		);
		// Anti-force brute : par IP ET par compte visé (une attaque distribuée sur
		// un seul compte reste freinée même en changeant d'adresse).
		limiter(event, 'connexion', email);

		const res = await connecter({ email: email ?? '', motDePasse: motDePasse ?? '' });

		// Connexion réussie : on efface les compteurs pour ne pas pénaliser
		// l'utilisateur légitime qui s'était trompé de mot de passe.
		reinitialiserLimite('connexion', identifiantClient(event));
		if (email) reinitialiserLimite('connexion', `cible:${email.trim().toLowerCase()}`);

		poserCookieSession(event.cookies, res.jetonSession);
		return json({ utilisateur: res.utilisateur });
	});
