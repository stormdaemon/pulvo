<script lang="ts">
	// E-25 — Export intégral des données (anti-lock-in) : archive .zip générée
	// sur l'appareil (fflate). Choix documenté dans lib/client/export-integral.ts :
	// la base locale est la source de vérité — l'archive marche aussi hors ligne.
	import Bouton from '$lib/composants/Bouton.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { ouvrirBaseLocale } from '$lib/client/db';
	import { telechargerFichier } from '$lib/client/export-local';
	import { genererArchiveIntegrale } from '$lib/client/export-integral';
	import { session } from '$lib/client/session.svelte';
	import { etatSync } from '$lib/client/etat.svelte';

	let chargement = $state(false);
	let erreur = $state<string | null>(null);

	async function generer() {
		if (!session.exploitation) return;
		erreur = null;
		chargement = true;
		try {
			const archive = await genererArchiveIntegrale(ouvrirBaseLocale(), {
				exploitationNom: session.exploitation.nom,
				siret: session.exploitation.siret,
				utilisateurEmail: session.utilisateur?.email ?? null,
				utilisateurNom: session.utilisateur?.nomAffiche ?? null
			});
			telechargerFichier(archive, 'pulvo-export-integral.zip', 'application/zip');
		} catch {
			erreur = "La génération de l'archive a échoué — vos données sont intactes, réessayez.";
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
		<div><dt>CSV</dt><dd>un fichier par table, lisible dans Excel</dd></div>
	</dl>
	<p class="micro">Les deux formats sont toujours inclus dans l'archive .zip : pas de choix à faire.</p>
	{#if etatSync.nbEnAttente > 0}
		<div class="garde-fou">
			Les {etatSync.nbEnAttente} saisie{etatSync.nbEnAttente > 1 ? 's' : ''} de ce téléphone pas
			encore envoyées <strong>sont</strong> dans l'archive. En revanche, les saisies faites sur
			d'autres appareils et pas encore rapatriées ici n'y figureront pas.
			<a href="/app/synchronisation">Voir l'envoi et la synchronisation</a>
		</div>
	{/if}
	{#if erreur}<p class="erreur-globale" role="alert">{erreur}</p>{/if}
	<Bouton pleineLargeur {chargement} libelleChargement="Génération…" onclick={generer}>
		Générer mon archive
	</Bouton>
	<p class="note">L'archive est générée sur cet appareil : elle fonctionne même hors ligne.</p>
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
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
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
	.micro {
		font-size: 13px;
		line-height: 18px;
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
	.note {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
</style>
