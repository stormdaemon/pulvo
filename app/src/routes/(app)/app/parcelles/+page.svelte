<script lang="ts">
	// E-33 — Parcelles, liste. Compteur de tier factuel, jamais anxiogène.
	import { Plus, ChevronRight, Lock, MapPin } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import BadgeSync from '$lib/composants/BadgeSync.svelte';
	import BarreOnglets from '$lib/composants/BarreOnglets.svelte';
	import EtatVide from '$lib/composants/EtatVide.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { ouvrirBaseLocale, type ParcelleLocale } from '$lib/client/db';
	import { surfaceFr } from '$lib/client/dates';
	import { session } from '$lib/client/session.svelte';
	import { signaux } from '$lib/client/etat.svelte';

	let parcelles = $state<ParcelleLocale[]>([]);
	let archiveesOuvertes = $state(false);
	let charge = $state(false);

	// Rechargement au montage et après chaque synchro (badges à jour).
	$effect(() => {
		void signaux.registre;
		void (async () => {
			parcelles = await ouvrirBaseLocale().parcelles.filter((p) => !p.supprime_le).sortBy('nom');
			charge = true;
		})();
	});

	const actives = $derived(parcelles.filter((p) => !p.archivee_le));
	const archivees = $derived(parcelles.filter((p) => p.archivee_le));
	const nbActivesNonVerrouillees = $derived(actives.filter((p) => !p.verrouillee_le).length);
	const gratuit = $derived(session.exploitation?.formule === 'gratuit');
</script>

<svelte:head><title>Parcelles — Pulvo</title></svelte:head>

<EnTeteApp titre="Parcelles" />

<main>
	{#if gratuit}
		<p class="compteur-tier">{nbActivesNonVerrouillees} parcelle{nbActivesNonVerrouillees > 1 ? 's' : ''} sur 3 en formule gratuite</p>
	{/if}

	{#if charge && actives.length === 0}
		<EtatVide titre="Une parcelle, c'est un début." phrase="Ajoutez les suivantes maintenant ou au fil de la saison.">
			{#snippet icone()}<MapPin size={32} />{/snippet}
		</EtatVide>
	{:else}
		<ul>
			{#each actives as p (p.id)}
				<li>
					<a href={p.verrouillee_le ? '/app/abonnement' : `/app/parcelles/${p.id}`}>
						<span class="infos">
							<span class="nom">{p.nom}</span>
							<span class="detail">
								{surfaceFr(p.surface_ha)} ha · {p.culture}{p.reference_ilot_pac ? ` · Îlot ${p.reference_ilot_pac}` : ''}
							</span>
						</span>
						{#if p.verrouillee_le}
							<Lock size={20} aria-label="Verrouillée — consultable avec Pulvo Standard" />
						{:else if p._statut === 'en_attente'}
							<BadgeSync etat="en_attente" />
						{:else if p._statut === 'a_verifier'}
							<BadgeSync etat="a_verifier" />
						{/if}
						<ChevronRight size={24} aria-hidden="true" />
					</a>
				</li>
			{/each}
		</ul>
		{#if archivees.length > 0}
			<button class="archivees-titre" onclick={() => (archiveesOuvertes = !archiveesOuvertes)}>
				Archivées ({archivees.length})
			</button>
			{#if archiveesOuvertes}
				<ul class="archivees">
					{#each archivees as p (p.id)}
						<li><a href="/app/parcelles/{p.id}"><span class="infos"><span class="nom">{p.nom}</span></span><ChevronRight size={24} aria-hidden="true" /></a></li>
					{/each}
				</ul>
			{/if}
		{/if}
	{/if}
</main>

<div class="bouton-fixe">
	<Bouton href="/app/parcelles/nouvelle" pleineLargeur>
		<Plus size={24} aria-hidden="true" />
		Ajouter une parcelle
	</Bouton>
</div>
<BarreOnglets />

<style>
	main {
		flex: 1;
		padding: 0 var(--esp-4) 152px;
		max-width: 640px;
		width: 100%;
		margin: 0 auto;
	}
	.compteur-tier {
		font-size: 15px;
		color: var(--encre-secondaire);
		margin-bottom: var(--esp-3);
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
		gap: var(--esp-3);
		min-height: 72px;
		padding: var(--esp-3) var(--esp-4);
		text-decoration: none;
		color: var(--encre);
	}
	.infos {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.nom {
		font-size: 17px;
		font-weight: 600;
	}
	.detail {
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.archivees-titre {
		margin-top: var(--esp-4);
		background: none;
		border: none;
		color: var(--encre-attenuee);
		font-size: 15px;
		min-height: 48px;
	}
	.archivees .nom {
		color: var(--encre-attenuee);
		font-weight: 400;
	}
	.bouton-fixe {
		position: fixed;
		bottom: calc(64px + env(safe-area-inset-bottom));
		left: var(--esp-4);
		right: var(--esp-4);
		z-index: var(--z-bouton-fixe);
		max-width: 608px;
		margin: 0 auto;
		padding-bottom: var(--esp-4);
	}
	@media (min-width: 1024px) {
		.bouton-fixe {
			position: static;
			max-width: 960px;
			padding: var(--esp-4);
		}
	}
</style>
