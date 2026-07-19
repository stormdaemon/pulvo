<script lang="ts">
	// E-25 — Export intégral des données (anti-lock-in). Génération serveur.
	import Bouton from '$lib/composants/Bouton.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { telechargerFichier } from '$lib/client/export-local';
	import { session } from '$lib/client/session.svelte';
	import { etatSync } from '$lib/client/etat.svelte';

	let chargement = $state(false);
	let erreur = $state<string | null>(null);

	async function generer() {
		if (!session.exploitation) return;
		erreur = null;
		chargement = true;
		try {
			const reponse = await fetch(`/api/exploitations/${session.exploitation.id}/exports`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ type: 'integral', formatCode: 'integral_json', formatVersion: 1 })
			});
			if (!reponse.ok) {
				erreur = (await reponse.json()).message;
				return;
			}
			telechargerFichier(await reponse.blob(), 'pulvo-export-integral.json', 'application/json');
		} catch {
			erreur = "L'export intégral nécessite une connexion internet.";
		} finally {
			chargement = false;
		}
	}
</script>

<svelte:head><title>Exporter toutes mes données — Pulvo</title></svelte:head>

<EnTeteApp titre="Exporter toutes mes données" retour="/app/reglages" />

<main>
	<p>
		Téléchargez l'intégralité de vos données : exploitation, parcelles, utilisateurs, tous les
		traitements de toutes les campagnes (y compris celles non consultables en formule gratuite),
		historique des modifications.
	</p>
	<dl>
		<div><dt>JSON</dt><dd>complet, format ouvert documenté</dd></div>
	</dl>
	{#if etatSync.nbEnAttente > 0}
		<div class="garde-fou">
			{etatSync.nbEnAttente} saisie{etatSync.nbEnAttente > 1 ? 's' : ''} sur ce téléphone n'ont pas
			encore été envoyées : elles ne figureront pas dans l'archive.
			<a href="/app/synchronisation">Envoyer maintenant</a>
		</div>
	{/if}
	{#if erreur}<p class="erreur-globale" role="alert">{erreur}</p>{/if}
	<Bouton pleineLargeur {chargement} libelleChargement="Génération…" desactive={etatSync.horsLigne} onclick={generer}>
		Générer mon archive
	</Bouton>
	{#if etatSync.horsLigne}
		<p class="note">L'export intégral nécessite une connexion internet.</p>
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
	p {
		font-size: 15px;
		line-height: 22px;
	}
	dl {
		margin: 0;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-4);
	}
	dt {
		font-weight: 600;
		font-size: 17px;
	}
	dd {
		margin: 0;
		font-size: 13px;
		color: var(--encre-secondaire);
	}
	.garde-fou {
		background: var(--attente-fond);
		color: var(--attente-texte);
		border-radius: var(--rayon-m);
		padding: var(--esp-3) var(--esp-4);
		font-size: 15px;
		line-height: 22px;
	}
	.garde-fou a {
		color: var(--attente-texte);
		font-weight: 600;
	}
	.erreur-globale {
		background: var(--erreur-fond);
		color: var(--erreur-texte);
		padding: var(--esp-3) var(--esp-4);
		border-radius: var(--rayon-m);
	}
	.note {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
</style>
