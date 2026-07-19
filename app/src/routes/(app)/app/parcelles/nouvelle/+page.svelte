<script lang="ts">
	// Nouvelle parcelle (formulaire type E-05) — avec le mur des 3 parcelles
	// (E-18) : écran plein, deux boutons de même taille, jamais de bouton grisé.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { MapPin } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { ouvrirBaseLocale } from '$lib/client/db';
	import { creerParcelleLocale } from '$lib/client/registre-local';
	import { session } from '$lib/client/session.svelte';
	import { afficherToast, lancerSynchronisation } from '$lib/client/etat.svelte';

	let nbActives = $state(0);
	let charge = $state(false);
	let nom = $state('');
	let surface = $state('');
	let culture = $state('');
	let ilotPac = $state('');
	let ilotOuvert = $state(false);
	let erreur = $state<string | null>(null);

	onMount(async () => {
		nbActives = await ouvrirBaseLocale()
			.parcelles.filter((p) => !p.supprime_le && !p.archivee_le && !p.verrouillee_le)
			.count();
		charge = true;
	});

	const mur = $derived(charge && session.exploitation?.formule === 'gratuit' && nbActives >= 3);

	async function creer(e: SubmitEvent) {
		e.preventDefault();
		const surfaceNum = Number(surface.replace(',', '.'));
		if (!nom.trim()) {
			erreur = 'Donnez un nom à votre parcelle.';
			return;
		}
		if (!(surfaceNum > 0)) {
			erreur = 'Indiquez une surface — une valeur approximative suffit.';
			return;
		}
		await creerParcelleLocale(ouvrirBaseLocale(), {
			nom: nom.trim(),
			surface_ha: String(surfaceNum),
			culture: culture.trim() || 'Autre',
			statut_bio: 'conventionnel',
			reference_ilot_pac: ilotPac.trim() || null
		});
		void lancerSynchronisation();
		afficherToast('Parcelle créée.');
		void goto('/app/parcelles');
	}
</script>

<svelte:head><title>Nouvelle parcelle — Pulvo</title></svelte:head>

{#if mur}
	<!-- E-18 — Le mur des 3 parcelles -->
	<main class="mur">
		<div class="pastilles" aria-hidden="true">
			<span class="pastille verte"><MapPin size={20} /></span>
			<span class="pastille verte"><MapPin size={20} /></span>
			<span class="pastille verte"><MapPin size={20} /></span>
			<span class="pastille grise"><MapPin size={20} /></span>
		</div>
		<h1>Vous avez rempli vos 3 parcelles gratuites.</h1>
		<p>
			Pulvo Standard : parcelles illimitées, jusqu'à 5 utilisateurs, historique de toutes vos
			campagnes. <strong class="prix">139 €/an TTC</strong>, soit moins de 12 € par mois — quatre
			fois moins qu'une suite de gestion.
		</p>
		<div class="reassurance">
			Sans engagement au-delà de l'année. Vos 3 parcelles et tous vos traitements restent
			exactement où ils sont.
		</div>
		<Bouton pleineLargeur href="/app/abonnement">Passer au Standard — 139 €/an</Bouton>
		<Bouton variante="secondaire" pleineLargeur href="/app/parcelles">
			Rester en gratuit pour l'instant
		</Bouton>
	</main>
{:else}
	<EnTeteApp titre="Nouvelle parcelle" retour="/app/parcelles" />
	<main>
		<form onsubmit={creer} novalidate>
			{#if erreur}<p class="erreur-globale" role="alert">{erreur}</p>{/if}
			<Champ id="nom" label="Nom de la parcelle" placeholder="Les Fosses" bind:valeur={nom} />
			<Champ
				id="surface"
				label="Surface"
				inputmode="decimal"
				unite="ha"
				aide="Une valeur approximative suffit pour commencer, vous pourrez la corriger."
				bind:valeur={surface}
			/>
			<Champ id="culture" label="Culture" placeholder="Vigne" bind:valeur={culture} />
			{#if ilotOuvert}
				<Champ id="ilot" label="Référence îlot PAC" facultatif bind:valeur={ilotPac} />
			{:else}
				<Bouton variante="tertiaire" onclick={() => (ilotOuvert = true)}>Référence îlot PAC — facultatif</Bouton>
			{/if}
			<Bouton type="submit" pleineLargeur>Créer la parcelle</Bouton>
		</form>
	</main>
{/if}

<style>
	main {
		flex: 1;
		padding: var(--esp-4);
		max-width: 440px;
		width: 100%;
		margin: 0 auto;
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
	}
	.mur {
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
		padding-top: var(--esp-12);
		text-align: center;
	}
	.pastilles {
		display: flex;
		justify-content: center;
		gap: var(--esp-2);
	}
	.pastille {
		width: 48px;
		height: 48px;
		border-radius: var(--rayon-plein);
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
	.pastille.verte {
		background: var(--couleur-primaire-teinte);
		color: var(--couleur-primaire);
	}
	.pastille.grise {
		background: var(--bordure);
		color: var(--encre-attenuee);
	}
	h1 {
		font-size: 24px;
		line-height: 30px;
	}
	.mur p {
		font-size: 17px;
		line-height: 26px;
		text-align: left;
	}
	.prix {
		font-family: var(--police-titres);
		font-size: 28px;
		font-weight: 700;
	}
	.reassurance {
		background: var(--couleur-primaire-teinte);
		border-radius: var(--rayon-m);
		padding: var(--esp-4);
		font-size: 15px;
		line-height: 22px;
		text-align: left;
	}
</style>
