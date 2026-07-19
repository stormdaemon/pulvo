<script lang="ts">
	// E-21 — Confirmation d'abonnement : les effets immédiats, montrés.
	import { onMount } from 'svelte';
	import { CheckCircle2, Check } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import { rafraichirExploitation, session } from '$lib/client/session.svelte';
	import { lancerSynchronisation } from '$lib/client/etat.svelte';

	let verification = $state(true);

	onMount(async () => {
		// Le webhook Stripe fait foi : on interroge jusqu'à voir la formule changer.
		for (let i = 0; i < 10 && session.exploitation?.formule !== 'standard'; i++) {
			await new Promise((r) => setTimeout(r, 1500));
			await rafraichirExploitation();
		}
		verification = false;
		void lancerSynchronisation();
	});
</script>

<svelte:head><title>Bienvenue dans Pulvo Standard — Pulvo</title></svelte:head>

<main>
	<span class="pastille"><CheckCircle2 size={48} aria-hidden="true" /></span>
	{#if verification && session.exploitation?.formule !== 'standard'}
		<h1>Nous vérifions votre paiement auprès de Stripe.</h1>
		<p>Aucun double prélèvement n'est possible. Le résultat s'affichera ici d'ici quelques minutes.</p>
	{:else}
		<h1>Bienvenue dans Pulvo Standard.</h1>
		<ul>
			<li><Check size={20} aria-hidden="true" /> Parcelles illimitées : le mur des 3 parcelles a disparu.</li>
			<li><Check size={20} aria-hidden="true" /> Vos campagnes passées sont de nouveau consultables.</li>
			<li><Check size={20} aria-hidden="true" /> Invitez jusqu'à 5 utilisateurs depuis Réglages → Utilisateurs.</li>
		</ul>
		<p class="facture">Votre facture arrive par e-mail. Retrouvez-la à tout moment dans Réglages → Abonnement.</p>
	{/if}
	<Bouton pleineLargeur href="/app">Continuer ma saisie</Bouton>
</main>

<style>
	main {
		flex: 1;
		padding: var(--esp-12) var(--esp-4);
		max-width: 440px;
		width: 100%;
		margin: 0 auto;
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
	h1 {
		font-size: 24px;
		line-height: 30px;
	}
	p {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		text-align: left;
		width: 100%;
	}
	li {
		display: flex;
		gap: var(--esp-2);
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-m);
		padding: var(--esp-3) var(--esp-4);
		font-size: 15px;
		line-height: 22px;
	}
	li :global(svg) {
		color: var(--couleur-primaire);
		flex-shrink: 0;
		margin-top: 1px;
	}
	.facture {
		font-size: 15px;
	}
</style>
