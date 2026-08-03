<script lang="ts">
	// Écran d'accueil du tunnel : la goutte-feuille Pulvo se trace en SVG
	// (stroke-dashoffset via le keyframe global `trace-trait`, ~1,2 s), puis
	// le remplissage apparaît en fondu. Mouvement réduit : tracé instantané
	// (neutralisé par base.css).
	let { taille = 96 }: { taille?: number } = $props();
</script>

<svg
	class="goutte-feuille"
	width={taille}
	height={taille}
	viewBox="0 0 96 96"
	fill="none"
	role="img"
	aria-label="Pulvo"
>
	<!-- Remplissage doux, révélé une fois le contour tracé -->
	<path
		class="remplissage"
		d="M48 10 C56 24 70 40 70 56 A22 22 0 1 1 26 56 C26 40 40 24 48 10 Z"
	/>
	<!-- Contour de la goutte -->
	<path
		class="trace contour"
		pathLength="1"
		d="M48 10 C56 24 70 40 70 56 A22 22 0 1 1 26 56 C26 40 40 24 48 10 Z"
	/>
	<!-- Nervure de la feuille, tracée dans un second temps -->
	<g class="trace nervure">
		<path pathLength="1" d="M48 36 V72" />
		<path pathLength="1" d="M48 50 C43 48 39 44 37 39" />
		<path pathLength="1" d="M48 50 C53 48 57 44 59 39" />
	</g>
</svg>

<style>
	.goutte-feuille {
		display: block;
	}
	.trace {
		stroke: var(--couleur-primaire);
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: trace-trait 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
	}
	.contour {
		stroke-width: 3.5;
	}
	.nervure {
		stroke-width: 2.5;
		animation-delay: 0.5s;
		animation-duration: 0.8s;
	}
	.remplissage {
		fill: var(--couleur-primaire-teinte);
		opacity: 0;
		animation: apparition-fondu 0.6s ease-out 1.05s forwards;
	}
</style>
