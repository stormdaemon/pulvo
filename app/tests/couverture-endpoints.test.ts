/**
 * Complément de couverture : endpoints non exercés par les suites principales
 * (PATCH exploitation, PATCH traitement, checkout Stripe) — happy et sad paths.
 */
import { beforeAll, beforeEach, afterAll, describe, expect, it, vi } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import { POST as exploitationsPost } from '../src/routes/api/exploitations/+server';
import { PATCH as exploitationPatch } from '../src/routes/api/exploitations/[id]/+server';
import { POST as parcellesPost } from '../src/routes/api/exploitations/[id]/parcelles/+server';
import { POST as traitementsPost } from '../src/routes/api/exploitations/[id]/traitements/+server';
import { PATCH as traitementPatch } from '../src/routes/api/traitements/[id]/+server';
import { POST as checkoutPost } from '../src/routes/api/abonnement/checkout/+server';
import { definirStripePourTests } from '$lib/server/stripe/client';

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
	definirStripePourTests(undefined);
});
afterAll(async () => {
	await closeDb();
});

async function contexteComplet() {
	const inscription = fabriquerEvent({ body: { email: 'jm@example.fr', motDePasse: 'vigne2026!' } });
	await inscriptionPost(inscription as never);
	const cookies = { pulvo_session: inscription.jar.get('pulvo_session')! };
	const { exploitation } = await corps(
		await exploitationsPost(fabriquerEvent({ cookies, body: { nom: 'Domaine' } }) as never)
	);
	const { parcelle } = await corps(
		await parcellesPost(fabriquerEvent({
			cookies, params: { id: exploitation.id },
			body: { nom: 'P1', surfaceHa: '1.85', culture: 'Vigne' }
		}) as never)
	);
	const { traitements } = await corps(
		await traitementsPost(fabriquerEvent({
			cookies, params: { id: exploitation.id },
			body: {
				lignes: [{ parcelleId: parcelle.id, surfaceTraiteeHa: '1.85' }],
				produit: { nomSaisi: 'CUIVROL' },
				doseValeur: '2.5', doseUnite: 'kg_ha', dateTraitement: '2026-06-12'
			}
		}) as never)
	);
	return { cookies, exploitation, parcelle, traitement: traitements[0] };
}

describe('PATCH /api/exploitations/[id]', () => {
	it('modifie le SIRET (200) ; 400 si SIRET invalide ; 401 sans session', async () => {
		const { cookies, exploitation } = await contexteComplet();

		const ok = fabriquerEvent({
			method: 'PATCH', cookies, params: { id: exploitation.id },
			body: { siret: '12345678901234' }
		});
		expect((await exploitationPatch(ok as never)).status).toBe(200);
		const [e] = await sqlClient()`SELECT siret FROM exploitations`;
		expect(e.siret).toBe('12345678901234');

		const invalide = fabriquerEvent({
			method: 'PATCH', cookies, params: { id: exploitation.id }, body: { siret: 'abc' }
		});
		const reponse = await exploitationPatch(invalide as never);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('payload_invalide');

		const anonyme = fabriquerEvent({
			method: 'PATCH', params: { id: exploitation.id }, body: { nom: 'X' }
		});
		expect((await exploitationPatch(anonyme as never)).status).toBe(401);
	});
});

describe('PATCH /api/traitements/[id]', () => {
	it('modifie la dose (200) ; 404 sur id inconnu ; 400 dose négative', async () => {
		const { cookies, traitement } = await contexteComplet();

		const ok = fabriquerEvent({
			method: 'PATCH', cookies, params: { id: traitement.id }, body: { doseValeur: '3.1' }
		});
		expect((await traitementPatch(ok as never)).status).toBe(200);
		const [t] = await sqlClient()`SELECT dose_valeur FROM traitements`;
		expect(Number(t.dose_valeur)).toBeCloseTo(3.1);

		const inconnu = fabriquerEvent({
			method: 'PATCH', cookies, params: { id: crypto.randomUUID() }, body: { doseValeur: '1' }
		});
		expect((await traitementPatch(inconnu as never)).status).toBe(404);

		const negative = fabriquerEvent({
			method: 'PATCH', cookies, params: { id: traitement.id }, body: { doseValeur: '-1' }
		});
		expect((await traitementPatch(negative as never)).status).toBe(400);
	});
});

describe('POST /api/abonnement/checkout', () => {
	it('renvoie l’URL Stripe (200) ; 403 email non vérifié ; 401 sans session', async () => {
		const { cookies } = await contexteComplet();

		// e-mail non vérifié d'abord
		const nonVerifie = fabriquerEvent({ cookies, body: {} });
		const reponseNonVerifie = await checkoutPost(nonVerifie as never);
		expect(reponseNonVerifie.status).toBe(403);
		expect((await corps(reponseNonVerifie)).code).toBe('email_non_verifie');

		await sqlClient()`UPDATE utilisateurs SET email_verifie_le = now()`;
		definirStripePourTests({
			customers: { create: vi.fn().mockResolvedValue({ id: 'cus_x' }) },
			checkout: {
				sessions: { create: vi.fn().mockResolvedValue({ id: 'cs_x', url: 'https://checkout.stripe.com/x' }) }
			},
			subscriptions: { retrieve: vi.fn() }
		} as never);

		const ok = fabriquerEvent({ cookies, body: {} });
		const reponse = await checkoutPost(ok as never);
		expect(reponse.status).toBe(200);
		expect((await corps(reponse)).url).toBe('https://checkout.stripe.com/x');

		const anonyme = fabriquerEvent({ body: {} });
		expect((await checkoutPost(anonyme as never)).status).toBe(401);
	});
});
