<script lang="ts">
	// Bouton du design system (doc 06 § 3.1). Une action = un clic : l'état
	// chargement rend le bouton inerte immédiatement, sans saut de layout.
	import { RefreshCw } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let {
		variante = 'primaire',
		taille = 'L',
		type = 'button',
		chargement = false,
		desactive = false,
		libelleChargement = 'Envoi…',
		pleineLargeur = false,
		onclick,
		href,
		children
	}: {
		variante?: 'primaire' | 'secondaire' | 'tertiaire' | 'destructif';
		taille?: 'L' | 'M' | 'S';
		type?: 'button' | 'submit';
		chargement?: boolean;
		desactive?: boolean;
		libelleChargement?: string;
		pleineLargeur?: boolean;
		onclick?: (e: MouseEvent) => void;
		href?: string;
		children: Snippet;
	} = $props();

	const inerte = $derived(desactive || chargement);
</script>

{#if href && !inerte}
	<a {href} class="bouton {variante} taille-{taille}" class:pleine-largeur={pleineLargeur}>
		{@render children()}
	</a>
{:else}
	<button
		{type}
		class="bouton {variante} taille-{taille}"
		class:pleine-largeur={pleineLargeur}
		disabled={inerte}
		aria-busy={chargement}
		onclick={(e) => {
			if (!inerte) onclick?.(e);
		}}
	>
		{#if chargement}
			<span class="spinner" aria-hidden="true"><RefreshCw size={24} /></span>
			{libelleChargement}
		{:else}
			{@render children()}
		{/if}
	</button>
{/if}

<style>
	.bouton {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--esp-2);
		border-radius: var(--rayon-m);
		font-family: var(--police-texte);
		font-size: 17px;
		font-weight: 600;
		line-height: 24px;
		border: none;
		text-decoration: none;
		transition: background-color var(--transition), transform var(--transition);
		white-space: nowrap;
	}
	.taille-L {
		height: 56px;
		padding: 0 var(--esp-6);
	}
	.taille-M {
		height: 48px;
		padding: 0 var(--esp-5);
	}
	.taille-S {
		height: 40px;
		padding: 0 var(--esp-4);
		font-size: 15px;
	}
	.pleine-largeur {
		width: 100%;
	}

	.primaire {
		background: var(--couleur-primaire);
		color: #fff;
	}
	.primaire:hover:not(:disabled) {
		background: var(--couleur-primaire-hover);
	}
	.primaire:active:not(:disabled) {
		background: var(--couleur-primaire-active);
		transform: scale(0.98);
	}

	.secondaire {
		background: var(--fond-surface);
		color: var(--encre);
		border: 1.5px solid var(--bordure-interactive);
	}
	.secondaire:hover:not(:disabled) {
		background: var(--fond-page);
	}
	.secondaire:active:not(:disabled) {
		background: var(--couleur-primaire-teinte);
	}

	.tertiaire {
		background: none;
		color: var(--couleur-primaire);
		padding-inline: var(--esp-2);
		min-height: 48px;
	}
	.tertiaire:hover:not(:disabled) {
		text-decoration: underline;
	}

	.destructif {
		background: var(--erreur);
		color: #fff;
	}
	.destructif:hover:not(:disabled) {
		background: #8c1d18;
	}

	.bouton:disabled {
		background: var(--bordure);
		color: var(--encre-attenuee);
		border-color: var(--bordure);
		cursor: default;
	}
	.tertiaire:disabled {
		background: none;
	}

	.spinner {
		display: inline-flex;
		animation: rotation 1s linear infinite;
	}
	@keyframes rotation {
		to {
			transform: rotate(360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.spinner {
			animation: pulsation 1.2s ease-in-out infinite;
		}
		@keyframes pulsation {
			50% {
				opacity: 0.4;
			}
		}
	}
</style>
