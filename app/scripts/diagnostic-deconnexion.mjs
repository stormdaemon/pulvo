// Le registre se remplit-il après reconnexion post-purge, et en combien de temps ?
import { chromium } from 'playwright';

const BASE = process.env.PULVO_BASE ?? 'http://localhost:4178';
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 250)));
page.on('requestfailed', (r) => console.log('[requestfailed]', r.url().slice(0, 110)));

async function compterTraitements() {
	return page.evaluate(
		() =>
			new Promise((resolve) => {
				const req = indexedDB.open('pulvo');
				req.onsuccess = () => {
					const db = req.result;
					if (!db.objectStoreNames.contains('traitements')) return resolve(-1);
					const tx = db.transaction('traitements').objectStore('traitements').count();
					tx.onsuccess = () => resolve(tx.result);
					tx.onerror = () => resolve(-2);
				};
				req.onerror = () => resolve(-3);
			})
	);
}

console.log('→ connexion + attente état stable');
await page.goto(`${BASE}/connexion`, { waitUntil: 'networkidle' });
await page.getByRole('textbox', { name: 'Adresse e-mail' }).fill('demo@pulvo.fr');
await page.locator('#mot-de-passe').fill('demo-pulvo-2026');
await page.locator('button[type=submit]').click();
await page.waitForURL('**/app**', { timeout: 15000 });
await page.waitForTimeout(5000);
console.log('traitements locaux avant déconnexion :', await compterTraitements());

console.log('→ déconnexion (chronométrée)');
await page.goto(`${BASE}/app/reglages`, { waitUntil: 'networkidle' });
const t0 = Date.now();
await page.getByRole('button', { name: 'Se déconnecter' }).click();
await page.waitForURL('**/connexion**', { timeout: 60000 }).catch(() => console.log('  ✗ jamais arrivé sur /connexion'));
console.log(`  durée déconnexion : ${((Date.now() - t0) / 1000).toFixed(1)} s — URL: ${page.url()}`);

console.log('→ reconnexion (chronométrée)');
const t1 = Date.now();
await page.getByRole('textbox', { name: 'Adresse e-mail' }).fill('demo@pulvo.fr');
await page.locator('#mot-de-passe').fill('demo-pulvo-2026');
await page.locator('button[type=submit]').click();
await page.waitForURL('**/app**', { timeout: 20000 });
let rempli = false;
for (let i = 0; i < 24; i++) {
	await page.waitForTimeout(5000);
	const n = await compterTraitements();
	const texte = (await page.locator('main').innerText()).slice(0, 90).replace(/\n+/g, ' | ');
	console.log(`  t+${((Date.now() - t1) / 1000).toFixed(0)}s : ${n} traitements locaux — main: « ${texte} »`);
	if (n > 0) { rempli = true; break; }
}
console.log(rempli ? '✓ le registre se remplit après reconnexion' : '✗ LE REGISTRE RESTE VIDE');
await browser.close();
