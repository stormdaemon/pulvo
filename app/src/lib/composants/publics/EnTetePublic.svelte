<script lang="ts">
	// En-tête du site public (doc 06 § 3.9).
	import { Menu, X } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';

	let menuOuvert = $state(false);
</script>

<header>
	<div class="contenu">
		<a href="/" class="logo" aria-label="Pulvo — accueil">
			<img src="/images/logo-pulvo-horizontal.svg" alt="Pulvo" height="32" width="120" />
		</a>
		<nav class="liens" aria-label="Navigation du site">
			<a href="/fonctionnalites">Fonctionnalités</a>
			<a href="/tarifs">Tarifs</a>
			<a href="/blog">Blog</a>
		</nav>
		<div class="actions">
			<a class="connexion" href="/connexion">Se connecter</a>
			<Bouton taille="M" href="/inscription">Essayer gratuitement</Bouton>
		</div>
		<button
			class="burger"
			aria-expanded={menuOuvert}
			aria-label={menuOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
			onclick={() => (menuOuvert = !menuOuvert)}
		>
			{#if menuOuvert}<X size={24} />{:else}<Menu size={24} />{/if}
		</button>
	</div>
	{#if menuOuvert}
		<nav class="panneau" aria-label="Navigation mobile">
			<a href="/fonctionnalites">Fonctionnalités</a>
			<a href="/tarifs">Tarifs</a>
			<a href="/blog">Blog</a>
			<a href="/connexion">Se connecter</a>
			<a href="/inscription" class="cta">Essayer gratuitement</a>
		</nav>
	{/if}
</header>

<style>
	header {
		background: var(--fond-page);
		border-bottom: 1px solid var(--bordure);
	}
	.contenu {
		max-width: 1160px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		gap: var(--esp-6);
		padding: var(--esp-3) var(--esp-4);
	}
	.logo {
		display: inline-flex;
		flex-shrink: 0;
	}
	.liens {
		display: none;
		gap: var(--esp-6);
		flex: 1;
	}
	.liens a {
		color: var(--encre);
		text-decoration: none;
		font-size: 15px;
		font-weight: 500;
		min-height: 48px;
		display: inline-flex;
		align-items: center;
	}
	.liens a:hover {
		color: var(--couleur-primaire);
		text-decoration: underline;
	}
	.actions {
		display: none;
		align-items: center;
		gap: var(--esp-4);
		margin-left: auto;
	}
	.connexion {
		color: var(--couleur-primaire);
		font-size: 15px;
		font-weight: 500;
		text-decoration: none;
		min-height: 48px;
		display: inline-flex;
		align-items: center;
	}
	.burger {
		margin-left: auto;
		width: 48px;
		height: 48px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		color: var(--encre);
	}
	.panneau {
		display: flex;
		flex-direction: column;
		padding: var(--esp-4);
		border-top: 1px solid var(--bordure);
		background: var(--fond-surface);
	}
	.panneau a {
		min-height: 56px;
		display: flex;
		align-items: center;
		font-size: 17px;
		color: var(--encre);
		text-decoration: none;
		border-bottom: 1px solid var(--bordure);
	}
	.panneau a.cta {
		color: var(--couleur-primaire);
		font-weight: 600;
		border-bottom: none;
	}
	@media (min-width: 1024px) {
		.liens,
		.actions {
			display: flex;
		}
		.burger,
		.panneau {
			display: none;
		}
	}
</style>
