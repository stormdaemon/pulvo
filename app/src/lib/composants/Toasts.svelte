<script lang="ts">
	// Toast unique (doc 06 § 3.8) : bas d'écran, jamais pour une action obligatoire.
	// Entrée/sortie en glissement fondu (250 ms) ; le bloc `{#key}` anime aussi
	// le remplacement d'un toast par le suivant, sans saut ni coupure.
	import { CheckCircle2, CircleAlert } from '@lucide/svelte';
	import { fly } from 'svelte/transition';
	import { quartOut } from 'svelte/easing';
	import { toasts } from '$lib/client/etat.svelte';

	const mouvementReduit =
		typeof window !== 'undefined' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const dureeEntree = mouvementReduit ? 0 : 250;
	const dureeSortie = mouvementReduit ? 0 : 180;
</script>

{#if toasts.actuel}
	{#key `${toasts.actuel.type}:${toasts.actuel.message}`}
		<div
			class="toast"
			role={toasts.actuel.type === 'erreur' ? 'alert' : 'status'}
			in:fly={{ y: mouvementReduit ? 0 : 16, duration: dureeEntree, easing: quartOut }}
			out:fly={{ y: mouvementReduit ? 0 : 16, duration: dureeSortie, easing: quartOut }}
		>
			{#if toasts.actuel.type === 'succes'}
				<CheckCircle2 size={20} aria-hidden="true" />
			{:else}
				<CircleAlert size={20} aria-hidden="true" />
			{/if}
			<span>{toasts.actuel.message}</span>
			{#if toasts.actuel.action}
				<button
					onclick={() => {
						toasts.actuel?.action?.fn();
						toasts.actuel = null;
					}}
				>
					{toasts.actuel.action.libelle}
				</button>
			{/if}
		</div>
	{/key}
{/if}

<style>
	/* Centrage par marges automatiques, jamais transform : la transition fly
	 * l'écraserait pendant l'animation. */
	.toast {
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
	@media (min-width: 1024px) {
		.toast {
			left: auto;
			right: var(--esp-6);
			margin-inline: 0;
			bottom: var(--esp-6);
		}
	}
	button {
		background: none;
		border: none;
		color: #fff;
		font-weight: 600;
		text-decoration: underline;
		min-height: 48px;
		padding: 0 var(--esp-2);
	}
</style>
