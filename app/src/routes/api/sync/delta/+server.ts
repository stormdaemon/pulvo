import type { RequestHandler } from './$types';
import { avecErreurs, json } from '$lib/server/http';
import { exigerUtilisateur } from '$lib/server/garde';
import { exigerExploitationDe } from '$lib/server/registre/acces';
import { Erreurs } from '$lib/server/erreurs';
import { sqlClient } from '$lib/server/db/client';

/**
 * Flux pull (doc 04 § 11.1) : « tout ce qui a changé pour mon exploitation
 * depuis mon dernier recu_le ». Le curseur renvoyé est l'horloge SERVEUR de
 * l'instantané — le client le stocke tel quel, aucune horloge locale en jeu.
 */
export const GET: RequestHandler = (event) =>
	avecErreurs(async () => {
		const utilisateur = await exigerUtilisateur(event);
		const exploitationId = await exigerExploitationDe(utilisateur.id);
		const sql = sqlClient();

		const depuisBrut = event.url.searchParams.get('depuis');
		const depuis = depuisBrut ? new Date(depuisBrut) : new Date(0);
		if (Number.isNaN(depuis.getTime())) throw Erreurs.payloadInvalide('Curseur « depuis » invalide.');

		const [{ curseur }] = await sql`SELECT now() AS curseur`;
		const [parcelles, produitsLocaux, traitements, conflits] = await Promise.all([
			sql`SELECT * FROM parcelles
				WHERE exploitation_id = ${exploitationId} AND recu_le > ${depuis} AND recu_le <= ${curseur}`,
			sql`SELECT * FROM produits_locaux
				WHERE exploitation_id = ${exploitationId} AND recu_le > ${depuis} AND recu_le <= ${curseur}`,
			sql`SELECT * FROM traitements
				WHERE exploitation_id = ${exploitationId} AND recu_le > ${depuis} AND recu_le <= ${curseur}`,
			sql`SELECT c.id, c.entite_type, c.entite_id, c.type, c.detecte_le, c.consulte_le,
					r.donnees AS version_perdante, r.auteur_nom, r.modifie_le_client
				FROM conflits_sync c
				JOIN revisions r ON r.id = c.revision_perdante_id
				WHERE c.exploitation_id = ${exploitationId} AND c.detecte_le > ${depuis} AND c.detecte_le <= ${curseur}`
		]);

		return json({ curseur, parcelles, produitsLocaux, traitements, conflits });
	});
