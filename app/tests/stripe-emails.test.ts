/**
 * E-mails transactionnels Stripe (E-23/E-24) : contenus exacts aux trois
 * déclencheurs, idempotence de l'e-mail de résiliation, et jamais bloquants
 * pour le webhook (échec du mailer absorbé, événement acquitté).
 */
import { beforeAll, beforeEach, afterAll, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/server/email/mailer', async (importOriginal) => {
	const original = await importOriginal<typeof import('$lib/server/email/mailer')>();
	return { ...original, envoyerEmail: vi.fn().mockResolvedValue(undefined) };
});

import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation } from '$lib/server/registre/exploitations';
import { traiterEvenementStripe, type StripeMinimal } from '$lib/server/stripe/service';
import { envoyerEmail } from '$lib/server/email/mailer';

const sql = () => sqlClient();
const mailerMock = vi.mocked(envoyerEmail);

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
	mailerMock.mockClear().mockResolvedValue(undefined);
});
afterAll(async () => {
	await closeDb();
});

const DANS_UN_AN = Math.floor(Date.now() / 1000) + 365 * 86400;

function stripeFactice(): StripeMinimal {
	return {
		customers: { create: vi.fn() },
		checkout: { sessions: { create: vi.fn() } },
		billingPortal: { sessions: { create: vi.fn() } },
		subscriptions: {
			retrieve: vi.fn().mockResolvedValue({
				id: 'sub_test',
				status: 'active',
				items: { data: [{ current_period_start: Math.floor(Date.now() / 1000), current_period_end: DANS_UN_AN }] }
			}),
			update: vi.fn()
		},
		invoices: { list: vi.fn() }
	} as StripeMinimal;
}

function evenement(type: string, objet: Record<string, unknown>, id = `evt_${crypto.randomUUID()}`) {
	return { id, type, data: { object: objet } } as never;
}

async function contexte() {
	const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	await sql()`UPDATE utilisateurs SET email_verifie_le = now()`;
	const exploitation = await creerExploitation(utilisateur.id, { nom: 'Domaine' });
	return { utilisateur, exploitation };
}

async function abonnementActif(exploitationId: string, utilisateurId: string) {
	await traiterEvenementStripe(
		evenement('checkout.session.completed', {
			id: 'cs_test',
			customer: 'cus_test',
			subscription: 'sub_test',
			metadata: { exploitation_id: exploitationId, utilisateur_id: utilisateurId }
		}),
		stripeFactice()
	);
}

describe('e-mails Stripe', () => {
	it('checkout.session.completed → « Bienvenue dans Pulvo Standard » à l’initiateur', async () => {
		const { utilisateur, exploitation } = await contexte();
		await abonnementActif(exploitation.id, utilisateur.id);

		expect(mailerMock).toHaveBeenCalledTimes(1);
		const email = mailerMock.mock.calls[0][0];
		expect(email.destinataire).toBe('jm@example.fr');
		expect(email.sujet).toBe('Bienvenue dans Pulvo Standard');
		expect(email.corps).toContain('parcelles illimitées');
		expect(email.corps).toContain('5 utilisateurs');
		expect(email.corps).toContain('48 h');
	});

	it('invoice.payment_failed → alerte grâce 14 jours + lien abonnement', async () => {
		const { utilisateur, exploitation } = await contexte();
		await abonnementActif(exploitation.id, utilisateur.id);
		mailerMock.mockClear();

		await traiterEvenementStripe(
			evenement('invoice.payment_failed', { subscription: 'sub_test' }),
			stripeFactice()
		);

		expect(mailerMock).toHaveBeenCalledTimes(1);
		const email = mailerMock.mock.calls[0][0];
		expect(email.sujet).toBe('Votre renouvellement a échoué — action requise');
		expect(email.corps).toContain('14 jours');
		expect(email.corps).toContain('/app/abonnement');
	});

	it('passage en resiliation_programmee → « C\'est noté » avec la date ; rejeu sans renvoi', async () => {
		const { utilisateur, exploitation } = await contexte();
		await abonnementActif(exploitation.id, utilisateur.id);
		mailerMock.mockClear();

		await traiterEvenementStripe(
			evenement('customer.subscription.updated', { id: 'sub_test', cancel_at_period_end: true }),
			stripeFactice()
		);
		expect(mailerMock).toHaveBeenCalledTimes(1);
		const email = mailerMock.mock.calls[0][0];
		expect(email.sujet).toMatch(/^C’est noté — votre abonnement reste actif jusqu’au .+$/);
		expect(email.corps).toContain('aucun prélèvement n’aura lieu');
		expect(email.corps).toContain('changer d’avis');

		// Même effet Stripe rejoué (autre id d'événement) : déjà en résiliation,
		// l'UPDATE ne retourne rien → pas de second e-mail.
		await traiterEvenementStripe(
			evenement('customer.subscription.updated', { id: 'sub_test', cancel_at_period_end: true }),
			stripeFactice()
		);
		expect(mailerMock).toHaveBeenCalledTimes(1);
	});

	it('mailer en échec : le webhook reste acquitté et l’état appliqué', async () => {
		const { utilisateur, exploitation } = await contexte();
		mailerMock.mockRejectedValueOnce(new Error('GAS indisponible'));

		await traiterEvenementStripe(
			evenement('checkout.session.completed', {
				id: 'cs_test',
				customer: 'cus_test',
				subscription: 'sub_test',
				metadata: { exploitation_id: exploitation.id, utilisateur_id: utilisateur.id }
			}),
			stripeFactice()
		);

		const [a] = await sql()`SELECT statut FROM abonnements`;
		expect(a.statut).toBe('actif');
		const [ev] = await sql()`SELECT traite_le, erreur FROM stripe_evenements`;
		expect(ev.traite_le).not.toBeNull();
		expect(ev.erreur).toBeNull();
	});
});
