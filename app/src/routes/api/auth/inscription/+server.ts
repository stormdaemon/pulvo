import type { RequestHandler } from './$types';
import { avecErreurs, json, limiter, lireJson } from '$lib/server/http';
import { demanderVerificationEmail, inscrire } from '$lib/server/auth/service';
import { poserCookieSession } from '$lib/server/auth/cookie';
import { envoyerEmail, urlApp } from '$lib/server/email/mailer';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { email, motDePasse } = await lireJson<{ email?: string; motDePasse?: string }>(
			event.request
		);
		// Anti-création massive de comptes.
		limiter(event, 'inscription');
		const res = await inscrire({ email: email ?? '', motDePasse: motDePasse ?? '' });
		poserCookieSession(event.cookies, res.jetonSession);

		// Bienvenue + lien de vérification (48 h). Jamais bloquant : si le mailer
		// est en panne, le compte est créé quand même — le bandeau E-03 permet de
		// redemander le lien (verification/demander).
		try {
			const jeton = await demanderVerificationEmail(res.utilisateur.id);
			await envoyerEmail({
				destinataire: res.utilisateur.email,
				sujet: 'Bienvenue sur Pulvo — confirmez votre e-mail',
				corps: [
					'Bonjour, et bienvenue sur Pulvo !',
					'',
					'Votre registre phytosanitaire est prêt : 3 parcelles gratuites, saisie d’un traitement en 30 secondes même sans réseau, et export conforme inclus.',
					'',
					'Une seule chose avant de commencer : confirmez votre adresse e-mail en cliquant sur ce lien (valable 48 h) :',
					`${urlApp()}/verification?jeton=${jeton}`,
					'',
					'Si vous n’êtes pas à l’origine de cette inscription, ignorez cet e-mail.',
					'',
					'L’équipe Pulvo'
				].join('\n')
			});
		} catch (e) {
			console.error('[inscription] échec de l’e-mail de bienvenue :', e);
		}

		return json({ utilisateur: res.utilisateur }, { status: 201 });
	});
