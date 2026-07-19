import { beforeAll, beforeEach, afterAll, describe, expect, it, vi } from 'vitest';
import Stripe from 'stripe';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation } from '$lib/server/registre/exploitations';
import { creerParcelle } from '$lib/server/registre/parcelles';
import { creerTraitements } from '$lib/server/registre/traitements';
import {
	creerSessionCheckout,
	traiterEvenementStripe,
	executerJobEcheance,
	type StripeMinimal
} from '$lib/server/stripe/service';
import { definirStripePourTests } from '$lib/server/stripe/client';
import { POST as webhookPost } from '../src/routes/api/webhooks/stripe/+server';
import { fabriquerEvent, corps } from './helpers/http';

const sql = () => sqlClient();

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
});
afterAll(async () => {
	await closeDb();
});

const DANS_UN_AN = Math.floor(Date.now() / 1000) + 365 * 86400;

function stripeFactice(surcharges: Partial<Record<string, unknown>> = {}): StripeMinimal {
	return {
		customers: {
			create: vi.fn().mockResolvedValue({ id: 'cus_test' })
		},
		checkout: {
			sessions: {
				create: vi.fn().mockResolvedValue({ id: 'cs_test', url: 'https://checkout.stripe.com/test' })
			}
		},
		subscriptions: {
			retrieve: vi.fn().mockResolvedValue({
				id: 'sub_test',
				status: 'active',
				items: { data: [{ current_period_start: Math.floor(Date.now() / 1000), current_period_end: DANS_UN_AN }] }
			})
		},
		...surcharges
	} as StripeMinimal;
}

async function contexte() {
	const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	await sql()`UPDATE utilisateurs SET email_verifie_le = now()`;
	const exploitation = await creerExploitation(utilisateur.id, { nom: 'Domaine' });
	return { utilisateur, exploitation };
}

function evenement(type: string, objet: Record<string, unknown>, id = `evt_${crypto.randomUUID()}`) {
	return { id, type, data: { object: objet } } as never;
}

async function abonnementActif(exploitationId: string, stripe = stripeFactice()) {
	await traiterEvenementStripe(
		evenement('checkout.session.completed', {
			id: 'cs_test',
			customer: 'cus_test',
			subscription: 'sub_test',
			metadata: { exploitation_id: exploitationId }
		}),
		stripe
	);
}

// ---------------------------------------------------------------------------
// Checkout (E-19, E-20)
// ---------------------------------------------------------------------------

describe('stripe — checkout', () => {
	it('crée une session de paiement avec l’exploitation en metadata', async () => {
		const { utilisateur, exploitation } = await contexte();
		const stripe = stripeFactice();
		const { url } = await creerSessionCheckout(utilisateur.id, exploitation.id, stripe);
		expect(url).toBe('https://checkout.stripe.com/test');
		const args = (stripe.checkout.sessions.create as ReturnType<typeof vi.fn>).mock.calls[0][0];
		expect(args.metadata.exploitation_id).toBe(exploitation.id);
		expect(args.mode).toBe('subscription');
	});

	it('refuse si un abonnement est déjà vivant (E-20 : « Vous êtes déjà abonné »)', async () => {
		const { utilisateur, exploitation } = await contexte();
		await abonnementActif(exploitation.id);
		await expect(
			creerSessionCheckout(utilisateur.id, exploitation.id, stripeFactice())
		).rejects.toMatchObject({ code: 'deja_abonne' });
	});

	it('refuse si l’e-mail n’est pas vérifié (E-19)', async () => {
		const { utilisateur, exploitation } = await contexte();
		await sql()`UPDATE utilisateurs SET email_verifie_le = NULL`;
		await expect(
			creerSessionCheckout(utilisateur.id, exploitation.id, stripeFactice())
		).rejects.toMatchObject({ code: 'email_non_verifie' });
	});
});

// ---------------------------------------------------------------------------
// Webhooks (doc 04 § 6.2 : idempotence par stripe_event_id)
// ---------------------------------------------------------------------------

describe('stripe — webhooks', () => {
	it('checkout.session.completed : abonnement actif, formule standard', async () => {
		const { exploitation } = await contexte();
		await abonnementActif(exploitation.id);

		const [a] = await sql()`SELECT statut, stripe_subscription_id, periode_fin FROM abonnements`;
		expect(a.statut).toBe('actif');
		expect(a.stripe_subscription_id).toBe('sub_test');
		expect(new Date(a.periode_fin).getTime()).toBeGreaterThan(Date.now());

		const [e] = await sql()`SELECT formule FROM exploitations`;
		expect(e.formule).toBe('standard');

		const [ev] = await sql()`SELECT traite_le FROM stripe_evenements`;
		expect(ev.traite_le).not.toBeNull();
	});

	it('événement rejoué (même id Stripe) : absorbé sans double traitement', async () => {
		const { exploitation } = await contexte();
		const ev = evenement('checkout.session.completed', {
			id: 'cs_test', customer: 'cus_test', subscription: 'sub_test',
			metadata: { exploitation_id: exploitation.id }
		}, 'evt_fixe');
		await traiterEvenementStripe(ev, stripeFactice());
		await traiterEvenementStripe(ev, stripeFactice());
		expect((await sql()`SELECT id FROM abonnements`).length).toBe(1);
		expect((await sql()`SELECT stripe_event_id FROM stripe_evenements`).length).toBe(1);
	});

	it('double paiement (deux events distincts) : un seul abonnement vivant', async () => {
		const { exploitation } = await contexte();
		await abonnementActif(exploitation.id);
		// second checkout.session.completed avec un autre id d'événement et de subscription
		const stripe = stripeFactice({
			subscriptions: {
				retrieve: vi.fn().mockResolvedValue({
					id: 'sub_test2', status: 'active',
					items: { data: [{ current_period_start: Math.floor(Date.now() / 1000), current_period_end: DANS_UN_AN }] }
				})
			}
		});
		await traiterEvenementStripe(
			evenement('checkout.session.completed', {
				id: 'cs_test2', customer: 'cus_test', subscription: 'sub_test2',
				metadata: { exploitation_id: exploitation.id }
			}),
			stripe
		);
		const vivants = await sql()`
			SELECT id FROM abonnements WHERE statut IN ('actif', 'en_grace', 'resiliation_programmee')`;
		expect(vivants).toHaveLength(1);
		// l'événement excédentaire est marqué traité avec une erreur explicative
		const [ev2] = await sql()`
			SELECT erreur FROM stripe_evenements ORDER BY recu_le DESC LIMIT 1`;
		expect(ev2.erreur).toMatch(/déjà/i);
	});

	it('invoice.payment_failed : passage en grâce (14 jours, E-23)', async () => {
		const { exploitation } = await contexte();
		await abonnementActif(exploitation.id);
		await traiterEvenementStripe(
			evenement('invoice.payment_failed', { subscription: 'sub_test' }),
			stripeFactice()
		);
		const [a] = await sql()`SELECT statut, grace_jusqua, periode_fin FROM abonnements`;
		expect(a.statut).toBe('en_grace');
		expect(new Date(a.grace_jusqua).getTime()).toBeGreaterThan(new Date(a.periode_fin).getTime());
	});

	it('résiliation programmée (E-24) puis annulation de la résiliation', async () => {
		const { exploitation } = await contexte();
		await abonnementActif(exploitation.id);

		await traiterEvenementStripe(
			evenement('customer.subscription.updated', { id: 'sub_test', cancel_at_period_end: true }),
			stripeFactice()
		);
		let [a] = await sql()`SELECT statut, resilie_le FROM abonnements`;
		expect(a.statut).toBe('resiliation_programmee');
		expect(a.resilie_le).not.toBeNull();

		await traiterEvenementStripe(
			evenement('customer.subscription.updated', { id: 'sub_test', cancel_at_period_end: false }),
			stripeFactice()
		);
		[a] = await sql()`SELECT statut, resilie_le FROM abonnements`;
		expect(a.statut).toBe('actif');
		expect(a.resilie_le).toBeNull();
	});

	it('subscription.deleted : downgrade complet — 3 parcelles les plus utilisées conservées, membres retirés', async () => {
		const { utilisateur, exploitation } = await contexte();
		await abonnementActif(exploitation.id);

		// 4 parcelles ; P2 est la plus utilisée, P4 jamais
		const parcelles: Record<string, string> = {};
		for (const nom of ['P1', 'P2', 'P3', 'P4']) {
			const p = await creerParcelle(utilisateur.id, exploitation.id, {
				nom, surfaceHa: '1', culture: 'Vigne'
			});
			parcelles[nom] = p.id;
		}
		for (const [nom, fois] of [['P1', 1], ['P2', 3], ['P3', 2]] as const) {
			for (let i = 0; i < fois; i++) {
				await creerTraitements(utilisateur.id, exploitation.id, {
					lignes: [{ parcelleId: parcelles[nom], surfaceTraiteeHa: '1' }],
					produit: { nomSaisi: 'CUIVROL' },
					doseValeur: '1', doseUnite: 'kg_ha', dateTraitement: '2026-06-12'
				});
			}
		}
		// un second membre
		const { utilisateur: kevin } = await inscrire({ email: 'kevin@example.fr', motDePasse: 'kevin2026!' });
		await sql()`INSERT INTO membres_exploitation (exploitation_id, utilisateur_id, role)
			VALUES (${exploitation.id}, ${kevin.id}, 'membre')`;

		await traiterEvenementStripe(
			evenement('customer.subscription.deleted', { id: 'sub_test' }),
			stripeFactice()
		);

		const [e] = await sql()`SELECT formule FROM exploitations`;
		expect(e.formule).toBe('gratuit');
		const verrouillees = await sql()`
			SELECT nom FROM parcelles WHERE verrouillee_le IS NOT NULL ORDER BY nom`;
		expect(verrouillees.map((p) => p.nom)).toEqual(['P4']); // P1, P2, P3 utilisées → conservées
		const [membre] = await sql()`
			SELECT retire_le FROM membres_exploitation WHERE utilisateur_id = ${kevin.id}`;
		expect(membre.retire_le).not.toBeNull();
		// la pose du verrou est journalisée
		const revisionsVerrou = await sql()`SELECT id FROM revisions WHERE origine = 'verrouillage'`;
		expect(revisionsVerrou.length).toBe(1);
	});

	it('réabonnement après downgrade : les verrous sont levés (E-21)', async () => {
		const { utilisateur, exploitation } = await contexte();
		await abonnementActif(exploitation.id);
		for (const nom of ['P1', 'P2', 'P3', 'P4']) {
			await creerParcelle(utilisateur.id, exploitation.id, { nom, surfaceHa: '1', culture: 'Vigne' });
		}
		await traiterEvenementStripe(evenement('customer.subscription.deleted', { id: 'sub_test' }), stripeFactice());
		expect((await sql()`SELECT id FROM parcelles WHERE verrouillee_le IS NOT NULL`).length).toBe(1);

		// nouveau checkout : tout redevient consultable immédiatement
		const stripe = stripeFactice({
			subscriptions: {
				retrieve: vi.fn().mockResolvedValue({
					id: 'sub_test3', status: 'active',
					items: { data: [{ current_period_start: Math.floor(Date.now() / 1000), current_period_end: DANS_UN_AN }] }
				})
			}
		});
		await traiterEvenementStripe(
			evenement('checkout.session.completed', {
				id: 'cs3', customer: 'cus_test', subscription: 'sub_test3',
				metadata: { exploitation_id: exploitation.id }
			}),
			stripe
		);
		expect((await sql()`SELECT id FROM parcelles WHERE verrouillee_le IS NOT NULL`).length).toBe(0);
		const [e] = await sql()`SELECT formule FROM exploitations`;
		expect(e.formule).toBe('standard');
	});
});

// ---------------------------------------------------------------------------
// Job d'échéance quotidien (doc 04 § 6.1)
// ---------------------------------------------------------------------------

describe('stripe — job d’échéance', () => {
	it('expire les abonnements dont la période (et la grâce) est dépassée', async () => {
		const { exploitation } = await contexte();
		await abonnementActif(exploitation.id);
		await sql()`UPDATE abonnements SET periode_fin = now() - interval '1 day'`;

		await executerJobEcheance();

		const [a] = await sql()`SELECT statut FROM abonnements`;
		expect(a.statut).toBe('expire');
		const [e] = await sql()`SELECT formule FROM exploitations`;
		expect(e.formule).toBe('gratuit');
	});

	it('laisse vivre un abonnement en grâce non échue', async () => {
		const { exploitation } = await contexte();
		await abonnementActif(exploitation.id);
		await sql()`UPDATE abonnements SET statut = 'en_grace',
			periode_fin = now() - interval '1 day', grace_jusqua = now() + interval '10 days'`;

		await executerJobEcheance();

		const [a] = await sql()`SELECT statut FROM abonnements`;
		expect(a.statut).toBe('en_grace');
	});
});

// ---------------------------------------------------------------------------
// Endpoint webhook : signature vérifiée
// ---------------------------------------------------------------------------

describe('stripe — endpoint webhook', () => {
	it('rejette une signature invalide (400) et accepte une signature valide (200)', async () => {
		const { exploitation } = await contexte();
		process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret';
		definirStripePourTests(stripeFactice() as never);

		const payload = JSON.stringify(
			evenement('checkout.session.completed', {
				id: 'cs_sig', customer: 'cus_test', subscription: 'sub_sig',
				metadata: { exploitation_id: exploitation.id }
			})
		);

		const invalide = new Request('http://localhost/api/webhooks/stripe', {
			method: 'POST',
			headers: { 'stripe-signature': 't=1,v1=mauvaise' },
			body: payload
		});
		const reponseInvalide = await webhookPost({ request: invalide, locals: {}, cookies: { get: () => undefined } } as never);
		expect(reponseInvalide.status).toBe(400);

		const signature = new Stripe('sk_test_bidon').webhooks.generateTestHeaderString({
			payload,
			secret: 'whsec_test_secret'
		});
		const valide = new Request('http://localhost/api/webhooks/stripe', {
			method: 'POST',
			headers: { 'stripe-signature': signature },
			body: payload
		});
		const reponseValide = await webhookPost({ request: valide, locals: {}, cookies: { get: () => undefined } } as never);
		expect(reponseValide.status).toBe(200);
		expect((await corps(reponseValide)).recu).toBe(true);
	});

	it('erreur de traitement : propage 502 (Stripe rejoue) et trace l’événement non traité', async () => {
		await contexte();
		process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret';
		definirStripePourTests(stripeFactice() as never);
		const journal = vi.spyOn(console, 'error').mockImplementation(() => {});

		// checkout.session.completed SANS exploitation_id : traitement voué à échouer.
		const payload = JSON.stringify(
			evenement('checkout.session.completed', {
				id: 'cs_ko', customer: 'cus_test', subscription: 'sub_ko', metadata: {}
			})
		);
		const signature = new Stripe('sk_test_bidon').webhooks.generateTestHeaderString({
			payload,
			secret: 'whsec_test_secret'
		});
		const requete = new Request('http://localhost/api/webhooks/stripe', {
			method: 'POST',
			headers: { 'stripe-signature': signature },
			body: payload
		});

		const reponse = await webhookPost({ request: requete, locals: {}, cookies: { get: () => undefined } } as never);
		expect(reponse.status).toBe(502); // pas d'acquittement : Stripe rejouera

		// L'événement est resté en file (non traité) avec son erreur.
		const [ev] = await sql()`SELECT traite_le, erreur FROM stripe_evenements`;
		expect(ev.traite_le).toBeNull();
		expect(ev.erreur).toBeTruthy();
		journal.mockRestore();
	});
});
