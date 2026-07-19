import { sqlClient } from '$lib/server/db/client';
import { Erreurs } from '$lib/server/erreurs';

export interface ContexteMembre {
	exploitationId: string;
	role: 'proprietaire' | 'membre';
	formule: 'gratuit' | 'standard';
	utilisateur: { id: string; email: string; nomAffiche: string | null };
}

/**
 * Vérifie que l'utilisateur est membre actif de l'exploitation.
 * Toute lecture/écriture du registre passe par ici (la RLS est la ceinture,
 * ce contrôle est le pantalon — doc 04 § 13.2).
 */
export async function verifierMembre(
	utilisateurId: string,
	exploitationId: string
): Promise<ContexteMembre> {
	const [ligne] = await sqlClient()`
		SELECT m.role, e.formule, u.id, u.email, u.nom_affiche
		FROM membres_exploitation m
		JOIN exploitations e ON e.id = m.exploitation_id AND e.supprime_le IS NULL
		JOIN utilisateurs u ON u.id = m.utilisateur_id AND u.supprime_le IS NULL
		WHERE m.exploitation_id = ${exploitationId}
			AND m.utilisateur_id = ${utilisateurId}
			AND m.retire_le IS NULL`;
	if (!ligne) throw Erreurs.accesRefuse();
	return {
		exploitationId,
		role: ligne.role,
		formule: ligne.formule,
		utilisateur: { id: ligne.id, email: ligne.email, nomAffiche: ligne.nom_affiche }
	};
}

/**
 * Résout l'exploitation active de l'utilisateur (V1 : une seule par compte)
 * pour les flux qui ne portent pas d'`exploitationId` dans l'URL (sync, conflits).
 * 403 si l'utilisateur n'est membre actif d'aucune exploitation vivante.
 */
export async function exigerExploitationDe(utilisateurId: string): Promise<string> {
	const [ligne] = await sqlClient()`
		SELECT e.id AS exploitation_id
		FROM membres_exploitation m
		JOIN exploitations e ON e.id = m.exploitation_id AND e.supprime_le IS NULL
		WHERE m.utilisateur_id = ${utilisateurId} AND m.retire_le IS NULL`;
	if (!ligne) throw Erreurs.accesRefuse();
	return ligne.exploitation_id as string;
}

/** Nom affiché dans le registre : nom choisi, sinon partie locale de l'e-mail. */
export function nomAuteur(utilisateur: { email: string; nomAffiche: string | null }): string {
	return utilisateur.nomAffiche ?? utilisateur.email.split('@')[0];
}

/** Campagne dont les bornes contiennent la date du jour. */
export async function campagneCourante(): Promise<number | null> {
	const [c] = await sqlClient()`
		SELECT id FROM campagnes WHERE current_date BETWEEN date_debut AND date_fin`;
	return c?.id ?? null;
}
