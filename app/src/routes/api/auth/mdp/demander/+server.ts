import type { RequestHandler } from './$types';
import { avecErreurs, json, limiter, lireJson } from '$lib/server/http';
import { demanderReinitialisationMdp } from '$lib/server/auth/service';
import { envoyerEmail, urlApp } from '$lib/server/email/mailer';

/** Répond 202 quoi qu'il arrive : ne révèle jamais si l'adresse existe. */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { email } = await lireJson<{ email?: string }>(event.request);
		limiter(event, 'mot_de_passe_oublie', email);
		if (email) {
			const jeton = await demanderReinitialisationMdp(email);
			if (jeton) {
				await envoyerEmail({
					destinataire: email.trim().toLowerCase(),
					sujet: 'Réinitialisez votre mot de passe — Pulvo',
					corps: `Bonjour,\n\nPour choisir un nouveau mot de passe, cliquez sur ce lien (valable 2 h) :\n${urlApp()}/mot-de-passe?jeton=${jeton}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe reste inchangé.\n\nL'équipe Pulvo`
				});
			}
		}
		return json({ envoye: true }, { status: 202 });
	});
