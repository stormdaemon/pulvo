import type { RequestHandler } from './$types';
import { avecErreurs, json, limiter } from '$lib/server/http';
import { Erreurs } from '$lib/server/erreurs';
import { demanderVerificationEmail, validerSession } from '$lib/server/auth/service';
import { lireCookieSession } from '$lib/server/auth/cookie';
import { envoyerEmail, urlApp } from '$lib/server/email/mailer';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		limiter(event, 'verification_email');
		let utilisateur = event.locals.utilisateur;
		if (!utilisateur) {
			const jetonSession = lireCookieSession(event.cookies);
			if (jetonSession) utilisateur = (await validerSession(jetonSession))?.utilisateur;
		}
		if (!utilisateur) throw Erreurs.nonAuthentifie();

		const jeton = await demanderVerificationEmail(utilisateur.id);
		await envoyerEmail({
			destinataire: utilisateur.email,
			sujet: 'Confirmez votre adresse e-mail — Pulvo',
			corps: `Bonjour,\n\nPour confirmer votre adresse e-mail, cliquez sur ce lien (valable 48 h) :\n${urlApp()}/verification?jeton=${jeton}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.\n\nL'équipe Pulvo`
		});
		return json({ envoye: true }, { status: 202 });
	});
