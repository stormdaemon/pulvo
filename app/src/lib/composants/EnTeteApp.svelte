<script lang="ts">
	// En-tête d'écran applicatif (doc 06 § 3.9) : titre ou retour + titre.
	import { ArrowLeft, Settings } from '@lucide/svelte';

	let {
		titre,
		retour,
		reglages = false
	}: { titre: string; retour?: string; reglages?: boolean } = $props();
</script>

<header>
	{#if retour}
		<a class="retour" href={retour} aria-label="Retour">
			<ArrowLeft size={24} />
		</a>
	{/if}
	<h1>{titre}</h1>
	{#if reglages}
		<a class="reglages" href="/app/reglages" aria-label="Réglages">
			<Settings size={24} />
		</a>
	{/if}
</header>

<style>
	header {
		display: flex;
		align-items: center;
		gap: var(--esp-2);
		height: 56px;
		padding: 0 var(--esp-4);
		background: var(--fond-page);
	}
	h1 {
		font-size: 24px;
		line-height: 30px;
		font-weight: 700;
		flex: 1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.retour,
	.reglages {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		color: var(--encre);
		flex-shrink: 0;
	}
	.retour {
		margin-left: calc(-1 * var(--esp-3));
	}
	.reglages {
		margin-right: calc(-1 * var(--esp-3));
	}
</style>
