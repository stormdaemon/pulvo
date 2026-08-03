<script module lang="ts">
	// Compteur module : identifiants de titre déterministes (SSR + hydratation).
	let compteur = 0;
</script>

<script lang="ts">
	// Feuille modale basse mutualisée (« bottom sheet », doc 06 § 3.7) :
	// montée animée 280 ms cubic-bezier(0.16, 1, 0.3, 1), voile estompé en fondu,
	// fermeture par Échap, tap sur le voile ou glisser vers le bas (suivi du
	// doigt puis retour élastique ou sortie), focus piégé, défilement de la page
	// verrouillé. `fermetureExplicite` réserve la fermeture aux boutons du
	// contenu (confirmations destructives, § 3.7).
	//
	// Usage :
	//   <BasDePage bind:ouvert titre="Archiver la parcelle ?">
	//     <p>Ses traitements restent dans le registre…</p>
	//     {#snippet actions()}
	//       <Bouton pleineLargeur onclick={archiver}>Archiver</Bouton>
	//       <Bouton variante="secondaire" pleineLargeur onclick={() => (ouvert = false)}>Annuler</Bouton>
	//     {/snippet}
	//   </BasDePage>
	import { tick, type Snippet } from 'svelte';
	import { fade, type TransitionConfig } from 'svelte/transition';

	let {
		ouvert = $bindable(false),
		titre,
		fermetureExplicite = false,
		actions,
		children
	}: {
		ouvert?: boolean;
		titre: string;
		fermetureExplicite?: boolean;
		actions?: Snippet;
		children: Snippet;
	} = $props();

	const idTitre = `bas-de-page-titre-${++compteur}`;
	const mouvementReduit =
		typeof window !== 'undefined' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	const SELECTEUR_FOCUSABLES =
		'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

	// cubic-bezier(0.16, 1, 0.3, 1) : Svelte interpole les transitions en JS,
	// la courbe CSS doit donc être recalculée ici (Newton puis dichotomie).
	function creerBezier(x1: number, y1: number, x2: number, y2: number) {
		const ax = 3 * x1 - 3 * x2 + 1;
		const bx = 3 * x2 - 6 * x1;
		const cx = 3 * x1;
		const ay = 3 * y1 - 3 * y2 + 1;
		const by = 3 * y2 - 6 * y1;
		const cy = 3 * y1;
		const xDe = (t: number) => ((ax * t + bx) * t + cx) * t;
		const yDe = (t: number) => ((ay * t + by) * t + cy) * t;
		const deriveeXDe = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
		return (x: number): number => {
			let t = x;
			for (let i = 0; i < 8; i += 1) {
				const ecart = xDe(t) - x;
				if (Math.abs(ecart) < 1e-6) return yDe(t);
				const pente = deriveeXDe(t);
				if (Math.abs(pente) < 1e-6) break;
				t -= ecart / pente;
			}
			let bas = 0;
			let haut = 1;
			t = x;
			while (haut - bas > 1e-6) {
				if (xDe(t) < x) bas = t;
				else haut = t;
				t = (bas + haut) / 2;
			}
			return yDe(t);
		};
	}
	const easingFeuille = creerBezier(0.16, 1, 0.3, 1);

	/** Montée/descente de la feuille ; `depuis` = décalage px déjà glissé au doigt. */
	function glisserHaut(neud: HTMLElement, params: { depuis?: number } = {}): TransitionConfig {
		const hauteur = neud.offsetHeight || 1;
		const depart = Math.min(100, Math.max(0, ((params.depuis ?? 0) / hauteur) * 100));
		return {
			duration: mouvementReduit ? 0 : 280 * (1 - depart / 100),
			easing: easingFeuille,
			css: (t) => `transform: translateY(${depart + (1 - t) * (100 - depart)}%)`
		};
	}

	let dialogue = $state<HTMLElement | null>(null);
	let glissement = $state(0);
	let enDrag = $state(false);
	let enTransition = $state(false);
	let departY = 0;

	// Ouverture : focus dans la feuille + verrouillage du défilement de la page.
	// Fermeture : restitution immédiate des deux (le retour visuel se termine seul).
	$effect(() => {
		if (!ouvert) return;
		glissement = 0;
		const declencheur = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		const defilementAvant = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		void tick().then(() => {
			const premiereCible = dialogue?.querySelector<HTMLElement>(SELECTEUR_FOCUSABLES);
			(premiereCible ?? dialogue)?.focus();
		});
		return () => {
			document.body.style.overflow = defilementAvant;
			declencheur?.focus();
		};
	});

	function surTouche(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			if (fermetureExplicite) return;
			e.stopPropagation();
			ouvert = false;
			return;
		}
		if (e.key !== 'Tab' || !dialogue) return;
		const focusables = Array.from(dialogue.querySelectorAll<HTMLElement>(SELECTEUR_FOCUSABLES)).filter(
			(el) => el.getClientRects().length > 0
		);
		if (focusables.length === 0) {
			e.preventDefault();
			dialogue.focus();
			return;
		}
		const premier = focusables[0];
		const dernier = focusables[focusables.length - 1];
		const actif = document.activeElement;
		if (e.shiftKey && (actif === premier || !dialogue.contains(actif))) {
			e.preventDefault();
			dernier.focus();
		} else if (!e.shiftKey && (actif === dernier || !dialogue.contains(actif))) {
			e.preventDefault();
			premier.focus();
		}
	}

	function clicVoile(e: MouseEvent) {
		if (e.target === e.currentTarget && !fermetureExplicite) ouvert = false;
	}

	// Glisser-fermer : uniquement depuis la zone d'en-tête (poignée + titre) pour
	// ne jamais gêner le défilement du contenu. Au relâché : sortie si la feuille
	// a été tirée assez bas, sinon retour élastique (transition CSS, cf. style).
	function debutDrag(e: PointerEvent) {
		if (fermetureExplicite || !e.isPrimary) return;
		departY = e.clientY;
		enDrag = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function bougerDrag(e: PointerEvent) {
		if (!enDrag) return;
		glissement = Math.max(0, e.clientY - departY);
	}

	function finDrag() {
		if (!enDrag) return;
		enDrag = false;
		const hauteur = dialogue?.offsetHeight ?? 0;
		if (hauteur > 0 && glissement > Math.min(160, hauteur * 0.35)) {
			ouvert = false; // l'outro repart de la position atteinte (param `depuis`)
		} else {
			glissement = 0;
		}
	}
</script>

{#if ouvert}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="voile" transition:fade={{ duration: mouvementReduit ? 0 : 200 }} onclick={clicVoile}>
		<div
			class="feuille"
			role="dialog"
			aria-modal="true"
			aria-labelledby={idTitre}
			tabindex="-1"
			bind:this={dialogue}
			in:glisserHaut
			out:glisserHaut={{ depuis: glissement }}
			onintrostart={() => (enTransition = true)}
			onintroend={() => (enTransition = false)}
			onoutrostart={() => (enTransition = true)}
			onoutroend={() => (enTransition = false)}
			onkeydown={surTouche}
			style:transform={glissement > 0 ? `translateY(${glissement}px)` : null}
			style:transition={enDrag || enTransition ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)'}
		>
			<div
				class="zone-glisser"
				onpointerdown={debutDrag}
				onpointermove={bougerDrag}
				onpointerup={finDrag}
				onpointercancel={finDrag}
			>
				<span class="poignee" aria-hidden="true"></span>
				<h2 id={idTitre}>{titre}</h2>
			</div>
			<div class="contenu">
				{@render children()}
			</div>
			{#if actions}
				<div class="actions">
					{@render actions()}
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.voile {
		position: fixed;
		inset: 0;
		z-index: var(--z-bottom-sheet);
		background: color-mix(in srgb, var(--encre) 50%, transparent);
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}
	.feuille {
		background: var(--fond-surface);
		border-radius: var(--rayon-xl) var(--rayon-xl) 0 0;
		box-shadow: var(--ombre-3);
		width: 100%;
		max-width: 640px;
		max-height: 90vh;
		display: flex;
		flex-direction: column;
		padding-bottom: env(safe-area-inset-bottom);
	}
	.zone-glisser {
		touch-action: none;
		cursor: grab;
		padding: var(--esp-3) var(--esp-4) 0;
		flex-shrink: 0;
	}
	.zone-glisser:active {
		cursor: grabbing;
	}
	.poignee {
		display: block;
		width: 32px;
		height: 4px;
		border-radius: var(--rayon-plein);
		background: var(--bordure);
		margin: 0 auto var(--esp-3);
	}
	h2 {
		font-size: 19px;
		font-weight: 600;
	}
	.contenu {
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--esp-2) var(--esp-4) var(--esp-4);
	}
	.actions {
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		padding: 0 var(--esp-4) var(--esp-4);
	}
</style>
