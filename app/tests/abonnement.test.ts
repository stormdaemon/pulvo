/**
 * Gestion de l'abonnement (E-23, E-24) : portail Stripe, résiliation à
 * échéance, reprise, factures — services et endpoints, Stripe mocké.
 */
import { beforeAll, beforeEach, afterAll, describe, expect, it, vi } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation } from '$lib/server/registre/exploitations';
import {
	creerSessionPortail,
	programmerResiliation,
	annulerResiliation,
	listerFactures,
	traiterEvenementStripe,
	invaliderCacheFactures,
	type StripeMinimal
} from '$lib/server/stripe/service';
import { definirStripePourTests } from '$lib/server/stripe/client';
import { fabriquerEvent, corps } from './helpers/http';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import { POST as portailPost } from '../src/routes/api/abonnement/portail/+server';
import { POST as resiliationPost } from '../src/routes/api/abonnement/resiliation/+server';
import { POST as reprisePost } from '../src/routes/api/abonnement/reprise/+server';
import { GET as facturesGet } from '../src/routes/api/abonnement/factures/+server';

const sql = () => sqlClient();

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
	definirStripePourTests(undefined);
	invaliderCacheFactures();
});
afterAll(async () => {
	await closeDb();
});

const DANS_UN_AN = Math.floor(Date.now() / 1000) + 365 * 86400;

function stripeFactice(surcharges: Partial<Record<string, unknown>> = {}): StripeMinimal {
	return {
		customers: { create: vi.fn().mockResolvedValue({ id: 'cus_test' }) },
		checkout: {
			sessions: {
				create: vi.fn().mockResolvedValue({ id: 'cs_test', url: 'https://checkout.stripe.com/test' })
			}
		},
		billingPortal: {
			sessions: {
				create: vi.fn().mockResolvedValue({ url: 'https://billing.stripe.com/session/test' })
			}
		},
		subscriptions: {
			retrieve: vi.fn().mockResolvedValue({
				id: 'sub_test',
				status: 'active',
				items: { data: [{ current_period_start: Math.floor(Date.now() / 1000), current_period_end: DANS_UN_AN }] }
			}),
			update: vi.fn().mockResolvedValue({ id: 'sub_test' })
		},
		invoices: {
			list: vi.fn().mockResolvedValue({
				data: [
					{
						id: 'in_2',
						created: DANS_UN_AN - 100,
						amount_paid: 13900,
						status: 'paid',
						invoice_pdf: 'https://pay.stripe.com/invoice/in_2/pdf'
					},
					{
						id: 'in_1',
						created: DANS_UN_AN - 400,
						amount_paid: 13900,
						status: 'paid',
						invoice_pdf: null
					}
				]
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

async function abonnementActif(exploitationId: string, stripe = stripeFactice()) {
	await traiterEvenementStripe(
		{
			id: `evt_${crypto.randomUUID()}`,
			type: 'checkout.session.completed',
			data: {
				object: {
					id: 'cs_test',
					customer: 'cus_test',
					subscription: 'sub_test',
					metadata: { exploitation_id: exploitationId }
				}
			}
		} as never,
		stripe
	);
	return stripe;
}

/** Compte connecté via l'endpoint d'inscription (cookie de session). */
async function contexteEndpoint() {
	const inscription = fabriquerEvent({ body: { email: 'jm@example.fr', motDePasse: 'vigne2026!' } });
	await inscriptionPost(inscription as never);
	const cookies = { pulvo_session: inscription.jar.get('pulvo_session')! };
	const [u] = await sql()`SELECT id FROM utilisateurs`;
	await sql()`UPDATE utilisateurs SET email_verifie_le = now()`;
	const exploitation = await creerExploitation(u.id as string, { nom: 'Domaine' });
	return { cookies, utilisateurId: u.id as string, exploitation };
}

// ---------------------------------------------------------------------------
// Portail client (E-23)
// ---------------------------------------------------------------------------

describe('portail Stripe (E-23)', () => {
	it('crée une session portail pour le customer connu', async () => {
		const { utilisateur, exploitation } = await contexte();
		const stripe = await abonnementActif(exploitation.id);
		const { url } = await creerSessionPortail(utilisateur.id, exploitation.id, stripe);
		expect(url).toBe('https://billing.stripe.com/session/test');
		const args = (stripe.billingPortal.sessions.create as ReturnType<typeof vi.fn>).mock.calls[0][0];
		expect(args.customer).toBe('cus_test');
		expect(args.return_url).toContain('/app/abonnement');
	});

	it('404 sans abonnement', async () => {
		const { utilisateur, exploitation } = await contexte();
		await expect(
			creerSessionPortail(utilisateur.id, exploitation.id, stripeFactice())
		).rejects.toMatchObject({ code: 'introuvable' });
	});
});

// ---------------------------------------------------------------------------
// Résiliation programmée et reprise (E-24)
// ---------------------------------------------------------------------------

describe('résiliation et reprise (E-24)', () => {
	it('programme la résiliation à échéance et renvoie la date de fin', async () => {
		const { utilisateur, exploitation } = await contexte();
		const stripe = await abonnementActif(exploitation.id);

		const { ok, dateFin } = await programmerResiliation(utilisateur.id, exploitation.id, stripe);
		expect(ok).toBe(true);
		expect(new Date(dateFin).getTime()).toBeGreaterThan(Date.now());

		const update = stripe.subscriptions.update as ReturnType<typeof vi.fn>;
		expect(update).toHaveBeenCalledTimes(1);
		expect(update.mock.calls[0][0]).toBe('sub_test');
		expect(update.mock.calls[0][1]).toEqual({ cancel_at_period_end: true });

		// L'état local n'est PAS modifié par l'appel : il suit le webhook.
		const [a] = await sql()`SELECT statut FROM abonnements`;
		expect(a.statut).toBe('actif');
	});

	it('idempotent : une résiliation déjà programmée ne rappelle pas Stripe', async () => {
		const { utilisateur, exploitation } = await contexte();
		const stripe = await abonnementActif(exploitation.id);
		await programmerResiliation(utilisateur.id, exploitation.id, stripe);
		// Le webhook fait passer l'état local à resiliation_programmee.
		await traiterEvenementStripe(
			{
				id: `evt_${crypto.randomUUID()}`,
				type: 'customer.subscription.updated',
				data: { object: { id: 'sub_test', cancel_at_period_end: true } }
			} as never,
			stripe
		);
		await programmerResiliation(utilisateur.id, exploitation.id, stripe);
		expect(stripe.subscriptions.update as ReturnType<typeof vi.fn>).toHaveBeenCalledTimes(1);
	});

	it('la reprise annule la résiliation programmée ; idem. si déjà actif', async () => {
		const { utilisateur, exploitation } = await contexte();
		const stripe = await abonnementActif(exploitation.id);

		// Déjà actif : rien à faire, aucun appel Stripe.
		const deja = await annulerResiliation(utilisateur.id, exploitation.id, stripe);
		expect(deja.ok).toBe(true);
		expect(stripe.subscriptions.update as ReturnType<typeof vi.fn>).not.toHaveBeenCalled();

		await sql()`UPDATE abonnements SET statut = 'resiliation_programmee'`;
		const { ok } = await annulerResiliation(utilisateur.id, exploitation.id, stripe);
		expect(ok).toBe(true);
		const update = stripe.subscriptions.update as ReturnType<typeof vi.fn>;
		expect(update).toHaveBeenCalledTimes(1);
		expect(update.mock.calls[0][1]).toEqual({ cancel_at_period_end: false });
	});

	it('404 sans abonnement vivant', async () => {
		const { utilisateur, exploitation } = await contexte();
		await expect(
			programmerResiliation(utilisateur.id, exploitation.id, stripeFactice())
		).rejects.toMatchObject({ code: 'introuvable' });
		await expect(
			annulerResiliation(utilisateur.id, exploitation.id, stripeFactice())
		).rejects.toMatchObject({ code: 'introuvable' });
	});
});

// ---------------------------------------------------------------------------
// Factures (E-23)
// ---------------------------------------------------------------------------

describe('factures (E-23)', () => {
	it('renvoie les factures au contrat [{ id, date, montantCentimes, urlPdf }]', async () => {
		const { utilisateur, exploitation } = await contexte();
		const stripe = await abonnementActif(exploitation.id);

		const factures = await listerFactures(utilisateur.id, exploitation.id, stripe);
		expect(factures).toHaveLength(2);
		expect(factures[0]).toEqual({
			id: 'in_2',
			date: new Date((DANS_UN_AN - 100) * 1000).toISOString(),
			montantCentimes: 13900,
			urlPdf: 'https://pay.stripe.com/invoice/in_2/pdf'
		});
		expect(factures[1].urlPdf).toBeNull();

		const args = (stripe.invoices.list as ReturnType<typeof vi.fn>).mock.calls[0][0];
		expect(args).toMatchObject({ customer: 'cus_test', status: 'paid' });
	});

	it('met en cache : deux appels, une seule requête Stripe', async () => {
		const { utilisateur, exploitation } = await contexte();
		const stripe = await abonnementActif(exploitation.id);
		await listerFactures(utilisateur.id, exploitation.id, stripe);
		await listerFactures(utilisateur.id, exploitation.id, stripe);
		expect(stripe.invoices.list as ReturnType<typeof vi.fn>).toHaveBeenCalledTimes(1);
	});

	it('aucun abonnement → liste vide (pas une erreur)', async () => {
		const { utilisateur, exploitation } = await contexte();
		expect(await listerFactures(utilisateur.id, exploitation.id, stripeFactice())).toEqual([]);
	});
});

// ---------------------------------------------------------------------------
// Endpoints (auth + contrats de sortie)
// ---------------------------------------------------------------------------

describe('endpoints abonnement', () => {
	it('401 pour un anonyme sur les quatre routes', async () => {
		const anonyme = fabriquerEvent({ method: 'POST', body: {} });
		expect((await portailPost(anonyme as never)).status).toBe(401);
		expect((await resiliationPost(anonyme as never)).status).toBe(401);
		expect((await reprisePost(anonyme as never)).status).toBe(401);
		expect((await facturesGet(fabriquerEvent({ method: 'GET' }) as never)).status).toBe(401);
	});

	it('POST portail → { url } ; POST resiliation → { ok, dateFin } ; POST reprise → { ok } ; GET factures → tableau', async () => {
		const { cookies, exploitation } = await contexteEndpoint();
		const stripe = await abonnementActif(exploitation.id);
		definirStripePourTests(stripe as never);

		const reponsePortail = await portailPost(fabriquerEvent({ method: 'POST', cookies, body: {} }) as never);
		expect(reponsePortail.status).toBe(200);
		expect((await corps(reponsePortail)).url).toBe('https://billing.stripe.com/session/test');

		const reponseResiliation = await resiliationPost(
			fabriquerEvent({ method: 'POST', cookies, body: {} }) as never
		);
		expect(reponseResiliation.status).toBe(200);
		const resiliation = await corps(reponseResiliation);
		expect(resiliation.ok).toBe(true);
		expect(new Date(resiliation.dateFin).getTime()).toBeGreaterThan(Date.now());

		await sql()`UPDATE abonnements SET statut = 'resiliation_programmee'`;
		const reponseReprise = await reprisePost(
			fabriquerEvent({ method: 'POST', cookies, body: {} }) as never
		);
		expect(reponseReprise.status).toBe(200);
		expect((await corps(reponseReprise)).ok).toBe(true);

		const reponseFactures = await facturesGet(
			fabriquerEvent({ method: 'GET', cookies, url: 'http://localhost/api/abonnement/factures' }) as never
		);
		expect(reponseFactures.status).toBe(200);
		const factures = await corps(reponseFactures);
		expect(Array.isArray(factures)).toBe(true);
		expect(factures).toHaveLength(2);
		expect(factures[0].montantCentimes).toBe(13900);
	});

	it('404 portail sans abonnement', async () => {
		const { cookies } = await contexteEndpoint();
		const reponse = await portailPost(fabriquerEvent({ method: 'POST', cookies, body: {} }) as never);
		expect(reponse.status).toBe(404);
		expect((await corps(reponse)).code).toBe('introuvable');
	});
});
