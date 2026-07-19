import type { RequestEvent } from '@sveltejs/kit';
import { Erreurs } from './erreurs';
import { validerSession, type UtilisateurPublic } from './auth/service';
import { lireCookieSession } from './auth/cookie';

/**
 * Récupère l'utilisateur authentifié : depuis locals (hook déjà passé),
 * sinon depuis le cookie (tests unitaires d'endpoints). 401 sinon.
 */
export async function exigerUtilisateur(
	event: Pick<RequestEvent, 'locals' | 'cookies'>
): Promise<UtilisateurPublic> {
	if (event.locals.utilisateur) return event.locals.utilisateur;
	const jeton = lireCookieSession(event.cookies);
	if (jeton) {
		const session = await validerSession(jeton);
		if (session) return session.utilisateur;
	}
	throw Erreurs.nonAuthentifie();
}
