import Stripe from 'stripe';

let instance: Stripe | undefined;
let surchargeTest: Stripe | undefined;

export function getStripe(): Stripe {
	if (surchargeTest) return surchargeTest;
	if (!instance) {
		const cle = process.env.STRIPE_SECRET_KEY;
		if (!cle) throw new Error("Variable d'environnement manquante : STRIPE_SECRET_KEY");
		instance = new Stripe(cle, { maxNetworkRetries: 1, timeout: 20_000 });
	}
	return instance;
}

/** Injection d'un client factice — réservé aux tests. */
export function definirStripePourTests(stripe: Stripe | undefined) {
	surchargeTest = stripe;
}
