import { expect, test } from '@playwright/test';
import { inscrireEtPreparer } from './aides';

/**
 * Mode offline (E-12, R8 : zéro perte). Note d'environnement : en `vite dev` il
 * n'y a pas de service worker, donc charger un NOUVEL écran hors ligne échoue
 * (le navigateur ne peut pas récupérer le module de route). C'est le rôle du
 * service worker en production. Ces tests reproduisent donc le vrai scénario du
 * parcours : l'utilisateur est DÉJÀ sur l'écran quand le réseau tombe, et la
 * saisie locale continue de fonctionner sans aucune requête réseau.
 */
test.describe('Parcours 3 — mode offline (E-12, R8 : zéro perte)', () => {
	test('réseau perdu en pleine saisie : la saisie aboutit, badge orange, puis synchro au retour', async ({
		page,
		context
	}) => {
		await inscrireEtPreparer(page);

		// On ouvre l'écran de saisie EN LIGNE (la route est chargée)…
		await page.getByRole('link', { name: 'Nouveau traitement' }).click();
		await page.getByRole('button', { name: /Rechercher un/ }).click();
		await page.getByPlaceholder('Nom du produit ou n° AMM').fill('BOUILLIE BORDELAISE');
		await page.getByRole('button', { name: 'Produit introuvable ? Saisie manuelle' }).click();
		await page.getByLabel('Nom commercial').fill('BOUILLIE BORDELAISE');
		await page.getByRole('button', { name: 'Utiliser ce produit' }).click();

		// … puis le réseau tombe EN PLEINE saisie.
		await context.setOffline(true);
		await expect(
			page.getByText(/Hors ligne — vos saisies sont enregistrées sur ce téléphone/)
		).toBeVisible();

		// La saisie se termine rigoureusement à l'identique, sans réseau.
		await page.getByLabel('Dose', { exact: true }).fill('2,5');
		const caseParcelle = page.locator('.parcelles input[type="checkbox"]').first();
		if (!(await caseParcelle.isChecked())) await caseParcelle.check();
		await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
		await page.waitForURL('**/app');

		// Le traitement est là, avec le badge « En attente d'envoi ».
		await expect(page.getByText('BOUILLIE BORDELAISE — 2,5 kg/ha')).toBeVisible();
		await expect(page.getByText("En attente d'envoi").first()).toBeVisible();

		// Retour du réseau : synchro automatique, le badge s'éteint.
		await context.setOffline(false);
		await expect(page.getByText("En attente d'envoi")).toHaveCount(0, { timeout: 20_000 });

		// La donnée est bien remontée : elle survit à un rechargement complet.
		await page.reload();
		await expect(page.getByText('BOUILLIE BORDELAISE — 2,5 kg/ha')).toBeVisible();
	});

	test('les écrans déjà visités restent consultables hors ligne', async ({ page, context }) => {
		await inscrireEtPreparer(page);

		// Visite EN LIGNE des deux écrans pour charger leurs modules dans le navigateur.
		await page.getByRole('link', { name: 'Parcelles' }).click();
		await expect(page.getByText('Les Fosses')).toBeVisible();
		await page.getByRole('link', { name: 'Registre' }).click();
		await expect(page.getByRole('heading', { name: 'Domaine des Fosses' })).toBeVisible();

		// Hors ligne : la navigation entre écrans déjà chargés reste fluide, données locales.
		await context.setOffline(true);
		await page.getByRole('link', { name: 'Parcelles' }).click();
		await expect(page.getByText('Les Fosses')).toBeVisible();
		await expect(page.getByText('1,85 ha · Vigne')).toBeVisible(); // surface propre (pas 1,8500)
		await page.getByRole('link', { name: 'Registre' }).click();
		await expect(page.getByRole('heading', { name: 'Domaine des Fosses' })).toBeVisible();
	});
});
