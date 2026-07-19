<script lang="ts">
	// E-19 — Passage au Standard (récapitulatif avant paiement) et E-23 compact
	// pour les comptes déjà abonnés.
	import { Check } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { session } from '$lib/client/session.svelte';
	import { etatSync } from '$lib/client/etat.svelte';

	let chargement = $state(false);
	let erreur = $state<string | null>(null);

	const standard = $derived(session.exploitation?.formule === 'standard');
	const emailVerifie = $derived(!!session.utilisateur?.emailVerifieLe);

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
</script>

<svelte:head><title>Abonnement — Pulvo</title></svelte:head>

<EnTeteApp titre={standard ? 'Abonnement' : 'Passer au Standard'} retour="/app/reglages" />

<main>
	{#if standard}
		<div class="carte-etat">
			<h2>Pulvo Standard — actif</h2>
			<p>Renouvellement automatique : 139 €/an TTC. Gérez votre moyen de paiement et vos factures depuis les e-mails Stripe reçus, ou écrivez-nous : contact@pulvo.fr.</p>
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
		{:else}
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
	.erreur-globale {
		background: var(--erreur-fond);
		color: var(--erreur-texte);
		padding: var(--esp-3) var(--esp-4);
		border-radius: var(--rayon-m);
		font-size: 15px;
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
	.mentions {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
	}
</style>
