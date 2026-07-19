<script lang="ts">
	// Onboarding E-04 → E-07 : exploitation, première parcelle, premier
	// traitement, succès + installation PWA. Objectif < 5 minutes.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { CheckCircle2, Check } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import FormulaireTraitement from '$lib/composants/FormulaireTraitement.svelte';
	import { ouvrirBaseLocale, type ParcelleLocale } from '$lib/client/db';
	import { creerParcelleLocale } from '$lib/client/registre-local';
	import { session, rafraichirExploitation } from '$lib/client/session.svelte';
	import { lancerSynchronisation } from '$lib/client/etat.svelte';

	let etape = $state<1 | 2 | 3 | 4>(1);

	onMount(() => {
		if (session.exploitation) etape = 2;
	});

	// --- Étape 1 : exploitation (E-04) — création EN LIGNE (doc 04 § 3.2) ---
	let nomExploitation = $state('');
	let departement = $state('');
	let production = $state('viticulture');
	let erreurNom = $state<string | null>(null);
	let erreurReseau = $state<string | null>(null);
	let chargement = $state(false);
	const productions = [
		['viticulture', 'Viticulture'],
		['grandes_cultures', 'Grandes cultures'],
		['maraichage', 'Maraîchage'],
		['arboriculture', 'Arboriculture'],
		['autre', 'Autre']
	];

	async function creerExploitation(e: SubmitEvent) {
		e.preventDefault();
		if (!nomExploitation.trim()) {
			erreurNom = 'Donnez un nom à votre exploitation — même « Chez moi » fonctionne, vous pourrez le changer plus tard.';
			return;
		}
		chargement = true;
		erreurReseau = null;
		try {
			const reponse = await fetch('/api/exploitations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					nom: nomExploitation,
					departement: departement || undefined,
					productionPrincipale: production
				})
			});
			if (!reponse.ok) {
				erreurReseau = (await reponse.json()).message;
				return;
			}
			await rafraichirExploitation();
			etape = 2;
		} catch {
			erreurReseau = 'La connexion a été interrompue. Vos informations sont conservées — réessayez.';
		} finally {
			chargement = false;
		}
	}

	// --- Étape 2 : première parcelle (E-05) — locale d'abord ---
	let nomParcelle = $state('');
	let surface = $state('');
	let culture = $state('Vigne');
	let ilotPac = $state('');
	let ilotOuvert = $state(false);
	let erreurParcelle = $state<string | null>(null);
	let parcelleCreee = $state<ParcelleLocale | null>(null);

	$effect(() => {
		culture =
			production === 'viticulture' ? 'Vigne' : production === 'grandes_cultures' ? 'Blé tendre d’hiver' : '';
	});

	async function creerPremiereParcelle(e: SubmitEvent) {
		e.preventDefault();
		const surfaceNum = Number(surface.replace(',', '.'));
		if (!nomParcelle.trim() || !(surfaceNum > 0)) {
			erreurParcelle = 'Indiquez un nom et une surface — une valeur approximative suffit.';
			return;
		}
		parcelleCreee = await creerParcelleLocale(ouvrirBaseLocale(), {
			nom: nomParcelle.trim(),
			surface_ha: String(surfaceNum),
			culture: culture.trim() || 'Autre',
			statut_bio: 'conventionnel',
			reference_ilot_pac: ilotPac.trim() || null
		});
		void lancerSynchronisation();
		etape = 3;
	}

	// --- Étape 3/4 : premier traitement (E-06) puis succès (E-07) ---
	let dureeSaisie = $state<number | null>(null);
	let invitePwa = $state<{ prompt: () => Promise<void> } | null>(null);

	onMount(() => {
		window.addEventListener('beforeinstallprompt', (e) => {
			e.preventDefault();
			invitePwa = e as never;
		});
	});
</script>

<svelte:head><title>Bienvenue — Pulvo</title></svelte:head>

<div class="tunnel">
	<img class="logo" src="/images/logo-pulvo-icone.svg" alt="" width="24" height="24" />
	{#if etape < 4}
		<p class="indicateur">Étape {etape} sur 3</p>
		<div class="progression" role="progressbar" aria-valuenow={etape} aria-valuemin={1} aria-valuemax={3}>
			<div class="barre" style="width: {(etape / 3) * 100}%"></div>
		</div>
	{/if}

	{#if etape === 1}
		<h1>Bienvenue. Commençons par votre exploitation.</h1>
		<form onsubmit={creerExploitation} novalidate>
			{#if erreurReseau}<p class="erreur-globale" role="alert">{erreurReseau}</p>{/if}
			<Champ
				id="nom-exploitation"
				label="Nom de l'exploitation"
				placeholder="Domaine des Brandes"
				bind:valeur={nomExploitation}
				bind:erreur={erreurNom}
			/>
			<Champ
				id="departement"
				label="Département"
				facultatif
				inputmode="numeric"
				placeholder="16"
				aide="Sert uniquement à pré-remplir vos cultures les plus probables."
				bind:valeur={departement}
			/>
			<div class="radio-cartes" role="radiogroup" aria-label="Production principale">
				{#each productions as [valeur, libelle] (valeur)}
					<button
						type="button"
						class="radio-carte"
						class:choisie={production === valeur}
						role="radio"
						aria-checked={production === valeur}
						onclick={() => (production = valeur)}
					>
						{libelle}
						{#if production === valeur}<Check size={20} aria-hidden="true" />{/if}
					</button>
				{/each}
			</div>
			<Bouton type="submit" pleineLargeur {chargement} libelleChargement="Création…">Continuer</Bouton>
		</form>
	{:else if etape === 2}
		<h1>Créez votre première parcelle. Les autres viendront après.</h1>
		<form onsubmit={creerPremiereParcelle} novalidate>
			{#if erreurParcelle}<p class="erreur-globale" role="alert">{erreurParcelle}</p>{/if}
			<Champ id="nom-parcelle" label="Nom de la parcelle" placeholder="Les Fosses" bind:valeur={nomParcelle} />
			<Champ
				id="surface"
				label="Surface"
				inputmode="decimal"
				unite="ha"
				aide="Une valeur approximative suffit pour commencer, vous pourrez la corriger."
				bind:valeur={surface}
			/>
			<Champ id="culture" label="Culture" bind:valeur={culture} />
			{#if ilotOuvert}
				<Champ
					id="ilot"
					label="Référence îlot PAC"
					facultatif
					aide="Facultatif — utile pour vos contrôles PAC."
					bind:valeur={ilotPac}
				/>
			{:else}
				<Bouton variante="tertiaire" onclick={() => (ilotOuvert = true)}>Référence îlot PAC — facultatif</Bouton>
			{/if}
			<Bouton type="submit" pleineLargeur>Créer la parcelle</Bouton>
			<p class="note">Vous pourrez ajouter vos autres parcelles à tout moment, ou les dupliquer d'un geste.</p>
		</form>
	{:else if etape === 3}
		<h1>Enregistrez votre dernier traitement — même celui d'il y a quinze jours.</h1>
		<FormulaireTraitement
			parcelles={parcelleCreee ? [parcelleCreee] : []}
			libelleBouton="Enregistrer le traitement"
			onEnregistre={(_, duree) => {
				dureeSaisie = duree;
				etape = 4;
			}}
		/>
		<Bouton variante="tertiaire" pleineLargeur onclick={() => (etape = 4)}>
			Je saisirai mon premier traitement plus tard
		</Bouton>
	{:else}
		<div class="succes">
			<span class="pastille"><CheckCircle2 size={48} aria-hidden="true" /></span>
			<h1>{dureeSaisie !== null ? 'Votre registre est ouvert. Premier traitement enregistré.' : 'Votre registre est prêt.'}</h1>
			{#if dureeSaisie !== null}
				<div class="carte-valeur">
					<p>Temps de saisie : <strong class="duree">{dureeSaisie} secondes</strong>.</p>
					<p>À ce rythme, votre saison entière tient en moins de 10 minutes.</p>
				</div>
			{/if}
			<div class="carte-pwa">
				<h2>Installez Pulvo sur votre écran d'accueil</h2>
				<p>Une fois installé, Pulvo fonctionne <strong>même sans réseau, au milieu des vignes</strong>.</p>
				{#if invitePwa}
					<Bouton pleineLargeur onclick={() => void invitePwa?.prompt()}>Installer Pulvo</Bouton>
				{:else}
					<p class="tuto">1. Touchez « Partager » — 2. « Sur l'écran d'accueil »</p>
				{/if}
			</div>
			<Bouton variante="secondaire" pleineLargeur onclick={() => void goto('/app')}>
				{invitePwa ? 'Plus tard, accéder à mon registre' : 'Accéder à mon registre'}
			</Bouton>
		</div>
	{/if}
</div>

<style>
	.tunnel {
		max-width: 440px;
		width: 100%;
		margin: 0 auto;
		padding: var(--esp-6) var(--esp-4) var(--esp-12);
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	.logo {
		align-self: center;
	}
	.indicateur {
		text-align: center;
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.progression {
		height: 4px;
		background: var(--bordure);
		border-radius: var(--rayon-plein);
		overflow: hidden;
	}
	.barre {
		height: 100%;
		background: var(--couleur-primaire);
		transition: width var(--transition);
	}
	h1 {
		font-size: 24px;
		line-height: 30px;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	.erreur-globale {
		background: var(--erreur-fond);
		color: var(--erreur-texte);
		padding: var(--esp-3) var(--esp-4);
		border-radius: var(--rayon-m);
		font-size: 15px;
		line-height: 22px;
	}
	.radio-cartes {
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.radio-carte {
		min-height: 64px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 var(--esp-4);
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		font-size: 17px;
		color: var(--encre);
	}
	.radio-carte.choisie {
		background: var(--couleur-primaire-teinte);
		border: 2px solid var(--couleur-primaire);
	}
	.radio-carte :global(svg) {
		color: var(--couleur-primaire);
	}
	.note {
		font-size: 13px;
		color: var(--encre-secondaire);
		text-align: center;
	}
	.succes {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: var(--esp-5);
	}
	.pastille {
		width: 80px;
		height: 80px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--rayon-plein);
		background: var(--succes-fond);
		color: var(--succes);
	}
	.carte-valeur,
	.carte-pwa {
		width: 100%;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-5);
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		font-size: 15px;
		line-height: 22px;
	}
	.duree {
		font-family: var(--police-titres);
		font-size: 28px;
		font-weight: 700;
	}
	.carte-pwa h2 {
		font-size: 19px;
	}
	.tuto {
		color: var(--encre-secondaire);
	}
</style>
