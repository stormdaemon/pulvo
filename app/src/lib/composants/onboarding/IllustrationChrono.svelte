<script lang="ts">
	// Repli animé de la vidéo E-06 (tant que /videos/onboarding-saisie.mp4
	// n'est pas produite) : l'anneau-chrono — « une saisie tient en
	// 30 secondes ». L'aiguille tourne en continu, sobrement.
</script>

<div class="scene" role="img" aria-label="Une saisie tient en 30 secondes">
	<svg viewBox="0 0 320 180" fill="none">
		<!-- Graduations cardinales -->
		<g class="graduations">
			<path d="M160 26 V36" />
			<path d="M160 144 V154" />
			<path d="M96 90 H106" />
			<path d="M214 90 H224" />
		</g>
		<!-- Anneau de fond -->
		<circle class="anneau" cx="160" cy="90" r="54" />
		<!-- Quart d'anneau accompli -->
		<circle
			class="arc"
			cx="160"
			cy="90"
			r="54"
			pathLength="1"
			transform="rotate(-90 160 90)"
		/>
		<!-- Aiguille -->
		<path class="aiguille" d="M160 90 V52" />
		<circle class="centre" cx="160" cy="90" r="4.5" />
	</svg>
	<p class="legende">30 secondes chrono</p>
</div>

<style>
	.scene {
		width: 100%;
		height: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--esp-2);
		background: var(--couleur-primaire-teinte);
	}
	svg {
		display: block;
		width: min(52%, 180px);
		height: auto;
	}
	.graduations path {
		stroke: var(--couleur-primaire);
		stroke-width: 2.5;
		stroke-linecap: round;
		opacity: 0.55;
	}
	.anneau {
		stroke: var(--bordure);
		stroke-width: 6;
	}
	.arc {
		stroke: var(--couleur-primaire);
		stroke-width: 6;
		stroke-linecap: round;
		stroke-dasharray: 0.25 0.75;
	}
	.aiguille {
		stroke: var(--couleur-primaire);
		stroke-width: 3;
		stroke-linecap: round;
		animation: rotation-continue 3.6s linear infinite;
		transform-box: view-box;
		transform-origin: 160px 90px;
	}
	.centre {
		fill: var(--couleur-primaire);
	}
	.legende {
		font-size: 13px;
		line-height: 18px;
		font-weight: 500;
		color: var(--couleur-primaire);
	}
</style>
