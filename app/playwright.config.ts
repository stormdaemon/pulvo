import { defineConfig, devices } from '@playwright/test';

/**
 * Tests end-to-end Pulvo. Le serveur dev tourne sur la base pulvo_test
 * (migrations déjà appliquées par les tests unitaires) ; chaque test crée son
 * propre compte avec un e-mail unique — pas de nettoyage nécessaire.
 */
export default defineConfig({
	testDir: 'tests/e2e',
	timeout: 60_000,
	fullyParallel: false,
	workers: 1,
	retries: 1,
	reporter: [['list']],
	use: {
		baseURL: 'http://localhost:5178',
		locale: 'fr-FR',
		trace: 'retain-on-failure'
	},
	projects: [
		{ name: 'mobile', use: { ...devices['Pixel 7'] } },
		{
			name: 'desktop',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
			testIgnore: /offline/
		}
	],
	webServer: {
		command: 'npx vite dev --port 5178 --strictPort',
		url: 'http://localhost:5178',
		reuseExistingServer: true,
		timeout: 120_000,
		env: {
			DATABASE_URL: 'postgres://pulvo:pulvo_dev@localhost:5433/pulvo_test',
			AUTH_SECRET: 'secret-e2e',
			// Les e2e créent des dizaines de comptes depuis la même adresse : le
			// limiteur est désactivé ici, sa logique est testée séparément.
			PULVO_LIMITEUR: 'off',
			// Aucune tâche de fond pendant les tests : l'amorçage du catalogue
			// E-Phy (téléchargement de 4 Mo) accaparerait le serveur au démarrage
			// et retarderait l'hydratation des pages.
			PULVO_JOBS: 'off',
			PUBLIC_APP_URL: 'http://localhost:5178',
			STRIPE_SECRET_KEY: 'sk_test_bidon',
			STRIPE_WEBHOOK_SECRET: 'whsec_bidon',
			STRIPE_PRICE_ID_ANNUEL: 'price_bidon'
		}
	}
});
