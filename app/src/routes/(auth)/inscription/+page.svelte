<script lang="ts">
	// E-02 — Inscription : trois champs, un bouton, rien d'autre au-dessus de la
	// ligne de flottaison. Jamais de vidage de formulaire sur erreur.
	import { goto } from '$app/navigation';
	import { Eye, EyeOff } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	let email = $state('');
	let motDePasse = $state('');
	let afficherMdp = $state(false);
	let cguAcceptees = $state(false);
	let erreurEmail = $state<string | null>(null);
	let erreurGlobale = $state<string | null>(null);
	let chargement = $state(false);

	const indicateurMdp = $derived(
		motDePasse.length === 0 ? null : motDePasse.length < 8 ? 'court' : 'correct'
	);

	// Suggestion de coquille e-mail non bloquante (E-02).
	const domainesCourants = ['gmail.com', 'orange.fr', 'wanadoo.fr', 'outlook.fr', 'hotmail.fr', 'sfr.fr', 'free.fr', 'laposte.net'];
	const coquilles: Record<string, string> = {
		'gmail.fr': 'gmail.com', 'gmai.com': 'gmail.com', 'gmial.com': 'gmail.com',
		'orange.com': 'orange.fr', 'hotmail.com.fr': 'hotmail.fr', 'wanadou.fr': 'wanadoo.fr'
	};
	const suggestion = $derived.by(() => {
		const domaine = email.split('@')[1]?.toLowerCase();
		if (!domaine || domainesCourants.includes(domaine)) return null;
		return coquilles[domaine] ?? null;
	});

	async function soumettre(e: SubmitEvent) {
		e.preventDefault();
		erreurGlobale = null;
		if (!email.trim()) {
			erreurEmail = 'Saisissez votre adresse e-mail.';
			return;
		}
		if (motDePasse.length < 8 || !cguAcceptees) return;
		chargement = true;
		try {
			const reponse = await fetch('/api/auth/inscription', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email, motDePasse })
			});
			if (reponse.ok) {
				await goto('/app/onboarding');
				return;
			}
			const { code, message } = await reponse.json();
			if (code === 'email_deja_utilise') {
				erreurEmail = 'Un compte existe déjà avec cette adresse.';
				erreurGlobale = 'deja_utilise';
			} else if (code === 'email_invalide') {
				erreurEmail = message;
			} else {
				erreurGlobale = message;
			}
		} catch {
			erreurGlobale =
				'La connexion a été interrompue. Vos informations sont conservées — réessayez.';
		} finally {
			chargement = false;
		}
	}
</script>

<Seo
	titre="Créer un compte Pulvo — gratuit, sans carte bancaire"
	description="Créez votre registre phyto numérique en 2 minutes. 3 parcelles gratuites, export conforme inclus. Aucune carte bancaire demandée."
/>

<h1>Créer votre compte gratuit</h1>

<form onsubmit={soumettre} novalidate>
	{#if erreurGlobale && erreurGlobale !== 'deja_utilise'}
		<p class="erreur-globale" role="alert">{erreurGlobale}</p>
	{/if}

	<Champ
		id="email"
		label="Adresse e-mail"
		type="email"
		inputmode="email"
		autocomplete="email"
		placeholder="jean.martin@exemple.fr"
		bind:valeur={email}
		bind:erreur={erreurEmail}
	/>
	{#if erreurGlobale === 'deja_utilise'}
		<p class="actions-doublon">
			<a href="/connexion">Se connecter</a> ou
			<a href="/mot-de-passe">réinitialiser le mot de passe</a>
		</p>
	{:else if suggestion}
		<p class="suggestion">
			Vouliez-vous dire
			<button type="button" onclick={() => (email = email.split('@')[0] + '@' + suggestion)}>
				@{suggestion}
			</button>
			?
		</p>
	{/if}

	<div class="mdp">
		<Champ
			id="mot-de-passe"
			label="Mot de passe"
			type={afficherMdp ? 'text' : 'password'}
			autocomplete="new-password"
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
	{#if indicateurMdp === 'court'}
		<p class="indicateur court">Trop court — 8 caractères minimum.</p>
	{:else if indicateurMdp === 'correct'}
		<p class="indicateur correct">Correct.</p>
	{/if}

	<label class="cgu">
		<input type="checkbox" bind:checked={cguAcceptees} />
		<span>J'accepte les <a href="/cgu" target="_blank">conditions d'utilisation</a> et la
			<a href="/confidentialite" target="_blank">politique de confidentialité</a>.</span>
	</label>

	<Bouton
		type="submit"
		pleineLargeur
		{chargement}
		libelleChargement="Création…"
		desactive={motDePasse.length < 8 || !cguAcceptees}
	>
		Créer mon compte gratuit
	</Bouton>
	<p class="mention">Gratuit, sans carte bancaire, sans engagement.</p>
	<a class="basculer" href="/connexion">Déjà un compte ? Se connecter</a>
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
	.suggestion,
	.actions-doublon {
		font-size: 15px;
		color: var(--encre-secondaire);
		margin-top: calc(-1 * var(--esp-3));
	}
	.suggestion button {
		background: none;
		border: none;
		color: var(--couleur-primaire);
		font-weight: 600;
		text-decoration: underline;
		padding: 0;
		min-height: 32px;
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
	.indicateur {
		font-size: 15px;
		margin-top: calc(-1 * var(--esp-3));
	}
	.indicateur.court {
		color: var(--erreur-texte);
	}
	.indicateur.correct {
		color: var(--succes-texte);
	}
	.cgu {
		display: flex;
		gap: var(--esp-3);
		align-items: flex-start;
		font-size: 15px;
		line-height: 22px;
		min-height: 48px;
	}
	.cgu input {
		width: 28px;
		height: 28px;
		accent-color: var(--couleur-primaire);
		flex-shrink: 0;
	}
	.mention {
		text-align: center;
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.basculer {
		text-align: center;
		min-height: 48px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
</style>
