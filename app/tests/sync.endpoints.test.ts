import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import { POST as exploitationsPost } from '../src/routes/api/exploitations/+server';
import { POST as lotPost } from '../src/routes/api/sync/lots/+server';
import { GET as deltaGet } from '../src/routes/api/sync/delta/+server';

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
});
afterAll(async () => {
	await closeDb();
});

const APPAREIL = '11111111-1111-4111-8111-111111111111';

async function contexte() {
	const inscription = fabriquerEvent({ body: { email: 'jm@example.fr', motDePasse: 'vigne2026!' } });
	await inscriptionPost(inscription as never);
	const cookies = { pulvo_session: inscription.jar.get('pulvo_session')! };
	await exploitationsPost(fabriquerEvent({ cookies, body: { nom: 'Domaine' } }) as never);
	return cookies;
}

function lotCreationParcelle(parcelleId: string) {
	return {
		id: crypto.randomUUID(),
		appareil: { id: APPAREIL },
		horlogeClient: new Date().toISOString(),
		operations: [
			{
				id: crypto.randomUUID(),
				entiteType: 'parcelle',
				entiteId: parcelleId,
				action: 'creation',
				chargeUtile: {
					id: parcelleId,
					nom: 'Les Fosses',
					surface_ha: '1.85',
					culture: 'Vigne',
					statut_bio: 'conventionnel',
					cree_le_client: new Date().toISOString(),
					modifie_le_client: new Date().toISOString()
				}
			}
		]
	};
}

describe('endpoints sync', () => {
	it('POST /api/sync/lots : 401 sans session, 200 avec résultats sinon', async () => {
		const anonyme = fabriquerEvent({ body: lotCreationParcelle(crypto.randomUUID()) });
		expect((await lotPost(anonyme as never)).status).toBe(401);

		const cookies = await contexte();
		const event = fabriquerEvent({ cookies, body: lotCreationParcelle(crypto.randomUUID()) });
		const reponse = await lotPost(event as never);
		expect(reponse.status).toBe(200);
		const json = await corps(reponse);
		expect(json.resultats[0].resultat).toBe('appliquee');
		expect(typeof json.decalageHorlogeSecondes).toBe('number');
	});

	it('POST /api/sync/lots : 400 payload_invalide sur enveloppe malformée', async () => {
		const cookies = await contexte();
		const event = fabriquerEvent({ cookies, body: { id: 'pas-un-uuid', operations: 'nimporte' } });
		const reponse = await lotPost(event as never);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('payload_invalide');
	});

	it('GET /api/sync/delta : instantané complet sans curseur, delta vide ensuite', async () => {
		const cookies = await contexte();
		const parcelleId = crypto.randomUUID();
		await lotPost(fabriquerEvent({ cookies, body: lotCreationParcelle(parcelleId) }) as never);

		// Premier passage : pas de curseur → tout l'état de l'exploitation
		const delta = fabriquerEvent({ method: 'GET', cookies, url: 'http://localhost/api/sync/delta' });
		const reponse = await deltaGet(delta as never);
		expect(reponse.status).toBe(200);
		const json = await corps(reponse);
		expect(json.parcelles.map((p: { id: string }) => p.id)).toContain(parcelleId);
		expect(json.curseur).toBeTruthy();

		// un second appel depuis le nouveau curseur ne renvoie plus rien
		const delta2 = fabriquerEvent({
			method: 'GET',
			cookies,
			url: `http://localhost/api/sync/delta?depuis=${encodeURIComponent(json.curseur)}`
		});
		const json2 = await corps(await deltaGet(delta2 as never));
		expect(json2.parcelles).toHaveLength(0);
	});
});
