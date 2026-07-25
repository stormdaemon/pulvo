import type { RequestHandler } from './$types';
import { avecErreurs, json, limiter, lireJson } from '$lib/server/http';

// Endpoint minimal du lead magnet « modèle Excel » (docs/02-seo.md § 5).
// Valide l'adresse e-mail et confirme la réception. Aucun stockage en base pour
// l'instant : on se contente de logger la demande.
// TODO : brancher l'envoi effectif du fichier (e-mail transactionnel + lien de
// téléchargement) et la séquence de nurturing décrite au § 5.2 du doc SEO.

/** Validation e-mail volontairement souple : une seule arobase, un point après. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		limiter(event, 'lead_magnet');
		const { email, profil } = await lireJson<{ email?: string; profil?: string }>(event.request);
		const adresse = email?.trim().toLowerCase() ?? '';

		if (!EMAIL.test(adresse)) {
			return json(
				{ recu: false, message: 'Adresse e-mail invalide. Vérifiez votre saisie.' },
				{ status: 400 }
			);
		}

		// TODO : envoyer le modèle Excel à `adresse` et enregistrer le lead.
		console.info('[lead-magnet] demande de modèle Excel', {
			email: adresse,
			profil: profil ?? 'non précisé'
		});

		return json({ recu: true });
	});
