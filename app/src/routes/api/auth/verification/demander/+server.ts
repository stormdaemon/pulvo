import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { demanderVerificationEmail } from '$lib/server/auth/service';
import { envoyerEmail, urlApp } from '$lib/server/email/mailer';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);

		const jeton = await demanderVerificationEmail(utilisateur.id);
		await envoyerEmail({
			destinataire: utilisateur.email,
			sujet: 'Confirmez votre adresse e-mail — Pulvo',
			corps: `Bonjour,\n\nPour confirmer votre adresse e-mail, cliquez sur ce lien (valable 48 h) :\n${urlApp()}/verification?jeton=${jeton}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.\n\nL'équipe Pulvo`
		});
		return json({ envoye: true }, { status: 202 });
	});
