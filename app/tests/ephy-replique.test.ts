/**
 * Endpoints de la réplique E-Phy (E-10 hors ligne) :
 * - GET /api/ephy/replique?depuis=… — catalogue complet, delta, gzip ;
 * - GET /api/ephy/produits/[id] — fiche produit + usages complets.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync, strFromU8 } from 'fflate';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { closeDb, sqlClient } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { importerEphy } from '$lib/server/ephy/import';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import { GET as repliqueGet } from '../src/routes/api/ephy/replique/+server';
import { GET as produitGet } from '../src/routes/api/ephy/produits/[id]/+server';

const lire = (nom: string) =>
	readFileSync(fileURLToPath(new URL(`./fixtures/ephy/${nom}`, import.meta.url)), 'utf8');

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
	const import_ = await importerEphy({
		produitsCsv: lire('produits.csv'),
		usagesCsv: lire('usages.csv'),
		versionSource: '2026-07-28'
	});
	return { cookies, syncId: import_.syncId };
}

describe('GET /api/ephy/replique', () => {
	it('401 sans session', async () => {
		await contexte();
		const reponse = await repliqueGet(fabriquerEvent({ method: 'GET', url: 'http://localhost/api/ephy/replique' }) as never);
		expect(reponse.status).toBe(401);
	});

	it('renvoie le catalogue au contrat exact (version, delta, produits + usages)', async () => {
		const { cookies, syncId } = await contexte();
		const reponse = await repliqueGet(
			fabriquerEvent({ method: 'GET', cookies, url: 'http://localhost/api/ephy/replique' }) as never
		);
		expect(reponse.status).toBe(200);
		expect(reponse.headers.get('content-type')).toContain('application/json');
		expect(reponse.headers.get('content-encoding')).toBeNull();

		const charge = await corps(reponse);
		expect(charge.version).toBe(String(syncId));
		expect(charge.delta).toBe(false);
		expect(charge.produits).toHaveLength(6);

		const cuprofix = charge.produits.find((p: { amm: string }) => p.amm === '2160785');
		expect(cuprofix.nom).toBe('CUPROFIX 4G DISPERSS');
		expect(cuprofix.id).toMatch(/^[0-9a-f-]{36}$/);
		expect(cuprofix.usages.length).toBeGreaterThan(0);
		const usage = cuprofix.usages[0];
		expect(Object.keys(usage).sort()).toEqual(['culture', 'darJours', 'doseNum', 'doseUnite', 'id', 'libelle'].sort());
		expect(typeof usage.libelle).toBe('string');
	});

	it('depuis = version courante → delta true, produits vides', async () => {
		const { cookies, syncId } = await contexte();
		const reponse = await repliqueGet(
			fabriquerEvent({
				method: 'GET',
				cookies,
				url: `http://localhost/api/ephy/replique?depuis=${syncId}`
			}) as never
		);
		const charge = await corps(reponse);
		expect(charge).toEqual({ version: String(syncId), delta: true, produits: [] });
	});

	it('depuis obsolète → instantané complet (delta false)', async () => {
		const { cookies } = await contexte();
		const reponse = await repliqueGet(
			fabriquerEvent({
				method: 'GET',
				cookies,
				url: 'http://localhost/api/ephy/replique?depuis=999999'
			}) as never
		);
		const charge = await corps(reponse);
		expect(charge.delta).toBe(false);
		expect(charge.produits).toHaveLength(6);
	});

	it('sert en gzip quand le client l’accepte (même contenu décompressé)', async () => {
		const { cookies } = await contexte();
		const brut = fabriquerEvent({ method: 'GET', cookies, url: 'http://localhost/api/ephy/replique' });
		const avecGzip = {
			...brut,
			request: new Request(brut.url, { headers: { 'accept-encoding': 'gzip, br' } })
		};
		const reponse = await repliqueGet(avecGzip as never);
		expect(reponse.status).toBe(200);
		expect(reponse.headers.get('content-encoding')).toBe('gzip');

		const compresse = new Uint8Array(await reponse.arrayBuffer());
		const charge = JSON.parse(strFromU8(gunzipSync(compresse)));
		expect(charge.produits).toHaveLength(6);
	});
});

describe('GET /api/ephy/produits/[id]', () => {
	it('renvoie la fiche complète : identité, noms alternatifs, usages', async () => {
		const { cookies } = await contexte();
		const [p] = await sqlClient()`
			SELECT id FROM ephy_produits WHERE numero_amm = '2160785'`;
		const reponse = await produitGet(
			fabriquerEvent({
				method: 'GET',
				cookies,
				params: { id: p.id as string },
				url: `http://localhost/api/ephy/produits/${p.id}`
			}) as never
		);
		expect(reponse.status).toBe(200);
		const { produit } = await corps(reponse);
		expect(produit.numeroAmm).toBe('2160785');
		expect(produit.nomCommercial).toBe('CUPROFIX 4G DISPERSS');
		expect(produit.etatAutorisation).toBe('autorise');
		expect(produit.nomsAlternatifs).toEqual(['BORDEAUX CUP', 'CUPRO 4G']);
		expect(produit.usages.length).toBeGreaterThan(0);
		expect(produit.usages[0]).toHaveProperty('identifiantUsage');
		expect(produit.usages[0]).toHaveProperty('etat');
	});

	it('404 sur id inconnu ou mal formé ; 401 sans session', async () => {
		const { cookies } = await contexte();
		const inconnu = await produitGet(
			fabriquerEvent({
				method: 'GET',
				cookies,
				params: { id: crypto.randomUUID() },
				url: 'http://localhost/api/ephy/produits/x'
			}) as never
		);
		expect(inconnu.status).toBe(404);

		const malforme = await produitGet(
			fabriquerEvent({
				method: 'GET',
				cookies,
				params: { id: 'pas-un-uuid' },
				url: 'http://localhost/api/ephy/produits/pas-un-uuid'
			}) as never
		);
		expect(malforme.status).toBe(404);

		const anonyme = await produitGet(
			fabriquerEvent({
				method: 'GET',
				params: { id: crypto.randomUUID() },
				url: 'http://localhost/api/ephy/produits/x'
			}) as never
		);
		expect(anonyme.status).toBe(401);
	});
});
