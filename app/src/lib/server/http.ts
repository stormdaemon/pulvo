import { json } from '@sveltejs/kit';
import { ErreurMetier, Erreurs } from './erreurs';

/** Lit et valide le corps JSON d'une requête ; 400 payload_invalide sinon. */
export async function lireJson<T = Record<string, unknown>>(request: Request): Promise<T> {
	try {
		const corps = await request.json();
		if (corps === null || typeof corps !== 'object') throw new Error();
		return corps as T;
	} catch {
		throw Erreurs.payloadInvalide();
	}
}

/** Exécute un handler et traduit les ErreurMetier en réponses JSON typées. */
export async function avecErreurs(fn: () => Promise<Response>): Promise<Response> {
	try {
		return await fn();
	} catch (e) {
		if (e instanceof ErreurMetier) {
			return json({ code: e.code, message: e.message }, { status: e.statutHttp });
		}
		console.error('Erreur inattendue :', e);
		return json(
			{ code: 'erreur_interne', message: 'Une erreur inattendue est survenue. Réessayez.' },
			{ status: 500 }
		);
	}
}

export { json };
