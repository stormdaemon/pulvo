<script lang="ts">
	// Sélecteur de département de l'onboarding (E-04) : bouton façon champ de
	// saisie ouvrant une BasDePage avec la liste des 101 départements,
	// recherche tolérante aux accents en tête de liste, et option
	// « Utiliser ma position » qui pré-sélectionne le département le plus
	// proche — proposée, jamais imposée, avec repli gracieux si la position
	// est indisponible (doc 06 § 7.1).
	import { Check, ChevronDown, LocateFixed, Search } from '@lucide/svelte';
	import BasDePage from '$lib/composants/BasDePage.svelte';
	import {
		DEPARTEMENTS,
		departementLePlusProche,
		normaliser,
		type Departement
	} from './departements';

	let {
		valeur = $bindable(''),
		id = 'departement'
	}: {
		/** Code du département choisi ('16', '2A', '974'…), '' si aucun. */
		valeur?: string;
		id?: string;
	} = $props();

	let ouvert = $state(false);
	let recherche = $state('');
	let geoEnCours = $state(false);
	let erreurGeo = $state<string | null>(null);

	const selection = $derived(DEPARTEMENTS.find((d) => d.code === valeur) ?? null);

	const resultats = $derived.by(() => {
		const q = normaliser(recherche.trim());
		if (!q) return DEPARTEMENTS;
		return DEPARTEMENTS.filter(
			(d) => d.code.toLowerCase().startsWith(q) || normaliser(d.nom).includes(q)
		);
	});

	// Réouverture : recherche et erreur repartent de zéro.
	$effect(() => {
		if (ouvert) {
			recherche = '';
			erreurGeo = null;
		}
	});

	function choisir(d: Departement) {
		valeur = d.code;
		ouvert = false;
	}

	function utiliserMaPosition() {
		if (!('geolocation' in navigator)) {
			erreurGeo = 'Votre navigateur ne propose pas de géolocalisation — choisissez votre département dans la liste.';
			return;
		}
		geoEnCours = true;
		erreurGeo = null;
		navigator.geolocation.getCurrentPosition(
			(position) => {
				geoEnCours = false;
				choisir(departementLePlusProche(position.coords.latitude, position.coords.longitude));
			},
			() => {
				geoEnCours = false;
				erreurGeo = 'Position indisponible — choisissez votre département dans la liste.';
			},
			{ timeout: 8000, maximumAge: 300000 }
		);
	}
</script>

<div class="champ-departement">
	<span class="label" id="{id}-label">
		Département<span class="facultatif"> — facultatif</span>
	</span>
	<button
		type="button"
		class="selecteur"
		aria-labelledby="{id}-label {id}-valeur"
		aria-haspopup="dialog"
		onclick={() => (ouvert = true)}
	>
		{#if selection}
			<span class="valeur" id="{id}-valeur">{selection.nom} ({selection.code})</span>
		{:else}
			<span class="placeholder" id="{id}-valeur">Choisissez dans la liste</span>
		{/if}
		<ChevronDown size={20} aria-hidden="true" />
	</button>
	<p class="aide">Sert uniquement à pré-remplir vos cultures les plus probables.</p>
</div>

<BasDePage bind:ouvert titre="Votre département">
	<div class="panneau">
		<div class="recherche">
			<Search size={20} aria-hidden="true" />
			<input
				type="search"
				placeholder="Nom ou numéro…"
				aria-label="Rechercher un département"
				bind:value={recherche}
			/>
		</div>
		<button type="button" class="geo" disabled={geoEnCours} onclick={utiliserMaPosition}>
			<LocateFixed size={20} aria-hidden="true" />
			{geoEnCours ? 'Localisation…' : 'Utiliser ma position'}
		</button>
		{#if erreurGeo}<p class="erreur-geo" role="alert">{erreurGeo}</p>{/if}
		<ul class="liste">
			{#each resultats as d (d.code)}
				<li>
					<button
						type="button"
						class="option"
						class:choisie={d.code === valeur}
						onclick={() => choisir(d)}
					>
						<span class="code">{d.code}</span>
						<span class="nom">{d.nom}</span>
						{#if d.code === valeur}<Check size={20} aria-hidden="true" />{/if}
					</button>
				</li>
			{:else}
				<li class="vide">Aucun département ne correspond — vérifiez l'orthographe.</li>
			{/each}
		</ul>
	</div>
</BasDePage>

<style>
	.champ-departement {
		display: flex;
		flex-direction: column;
	}
	.label {
		font-size: 15px;
		font-weight: 500;
		line-height: 22px;
		margin-bottom: 6px;
		color: var(--encre);
	}
	.facultatif {
		color: var(--encre-secondaire);
		font-weight: 400;
	}
	.selecteur {
		width: 100%;
		height: 56px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--esp-3);
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		padding: 0 var(--esp-4);
		font-size: 17px;
		color: var(--encre);
		text-align: left;
	}
	@media (min-width: 1024px) {
		.selecteur {
			height: 48px;
		}
	}
	.selecteur :global(svg) {
		flex-shrink: 0;
		color: var(--encre-secondaire);
	}
	.placeholder {
		color: var(--encre-attenuee);
	}
	.aide {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
		margin-top: 6px;
	}

	/* --- Contenu de la feuille --- */
	.panneau {
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.recherche {
		display: flex;
		align-items: center;
		gap: var(--esp-2);
		height: 48px;
		padding: 0 var(--esp-3);
		background: var(--fond-page);
		border: 1.5px solid var(--bordure);
		border-radius: var(--rayon-m);
		color: var(--encre-secondaire);
	}
	.recherche input {
		flex: 1;
		min-width: 0;
		height: 100%;
		border: none;
		background: none;
		font-size: 17px;
		color: var(--encre);
	}
	.recherche input:focus-visible {
		outline: none;
		box-shadow: none;
	}
	.recherche:focus-within {
		border-color: var(--couleur-primaire);
	}
	.geo {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--esp-2);
		min-height: 48px;
		border: none;
		background: none;
		border-radius: var(--rayon-m);
		color: var(--couleur-primaire);
		font-size: 15px;
		font-weight: 600;
	}
	.geo:disabled {
		color: var(--encre-attenuee);
	}
	.erreur-geo {
		font-size: 13px;
		line-height: 18px;
		color: var(--erreur-texte);
		text-align: center;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		max-height: 48vh;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.option {
		width: 100%;
		display: flex;
		align-items: center;
		gap: var(--esp-3);
		min-height: 48px;
		padding: 0 var(--esp-3);
		border: none;
		background: none;
		border-radius: var(--rayon-s);
		font-size: 17px;
		color: var(--encre);
		text-align: left;
	}
	.option .code {
		min-width: 34px;
		color: var(--encre-secondaire);
		font-variant-numeric: tabular-nums;
	}
	.option .nom {
		flex: 1;
	}
	.option.choisie {
		background: var(--couleur-primaire-teinte);
	}
	.option.choisie :global(svg) {
		color: var(--couleur-primaire);
	}
	@media (hover: hover) and (pointer: fine) {
		.option:hover {
			background: var(--couleur-primaire-teinte);
		}
	}
	.vide {
		padding: var(--esp-4) var(--esp-3);
		font-size: 15px;
		color: var(--encre-secondaire);
	}
</style>
