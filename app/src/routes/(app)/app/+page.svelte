<script lang="ts">
	// E-08 — Accueil / Registre chronologique : l'écran le plus utilisé.
	// Ouvert pour une seule chose : saisir. Données 100 % locales.
	import { Plus, SlidersHorizontal, FileText } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import BadgeSync from '$lib/composants/BadgeSync.svelte';
	import BarreOnglets from '$lib/composants/BarreOnglets.svelte';
	import EtatVide from '$lib/composants/EtatVide.svelte';
	import { ouvrirBaseLocale, type TraitementLocal, type ParcelleLocale, type ConflitLocal } from '$lib/client/db';
	import { listerRegistreLocal } from '$lib/client/registre-local';
	import { jourMois, heureFr, uniteLisible, nombreFr } from '$lib/client/dates';
	import { session } from '$lib/client/session.svelte';
	import { etatSync, signaux } from '$lib/client/etat.svelte';

	let traitements = $state<TraitementLocal[]>([]);
	let parcelles = $state<Map<string, ParcelleLocale>>(new Map());
	let conflits = $state<Set<string>>(new Set());
	let charge = $state(false);

	async function charger() {
		const db = ouvrirBaseLocale();
		const registre = await listerRegistreLocal(db);
		traitements = registre.traitements;
		parcelles = new Map(registre.parcelles.map((p) => [p.id, p]));
		const listeConflits = await db.conflits.filter((c: ConflitLocal) => !c.consulte_le).toArray();
		conflits = new Set(listeConflits.map((c) => c.entite_id));
		charge = true;
	}

	// Se recharge au montage ET à chaque synchronisation (le badge d'attente
	// disparaît dès que l'envoi a réussi, sans rechargement — E-08 hors ligne).
	$effect(() => {
		void signaux.registre;
		void charger();
	});

	/** Groupes par date pour les séparateurs collants. */
	const groupes = $derived.by(() => {
		const parDate = new Map<string, TraitementLocal[]>();
		for (const t of traitements) {
			const liste = parDate.get(t.date_traitement) ?? [];
			liste.push(t);
			parDate.set(t.date_traitement, liste);
		}
		return [...parDate.entries()];
	});

	function libelleDate(iso: string): string {
		return jourMois(iso);
	}
	function libelleHeure(heure: string | null | undefined): string {
		const h = heureFr(heure);
		return h ? ` · ${h}` : '';
	}
</script>

<svelte:head><title>Registre — Pulvo</title></svelte:head>

<header class="entete">
	<div>
		<h1>{session.exploitation?.nom ?? 'Mon exploitation'}</h1>
		<p class="sous-titre">Campagne 2026-2027</p>
	</div>
	<a class="filtres" href="/app/registre" aria-label="Filtrer le registre">
		<SlidersHorizontal size={24} />
	</a>
</header>

<main>
	{#if etatSync.nbEnAttente > 0 && etatSync.horsLigne}
		<p class="legende-attente">
			En attente d'envoi — vos données sont en sécurité sur ce téléphone.
		</p>
	{/if}

	{#if charge && traitements.length === 0}
		<EtatVide
			titre="Votre registre est prêt."
			phrase="Saisissez votre premier traitement — 30 secondes chrono."
		>
			{#snippet icone()}<FileText size={32} />{/snippet}
		</EtatVide>
	{:else}
		{#each groupes as [date, lignes] (date)}
			<h2 class="separateur">{libelleDate(date)}</h2>
			<ul>
				{#each lignes as t (t.id)}
					<li>
						<a href="/app/traitements/{t.id}">
							<span class="infos">
								<span class="principal">
									{t.produit_nom} — {nombreFr(t.dose_valeur)} {uniteLisible(t.dose_unite)}
								</span>
								<span class="secondaire">
									{parcelles.get(t.parcelle_id)?.nom ?? 'Parcelle'}{libelleHeure(t.heure_traitement)}
								</span>
							</span>
							{#if conflits.has(t.id)}
								<BadgeSync etat="conflit" />
							{:else if t._statut === 'a_verifier'}
								<BadgeSync etat="a_verifier" />
							{:else if t._statut === 'en_attente'}
								<BadgeSync etat="en_attente" />
							{/if}
						</a>
					</li>
				{/each}
			</ul>
		{/each}
	{/if}
</main>

<div class="bouton-fixe">
	<Bouton href="/app/traitements/nouveau" pleineLargeur>
		<Plus size={24} aria-hidden="true" />
		Nouveau traitement
	</Bouton>
</div>
<BarreOnglets />

<style>
	.entete {
		display: flex;
		align-items: center;
		padding: var(--esp-3) var(--esp-4);
		gap: var(--esp-2);
	}
	h1 {
		font-size: 24px;
		line-height: 30px;
		flex: 1;
	}
	.sous-titre {
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.filtres {
		margin-left: auto;
		width: 48px;
		height: 48px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		color: var(--encre);
		flex-shrink: 0;
	}
	main {
		flex: 1;
		padding: 0 var(--esp-4) 152px;
		max-width: 640px;
		width: 100%;
		margin: 0 auto;
	}
	.legende-attente {
		font-size: 13px;
		color: var(--attente-texte);
		background: var(--attente-fond);
		border-radius: var(--rayon-s);
		padding: var(--esp-2) var(--esp-3);
		margin-bottom: var(--esp-3);
	}
	.separateur {
		position: sticky;
		top: 0;
		font-family: var(--police-texte);
		font-size: 15px;
		font-weight: 600;
		color: var(--encre-secondaire);
		background: var(--fond-page);
		padding: var(--esp-2) 0;
	}
	ul {
		list-style: none;
		margin: 0 0 var(--esp-4);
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
		display: flex;
		flex-direction: column;
		gap: 2px;
		flex: 1;
		min-width: 0;
	}
	.principal {
		font-weight: 600;
		font-size: 17px;
	}
	.secondaire {
		font-size: 15px;
		color: var(--encre-secondaire);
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
