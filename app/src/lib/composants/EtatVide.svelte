<script lang="ts">
	// État vide (doc 06 § 3.11) : icône en pastille, titre, phrase, action.
	import type { Snippet } from 'svelte';

	let {
		titre,
		phrase,
		icone,
		action
	}: { titre: string; phrase: string; icone: Snippet; action?: Snippet } = $props();
</script>

<div class="etat-vide">
	<span class="pastille" aria-hidden="true">{@render icone()}</span>
	<h2>{titre}</h2>
	<p>{phrase}</p>
	{#if action}{@render action()}{/if}
</div>

<style>
	.etat-vide {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		gap: var(--esp-4);
		padding: var(--esp-16) var(--esp-6);
	}
	.pastille {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 64px;
		height: 64px;
		border-radius: var(--rayon-plein);
		background: var(--couleur-primaire-teinte);
		color: var(--encre-secondaire);
	}
	h2 {
		font-size: 19px;
		line-height: 26px;
		font-weight: 600;
	}
	p {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
		max-width: 42ch;
	}
</style>
