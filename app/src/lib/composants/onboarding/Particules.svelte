<script lang="ts">
	// Célébration sobre de l'écran de succès (E-07) : quelques particules
	// feuille/goutte qui s'envolent de la pastille de confirmation en fondu —
	// 1,9 s au total, zéro confetti criard, purement décoratif (aria-hidden),
	// neutralisé en mouvement réduit. À poser dans un conteneur
	// `position: relative` (la pastille).
	const PARTICULES: { x: number; rot: number; delai: number; forme: 'feuille' | 'goutte'; taille: number }[] = [
		{ x: -58, rot: -36, delai: 0.05, forme: 'feuille', taille: 10 },
		{ x: -30, rot: 22, delai: 0.2, forme: 'goutte', taille: 8 },
		{ x: -6, rot: 14, delai: 0, forme: 'feuille', taille: 9 },
		{ x: 22, rot: -18, delai: 0.28, forme: 'goutte', taille: 7 },
		{ x: 44, rot: 30, delai: 0.12, forme: 'feuille', taille: 11 },
		{ x: 64, rot: -12, delai: 0.34, forme: 'goutte', taille: 8 }
	];
</script>

<div class="particules" aria-hidden="true">
	{#each PARTICULES as p, i (i)}
		<span
			class="particule {p.forme}"
			style="--x: {p.x}px; --rot: {p.rot}deg; --delai: {p.delai}s; width: {p.taille}px; height: {p.taille}px;"
		></span>
	{/each}
</div>

<style>
	.particules {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.particule {
		position: absolute;
		left: calc(50% - 5px);
		top: 42%;
		background: var(--succes);
		opacity: 0;
		animation: flottement-particule 1.55s cubic-bezier(0.16, 1, 0.3, 1) var(--delai) both;
	}
	.particule:nth-child(even) {
		background: var(--couleur-primaire);
	}
	.feuille {
		border-radius: 90% 6px 90% 6px;
	}
	.goutte {
		border-radius: 60% 60% 60% 12px;
	}
</style>
