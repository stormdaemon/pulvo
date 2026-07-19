<script lang="ts">
	// Balises SEO par page (docs/02-seo.md § 6-7) : title unique, canonical absolu,
	// Open Graph, et données structurées schema.org sérialisées.
	import { page } from '$app/state';

	let {
		titre,
		description,
		ogTitre,
		ogDescription,
		ogImage = '/images/og-default.png',
		schema = []
	}: {
		titre: string;
		description: string;
		ogTitre?: string;
		ogDescription?: string;
		ogImage?: string;
		schema?: Record<string, unknown>[];
	} = $props();

	const origine = 'https://pulvo.fr';
	const canonical = $derived(origine + page.url.pathname);
	const jsonLd = $derived(
		schema.length
			? `<script type="application/ld+json">${JSON.stringify(
					schema.length === 1 ? schema[0] : schema
				)}${'<'}/script>`
			: ''
	);
</script>

<svelte:head>
	<title>{titre}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={ogTitre ?? titre} />
	<meta property="og:description" content={ogDescription ?? description} />
	<meta property="og:image" content={origine + ogImage} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content="fr_FR" />
	<meta name="twitter:card" content="summary_large_image" />
	{@html jsonLd}
</svelte:head>
