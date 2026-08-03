/**
 * E-26 — POST /api/compte/suppression/demander : confirmation forte par mot de
 * passe. Aucun jeton suppression_compte (ni e-mail final) ne doit être émis
 * sans mot de passe valide, même avec une session active.
 */
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import { POST as demanderPost } from '../src/routes/api/compte/suppression/demander/+server';
import { derniersEmails, viderBoiteEmails } from '$lib/server/email/mailer';

const sql = () => sqlClient();

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
	viderBoiteEmails();
});
afterAll(async () => {
	await closeDb();
});

async function inscrireEtCookies(email = 'jm@example.fr', motDePasse = 'vigne2026!') {
	const event = fabriquerEvent({ body: { email, motDePasse } });
	await inscriptionPost(event as never);
	return { cookies: { pulvo_session: event.jar.get('pulvo_session')! } };
}

describe('POST /api/compte/suppression/demander — mot de passe requis (E-26)', () => {
	it('mot de passe correct : 202, jeton suppression_compte créé, e-mail final envoyé', async () => {
		const { cookies } = await inscrireEtCookies();
		const reponse = await demanderPost(
			fabriquerEvent({ cookies, body: { motDePasse: 'vigne2026!' } }) as never
		);
		expect(reponse.status).toBe(202);
		expect((await corps(reponse)).envoye).toBe(true);

		const [j] = await sql()`
			SELECT type FROM jetons_action WHERE type = 'suppression_compte'`;
		expect(j).toBeTruthy();
		// 1 e-mail de bienvenue à l'inscription + 1 e-mail final de suppression.
		const emails = derniersEmails();
		expect(emails).toHaveLength(2);
		expect(emails.at(-1)!.destinataire).toBe('jm@example.fr');
	});

	it('mot de passe incorrect : 401 identifiants_invalides, aucun jeton ni e-mail', async () => {
		const { cookies } = await inscrireEtCookies();
		const reponse = await demanderPost(
			fabriquerEvent({ cookies, body: { motDePasse: 'mauvais-mdp-2026' } }) as never
		);
		expect(reponse.status).toBe(401);
		const ko = await corps(reponse);
		expect(ko.code).toBe('identifiants_invalides');
		expect(ko.message).toBe('Mot de passe incorrect.');

		// Aucun jeton suppression_compte (le jeton verification_email de la
		// bienvenue, lui, existe depuis l'inscription).
		const [{ n }] = await sql()`
			SELECT count(*)::int AS n FROM jetons_action WHERE type = 'suppression_compte'`;
		expect(n).toBe(0);
		expect(derniersEmails()).toHaveLength(1);
	});

	it('champ motDePasse absent : 400 payload_invalide', async () => {
		const { cookies } = await inscrireEtCookies();
		const reponse = await demanderPost(fabriquerEvent({ cookies, body: {} }) as never);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('payload_invalide');

		const [{ n }] = await sql()`
			SELECT count(*)::int AS n FROM jetons_action WHERE type = 'suppression_compte'`;
		expect(n).toBe(0);
	});

	it('sans session : 401 non_authentifie', async () => {
		const reponse = await demanderPost(
			fabriquerEvent({ body: { motDePasse: 'vigne2026!' } }) as never
		);
		expect(reponse.status).toBe(401);
		expect((await corps(reponse)).code).toBe('non_authentifie');
	});
});
