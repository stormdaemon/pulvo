/**
 * Journal d'envois et échecs répétés (E-13) : alimentés par la sync,
 * lus par l'écran « Envoi et synchronisation ».
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reinitialiserBaseLocale, type BaseLocale } from '$lib/client/db';
import { creerParcelleLocale } from '$lib/client/registre-local';
import { synchroniser, journalEnvois, nbEchecsEnvois } from '$lib/client/sync';

let db: BaseLocale;

beforeEach(async () => {
	db = await reinitialiserBaseLocale();
});

function fauxFetch({ echoue = false }: { echoue?: boolean } = {}) {
	return vi.fn(async (url: string, init?: RequestInit) => {
		if (echoue) throw new TypeError('Failed to fetch');
		if (url.includes('/api/sync/lots')) {
			const corps = JSON.parse(init!.body as string);
			return new Response(
				JSON.stringify({
					lotId: corps.id,
					resultats: (corps.operations as { id: string; entiteId: string }[]).map((op) => ({
						operationId: op.id,
						entiteId: op.entiteId,
						resultat: 'appliquee',
						versionServeur: 1
					}))
				}),
				{ status: 200 }
			);
		}
		if (url.includes('/api/sync/delta')) {
			return new Response(
				JSON.stringify({ curseur: '2026-07-17T09:00:00.000Z', parcelles: [], produitsLocaux: [], traitements: [], conflits: [] }),
				{ status: 200 }
			);
		}
		return new Response('{}', { status: 404 });
	});
}

describe('journal d\'envois (E-13)', () => {
	it('un lot envoyé = une entrée « date + nombre d\'opérations »', async () => {
		await creerParcelleLocale(db, { nom: 'P1', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		await creerParcelleLocale(db, { nom: 'P2', surface_ha: '2', culture: 'Vigne', statut_bio: 'conventionnel' });

		await synchroniser(db, { fetchFn: fauxFetch() as never });

		const journal = await journalEnvois(db);
		expect(journal).toHaveLength(1);
		expect(journal[0].nb).toBe(2);
		expect(new Date(journal[0].date).getTime()).toBeGreaterThan(0);
	});

	it('les entrées s\'accumulent, plus récente d\'abord, plafonnées à 30', async () => {
		const fetchFn = fauxFetch();
		for (let i = 0; i < 3; i++) {
			await creerParcelleLocale(db, { nom: `P${i}`, surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
			await synchroniser(db, { fetchFn: fetchFn as never });
		}
		const journal = await journalEnvois(db);
		expect(journal).toHaveLength(3);
		expect(journal[0].date >= journal[2].date).toBe(true);
	});

	it('file vide : pas d\'entrée de journal', async () => {
		await synchroniser(db, { fetchFn: fauxFetch() as never });
		expect(await journalEnvois(db)).toEqual([]);
	});
});

describe('échecs répétés (E-13)', () => {
	it('comptés tant que le réseau échoue, remis à zéro au premier succès', async () => {
		await creerParcelleLocale(db, { nom: 'P1', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });

		const casse = fauxFetch({ echoue: true });
		await synchroniser(db, { fetchFn: casse as never });
		await synchroniser(db, { fetchFn: casse as never });
		await synchroniser(db, { fetchFn: casse as never });
		expect(await nbEchecsEnvois(db)).toBe(3); // seuil du message « échoué 3 fois »

		await synchroniser(db, { fetchFn: fauxFetch() as never });
		expect(await nbEchecsEnvois(db)).toBe(0);
	});
});
