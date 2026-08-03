<script lang="ts">
	// Encart CTA contextuel unique (doc 06 § 5.5, doc 02 § 4.4) : inséré après le
	// premier tiers de chaque article et en conclusion. Jamais de pop-up.
	import Bouton from '$lib/composants/Bouton.svelte';
</script>

<aside class="cta-encart">
	<p>
		<strong>Essayez Pulvo gratuitement</strong> — 3 parcelles, export conforme inclus.
	</p>
	<Bouton href="/inscription">Créer mon compte</Bouton>
</aside>

<style>
	.cta-encart {
		background: var(--couleur-primaire-teinte);
		border-left: 4px solid var(--couleur-primaire);
		border-radius: var(--rayon-l);
		padding: var(--esp-5);
		margin: var(--esp-8) 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
		align-items: flex-start;
	}
	.cta-encart p {
		font-size: 17px;
		line-height: 26px;
		color: var(--encre);
		margin: 0;
	}
</style>
