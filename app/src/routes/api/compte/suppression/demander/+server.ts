import type { RequestHandler } from './$types';
import { avecErreurs, json, limiter, lireJson } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { Erreurs } from '$lib/server/erreurs';
import { verifierMotDePasse } from '$lib/server/auth/service';
import { demanderSuppression } from '$lib/server/rgpd/suppression';

/**
 * E-26 écran 2 : déclenche l'envoi de l'e-mail de confirmation finale. Le jeton
 * ne transite QUE par e-mail — la réponse ne le renvoie jamais au client.
 * Confirmation forte : le mot de passe est revérifié AVANT d'émettre le jeton
 * (un tiers ayant accès à la session ne peut pas déclencher la suppression).
 */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		limiter(event, 'suppression_compte');
		const utilisateur = await exigerUtilisateur(event);
		const { motDePasse } = await lireJson<{ motDePasse?: unknown }>(event.request);
		if (typeof motDePasse !== 'string' || motDePasse.length === 0) {
			throw Erreurs.payloadInvalide('Le mot de passe est requis.');
		}
		await verifierMotDePasse(utilisateur.id, motDePasse);
		await demanderSuppression(utilisateur.id);
		return json({ envoye: true }, { status: 202 });
	});
