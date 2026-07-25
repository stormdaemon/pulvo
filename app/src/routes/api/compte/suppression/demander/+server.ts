import type { RequestHandler } from './$types';
import { avecErreurs, json, limiter } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { demanderSuppression } from '$lib/server/rgpd/suppression';

/**
 * E-26 écran 2 : déclenche l'envoi de l'e-mail de confirmation finale. Le jeton
 * ne transite QUE par e-mail — la réponse ne le renvoie jamais au client.
 */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		limiter(event, 'suppression_compte');
		const utilisateur = await exigerUtilisateur(event);
		await demanderSuppression(utilisateur.id);
		return json({ envoye: true }, { status: 202 });
	});
