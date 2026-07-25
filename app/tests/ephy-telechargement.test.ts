/**
 * Résolution d'URL et extraction de l'archive E-Phy.
 * Le réseau n'est pas sollicité : `fetch` est simulé, l'archive ZIP est
 * fabriquée en mémoire — ces tests doivent tourner hors ligne et en CI.
 */
import { describe, expect, it, vi } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { extraireCsv, resoudreUrlArchive } from '$lib/server/ephy/telechargement';

const REPONSE_API = {
	resources: [
		{
			format: 'zip',
			title: 'decisionamm-intrant-format-csv-20260721-windows-1252.zip',
			url: 'https://static.data.gouv.fr/…/windows-1252.zip'
		},
		{
			format: 'zip',
			title: 'decisionamm-intrant-format-csv-20260721-utf8.zip',
			url: 'https://static.data.gouv.fr/…/20260721-utf8.zip'
		},
		{
			format: 'zip',
			title: 'decisionamm-intrant-format-xml-20260721.zip',
			url: 'https://static.data.gouv.fr/…/xml.zip'
		}
	]
};

function faussefetch(charge: unknown, ok = true) {
	return vi.fn(async () =>
		new Response(JSON.stringify(charge), { status: ok ? 200 : 503 })
	) as unknown as typeof fetch;
}

describe('E-Phy — résolution de l’URL hebdomadaire', () => {
	it("choisit l'archive CSV UTF-8 (jamais windows-1252 ni XML)", async () => {
		const url = await resoudreUrlArchive(faussefetch(REPONSE_API));
		expect(url).toContain('utf8');
		expect(url).not.toContain('windows-1252');
		expect(url).not.toContain('xml');
	});

	it('honore EPHY_URL_ZIP pour rejouer une archive précise', async () => {
		process.env.EPHY_URL_ZIP = 'https://exemple.test/archive.zip';
		try {
			const appel = faussefetch(REPONSE_API);
			expect(await resoudreUrlArchive(appel)).toBe('https://exemple.test/archive.zip');
			expect(appel).not.toHaveBeenCalled(); // aucun appel réseau inutile
		} finally {
			delete process.env.EPHY_URL_ZIP;
		}
	});

	it('échoue clairement si data.gouv.fr est en panne ou ne publie plus de CSV UTF-8', async () => {
		await expect(resoudreUrlArchive(faussefetch({}, false))).rejects.toThrow(/data\.gouv\.fr/);
		await expect(resoudreUrlArchive(faussefetch({ resources: [] }))).rejects.toThrow(/UTF-8/i);
	});
});

describe('E-Phy — extraction de l’archive', () => {
	it('extrait produits et usages parmi les dix fichiers de l’archive', () => {
		const archive = zipSync({
			'produits_utf8.csv': strToU8('numero AMM;nom produit\n2100170;CUPROFIX\n'),
			'usages_des_produits_autorises_utf8.csv': strToU8('numero AMM;etat usage\n2100170;Autorisé\n'),
			// bruit réellement présent dans l'archive ANSES
			'substance_active_utf8.csv': strToU8('a;b\n1;2\n'),
			'produits_condition_emploi_utf8.csv': strToU8('a;b\n1;2\n')
		});
		const { produitsCsv, usagesCsv } = extraireCsv(archive);
		expect(produitsCsv).toContain('CUPROFIX');
		expect(usagesCsv).toContain('Autorisé'); // UTF-8 préservé
	});

	it('refuse une archive dont les fichiers attendus manquent, en le disant', () => {
		const archive = zipSync({ 'autre.csv': strToU8('x\n') });
		expect(() => extraireCsv(archive)).toThrow(/produits_utf8\.csv/);
	});
});
