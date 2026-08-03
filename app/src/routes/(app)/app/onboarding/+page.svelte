<script lang="ts">
	// Onboarding E-04 → E-07 : accueil, exploitation, première parcelle,
	// premier traitement, succès + installation PWA. Objectif < 5 minutes.
	// Tunnel animé : glissement latéral directionnel entre les étapes, barre
	// de progression transitionnée, illustrations de guidage SVG/CSS et
	// vidéos embarquées avec repli animé (lib/composants/onboarding/).
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { Tween } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import {
		ArrowLeft,
		Carrot,
		Check,
		Grape,
		Sprout,
		TreeDeciduous,
		Wheat
	} from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import FormulaireTraitement from '$lib/composants/FormulaireTraitement.svelte';
	import IllustrationAccueil from '$lib/composants/onboarding/IllustrationAccueil.svelte';
	import IllustrationParcelles from '$lib/composants/onboarding/IllustrationParcelles.svelte';
	import IllustrationParcelle from '$lib/composants/onboarding/IllustrationParcelle.svelte';
	import IllustrationChrono from '$lib/composants/onboarding/IllustrationChrono.svelte';
	import InstallationPwa from '$lib/composants/onboarding/InstallationPwa.svelte';
	import OnboardingVideo from '$lib/composants/onboarding/OnboardingVideo.svelte';
	import Particules from '$lib/composants/onboarding/Particules.svelte';
	import SelecteurDepartement from '$lib/composants/onboarding/SelecteurDepartement.svelte';
	import {
		easingTunnel,
		glisserLateral,
		mouvementReduit
	} from '$lib/composants/onboarding/transitions';
	import { ouvrirBaseLocale, type ParcelleLocale } from '$lib/client/db';
	import { creerParcelleLocale } from '$lib/client/registre-local';
	import { session, rafraichirExploitation } from '$lib/client/session.svelte';
	import { lancerSynchronisation } from '$lib/client/etat.svelte';

	// 0 = accueil du tunnel (logo tracé) — n'apparaît qu'à la première venue.
	type Etape = 0 | 1 | 2 | 3 | 4;
	let etape = $state<Etape>(0);
	let sens = $state<1 | -1>(1);
	// Premier rendu : pas de glissement latéral (le gabarit anime déjà
	// l'arrivée sur la page) ; les changements d'étape suivants, si.
	let entreeInitiale = $state(true);

	function allerA(cible: Etape) {
		if (cible === etape) return;
		sens = cible > etape ? 1 : -1;
		etape = cible;
	}

	onMount(() => {
		if (session.exploitation) allerA(2);
	});

	// Le titre de chaque étape prend le focus à son arrivée (lecteurs
	// d'écran et clavier suivent le tunnel sans chercher).
	function focusTitre(neud: HTMLElement) {
		const titre = neud.querySelector('h1');
		if (!titre) return;
		titre.setAttribute('tabindex', '-1');
		titre.focus({ preventScroll: true });
	}

	// --- Étape 1 : exploitation (E-04) — création EN LIGNE (doc 04 § 3.2) ---
	let nomExploitation = $state('');
	let departement = $state('');
	let production = $state('viticulture');
	let erreurNom = $state<string | null>(null);
	let erreurReseau = $state<string | null>(null);
	let chargement = $state(false);
	const productions = [
		['viticulture', 'Viticulture', Grape],
		['grandes_cultures', 'Grandes cultures', Wheat],
		['maraichage', 'Maraîchage', Carrot],
		['arboriculture', 'Arboriculture', TreeDeciduous],
		['autre', 'Autre', Sprout]
	] as const;

	async function creerExploitation(e: SubmitEvent) {
		e.preventDefault();
		if (!nomExploitation.trim()) {
			erreurNom = 'Donnez un nom à votre exploitation — même « Chez moi » fonctionne, vous pourrez le changer plus tard.';
			return;
		}
		chargement = true;
		erreurReseau = null;
		try {
			const reponse = await fetch('/api/exploitations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					nom: nomExploitation,
					departement: departement || undefined,
					productionPrincipale: production
				})
			});
			if (!reponse.ok) {
				erreurReseau = (await reponse.json()).message;
				return;
			}
			await rafraichirExploitation();
			allerA(2);
		} catch {
			erreurReseau = 'La connexion a été interrompue. Vos informations sont conservées — réessayez.';
		} finally {
			chargement = false;
		}
	}

	// --- Étape 2 : première parcelle (E-05) — locale d'abord ---
	let nomParcelle = $state('');
	let surface = $state('');
	let culture = $state('Vigne');
	let ilotPac = $state('');
	let ilotOuvert = $state(false);
	let erreurParcelle = $state<string | null>(null);
	let parcelleCreee = $state<ParcelleLocale | null>(null);

	$effect(() => {
		culture =
			production === 'viticulture' ? 'Vigne' : production === 'grandes_cultures' ? 'Blé tendre d’hiver' : '';
	});

	async function creerPremiereParcelle(e: SubmitEvent) {
		e.preventDefault();
		// Retour arrière puis nouvelle soumission : ne jamais dupliquer la parcelle.
		if (parcelleCreee) {
			allerA(3);
			return;
		}
		const surfaceNum = Number(surface.replace(',', '.'));
		if (!nomParcelle.trim() || !(surfaceNum > 0)) {
			erreurParcelle = 'Indiquez un nom et une surface — une valeur approximative suffit.';
			return;
		}
		parcelleCreee = await creerParcelleLocale(ouvrirBaseLocale(), {
			nom: nomParcelle.trim(),
			surface_ha: String(surfaceNum),
			culture: culture.trim() || 'Autre',
			statut_bio: 'conventionnel',
			reference_ilot_pac: ilotPac.trim() || null
		});
		void lancerSynchronisation();
		allerA(3);
	}

	// --- Étape 3/4 : premier traitement (E-06) puis succès (E-07) ---
	let dureeSaisie = $state<number | null>(null);
	let invitePwa = $state<{ prompt: () => Promise<void> } | null>(null);
	let installationProposee = $state(false);

	// Compteur du temps réel mesuré, incrémenté en count-up à l'arrivée sur E-07.
	const compteur = new Tween(0, {
		duration: mouvementReduit ? 0 : 900,
		easing: easingTunnel
	});

	$effect(() => {
		if (etape === 4 && dureeSaisie !== null) void compteur.set(dureeSaisie);
	});

	onMount(() => {
		window.addEventListener('beforeinstallprompt', (e) => {
			e.preventDefault();
			invitePwa = e as never;
		});
	});
</script>

<svelte:head><title>Bienvenue — Pulvo</title></svelte:head>

<div class="tunnel">
	{#if etape !== 0}
		<header class="entete-tunnel">
			<img class="logo" src="/images/logo-pulvo-icone.svg" alt="" width="24" height="24" />
			{#if etape >= 1 && etape <= 3}
				<p class="indicateur">
					Étape <span class="numero">{#key etape}<span
								class="chiffre"
								in:fly={{ y: mouvementReduit ? 0 : 10, duration: mouvementReduit ? 0 : 160, easing: easingTunnel }}
								out:fly={{ y: mouvementReduit ? 0 : -10, duration: mouvementReduit ? 0 : 160, easing: easingTunnel }}
								>{etape}</span
							>{/key}</span> sur 3
				</p>
				<div class="progression" role="progressbar" aria-valuenow={etape} aria-valuemin={1} aria-valuemax={3}>
					<div class="barre" style:width="{(etape / 3) * 100}%"></div>
				</div>
			{/if}
		</header>
	{/if}

	<div class="pile-etapes">
		{#key etape}
			<div
				class="etape"
				use:focusTitre
				in:glisserLateral={{ sens, entree: true, statique: entreeInitiale }}
				out:glisserLateral={{ sens, entree: false }}
				onintrostart={() => (entreeInitiale = false)}
			>
				{#if etape === 0}
					<div class="accueil">
						<IllustrationAccueil />
						<h1>Bienvenue sur Pulvo.</h1>
						<p class="intro">Trois étapes, moins de cinq minutes — et votre registre est ouvert.</p>
						<Bouton pleineLargeur onclick={() => allerA(1)}>Commencer</Bouton>
					</div>
				{:else if etape === 1}
					<div class="illustration-etape"><IllustrationParcelles /></div>
					<h1>Bienvenue. Commençons par votre exploitation.</h1>
					<form onsubmit={creerExploitation} novalidate>
						{#if erreurReseau}<p class="erreur-globale" role="alert">{erreurReseau}</p>{/if}
						<Champ
							id="nom-exploitation"
							label="Nom de l'exploitation"
							placeholder="Domaine des Brandes"
							bind:valeur={nomExploitation}
							bind:erreur={erreurNom}
						/>
						<SelecteurDepartement bind:valeur={departement} />
						<div class="radio-cartes" role="radiogroup" aria-label="Production principale">
							{#each productions as [valeur, libelle, Icone] (valeur)}
								<button
									type="button"
									class="radio-carte"
									class:choisie={production === valeur}
									role="radio"
									aria-checked={production === valeur}
									onclick={() => (production = valeur)}
								>
									<span class="radio-icone"><Icone size={24} aria-hidden="true" /></span>
									<span class="radio-libelle">{libelle}</span>
									{#if production === valeur}<Check size={20} aria-hidden="true" />{/if}
								</button>
							{/each}
						</div>
						<Bouton type="submit" pleineLargeur {chargement} libelleChargement="Création…">Continuer</Bouton>
					</form>
				{:else if etape === 2}
					<button type="button" class="retour" onclick={() => allerA(1)}>
						<ArrowLeft size={20} aria-hidden="true" /> Retour
					</button>
					<h1>Créez votre première parcelle. Les autres viendront après.</h1>
					<OnboardingVideo
						src="/videos/onboarding-parcelle.mp4"
						label="Création d'une parcelle dans Pulvo"
					>
						{#snippet repli()}<IllustrationParcelle />{/snippet}
					</OnboardingVideo>
					<form onsubmit={creerPremiereParcelle} novalidate>
						{#if erreurParcelle}<p class="erreur-globale" role="alert">{erreurParcelle}</p>{/if}
						<Champ id="nom-parcelle" label="Nom de la parcelle" placeholder="Les Fosses" bind:valeur={nomParcelle} />
						<Champ
							id="surface"
							label="Surface"
							inputmode="decimal"
							unite="ha"
							aide="Une valeur approximative suffit pour commencer, vous pourrez la corriger."
							bind:valeur={surface}
						/>
						<Champ id="culture" label="Culture" bind:valeur={culture} />
						{#if ilotOuvert}
							<Champ
								id="ilot"
								label="Référence îlot PAC"
								facultatif
								aide="Facultatif — utile pour vos contrôles PAC."
								bind:valeur={ilotPac}
							/>
						{:else}
							<Bouton variante="tertiaire" onclick={() => (ilotOuvert = true)}>Référence îlot PAC — facultatif</Bouton>
						{/if}
						<Bouton type="submit" pleineLargeur>Créer la parcelle</Bouton>
						<p class="note">Vous pourrez ajouter vos autres parcelles à tout moment, ou les dupliquer d'un geste.</p>
					</form>
				{:else if etape === 3}
					<button type="button" class="retour" onclick={() => allerA(2)}>
						<ArrowLeft size={20} aria-hidden="true" /> Retour
					</button>
					<h1>Enregistrez votre dernier traitement — même celui d'il y a quinze jours.</h1>
					<OnboardingVideo
						src="/videos/onboarding-saisie.mp4"
						label="Saisie d'un traitement en 30 secondes"
					>
						{#snippet repli()}<IllustrationChrono />{/snippet}
					</OnboardingVideo>
					<FormulaireTraitement
						parcelles={parcelleCreee ? [parcelleCreee] : []}
						libelleBouton="Enregistrer le traitement"
						onEnregistre={(_, duree) => {
							dureeSaisie = duree;
							allerA(4);
						}}
					/>
					<p class="note">Tout est modifiable après enregistrement. Chaque modification est tracée, comme sur un vrai registre.</p>
					<Bouton variante="tertiaire" pleineLargeur onclick={() => allerA(4)}>
						Je saisirai mon premier traitement plus tard
					</Bouton>
				{:else}
					<div class="succes">
						<div class="hero-succes">
							<Particules />
							<span class="pastille">
								<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
									<path class="check-trace" pathLength="1" d="M14 25 L21 32 L34 17" />
								</svg>
							</span>
						</div>
						<h1>{dureeSaisie !== null ? 'Votre registre est ouvert. Premier traitement enregistré.' : 'Votre registre est prêt.'}</h1>
						{#if dureeSaisie !== null}
							<div class="carte-valeur">
								<p>Temps de saisie : <strong class="duree tabulaire">{Math.round(compteur.current)} secondes</strong>.</p>
								<p>À ce rythme, votre saison entière tient en moins de 10 minutes.</p>
							</div>
						{/if}
						<InstallationPwa invite={invitePwa} bind:installationProposee />
						<Bouton variante="secondaire" pleineLargeur onclick={() => void goto('/app')}>
							{installationProposee ? 'Plus tard, accéder à mon registre' : 'Accéder à mon registre'}
						</Bouton>
					</div>
				{/if}
			</div>
		{/key}
	</div>
</div>

<style>
	.tunnel {
		max-width: 440px;
		width: 100%;
		margin: 0 auto;
		padding: var(--esp-6) var(--esp-4) var(--esp-12);
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	.entete-tunnel {
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
	}
	.logo {
		align-self: center;
	}
	.indicateur {
		text-align: center;
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	/* Le numéro d'étape roule verticalement sans décaler la ligne. */
	.numero {
		display: inline-grid;
		justify-items: center;
		vertical-align: bottom;
	}
	.numero > span {
		grid-area: 1 / 1;
	}
	.progression {
		height: 4px;
		background: var(--bordure);
		border-radius: var(--rayon-plein);
		overflow: hidden;
	}
	.barre {
		height: 100%;
		background: var(--couleur-primaire);
		transition: width 260ms cubic-bezier(0.16, 1, 0.3, 1);
	}
	/* Étapes empilées : sortante et entrante partagent la même cellule. */
	.pile-etapes {
		display: grid;
	}
	.etape {
		grid-area: 1 / 1;
		min-width: 0;
		align-self: start;
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	h1 {
		font-size: 24px;
		line-height: 30px;
	}
	h1:focus {
		outline: none;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	/* --- Accueil du tunnel --- */
	.accueil {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: var(--esp-5);
		padding-top: var(--esp-10);
	}
	.intro {
		font-size: 17px;
		line-height: 26px;
		color: var(--encre-secondaire);
		max-width: 320px;
	}
	.accueil :global(.bouton) {
		max-width: 320px;
	}
	/* --- Étape 1 (E-04) --- */
	.illustration-etape {
		margin-bottom: calc(-1 * var(--esp-2));
	}
	.radio-cartes {
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.radio-carte {
		min-height: 64px;
		display: flex;
		align-items: center;
		gap: var(--esp-3);
		padding: 0 var(--esp-4);
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		font-size: 17px;
		color: var(--encre);
		text-align: left;
		transition:
			background-color var(--transition),
			border-color var(--transition);
	}
	.radio-icone {
		display: inline-flex;
		color: var(--encre-secondaire);
		transition: color var(--transition);
	}
	.radio-libelle {
		flex: 1;
	}
	.radio-carte.choisie {
		background: var(--couleur-primaire-teinte);
		border: 2px solid var(--couleur-primaire);
	}
	.radio-carte.choisie .radio-icone,
	.radio-carte.choisie > :global(svg) {
		color: var(--couleur-primaire);
	}
	.note {
		font-size: 13px;
		color: var(--encre-secondaire);
		text-align: center;
	}
	.retour {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: var(--esp-1);
		min-height: 48px;
		margin: calc(-1 * var(--esp-2)) 0 calc(-1 * var(--esp-3));
		padding: 0 var(--esp-2) 0 0;
		border: none;
		background: none;
		color: var(--couleur-primaire);
		font-size: 15px;
		font-weight: 600;
	}
	/* --- Étape 4 (E-07) --- */
	.succes {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: var(--esp-5);
	}
	.hero-succes {
		position: relative;
	}
	.pastille {
		width: 80px;
		height: 80px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--rayon-plein);
		background: var(--succes-fond);
	}
	.pastille svg {
		width: 48px;
		height: 48px;
	}
	.check-trace {
		stroke: var(--succes);
		stroke-width: 4;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: trace-trait 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.25s forwards;
	}
	.carte-valeur {
		width: 100%;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-5);
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		font-size: 15px;
		line-height: 22px;
		animation: apparition-fondu 0.5s ease-out 0.2s both;
	}
	.duree {
		font-family: var(--police-titres);
		font-size: 28px;
		font-weight: 700;
	}
</style>
