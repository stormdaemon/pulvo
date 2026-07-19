<script lang="ts">
	// Toast unique (doc 06 § 3.8) : bas d'écran, jamais pour une action obligatoire.
	import { CheckCircle2, CircleAlert } from '@lucide/svelte';
	import { toasts } from '$lib/client/etat.svelte';
</script>

{#if toasts.actuel}
	<div
		class="toast"
		role={toasts.actuel.type === 'erreur' ? 'alert' : 'status'}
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
{/if}

<style>
	.toast {
		position: fixed;
		bottom: 104px;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		align-items: center;
		gap: var(--esp-2);
		max-width: calc(100vw - 32px);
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
			transform: none;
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
