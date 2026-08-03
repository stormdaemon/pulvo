<script lang="ts">
	// Vidéo embarquée de l'onboarding : conteneur 16:9 rayon 14 px, lecture
	// muette en boucle, démarrée uniquement quand le cadre devient visible
	// (IntersectionObserver), mise en pause dès qu'il ressort de l'écran.
	// `preload="none"` : rien n'est téléchargé avant l'apparition.
	//
	// Tant que le fichier n'est pas produit, l'échec est intercepté
	// (événement `error` de la source + rejet du play()) et le cadre affiche
	// le repli animé passé en snippet — aucune erreur visible, aucun cadre
	// vide. Dès que le mp4 existe, il est lu tel quel, sans rien changer.
	//
	// Usage :
	//   <OnboardingVideo src="/videos/onboarding-parcelle.mp4" label="…">
	//     {#snippet repli()}<IllustrationParcelle />{/snippet}
	//   </OnboardingVideo>
	import { onMount, type Snippet } from 'svelte';

	let {
		src,
		poster,
		label,
		repli
	}: {
		src: string;
		/** Image d'attente (facultative) affichée pendant le chargement. */
		poster?: string;
		/** Description accessible de la vidéo (aria-label). */
		label: string;
		/** Animation CSS affichée si la vidéo est absente ou illisible. */
		repli?: Snippet;
	} = $props();

	let cadre = $state<HTMLElement | null>(null);
	let video = $state<HTMLVideoElement | null>(null);
	let echec = $state(false);
	let enLecture = $state(false);

	async function lire() {
		if (!video) return;
		try {
			await video.play();
		} catch {
			// Fichier absent ou lecture impossible : le repli prend le relais.
			echec = true;
		}
	}

	onMount(() => {
		const element = cadre;
		if (!element) return;
		const observateur = new IntersectionObserver(
			(entrees) => {
				if (entrees.some((entree) => entree.isIntersecting)) void lire();
				else video?.pause();
			},
			{ threshold: 0.35 }
		);
		observateur.observe(element);
		return () => observateur.disconnect();
	});
</script>

<div class="cadre" bind:this={cadre} class:en-lecture={enLecture}>
	{#if echec}
		{#if repli}
			{@render repli()}
		{:else}
			<div class="repli-defaut" role="img" aria-label={label}>
				<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
					<path
						class="goutte"
						d="M48 10 C56 24 70 40 70 56 A22 22 0 1 1 26 56 C26 40 40 24 48 10 Z"
					/>
				</svg>
			</div>
		{/if}
	{:else}
		<video
			bind:this={video}
			muted
			playsinline
			loop
			preload="none"
			{poster}
			aria-label={label}
			onplay={() => (enLecture = true)}
			onerror={() => (echec = true)}
		>
			<source {src} type="video/mp4" onerror={() => (echec = true)} />
		</video>
	{/if}
</div>

<style>
	.cadre {
		position: relative;
		aspect-ratio: 16 / 9;
		border-radius: var(--rayon-l);
		overflow: hidden;
		background: var(--couleur-primaire-teinte);
	}
	video {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
		transition: opacity 300ms ease-out;
	}
	.cadre.en-lecture video {
		opacity: 1;
	}
	.repli-defaut {
		width: 100%;
		height: 100%;
		display: grid;
		place-items: center;
	}
	.repli-defaut svg {
		width: 56px;
		height: 56px;
		animation: pulsation-douce 2.7s ease-in-out infinite;
	}
	.goutte {
		stroke: var(--couleur-primaire);
		stroke-width: 3.5;
		stroke-linejoin: round;
	}
</style>
