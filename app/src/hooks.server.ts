import type { Handle } from '@sveltejs/kit';
import { dev } from '$app/environment';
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
 * La CSP est stricte : aucune source externe n'est autorisée — Pulvo
 * auto-héberge ses polices, ses images et son JavaScript (doc 06 § 1.3), et
 * n'embarque aucun script tiers. Seule exception nécessaire : `'unsafe-inline'`
 * pour les styles, car Svelte injecte des styles en ligne au rendu ; le risque
 * résiduel est faible (pas d'exécution de code) et sera levé le jour où l'on
 * passera aux nonces de style.
 *
 * `connect-src` autorise `self` uniquement : la PWA ne parle qu'à sa propre API.
 * `frame-ancestors 'none'` interdit l'encadrement (clickjacking) — doublé par
 * X-Frame-Options pour les navigateurs anciens.
 */
// En développement, Vite injecte des scripts en ligne et recourt à `eval` pour
// le rechargement à chaud : une CSP stricte empêcherait la page de s'hydrater.
// L'assouplissement ne concerne QUE `npm run dev` — la production reste stricte.
const SOURCES_SCRIPT = dev ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self'";

const CSP = [
	"default-src 'self'",
	"base-uri 'self'",
	"object-src 'none'",
	`script-src ${SOURCES_SCRIPT}`,
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data: blob:",
	"font-src 'self'",
	// En dev, le rechargement à chaud de Vite passe par un WebSocket local.
	dev ? "connect-src 'self' ws: wss:" : "connect-src 'self'",
	// Stripe Checkout est hébergé chez Stripe : on y redirige (navigation),
	// on ne l'encadre pas. Aucune exception de frame-src n'est donc requise.
	"form-action 'self' https://checkout.stripe.com",
	"frame-ancestors 'none'",
	"manifest-src 'self'",
	"worker-src 'self'",
	'upgrade-insecure-requests'
].join('; ');

const enTetesSecurite: Handle = async ({ event, resolve }) => {
	const reponse = await resolve(event);

	reponse.headers.set('Content-Security-Policy', CSP);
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
	return reponse;
};

/** Ordre : session d'abord (les endpoints en dépendent), puis en-têtes en sortie. */
export const handle: Handle = async ({ event, resolve }) =>
	session({ event, resolve: (e) => enTetesSecurite({ event: e, resolve }) });
