<script lang="ts">
	// Balises SEO par page (docs/02-seo.md § 6-7) : title unique, canonical absolu,
	// Open Graph, et données structurées schema.org sérialisées.
	//
	// Deux usages :
	// - `<Seo titre=… description=… />` dans chaque page ;
	// - `<Seo globaux />` dans le layout (publique) : n'émet que le @graph global
	//   Organization + WebSite (doc 02 § 7), sans toucher au title ni au canonical.
	import { page } from '$app/state';

	let {
		titre,
		description,
		ogTitre,
		ogDescription,
		ogType = 'website',
		ogImage = '/images/og-default.png',
		schema = [],
		globaux = false
	}: {
		titre?: string;
		description?: string;
		ogTitre?: string;
		ogDescription?: string;
		ogType?: string;
		ogImage?: string;
		schema?: Record<string, unknown>[];
		globaux?: boolean;
	} = $props();

	const origine = 'https://pulvo.fr';
	const canonical = $derived(origine + page.url.pathname);

	// Données structurées globales (doc 02 § 7) : Organization + WebSite dans un
	// @graph. Pas de SearchAction tant qu'il n'y a pas de recherche interne.
	const schemaGlobaux = {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Organization',
				'@id': `${origine}/#organisation`,
				name: 'Pulvo',
				url: origine,
				logo: { '@type': 'ImageObject', url: `${origine}/images/logo-pulvo-horizontal.svg` },
				contactPoint: {
					'@type': 'ContactPoint',
					contactType: 'customer support',
					email: 'contact@pulvo.fr',
					availableLanguage: ['fr']
				}
			},
			{
				'@type': 'WebSite',
				'@id': `${origine}/#site`,
				url: origine,
				name: 'Pulvo',
				inLanguage: 'fr-FR',
				publisher: { '@id': `${origine}/#organisation` }
			}
		]
	};

	const tousSchemas = $derived(globaux ? [...schema, schemaGlobaux] : schema);
	const jsonLd = $derived(
		tousSchemas.length
			? `<script type="application/ld+json">${JSON.stringify(
					tousSchemas.length === 1 ? tousSchemas[0] : tousSchemas
				)}${'<'}/script>`
			: ''
	);
</script>

<svelte:head>
	{#if titre && description}
		<title>{titre}</title>
		<meta name="description" content={description} />
		<link rel="canonical" href={canonical} />
		<meta property="og:type" content={ogType} />
		<meta property="og:title" content={ogTitre ?? titre} />
		<meta property="og:description" content={ogDescription ?? description} />
		<meta property="og:image" content={origine + ogImage} />
		<meta property="og:url" content={canonical} />
		<meta property="og:locale" content="fr_FR" />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
	{@html jsonLd}
</svelte:head>
