# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: offline.spec.ts >> Parcours 3 — mode offline (E-12, R8 : zéro perte) >> réseau perdu en pleine saisie : la saisie aboutit, badge orange, puis synchro au retour
- Location: tests\e2e\offline.spec.ts:13:2

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: locator.click: Test timeout of 60000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Créer mon compte gratuit' })
    - locator resolved to <button disabled type="submit" aria-busy="false" class="bouton primaire taille-L svelte-1tfbgte pleine-largeur">…</button>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is not enabled
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is not enabled
    - retrying click action
      - waiting 100ms
    113 × waiting for element to be visible, enabled and stable
        - element is not enabled
      - retrying click action
        - waiting 500ms

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - link "Pulvo" [ref=e4] [cursor=pointer]:
    - /url: /
    - img "Pulvo" [ref=e5]
  - generic [ref=e6]:
    - heading "Créer votre compte gratuit" [level=1] [ref=e7]
    - generic [ref=e8]:
      - generic [ref=e9]:
        - generic [ref=e10]: Adresse e-mail
        - textbox "Adresse e-mail" [ref=e12]:
          - /placeholder: jean.martin@exemple.fr
          - text: e2e-1784994192497-726499@example.fr
      - generic [ref=e13]:
        - generic [ref=e14]:
          - generic [ref=e15]: Mot de passe
          - textbox "Mot de passe" [ref=e17]: vigne2026!
        - button "Afficher le mot de passe" [ref=e18] [cursor=pointer]:
          - img [ref=e19]
      - generic [ref=e22]:
        - checkbox "J'accepte les conditions d'utilisation et la politique de confidentialité." [checked] [active] [ref=e23]
        - generic [ref=e24]:
          - text: J'accepte les
          - link "conditions d'utilisation" [ref=e25] [cursor=pointer]:
            - /url: /cgu
          - text: et la
          - link "politique de confidentialité" [ref=e26] [cursor=pointer]:
            - /url: /confidentialite
          - text: .
      - button "Créer mon compte gratuit" [disabled] [ref=e27]
      - paragraph [ref=e28]: Gratuit, sans carte bancaire, sans engagement.
      - link "Déjà un compte ? Se connecter" [ref=e29] [cursor=pointer]:
        - /url: /connexion
  - contentinfo [ref=e30]:
    - link "Conditions d'utilisation" [ref=e31] [cursor=pointer]:
      - /url: /cgu
    - text: ·
    - link "Confidentialité" [ref=e32] [cursor=pointer]:
      - /url: /confidentialite
```

# Test source

```ts
  1  | import type { Page } from '@playwright/test';
  2  | import postgres from 'postgres';
  3  | 
  4  | export const URL_BASE_TEST = 'postgres://pulvo:pulvo_dev@localhost:5433/pulvo_test';
  5  | 
  6  | /** E-mail unique par test : aucun nettoyage de base nécessaire. */
  7  | export function emailUnique(prefixe = 'e2e'): string {
  8  | 	return `${prefixe}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.fr`;
  9  | }
  10 | 
  11 | /** Accès SQL direct à la base de test (préparation d'état : e-mail vérifié, SIRET…). */
  12 | export async function executerSql<T = unknown>(
  13 | 	requete: (sql: ReturnType<typeof postgres>) => Promise<T>
  14 | ): Promise<T> {
  15 | 	const sql = postgres(URL_BASE_TEST, { max: 1, onnotice: () => {} });
  16 | 	try {
  17 | 		return await requete(sql);
  18 | 	} finally {
  19 | 		await sql.end();
  20 | 	}
  21 | }
  22 | 
  23 | /** Inscription + onboarding complet (exploitation + parcelle), traitement sauté. */
  24 | export async function inscrireEtPreparer(
  25 | 	page: Page,
  26 | 	options: { email?: string; parcelle?: string } = {}
  27 | ) {
  28 | 	const email = options.email ?? emailUnique();
  29 | 	await page.goto('/inscription');
  30 | 	// attendre l'hydratation : un clic pré-hydratation déclenche la soumission
  31 | 	// native du formulaire (rechargement à vide) au lieu du handler Svelte
  32 | 	await page.waitForLoadState('networkidle');
  33 | 	await page.getByLabel('Adresse e-mail').fill(email);
  34 | 	await page.getByLabel('Mot de passe', { exact: true }).fill('vigne2026!');
  35 | 	await page.getByRole('checkbox').check();
> 36 | 	await page.getByRole('button', { name: 'Créer mon compte gratuit' }).click();
     |                                                                       ^ Error: locator.click: Test timeout of 60000ms exceeded.
  37 | 
  38 | 	// E-04 — exploitation
  39 | 	await page.getByLabel("Nom de l'exploitation").fill('Domaine des Fosses');
  40 | 	await page.getByRole('radio', { name: 'Viticulture' }).click();
  41 | 	await page.getByRole('button', { name: 'Continuer' }).click();
  42 | 
  43 | 	// E-05 — première parcelle
  44 | 	await page.getByLabel('Nom de la parcelle').fill(options.parcelle ?? 'Les Fosses');
  45 | 	await page.getByLabel('Surface').fill('1,85');
  46 | 	await page.getByRole('button', { name: 'Créer la parcelle' }).click();
  47 | 
  48 | 	// E-06 — traitement sauté par défaut
  49 | 	await page.getByRole('button', { name: 'Je saisirai mon premier traitement plus tard' }).click();
  50 | 	await page.getByRole('button', { name: /Accéder à mon registre|Plus tard, accéder/ }).click();
  51 | 	await page.waitForURL('**/app');
  52 | 	return { email };
  53 | }
  54 | 
  55 | /** Saisit un traitement CUIVROL 2,5 kg/ha sur la première parcelle cochée. */
  56 | export async function saisirTraitement(page: Page, nomProduit = 'CUIVROL') {
  57 | 	await page.getByRole('link', { name: 'Nouveau traitement' }).click();
  58 | 	await page.getByRole('button', { name: /Rechercher un/ }).click();
  59 | 	await page.getByPlaceholder('Nom du produit ou n° AMM').fill(nomProduit);
  60 | 	await page.getByRole('button', { name: 'Produit introuvable ? Saisie manuelle' }).click();
  61 | 	await page.getByLabel('Nom commercial').fill(nomProduit);
  62 | 	await page.getByRole('button', { name: 'Utiliser ce produit' }).click();
  63 | 	await page.getByLabel('Dose', { exact: true }).fill('2,5');
  64 | 	const caseParcelle = page.locator('.parcelles input[type="checkbox"]').first();
  65 | 	if (!(await caseParcelle.isChecked())) await caseParcelle.check();
  66 | 	await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  67 | 	await page.waitForURL('**/app');
  68 | }
  69 | 
```