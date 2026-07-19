<script lang="ts">
	// E-34 — Parcelle, détail / édition. L'archivage ne supprime rien.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { ouvrirBaseLocale, type ParcelleLocale, type TraitementLocal } from '$lib/client/db';
	import { modifierParcelleLocale } from '$lib/client/registre-local';
	import { dateFr, surfaceFr } from '$lib/client/dates';
	import { afficherToast, lancerSynchronisation } from '$lib/client/etat.svelte';

	const db = ouvrirBaseLocale();
	let parcelle = $state<ParcelleLocale | null>(null);
	let derniers = $state<TraitementLocal[]>([]);
	let nom = $state('');
	let surface = $state('');
	let culture = $state('');
	let ilotPac = $state('');
	let statutBio = $state<'conventionnel' | 'conversion' | 'bio'>('conventionnel');
	let confirmationArchivage = $state(false);

	onMount(async () => {
		parcelle = (await db.parcelles.get(page.params.id!)) ?? null;
		if (!parcelle) return;
		nom = parcelle.nom;
		surface = surfaceFr(parcelle.surface_ha);
		culture = parcelle.culture;
		ilotPac = parcelle.reference_ilot_pac ?? '';
		statutBio = parcelle.statut_bio;
		derniers = (
			await db.traitements
				.where('parcelle_id')
				.equals(parcelle.id)
				.filter((t) => !t.supprime_le)
				.toArray()
		)
			.sort((a, b) => (a.date_traitement < b.date_traitement ? 1 : -1))
			.slice(0, 3);
	});

	const modifie = $derived(
		parcelle !== null &&
			(nom !== parcelle.nom ||
				surface.replace(',', '.') !== parcelle.surface_ha ||
				culture !== parcelle.culture ||
				ilotPac !== (parcelle.reference_ilot_pac ?? '') ||
				statutBio !== parcelle.statut_bio)
	);

	async function enregistrer(e: SubmitEvent) {
		e.preventDefault();
		if (!parcelle || !modifie) return;
		await modifierParcelleLocale(db, parcelle.id, {
			nom: nom.trim(),
			surface_ha: surface.replace(',', '.'),
			culture: culture.trim(),
			reference_ilot_pac: ilotPac.trim() || null,
			statut_bio: statutBio
		});
		void lancerSynchronisation();
		afficherToast('Parcelle modifiée.');
		void goto('/app/parcelles');
	}

	async function archiver() {
		if (!parcelle) return;
		await modifierParcelleLocale(db, parcelle.id, { archivee_le: new Date().toISOString() } as never);
		void lancerSynchronisation();
		afficherToast('Parcelle archivée.');
		void goto('/app/parcelles');
	}
</script>

<svelte:head><title>{parcelle?.nom ?? 'Parcelle'} — Pulvo</title></svelte:head>

<EnTeteApp titre={parcelle?.nom ?? 'Parcelle'} retour="/app/parcelles" />

<main>
	{#if parcelle}
		<form onsubmit={enregistrer} novalidate>
			<Champ id="nom" label="Nom de la parcelle" bind:valeur={nom} />
			<Champ id="surface" label="Surface" inputmode="decimal" unite="ha" bind:valeur={surface} />
			<Champ id="culture" label="Culture" bind:valeur={culture} />
			<Champ id="ilot" label="Référence îlot PAC" facultatif bind:valeur={ilotPac} />
			<div class="bio">
				<span class="label-bio">Production</span>
				<div class="segmente" role="radiogroup" aria-label="Statut de production">
					{#each [['conventionnel', 'Conventionnel'], ['conversion', 'En conversion'], ['bio', 'Bio']] as [valeur, libelle] (valeur)}
						<button
							type="button"
							class:actif={statutBio === valeur}
							role="radio"
							aria-checked={statutBio === valeur}
							onclick={() => (statutBio = valeur as never)}
						>
							{libelle}
						</button>
					{/each}
				</div>
				<p class="aide">Mention « agriculture biologique » du registre (arrêté du 24/12/2025).</p>
			</div>
			<Bouton type="submit" pleineLargeur desactive={!modifie}>Enregistrer les modifications</Bouton>
		</form>

		<section class="traitements">
			<h2>Traitements sur cette parcelle</h2>
			{#if derniers.length === 0}
				<p class="vide">Aucun traitement pour l'instant.</p>
			{:else}
				<ul>
					{#each derniers as t (t.id)}
						<li><a href="/app/traitements/{t.id}">{t.produit_nom} — {dateFr(t.date_traitement)}</a></li>
					{/each}
				</ul>
				<a class="voir-tout" href="/app/registre?parcelle={parcelle.id}">Voir tout dans le registre</a>
			{/if}
		</section>

		{#if !parcelle.archivee_le}
			<Bouton variante="tertiaire" onclick={() => (confirmationArchivage = true)}>
				Archiver cette parcelle
			</Bouton>
		{/if}
	{/if}
</main>

{#if confirmationArchivage && parcelle}
	<div class="voile" role="dialog" aria-label="Confirmer l'archivage">
		<div class="feuille">
			<h2>Archiver « {parcelle.nom} » ?</h2>
			<p>
				Ses traitements restent dans le registre et dans vos exports. Vous pourrez la désarchiver à
				tout moment.
			</p>
			<Bouton pleineLargeur onclick={archiver}>Archiver</Bouton>
			<Bouton variante="secondaire" pleineLargeur onclick={() => (confirmationArchivage = false)}>
				Annuler
			</Bouton>
		</div>
	</div>
{/if}

<style>
	main {
		flex: 1;
		padding: var(--esp-4);
		max-width: 440px;
		width: 100%;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--esp-8);
	}
	form {
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	.label-bio {
		font-size: 15px;
		font-weight: 500;
		display: block;
		margin-bottom: 6px;
	}
	.segmente {
		display: flex;
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		overflow: hidden;
	}
	.segmente button {
		flex: 1;
		height: 48px;
		border: none;
		background: var(--fond-surface);
		font-size: 15px;
		color: var(--encre);
	}
	.segmente button + button {
		border-left: 1.5px solid var(--bordure-interactive);
	}
	.segmente button.actif {
		background: var(--couleur-primaire);
		color: #fff;
		font-weight: 600;
	}
	.aide {
		font-size: 13px;
		color: var(--encre-secondaire);
		margin-top: 6px;
	}
	.traitements h2 {
		font-size: 19px;
		margin-bottom: var(--esp-3);
	}
	.traitements ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.traitements a {
		min-height: 48px;
		display: inline-flex;
		align-items: center;
	}
	.vide {
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.voir-tout {
		display: inline-flex;
		min-height: 48px;
		align-items: center;
		font-weight: 500;
	}
	.voile {
		position: fixed;
		inset: 0;
		background: rgba(28, 36, 32, 0.5);
		z-index: var(--z-bottom-sheet);
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}
	.feuille {
		background: var(--fond-surface);
		border-radius: var(--rayon-xl) var(--rayon-xl) 0 0;
		box-shadow: var(--ombre-3);
		padding: var(--esp-6) var(--esp-4);
		width: 100%;
		max-width: 640px;
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
	}
	.feuille h2 {
		font-size: 19px;
	}
	.feuille p {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
	}
</style>
