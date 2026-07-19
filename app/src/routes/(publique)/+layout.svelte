<script lang="ts">
	import EnTetePublic from '$lib/composants/publics/EnTetePublic.svelte';
	import PiedPublic from '$lib/composants/publics/PiedPublic.svelte';

	let { children } = $props();
</script>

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
