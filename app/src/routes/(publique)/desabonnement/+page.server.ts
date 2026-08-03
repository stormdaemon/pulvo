import type { PageServerLoad } from './$types';
import { verifierJetonDesabonnement } from '$lib/server/newsletter/service';

/**
 * Vérifie le lien de désabonnement côté serveur (AUTH_SECRET ne quitte
 * jamais le serveur) : la page affiche la confirmation ou l'erreur.
 */
export const load: PageServerLoad = ({ url }) => {
	const email = (url.searchParams.get('email') ?? '').trim().toLowerCase();
	const jeton = url.searchParams.get('jeton') ?? '';
	const valide = Boolean(email && jeton && verifierJetonDesabonnement(email, jeton));
	return { email, jeton, valide };
};
