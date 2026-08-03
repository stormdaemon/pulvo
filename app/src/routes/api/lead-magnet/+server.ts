import type { RequestHandler } from './$types';
import { sqlClient } from '$lib/server/db/client';
import { envoyerEmail, urlApp } from '$lib/server/email/mailer';
import { avecErreurs, json, limiter, lireJson } from '$lib/server/http';

/**
 * Lead magnet « modèle Excel de registre conforme » (docs/02-seo.md § 5).
 * Enregistre l'adresse dans `leads_magnet` (une seule fois — clé primaire
 * citext) et envoie le lien de téléchargement par e-mail.
 *
 * Anti-énumération : la réponse est strictement identique que l'adresse soit
 * nouvelle ou déjà connue — un appelant ne peut pas tester la présence d'une
 * adresse dans la table.
 */

/** Validation e-mail volontairement souple : une seule arobase, un point après. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Modèle statique généré par scripts/genere-modele-xlsx.mjs. */
const CHEMIN_MODELE = '/modeles/modele-registre-phytosanitaire.xlsx';

export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const { email, profil } = await lireJson<{ email?: string; profil?: string }>(event.request);
		const adresse = email?.trim().toLowerCase() ?? '';

		if (!EMAIL.test(adresse)) {
			return json(
				{ recu: false, message: 'Adresse e-mail invalide. Vérifiez votre saisie.' },
				{ status: 400 }
			);
		}
		// Limitation par IP ET par adresse visée (envoi d'e-mail : risque de spam).
		limiter(event, 'lead_magnet', adresse);

		const source = typeof profil === 'string' && profil.trim() ? profil.trim().slice(0, 100) : null;
		await sqlClient()`
			INSERT INTO leads_magnet (email, source) VALUES (${adresse}, ${source})
			ON CONFLICT (email) DO NOTHING`;

		const lien = `${urlApp()}${CHEMIN_MODELE}`;
		await envoyerEmail(
			{
				destinataire: adresse,
				sujet: 'Votre modèle de registre phytosanitaire (Excel, conforme 2027)',
				corps: [
					'Bonjour,',
					'',
					'Voici votre modèle de registre phytosanitaire au format Excel, conforme aux mentions de l’arrêté du 24 décembre 2025 — il est aussi joint à cet e-mail :',
					'',
					lien,
					'',
					'Mode d’emploi en 3 points :',
					'1. Renseignez le nom de votre exploitation et votre SIRET en haut de l’onglet « registre ».',
					'2. Une ligne par traitement et par parcelle : date, produit et n° AMM, dose et unité, culture, surface ou volume. La première ligne est un exemple à effacer.',
					'3. L’onglet « mentions » récapitule les obligations légales à connaître en cas de contrôle.',
					'',
					'Ce fichier est conforme. Si vous préférez le tableur, gardez-le, il est à vous. Et si après l’avoir rempli quinze fois depuis un tracteur vous voulez gagner du temps, Pulvo saisit un traitement en 30 secondes, même sans réseau :',
					`${urlApp()}/inscription`,
					'',
					'Une question ? Répondez à cet e-mail, nous lisons tout.',
					'',
					'L’équipe Pulvo'
				].join('\n')
			},
			{
				pieceJointeUrl: lien,
				pieceJointeNom: 'modele-registre-phytosanitaire-pulvo.xlsx'
			}
		);

		return json({ recu: true });
	});
