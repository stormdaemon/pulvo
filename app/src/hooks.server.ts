import type { Handle } from '@sveltejs/kit';
import { validerSession } from '$lib/server/auth/service';
import { lireCookieSession } from '$lib/server/auth/cookie';
import { demarrerPlanificateur } from '$lib/server/planificateur';

// Démarré une seule fois avec le processus serveur (échéances Stripe + E-Phy).
demarrerPlanificateur();

/**
 * Résout la session depuis le cookie à chaque requête et peuple `event.locals`.
 * Une session invalide ne bloque rien ici : chaque endpoint décide s'il exige
 * l'authentification (401 non_authentifie).
 */
const session: Handle = async ({ event, resolve }) => {
	const jeton = lireCookieSession(event.cookies);
	if (jeton) {
		const s = await validerSession(jeton);
		if (s) {
			event.locals.utilisateur = s.utilisateur;
			event.locals.sessionId = s.sessionId;
			event.locals.appareilId = s.appareilId;
		}
	}
	return resolve(event);
};

/**
 * En-têtes de sécurité (OWASP Secure Headers).
 *
 * La CSP elle-même n'est PAS posée ici mais dans `vite.config.ts`
 * (`kit.csp`) : SvelteKit doit pouvoir signer son script d'amorçage en ligne,
 * sans quoi les pages ne s'hydratent pas. On complète ici les en-têtes que
 * SvelteKit ne gère pas.
 */
const enTetesSecurite: Handle = async ({ event, resolve }) => {
	const reponse = await resolve(event);

	reponse.headers.set('X-Content-Type-Options', 'nosniff');
	reponse.headers.set('X-Frame-Options', 'DENY');
	reponse.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	// Aucune de ces API n'est utilisée par Pulvo (la géolocalisation de E-04 est
	// une saisie manuelle de département, pas une API navigateur).
	reponse.headers.set(
		'Permissions-Policy',
		'geolocation=(), camera=(), microphone=(), payment=(), usb=(), interest-cohort=()'
	);
	reponse.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
	// HSTS : posé aussi par Caddy, répété ici pour couvrir tout autre frontal.
	if (event.url.protocol === 'https:') {
		reponse.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
	}
	// Les réponses d'API ne doivent jamais être mises en cache par un intermédiaire.
	if (event.url.pathname.startsWith('/api/')) {
		reponse.headers.set('Cache-Control', 'no-store');
	}
	// Seul le domaine canonique est indexable : tant que pulvo.fr n'est pas en
	// service, le site est servi sur une URL technique (duckdns, IP, préprod)
	// qui ne doit JAMAIS entrer dans l'index de Google (contenu dupliqué vers un
	// canonical pulvo.fr + voisinage à réputation douteuse). Les humains
	// gardent un accès normal ; seuls les robots sont écartés.
	const hotesIndexables = new Set([
		'pulvo.fr',
		'www.pulvo.fr',
		'localhost',
		'127.0.0.1',
		'::1'
	]);
	if (!hotesIndexables.has(event.url.hostname)) {
		reponse.headers.set('X-Robots-Tag', 'noindex, nofollow');
	}
	return reponse;
};

/** Ordre : session d'abord (les endpoints en dépendent), puis en-têtes en sortie. */
export const handle: Handle = async ({ event, resolve }) =>
	session({ event, resolve: (e) => enTetesSecurite({ event: e, resolve }) });
