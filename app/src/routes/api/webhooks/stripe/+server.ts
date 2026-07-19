import Stripe from 'stripe';
import type { RequestHandler } from './$types';
import { json } from '$lib/server/http';
import { getStripe } from '$lib/server/stripe/client';
import { traiterEvenementStripe } from '$lib/server/stripe/service';

/**
 * Webhook Stripe. Signature vérifiée, puis événement stocké (idempotent) et
 * traité. Les cas non rejouables (doublon, double abonnement) sont absorbés
 * silencieusement par `traiterEvenementStripe` (aucune exception). Une erreur
 * de traitement RÉELLE — transitoire (base indisponible) ou inattendue —
 * remonte ici : elle est tracée en base ET propagée en 502 pour que Stripe
 * rejoue l'événement (backoff natif, jusqu'à 3 jours). L'idempotence par
 * `stripe_event_id` garantit qu'un rejeu ne double jamais un traitement déjà
 * appliqué. Acquitter (200) dans ce cas laisserait un client payant sans mise
 * à niveau, sans aucun rejeu automatique.
 */
export const POST: RequestHandler = async (event) => {
	const secret = process.env.STRIPE_WEBHOOK_SECRET;
	if (!secret) {
		console.error('STRIPE_WEBHOOK_SECRET manquant.');
		return json({ code: 'configuration_manquante' }, { status: 500 });
	}

	const signature = event.request.headers.get('stripe-signature') ?? '';
	const corps = await event.request.text();

	let evenementStripe: Stripe.Event;
	try {
		evenementStripe = Stripe.webhooks.constructEvent(corps, signature, secret);
	} catch {
		return json({ code: 'signature_invalide', message: 'Signature Stripe invalide.' }, { status: 400 });
	}

	try {
		await traiterEvenementStripe(evenementStripe as never, getStripe());
	} catch (e) {
		// Échec réel : tracé en base (traite_le NULL) et signalé à Stripe pour rejeu.
		console.error('Erreur de traitement webhook Stripe :', e);
		return json(
			{ code: 'traitement_echoue', message: 'Traitement de l’événement impossible, à rejouer.' },
			{ status: 502 }
		);
	}
	return json({ recu: true });
};
