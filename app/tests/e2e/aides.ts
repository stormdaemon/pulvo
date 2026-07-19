import type { Page } from '@playwright/test';
import postgres from 'postgres';

export const URL_BASE_TEST = 'postgres://pulvo:pulvo_dev@localhost:5433/pulvo_test';

/** E-mail unique par test : aucun nettoyage de base nécessaire. */
export function emailUnique(prefixe = 'e2e'): string {
	return `${prefixe}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.fr`;
}

/** Accès SQL direct à la base de test (préparation d'état : e-mail vérifié, SIRET…). */
export async function executerSql<T = unknown>(
	requete: (sql: ReturnType<typeof postgres>) => Promise<T>
): Promise<T> {
	const sql = postgres(URL_BASE_TEST, { max: 1, onnotice: () => {} });
	try {
		return await requete(sql);
	} finally {
		await sql.end();
	}
}

/** Inscription + onboarding complet (exploitation + parcelle), traitement sauté. */
export async function inscrireEtPreparer(
	page: Page,
	options: { email?: string; parcelle?: string } = {}
) {
	const email = options.email ?? emailUnique();
	await page.goto('/inscription');
	// attendre l'hydratation : un clic pré-hydratation déclenche la soumission
	// native du formulaire (rechargement à vide) au lieu du handler Svelte
	await page.waitForLoadState('networkidle');
	await page.getByLabel('Adresse e-mail').fill(email);
	await page.getByLabel('Mot de passe', { exact: true }).fill('vigne2026!');
	await page.getByRole('checkbox').check();
	await page.getByRole('button', { name: 'Créer mon compte gratuit' }).click();

	// E-04 — exploitation
	await page.getByLabel("Nom de l'exploitation").fill('Domaine des Fosses');
	await page.getByRole('radio', { name: 'Viticulture' }).click();
	await page.getByRole('button', { name: 'Continuer' }).click();

	// E-05 — première parcelle
	await page.getByLabel('Nom de la parcelle').fill(options.parcelle ?? 'Les Fosses');
	await page.getByLabel('Surface').fill('1,85');
	await page.getByRole('button', { name: 'Créer la parcelle' }).click();

	// E-06 — traitement sauté par défaut
	await page.getByRole('button', { name: 'Je saisirai mon premier traitement plus tard' }).click();
	await page.getByRole('button', { name: /Accéder à mon registre|Plus tard, accéder/ }).click();
	await page.waitForURL('**/app');
	return { email };
}

/** Saisit un traitement CUIVROL 2,5 kg/ha sur la première parcelle cochée. */
export async function saisirTraitement(page: Page, nomProduit = 'CUIVROL') {
	await page.getByRole('link', { name: 'Nouveau traitement' }).click();
	await page.getByRole('button', { name: /Rechercher un/ }).click();
	await page.getByPlaceholder('Nom du produit ou n° AMM').fill(nomProduit);
	await page.getByRole('button', { name: 'Produit introuvable ? Saisie manuelle' }).click();
	await page.getByLabel('Nom commercial').fill(nomProduit);
	await page.getByRole('button', { name: 'Utiliser ce produit' }).click();
	await page.getByLabel('Dose', { exact: true }).fill('2,5');
	const caseParcelle = page.locator('.parcelles input[type="checkbox"]').first();
	if (!(await caseParcelle.isChecked())) await caseParcelle.check();
	await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
	await page.waitForURL('**/app');
}
