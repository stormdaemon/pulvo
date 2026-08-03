<script lang="ts">
	// Polices auto-hébergées (pas d'appel à fonts.googleapis.com — doc 06 § 1.3)
	// Archivo 800/900 : graisses du titre héros et des chiffres de la landing (E-01).
	import '@fontsource/archivo/600.css';
	import '@fontsource/archivo/700.css';
	import '@fontsource/archivo/800.css';
	import '@fontsource/archivo/900.css';
	import '@fontsource/inter/400.css';
	import '@fontsource/inter/500.css';
	import '@fontsource/inter/600.css';
	import '$lib/styles/tokens.css';
	import '$lib/styles/base.css';

	// Préchargement des deux polices critiques (titre Archivo 700, texte Inter 400) :
	// elles arrivent avant le premier rendu, ce qui supprime le décalage de mise en
	// page (CLS) dû au remplacement de police et accélère l'affichage du texte.
	import archivo700 from '@fontsource/archivo/files/archivo-latin-700-normal.woff2?url';
	import inter400 from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="preload" href={archivo700} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={inter400} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

{@render children()}
