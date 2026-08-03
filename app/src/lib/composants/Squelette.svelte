<script lang="ts">
	// Bloc de chargement générique : barres à balayage lumineux (« shimmer »)
	// aux couleurs des jetons. Deux variantes : `ligne` (empilement de barres,
	// la dernière raccourcie) et `carte` (encart bordé avec titre + deux lignes).
	// Le visuel est masqué aux technologies d'assistance ; un texte de statut
	// « Chargement… » est rendu à la place.
	//
	// Usage : <Squelette variante="ligne" lignes={4} /> · <Squelette variante="carte" />
	let {
		variante = 'ligne',
		lignes = 1
	}: {
		variante?: 'ligne' | 'carte';
		lignes?: number;
	} = $props();
</script>

{#if variante === 'carte'}
	<div class="carte" aria-hidden="true">
		<span class="barre titre"></span>
		<span class="barre"></span>
		<span class="barre courte"></span>
	</div>
{:else}
	<div class="pile" aria-hidden="true">
		{#each { length: lignes } as _, i (i)}
			<span class="barre" class:courte={lignes > 1 && i === lignes - 1}></span>
		{/each}
	</div>
{/if}
<span class="visuellement-cache">Chargement…</span>

<style>
	.pile,
	.carte {
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
	}
	.carte {
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-4);
	}
	.barre {
		display: block;
		height: 16px;
		border-radius: var(--rayon-s);
		background: linear-gradient(
			90deg,
			var(--couleur-primaire-teinte) 25%,
			var(--fond-surface) 50%,
			var(--couleur-primaire-teinte) 75%
		);
		background-size: 200% 100%;
		animation: shimmer 1.4s linear infinite;
	}
	.barre.titre {
		height: 20px;
		width: 45%;
	}
	.barre.courte {
		width: 65%;
	}
	@keyframes shimmer {
		from {
			background-position: 200% 0;
		}
		to {
			background-position: -200% 0;
		}
	}
	/* Le balayage devient une pulsation d'opacité (doc 06 § 2.7). */
	@media (prefers-reduced-motion: reduce) {
		.barre {
			animation: pulsation 1.2s ease-in-out infinite;
		}
		@keyframes pulsation {
			50% {
				opacity: 0.4;
			}
		}
	}
</style>
