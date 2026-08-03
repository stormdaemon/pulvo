import type { RequestHandler } from './$types';
import { avecErreurs, json, limiter } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { obtenirProduitComplet } from '$lib/server/ephy/replique';

/**
 * GET /api/ephy/produits/[id] — fiche complète d'un produit E-Phy :
 * identité, état réglementaire, noms alternatifs et usages complets.
 * 404 `introuvable` si l'id est inconnu.
 */
export const GET: RequestHandler = (event) =>
	avecErreurs(async () => {
		limiter(event, 'recherche');
		await exigerUtilisateur(event);
		const produit = await obtenirProduitComplet(event.params.id!);
		return json({ produit });
	});
