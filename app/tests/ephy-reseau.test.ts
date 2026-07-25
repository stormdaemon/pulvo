/**
 * Import E-Phy RÉEL depuis data.gouv.fr (réseau requis, ~4 Mo, ~1 min).
 * Ignoré par défaut pour garder la suite hermétique et rapide ; à lancer
 * volontairement pour vérifier que la chaîne complète tient toujours après une
 * évolution du jeu de données ANSES :
 *
 *   EPHY_RESEAU=1 npx vitest run tests/ephy-reseau.test.ts
 */
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations } from './helpers/db';
import { rafraichirEphy } from '$lib/server/ephy/telechargement';
import { rechercherProduits } from '$lib/server/ephy/recherche';

const actif = !!process.env.EPHY_RESEAU;
const sql = () => sqlClient();

beforeAll(async () => {
	if (actif) await appliquerMigrations();
});

afterAll(async () => {
	if (actif) await closeDb();
});

describe.skipIf(!actif)('E-Phy — chaîne complète contre data.gouv.fr', () => {
	it(
		'télécharge, importe le catalogue entier et rend les produits cherchables',
		async () => {
			await sql()`TRUNCATE ephy_noms_alternatifs, ephy_usages, ephy_produits, ephy_synchronisations RESTART IDENTITY CASCADE`;

			const r = await rafraichirEphy();
			expect(r.statut).toBe('succes');
			// Le catalogue réel contient ~15 000 produits : un ordre de grandeur
			// nettement inférieur signalerait un parseur qui décroche.
			expect(r.nbProduits ?? 0).toBeGreaterThan(10_000);
			expect(r.nbUsages ?? 0).toBeGreaterThan(5_000);

			// Recherche d'un produit très répandu en viticulture (cuivre).
			const resultats = await rechercherProduits('bouillie bordelaise');
			expect(resultats.length).toBeGreaterThan(0);

			// Journal de synchronisation renseigné (traçabilité, doc 04 § 2.7).
			const [journal] = await sql()`
				SELECT statut, nb_produits, version_source FROM ephy_synchronisations
				ORDER BY demarree_le DESC LIMIT 1`;
			expect(journal.statut).toBe('succes');
			expect(Number(journal.nb_produits)).toBeGreaterThan(10_000);
		},
		300_000
	);
});
