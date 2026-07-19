<script lang="ts">
	// E-27 — Connexion. Erreur unique non énumérante ; session longue par défaut.
	import { goto } from '$app/navigation';
	import { Eye, EyeOff } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	let email = $state('');
	let motDePasse = $state('');
	let afficherMdp = $state(false);
	let erreur = $state<string | null>(null);
	let horsLigne = $state(false);
	let chargement = $state(false);

	async function soumettre(e: SubmitEvent) {
		e.preventDefault();
		erreur = null;
		horsLigne = false;
		chargement = true;
		try {
			const reponse = await fetch('/api/auth/connexion', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email, motDePasse })
			});
			if (reponse.ok) {
				await goto('/app');
				return;
			}
			erreur = 'incorrect';
		} catch {
			horsLigne = true;
		} finally {
			chargement = false;
		}
	}
</script>

<Seo
	titre="Se connecter — Pulvo"
	description="Connectez-vous à votre registre phytosanitaire Pulvo."
/>

<h1>Se connecter</h1>

<form onsubmit={soumettre} novalidate>
	{#if erreur}
		<p class="erreur-globale" role="alert">
			E-mail ou mot de passe incorrect. Vérifiez votre saisie ou
			<a href="/mot-de-passe">réinitialisez votre mot de passe</a>.
		</p>
	{/if}
	{#if horsLigne}
		<p class="erreur-globale" role="alert">La connexion nécessite internet. Réessayez en zone couverte.</p>
	{/if}

	<Champ
		id="email"
		label="Adresse e-mail"
		type="email"
		inputmode="email"
		autocomplete="email"
		bind:valeur={email}
	/>
	<div class="mdp">
		<Champ
			id="mot-de-passe"
			label="Mot de passe"
			type={afficherMdp ? 'text' : 'password'}
			autocomplete="current-password"
			bind:valeur={motDePasse}
		/>
		<button
			type="button"
			class="oeil"
			aria-label={afficherMdp ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
			onclick={() => (afficherMdp = !afficherMdp)}
		>
			{#if afficherMdp}<EyeOff size={20} />{:else}<Eye size={20} />{/if}
		</button>
	</div>
	<a class="oubli" href="/mot-de-passe">Mot de passe oublié ?</a>

	<Bouton type="submit" pleineLargeur {chargement} libelleChargement="Connexion…">
		Se connecter
	</Bouton>
	<p class="pied">Pas encore de compte ? <a href="/inscription">Créer un compte gratuit</a></p>
</form>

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
	.erreur-globale {
		background: var(--erreur-fond);
		color: var(--erreur-texte);
		padding: var(--esp-3) var(--esp-4);
		border-radius: var(--rayon-m);
		font-size: 15px;
		line-height: 22px;
	}
	.erreur-globale a {
		color: var(--erreur-texte);
		font-weight: 600;
	}
	.mdp {
		position: relative;
	}
	.oeil {
		position: absolute;
		right: 4px;
		top: 28px;
		width: 48px;
		height: 48px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		color: var(--encre-secondaire);
	}
	.oubli {
		align-self: flex-end;
		font-size: 15px;
		min-height: 48px;
		display: inline-flex;
		align-items: center;
		margin-top: calc(-1 * var(--esp-4));
	}
	.pied {
		text-align: center;
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.pied a {
		font-weight: 600;
	}
</style>
