import type { Handle } from '@sveltejs/kit';
import { validerSession } from '$lib/server/auth/service';
import { lireCookieSession } from '$lib/server/auth/cookie';

/**
 * Résout la session depuis le cookie à chaque requête et peuple `event.locals`.
 * Une session invalide ne bloque rien ici : chaque endpoint décide s'il exige
 * l'authentification (401 non_authentifie).
 */
export const handle: Handle = async ({ event, resolve }) => {
	const jeton = lireCookieSession(event.cookies);
	if (jeton) {
		const session = await validerSession(jeton);
		if (session) {
			event.locals.utilisateur = session.utilisateur;
			event.locals.sessionId = session.sessionId;
			event.locals.appareilId = session.appareilId;
		}
	}
	return resolve(event);
};
