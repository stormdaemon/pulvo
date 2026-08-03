import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { Erreurs } from '$lib/server/erreurs';
import { obtenirExploitationDe } from '$lib/server/registre/exploitations';
import { listerFactures } from '$lib/server/stripe/service';

/**
 * GET /api/abonnement/factures → [{ id, date, montantCentimes, urlPdf }] :
 * factures payées de l'exploitation, plus récentes d'abord (E-23).
 */
export const GET: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const exploitation = await obtenirExploitationDe(utilisateur.id);
		if (!exploitation) throw Erreurs.introuvable();
		const factures = await listerFactures(utilisateur.id, exploitation.id);
		return json(factures);
	});
