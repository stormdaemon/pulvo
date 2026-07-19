<script lang="ts">
	// E-09 — Saisie d'un traitement (tunnel : pas de barre d'onglets).
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import FormulaireTraitement from '$lib/composants/FormulaireTraitement.svelte';
	import { ouvrirBaseLocale, type ParcelleLocale } from '$lib/client/db';
	import { afficherToast } from '$lib/client/etat.svelte';

	let parcelles = $state<ParcelleLocale[]>([]);
	let chargees = $state(false);

	onMount(async () => {
		const db = ouvrirBaseLocale();
		parcelles = await db.parcelles.filter((p) => !p.supprime_le).sortBy('nom');
		chargees = true;
	});
</script>

<svelte:head><title>Nouveau traitement — Pulvo</title></svelte:head>

<EnTeteApp titre="Nouveau traitement" retour="/app" />

<main>
	{#if chargees}
		<FormulaireTraitement
			{parcelles}
			libelleBouton="Enregistrer"
			onEnregistre={() => {
				afficherToast('Traitement enregistré.');
				void goto('/app');
			}}
		/>
	{/if}
</main>

<style>
	main {
		flex: 1;
		padding: var(--esp-4);
		max-width: 640px;
		width: 100%;
		margin: 0 auto;
	}
</style>
