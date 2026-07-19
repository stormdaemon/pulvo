import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { closeDb, sqlClient } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import {
	POST as exploitationsPost
} from '../src/routes/api/exploitations/+server';
import { GET as exploitationMoiGet } from '../src/routes/api/exploitations/moi/+server';
import {
	GET as parcellesGet,
	POST as parcellesPost
} from '../src/routes/api/exploitations/[id]/parcelles/+server';
import {
	PATCH as parcellePatch,
	DELETE as parcelleDelete
} from '../src/routes/api/parcelles/[id]/+server';
import {
	GET as traitementsGet,
	POST as traitementsPost
} from '../src/routes/api/exploitations/[id]/traitements/+server';
import { DELETE as traitementDelete } from '../src/routes/api/traitements/[id]/+server';

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
});
afterAll(async () => {
	await closeDb();
});

async function utilisateurConnecte(email = 'jm@example.fr') {
	const event = fabriquerEvent({ body: { email, motDePasse: 'vigne2026!' } });
	await inscriptionPost(event as never);
	return { pulvo_session: event.jar.get('pulvo_session')! };
}

async function exploitationCreee(cookies: Record<string, string>) {
	const event = fabriquerEvent({ cookies, body: { nom: 'Domaine des Fosses' } });
	const reponse = await exploitationsPost(event as never);
	return (await corps(reponse)).exploitation as { id: string };
}

const corpsTraitement = (parcelleId: string) => ({
	lignes: [{ parcelleId, surfaceTraiteeHa: '1.85' }],
	produit: { nomSaisi: 'CUIVROL' },
	doseValeur: '2.5',
	doseUnite: 'kg_ha',
	dateTraitement: '2026-06-12'
});

describe('endpoints registre', () => {
	it('POST /api/exploitations : 201 ; GET /api/exploitations/moi la renvoie', async () => {
		const cookies = await utilisateurConnecte();
		const creation = fabriquerEvent({ cookies, body: { nom: 'Domaine des Fosses' } });
		const reponse = await exploitationsPost(creation as never);
		expect(reponse.status).toBe(201);

		const moi = fabriquerEvent({ method: 'GET', cookies });
		const reponseMoi = await exploitationMoiGet(moi as never);
		expect(reponseMoi.status).toBe(200);
		const json = await corps(reponseMoi);
		expect(json.exploitation.nom).toBe('Domaine des Fosses');
		expect(json.exploitation.role).toBe('proprietaire');
	});

	it('sans authentification : 401 non_authentifie partout', async () => {
		const anonyme = fabriquerEvent({ body: { nom: 'X' } });
		expect((await exploitationsPost(anonyme as never)).status).toBe(401);
		const anonymeGet = fabriquerEvent({ method: 'GET' });
		expect((await exploitationMoiGet(anonymeGet as never)).status).toBe(401);
	});

	it('parcelles : POST 201, GET liste, quota 403 quota_parcelles à la 4e', async () => {
		const cookies = await utilisateurConnecte();
		const exploitation = await exploitationCreee(cookies);

		for (const nom of ['P1', 'P2', 'P3']) {
			const creation = fabriquerEvent({
				cookies,
				params: { id: exploitation.id },
				body: { nom, surfaceHa: '1.5', culture: 'Vigne' }
			});
			expect((await parcellesPost(creation as never)).status).toBe(201);
		}
		const quatrieme = fabriquerEvent({
			cookies,
			params: { id: exploitation.id },
			body: { nom: 'P4', surfaceHa: '1.5', culture: 'Vigne' }
		});
		const refus = await parcellesPost(quatrieme as never);
		expect(refus.status).toBe(403);
		expect((await corps(refus)).code).toBe('quota_parcelles');

		const liste = fabriquerEvent({ method: 'GET', cookies, params: { id: exploitation.id } });
		const reponseListe = await parcellesGet(liste as never);
		expect((await corps(reponseListe)).parcelles).toHaveLength(3);
	});

	it('parcelle : PATCH modifie, DELETE masque (204)', async () => {
		const cookies = await utilisateurConnecte();
		const exploitation = await exploitationCreee(cookies);
		const creation = fabriquerEvent({
			cookies,
			params: { id: exploitation.id },
			body: { nom: 'P1', surfaceHa: '1.5', culture: 'Vigne' }
		});
		const parcelle = (await corps(await parcellesPost(creation as never))).parcelle;

		const patch = fabriquerEvent({
			method: 'PATCH',
			cookies,
			params: { id: parcelle.id },
			body: { statutBio: 'bio' }
		});
		expect((await parcellePatch(patch as never)).status).toBe(200);

		const suppression = fabriquerEvent({ method: 'DELETE', cookies, params: { id: parcelle.id } });
		expect((await parcelleDelete(suppression as never)).status).toBe(204);
		const [p] = await sqlClient()`SELECT supprime_le FROM parcelles`;
		expect(p.supprime_le).not.toBeNull();
	});

	it('traitements : POST 201 (lignes créées), GET liste, DELETE 204', async () => {
		const cookies = await utilisateurConnecte();
		const exploitation = await exploitationCreee(cookies);
		const creationParcelle = fabriquerEvent({
			cookies,
			params: { id: exploitation.id },
			body: { nom: 'P1', surfaceHa: '1.85', culture: 'Vigne' }
		});
		const parcelle = (await corps(await parcellesPost(creationParcelle as never))).parcelle;

		const creation = fabriquerEvent({
			cookies,
			params: { id: exploitation.id },
			body: corpsTraitement(parcelle.id)
		});
		const reponse = await traitementsPost(creation as never);
		expect(reponse.status).toBe(201);
		const { traitements } = await corps(reponse);
		expect(traitements).toHaveLength(1);

		const liste = fabriquerEvent({ method: 'GET', cookies, params: { id: exploitation.id } });
		const reponseListe = await traitementsGet(liste as never);
		expect((await corps(reponseListe)).traitements).toHaveLength(1);

		const suppression = fabriquerEvent({
			method: 'DELETE',
			cookies,
			params: { id: traitements[0].id }
		});
		expect((await traitementDelete(suppression as never)).status).toBe(204);
	});

	it('traitement invalide : 400 payload_invalide avec message en français', async () => {
		const cookies = await utilisateurConnecte();
		const exploitation = await exploitationCreee(cookies);
		const creation = fabriquerEvent({
			cookies,
			params: { id: exploitation.id },
			body: { lignes: [], produit: {}, doseValeur: '0' }
		});
		const reponse = await traitementsPost(creation as never);
		expect(reponse.status).toBe(400);
		const json = await corps(reponse);
		expect(json.code).toBe('payload_invalide');
		expect(json.message).toBeTruthy();
	});
});
