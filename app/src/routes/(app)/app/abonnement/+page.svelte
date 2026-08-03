<script lang="ts">
	// E-19 — Passage au Standard (récapitulatif avant paiement) et E-23 —
	// gestion de l'abonnement pour les comptes Standard. E-20 : les retours
	// Stripe (?retour=succes|annule|erreur) affichent l'encart correspondant.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { Check, Download, TriangleAlert } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { session, rafraichirExploitation } from '$lib/client/session.svelte';
	import { etatSync, afficherToast } from '$lib/client/etat.svelte';
	import { dateFr } from '$lib/client/dates';
	import {
		lireResiliationLocale,
		effacerResiliationLocale,
		type ResiliationLocale
	} from '$lib/client/abonnement';

	let chargement = $state(false);
	let chargementPortail = $state(false);
	let chargementReprise = $state(false);
	let erreur = $state<string | null>(null);
	let retourStripe = $state<'succes' | 'annule' | 'erreur' | null>(null);
	let resiliation = $state<ResiliationLocale | null>(null);

	interface Facture {
		id: string;
		date: string;
		montantCentimes: number;
		urlPdf: string;
	}
	let factures = $state<Facture[] | null>(null); // null = pas encore chargées
	let facturesIndisponibles = $state(false);

	const standard = $derived(session.exploitation?.formule === 'standard');
	const emailVerifie = $derived(!!session.utilisateur?.emailVerifieLe);
	const dateEcheance = $derived(
		resiliation?.dateFin ?? session.exploitation?.formuleExpireLe ?? null
	);

	onMount(async () => {
		// E-20 — retour de Stripe Checkout sur cette page.
		const retour = page.url.searchParams.get('retour');
		if (retour === 'succes' || retour === 'annule' || retour === 'erreur') {
			retourStripe = retour;
			if (retour === 'succes') {
				// Le webhook Stripe fait foi : on ré-interroge jusqu'à voir la formule.
				await rafraichirExploitation();
			}
		}
		if (session.exploitation) {
			resiliation = lireResiliationLocale(session.exploitation.id);
		}
		if (standard) void chargerFactures();
	});

	async function chargerFactures() {
		try {
			const reponse = await fetch('/api/abonnement/factures');
			if (!reponse.ok) throw new Error(String(reponse.status));
			factures = (await reponse.json()) as Facture[];
		} catch {
			facturesIndisponibles = true;
		}
	}

	async function payer() {
		erreur = null;
		chargement = true;
		try {
			const reponse = await fetch('/api/abonnement/checkout', { method: 'POST' });
			if (!reponse.ok) {
				erreur = (await reponse.json()).message;
				return;
			}
			const { url } = await reponse.json();
			window.location.href = url;
		} catch {
			erreur =
				'Le paiement nécessite une connexion internet. Réessayez en zone couverte — rien ne presse, vos saisies continuent de fonctionner.';
		} finally {
			chargement = false;
		}
	}

	async function ouvrirPortail() {
		erreur = null;
		chargementPortail = true;
		try {
			const reponse = await fetch('/api/abonnement/portail', { method: 'POST' });
			if (!reponse.ok) {
				erreur = (await reponse.json()).message ?? 'Le portail de facturation est indisponible — réessayez dans un moment.';
				return;
			}
			const { url } = await reponse.json();
			window.location.href = url;
		} catch {
			erreur = 'La gestion du moyen de paiement nécessite une connexion internet.';
		} finally {
			chargementPortail = false;
		}
	}

	async function meReabonner() {
		if (!session.exploitation) return;
		erreur = null;
		chargementReprise = true;
		try {
			const reponse = await fetch('/api/abonnement/reprise', { method: 'POST' });
			if (!reponse.ok) {
				erreur = (await reponse.json()).message ?? 'La reprise a échoué — réessayez.';
				return;
			}
			effacerResiliationLocale(session.exploitation.id);
			resiliation = null;
			await rafraichirExploitation();
			afficherToast('Renouvellement réactivé.');
		} catch {
			erreur = 'La reprise nécessite une connexion internet.';
		} finally {
			chargementReprise = false;
		}
	}

	function montantFr(centimes: number): string {
		return `${(centimes / 100).toFixed(2).replace('.', ',')} €`;
	}
</script>

<svelte:head><title>Abonnement — Pulvo</title></svelte:head>

<EnTeteApp titre={standard ? 'Abonnement' : 'Passer au Standard'} retour="/app/reglages" />

<main>
	<!-- E-20 — encarts de retour Stripe -->
	{#if retourStripe === 'succes'}
		<div class="encart-succes" role="status">
			<Check size={20} aria-hidden="true" />
			Votre abonnement Standard est actif.
		</div>
	{:else if retourStripe === 'erreur'}
		<div class="encart-erreur" role="alert">
			<p>
				<TriangleAlert size={20} aria-hidden="true" />
				<strong>Votre paiement a été refusé par votre banque.</strong> Aucune somme n'a été
				prélevée. C'est fréquent avec les plafonds de paiement en ligne : contactez votre
				banque ou essayez une autre carte. Votre compte gratuit et toutes vos données restent
				intacts.
			</p>
			<div class="actions-erreur">
				<Bouton taille="M" onclick={payer} {chargement} libelleChargement="Redirection…">
					Réessayer
				</Bouton>
				<Bouton variante="secondaire" taille="M" onclick={() => goto('/app')}>Plus tard</Bouton>
			</div>
		</div>
	{/if}

	{#if standard}
		<!-- E-23 — carte d'état -->
		<div class="carte-etat">
			{#if resiliation}
				<h2>Pulvo Standard — actif jusqu'au {dateFr(resiliation.dateFin)}</h2>
				<p>
					Renouvellement résilié : aucun prélèvement n'aura lieu. Ensuite, votre compte
					passera en gratuit — rien ne sera supprimé.
				</p>
				<Bouton
					variante="secondaire"
					taille="M"
					chargement={chargementReprise}
					libelleChargement="Reprise…"
					onclick={meReabonner}
				>
					Me réabonner
				</Bouton>
			{:else}
				<h2>
					Pulvo Standard — actif{dateEcheance ? ` jusqu'au ${dateFr(dateEcheance)}` : ''}
				</h2>
				<p>Renouvellement automatique : 139 €/an TTC.</p>
			{/if}
		</div>

		{#if erreur}<p class="erreur-globale" role="alert">{erreur}</p>{/if}

		<!-- E-23 — factures (nécessitent le réseau ; squelettes pendant le chargement) -->
		<section class="factures" aria-busy={factures === null && !facturesIndisponibles}>
			<h3>Factures</h3>
			{#if facturesIndisponibles}
				<p class="note">Les factures nécessitent une connexion internet.</p>
			{:else if factures === null}
				<div class="squelette" aria-hidden="true"></div>
				<div class="squelette" aria-hidden="true"></div>
			{:else if factures.length === 0}
				<p class="note">Aucune facture pour l'instant.</p>
			{:else}
				<ul>
					{#each factures as facture (facture.id)}
						<li>
							<span class="date-facture">{dateFr(facture.date)}</span>
							<span class="montant-facture">{montantFr(facture.montantCentimes)}</span>
							<a
								class="telechargement"
								href={facture.urlPdf}
								target="_blank"
								rel="noopener noreferrer"
								aria-label="Télécharger la facture du {dateFr(facture.date)}"
							>
								<Download size={20} aria-hidden="true" />
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<div class="actions-abonnement">
			{#if etatSync.horsLigne}
				<p class="note">La gestion du moyen de paiement nécessite une connexion internet.</p>
			{:else}
				<Bouton
					variante="secondaire"
					pleineLargeur
					chargement={chargementPortail}
					libelleChargement="Redirection…"
					onclick={ouvrirPortail}
				>
					Gérer mon moyen de paiement
				</Bouton>
			{/if}
			{#if !resiliation}
				<a class="resiliation" href="/app/abonnement/resiliation">Résilier le renouvellement</a>
			{/if}
		</div>
	{:else}
		<div class="carte-recap">
			<p class="offre">Pulvo Standard — <strong>139,00 €/an TTC</strong> <span class="ht">(115,83 € HT)</span></p>
			<p class="detail">Renouvellement annuel, résiliable en deux clics depuis vos réglages.</p>
		</div>
		<ul class="changements">
			<li><Check size={20} aria-hidden="true" /> Parcelles illimitées</li>
			<li><Check size={20} aria-hidden="true" /> Jusqu'à 5 utilisateurs</li>
			<li><Check size={20} aria-hidden="true" /> Historique de toutes les campagnes — votre campagne passée redevient consultable immédiatement</li>
		</ul>

		{#if erreur}<p class="erreur-globale" role="alert">{erreur}</p>{/if}

		{#if !emailVerifie}
			<div class="encart-bloquant">
				Confirmez d'abord votre adresse e-mail : c'est elle qui garantit l'accès à vos factures et
				à votre compte.
				<button onclick={() => void fetch('/api/auth/verification/demander', { method: 'POST' })}>
					Renvoyer l'e-mail
				</button>
			</div>
		{:else if etatSync.horsLigne}
			<div class="encart-bloquant">
				Le paiement nécessite une connexion internet. Réessayez en zone couverte — rien ne presse,
				vos saisies continuent de fonctionner.
			</div>
		{:else if retourStripe !== 'erreur'}
			<Bouton pleineLargeur {chargement} libelleChargement="Redirection…" onclick={payer}>
				Payer avec Stripe — 139 €
			</Bouton>
		{/if}
		<p class="mentions">
			Facture PDF automatique par e-mail. Paiement sécurisé Stripe — nous ne voyons jamais votre
			numéro de carte.
		</p>
	{/if}
</main>

<style>
	main {
		flex: 1;
		padding: var(--esp-4);
		max-width: 440px;
		width: 100%;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	.carte-etat,
	.carte-recap {
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-5);
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
		align-items: flex-start;
	}
	.carte-etat h2 {
		font-size: 19px;
	}
	.carte-etat p,
	.detail {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
	}
	.offre {
		font-size: 17px;
	}
	.offre strong {
		font-family: var(--police-titres);
		font-size: 28px;
		font-weight: 700;
	}
	.ht {
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.changements {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.changements li {
		display: flex;
		gap: var(--esp-2);
		font-size: 15px;
		line-height: 22px;
	}
	.changements :global(svg) {
		color: var(--couleur-primaire);
		flex-shrink: 0;
		margin-top: 1px;
	}
	.encart-bloquant {
		background: var(--attente-fond);
		color: var(--attente-texte);
		padding: var(--esp-4);
		border-radius: var(--rayon-m);
		font-size: 15px;
		line-height: 22px;
	}
	.encart-bloquant button {
		background: none;
		border: none;
		color: var(--attente-texte);
		font-weight: 600;
		text-decoration: underline;
		min-height: 48px;
		padding: 0;
	}
	.encart-succes {
		display: flex;
		align-items: center;
		gap: var(--esp-2);
		background: var(--succes-fond);
		color: var(--succes-texte);
		padding: var(--esp-3) var(--esp-4);
		border-radius: var(--rayon-m);
		font-size: 15px;
		font-weight: 500;
	}
	.encart-erreur {
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		background: var(--erreur-fond);
		color: var(--erreur-texte);
		padding: var(--esp-4);
		border-radius: var(--rayon-m);
	}
	.encart-erreur p {
		display: flex;
		gap: var(--esp-2);
		font-size: 15px;
		line-height: 22px;
	}
	.encart-erreur :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}
	.actions-erreur {
		display: flex;
		gap: var(--esp-3);
	}
	.factures {
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.factures h3 {
		font-size: 15px;
		font-weight: 500;
	}
	.factures ul {
		list-style: none;
		margin: 0;
		padding: 0;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		overflow: hidden;
	}
	.factures li {
		display: flex;
		align-items: center;
		gap: var(--esp-3);
		min-height: 52px;
		padding: var(--esp-2) var(--esp-4);
		font-size: 15px;
	}
	.factures li + li {
		border-top: 1px solid var(--bordure);
	}
	.date-facture {
		flex: 1;
	}
	.montant-facture {
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}
	.telechargement {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		margin: calc(-1 * var(--esp-2)) calc(-1 * var(--esp-2)) calc(-1 * var(--esp-2)) 0;
		color: var(--couleur-primaire);
	}
	.squelette {
		height: 52px;
		border-radius: var(--rayon-m);
		background: var(--bordure);
		opacity: 0.45;
		animation: pulsation 1.2s ease-in-out infinite alternate;
	}
	@keyframes pulsation {
		from { opacity: 0.25; }
		to { opacity: 0.55; }
	}
	.note {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
	}
	.actions-abonnement {
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		align-items: center;
	}
	.resiliation {
		font-size: 15px;
		font-weight: 500;
		color: var(--encre-secondaire);
		min-height: 48px;
		display: inline-flex;
		align-items: center;
	}
	.mentions {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
	}
</style>
