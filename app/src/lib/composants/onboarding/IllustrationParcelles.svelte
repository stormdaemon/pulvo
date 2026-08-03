<script lang="ts">
	// E-04 : pins de parcelles qui pulsent en cascade au-dessus de sillons —
	// « vos parcelles prennent place une à une ». Sobre, en boucle lente,
	// neutralisé en mouvement réduit (base.css).
	const PINS = [
		{ x: 88, delai: 0 },
		{ x: 180, delai: 0.45 },
		{ x: 272, delai: 0.9 }
	];
</script>

<svg
	class="parcelles"
	viewBox="0 0 360 96"
	fill="none"
	role="img"
	aria-label="Vos parcelles prennent place une à une"
>
	<!-- Sillons -->
	<g class="sillons">
		<path d="M20 62 H340" />
		<path d="M28 74 H332" />
		<path d="M40 86 H320" />
	</g>
	{#each PINS as pin (pin.x)}
		<g style="--delai: {pin.delai}s">
			<circle class="halo-cercle" cx={pin.x} cy="50" r="11" />
			<g transform="translate({pin.x - 13} 18)">
				<g class="pin">
					<path
						d="M13 25 C13 25 4 16.8 4 10.5 A9 9 0 0 1 22 10.5 C22 16.8 13 25 13 25 Z"
					/>
					<circle cx="13" cy="10.5" r="3.2" />
				</g>
			</g>
		</g>
	{/each}
</svg>

<style>
	.parcelles {
		display: block;
		width: 100%;
		height: auto;
	}
	.sillons path {
		stroke: var(--bordure);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.pin {
		animation: pulsation-douce 2.7s ease-in-out var(--delai) infinite;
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
	.halo-cercle {
		fill: none;
		stroke: var(--couleur-primaire);
		stroke-width: 1.5;
		opacity: 0;
		animation: halo 2.7s ease-out var(--delai) infinite;
		transform-box: fill-box;
		transform-origin: center;
	}
</style>
