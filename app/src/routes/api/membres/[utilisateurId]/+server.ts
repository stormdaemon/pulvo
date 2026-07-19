import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { Erreurs } from '$lib/server/erreurs';
import { retirerMembre } from '$lib/server/registre/membres';

/**
 * Retire un membre d'une exploitation (soft — E-22). L'exploitation ciblée est
 * fournie dans le corps : un utilisateur peut être membre de plusieurs tenants.
 */
export const DELETE: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const { exploitationId } = await lireJson<{ exploitationId?: string }>(event.request);
		if (!exploitationId) throw Erreurs.payloadInvalide('L’exploitation concernée est requise.');
		await retirerMembre(utilisateur.id, exploitationId, event.params.utilisateurId!);
		return json({ retire: true });
	});
