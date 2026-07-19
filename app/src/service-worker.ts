/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />
/**
 * Service worker Pulvo (E-12, doc 05) :
 * - precache du shell applicatif et des assets versionnés (le registre s'ouvre
 *   sans réseau — les DONNÉES, elles, vivent dans IndexedDB, pas ici) ;
 * - API : réseau uniquement (jamais de cache : la vérité des données est gérée
 *   par le protocole de sync, pas par le cache HTTP) ;
 * - pages : réseau d'abord, repli cache (dernier shell connu) hors ligne ;
 * - nouvelle version : activée au prochain démarrage (jamais de blocage).
 */
import { build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `pulvo-${version}`;
// Le shell et les assets ; on exclut les og:images (lourdes, crawlers seulement).
const PRECACHE = [...build, ...files.filter((f) => !f.includes('/images/og-'))];

sw.addEventListener('install', (evenement) => {
	evenement.waitUntil(
		caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (evenement) => {
	evenement.waitUntil(
		caches
			.keys()
			.then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
			.then(() => sw.clients.claim())
	);
});

sw.addEventListener('fetch', (evenement) => {
	const { request } = evenement;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== location.origin) return;
	// L'API ne passe JAMAIS par le cache.
	if (url.pathname.startsWith('/api/')) return;

	evenement.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);

			// Assets versionnés : cache d'abord (immuables).
			if (PRECACHE.includes(url.pathname)) {
				const enCache = await cache.match(url.pathname);
				if (enCache) return enCache;
			}

			// Pages et le reste : réseau d'abord, repli cache hors ligne.
			try {
				const reponse = await fetch(request);
				if (reponse.ok && (request.destination === 'document' || request.destination === 'image' || request.destination === 'font')) {
					void cache.put(request, reponse.clone());
				}
				return reponse;
			} catch {
				const enCache = await cache.match(request);
				if (enCache) return enCache;
				// Navigation hors ligne vers une page non cachée : dernier shell /app connu.
				if (request.mode === 'navigate') {
					const shell = await cache.match('/app');
					if (shell) return shell;
				}
				return new Response('Hors ligne', { status: 503, statusText: 'Hors ligne' });
			}
		})()
	);
});
