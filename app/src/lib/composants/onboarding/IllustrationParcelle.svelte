<script lang="ts">
	// Repli animé de la vidéo E-05 (tant que /videos/onboarding-parcelle.mp4
	// n'est pas produite) : une parcelle se dessine — contour tracé en
	// stroke-dashoffset, rangs en pointillés révélés ensuite, pin qui pulse.
	// Remplit le cadre 16:9 du composant OnboardingVideo.
</script>

<div class="scene" role="img" aria-label="Une parcelle se dessine peu à peu">
	<svg viewBox="0 0 320 180" fill="none">
		<!-- Rangs, révélés une fois le contour tracé -->
		<g class="rangs">
			<path d="M92 66 L236 58" />
			<path d="M96 92 L242 84" />
			<path d="M100 118 L246 110" />
		</g>
		<!-- Contour de la parcelle (tracé ~1,4 s) -->
		<path
			class="contour"
			pathLength="1"
			d="M84 48 L244 38 L258 132 L104 148 Z"
		/>
		<!-- Pin central -->
		<g class="pin">
			<path
				d="M160 108 C160 108 151 99.8 151 93.5 A9 9 0 0 1 169 93.5 C169 99.8 160 108 160 108 Z"
			/>
			<circle cx="160" cy="93.5" r="3.2" />
		</g>
	</svg>
</div>

<style>
	.scene {
		width: 100%;
		height: 100%;
		display: grid;
		place-items: center;
		background: var(--couleur-primaire-teinte);
	}
	svg {
		display: block;
		width: min(78%, 300px);
		height: auto;
	}
	.contour {
		stroke: var(--couleur-primaire);
		stroke-width: 2.5;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: trace-trait 1.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
	}
	.rangs path {
		stroke: var(--couleur-primaire);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-dasharray: 5 7;
		opacity: 0;
		animation: apparition-fondu 0.5s ease-out 1.15s forwards;
	}
	.pin {
		opacity: 0;
		animation:
			apparition-fondu 0.4s ease-out 1.5s forwards,
			pulsation-douce 2.7s ease-in-out 1.6s infinite;
		transform-box: fill-box;
		transform-origin: center bottom;
	}
	.pin path {
		fill: var(--fond-surface);
		stroke: var(--couleur-primaire);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.pin circle {
		fill: var(--couleur-primaire);
	}
</style>
