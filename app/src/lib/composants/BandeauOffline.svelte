<script lang="ts">
	// Bandeau hors ligne (doc 06 § 3.6) : permanent hors ligne, pousse le contenu,
	// tap → file d'attente (E-13). Pendant l'envoi : compteur + spinner.
	import { WifiOff, RefreshCw } from '@lucide/svelte';
	import { etatSync } from '$lib/client/etat.svelte';
</script>

{#if etatSync.horsLigne}
	<div role="status">
		<a class="bandeau" href="/app/synchronisation">
			<WifiOff size={20} aria-hidden="true" class="icone" />
			<span>
				Hors ligne — vos saisies sont enregistrées sur ce téléphone et seront envoyées
				automatiquement.
			</span>
		</a>
	</div>
{:else if etatSync.envoiEnCours && etatSync.nbEnAttente > 0}
	<div class="bandeau" role="status">
		<span class="rotation" aria-hidden="true"><RefreshCw size={20} /></span>
		<span>Envoi en cours… ({etatSync.nbEnAttente} en attente)</span>
	</div>
{/if}

<style>
	.bandeau {
		display: flex;
		align-items: center;
		gap: var(--esp-3);
		min-height: 40px;
		padding: 10px var(--esp-4);
		background: var(--offline-fond);
		color: #fff;
		font-size: 15px;
		line-height: 22px;
		text-decoration: none;
		z-index: var(--z-bandeau);
	}
	.bandeau :global(.icone),
	.rotation {
		color: var(--offline-icone);
		flex-shrink: 0;
		display: inline-flex;
	}
	.rotation {
		animation: rotation 1s linear infinite;
	}
	@keyframes rotation {
		to {
			transform: rotate(360deg);
		}
	}
</style>
