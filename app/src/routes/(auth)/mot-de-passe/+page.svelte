<script lang="ts">
	// E-28 — Mot de passe oublié : demande (écran 1) puis réinitialisation via
	// le jeton du lien e-mail (écran 2). Confirmation neutre, anti-énumération.
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	const jeton = $derived(page.url.searchParams.get('jeton'));

	let email = $state('');
	let nouveauMdp = $state('');
	let envoye = $state(false);
	let erreur = $state<string | null>(null);
	let chargement = $state(false);

	async function demander(e: SubmitEvent) {
		e.preventDefault();
		chargement = true;
		try {
			await fetch('/api/auth/mdp/demander', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email })
			});
			envoye = true;
		} catch {
			erreur = 'La connexion a été interrompue. Réessayez en zone couverte.';
		} finally {
			chargement = false;
		}
	}

	async function reinitialiser(e: SubmitEvent) {
		e.preventDefault();
		erreur = null;
		chargement = true;
		try {
			const reponse = await fetch('/api/auth/mdp/reinitialiser', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ jeton, motDePasse: nouveauMdp })
			});
			if (reponse.ok) {
				await goto('/connexion');
				return;
			}
			erreur = (await reponse.json()).message;
		} catch {
			erreur = 'La connexion a été interrompue. Réessayez.';
		} finally {
			chargement = false;
		}
	}
</script>

<Seo titre="Mot de passe oublié — Pulvo" description="Réinitialisez votre mot de passe Pulvo." />

{#if jeton}
	<h1>Choisir un nouveau mot de passe</h1>
	<form onsubmit={reinitialiser} novalidate>
		{#if erreur}<p class="message erreur" role="alert">{erreur}</p>{/if}
		<Champ
			id="nouveau-mdp"
			label="Nouveau mot de passe"
			type="password"
			autocomplete="new-password"
			aide="8 caractères minimum."
			bind:valeur={nouveauMdp}
		/>
		<Bouton type="submit" pleineLargeur {chargement} libelleChargement="Changement…" desactive={nouveauMdp.length < 8}>
			Changer mon mot de passe
		</Bouton>
	</form>
{:else if envoye}
	<h1>E-mail envoyé</h1>
	<p class="message">
		Si un compte existe avec cette adresse, un e-mail vient d'être envoyé. Pensez au dossier
		indésirables.
	</p>
	<a href="/connexion">Retour à la connexion</a>
{:else}
	<h1>Mot de passe oublié</h1>
	<form onsubmit={demander} novalidate>
		{#if erreur}<p class="message erreur" role="alert">{erreur}</p>{/if}
		<Champ
			id="email"
			label="Adresse e-mail"
			type="email"
			inputmode="email"
			autocomplete="email"
			bind:valeur={email}
		/>
		<Bouton type="submit" pleineLargeur {chargement} libelleChargement="Envoi…">
			Recevoir le lien de réinitialisation
		</Bouton>
	</form>
{/if}

<style>
	h1 {
		font-size: 24px;
		line-height: 30px;
		margin-bottom: var(--esp-6);
	}
	form {
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	.message {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
		margin-bottom: var(--esp-4);
	}
	.message.erreur {
		background: var(--erreur-fond);
		color: var(--erreur-texte);
		padding: var(--esp-3) var(--esp-4);
		border-radius: var(--rayon-m);
	}
</style>
