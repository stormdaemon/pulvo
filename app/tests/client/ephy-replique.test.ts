/**
 * Réplique E-Phy locale (E-10) : chargement depuis GET /api/ephy/replique
 * (complet puis delta), fraîcheur 30 jours, section « Les plus utilisés ».
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reinitialiserBaseLocale, type BaseLocale } from '$lib/client/db';
import {
	chargerRepliqueEphy,
	synchroniserRepliqueEphy,
	rechercherProduitLocal,
	produitsPopulaires,
	repliquePerimee,
	dateRepliqueEphy
} from '$lib/client/recherche-produit';

let db: BaseLocale;

beforeEach(async () => {
	db = await reinitialiserBaseLocale();
});

/** Faux fetch répondant au contrat GET /api/ephy/replique. */
function fauxFetchReplique(corps: Record<string, unknown>, statut = 200) {
	return vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(corps), { status: statut }));
}

const produitApi = (id: string, nom: string, amm: string) => ({
	id,
	nom,
	amm,
	usages: [{ id: `u-${id}`, libelle: 'Mildiou', culture: 'Vigne', darJours: 21, doseNum: 2.5, doseUnite: 'kg_ha' }]
});

describe('synchroniserRepliqueEphy — chargement initial (réplique complète)', () => {
	it('sans version stockée : télécharge tout, écrit la table et les métas', async () => {
		const fetchFn = fauxFetchReplique({
			version: '2026-07-01',
			delta: false,
			produits: [produitApi('1', 'CUPROFIX AZ', '2100170'), produitApi('2', 'HÉLIOSOUFRE S', '9800225')]
		});

		const issue = await synchroniserRepliqueEphy(db, { fetchFn: fetchFn as never });

		expect(issue).toBe('complete');
		expect(await db.ephy_produits.count()).toBe(2);
		expect((await db.meta.get('version_ephy'))?.valeur).toBe('2026-07-01');
		expect(await dateRepliqueEphy(db)).toBeInstanceOf(Date);
		// les usages du contrat sont conservés (ligne DAR E-09)
		expect((await db.ephy_produits.get('1'))?.usages?.[0].darJours).toBe(21);
		// la recherche locale fonctionne immédiatement
		expect((await rechercherProduitLocal(db, 'cupro'))[0]?.nom_commercial).toBe('CUPROFIX AZ');
	});

	it('appelle l\'endpoint SANS ?depuis= au premier chargement', async () => {
		const fetchFn = fauxFetchReplique({ version: 'v1', delta: false, produits: [] });
		await synchroniserRepliqueEphy(db, { fetchFn: fetchFn as never });
		expect(fetchFn.mock.calls[0][0]).toBe('/api/ephy/replique');
	});
});

describe('synchroniserRepliqueEphy — delta depuis la version stockée', () => {
	it('passe ?depuis=<version>, upsert les changements sans vider la table', async () => {
		await chargerRepliqueEphy(db, {
			version: '2026-07-01',
			produits: [
				{ id: '1', numero_amm: '2100170', nom_commercial: 'CUPROFIX AZ', etat_autorisation: 'autorise', noms_alternatifs: [] },
				{ id: '2', numero_amm: '9800225', nom_commercial: 'ANCIEN NOM', etat_autorisation: 'autorise', noms_alternatifs: [] }
			]
		});
		// Anti-rebond : on force pour tester le delta lui-même.
		const fetchFn = fauxFetchReplique({
			version: '2026-08-01',
			delta: true,
			produits: [produitApi('2', 'NOUVEAU NOM', '9800225'), produitApi('3', 'NOUVEAU PRODUIT', '2000001')]
		});

		const issue = await synchroniserRepliqueEphy(db, { fetchFn: fetchFn as never, forcer: true });

		expect(issue).toBe('delta');
		expect(fetchFn.mock.calls[0][0]).toContain('?depuis=2026-07-01');
		expect((await db.ephy_produits.get('2'))?.nom_commercial).toBe('NOUVEAU NOM'); // upsert
		expect((await db.ephy_produits.get('1'))?.nom_commercial).toBe('CUPROFIX AZ'); // intact
		expect(await db.ephy_produits.count()).toBe(3);
		expect((await db.meta.get('version_ephy'))?.valeur).toBe('2026-08-01');
	});
});

describe('synchroniserRepliqueEphy — robustesse', () => {
	it('anti-rebond 24 h : pas de second appel si la réplique vient d\'être chargée', async () => {
		const premier = fauxFetchReplique({ version: 'v1', delta: false, produits: [produitApi('1', 'A', '1')] });
		await synchroniserRepliqueEphy(db, { fetchFn: premier as never });

		const second = fauxFetchReplique({ version: 'v2', delta: false, produits: [] });
		const issue = await synchroniserRepliqueEphy(db, { fetchFn: second as never });

		expect(issue).toBe('a_jour');
		expect(second).not.toHaveBeenCalled();
	});

	it('erreur réseau ou HTTP : « echec », la réplique existante est intacte', async () => {
		await chargerRepliqueEphy(db, {
			version: '2026-07-01',
			produits: [{ id: '1', numero_amm: '1', nom_commercial: 'GARDÉ', etat_autorisation: 'autorise', noms_alternatifs: [] }]
		});
		const fetchCasse = vi.fn(async () => {
			throw new TypeError('Failed to fetch');
		});
		expect(await synchroniserRepliqueEphy(db, { fetchFn: fetchCasse as never, forcer: true })).toBe('echec');
		expect(await db.ephy_produits.count()).toBe(1);

		const fetch500 = fauxFetchReplique({}, 500);
		expect(await synchroniserRepliqueEphy(db, { fetchFn: fetch500 as never, forcer: true })).toBe('echec');
		expect(await db.ephy_produits.count()).toBe(1);
	});
});

describe('fraîcheur de la réplique (bandeau E-10)', () => {
	it('pas de réplique : pas de bandeau (la recherche le signale déjà)', async () => {
		expect(await repliquePerimee(db)).toBe(false);
	});

	it('réplique de plus de 30 jours : périmée', async () => {
		await chargerRepliqueEphy(db, { version: 'v', produits: [] });
		const vieux = new Date(Date.now() - 45 * 86400_000).toISOString();
		await db.meta.put({ cle: 'date_replique_ephy', valeur: vieux });
		expect(await repliquePerimee(db)).toBe(true);
	});

	it('réplique récente : fraîche', async () => {
		await chargerRepliqueEphy(db, { version: 'v', produits: [] });
		expect(await repliquePerimee(db)).toBe(false);
	});
});

describe('produitsPopulaires — « Les plus utilisés » (repli local)', () => {
	it('matche les termes courants sur la réplique, autorisés seulement', async () => {
		await chargerRepliqueEphy(db, {
			version: 'v',
			produits: [
				{ id: '1', numero_amm: '2100170', nom_commercial: 'CUPROFIX AZ', etat_autorisation: 'autorise', noms_alternatifs: [] },
				{ id: '2', numero_amm: '9900000', nom_commercial: 'CUPROFIX RETIRÉ', etat_autorisation: 'retire', noms_alternatifs: [] },
				{ id: '3', numero_amm: '9800225', nom_commercial: 'HÉLIOSOUFRE S', etat_autorisation: 'autorise', noms_alternatifs: [] }
			]
		});

		const populaires = await produitsPopulaires(db);

		const noms = populaires.map((p) => p.nom_commercial);
		expect(noms).toContain('CUPROFIX AZ');
		expect(noms).toContain('HÉLIOSOUFRE S');
		expect(noms).not.toContain('CUPROFIX RETIRÉ');
	});

	it('réplique vide : liste vide (jamais de produit inventé)', async () => {
		expect(await produitsPopulaires(db)).toEqual([]);
	});
});
