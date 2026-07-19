<script lang="ts">
	// Barre d'onglets basse (doc 06 § 3.9) : 3 onglets, s'efface dans les tunnels.
	import { FileText, MapPin, Settings } from '@lucide/svelte';
	import { page } from '$app/state';

	const onglets = [
		{ href: '/app', libelle: 'Registre', icone: FileText },
		{ href: '/app/parcelles', libelle: 'Parcelles', icone: MapPin },
		{ href: '/app/reglages', libelle: 'Réglages', icone: Settings }
	];

	function actif(href: string): boolean {
		if (href === '/app') return page.url.pathname === '/app';
		return page.url.pathname.startsWith(href);
	}
</script>

<nav aria-label="Navigation principale">
	{#each onglets as onglet (onglet.href)}
		{@const Icone = onglet.icone}
		<a href={onglet.href} class:actif={actif(onglet.href)} aria-current={actif(onglet.href) ? 'page' : undefined}>
			<Icone size={24} aria-hidden="true" />
			<span>{onglet.libelle}</span>
		</a>
	{/each}
</nav>

<style>
	nav {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		display: flex;
		height: 64px;
		padding-bottom: env(safe-area-inset-bottom);
		background: var(--fond-surface);
		border-top: 1px solid var(--bordure);
		z-index: var(--z-bouton-fixe);
	}
	a {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		color: var(--encre-secondaire);
		text-decoration: none;
		font-size: 13px;
		line-height: 18px;
		border-top: 3px solid transparent;
	}
	a.actif {
		color: var(--couleur-primaire);
		border-top-color: var(--couleur-primaire);
		font-weight: 500;
	}
	@media (min-width: 1024px) {
		nav {
			position: static;
			height: 56px;
			max-width: 960px;
			margin: 0 auto;
			border: none;
			border-bottom: 1px solid var(--bordure);
			justify-content: flex-start;
		}
		a {
			flex: none;
			flex-direction: row;
			gap: var(--esp-2);
			padding: 0 var(--esp-4);
			font-size: 15px;
			border-top: none;
			border-bottom: 3px solid transparent;
		}
		a.actif {
			border-bottom-color: var(--couleur-primaire);
		}
	}
</style>
