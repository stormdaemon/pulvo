// Enregistrement des vidéos de démonstration Pulvo (vraie app, build preview).
// Usage : node scripts/enregistre-videos.mjs
// Produit des webm bruts dans scripts/videos-brutes/<scene>/ puis les renomme.
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, renameSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.PULVO_BASE ?? 'http://localhost:4178';
const EMAIL = 'demo@pulvo.fr';
const MDP = 'demo-pulvo-2026';
const V = { width: 1280, height: 720 };
const BRUTES = fileURLToPath(new URL('./videos-brutes/', import.meta.url));

const pause = (page, ms) => page.waitForTimeout(ms);
const TYPER = { delay: 110 };
// Filtre optionnel : `node enregistre-videos.mjs s2,s3` n'enregistre que ces scènes.
const SEULEMENT = process.argv[2] ? process.argv[2].split(',') : null;
const demandee = (nom) => !SEULEMENT || SEULEMENT.some((s) => nom.startsWith(s));

mkdirSync(BRUTES, { recursive: true });

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({
	viewport: V,
	deviceScaleFactor: 2,
	recordVideo: { dir: BRUTES, size: V },
	locale: 'fr-FR',
	timezoneId: 'Europe/Paris'
});

// ── Connexion + chauffe (vidéo jetée) ──────────────────────────
console.log('→ connexion');
const avantChauffe = new Set(readdirSync(BRUTES).filter((f) => f.endsWith('.webm')));
const accueil = await ctx.newPage();
await accueil.goto(`${BASE}/connexion`, { waitUntil: 'networkidle' });
await accueil.getByRole('textbox', { name: 'Adresse e-mail' }).fill(EMAIL);
await accueil.locator('#mot-de-passe').fill(MDP);
await accueil.locator('button[type=submit]').click();
await accueil.waitForURL('**/app**', { timeout: 15000 });
await accueil.waitForLoadState('networkidle');
await pause(accueil, 3000);
// Attendre que la réplique E-Phy locale soit réellement chargée (sinon la
// recherche produit affiche « Aucun produit trouvé » pendant la vidéo).
console.log('→ attente de la réplique E-Phy locale…');
await accueil.waitForFunction(
	() =>
		new Promise((resolve) => {
			const req = indexedDB.open('pulvo');
			req.onsuccess = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains('ephy_produits')) return resolve(false);
				const tx = db.transaction('ephy_produits').objectStore('ephy_produits').count();
				tx.onsuccess = () => resolve(tx.result > 10000);
				tx.onerror = () => resolve(false);
			};
			req.onerror = () => resolve(false);
		}),
	undefined,
	{ timeout: 180000, polling: 2500 }
);
console.log('✓ réplique prête');
await pause(accueil, 2000);
await accueil.close();
// La vidéo de chauffe atterrit dans BRUTES sous un nom GUID : on ne supprime
// que les webm créés par CETTE exécution (jamais les scènes déjà enregistrées).
for (const f of readdirSync(BRUTES).filter((f) => f.endsWith('.webm') && !avantChauffe.has(f))) {
	rmSync(join(BRUTES, f), { force: true });
}

async function scene(nom, jouer) {
	console.log(`→ scène ${nom}`);
	const avant = new Set(readdirSync(BRUTES).filter((f) => f.endsWith('.webm')));
	const page = await ctx.newPage();
	try {
		await jouer(page);
	} finally {
		await page.close(); // finalise le webm dans BRUTES
		await pause(page, 600).catch(() => {});
		const apres = readdirSync(BRUTES).filter((f) => f.endsWith('.webm'));
		const nouveaux = apres.filter((f) => !avant.has(f));
		if (nouveaux.length === 0) throw new Error(`pas de vidéo pour ${nom}`);
		renameSync(join(BRUTES, nouveaux[0]), join(BRUTES, `${nom}.webm`));
	}
}

const sceneIf = (nom, jouer) => (demandee(nom) ? scene(nom, jouer) : Promise.resolve());

// ── S1 · Le registre au quotidien ──────────────────────────────
await sceneIf('s1-registre', async (page) => {
	await page.goto(`${BASE}/app`, { waitUntil: 'networkidle' });
	await page.locator('main').first().waitFor();
	await pause(page, 2000);
	await page.mouse.move(640, 400);
	await page.mouse.wheel(0, 320);
	await pause(page, 1600);
	await page.mouse.wheel(0, -320);
	await pause(page, 2200);
});

// ── S2 · Saisie d'un traitement en ligne ───────────────────────
await sceneIf('s2-saisie', async (page) => {
	await page.goto(`${BASE}/app/traitements/nouveau`, { waitUntil: 'networkidle' });
	await pause(page, 2000);
	await page.getByRole('button', { name: /Rechercher un (autre )?produit/ }).click();
	const champRecherche = page.locator('input[placeholder="Nom du produit ou n° AMM"]');
	await champRecherche.waitFor();
	await pause(page, 700);
	await champRecherche.pressSequentially('bouillie', TYPER);
	await pause(page, 1400);
	await page.locator('.resultats button', { hasText: /bouillie/i }).first().click();
	await pause(page, 1300);
	const dose = page.locator('#dose');
	await dose.click();
	await dose.pressSequentially('3', TYPER);
	await pause(page, 900);
	const parcelles = page.locator('ul.parcelles label');
	await parcelles.nth(0).click();
	await pause(page, 550);
	await parcelles.nth(1).click();
	await pause(page, 550);
	await parcelles.nth(2).click();
	await pause(page, 1200);
	await page.locator('button[type=submit]').click();
	await page.getByText('Traitement enregistré.').waitFor({ timeout: 10000 });
	await pause(page, 2100);
});

// ── S3 · Hors ligne puis envoi automatique ─────────────────────
await sceneIf('s3-hors-ligne', async (page) => {
	await page.goto(`${BASE}/app`, { waitUntil: 'networkidle' });
	await pause(page, 1500);
	await ctx.setOffline(true);
	await page.getByText(/Hors ligne/).first().waitFor({ timeout: 8000 });
	await pause(page, 1800);
	await page.getByRole('link', { name: /Nouveau traitement/ }).first().click();
	await pause(page, 1800);
	await page.getByRole('button', { name: /Rechercher un (autre )?produit/ }).click();
	const champRecherche = page.locator('input[placeholder="Nom du produit ou n° AMM"]');
	await champRecherche.waitFor();
	await pause(page, 600);
	await champRecherche.pressSequentially('soufre', TYPER);
	await pause(page, 1400);
	await page.locator('.resultats button', { hasText: /soufre/i }).first().click();
	await pause(page, 1100);
	const dose = page.locator('#dose');
	await dose.click();
	await dose.pressSequentially('5', TYPER);
	await pause(page, 800);
	await page.locator('ul.parcelles label').nth(3).click();
	await pause(page, 1000);
	await page.locator('button[type=submit]').click();
	await page.getByText('Traitement enregistré.').waitFor({ timeout: 10000 });
	await pause(page, 1500);
	await page.goto(`${BASE}/app`, { waitUntil: 'domcontentloaded' });
	await pause(page, 1800); // badge « En attente d'envoi » visible
	await ctx.setOffline(false);
	await pause(page, 5500); // synchro automatique, le badge disparaît
});

// ── S4 · Registre filtré (jour de contrôle) ────────────────────
await sceneIf('s4-filtres', async (page) => {
	await page.goto(`${BASE}/app/registre`, { waitUntil: 'networkidle' });
	await pause(page, 2000);
	await page.locator('.pilule .ouvrir').nth(1).click(); // pilule « Parcelle »
	const feuille = page.locator('[role="dialog"][aria-label="Choisir la parcelle"]');
	await feuille.waitFor();
	await pause(page, 900);
	await feuille.locator('button.ligne-choix').nth(2).click();
	await pause(page, 2400);
});

// ── S5 · Export conforme ───────────────────────────────────────
await sceneIf('s5-export', async (page) => {
	await page.goto(`${BASE}/app/export`, { waitUntil: 'networkidle' });
	await pause(page, 2000);
	await page.getByRole('button', { name: /Générer/ }).first().click();
	await pause(page, 3500);
	await page.getByText(/Télécharger|registre/i).first().waitFor({ timeout: 15000 });
	await pause(page, 2600);
});

// ── S6 · Plan final : la landing ───────────────────────────────
await sceneIf('s6-landing', async (page) => {
	await page.goto(BASE, { waitUntil: 'networkidle' });
	await pause(page, 3200); // héros animé, chips flottantes
	await page.mouse.wheel(0, 260);
	await pause(page, 2400);
});

// ── S7 · Création d'une parcelle (clip onboarding) ─────────────
await sceneIf('s7-parcelle', async (page) => {
	await page.goto(`${BASE}/app/parcelles`, { waitUntil: 'networkidle' });
	await pause(page, 1800);
	await page.getByRole('link', { name: 'Ajouter une parcelle' }).click();
	await pause(page, 1500);
	await page.locator('#nom').pressSequentially('Les Brandes', TYPER);
	await pause(page, 600);
	await page.locator('#surface').pressSequentially('3,2', TYPER);
	await pause(page, 600);
	await page.locator('#culture').pressSequentially('Vigne', TYPER);
	await pause(page, 900);
	await page.locator('button[type=submit]').click();
	await pause(page, 2400);
});

await ctx.close();
await browser.close();
console.log('✓ scènes enregistrées dans scripts/videos-brutes/');
if (!existsSync(BRUTES)) process.exit(1);
