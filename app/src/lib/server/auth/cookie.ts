import type { Cookies } from '@sveltejs/kit';

export const NOM_COOKIE_SESSION = 'pulvo_session';
const DUREE_COOKIE_S = 90 * 24 * 3600; // alignée sur la session en base (90 j glissants)

const OPTIONS = {
	path: '/',
	httpOnly: true,
	sameSite: 'lax',
	secure: process.env.NODE_ENV === 'production',
	maxAge: DUREE_COOKIE_S
} as const;

export function poserCookieSession(cookies: Cookies, jeton: string) {
	cookies.set(NOM_COOKIE_SESSION, jeton, OPTIONS);
}

export function effacerCookieSession(cookies: Cookies) {
	cookies.delete(NOM_COOKIE_SESSION, { path: '/' });
}

export function lireCookieSession(cookies: Cookies): string | undefined {
	return cookies.get(NOM_COOKIE_SESSION);
}
