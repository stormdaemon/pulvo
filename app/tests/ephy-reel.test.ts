/**
 * Import E-Phy contre les VRAIES données ANSES (échantillon du fichier
 * `decisionamm-intrant-format-csv-…-utf8.zip` publié sur data.gouv.fr).
 *
 * Les tests `ephy.test.ts` valident la logique sur des fixtures maison ; celui-ci
 * garantit que le parseur encaisse le format réel, avec ses pièges :
 * apostrophe typographique dans « Etat d’autorisation », seconds noms séparés
 * par « | », dates JJ/MM/AAAA, états « AUTORISE »/« RETIRE » en capitales,
 * libellés d'usage « Culture*Trt*Cible » et unités « L/ha ».
 */
import { readFileSync } from 'node:fs';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations } from './helpers/db';
import { importerEphy } from '$lib/server/ephy/import';
import { rechercherProduits } from '$lib/server/ephy/recherche';

const sql = () => sqlClient();
const lire = (nom: string) => readFileSync(`tests/fixtures/ephy/${nom}`, 'utf8');

beforeAll(async () => {
	await appliquerMigrations();
});

beforeEach(async () => {
	await sql()`TRUNCATE ephy_noms_alternatifs, ephy_usages, ephy_produits, ephy_synchronisations RESTART IDENTITY CASCADE`;
});

afterAll(async () => {
	await closeDb();
});

async function importerReel() {
	return importerEphy({
		produitsCsv: lire('reel-produits.csv'),
		usagesCsv: lire('reel-usages.csv'),
		versionSource: 'test-reel-20260721'
	});
}

describe('E-Phy — format réel ANSES', () => {
	it("importe l'échantillon réel sans rejet", async () => {
		const bilan = await importerReel();
		expect(bilan.statut).toBe('succes');
		expect(bilan.nbProduits).toBeGreaterThan(10);

		const [{ n }] = await sql()`SELECT count(*)::int AS n FROM ephy_produits`;
		expect(n).toBeGreaterThan(10);
	});

	it("lit « Etat d’autorisation » malgré l'apostrophe typographique", async () => {
		await importerReel();
		// Sans cette lecture, tous les produits tomberaient dans le même état.
		const [{ n }] = await sql()`
			SELECT count(*)::int AS n FROM ephy_produits WHERE etat_autorisation = 'retire'`;
		expect(n).toBeGreaterThan(0);
		const retires = await sql()`
			SELECT date_retrait FROM ephy_produits
			WHERE etat_autorisation = 'retire' AND date_retrait IS NOT NULL LIMIT 1`;
		expect(retires.length).toBe(1); // date JJ/MM/AAAA convertie en date SQL
	});

	it('éclate les seconds noms commerciaux séparés par « | »', async () => {
		await importerReel();
		const [{ n }] = await sql()`SELECT count(*)::int AS n FROM ephy_noms_alternatifs`;
		expect(n).toBeGreaterThan(0);
		// aucun alias ne doit contenir le séparateur ni d'espaces parasites
		const alias = await sql()`SELECT nom FROM ephy_noms_alternatifs LIMIT 20`;
		for (const a of alias) {
			expect(a.nom).not.toContain('|');
			expect(a.nom).toBe(String(a.nom).trim());
		}
	});

	it('importe les usages avec dose, unité et DAR', async () => {
		await importerReel();
		const [{ n }] = await sql()`SELECT count(*)::int AS n FROM ephy_usages`;
		expect(n).toBeGreaterThan(10);

		const doses = await sql()`
			SELECT dose_retenue, dose_unite FROM ephy_usages
			WHERE dose_retenue IS NOT NULL AND dose_unite IS NOT NULL LIMIT 1`;
		expect(doses.length).toBe(1);
		// l'unité doit être référencée (jamais une valeur libre non déclarée)
		const [unite] = await sql()`
			SELECT libelle FROM unites_dose WHERE code = ${doses[0].dose_unite}`;
		expect(unite).toBeTruthy();
	});

	it('rend les produits réels trouvables par la recherche (nom et n° AMM)', async () => {
		await importerReel();
		const [produit] = await sql()`
			SELECT nom_commercial, numero_amm FROM ephy_produits
			WHERE etat_autorisation = 'autorise' LIMIT 1`;
		// … faute de produit autorisé dans l'échantillon, on prend n'importe lequel
		const cible = produit ?? (await sql()`SELECT nom_commercial, numero_amm FROM ephy_produits LIMIT 1`)[0];

		const parNom = await rechercherProduits(String(cible.nom_commercial).slice(0, 6));
		expect(parNom.length).toBeGreaterThan(0);

		// La recherche expose des champs en camelCase (contrat de l'API produit).
		const parAmm = await rechercherProduits(String(cible.numero_amm));
		expect(parAmm.some((p) => p.numeroAmm === cible.numero_amm)).toBe(true);
		// Le n° AMM exact doit arriver en tête (score maximal).
		expect(parAmm[0].numeroAmm).toBe(cible.numero_amm);
	});
});
