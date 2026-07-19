import type { RequestHandler } from './$types';
import { avecErreurs, json, lireJson } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { Erreurs } from '$lib/server/erreurs';
import { accepterInvitation } from '$lib/server/registre/membres';

/** L'invité connecté lie son compte à l'exploitation et renseigne son nom affiché. */
export const POST: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const { jeton, nomAffiche } = await lireJson<{ jeton?: string; nomAffiche?: string }>(
			event.request
		);
		if (!jeton) throw Erreurs.payloadInvalide('Le jeton d’invitation est requis.');
		const { exploitationId } = await accepterInvitation(utilisateur.id, jeton, nomAffiche);
		return json({ accepte: true, exploitationId });
	});
