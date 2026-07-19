import { test } from '@playwright/test';
import { inscrireEtPreparer, saisirTraitement } from './aides';

/**
 * QA visuelle : captures de chaque écran clé aux 3 breakpoints du doc 06
 * (mobile 375, tablette 768, desktop 1280), déposées dans tests/e2e/captures/.
 * Elles sont comparées aux specs du doc 06 lors de la revue — les écarts
 * relevés sont corrigés avant livraison.
 */
const BREAKPOINTS = [
	{ nom: 'mobile', largeur: 375, hauteur: 812 },
	{ nom: 'tablette', largeur: 768, hauteur: 1024 },
	{ nom: 'desktop', largeur: 1280, hauteur: 800 }
];

const PAGES_PUBLIQUES = [
	{ nom: 'landing', chemin: '/' },
	{ nom: 'tarifs', chemin: '/tarifs' },
	{ nom: 'fonctionnalites', chemin: '/fonctionnalites' },
	{ nom: 'blog', chemin: '/blog' },
	{ nom: 'pilier-obligation-2027', chemin: '/registre-phytosanitaire-obligatoire-2027' },
	{ nom: 'inscription', chemin: '/inscription' },
	{ nom: 'connexion', chemin: '/connexion' }
];

test.describe('QA visuelle — site public', () => {
	for (const bp of BREAKPOINTS) {
		test(`captures publiques ${bp.nom}`, async ({ page }) => {
			await page.setViewportSize({ width: bp.largeur, height: bp.hauteur });
			for (const p of PAGES_PUBLIQUES) {
				await page.goto(p.chemin);
				await page.waitForLoadState('networkidle');
				await page.screenshot({
					path: `tests/e2e/captures/${p.nom}-${bp.nom}.png`,
					fullPage: true
				});
			}
		});
	}
});

test.describe('QA visuelle — application', () => {
	test('captures app (mobile puis desktop)', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await inscrireEtPreparer(page);
		await saisirTraitement(page);

		const ecrans = [
			{ nom: 'app-registre', chemin: '/app' },
			{ nom: 'app-saisie', chemin: '/app/traitements/nouveau' },
			{ nom: 'app-parcelles', chemin: '/app/parcelles' },
			{ nom: 'app-registre-filtrable', chemin: '/app/registre' },
			{ nom: 'app-export', chemin: '/app/export' },
			{ nom: 'app-reglages', chemin: '/app/reglages' },
			{ nom: 'app-synchronisation', chemin: '/app/synchronisation' },
			{ nom: 'app-abonnement', chemin: '/app/abonnement' }
		];
		for (const bp of BREAKPOINTS) {
			await page.setViewportSize({ width: bp.largeur, height: bp.hauteur });
			for (const e of ecrans) {
				await page.goto(e.chemin);
				await page.waitForLoadState('networkidle');
				await page.screenshot({
					path: `tests/e2e/captures/${e.nom}-${bp.nom}.png`,
					fullPage: true
				});
			}
		}
	});
});
