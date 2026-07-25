import { json } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import { ErreurMetier, Erreurs } from './erreurs';
import { ipClient, verifierLimite, type ActionLimitee } from './securite/limiteur';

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

/**
 * Adresse identifiant le client, tolérante au contexte : `getClientAddress()`
 * n'existe que dans une vraie requête HTTP (absent des événements fabriqués par
 * les tests unitaires). Point d'entrée unique — ne jamais appeler
 * `getClientAddress()` directement ailleurs.
 */
export function identifiantClient(
	event: Pick<RequestEvent, 'request' | 'getClientAddress'>
): string {
	let adresse: string | undefined;
	try {
		adresse = event.getClientAddress?.();
	} catch {
		adresse = undefined;
	}
	return ipClient(event.request, adresse);
}

/**
 * Applique la limitation de débit à une requête (OWASP A07).
 * Par défaut la clé est l'IP du client ; `identifiantSupplementaire` permet de
 * cloisonner en plus par e-mail ou par compte visé (une attaque distribuée sur
 * un même compte est ainsi freinée même en changeant d'IP).
 */
export function limiter(
	event: Pick<RequestEvent, 'request' | 'getClientAddress'>,
	action: ActionLimitee,
	identifiantSupplementaire?: string
): void {
	const ip = identifiantClient(event);
	verifierLimite(action, ip);
	if (identifiantSupplementaire) {
		verifierLimite(action, `cible:${identifiantSupplementaire.trim().toLowerCase()}`);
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
