<script lang="ts">
	// E-09 — Saisie d'un traitement (tunnel : pas de barre d'onglets).
	// ?dupliquer=<id> (E-35) : formulaire pré-rempli depuis la ligne source,
	// SANS la date — chemin du cas « doses différentes selon parcelles » (E-11).
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import FormulaireTraitement from '$lib/composants/FormulaireTraitement.svelte';
	import { ouvrirBaseLocale, type ParcelleLocale, type TraitementLocal } from '$lib/client/db';
	import { afficherToast } from '$lib/client/etat.svelte';

	let parcelles = $state<ParcelleLocale[]>([]);
	let valeursInitiales = $state<Partial<TraitementLocal> | null>(null);
	let chargees = $state(false);

	onMount(async () => {
		const db = ouvrirBaseLocale();
		parcelles = await db.parcelles.filter((p) => !p.supprime_le).sortBy('nom');

		const dupliquerId = page.url.searchParams.get('dupliquer');
		if (dupliquerId) {
			const source = await db.traitements.get(dupliquerId);
			if (source && !source.supprime_le) {
				valeursInitiales = {
					parcelle_id: source.parcelle_id,
					produit_nom: source.produit_nom,
					numero_amm: source.numero_amm ?? null,
					ephy_produit_id: source.ephy_produit_id ?? null,
					dose_valeur: source.dose_valeur,
					dose_unite: source.dose_unite,
					surface_traitee_ha: source.surface_traitee_ha ?? null
				};
			}
		}
		chargees = true;
	});
</script>

<svelte:head><title>Nouveau traitement — Pulvo</title></svelte:head>

<EnTeteApp titre="Nouveau traitement" retour="/app" />

<main>
	{#if chargees}
		<FormulaireTraitement
			{parcelles}
			{valeursInitiales}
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
