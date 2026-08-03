<script lang="ts">
	// Section vidéo de la landing (doc 06 § 5.1, E-01 point 3) : conteneur 16:9
	// rayon 14 px, autoplay muet uniquement quand la section devient visible,
	// bouton lecture 64 px, contrôles natifs, sous-titres français.
	// Le fichier /videos/pulvo-demo.mp4 (et sa piste .vtt) sera produit plus
	// tard : tant qu'il est absent, preload="none" évite tout téléchargement
	// et l'échec de lecture est intercepté — on reste sur le poster, sans
	// erreur visible.
	import { onMount } from 'svelte';
	import { Play } from '@lucide/svelte';

	let cadre: HTMLElement;
	let video: HTMLVideoElement;
	let enLecture = $state(false);

	async function lire() {
		try {
			await video.play();
		} catch {
			// Fichier absent ou lecture automatique bloquée : le poster reste.
		}
	}

	onMount(() => {
		const observateur = new IntersectionObserver(
			(entrees) => {
				if (!entrees.some((entree) => entree.isIntersecting)) return;
				observateur.disconnect();
				lire();
			},
			{ threshold: 0.35 }
		);
		observateur.observe(cadre);
		return () => observateur.disconnect();
	});
</script>

<!-- data-reveal : pris en charge par l'observateur de la page parente. -->
<section class="video-demo" aria-label="Démonstration vidéo de Pulvo" data-reveal>
	<div class="cadre" bind:this={cadre}>
		<video
			bind:this={video}
			preload="none"
			muted
			playsinline
			controls
			poster="/images/hero-landing.webp"
			aria-label="Pulvo — démonstration du registre en 1 minute"
			onplay={() => (enLecture = true)}
		>
			<source src="/videos/pulvo-demo.mp4" type="video/mp4" />
			<track kind="subtitles" srclang="fr" label="Français" src="/videos/pulvo-demo.vtt" default />
		</video>
		{#if !enLecture}
			<button
				type="button"
				class="lecture"
				onclick={lire}
				aria-label="Lire la vidéo de démonstration"
			>
				<Play size={26} fill="currentColor" aria-hidden="true" />
			</button>
		{/if}
	</div>
	<p class="legende">Une minute : une saisie complète, de la cabine au registre.</p>
</section>

<style>
	.video-demo {
		width: min(880px, 92vw);
		margin-inline: auto;
		padding: clamp(48px, 7vw, 88px) 0 0;
	}
	.cadre {
		position: relative;
		aspect-ratio: 16 / 9;
		border-radius: var(--rayon-l);
		overflow: hidden;
		background: var(--couleur-primaire-active);
		box-shadow: 0 40px 80px -32px rgba(28, 36, 32, 0.5);
	}
	video {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.lecture {
		position: absolute;
		inset: 0;
		margin: auto;
		width: 64px;
		height: 64px;
		display: grid;
		place-items: center;
		padding-left: 4px; /* compense optiquement la pointe du triangle */
		border: none;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.94);
		color: var(--couleur-primaire);
		cursor: pointer;
		box-shadow: 0 18px 40px -12px rgba(0, 0, 0, 0.5);
		transition: transform 0.35s ease;
	}
	.lecture:hover {
		transform: scale(1.08);
	}
	.legende {
		margin-top: 14px;
		text-align: center;
		font-size: 14px;
		color: var(--encre-secondaire);
	}
</style>
