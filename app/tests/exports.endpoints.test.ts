import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import { POST as exploitationsPost } from '../src/routes/api/exploitations/+server';
import {
	GET as exportsGet,
	POST as exportsPost
} from '../src/routes/api/exploitations/[id]/exports/+server';

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
});
afterAll(async () => {
	await closeDb();
});

async function contexte() {
	const inscription = fabriquerEvent({ body: { email: 'jm@example.fr', motDePasse: 'vigne2026!' } });
	await inscriptionPost(inscription as never);
	const cookies = { pulvo_session: inscription.jar.get('pulvo_session')! };
	const creation = fabriquerEvent({ cookies, body: { nom: 'Domaine' } });
	const { exploitation } = await corps(await exploitationsPost(creation as never));
	await sqlClient()`UPDATE utilisateurs SET email_verifie_le = now()`;
	await sqlClient()`UPDATE exploitations SET siret = '12345678901234'`;
	return { cookies, exploitation };
}

describe('endpoints exports', () => {
	it('POST : renvoie le fichier CSV en téléchargement avec somme de contrôle', async () => {
		const { cookies, exploitation } = await contexte();
		const event = fabriquerEvent({
			cookies,
			params: { id: exploitation.id },
			body: { type: 'registre', formatCode: 'registre_csv', formatVersion: 1 }
		});
		const reponse = await exportsPost(event as never);
		expect(reponse.status).toBe(200);
		expect(reponse.headers.get('content-type')).toContain('text/csv');
		expect(reponse.headers.get('content-disposition')).toContain('.csv');
		expect(reponse.headers.get('x-pulvo-somme-controle')).toMatch(/^[a-f0-9]{64}$/);
		expect(await reponse.text()).toContain('siret;');
	});

	it('POST : 403 email_non_verifie si l’e-mail n’est pas confirmé', async () => {
		const { cookies, exploitation } = await contexte();
		await sqlClient()`UPDATE utilisateurs SET email_verifie_le = NULL`;
		const event = fabriquerEvent({
			cookies,
			params: { id: exploitation.id },
			body: { type: 'registre', formatCode: 'registre_csv', formatVersion: 1 }
		});
		const reponse = await exportsPost(event as never);
		expect(reponse.status).toBe(403);
		expect((await corps(reponse)).code).toBe('email_non_verifie');
	});

	it('GET : liste l’historique des exports générés', async () => {
		const { cookies, exploitation } = await contexte();
		await exportsPost(fabriquerEvent({
			cookies,
			params: { id: exploitation.id },
			body: { type: 'registre', formatCode: 'registre_xml', formatVersion: 1 }
		}) as never);

		const liste = fabriquerEvent({ method: 'GET', cookies, params: { id: exploitation.id } });
		const reponse = await exportsGet(liste as never);
		expect(reponse.status).toBe(200);
		const { exports } = await corps(reponse);
		expect(exports).toHaveLength(1);
		expect(exports[0].format_code).toBe('registre_xml');
	});
});
