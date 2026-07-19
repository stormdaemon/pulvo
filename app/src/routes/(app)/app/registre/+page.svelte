<script lang="ts">
	// E-15 — Registre filtrable (vue « jour de contrôle ») : répondre à
	// « montrez-moi les traitements de telle parcelle » en trois touches.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { FileText, Search, X } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import EtatVide from '$lib/composants/EtatVide.svelte';
	import BadgeSync from '$lib/composants/BadgeSync.svelte';
	import { ouvrirBaseLocale, type ParcelleLocale, type TraitementLocal } from '$lib/client/db';
	import { listerRegistreLocal } from '$lib/client/registre-local';
	import { dateFr, uniteLisible, nombreFr } from '$lib/client/dates';

	let traitements = $state<TraitementLocal[]>([]);
	let parcelles = $state<ParcelleLocale[]>([]);
	let filtreParcelle = $state<string | null>(null);
	let filtreProduit = $state<string | null>(null);

	onMount(async () => {
		const registre = await listerRegistreLocal(ouvrirBaseLocale());
		traitements = registre.traitements;
		parcelles = registre.parcelles;
		filtreParcelle = page.url.searchParams.get('parcelle');
	});

	const produits = $derived([...new Set(traitements.map((t) => t.produit_nom))].sort());
	const filtres = $derived(
		traitements.filter(
			(t) =>
				(!filtreParcelle || t.parcelle_id === filtreParcelle) &&
				(!filtreProduit || t.produit_nom === filtreProduit)
		)
	);
	const nbParcellesConcernees = $derived(new Set(filtres.map((t) => t.parcelle_id)).size);
	const nomParcelle = $derived(
		(id: string | null) => parcelles.find((p) => p.id === id)?.nom ?? 'Parcelle'
	);

</script>

<svelte:head><title>Registre — Pulvo</title></svelte:head>

<EnTeteApp titre="Registre" retour="/app" />

<main>
	<div class="filtres" role="group" aria-label="Filtres du registre">
		<label class="pilule" class:active={filtreParcelle !== null}>
			<span class="visuellement-cache">Filtrer par parcelle</span>
			<select bind:value={filtreParcelle}>
				<option value={null}>Toutes les parcelles</option>
				{#each parcelles as p (p.id)}<option value={p.id}>{p.nom}</option>{/each}
			</select>
			{#if filtreParcelle}
				<button class="effacer" onclick={() => (filtreParcelle = null)} aria-label="Effacer le filtre parcelle"><X size={16} /></button>
			{/if}
		</label>
		<label class="pilule" class:active={filtreProduit !== null}>
			<span class="visuellement-cache">Filtrer par produit</span>
			<select bind:value={filtreProduit}>
				<option value={null}>Tous les produits</option>
				{#each produits as p (p)}<option value={p}>{p}</option>{/each}
			</select>
			{#if filtreProduit}
				<button class="effacer" onclick={() => (filtreProduit = null)} aria-label="Effacer le filtre produit"><X size={16} /></button>
			{/if}
		</label>
	</div>

	<p class="compteur">{filtres.length} traitement{filtres.length > 1 ? 's' : ''} — {nbParcellesConcernees} parcelle{nbParcellesConcernees > 1 ? 's' : ''}</p>

	{#if filtres.length === 0}
		<EtatVide titre="Aucun traitement ne correspond." phrase="Élargissez la période ou retirez un filtre.">
			{#snippet icone()}<Search size={32} />{/snippet}
			{#snippet action()}
				<Bouton variante="secondaire" taille="M" onclick={() => { filtreParcelle = null; filtreProduit = null; }}>
					Effacer les filtres
				</Bouton>
			{/snippet}
		</EtatVide>
	{:else}
		<ul>
			{#each filtres as t (t.id)}
				<li>
					<a href="/app/traitements/{t.id}">
						<span class="infos">
							<span class="principal">{t.produit_nom} — {nombreFr(t.dose_valeur)} {uniteLisible(t.dose_unite)}</span>
							<span class="secondaire">{nomParcelle(t.parcelle_id)} · {dateFr(t.date_traitement)}</span>
						</span>
						{#if t._statut === 'en_attente'}<BadgeSync etat="en_attente" />{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</main>

<div class="bouton-fixe">
	<Bouton href="/app/export{filtreParcelle ? `?parcelle=${filtreParcelle}` : ''}" pleineLargeur>
		<FileText size={24} aria-hidden="true" />
		Exporter ce registre
	</Bouton>
</div>

<style>
	main {
		flex: 1;
		padding: 0 var(--esp-4) 120px;
		max-width: 960px;
		width: 100%;
		margin: 0 auto;
	}
	.filtres {
		display: flex;
		gap: var(--esp-2);
		overflow-x: auto;
		padding: var(--esp-2) 0;
	}
	.pilule {
		display: inline-flex;
		align-items: center;
		gap: var(--esp-1);
		height: 48px;
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-plein);
		padding: 0 var(--esp-3);
		background: var(--fond-surface);
		flex-shrink: 0;
	}
	.pilule.active {
		background: var(--couleur-primaire-teinte);
		border-color: var(--couleur-primaire);
	}
	.pilule select {
		border: none;
		background: none;
		font-size: 15px;
		max-width: 180px;
	}
	.effacer {
		width: 32px;
		height: 32px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		color: var(--encre-secondaire);
	}
	.compteur {
		position: sticky;
		top: 0;
		font-size: 15px;
		font-weight: 600;
		background: var(--fond-page);
		padding: var(--esp-2) 0;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		overflow: hidden;
	}
	li + li {
		border-top: 1px solid var(--bordure);
	}
	li a {
		display: flex;
		align-items: center;
		gap: var(--esp-3);
		min-height: 72px;
		padding: var(--esp-3) var(--esp-4);
		text-decoration: none;
		color: var(--encre);
	}
	.infos {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.principal {
		font-size: 17px;
		font-weight: 600;
	}
	.secondaire {
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.bouton-fixe {
		position: fixed;
		bottom: env(safe-area-inset-bottom);
		left: var(--esp-4);
		right: var(--esp-4);
		z-index: var(--z-bouton-fixe);
		max-width: 608px;
		margin: 0 auto;
		padding-bottom: var(--esp-4);
	}
</style>
