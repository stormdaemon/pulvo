<script lang="ts">
	// Badges d'état de synchronisation (doc 06 § 3.5).
	// L'état « envoyé » est invisible : le fonctionnement normal ne se signale pas.
	import { CloudOff, Info } from '@lucide/svelte';

	let { etat }: { etat: 'en_attente' | 'conflit' | 'a_verifier' } = $props();
</script>

{#if etat === 'en_attente'}
	<span class="badge attente">
		<CloudOff size={16} aria-hidden="true" />
		En attente d'envoi
	</span>
{:else if etat === 'a_verifier'}
	<span class="badge a-verifier">
		<CloudOff size={16} aria-hidden="true" />
		À vérifier
	</span>
{:else if etat === 'conflit'}
	<span class="badge conflit">
		<Info size={16} aria-hidden="true" />
		Modifié depuis 2 appareils
	</span>
{/if}

<style>
	.badge {
		display: inline-flex;
		align-items: center;
		gap: var(--esp-1);
		height: 24px;
		padding: 4px 10px;
		border-radius: var(--rayon-plein);
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
		white-space: nowrap;
	}
	.attente,
	.a-verifier {
		background: var(--attente-fond);
		color: var(--attente-texte);
	}
	.conflit {
		background: var(--info-fond);
		color: var(--info-texte);
	}
</style>
