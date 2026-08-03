// Sitemap XML (docs/02-seo.md § 4.1). Pages publiques statiques + articles de
// blog publiés, alimentés dynamiquement depuis $lib/contenu/articles : un
// article passe à `publie: true`, il rejoint le sitemap sans autre geste.
import { articlesPublies } from '$lib/contenu/articles';
import type { RequestHandler } from './$types';

const ORIGINE = 'https://pulvo.fr';

interface EntreeSitemap {
	chemin: string;
	lastmod?: string;
	changefreq?: string;
	priority: number;
}

// Dernière vérification réglementaire affichée sur les piliers (17 juillet
// 2026) : cohérente avec le `dateModified` de leurs données structurées.
const MAJ_PILIERS = '2026-07-17';

const pagesStatiques: EntreeSitemap[] = [
	{ chemin: '/', changefreq: 'weekly', priority: 1.0 },
	{ chemin: '/fonctionnalites', changefreq: 'monthly', priority: 0.8 },
	{ chemin: '/tarifs', changefreq: 'monthly', priority: 0.8 },
	{ chemin: '/inscription', changefreq: 'yearly', priority: 0.5 },
	{
		chemin: '/registre-phytosanitaire-obligatoire-2027',
		lastmod: MAJ_PILIERS,
		changefreq: 'weekly',
		priority: 0.9
	},
	{
		chemin: '/modele-registre-phytosanitaire-excel',
		lastmod: MAJ_PILIERS,
		changefreq: 'weekly',
		priority: 0.9
	},
	{
		chemin: '/logiciel-registre-phytosanitaire',
		lastmod: MAJ_PILIERS,
		changefreq: 'weekly',
		priority: 0.9
	},
	{
		chemin: '/registre-phytosanitaire-viticulture',
		lastmod: MAJ_PILIERS,
		changefreq: 'weekly',
		priority: 0.9
	},
	{
		chemin: '/controle-phytosanitaire-sanctions',
		lastmod: MAJ_PILIERS,
		changefreq: 'weekly',
		priority: 0.9
	},
	{ chemin: '/blog', changefreq: 'weekly', priority: 0.7 },
	// Pages légales : crawlables, mais sans ambition de positionnement.
	{ chemin: '/mentions-legales', changefreq: 'yearly', priority: 0.2 },
	{ chemin: '/confidentialite', changefreq: 'yearly', priority: 0.2 },
	{ chemin: '/cgu', changefreq: 'yearly', priority: 0.2 }
];

function entreeXml({ chemin, lastmod, changefreq, priority }: EntreeSitemap): string {
	return [
		'\t<url>',
		`\t\t<loc>${ORIGINE}${chemin}</loc>`,
		lastmod ? `\t\t<lastmod>${lastmod}</lastmod>` : '',
		changefreq ? `\t\t<changefreq>${changefreq}</changefreq>` : '',
		`\t\t<priority>${priority.toFixed(1)}</priority>`,
		'\t</url>'
	]
		.filter(Boolean)
		.join('\n');
}

export const GET: RequestHandler = () => {
	const articles: EntreeSitemap[] = articlesPublies.map((a) => ({
		chemin: `/blog/${a.slug}`,
		lastmod: a.misAJourLe ?? a.publieLe,
		changefreq: 'monthly',
		priority: 0.6
	}));

	const xml = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...[...pagesStatiques, ...articles].map(entreeXml),
		'</urlset>'
	].join('\n');

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml',
			'Cache-Control': 'public, max-age=3600'
		}
	});
};
