<script lang="ts">
	// E-03 — Page de confirmation d'adresse (lien e-mail, tout appareil).
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { CheckCircle2 } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	let statut = $state<'en_cours' | 'ok' | 'expire'>('en_cours');

	onMount(async () => {
		const jeton = page.url.searchParams.get('jeton');
		if (!jeton) {
			statut = 'expire';
			return;
		}
		try {
			const reponse = await fetch('/api/auth/verification/confirmer', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ jeton })
			});
			statut = reponse.ok ? 'ok' : 'expire';
		} catch {
			statut = 'expire';
		}
	});
</script>

<Seo titre="Confirmation d'adresse — Pulvo" description="Confirmation de votre adresse e-mail." />

<div class="confirmation">
	{#if statut === 'en_cours'}
		<p>Vérification en cours…</p>
	{:else if statut === 'ok'}
		<span class="icone" aria-hidden="true"><CheckCircle2 size={48} /></span>
		<h1>Adresse confirmée.</h1>
		<p>Vous pouvez retourner sur Pulvo.</p>
		<Bouton href="/app">Ouvrir Pulvo</Bouton>
	{:else}
		<h1>Ce lien a expiré.</h1>
		<p>Ouvrez Pulvo et demandez un nouvel e-mail de confirmation depuis le bandeau.</p>
		<Bouton href="/app" variante="secondaire">Ouvrir Pulvo</Bouton>
	{/if}
</div>

<style>
	.confirmation {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: var(--esp-4);
		padding: var(--esp-8) 0;
	}
	.icone {
		color: var(--succes);
	}
	h1 {
		font-size: 24px;
	}
	p {
		font-size: 17px;
		color: var(--encre-secondaire);
	}
</style>
