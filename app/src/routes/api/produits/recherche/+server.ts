import type { RequestHandler } from './$types';
import { avecErreurs, json, limiter } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { rechercherProduits } from '$lib/server/ephy/recherche';

/**
 * GET /api/produits/recherche?q=… — recherche produit tolérante (E-10).
 * Authentification requise (401 sinon) ; `q` d'au moins 2 caractères (400 sinon).
 */
export const GET: RequestHandler = (event) =>
	avecErreurs(async () => {
		limiter(event, 'recherche');
		await exigerUtilisateur(event);
		const q = event.url.searchParams.get('q') ?? '';
		const produits = await rechercherProduits(q);
		return json({ produits });
	});
