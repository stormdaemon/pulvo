import { expect, test } from '@playwright/test';
import { emailUnique, executerSql, inscrireEtPreparer, saisirTraitement } from './aides';

test.describe('Parcours 1-2 — découverte, inscription, onboarding (doc 03)', () => {
	test('landing → inscription → onboarding complet → registre', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { level: 1 })).toContainText(
			'Le registre phyto le plus simple de France.'
		);
		await page.getByRole('link', { name: 'Essayer gratuitement — sans carte bancaire' }).first().click();
		await expect(page).toHaveURL(/\/inscription/);

		await inscrireEtPreparer(page);
		await expect(page.getByText('Votre registre est prêt.')).toBeVisible();

		// premier traitement depuis le registre
		await saisirTraitement(page);
		await expect(page.getByText('CUIVROL — 2,5 kg/ha')).toBeVisible();
	});

	test("inscription refuse un doublon d'e-mail avec les liens d'action", async ({ page }) => {
		const email = emailUnique('doublon');
		await inscrireEtPreparer(page, { email });
		await page.context().clearCookies();

		await page.goto('/inscription');
		await page.waitForLoadState('networkidle');
		await page.getByLabel('Adresse e-mail').fill(email);
		await page.getByLabel('Mot de passe', { exact: true }).fill('vigne2026!');
		await page.getByRole('checkbox').check();
		await page.getByRole('button', { name: 'Créer mon compte gratuit' }).click();
		await expect(page.getByText('Un compte existe déjà avec cette adresse.')).toBeVisible();
		await expect(
			page.locator('.actions-doublon').getByRole('link', { name: 'Se connecter' })
		).toBeVisible();
	});

	test('connexion : erreur non énumérante puis succès', async ({ page }) => {
		const { email } = await inscrireEtPreparer(page);
		await page.context().clearCookies();

		await page.goto('/connexion');
		await page.waitForLoadState('networkidle');
		await page.getByLabel('Adresse e-mail').fill(email);
		await page.getByLabel('Mot de passe', { exact: true }).fill('mauvais-mdp!');
		const reponse = page.waitForResponse('**/api/auth/connexion');
		await page.getByRole('button', { name: 'Se connecter' }).click();
		console.log('statut connexion:', (await reponse).status());
		await expect(page.getByText('E-mail ou mot de passe incorrect.')).toBeVisible();

		await page.getByLabel('Mot de passe', { exact: true }).fill('vigne2026!');
		await page.getByRole('button', { name: 'Se connecter' }).click();
		await page.waitForURL('**/app');
	});
});

test.describe('Parcours 5 — quota et mur des 3 parcelles (E-18)', () => {
	test('la 4e parcelle affiche le mur, avec un refus non punitif', async ({ page }) => {
		await inscrireEtPreparer(page);
		for (const nom of ['P2', 'P3']) {
			await page.goto('/app/parcelles/nouvelle');
			await page.getByLabel('Nom de la parcelle').fill(nom);
			await page.getByLabel('Surface').fill('1');
			await page.getByRole('button', { name: 'Créer la parcelle' }).click();
			await page.waitForURL('**/app/parcelles');
		}
		await page.goto('/app/parcelles/nouvelle');
		await expect(page.getByText('Vous avez rempli vos 3 parcelles gratuites.')).toBeVisible();
		await expect(page.getByRole('link', { name: 'Passer au Standard — 139 €/an' })).toBeVisible();
		await expect(page.getByRole('link', { name: /Rester en gratuit/ })).toBeVisible();
	});
});

test.describe('Parcours 4 — export du registre conforme (E-16/E-17)', () => {
	test('préconditions puis export CSV avec les mentions obligatoires', async ({ page }) => {
		const { email } = await inscrireEtPreparer(page);
		await saisirTraitement(page);

		// e-mail vérifié via la base (le lien e-mail est couvert par les tests unitaires)
		await executerSql((sql) => sql`
			UPDATE utilisateurs SET email_verifie_le = now() WHERE email = ${email}`);
		await page.reload();

		await page.goto('/app/export');
		await page.getByRole('button', { name: 'Générer mon registre' }).click();

		// SIRET manquant : encart de saisie en place (E-16)
		await expect(page.getByLabel("SIRET de l'exploitation")).toBeVisible();
		await page.getByLabel("SIRET de l'exploitation").fill('12345678901234');

		const telechargements: string[] = [];
		page.on('download', (d) => telechargements.push(d.suggestedFilename()));
		await page.getByRole('button', { name: 'Enregistrer et générer' }).click();

		await expect(page.getByText(/Registre généré — 1 traitement/)).toBeVisible({ timeout: 20_000 });
		await page.getByRole('button', { name: 'Télécharger le CSV' }).click();
		await expect
			.poll(() => telechargements.some((t) => t.endsWith('.csv')), { timeout: 10_000 })
			.toBe(true);
	});
});

test.describe('Parcours 3 — choix d’un produit issu du catalogue E-Phy', () => {
	test('le produit choisi dans la recherche garde son nom jusque dans le registre', async ({
		page
	}) => {
		// Catalogue minimal côté serveur : la recherche doit renvoyer ce produit.
		await executerSql(
			(sql) => sql`
				INSERT INTO ephy_produits (numero_amm, nom_commercial, etat_autorisation)
				VALUES ('2100170', 'CUPROFIX AZ TEST', 'autorise')
				ON CONFLICT (numero_amm) DO NOTHING`
		);

		await inscrireEtPreparer(page);
		await page.getByRole('link', { name: 'Nouveau traitement' }).click();
		await page.getByRole('button', { name: /Rechercher un/ }).click();
		await page.getByPlaceholder('Nom du produit ou n° AMM').fill('CUPROFIX AZ TEST');

		// On choisit un résultat du catalogue (et non la saisie manuelle) : c'est ce
		// chemin qui perdait le nom du produit à cause du camelCase de l'API.
		await page.getByRole('button', { name: /CUPROFIX AZ TEST/ }).first().click();

		await page.getByLabel('Dose', { exact: true }).fill('2,5');
		const caseParcelle = page.locator('.parcelles input[type="checkbox"]').first();
		if (!(await caseParcelle.isChecked())) await caseParcelle.check();
		await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
		await page.waitForURL('**/app');

		// Le nom doit figurer dans le registre — et la ligne ne doit pas être rejetée.
		await expect(page.getByText(/CUPROFIX AZ TEST — 2,5 kg\/ha/)).toBeVisible();
		await expect(page.getByText('À vérifier')).toHaveCount(0);
	});
});
