import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { Erreurs } from '$lib/server/erreurs';
import { obtenirExploitationDe } from '$lib/server/registre/exploitations';
import { creerSessionPortail } from '$lib/server/stripe/service';

/** POST /api/abonnement/portail → { url } : session du portail client Stripe (E-23). */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const exploitation = await obtenirExploitationDe(utilisateur.id);
		if (!exploitation) throw Erreurs.introuvable();
		const { url } = await creerSessionPortail(utilisateur.id, exploitation.id);
		return json({ url });
	});
