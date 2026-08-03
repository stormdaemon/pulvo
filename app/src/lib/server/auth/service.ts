/**
 * Auth e-mail + mot de passe sur les tables du doc 04 (§ 3.1, 3.5, 3.6).
 * - argon2id pour les mots de passe, SHA-256 pour les jetons (opaques, 256 bits) ;
 * - sessions en base, longues (90 j) et glissantes : une session expirée ne bloque
 *   jamais la saisie locale, uniquement la synchro (doc 04 § 3.5) ;
 * - les fonctions « demander… » RETOURNENT le jeton en clair : l'envoi d'e-mail est
 *   la responsabilité de l'appelant (endpoint), jamais du service.
 */
import { hash as argonHash, verify as argonVerify } from '@node-rs/argon2';
import { sqlClient } from '$lib/server/db/client';
import { ErreurMetier, Erreurs } from '$lib/server/erreurs';
import { genererJeton, hacherJeton } from './jetons';

const DUREE_SESSION_JOURS = 90;
const DUREE_VERIFICATION_EMAIL_H = 48;
const DUREE_REINITIALISATION_MDP_H = 2;

// Paramètres argon2id (recommandations OWASP, adaptés à un petit VPS)
const PARAMS_ARGON2 = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

// Anti-énumération : hash de repli vérifié quand le compte n'existe pas, pour
// garder un coût de calcul comparable dans les deux branches (voir connecter).
const HASH_FACTICE =
	'$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

export interface UtilisateurPublic {
	id: string;
	email: string;
	nomAffiche: string | null;
	emailVerifieLe: string | null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normaliserEmail(email: string): string {
	return email.trim().toLowerCase();
}

function versPublic(u: {
	id: string;
	email: string;
	nom_affiche: string | null;
	email_verifie_le: string | null;
}): UtilisateurPublic {
	return {
		id: u.id,
		email: u.email,
		nomAffiche: u.nom_affiche,
		emailVerifieLe: u.email_verifie_le
	};
}

async function ouvrirSession(utilisateurId: string, appareilId?: string) {
	const jeton = genererJeton();
	await sqlClient()`
		INSERT INTO sessions (utilisateur_id, appareil_id, jeton_hash, expire_le)
		VALUES (${utilisateurId}, ${appareilId ?? null}, ${hacherJeton(jeton)},
			now() + make_interval(days => ${DUREE_SESSION_JOURS}))`;
	return jeton;
}

// ---------------------------------------------------------------------------
// Inscription / connexion
// ---------------------------------------------------------------------------

export async function inscrire(entree: { email: string; motDePasse: string; appareilId?: string }) {
	const email = normaliserEmail(entree.email);
	if (!EMAIL_REGEX.test(email)) throw Erreurs.emailInvalide();
	if (entree.motDePasse.length < 8) throw Erreurs.motDePasseTropCourt();

	const hash = await argonHash(entree.motDePasse, PARAMS_ARGON2);
	let lignes;
	try {
		lignes = await sqlClient()`
			INSERT INTO utilisateurs (email, mot_de_passe_hash)
			VALUES (${email}, ${hash})
			RETURNING id, email, nom_affiche, email_verifie_le`;
	} catch (e: unknown) {
		if ((e as { code?: string }).code === '23505') throw Erreurs.emailDejaUtilise();
		throw e;
	}
	const utilisateur = versPublic(lignes[0] as never);
	const jetonSession = await ouvrirSession(utilisateur.id, entree.appareilId);
	return { utilisateur, jetonSession };
}

export async function connecter(entree: { email: string; motDePasse: string; appareilId?: string }) {
	const email = normaliserEmail(entree.email);
	const [u] = await sqlClient()`
		SELECT id, email, nom_affiche, email_verifie_le, mot_de_passe_hash, supprime_le
		FROM utilisateurs WHERE email = ${email}`;

	// Anti-énumération : même erreur (et coût de calcul comparable) que l'utilisateur
	// existe ou non — on vérifie toujours un hash.
	const hashAVerifier = u && !u.supprime_le ? u.mot_de_passe_hash : HASH_FACTICE;
	const valide = await argonVerify(hashAVerifier, entree.motDePasse).catch(() => false);
	if (!u || u.supprime_le || !valide) throw Erreurs.identifiantsInvalides();

	const jetonSession = await ouvrirSession(u.id, entree.appareilId);
	return { utilisateur: versPublic(u as never), jetonSession };
}

/**
 * Revérifie le mot de passe d'un utilisateur authentifié (confirmation forte,
 * E-26 : demande de suppression de compte). Même discrétion qu'à la connexion :
 * l'échec lève une erreur générique et on vérifie toujours un hash.
 */
export async function verifierMotDePasse(
	utilisateurId: string,
	motDePasse: string
): Promise<void> {
	const [u] = await sqlClient()`
		SELECT mot_de_passe_hash FROM utilisateurs
		WHERE id = ${utilisateurId} AND supprime_le IS NULL`;
	const valide = await argonVerify(u?.mot_de_passe_hash ?? HASH_FACTICE, motDePasse).catch(
		() => false
	);
	if (!u || !valide) {
		throw new ErreurMetier('identifiants_invalides', 'Mot de passe incorrect.', 401);
	}
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export async function validerSession(jeton: string) {
	const lignes = await sqlClient()`
		UPDATE sessions s SET
			derniere_activite_le = now(),
			expire_le = now() + make_interval(days => ${DUREE_SESSION_JOURS})
		FROM utilisateurs u
		WHERE s.jeton_hash = ${hacherJeton(jeton)}
			AND s.expire_le > now()
			AND s.revoquee_le IS NULL
			AND u.id = s.utilisateur_id
			AND u.supprime_le IS NULL
		RETURNING s.id AS session_id, s.appareil_id,
			u.id, u.email, u.nom_affiche, u.email_verifie_le`;
	if (lignes.length === 0) return null;
	const l = lignes[0];
	return {
		sessionId: l.session_id as string,
		appareilId: l.appareil_id as string | null,
		utilisateur: versPublic(l as never)
	};
}

export async function revoquerSession(jeton: string) {
	await sqlClient()`
		UPDATE sessions SET revoquee_le = now()
		WHERE jeton_hash = ${hacherJeton(jeton)} AND revoquee_le IS NULL`;
}

export async function revoquerToutesLesSessions(utilisateurId: string) {
	await sqlClient()`
		UPDATE sessions SET revoquee_le = now()
		WHERE utilisateur_id = ${utilisateurId} AND revoquee_le IS NULL`;
}

// ---------------------------------------------------------------------------
// Jetons d'action (vérification e-mail, réinitialisation…) — doc 04 § 3.6
// ---------------------------------------------------------------------------

async function emettreJetonAction(utilisateurId: string, type: string, dureeHeures: number) {
	const jeton = genererJeton();
	await sqlClient()`
		INSERT INTO jetons_action (utilisateur_id, type, jeton_hash, expire_le)
		VALUES (${utilisateurId}, ${type}, ${hacherJeton(jeton)},
			now() + make_interval(hours => ${dureeHeures}))`;
	return jeton;
}

/** Consomme un jeton (usage unique, non expiré) et renvoie son utilisateur. */
async function consommerJetonAction(jeton: string, type: string) {
	const lignes = await sqlClient()`
		UPDATE jetons_action SET utilise_le = now()
		WHERE jeton_hash = ${hacherJeton(jeton)}
			AND type = ${type}
			AND expire_le > now()
			AND utilise_le IS NULL
		RETURNING utilisateur_id, donnees`;
	if (lignes.length === 0) throw Erreurs.jetonInvalide();
	return lignes[0];
}

// ---------------------------------------------------------------------------
// Vérification d'e-mail (E-03)
// ---------------------------------------------------------------------------

export async function demanderVerificationEmail(utilisateurId: string) {
	return emettreJetonAction(utilisateurId, 'verification_email', DUREE_VERIFICATION_EMAIL_H);
}

export async function confirmerEmail(jeton: string) {
	const { utilisateur_id } = await consommerJetonAction(jeton, 'verification_email');
	await sqlClient()`
		UPDATE utilisateurs SET email_verifie_le = now(), modifie_le = now()
		WHERE id = ${utilisateur_id} AND email_verifie_le IS NULL`;
}

// ---------------------------------------------------------------------------
// Mot de passe oublié (E-02 sad path)
// ---------------------------------------------------------------------------

/** Renvoie null si l'e-mail est inconnu : l'endpoint répond 200 quoi qu'il arrive. */
export async function demanderReinitialisationMdp(email: string) {
	const [u] = await sqlClient()`
		SELECT id FROM utilisateurs
		WHERE email = ${normaliserEmail(email)} AND supprime_le IS NULL`;
	if (!u) return null;
	return emettreJetonAction(u.id, 'reinitialisation_mdp', DUREE_REINITIALISATION_MDP_H);
}

export async function reinitialiserMdp(jeton: string, nouveauMotDePasse: string) {
	if (nouveauMotDePasse.length < 8) throw Erreurs.motDePasseTropCourt();
	const { utilisateur_id } = await consommerJetonAction(jeton, 'reinitialisation_mdp');
	const hash = await argonHash(nouveauMotDePasse, PARAMS_ARGON2);
	await sqlClient()`
		UPDATE utilisateurs SET mot_de_passe_hash = ${hash}, modifie_le = now()
		WHERE id = ${utilisateur_id}`;
	// Un mot de passe réinitialisé révoque toutes les sessions existantes.
	await revoquerToutesLesSessions(utilisateur_id as string);
}
