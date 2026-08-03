<script lang="ts">
	// E-26 — Suppression du compte (RGPD) : information loyale puis confirmation
	// forte (SUPPRIMER + confirmation e-mail 24 h côté serveur).
	import { TriangleAlert } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { etatSync } from '$lib/client/etat.svelte';

	let ecran = $state<1 | 2 | 3>(1);
	let confirmationTexte = $state('');
	let motDePasse = $state('');
	let erreur = $state<string | null>(null);
	let chargement = $state(false);

	const texteValide = $derived(confirmationTexte.trim().toUpperCase() === 'SUPPRIMER');
	// Confirmation forte (E-26 écran 2) : le mot « SUPPRIMER » ET le mot de passe.
	const formulaireValide = $derived(texteValide && motDePasse.length > 0);

	async function demander() {
		erreur = null;
		chargement = true;
		try {
			const reponse = await fetch('/api/compte/suppression/demander', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ motDePasse })
			});
			if (!reponse.ok) {
				erreur = (await reponse.json()).message;
				return;
			}
			ecran = 3;
		} catch {
			erreur = 'La suppression nécessite une connexion internet. Réessayez en zone couverte.';
		} finally {
			chargement = false;
		}
	}
</script>

<svelte:head><title>Supprimer mon compte — Pulvo</title></svelte:head>

<EnTeteApp titre="Supprimer votre compte" retour="/app/reglages" />

<main>
	{#if ecran === 1}
		<h2>Supprimer définitivement votre compte</h2>
		<p>
			Toutes vos données seront effacées de nos serveurs : exploitation, parcelles, traitements,
			historique. Cette action est irréversible.
		</p>
		<div class="avertissement">
			<TriangleAlert size={24} aria-hidden="true" />
			<p>
				<strong>Attention : la réglementation vous impose de conserver votre registre
				phytosanitaire</strong> plusieurs années après les traitements. Avant toute suppression,
				téléchargez d'abord vos données.
			</p>
		</div>
		<Bouton variante="secondaire" pleineLargeur href="/app/reglages/donnees">
			Télécharger mes données d'abord (recommandé)
		</Bouton>
		<Bouton variante="tertiaire" pleineLargeur onclick={() => (ecran = 2)}>
			Continuer la suppression
		</Bouton>
	{:else if ecran === 2}
		<h2>Confirmation</h2>
		{#if etatSync.nbEnAttente > 0}
			<div class="avertissement">
				<TriangleAlert size={24} aria-hidden="true" />
				<p>
					{etatSync.nbEnAttente} saisie{etatSync.nbEnAttente > 1 ? 's' : ''} sur ce téléphone
					n'ont pas encore été envoyées. <a href="/app/synchronisation">Les envoyer d'abord</a>
				</p>
			</div>
		{/if}
		{#if erreur}<p class="erreur-globale" role="alert">{erreur}</p>{/if}
		<Champ id="confirmation" label="Tapez SUPPRIMER pour confirmer" bind:valeur={confirmationTexte} />
		<Champ
			id="mot-de-passe"
			label="Votre mot de passe"
			type="password"
			autocomplete="current-password"
			aide="La suppression est définitive : on vérifie que c'est bien vous."
			bind:valeur={motDePasse}
		/>
		<Bouton
			variante="destructif"
			pleineLargeur
			{chargement}
			libelleChargement="Envoi…"
			desactive={!formulaireValide || etatSync.horsLigne}
			onclick={demander}
		>
			Supprimer mon compte
		</Bouton>
		{#if !formulaireValide}
			<p class="raison">
				{#if !texteValide}Tapez SUPPRIMER dans le champ ci-dessus{/if}
				{#if !texteValide && !motDePasse} et {/if}
				{#if !motDePasse}saisissez votre mot de passe{/if}
				pour activer le bouton.
			</p>
		{/if}
	{:else}
		<h2>Un e-mail de confirmation vient de vous être envoyé</h2>
		<p>
			La suppression sera effective quand vous aurez cliqué sur le lien qu'il contient (valable
			24 h). Sans clic de votre part, rien n'est supprimé.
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
	h2 {
		font-size: 24px;
		line-height: 30px;
	}
	p {
		font-size: 15px;
		line-height: 22px;
	}
	.avertissement {
		display: flex;
		gap: var(--esp-3);
		background: var(--attente-fond);
		color: var(--attente-texte);
		border-radius: var(--rayon-m);
		padding: var(--esp-4);
	}
	.avertissement :global(svg) {
		flex-shrink: 0;
	}
	.avertissement a {
		color: var(--attente-texte);
		font-weight: 600;
	}
	.raison {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
</style>
