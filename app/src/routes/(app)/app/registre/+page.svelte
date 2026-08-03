<script lang="ts">
	// E-15 — Registre filtrable (vue « jour de contrôle ») : répondre à
	// « montrez-moi les traitements de telle parcelle » en trois touches.
	// Filtres en pilules 48 px ouvrant chacune une bottom sheet (doc 06 § 10.1) ;
	// les campagnes passées sont visibles mais cadenassées en formule gratuite.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { ChevronDown, FileText, Lock, Search, X } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import EtatVide from '$lib/composants/EtatVide.svelte';
	import BadgeSync from '$lib/composants/BadgeSync.svelte';
	import { ouvrirBaseLocale, type ParcelleLocale, type TraitementLocal } from '$lib/client/db';
	import { listerRegistreLocal } from '$lib/client/registre-local';
	import { campagneDe, campagnesDepuis, dansCampagne, libelleCampagne, type Campagne } from '$lib/client/campagnes';
	import { dateFr, uniteLisible, nombreFr } from '$lib/client/dates';
	import { session } from '$lib/client/session.svelte';

	let traitements = $state<TraitementLocal[]>([]);
	let parcelles = $state<ParcelleLocale[]>([]);
	let filtreCampagne = $state<Campagne>(campagneDe());
	let filtreParcelle = $state<string | null>(null);
	let filtreProduit = $state<string | null>(null);
	let filtrePeriode = $state<30 | 90 | null>(null);
	let feuille = $state<'campagne' | 'parcelle' | 'produit' | 'periode' | null>(null);

	const gratuit = $derived(session.exploitation?.formule !== 'standard');
	const campagneCourante = campagneDe();

	onMount(async () => {
		const registre = await listerRegistreLocal(ouvrirBaseLocale());
		traitements = registre.traitements;
		parcelles = registre.parcelles;
		filtreParcelle = page.url.searchParams.get('parcelle');
		filtreProduit = page.url.searchParams.get('produit');
	});

	/** Campagnes couvrant l'historique local, de la plus récente à la plus ancienne. */
	const campagnes = $derived.by(() => {
		const dates = traitements.map((t) => t.date_traitement);
		const min = dates.length > 0 ? dates.reduce((a, b) => (a < b ? a : b)) : null;
		return campagnesDepuis(min);
	});

	const produits = $derived([...new Set(traitements.map((t) => t.produit_nom))].sort((a, b) => a.localeCompare(b, 'fr')));

	const borneMinPeriode = $derived(
		filtrePeriode ? new Date(Date.now() - filtrePeriode * 86400_000).toISOString().slice(0, 10) : null
	);

	const filtres = $derived(
		traitements.filter(
			(t) =>
				dansCampagne(t.date_traitement, filtreCampagne) &&
				(!filtreParcelle || t.parcelle_id === filtreParcelle) &&
				(!filtreProduit || t.produit_nom === filtreProduit) &&
				(!borneMinPeriode || t.date_traitement >= borneMinPeriode)
		)
	);
	const nbParcellesConcernees = $derived(new Set(filtres.map((t) => t.parcelle_id)).size);
	const nomParcelle = $derived(
		(id: string | null) => parcelles.find((p) => p.id === id)?.nom ?? 'Parcelle'
	);

	const campagneEstCourante = $derived(filtreCampagne.id === campagneCourante.id);

	function choisirCampagne(c: Campagne) {
		// Campagne passée en formule gratuite : visible, cadenassée → E-19 (§ 10.1).
		if (gratuit && c.id !== campagneCourante.id) {
			feuille = null;
			void goto('/app/abonnement');
			return;
		}
		filtreCampagne = c;
		feuille = null;
	}

	const urlExport = $derived.by(() => {
		const params = new URLSearchParams();
		if (filtreParcelle) params.set('parcelle', filtreParcelle);
		if (filtreProduit) params.set('produit', filtreProduit);
		const qs = params.toString();
		return `/app/export${qs ? `?${qs}` : ''}`;
	});
</script>

<svelte:head><title>Registre — Pulvo</title></svelte:head>

<EnTeteApp titre="Registre" retour="/app" />

<main>
	<div class="filtres" role="group" aria-label="Filtres du registre">
		<span class="pilule" class:active={!campagneEstCourante}>
			<button class="ouvrir" onclick={() => (feuille = 'campagne')}>
				{libelleCampagne(filtreCampagne)}
				<ChevronDown size={16} aria-hidden="true" />
			</button>
			{#if !campagneEstCourante}
				<button class="effacer" onclick={() => (filtreCampagne = campagneCourante)} aria-label="Revenir à la campagne en cours"><X size={16} /></button>
			{/if}
		</span>
		<span class="pilule" class:active={filtreParcelle !== null}>
			<button class="ouvrir" onclick={() => (feuille = 'parcelle')}>
				{filtreParcelle ? nomParcelle(filtreParcelle) : 'Parcelle'}
				<ChevronDown size={16} aria-hidden="true" />
			</button>
			{#if filtreParcelle}
				<button class="effacer" onclick={() => (filtreParcelle = null)} aria-label="Effacer le filtre parcelle"><X size={16} /></button>
			{/if}
		</span>
		<span class="pilule" class:active={filtreProduit !== null}>
			<button class="ouvrir" onclick={() => (feuille = 'produit')}>
				{filtreProduit ?? 'Produit'}
				<ChevronDown size={16} aria-hidden="true" />
			</button>
			{#if filtreProduit}
				<button class="effacer" onclick={() => (filtreProduit = null)} aria-label="Effacer le filtre produit"><X size={16} /></button>
			{/if}
		</span>
		<span class="pilule" class:active={filtrePeriode !== null}>
			<button class="ouvrir" onclick={() => (feuille = 'periode')}>
				{filtrePeriode ? `${filtrePeriode} derniers jours` : 'Période'}
				<ChevronDown size={16} aria-hidden="true" />
			</button>
			{#if filtrePeriode}
				<button class="effacer" onclick={() => (filtrePeriode = null)} aria-label="Effacer le filtre période"><X size={16} /></button>
			{/if}
		</span>
	</div>

	<p class="compteur">{filtres.length} traitement{filtres.length > 1 ? 's' : ''} — {nbParcellesConcernees} parcelle{nbParcellesConcernees > 1 ? 's' : ''}</p>

	{#if filtres.length === 0}
		<EtatVide titre="Aucun traitement ne correspond." phrase="Élargissez la période ou retirez un filtre.">
			{#snippet icone()}<Search size={32} />{/snippet}
			{#snippet action()}
				<Bouton variante="secondaire" taille="M" onclick={() => { filtreParcelle = null; filtreProduit = null; filtrePeriode = null; filtreCampagne = campagneCourante; }}>
					Effacer les filtres
				</Bouton>
			{/snippet}
		</EtatVide>
	{:else}
		<ul>
			{#each filtres as t (t.id)}
				<li>
					<a href="/app/traitements/{t.id}">
						<span class="infos">
							<span class="principal">{t.produit_nom} — {nombreFr(t.dose_valeur)} {uniteLisible(t.dose_unite)}</span>
							<span class="secondaire">{nomParcelle(t.parcelle_id)} · {dateFr(t.date_traitement)}</span>
						</span>
						{#if t._statut === 'en_attente'}<BadgeSync etat="en_attente" />{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</main>

<!-- Bottom sheets de sélection (doc 06 § 10.1) -->
{#if feuille === 'campagne'}
	<div class="voile" role="dialog" aria-label="Choisir la campagne">
		<div class="feuille">
			<h2>Campagne</h2>
			<ul class="choix">
				{#each campagnes as c (c.id)}
					{@const verrouillee = gratuit && c.id !== campagneCourante.id}
					<li>
						<button
							class="ligne-choix"
							class:choisie={filtreCampagne.id === c.id}
							class:verrouillee
							onclick={() => choisirCampagne(c)}
						>
							<span class="libelle-choix">
								{libelleCampagne(c)}
								{#if c.id === campagneCourante.id}<span class="mention">en cours</span>{/if}
							</span>
							{#if verrouillee}
								<span class="cadenas"><Lock size={20} aria-hidden="true" /> Standard</span>
							{/if}
						</button>
						{#if verrouillee}
							<p class="note-verrou">Conservée. Consultable avec Pulvo Standard.</p>
						{/if}
					</li>
				{/each}
			</ul>
			<Bouton variante="tertiaire" pleineLargeur onclick={() => (feuille = null)}>Fermer</Bouton>
		</div>
	</div>
{:else if feuille === 'parcelle'}
	<div class="voile" role="dialog" aria-label="Choisir la parcelle">
		<div class="feuille">
			<h2>Parcelle</h2>
			<ul class="choix">
				<li>
					<button class="ligne-choix" class:choisie={filtreParcelle === null} onclick={() => { filtreParcelle = null; feuille = null; }}>
						Toutes les parcelles
					</button>
				</li>
				{#each parcelles as p (p.id)}
					<li>
						<button class="ligne-choix" class:choisie={filtreParcelle === p.id} onclick={() => { filtreParcelle = p.id; feuille = null; }}>
							{p.nom}
						</button>
					</li>
				{/each}
			</ul>
			<Bouton variante="tertiaire" pleineLargeur onclick={() => (feuille = null)}>Fermer</Bouton>
		</div>
	</div>
{:else if feuille === 'produit'}
	<div class="voile" role="dialog" aria-label="Choisir le produit">
		<div class="feuille">
			<h2>Produit</h2>
			<ul class="choix">
				<li>
					<button class="ligne-choix" class:choisie={filtreProduit === null} onclick={() => { filtreProduit = null; feuille = null; }}>
						Tous les produits
					</button>
				</li>
				{#each produits as p (p)}
					<li>
						<button class="ligne-choix" class:choisie={filtreProduit === p} onclick={() => { filtreProduit = p; feuille = null; }}>
							{p}
						</button>
					</li>
				{/each}
			</ul>
			<Bouton variante="tertiaire" pleineLargeur onclick={() => (feuille = null)}>Fermer</Bouton>
		</div>
	</div>
{:else if feuille === 'periode'}
	<div class="voile" role="dialog" aria-label="Choisir la période">
		<div class="feuille">
			<h2>Période</h2>
			<ul class="choix">
				{#each [[null, 'Toute la campagne'], [30, '30 derniers jours'], [90, '90 derniers jours']] as [valeur, libelle] (String(valeur))}
					<li>
						<button
							class="ligne-choix"
							class:choisie={filtrePeriode === valeur}
							onclick={() => { filtrePeriode = valeur as 30 | 90 | null; feuille = null; }}
						>
							{libelle}
						</button>
					</li>
				{/each}
			</ul>
			<Bouton variante="tertiaire" pleineLargeur onclick={() => (feuille = null)}>Fermer</Bouton>
		</div>
	</div>
{/if}

<div class="bouton-fixe">
	<Bouton href={urlExport} pleineLargeur>
		<FileText size={24} aria-hidden="true" />
		Exporter ce registre
	</Bouton>
</div>

<style>
	main {
		flex: 1;
		padding: 0 var(--esp-4) 120px;
		max-width: 960px;
		width: 100%;
		margin: 0 auto;
	}
	.filtres {
		display: flex;
		gap: var(--esp-2);
		overflow-x: auto;
		padding: var(--esp-2) 0;
	}
	.pilule {
		display: inline-flex;
		align-items: center;
		height: 48px;
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-plein);
		background: var(--fond-surface);
		flex-shrink: 0;
	}
	.pilule.active {
		background: var(--couleur-primaire-teinte);
		border-color: var(--couleur-primaire);
	}
	.pilule .ouvrir {
		display: inline-flex;
		align-items: center;
		gap: var(--esp-1);
		height: 100%;
		background: none;
		border: none;
		padding: 0 var(--esp-3);
		font-size: 15px;
		color: var(--encre);
		max-width: 220px;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.effacer {
		width: 40px;
		height: 40px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		color: var(--encre-secondaire);
	}
	.compteur {
		position: sticky;
		top: 0;
		font-size: 15px;
		font-weight: 600;
		background: var(--fond-page);
		padding: var(--esp-2) 0;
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
	li a {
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
	.principal {
		font-size: 17px;
		font-weight: 600;
	}
	.secondaire {
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.bouton-fixe {
		position: fixed;
		bottom: env(safe-area-inset-bottom);
		left: var(--esp-4);
		right: var(--esp-4);
		z-index: var(--z-bouton-fixe);
		max-width: 608px;
		margin: 0 auto;
		padding-bottom: var(--esp-4);
	}

	/* Bottom sheets de filtres */
	.voile {
		position: fixed;
		inset: 0;
		background: rgba(28, 36, 32, 0.5);
		z-index: var(--z-bottom-sheet);
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}
	.feuille {
		background: var(--fond-surface);
		border-radius: var(--rayon-xl) var(--rayon-xl) 0 0;
		box-shadow: var(--ombre-3);
		padding: var(--esp-6) var(--esp-4);
		width: 100%;
		max-width: 640px;
		max-height: 80vh;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
	}
	.feuille h2 {
		font-size: 19px;
	}
	.choix {
		background: none;
		border: none;
		border-radius: 0;
	}
	.choix li + li {
		border-top: 1px solid var(--bordure);
	}
	.ligne-choix {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--esp-3);
		min-height: 56px;
		background: none;
		border: none;
		padding: var(--esp-2) var(--esp-2);
		font-size: 17px;
		color: var(--encre);
		text-align: left;
	}
	.ligne-choix.choisie {
		font-weight: 600;
		color: var(--couleur-primaire);
	}
	.ligne-choix.verrouillee {
		color: var(--encre-attenuee);
	}
	.libelle-choix {
		display: inline-flex;
		align-items: center;
		gap: var(--esp-2);
	}
	.mention {
		font-size: 13px;
		font-weight: 400;
		color: var(--encre-secondaire);
	}
	.cadenas {
		display: inline-flex;
		align-items: center;
		gap: var(--esp-1);
		font-size: 13px;
		color: var(--encre-attenuee);
	}
	.note-verrou {
		font-size: 13px;
		color: var(--encre-attenuee);
		padding: 0 var(--esp-2) var(--esp-2);
	}
</style>
