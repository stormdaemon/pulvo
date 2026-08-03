/*
 * Transitions du tunnel d'onboarding (E-04 → E-07).
 *
 * Changement d'étape = glissement horizontal directionnel : en avançant,
 * l'étape sortante part à gauche et l'entrante arrive de la droite ; au
 * retour, l'inverse. 260 ms cubic-bezier(0.16, 1, 0.3, 1) — la même courbe
 * que les bottom sheets (doc 06 § 3.7). Durée nulle en mouvement réduit.
 */
import type { TransitionConfig } from 'svelte/transition';

export const mouvementReduit =
	typeof window !== 'undefined' &&
	window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/*
 * cubic-bezier(0.16, 1, 0.3, 1) : Svelte interpole les transitions en JS,
 * la courbe CSS doit donc être recalculée ici (Newton puis dichotomie) —
 * même implémentation que BasDePage.svelte.
 */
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

/** Courbe de marque du tunnel, réutilisée par le compteur de l'écran de succès. */
export const easingTunnel = creerBezier(0.16, 1, 0.3, 1);

const DECALAGE = 28; // px — assez pour être lu comme une direction, pas comme un saut de page

/**
 * Glissement latéral. `sens` = 1 en avançant, -1 au retour ;
 * `entree` distingue la transition d'arrivée (in:) de la sortie (out:).
 * `statique` rend la transition instantanée (premier rendu de la page :
 * le gabarit applicatif anime déjà l'arrivée sur /app/onboarding).
 *
 * Usage :
 *   <div in:glisserLateral={{ sens, entree: true }} out:glisserLateral={{ sens, entree: false }}>
 */
export function glisserLateral(
	_neud: HTMLElement,
	{ sens = 1, entree = true, statique = false }: { sens?: 1 | -1; entree?: boolean; statique?: boolean } = {}
): TransitionConfig {
	const direction = entree ? 1 : -1;
	return {
		duration: mouvementReduit || statique ? 0 : 260,
		easing: easingTunnel,
		css: (t) => `transform: translateX(${direction * DECALAGE * sens * (1 - t)}px); opacity: ${t};`
	};
}
