/**
 * Suppression de compte RGPD (E-26) — la SEULE suppression physique du système.
 *
 * Deux temps (protection contre la suppression par un tiers ayant accès au
 * téléphone, doc 03 E-26 § 2-3) :
 * 1. `demanderSuppression` : émet un jeton `suppression_compte` valable 24 h et
 *    envoie l'e-mail de confirmation finale ;
 * 2. `confirmerSuppression` : le clic sur le lien déclenche la purge en une
 *    transaction. Si l'utilisateur est PROPRIÉTAIRE, on `DELETE FROM exploitations`
 *    (les `ON DELETE CASCADE` de toutes les tables tenant font le reste) puis
 *    `DELETE FROM utilisateurs`. S'il est simple MEMBRE, seul son compte part :
 *    `auteur_id` des traitements d'autrui passe à NULL (FK `ON DELETE SET NULL`),
 *    l'instantané `auteur_nom` subsiste — le registre d'autrui reste intègre.
 *
 * La table `suppressions_rgpd` est une preuve SANS donnée personnelle : le hash
 * de l'e-mail est salé avec AUTH_SECRET.
 */
import { createHash } from 'node:crypto';
import { sqlClient } from '$lib/server/db/client';
import { Erreurs } from '$lib/server/erreurs';
import { genererJeton, hacherJeton } from '$lib/server/auth/jetons';
import { envoyerEmail } from '$lib/server/email/mailer';

const DUREE_SUPPRESSION_H = 24;
const PURGE_SAUVEGARDES_JOURS = 90;

/** SHA-256 salé (AUTH_SECRET) : preuve d'une suppression sans stocker l'e-mail. */
export function hacherEmailRgpd(email: string): string {
	const sel = process.env.AUTH_SECRET ?? '';
	return createHash('sha256').update(`${sel}:${email.trim().toLowerCase()}`).digest('hex');
}

export async function demanderSuppression(utilisateurId: string): Promise<string> {
	const [u] = await sqlClient()`
		SELECT email FROM utilisateurs WHERE id = ${utilisateurId} AND supprime_le IS NULL`;
	if (!u) throw Erreurs.introuvable();

	const jeton = genererJeton();
	await sqlClient()`
		INSERT INTO jetons_action (utilisateur_id, type, jeton_hash, expire_le)
		VALUES (${utilisateurId}, 'suppression_compte', ${hacherJeton(jeton)},
			now() + make_interval(hours => ${DUREE_SUPPRESSION_H}))`;

	await envoyerEmail({
		destinataire: u.email as string,
		sujet: 'Confirmez la suppression de votre compte Pulvo',
		corps:
			`Vous avez demandé la suppression définitive de votre compte Pulvo.\n\n` +
			`Cette action est irréversible. Pour la confirmer, ouvrez ce lien dans les 24 heures.\n\n` +
			`Rappel : la réglementation vous impose de conserver votre registre phytosanitaire ` +
			`(au moins 3 ans). Téléchargez vos données avant de confirmer si ce n'est pas déjà fait.`
	});

	return jeton;
}

export interface ResultatSuppression {
	proprietaire: boolean;
	exploitationsSupprimees: number;
	abonnementsRembourses: number;
}

export async function confirmerSuppression(jeton: string): Promise<ResultatSuppression> {
	return sqlClient().begin(async (tx) => {
		// Consomme le jeton (usage unique, non expiré) et récupère la date de demande.
		const [jetonLigne] = await tx`
			UPDATE jetons_action SET utilise_le = now()
			WHERE jeton_hash = ${hacherJeton(jeton)}
				AND type = 'suppression_compte'
				AND expire_le > now()
				AND utilise_le IS NULL
			RETURNING utilisateur_id, cree_le AS demandee_le`;
		if (!jetonLigne) throw Erreurs.jetonInvalide();

		const utilisateurId = jetonLigne.utilisateur_id as string;
		const [u] = await tx`SELECT email FROM utilisateurs WHERE id = ${utilisateurId}`;
		if (!u) throw Erreurs.introuvable();
		const emailHash = hacherEmailRgpd(u.email as string);

		// Exploitations dont il est propriétaire : purge cascade complète.
		const possedees = await tx`
			SELECT exploitation_id FROM membres_exploitation
			WHERE utilisateur_id = ${utilisateurId} AND role = 'proprietaire'`;

		let abonnementsRembourses = 0;
		for (const { exploitation_id } of possedees) {
			// Marque l'abonnement vivant remboursé AVANT la purge. Le remboursement
			// Stripe prorata réel est un TODO opérationnel : aucun appel Stripe ici,
			// ce marquage est le point de départ du traitement hors ligne.
			const rembourses = await tx`
				UPDATE abonnements SET statut = 'remboursee_rgpd', modifie_le = now()
				WHERE exploitation_id = ${exploitation_id}
					AND statut IN ('actif', 'en_grace', 'resiliation_programmee')
				RETURNING id`;
			abonnementsRembourses += rembourses.length;

			// La seule suppression physique du système : le CASCADE vide le tenant.
			await tx`DELETE FROM exploitations WHERE id = ${exploitation_id}`;
		}

		// Purge du compte : cascade sessions/jetons/appareils et retire l'utilisateur
		// des exploitations d'autrui (auteur_id → NULL, auteur_nom conservé).
		await tx`DELETE FROM utilisateurs WHERE id = ${utilisateurId}`;

		await tx`
			INSERT INTO suppressions_rgpd (email_hash, demandee_le, confirmee_le, purgee_le,
				purge_sauvegardes_prevue_le)
			VALUES (${emailHash}, ${jetonLigne.demandee_le}, now(), now(),
				(now() + make_interval(days => ${PURGE_SAUVEGARDES_JOURS}))::date)`;

		return {
			proprietaire: possedees.length > 0,
			exploitationsSupprimees: possedees.length,
			abonnementsRembourses
		};
	});
}
