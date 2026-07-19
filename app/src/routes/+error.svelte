<script lang="ts">
	// E-37 — Pages d'erreur. Sur un registre légal, la peur n° 1 est la perte :
	// la phrase sur la sécurité des données locales est obligatoire côté app.
	import { page } from '$app/state';
	import { MapPin, CircleAlert } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';

	const estApp = $derived(page.url.pathname.startsWith('/app'));
	const est404 = $derived(page.status === 404);
</script>

<svelte:head><title>{est404 ? 'Page introuvable' : 'Erreur'} — Pulvo</title></svelte:head>

<main>
	{#if est404}
		<span class="pastille"><MapPin size={32} aria-hidden="true" /></span>
		<h1>Cette page n'existe pas.</h1>
		<p>L'adresse est peut-être mal orthographiée, ou la page a été déplacée.</p>
		<Bouton href={estApp ? '/app' : '/'}>Retour à l'accueil</Bouton>
		{#if !estApp}
			<p class="liens"><a href="/tarifs">Tarifs</a> · <a href="/blog">Blog</a></p>
		{/if}
	{:else if estApp}
		<span class="pastille erreur"><CircleAlert size={32} aria-hidden="true" /></span>
		<h1>Pulvo a rencontré un problème.</h1>
		<p><strong>Vos saisies enregistrées sont en sécurité sur ce téléphone.</strong></p>
		<Bouton onclick={() => window.location.reload()}>Relancer l'application</Bouton>
		<p class="contact">Si cela se reproduit : contact@pulvo.fr</p>
	{:else}
		<span class="pastille erreur"><CircleAlert size={32} aria-hidden="true" /></span>
		<h1>Notre serveur ne répond pas.</h1>
		<p>
			Ce n'est pas de votre faute — réessayez dans une minute. Si le problème persiste,
			écrivez-nous à contact@pulvo.fr.
		</p>
		<Bouton onclick={() => window.location.reload()}>Réessayer</Bouton>
	{/if}
</main>

<style>
	main {
		min-height: 80vh;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		gap: var(--esp-4);
		padding: var(--esp-6);
	}
	.pastille {
		width: 64px;
		height: 64px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--rayon-plein);
		background: var(--couleur-primaire-teinte);
		color: var(--encre-secondaire);
	}
	.pastille.erreur {
		background: var(--erreur-fond);
		color: var(--erreur);
	}
	h1 {
		font-size: 24px;
		line-height: 30px;
	}
	p {
		font-size: 17px;
		line-height: 26px;
		color: var(--encre-secondaire);
		max-width: 48ch;
	}
	.contact,
	.liens {
		font-size: 13px;
	}
</style>
