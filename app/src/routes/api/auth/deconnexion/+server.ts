import type { RequestHandler } from './$types';
import { avecErreurs } from '$lib/server/http';
import { revoquerSession } from '$lib/server/auth/service';
import { effacerCookieSession, lireCookieSession } from '$lib/server/auth/cookie';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const jeton = lireCookieSession(event.cookies);
		if (jeton) await revoquerSession(jeton);
		effacerCookieSession(event.cookies);
		return new Response(null, { status: 204 });
	});
