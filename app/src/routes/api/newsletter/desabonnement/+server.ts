import type { RequestHandler } from './$types';
import { ErreurMetier } from '$lib/server/erreurs';
import { avecErreurs, json, limiter, lireJson } from '$lib/server/http';
import { desabonner, reabonner, verifierJetonDesabonnement } from '$lib/server/newsletter/service';

/**
 * POST /api/newsletter/desabonnement — désabonnement (défaut) ou réabonnement
 * (`action: 'reabonner'`) à la newsletter hebdomadaire. Route publique : le
 * jeton HMAC (lien reçu par e-mail) tient lieu d'authentification.
 * Idempotent : succès même si l'état demandé est déjà en place.
 */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { email, jeton, action } = await lireJson<{
			email?: string;
			jeton?: string;
			action?: string;
		}>(event.request);
		limiter(event, 'desabonnement', (email ?? '').trim().toLowerCase() || undefined);

		if (!email || !jeton || !verifierJetonDesabonnement(email, jeton)) {
			throw new ErreurMetier(
				'jeton_invalide',
				'Ce lien de désabonnement est invalide. Demandez un nouveau lien depuis le dernier e-mail reçu.',
				400
			);
		}

		if (action === 'reabonner') {
			await reabonner(email);
			return json({ ok: true, abonne: true });
		}
		await desabonner(email);
		return json({ ok: true, abonne: false });
	});
