/**
 * Gestion des membres et invitations d'une exploitation (E-22).
 *
 * Règles structurantes (doc 04 § 3.3-3.4) :
 * - un seul rôle porteur (`proprietaire`) : il invite, révoque et retire ;
 * - le retrait est TOUJOURS soft (`retire_le`) — « les traitements qu'il a saisis
 *   restent dans le registre, à son nom » : jamais de DELETE ici ;
 * - la limite « 1 utilisateur en gratuit / 5 en Standard » est un contrôle
 *   applicatif à l'invitation (membres actifs + invitations en attente) ;
 * - le jeton d'invitation est haché comme tout secret transitant par e-mail ;
 *   l'index partiel unique `invitations_une_active` interdit les doubles
 *   invitations en attente vers la même adresse (double-clic).
 */
import { sqlClient } from '$lib/server/db/client';
import { Erreurs } from '$lib/server/erreurs';
import { genererJeton, hacherJeton } from '$lib/server/auth/jetons';
import { envoyerEmail, urlApp } from '$lib/server/email/mailer';
import { verifierMembre } from './acces';

const DUREE_INVITATION_JOURS = 7;
const LIMITE_UTILISATEURS = { gratuit: 1, standard: 5 } as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normaliserEmail(email: string): string {
	return email.trim().toLowerCase();
}

/** Charge le contexte et exige le rôle propriétaire (seul habilité — E-22). */
async function exigerProprietaire(utilisateurId: string, exploitationId: string) {
	const contexte = await verifierMembre(utilisateurId, exploitationId);
	if (contexte.role !== 'proprietaire') throw Erreurs.accesRefuse();
	return contexte;
}

export async function inviterMembre(
	utilisateurId: string,
	exploitationId: string,
	emailBrut: string
) {
	const contexte = await exigerProprietaire(utilisateurId, exploitationId);
	const email = normaliserEmail(emailBrut);
	if (!EMAIL_REGEX.test(email)) throw Erreurs.emailInvalide();

	// Limite = membres actifs + invitations en attente (le propriétaire compte).
	const [{ occupes }] = await sqlClient()`
		SELECT (
			(SELECT count(*) FROM membres_exploitation
				WHERE exploitation_id = ${exploitationId} AND retire_le IS NULL)
			+ (SELECT count(*) FROM invitations
				WHERE exploitation_id = ${exploitationId} AND statut = 'envoyee')
		)::int AS occupes`;
	const limite = LIMITE_UTILISATEURS[contexte.formule];
	if (occupes >= limite) {
		throw Erreurs.limiteUtilisateurs(
			contexte.formule === 'gratuit'
				? 'La formule gratuite n’autorise qu’un seul utilisateur. Passez à Pulvo Standard pour inviter votre équipe.'
				: undefined
		);
	}

	const jeton = genererJeton();
	let invitationId: string;
	try {
		const [ligne] = await sqlClient()`
			INSERT INTO invitations (exploitation_id, email, invite_par, jeton_hash, expire_le)
			VALUES (${exploitationId}, ${email}, ${utilisateurId}, ${hacherJeton(jeton)},
				now() + make_interval(days => ${DUREE_INVITATION_JOURS}))
			RETURNING id`;
		invitationId = ligne.id as string;
	} catch (e: unknown) {
		if ((e as { code?: string }).code === '23505') throw Erreurs.invitationDejaEnvoyee();
		throw e;
	}

	const [expl] = await sqlClient()`
		SELECT nom FROM exploitations WHERE id = ${exploitationId}`;
	const lien = `${urlApp()}/invitation?jeton=${jeton}`;
	await envoyerEmail({
		destinataire: email,
		sujet: `Invitation à rejoindre ${expl?.nom ?? 'une exploitation'} sur Pulvo`,
		corps:
			`Vous avez été invité·e à saisir des traitements pour « ${expl?.nom ?? ''} » sur Pulvo.\n\n` +
			`Pour accepter, connectez-vous (ou créez votre compte) puis ouvrez ce lien :\n${lien}\n\n` +
			`Ce lien est valable 7 jours.`
	});

	return { invitationId, jeton };
}

export async function accepterInvitation(utilisateurId: string, jeton: string, nomAffiche?: string) {
	const nom = nomAffiche?.trim();
	return sqlClient().begin(async (tx) => {
		// L'acceptation lie le compte CONNECTÉ : l'e-mail du jeton doit être le sien.
		const [invitation] = await tx`
			SELECT i.id, i.exploitation_id, i.email
			FROM invitations i
			JOIN utilisateurs u ON u.id = ${utilisateurId} AND u.supprime_le IS NULL
			WHERE i.jeton_hash = ${hacherJeton(jeton)}
				AND i.statut = 'envoyee'
				AND i.expire_le > now()
				AND lower(i.email) = lower(u.email)`;
		if (!invitation) throw Erreurs.invitationInvalide();

		// Le membre peut avoir été retiré puis ré-invité : on réactive sans dupliquer.
		await tx`
			INSERT INTO membres_exploitation (exploitation_id, utilisateur_id, role)
			VALUES (${invitation.exploitation_id}, ${utilisateurId}, 'membre')
			ON CONFLICT (exploitation_id, utilisateur_id)
			DO UPDATE SET retire_le = NULL, rejoint_le = now()`;

		if (nom) {
			await tx`
				UPDATE utilisateurs SET nom_affiche = ${nom}, modifie_le = now()
				WHERE id = ${utilisateurId}`;
		}

		await tx`UPDATE invitations SET statut = 'acceptee' WHERE id = ${invitation.id}`;
		return { exploitationId: invitation.exploitation_id as string };
	});
}

export async function revoquerInvitation(utilisateurId: string, invitationId: string) {
	const [invitation] = await sqlClient()`
		SELECT exploitation_id FROM invitations
		WHERE id = ${invitationId} AND statut = 'envoyee'`;
	if (!invitation) throw Erreurs.introuvable();
	await exigerProprietaire(utilisateurId, invitation.exploitation_id as string);
	await sqlClient()`
		UPDATE invitations SET statut = 'revoquee'
		WHERE id = ${invitationId} AND statut = 'envoyee'`;
}

export async function retirerMembre(
	utilisateurId: string,
	exploitationId: string,
	membreId: string
) {
	await exigerProprietaire(utilisateurId, exploitationId);
	// Le propriétaire ne se retire pas lui-même (il porte l'abonnement et la
	// suppression du compte — E-22, E-26).
	const [membre] = await sqlClient()`
		SELECT role FROM membres_exploitation
		WHERE exploitation_id = ${exploitationId} AND utilisateur_id = ${membreId}
			AND retire_le IS NULL`;
	if (!membre || membre.role === 'proprietaire') throw Erreurs.accesRefuse();

	// Soft : jamais de DELETE — « les traitements qu'il a saisis restent ».
	await sqlClient()`
		UPDATE membres_exploitation SET retire_le = now()
		WHERE exploitation_id = ${exploitationId} AND utilisateur_id = ${membreId}
			AND retire_le IS NULL`;
}

export async function listerMembresEtInvitations(utilisateurId: string, exploitationId: string) {
	await verifierMembre(utilisateurId, exploitationId);
	const membres = await sqlClient()`
		SELECT m.utilisateur_id, m.role, m.rejoint_le,
			u.email, u.nom_affiche
		FROM membres_exploitation m
		JOIN utilisateurs u ON u.id = m.utilisateur_id
		WHERE m.exploitation_id = ${exploitationId} AND m.retire_le IS NULL
		ORDER BY m.role = 'proprietaire' DESC, m.rejoint_le`;
	const invitations = await sqlClient()`
		SELECT id, email, cree_le, expire_le
		FROM invitations
		WHERE exploitation_id = ${exploitationId} AND statut = 'envoyee'
		ORDER BY cree_le`;
	return {
		membres: membres.map((m) => ({
			utilisateurId: m.utilisateur_id as string,
			role: m.role as 'proprietaire' | 'membre',
			email: m.email as string,
			nomAffiche: m.nom_affiche as string | null,
			rejointLe: m.rejoint_le as string
		})),
		invitations: invitations.map((i) => ({
			id: i.id as string,
			email: i.email as string,
			creeLe: i.cree_le as string,
			expireLe: i.expire_le as string
		}))
	};
}
