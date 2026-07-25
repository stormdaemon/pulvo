import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Déploiement : serveur Node autonome derrière un reverse-proxy (doc 05).
			adapter: adapter({ out: 'build' }),

			/*
			 * Politique de sécurité du contenu (OWASP). Elle DOIT être déclarée ici
			 * et non dans un en-tête écrit à la main : SvelteKit amorce l'hydratation
			 * par un script en ligne, qu'il signe automatiquement (nonce ou hash)
			 * quand la CSP passe par cette configuration. Une CSP posée manuellement
			 * avec `script-src 'self'` bloque ce script — les pages s'affichent mais
			 * l'application n'est plus interactive.
			 *
			 * Aucune source externe n'est autorisée : Pulvo auto-héberge polices,
			 * images et scripts, et n'embarque aucun tiers.
			 */
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'base-uri': ['self'],
					'object-src': ['none'],
					'script-src': ['self'],
					// Svelte pose des styles en ligne au rendu.
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:'],
					'font-src': ['self'],
					'connect-src': ['self'],
					// Stripe Checkout est une redirection, jamais une iframe.
					'form-action': ['self', 'https://checkout.stripe.com'],
					'frame-ancestors': ['none'],
					'manifest-src': ['self'],
					'worker-src': ['self'],
					'upgrade-insecure-requests': true
				}
			}
		})
	]
});
