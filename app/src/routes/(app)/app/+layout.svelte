<script lang="ts">
	// Gabarit applicatif (doc 06 § 4) : bandeaux système, contenu, toasts.
	// L'app s'ouvre hors ligne si une session locale existe (E-27).
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import BandeauOffline from '$lib/composants/BandeauOffline.svelte';
	import Toasts from '$lib/composants/Toasts.svelte';
	import { session, chargerSession } from '$lib/client/session.svelte';
	import { initialiserEtatClient } from '$lib/client/etat.svelte';

	let { children } = $props();

	let renvoiEnCours = $state(false);
	let renvoiFait = $state(false);
	let bandeauEmailMasque = $state(false);

	onMount(async () => {
		initialiserEtatClient();
		await chargerSession();
		if (!session.utilisateur) {
			// Pas de session (ni serveur ni cache local) : retour à la connexion.
			await goto('/connexion');
			return;
		}
		if (!session.exploitation && page.url.pathname !== '/app/onboarding') {
			await goto('/app/onboarding');
		}
	});

	async function renvoyerEmail() {
		renvoiEnCours = true;
		try {
			await fetch('/api/auth/verification/demander', { method: 'POST' });
			renvoiFait = true;
			setTimeout(() => (renvoiFait = false), 60_000);
		} finally {
			renvoiEnCours = false;
		}
	}
</script>

{#if session.chargee && session.utilisateur}
	<div class="app">
		<BandeauOffline />
		{#if !session.utilisateur.emailVerifieLe && !bandeauEmailMasque && page.url.pathname !== '/app/onboarding'}
			<div class="bandeau-email" role="status">
				<span>Confirmez votre adresse e-mail pour sécuriser votre compte.</span>
				{#if renvoiFait}
					<span class="envoye">E-mail envoyé</span>
				{:else}
					<button onclick={renvoyerEmail} disabled={renvoiEnCours}>
						{renvoiEnCours ? 'Envoi…' : "Renvoyer l'e-mail"}
					</button>
				{/if}
				<button class="masquer" onclick={() => (bandeauEmailMasque = true)} aria-label="Masquer">✕</button>
			</div>
		{/if}
		{@render children()}
		<Toasts />
	</div>
{:else if session.chargee}
	<p class="chargement">Redirection…</p>
{/if}

<style>
	.app {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}
	.bandeau-email {
		display: flex;
		align-items: center;
		gap: var(--esp-3);
		flex-wrap: wrap;
		background: var(--info-fond);
		color: var(--info-texte);
		font-size: 15px;
		line-height: 22px;
		padding: var(--esp-2) var(--esp-4);
		z-index: var(--z-bandeau);
	}
	.bandeau-email button {
		background: none;
		border: none;
		color: var(--info-texte);
		font-weight: 600;
		text-decoration: underline;
		min-height: 48px;
		padding: 0;
	}
	.bandeau-email .masquer {
		margin-left: auto;
		text-decoration: none;
		width: 48px;
	}
	.envoye {
		font-weight: 600;
	}
	.chargement {
		padding: var(--esp-8);
		text-align: center;
		color: var(--encre-secondaire);
	}
</style>
