<script lang="ts">
	// E-24 — Downgrade / résiliation : « résilier = arrêter le renouvellement ».
	// Deux temps : récapitulatif honnête AVANT confirmation (jamais de motifs en
	// barrière), puis état « résiliation programmée » avec motifs facultatifs
	// et « Me réabonner » (doc 06 § 12.3).
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import Bouton from '$lib/composants/Bouton.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { session, rafraichirExploitation } from '$lib/client/session.svelte';
	import { etatSync, afficherToast } from '$lib/client/etat.svelte';
	import { dateFr } from '$lib/client/dates';
	import {
		lireResiliationLocale,
		noterResiliationLocale,
		effacerResiliationLocale
	} from '$lib/client/abonnement';

	let etape = $state<1 | 2>(1);
	let chargement = $state(false);
	let chargementReprise = $state(false);
	let erreur = $state<string | null>(null);
	let dateFin = $state<string | null>(null);
	let motif = $state<string | null>(null);
	let motifEnvoye = $state(false);

	const motifs = [
		'trop cher',
		"je n'ai plus l'exploitation",
		'il manque quelque chose',
		'autre'
	];

	onMount(() => {
		// Résiliation déjà programmée : on arrive directement à l'état 2.
		const existante = session.exploitation ? lireResiliationLocale(session.exploitation.id) : null;
		if (existante) {
			dateFin = existante.dateFin;
			etape = 2;
		} else {
			dateFin = session.exploitation?.formuleExpireLe ?? null;
		}
	});

	async function confirmer() {
		if (!session.exploitation) return;
		erreur = null;
		chargement = true;
		try {
			const reponse = await fetch('/api/abonnement/resiliation', { method: 'POST' });
			if (!reponse.ok) {
				erreur = (await reponse.json()).message ?? 'La résiliation a échoué — réessayez.';
				return;
			}
			const corps = (await reponse.json()) as { ok: boolean; dateFin?: string };
			dateFin = corps.dateFin ?? dateFin;
			if (dateFin) noterResiliationLocale(session.exploitation.id, dateFin);
			etape = 2;
		} catch {
			erreur = 'La résiliation nécessite une connexion internet. Réessayez en zone couverte.';
		} finally {
			chargement = false;
		}
	}

	async function meReabonner() {
		if (!session.exploitation) return;
		erreur = null;
		chargementReprise = true;
		try {
			const reponse = await fetch('/api/abonnement/reprise', { method: 'POST' });
			if (!reponse.ok) {
				erreur = (await reponse.json()).message ?? 'La reprise a échoué — réessayez.';
				return;
			}
			effacerResiliationLocale(session.exploitation.id);
			await rafraichirExploitation();
			afficherToast('Renouvellement réactivé.');
			void goto('/app/abonnement');
		} catch {
			erreur = 'La reprise nécessite une connexion internet.';
		} finally {
			chargementReprise = false;
		}
	}

	function choisirMotif(m: string) {
		motif = m;
		// Aucun endpoint ne collecte les motifs en V1 : accusé local, sans blocage.
		motifEnvoye = true;
	}
</script>

<svelte:head><title>Résilier le renouvellement — Pulvo</title></svelte:head>

<EnTeteApp titre="Résilier le renouvellement" retour="/app/abonnement" />

<main>
	{#if etape === 1}
		<h2>Résilier le renouvellement ?</h2>
		<p class="echeance">
			Votre abonnement reste actif{dateFin ? ` jusqu'au ${dateFr(dateFin)}` : " jusqu'à son échéance"}.
			Ensuite, votre compte passera en gratuit.
		</p>

		<div class="encart-honnetete">
			<p>
				En gratuit : 3 parcelles consultables et modifiables (vous choisirez lesquelles),
				1 utilisateur (les autres perdront l'accès), lecture limitée à la campagne en cours.
			</p>
			<p>
				<strong>Rien n'est supprimé.</strong> Vos parcelles au-delà de 3 et vos campagnes
				passées sont conservées : elles redeviennent accessibles si vous vous réabonnez, et
				restent incluses dans l'export intégral de vos données, disponible à tout moment,
				gratuitement.
			</p>
		</div>

		{#if erreur}<p class="erreur-globale" role="alert">{erreur}</p>{/if}

		{#if etatSync.horsLigne}
			<div class="encart-bloquant">
				La résiliation nécessite une connexion internet. Réessayez en zone couverte — rien ne
				presse, votre abonnement reste actif en attendant.
			</div>
		{:else}
			<Bouton
				variante="destructif"
				taille="M"
				{chargement}
				libelleChargement="Confirmation…"
				onclick={confirmer}
			>
				Confirmer la résiliation
			</Bouton>
		{/if}
		<Bouton variante="secondaire" taille="M" onclick={() => goto('/app/abonnement')}>
			Garder mon abonnement
		</Bouton>
	{:else}
		<h2>C'est noté.</h2>
		<p class="confirmation">
			Votre abonnement reste actif{dateFin ? ` jusqu'au ${dateFr(dateFin)}` : " jusqu'à son échéance"}
			— aucun prélèvement n'aura lieu. Vous pouvez changer d'avis jusqu'à cette date en un clic.
		</p>

		{#if erreur}<p class="erreur-globale" role="alert">{erreur}</p>{/if}

		<Bouton
			pleineLargeur
			chargement={chargementReprise}
			libelleChargement="Reprise…"
			desactive={etatSync.horsLigne}
			onclick={meReabonner}
		>
			Me réabonner
		</Bouton>

		<!-- Question facultative, APRÈS confirmation — jamais en barrière (§ 12.3). -->
		<section class="motifs">
			<h3>Pourquoi partez-vous ? <span class="facultatif">— facultatif</span></h3>
			{#if motifEnvoye}
				<p class="merci">Merci pour votre retour.</p>
			{:else}
				<div class="radio-cartes">
					{#each motifs as m (m)}
						<button type="button" class="radio-carte" class:choisie={motif === m} onclick={() => choisirMotif(m)}>
							{m}
						</button>
					{/each}
				</div>
				<button class="passer" onclick={() => (motifEnvoye = true)}>Passer</button>
			{/if}
		</section>

		<Bouton variante="secondaire" pleineLargeur onclick={() => goto('/app/reglages')}>
			Retour à mes réglages
		</Bouton>
	{/if}
</main>

<style>
	main {
		flex: 1;
		padding: var(--esp-4);
		max-width: 440px;
		width: 100%;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	h2 {
		font-size: 24px;
		line-height: 30px;
	}
	.echeance,
	.confirmation {
		font-size: 17px;
		line-height: 26px;
	}
	.encart-honnetete {
		background: var(--fond-page);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-m);
		padding: var(--esp-4);
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
	}
	.encart-honnetete p {
		font-size: 15px;
		line-height: 22px;
	}
	.encart-bloquant {
		background: var(--attente-fond);
		color: var(--attente-texte);
		padding: var(--esp-4);
		border-radius: var(--rayon-m);
		font-size: 15px;
		line-height: 22px;
	}
	.motifs {
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
	}
	.motifs h3 {
		font-size: 15px;
		font-weight: 500;
	}
	.facultatif {
		font-weight: 400;
		color: var(--encre-secondaire);
	}
	.radio-cartes {
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.radio-carte {
		min-height: 56px;
		display: flex;
		align-items: center;
		padding: 0 var(--esp-4);
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		font-size: 17px;
		color: var(--encre);
		text-align: left;
	}
	.radio-carte.choisie {
		background: var(--couleur-primaire-teinte);
		border: 2px solid var(--couleur-primaire);
	}
	.passer {
		align-self: flex-start;
		background: none;
		border: none;
		color: var(--encre-secondaire);
		font-size: 15px;
		min-height: 48px;
		padding: 0;
		text-decoration: underline;
	}
	.merci {
		font-size: 15px;
		color: var(--succes-texte);
	}
</style>
