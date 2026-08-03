<script lang="ts">
	// E-32 — Blog, article (doc 06 § 5.5). Fil d'Ariane, ligne de méta avec dates
	// (la mise à jour affichée est l'arme de fraîcheur du doc 02 § 8), corps en
	// composant par slug, FAQ en accordéons + FAQPage, maillage pilier + liés.
	import { ChevronDown } from '@lucide/svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';
	import '$lib/contenu/corps-article.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const article = $derived(data.article);

	let faqOuverte = $state<number | null>(null);

	const ORIGINE = 'https://pulvo.fr';

	/** Tronque à la fin du dernier mot complet, avec ellipse. */
	function tronquer(texte: string, max: number): string {
		if (texte.length <= max) return texte;
		return texte.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
	}

	// Gabarit title des articles (doc 02 § 6) : « {Question du H1} | Pulvo »,
	// 60 caractères max ; un titre SEO dédié prime quand il est renseigné.
	const titreSeo = $derived(
		article.seoTitre ?? tronquer(`${article.titre} | Pulvo`, 60)
	);
	const descriptionSeo = $derived(article.seoDescription ?? tronquer(article.extrait, 155));

	const formatDate = (iso: string) =>
		new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
			new Date(`${iso}T12:00:00`)
		);

	const schemaFil = $derived({
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: [
			{ '@type': 'ListItem', position: 1, name: 'Accueil', item: `${ORIGINE}/` },
			{ '@type': 'ListItem', position: 2, name: 'Blog', item: `${ORIGINE}/blog` },
			{
				'@type': 'ListItem',
				position: 3,
				name: article.titre,
				item: `${ORIGINE}/blog/${article.slug}`
			}
		]
	});

	// author en Organization faute d'identité nominative publiée (mentions
	// légales encore en placeholders) — à passer en Person dès que le nom du
	// fondateur est public (doc 02 § 7 : signal E-E-A-T décisif).
	const schemaArticle = $derived({
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: article.titre,
		description: article.extrait,
		...(article.image ? { image: [`${ORIGINE}${article.image}`] } : {}),
		datePublished: article.publieLe,
		dateModified: article.misAJourLe ?? article.publieLe,
		inLanguage: 'fr-FR',
		mainEntityOfPage: { '@type': 'WebPage', '@id': `${ORIGINE}/blog/${article.slug}` },
		author: { '@type': 'Organization', name: 'Pulvo', url: ORIGINE },
		publisher: {
			'@type': 'Organization',
			name: 'Pulvo',
			url: ORIGINE,
			logo: { '@type': 'ImageObject', url: `${ORIGINE}/images/logo-pulvo-horizontal.svg` }
		}
	});

	const schemaFaq = $derived(
		article.faq?.length
			? {
					'@context': 'https://schema.org',
					'@type': 'FAQPage',
					mainEntity: article.faq.map((q) => ({
						'@type': 'Question',
						name: q.question,
						acceptedAnswer: { '@type': 'Answer', text: q.reponse }
					}))
				}
			: null
	);

	const schemas = $derived(
		schemaFaq ? [schemaFil, schemaArticle, schemaFaq] : [schemaFil, schemaArticle]
	);
</script>

<Seo
	titre={titreSeo}
	description={descriptionSeo}
	ogType="article"
	ogImage={article.image || undefined}
	schema={schemas}
/>

<article class="page-article">
	<nav class="fil" aria-label="Fil d’Ariane">
		<a href="/">Accueil</a>
		<span aria-hidden="true">›</span>
		<a href="/blog">Blog</a>
		<span aria-hidden="true">›</span>
		<span aria-current="page">{article.categorie}</span>
	</nav>

	<span class="categorie">{article.categorie}</span>
	<h1>{article.titre}</h1>

	<p class="meta">
		<img class="meta-avatar" src="/images/logo-pulvo-icone.svg" alt="" width="32" height="32" />
		<span class="meta-auteur">L’équipe Pulvo</span>
		<span aria-hidden="true">·</span>
		<span>Publié le <time datetime={article.publieLe}>{formatDate(article.publieLe ?? '')}</time></span>
		{#if article.misAJourLe && article.misAJourLe !== article.publieLe}
			<span aria-hidden="true">·</span>
			<span
				>Mis à jour le <time datetime={article.misAJourLe}>{formatDate(article.misAJourLe)}</time
				></span
			>
		{/if}
		<span aria-hidden="true">·</span>
		<span>{article.lecture} min de lecture</span>
	</p>

	{#if article.image}
		<img
			class="illustration"
			src={article.image}
			alt={article.imageAlt ?? ''}
			width="1200"
			height="675"
			fetchpriority="high"
		/>
	{/if}

	<div class="corps-conteneur">
		<data.corps />
	</div>

	{#if article.faq?.length}
		<section class="faq">
			<h2>Questions fréquentes</h2>
			{#each article.faq as item, i (item.question)}
				<div class="accordeon" class:ouvert={faqOuverte === i}>
					<button
						aria-expanded={faqOuverte === i}
						onclick={() => (faqOuverte = faqOuverte === i ? null : i)}
					>
						{item.question}
						<ChevronDown size={24} aria-hidden="true" />
					</button>
					{#if faqOuverte === i}
						<p>{item.reponse}</p>
					{/if}
				</div>
			{/each}
		</section>
	{/if}

	<!-- Maillage interne (doc 02 § 4.4) : pilier parent + articles liés. -->
	<nav class="maillage" aria-label="Pour aller plus loin">
		<h2>Pour aller plus loin</h2>
		<div class="maillage-grille">
			{#if data.pilier}
				<a class="carte-lien" href="/{data.pilier.slug}">
					<span class="categorie">Guide de référence</span>
					<h3>{data.pilier.titre}</h3>
				</a>
			{/if}
			{#each data.lies as lie (lie.slug)}
				<a class="carte-lien" href="/blog/{lie.slug}">
					<span class="categorie">{lie.categorie}</span>
					<h3>{lie.titre}</h3>
					<span class="lecture">{lie.lecture} min de lecture</span>
				</a>
			{/each}
		</div>
	</nav>
</article>

<style>
	.page-article {
		max-width: 1160px;
		margin: 0 auto;
		padding: var(--esp-8) var(--esp-4) var(--esp-12);
	}
	.fil {
		font-size: 13px;
		color: var(--encre-secondaire);
		display: flex;
		flex-wrap: wrap;
		gap: var(--esp-2);
		align-items: center;
	}
	.fil a {
		color: var(--encre-secondaire);
	}
	.fil a:hover {
		color: var(--couleur-primaire);
	}
	.categorie {
		display: block;
		margin-top: var(--esp-6);
		font-size: 13px;
		font-weight: 500;
		color: var(--couleur-primaire);
	}
	h1 {
		font-size: 30px;
		line-height: 38px;
		font-weight: 700;
		margin-top: var(--esp-2);
		max-width: 24ch;
	}
	@media (min-width: 1024px) {
		h1 {
			font-size: 40px;
			line-height: 48px;
		}
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--esp-2);
		margin-top: var(--esp-4);
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.meta-avatar {
		width: 32px;
		height: 32px;
		border-radius: var(--rayon-plein);
		border: 1px solid var(--bordure);
		background: var(--fond-surface);
	}
	.meta-auteur {
		font-weight: 600;
		color: var(--encre);
	}
	.illustration {
		width: 100%;
		height: auto;
		border-radius: var(--rayon-l);
		border: 1px solid var(--bordure);
		margin-top: var(--esp-6);
	}
	.corps-conteneur {
		margin-top: var(--esp-8);
	}

	/* FAQ */
	.faq {
		max-width: 68ch;
		margin-top: var(--esp-4);
	}
	.faq h2 {
		font-size: 24px;
		line-height: 32px;
		font-weight: 600;
		margin-bottom: var(--esp-4);
	}
	.faq .accordeon {
		border-bottom: 1px solid var(--bordure);
	}
	.faq button {
		width: 100%;
		min-height: 56px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--esp-4);
		background: none;
		border: none;
		text-align: left;
		font-size: 17px;
		font-weight: 600;
		color: var(--encre);
		padding: var(--esp-4) 0;
	}
	.faq button :global(svg) {
		flex-shrink: 0;
		transition: transform var(--transition);
	}
	.faq .accordeon.ouvert button :global(svg) {
		transform: rotate(180deg);
	}
	.faq .accordeon p {
		padding: 0 0 var(--esp-4);
		font-size: 17px;
		line-height: 28px;
		color: var(--encre-secondaire);
	}

	/* Maillage */
	.maillage {
		max-width: 68ch;
		margin-top: var(--esp-10);
	}
	.maillage h2 {
		font-size: 24px;
		line-height: 32px;
		font-weight: 600;
		margin-bottom: var(--esp-4);
	}
	.maillage-grille {
		display: grid;
		gap: var(--esp-4);
	}
	@media (min-width: 640px) {
		.maillage-grille {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	.carte-lien {
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		box-shadow: var(--ombre-1);
		padding: var(--esp-5);
		text-decoration: none;
		color: var(--encre);
		transition: border-color var(--transition);
	}
	.carte-lien:hover {
		border-color: var(--couleur-primaire);
	}
	.carte-lien .categorie {
		margin-top: 0;
	}
	.carte-lien h3 {
		font-size: 17px;
		line-height: 24px;
		font-weight: 600;
	}
	.carte-lien .lecture {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
</style>
