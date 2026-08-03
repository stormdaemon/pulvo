<script lang="ts">
	import EnTetePublic from '$lib/composants/publics/EnTetePublic.svelte';
	import PiedPublic from '$lib/composants/publics/PiedPublic.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	let { children } = $props();
</script>

<!-- Données structurées globales Organization + WebSite sur toutes les pages
     publiques (doc 02 § 7). Chaque page pose ses propres balises via Seo. -->
<Seo globaux />

<EnTetePublic />
<main>
	{@render children()}
</main>
<PiedPublic />

<style>
	main {
		min-height: 60vh;
	}
</style>
