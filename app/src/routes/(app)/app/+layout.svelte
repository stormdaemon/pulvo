<script lang="ts">
	// Gabarit applicatif (doc 06 § 4) : bandeaux système, contenu, toasts.
	// L'app s'ouvre hors ligne si une session locale existe (E-27).
	// Transitions de page : fondu + léger glissement (160 ms, doc 06 § 2.7),
	// supprimées en mouvement réduit. La mise à jour PWA n'est jamais forcée :
	// toast persistant avec action « Actualiser » (E-37, doc 05 § PWA).
	import '$lib/styles/animations.css';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { fly } from 'svelte/transition';
	import { quartOut } from 'svelte/easing';
	import { ArrowDownToLine } from '@lucide/svelte';
	import BandeauOffline from '$lib/composants/BandeauOffline.svelte';
	import Toasts from '$lib/composants/Toasts.svelte';
	import { session, chargerSession } from '$lib/client/session.svelte';
	import { initialiserEtatClient } from '$lib/client/etat.svelte';

	let { children } = $props();

	let renvoiEnCours = $state(false);
	let renvoiFait = $state(false);
	let bandeauEmailMasque = $state(false);

	const mouvementReduit =
		typeof window !== 'undefined' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	// Mise à jour de la PWA : worker en attente détecté (message du SW ou
	// worker déjà « waiting » à l'ouverture de l'onglet).
	let majPrete = $state(false);
	let swEnAttente: ServiceWorker | null = null;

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

	onMount(() => {
		if (!('serviceWorker' in navigator)) return;
		const surMessage = (e: MessageEvent) => {
			if ((e.data as { type?: string } | null)?.type === 'PULVO_MAJ_PRETE') majPrete = true;
		};
		navigator.serviceWorker.addEventListener('message', surMessage);
		void navigator.serviceWorker.getRegistration().then((enregistrement) => {
			swEnAttente = enregistrement?.waiting ?? null;
			if (swEnAttente) majPrete = true;
		});
		return () => navigator.serviceWorker.removeEventListener('message', surMessage);
	});

	/** Tap sur « Actualiser » : le worker en attente prend le contrôle, puis rechargement de CET onglet uniquement. */
	async function actualiserApplication() {
		// Le worker en attente a pu arriver APRÈS le montage (message SW) :
		// on relit l'enregistrement au moment du tap.
		const enregistrement = await navigator.serviceWorker.getRegistration();
		const cible = enregistrement?.waiting ?? swEnAttente;
		if (cible) {
			navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
				once: true
			});
			cible.postMessage({ type: 'PULVO_SKIP_WAITING' });
		} else {
			window.location.reload();
		}
	}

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
		<div class="pile-pages">
			{#key page.url.pathname}
				<div
					class="page-transition"
					in:fly={{ y: mouvementReduit ? 0 : 8, duration: mouvementReduit ? 0 : 160, easing: quartOut }}
					out:fly={{ y: mouvementReduit ? 0 : -8, duration: mouvementReduit ? 0 : 160, easing: quartOut }}
				>
					{@render children()}
				</div>
			{/key}
		</div>
		<Toasts />
		{#if majPrete}
			<div
				class="toast-maj"
				role="status"
				transition:fly={{ y: mouvementReduit ? 0 : 16, duration: mouvementReduit ? 0 : 250, easing: quartOut }}
			>
				<ArrowDownToLine size={20} aria-hidden="true" />
				<span>Une nouvelle version de Pulvo est prête.</span>
				<button onclick={actualiserApplication}>Actualiser</button>
			</div>
		{/if}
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
	/*
	 * Transitions de page : les deux pages (sortante + entrante) occupent la
	 * même cellule de grille pendant le fondu, sans saut de mise en page. Le
	 * `flex: 1` reporté ici préserve le comportement `main { flex: 1 }` des
	 * pages (leur parent direct n'est plus .app).
	 */
	.pile-pages {
		flex: 1;
		display: grid;
		/* La rangée remplit toujours toute la hauteur : les pages courtes
		 * gardent leur `main { flex: 1 }` plein écran, comme avant. */
		grid-template-rows: minmax(100%, auto);
	}
	.page-transition {
		grid-area: 1 / 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	/*
	 * Toast de mise à jour (E-37) : persistant, même gabarit que les toasts
	 * éphémères. Centrage par marges automatiques (jamais transform : la
	 * transition fly l'écraserait).
	 */
	.toast-maj {
		position: fixed;
		bottom: 104px;
		left: 16px;
		right: 16px;
		width: fit-content;
		max-width: 100%;
		margin-inline: auto;
		display: flex;
		align-items: center;
		gap: var(--esp-2);
		background: var(--fond-inverse);
		color: #fff;
		font-size: 15px;
		line-height: 22px;
		padding: var(--esp-3) var(--esp-4);
		border-radius: var(--rayon-m);
		box-shadow: var(--ombre-2);
		z-index: var(--z-toast);
	}
	.toast-maj button {
		background: none;
		border: none;
		color: #fff;
		font-weight: 600;
		text-decoration: underline;
		min-height: 48px;
		padding: 0 var(--esp-2);
	}
	@media (min-width: 1024px) {
		.toast-maj {
			left: auto;
			right: var(--esp-6);
			margin-inline: 0;
			bottom: var(--esp-6);
		}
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
