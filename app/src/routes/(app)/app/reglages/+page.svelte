<script lang="ts">
	// E-22 — Paramètres du compte : liste de navigation groupée.
	import { ChevronRight, LogOut } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import BarreOnglets from '$lib/composants/BarreOnglets.svelte';
	import { session } from '$lib/client/session.svelte';
	import { etatSync } from '$lib/client/etat.svelte';
	import { purgerDonneesLocales } from '$lib/client/db';

	const groupes = $derived([
		{
			titre: 'Exploitation',
			lignes: [
				{ libelle: session.exploitation?.nom ?? 'Mon exploitation', href: '/app/reglages/exploitation' },
				{ libelle: 'Parcelles', href: '/app/parcelles' }
			]
		},
		{
			titre: 'Équipe',
			lignes: [{ libelle: 'Utilisateurs', href: '/app/reglages/equipe' }]
		},
		{
			titre: 'Application',
			lignes: [
				{
					libelle: `Envoi et synchronisation${etatSync.nbEnAttente > 0 ? ` (${etatSync.nbEnAttente} en attente)` : ''}`,
					href: '/app/synchronisation'
				}
			]
		},
		{
			titre: 'Abonnement',
			lignes: [
				{
					libelle: session.exploitation?.formule === 'standard' ? 'Pulvo Standard — actif' : 'Formule gratuite',
					href: '/app/abonnement'
				}
			]
		},
		{
			titre: 'Mes données',
			lignes: [
				{ libelle: 'Export intégral de mes données', href: '/app/reglages/donnees' },
				{ libelle: 'Supprimer mon compte', href: '/app/reglages/suppression', destructif: true }
			]
		}
	]);

	async function seDeconnecter() {
		await fetch('/api/auth/deconnexion', { method: 'POST' }).catch(() => {});
		// Le téléphone change de mains possible : IndexedDB et caches du service
		// worker sont purgés, sinon la prochaine ouverture verrait ce registre.
		// La purge peut attendre la fin d'écritures en cours (réplique E-Phy) —
		// on la borne à 6 s : la suppression Dexie se poursuit après la
		// navigation (page SPA, pas de déchargement) et aboutit en arrière-plan.
		await Promise.race([
			purgerDonneesLocales().catch(() => {}),
			new Promise((resolve) => setTimeout(resolve, 6000))
		]);
		await goto('/connexion');
	}
</script>

<svelte:head><title>Réglages — Pulvo</title></svelte:head>

<EnTeteApp titre="Réglages" />

<main>
	{#each groupes as groupe (groupe.titre)}
		<section>
			<h2>{groupe.titre}</h2>
			<ul>
				{#each groupe.lignes as ligne (ligne.href)}
					<li>
						<a href={ligne.href} class:destructif={'destructif' in ligne && ligne.destructif}>
							<span>{ligne.libelle}</span>
							<ChevronRight size={24} aria-hidden="true" />
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/each}

	<button class="deconnexion" onclick={seDeconnecter}>
		<LogOut size={20} aria-hidden="true" />
		Se déconnecter
	</button>

	<footer>
		<p>{session.utilisateur?.email}</p>
		<p><a href="mailto:contact@pulvo.fr">contact@pulvo.fr</a> · <a href="/cgu">CGU</a> · <a href="/confidentialite">Confidentialité</a></p>
	</footer>
</main>
<BarreOnglets />

<style>
	main {
		flex: 1;
		padding: 0 var(--esp-4) 96px;
		max-width: 640px;
		width: 100%;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--esp-6);
	}
	h2 {
		font-family: var(--police-texte);
		font-size: 13px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--encre-secondaire);
		margin-bottom: var(--esp-2);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		overflow: hidden;
	}
	li + li {
		border-top: 1px solid var(--bordure);
	}
	a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--esp-3);
		min-height: 56px;
		padding: var(--esp-2) var(--esp-4);
		text-decoration: none;
		color: var(--encre);
		font-size: 17px;
	}
	a.destructif {
		color: var(--erreur);
	}
	.deconnexion {
		display: flex;
		align-items: center;
		gap: var(--esp-2);
		background: none;
		border: none;
		color: var(--encre-secondaire);
		font-size: 15px;
		min-height: 48px;
		align-self: flex-start;
	}
	footer {
		font-size: 13px;
		color: var(--encre-secondaire);
		display: flex;
		flex-direction: column;
		gap: var(--esp-1);
	}
	footer a {
		display: inline;
		padding: 0;
		min-height: 0;
		font-size: 13px;
		color: var(--encre-secondaire);
	}
</style>
