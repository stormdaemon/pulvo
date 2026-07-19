import Stripe from 'stripe';
import type { RequestHandler } from './$types';
import { json } from '$lib/server/http';
import { getStripe } from '$lib/server/stripe/client';
import { traiterEvenementStripe } from '$lib/server/stripe/service';

/**
 * Webhook Stripe. Signature vérifiée, puis événement stocké (idempotent) et
 * traité. En cas d'erreur de traitement, l'événement reste en base avec son
 * erreur (file de retraitement) et on répond 200 : Stripe n'a pas besoin de
 * rejouer, NOUS rejouons depuis `stripe_evenements`.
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
		// Tracé en base avec son erreur — rejouable ; on acquitte pour éviter la tempête de retries.
		console.error('Erreur de traitement webhook Stripe :', e);
	}
	return json({ recu: true });
};
