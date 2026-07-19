<script lang="ts">
	// Gabarit d'authentification (doc 06 § 6) : page épurée, logo centré,
	// carte max 440 px (sur mobile la carte devient la page).
	let { children } = $props();
</script>

<div class="page">
	<a href="/" class="logo">
		<img src="/images/logo-pulvo-horizontal.svg" alt="Pulvo" height="32" width="120" />
	</a>
	<div class="carte">
		{@render children()}
	</div>
	<footer>
		<a href="/cgu">Conditions d'utilisation</a> · <a href="/confidentialite">Confidentialité</a>
	</footer>
</div>

<style>
	.page {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: var(--esp-6) var(--esp-4);
		gap: var(--esp-6);
	}
	.logo {
		display: inline-flex;
		margin-top: var(--esp-4);
	}
	.carte {
		width: 100%;
		max-width: 440px;
	}
	@media (min-width: 640px) {
		.carte {
			background: var(--fond-surface);
			border-radius: var(--rayon-l);
			box-shadow: var(--ombre-1);
			padding: var(--esp-8);
		}
	}
	footer {
		font-size: 13px;
		color: var(--encre-secondaire);
		margin-top: auto;
	}
	footer a {
		color: var(--encre-secondaire);
	}
</style>
