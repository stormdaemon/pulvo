import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { Erreurs } from '$lib/server/erreurs';
import { obtenirExploitationDe } from '$lib/server/registre/exploitations';
import { annulerResiliation } from '$lib/server/stripe/service';

/**
 * POST /api/abonnement/reprise → { ok: true } : annule une résiliation
 * programmée (E-24, « changer d'avis en un clic »). Idempotent.
 */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const exploitation = await obtenirExploitationDe(utilisateur.id);
		if (!exploitation) throw Erreurs.introuvable();
		const { ok } = await annulerResiliation(utilisateur.id, exploitation.id);
		return json({ ok });
	});
