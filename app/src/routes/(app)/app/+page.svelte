<script lang="ts">
	// E-08 — Accueil / Registre chronologique : l'écran le plus utilisé.
	// Ouvert pour une seule chose : saisir. Données 100 % locales.
	import { onMount } from 'svelte';
	import { Plus, SlidersHorizontal, FileText } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import BadgeSync from '$lib/composants/BadgeSync.svelte';
	import BarreOnglets from '$lib/composants/BarreOnglets.svelte';
	import EtatVide from '$lib/composants/EtatVide.svelte';
	import Squelette from '$lib/composants/Squelette.svelte';
	import { ouvrirBaseLocale, type TraitementLocal, type ParcelleLocale, type ConflitLocal } from '$lib/client/db';
	import { listerRegistreLocal } from '$lib/client/registre-local';
	import { campagneDe, libelleCampagne } from '$lib/client/campagnes';
	import { jourMois, heureFr, uniteLisible, nombreFr } from '$lib/client/dates';
	import { session } from '$lib/client/session.svelte';
	import { etatSync, signaux } from '$lib/client/etat.svelte';

	let traitements = $state<TraitementLocal[]>([]);
	let parcelles = $state<Map<string, ParcelleLocale>>(new Map());
	let conflits = $state<Set<string>>(new Set());
	let charge = $state(false);
	/** Faux tant qu'aucune synchro n'a abouti sur CET appareil (curseur absent) :
	 *  distingue « registre vide » de « registre pas encore rapatrié ». */
	let synchroInitialeFaite = $state(true);

	// --- Cartes contextuelles (une à la fois, doc 06 § 3.3) --------------------
	/** Saisies en attente depuis plus de 7 jours (carte d'avertissement). */
	let attenteAncienne = $state<{ nb: number; depuisIso: string } | null>(null);
	let attenteMasquee = false; // « Plus tard » : masquée jusqu'au prochain affichage de l'écran
	let rappelPwaVisible = $state(false);
	let aideInstallOuverte = $state(false);

	const CLE_SESSIONS = 'pulvo_nb_sessions';
	const CLE_RAPPEL_PWA = 'pulvo_rappel_pwa_masque_le';
	const RAPPEL_PWA_DELAI_MS = 14 * 24 * 60 * 60 * 1000; // « Plus tard » = 14 jours

	async function charger() {
		const db = ouvrirBaseLocale();
		const registre = await listerRegistreLocal(db);
		traitements = registre.traitements;
		parcelles = new Map(registre.parcelles.map((p) => [p.id, p]));
		const listeConflits = await db.conflits.filter((c: ConflitLocal) => !c.consulte_le).toArray();
		conflits = new Set(listeConflits.map((c) => c.entite_id));
		// Plus ancienne opération en file : au-delà de 7 jours, on le dit (E-12).
		const operations = await db.operations.toArray();
		const plusAncienne = operations.reduce<string | null>(
			(min, op) => (min === null || op.creeLe < min ? op.creeLe : min),
			null
		);
		attenteAncienne =
			!attenteMasquee &&
			plusAncienne &&
			Date.now() - new Date(plusAncienne).getTime() > 7 * 86400_000
				? { nb: operations.length, depuisIso: plusAncienne }
				: null;
		// Le curseur n'existe qu'après un premier tirage réussi du delta serveur.
		synchroInitialeFaite = (await db.meta.get('curseur_delta')) !== undefined;
		charge = true;
	}

	onMount(() => {
		// Rappel d'installation PWA à partir de la 2e session (doc 06 § 7.4) :
		// compteur de sessions en localStorage, masqué 14 jours par « Plus tard »,
		// jamais affiché si l'app tourne déjà installée.
		try {
			const nb = Number(localStorage.getItem(CLE_SESSIONS) ?? 0) + 1;
			localStorage.setItem(CLE_SESSIONS, String(nb));
			const masqueJusquau = Number(localStorage.getItem(CLE_RAPPEL_PWA) ?? 0);
			const dejaInstallee =
				window.matchMedia('(display-mode: standalone)').matches ||
				(navigator as never as { standalone?: boolean }).standalone === true;
			rappelPwaVisible = nb >= 2 && !dejaInstallee && Date.now() > masqueJusquau;
		} catch {
			rappelPwaVisible = false;
		}
	});

	function masquerRappelPwa() {
		rappelPwaVisible = false;
		try {
			localStorage.setItem(CLE_RAPPEL_PWA, String(Date.now() + RAPPEL_PWA_DELAI_MS));
		} catch {
			/* stockage indisponible : le rappel reviendra à la prochaine session */
		}
	}

	const estIos = $derived(
		typeof navigator !== 'undefined' && /iPhone|iPad/i.test(navigator.userAgent)
	);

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
		<p class="sous-titre">{libelleCampagne(campagneDe())}</p>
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

	<!-- Cartes contextuelles : une seule à la fois (§ 3.3), l'avertissement
	     « saisies > 7 jours » prime sur le rappel d'installation. -->
	{#if attenteAncienne}
		<aside class="carte avertissement">
			<p>
				{attenteAncienne.nb} traitement{attenteAncienne.nb > 1 ? 's' : ''} attendent d'être
				envoyés depuis le {jourMois(attenteAncienne.depuisIso)}. Ouvrez Pulvo en zone couverte
				quelques secondes pour les mettre à l'abri sur nos serveurs.
			</p>
			<div class="actions-carte">
				<Bouton variante="secondaire" taille="M" href="/app/synchronisation">Voir l'envoi</Bouton>
				<button class="plus-tard" onclick={() => { attenteMasquee = true; attenteAncienne = null; }}>Plus tard</button>
			</div>
		</aside>
	{:else if rappelPwaVisible}
		<aside class="carte info-produit">
			<p>Installez Pulvo pour saisir sans réseau.</p>
			<div class="actions-carte">
				<Bouton variante="secondaire" taille="M" onclick={() => (aideInstallOuverte = true)}>
					Voir comment
				</Bouton>
				<button class="plus-tard" onclick={masquerRappelPwa}>Plus tard</button>
			</div>
		</aside>
	{/if}

	{#if charge && traitements.length === 0}
		{#if !synchroInitialeFaite && !etatSync.horsLigne}
			<!-- Première ouverture après connexion (ou reconnexion post-purge) :
			     le delta serveur est en cours de rapatriement — on montre un
			     chargement, JAMAIS l'état vide qui laisserait croire à une perte. -->
			<div class="recuperation" aria-live="polite">
				<Squelette variante="ligne" lignes={4} />
				<p>Récupération de votre registre…</p>
			</div>
		{:else}
			<EtatVide
				titre="Votre registre est prêt."
				phrase="Saisissez votre premier traitement — 30 secondes chrono."
			>
				{#snippet icone()}<FileText size={32} />{/snippet}
			</EtatVide>
		{/if}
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

{#if aideInstallOuverte}
	<div class="voile" role="dialog" aria-label="Installer Pulvo sur l'écran d'accueil">
		<div class="feuille">
			<h2>Installer Pulvo sur votre écran d'accueil</h2>
			<p>Une fois installé, Pulvo fonctionne même sans réseau, au milieu des vignes.</p>
			{#if estIos}
				<ol>
					<li>Touchez <strong>Partager</strong> (le carré avec une flèche, en bas de Safari).</li>
					<li>Touchez <strong>« Sur l'écran d'accueil »</strong>.</li>
				</ol>
			{:else}
				<ol>
					<li>Ouvrez le <strong>menu ⋮</strong> du navigateur (en haut à droite).</li>
					<li>Touchez <strong>« Installer l'application »</strong> ou « Ajouter à l'écran d'accueil ».</li>
				</ol>
			{/if}
			<Bouton
				pleineLargeur
				onclick={() => {
					aideInstallOuverte = false;
					masquerRappelPwa();
				}}
			>
				C'est compris
			</Bouton>
			<Bouton variante="tertiaire" pleineLargeur onclick={() => (aideInstallOuverte = false)}>
				Fermer
			</Bouton>
		</div>
	</div>
{/if}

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
	.recuperation {
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
		padding-top: var(--esp-6);
	}
	.recuperation p {
		font-size: 15px;
		color: var(--encre-secondaire);
		text-align: center;
	}
	.carte {
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		border-radius: var(--rayon-l);
		padding: var(--esp-4);
		margin-bottom: var(--esp-4);
		font-size: 15px;
		line-height: 22px;
	}
	.carte.avertissement {
		background: var(--attente-fond);
		color: var(--attente-texte);
	}
	.carte.info-produit {
		background: var(--couleur-primaire-teinte);
		color: var(--encre);
	}
	.actions-carte {
		display: flex;
		align-items: center;
		gap: var(--esp-3);
	}
	.plus-tard {
		background: none;
		border: none;
		font-size: 15px;
		font-weight: 500;
		color: inherit;
		min-height: 48px;
		padding: 0 var(--esp-2);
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
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
	}
	.feuille h2 {
		font-size: 19px;
	}
	.feuille p {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
	}
	.feuille ol {
		margin: 0;
		padding-left: var(--esp-5);
		font-size: 15px;
		line-height: 22px;
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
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
