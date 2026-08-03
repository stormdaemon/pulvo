import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { Erreurs } from '$lib/server/erreurs';
import { obtenirExploitationDe } from '$lib/server/registre/exploitations';
import { programmerResiliation } from '$lib/server/stripe/service';

/**
 * POST /api/abonnement/resiliation → { ok: true, dateFin } : programme la
 * résiliation à échéance (E-24). L'abonnement reste actif jusqu'à dateFin ;
 * l'état local suit via le webhook customer.subscription.updated.
 */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const exploitation = await obtenirExploitationDe(utilisateur.id);
		if (!exploitation) throw Erreurs.introuvable();
		const { ok, dateFin } = await programmerResiliation(utilisateur.id, exploitation.id);
		return json({ ok, dateFin });
	});
