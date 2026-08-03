<script lang="ts">
	// Désabonnement de la newsletter hebdomadaire (opt-out, lien HMAC reçu par
	// e-mail). Deux clics maximum, réversible en un clic — jamais de compte
	// requis pour exercer ce droit.
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Etape = 'confirmation' | 'desabonne' | 'reabonne';
	let etape = $state<Etape>('confirmation');
	let envoi = $state(false);
	let erreur = $state<string | null>(null);

	async function agir(action: 'desabonner' | 'reabonner') {
		erreur = null;
		envoi = true;
		try {
			const reponse = await fetch('/api/newsletter/desabonnement', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email: data.email, jeton: data.jeton, action })
			});
			const corps = await reponse.json().catch(() => ({}));
			if (reponse.ok && corps.ok) {
				etape = action === 'reabonner' ? 'reabonne' : 'desabonne';
			} else {
				erreur =
					corps.message ??
					'Le changement a échoué. Réessayez dans un instant — ou écrivez-nous à contact@pulvo.fr.';
			}
		} catch {
			erreur =
				'Impossible de joindre le serveur. Réessayez dans un instant — ou écrivez-nous à contact@pulvo.fr.';
		} finally {
			envoi = false;
		}
	}
</script>

<Seo
	titre="Désabonnement de la newsletter — Pulvo"
	description="Gérez votre abonnement à la newsletter hebdomadaire Pulvo : désabonnement en un clic, réabonnement possible à tout moment."
/>

<article class="desabonnement">
	{#if !data.valide}
		<h1>Lien invalide</h1>
		<p>
			Ce lien de désabonnement est invalide ou incomplet. Ouvrez le dernier e-mail reçu et
			utilisez le lien qu’il contient — ou écrivez-nous à
			<a href="mailto:contact@pulvo.fr">contact@pulvo.fr</a>, nous vous désabonnons à la main.
		</p>
	{:else if etape === 'confirmation'}
		<h1>Se désabonner de la newsletter</h1>
		<p>
			Vous êtes sur le point de désabonner <strong>{data.email}</strong> des conseils
			hebdomadaires de Pulvo. Vos e-mails de compte (vérification, facturation, sécurité)
			ne sont pas concernés.
		</p>
		{#if erreur}<p class="erreur" role="alert">{erreur}</p>{/if}
		<Bouton chargement={envoi} libelleChargement="Désabonnement…" onclick={() => agir('desabonner')}>
			Confirmer le désabonnement
		</Bouton>
	{:else if etape === 'desabonne'}
		<h1>C’est fait</h1>
		<p>
			C’est fait, vous ne recevrez plus nos e-mails de conseils. Votre compte Pulvo et vos
			e-mails de service (vérification, facturation, sécurité) ne changent pas.
		</p>
		<p>
			Vous avez changé d’avis ?
			{#if erreur}<span class="erreur" role="alert">{erreur}</span>{/if}
		</p>
		<Bouton variante="secondaire" chargement={envoi} libelleChargement="Réabonnement…" onclick={() => agir('reabonner')}>
			Se réabonner
		</Bouton>
	{:else}
		<h1>Vous êtes réabonné</h1>
		<p>
			C’est noté : vous recevrez de nouveau le conseil de la semaine. Vous pouvez vous
			désabonner à tout moment, en un clic, depuis n’importe lequel de nos e-mails.
		</p>
		<Bouton variante="secondaire" href="/">Retour à l’accueil</Bouton>
	{/if}
</article>

<style>
	.desabonnement {
		max-width: 720px;
		margin: 0 auto;
		padding: var(--esp-12) var(--esp-4);
	}
	h1 {
		font-size: 30px;
		line-height: 38px;
		font-weight: 700;
		margin-bottom: var(--esp-4);
	}
	p {
		font-size: 17px;
		line-height: 28px;
		margin-bottom: var(--esp-6);
	}
	a {
		color: var(--couleur-primaire);
		text-decoration: underline;
	}
	.erreur {
		color: var(--erreur-texte);
	}
</style>
