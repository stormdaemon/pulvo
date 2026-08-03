import type { RequestHandler } from './$types';
import { avecErreurs, json, limiter } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { obtenirReplique } from '$lib/server/ephy/replique';

/**
 * GET /api/ephy/replique?depuis=<versionId optionnel> — catalogue E-Phy
 * complet pour la réplique locale de la PWA (E-10 hors ligne).
 *
 * Contrat : `{ version, delta, produits: [{ id, nom, amm, usages: [{ id,
 * libelle, culture, darJours, doseNum, doseUnite }] }] }`.
 * - `version` : id (texte) de la dernière synchro E-Phy réussie, null si aucune ;
 * - `depuis` = version courante → `{ version, delta: true, produits: [] }` ;
 * - tout autre `depuis` → instantané complet (`delta: false`) : le serveur ne
 *   conserve pas les diffs entre catalogues (voir ephy/replique.ts).
 *
 * Plusieurs Mo : la réponse est servie en gzip quand le client l'accepte
 * (les navigateurs l'acceptent et décompressent nativement).
 */
export const GET: RequestHandler = (event) =>
	avecErreurs(async () => {
		limiter(event, 'ephy');
		await exigerUtilisateur(event);

		const replique = await obtenirReplique();
		const depuis = event.url.searchParams.get('depuis');
		if (depuis !== null && depuis === replique.version) {
			return json({ version: replique.version, delta: true, produits: [] });
		}

		const accepteGzip = event.request.headers.get('accept-encoding')?.includes('gzip') ?? false;
		if (accepteGzip) {
			return new Response(replique.gzip as BodyInit, {
				headers: {
					'content-type': 'application/json; charset=utf-8',
					'content-encoding': 'gzip'
				}
			});
		}
		return new Response(replique.json, {
			headers: { 'content-type': 'application/json; charset=utf-8' }
		});
	});
