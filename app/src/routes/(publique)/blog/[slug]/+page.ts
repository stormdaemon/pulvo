// Route /blog/[slug] (doc 06 § 5.5, doc 02 § 4.3-4.4). L'article vient des
// métadonnées de $lib/contenu/articles ; son corps est un composant Svelte
// par slug dans $lib/contenu/corps/, importé dynamiquement : un article sans
// corps rédigé reste à `publie: false` et ne répond que 404.
import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import { articles, articlesPublies } from '$lib/contenu/articles';
import { PILIERS } from '$lib/contenu/piliers';
import type { PageLoad } from './$types';

const corpsParSlug = import.meta.glob<{ default: Component }>(
	'../../../../lib/contenu/corps/*.svelte'
);

export const load: PageLoad = async ({ params }) => {
	const article = articles.find((a) => a.slug === params.slug);

	// Slug inconnu ou article non publié : 404 propre, jamais de page fantôme.
	if (!article || !article.publie) {
		error(404, { message: 'Cet article est introuvable.' });
	}

	const chargeur = corpsParSlug[`../../../../lib/contenu/corps/${article.slug}.svelte`];
	if (!chargeur) {
		// Incohérence de contenu : publié sans corps. On le dit franchement.
		error(500, { message: `Corps d'article manquant : ${article.slug}` });
	}
	const corps = (await chargeur()).default;

	// Maillage (doc 02 § 4.4) : pilier parent + articles liés publiés — jamais
	// de lien vers un article non publié, qui serait un lien mort.
	const pilier = PILIERS[article.pilier];
	const lies = articlesPublies
		.filter(
			(a) =>
				a.slug !== article.slug && (a.pilier === article.pilier || a.categorie === article.categorie)
		)
		.slice(0, 3);

	return { article, corps, pilier, lies };
};
