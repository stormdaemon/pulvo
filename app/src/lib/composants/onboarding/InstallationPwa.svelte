<script lang="ts">
	// Bloc d'installation PWA de l'écran de succès (E-07, doc 06 § 7.4).
	// - Android/Chrome : bouton primaire déclenchant l'invite native
	//   (beforeinstallprompt capturée par la page).
	// - iOS/Safari : pas d'invite native — le bouton ouvre une BasDePage avec
	//   les deux étapes « Partager » puis « Sur l'écran d'accueil »,
	//   illustrées par des mockups de téléphone dessinés en CSS.
	// - Navigateur sans support : message texte exact du parcours.
	import { Share, SquarePlus } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import BasDePage from '$lib/composants/BasDePage.svelte';

	let {
		invite = null,
		installationProposee = $bindable(false)
	}: {
		/** Événement beforeinstallprompt différé (Android/Chrome), null ailleurs. */
		invite?: { prompt: () => Promise<void> } | null;
		/** Vrai si une voie d'installation est proposée (invite ou tutoriel iOS). */
		installationProposee?: boolean;
	} = $props();

	const estIos =
		typeof navigator !== 'undefined' &&
		(/iP(hone|ad|od)/.test(navigator.userAgent) ||
			(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

	$effect(() => {
		installationProposee = invite !== null || estIos;
	});

	let tutorielOuvert = $state(false);
	let installationDemandee = $state(false);

	async function installer() {
		if (!invite || installationDemandee) return;
		installationDemandee = true;
		try {
			await invite.prompt();
		} finally {
			// Acceptée ou refusée, la réponse n'a pas à être commentée :
			// l'écran de succès reste tel quel (pas de notification du refus).
			installationDemandee = false;
		}
	}
</script>

<div class="carte-pwa">
	<h2>Installez Pulvo sur votre écran d'accueil</h2>
	<p>
		Une fois installé, Pulvo fonctionne <strong>même sans réseau, au milieu des vignes</strong>.
	</p>
	{#if invite}
		<Bouton pleineLargeur chargement={installationDemandee} libelleChargement="Installation…" onclick={() => void installer()}>
			Installer Pulvo
		</Bouton>
	{:else if estIos}
		<Bouton pleineLargeur onclick={() => (tutorielOuvert = true)}>Voir comment installer</Bouton>
	{:else}
		<p class="tuto">
			Votre navigateur ne permet pas l'installation. Pulvo fonctionne aussi depuis le
			navigateur, mais pour la saisie sans réseau nous recommandons Chrome (Android) ou Safari
			(iPhone).
		</p>
	{/if}
</div>

<BasDePage bind:ouvert={tutorielOuvert} titre="Installer Pulvo">
	<ol class="tutoriel">
		<li>
			<div class="telephone" aria-hidden="true">
				<div class="ecran ecran-page">
					<span class="ligne-factice large"></span>
					<span class="ligne-factice"></span>
					<span class="ligne-factice courte"></span>
					<div class="barre-safari">
						<span class="icone-partage"><Share size={22} /></span>
					</div>
				</div>
			</div>
			<p class="etape-texte"><strong>1.</strong> Touchez «&nbsp;Partager&nbsp;» dans la barre Safari.</p>
		</li>
		<li>
			<div class="telephone" aria-hidden="true">
				<div class="ecran">
					<div class="feuille-partage">
						<span class="ligne-factice large"></span>
						<div class="ligne-cible">
							<SquarePlus size={20} />
							<span>Sur l'écran d'accueil</span>
						</div>
					</div>
				</div>
			</div>
			<p class="etape-texte"><strong>2.</strong> Puis «&nbsp;Sur l'écran d'accueil&nbsp;».</p>
		</li>
	</ol>
	{#snippet actions()}
		<Bouton pleineLargeur onclick={() => (tutorielOuvert = false)}>C'est compris</Bouton>
	{/snippet}
</BasDePage>

<style>
	.carte-pwa {
		width: 100%;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-5);
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		font-size: 15px;
		line-height: 22px;
	}
	.carte-pwa h2 {
		font-size: 19px;
	}
	.tuto {
		color: var(--encre-secondaire);
	}

	/* --- Tutoriel iOS : deux étapes, mockups de téléphone en CSS --- */
	.tutoriel {
		list-style: none;
		margin: 0;
		padding: var(--esp-2) 0 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	.tutoriel li {
		display: flex;
		align-items: center;
		gap: var(--esp-4);
	}
	.etape-texte {
		flex: 1;
		font-size: 15px;
		line-height: 22px;
	}
	.telephone {
		flex-shrink: 0;
		width: 108px;
		border: 2px solid var(--encre);
		border-radius: 16px;
		padding: 3px;
		background: var(--fond-surface);
	}
	.ecran {
		height: 168px;
		border-radius: 11px;
		background: var(--fond-page);
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}
	.ecran-page {
		padding: var(--esp-2) var(--esp-2) 0;
		gap: 6px;
	}
	.ligne-factice {
		display: block;
		height: 8px;
		width: 70%;
		border-radius: var(--rayon-plein);
		background: var(--bordure);
	}
	.ligne-factice.large {
		width: 88%;
	}
	.ligne-factice.courte {
		width: 46%;
	}
	.barre-safari {
		margin-top: auto;
		height: 34px;
		margin-inline: -8px;
		display: grid;
		place-items: center;
		background: var(--fond-surface);
		border-top: 1px solid var(--bordure);
	}
	.icone-partage {
		display: inline-flex;
		padding: 4px;
		border-radius: var(--rayon-s);
		background: var(--info-fond);
		color: var(--info);
		animation: pulsation-douce 2.4s ease-in-out infinite;
	}
	.feuille-partage {
		margin-top: auto;
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: var(--esp-2);
		background: var(--fond-surface);
		border-top: 1px solid var(--bordure);
		border-radius: var(--rayon-m) var(--rayon-m) 0 0;
	}
	.ligne-cible {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 5px 6px;
		border-radius: var(--rayon-s);
		background: var(--couleur-primaire-teinte);
		color: var(--couleur-primaire);
		font-size: 10px;
		font-weight: 600;
		line-height: 1.2;
	}
</style>
