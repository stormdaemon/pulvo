/**
 * Erreur métier typée : `code` stable pour l'API et les tests, `message` en
 * français prêt à afficher (les textes exacts viennent du doc 03).
 */
export type CodeErreur =
	| 'email_invalide'
	| 'email_deja_utilise'
	| 'mot_de_passe_trop_court'
	| 'identifiants_invalides'
	| 'jeton_invalide'
	| 'non_authentifie'
	| 'acces_refuse'
	| 'introuvable'
	| 'quota_parcelles'
	| 'parcelle_verrouillee'
	| 'formule_insuffisante'
	| 'campagne_inconnue'
	| 'email_non_verifie'
	| 'siret_manquant'
	| 'payload_invalide'
	| 'deja_abonne'
	| 'limite_utilisateurs'
	| 'invitation_deja_envoyee'
	| 'invitation_invalide'
	| 'trop_de_tentatives';

export class ErreurMetier extends Error {
	constructor(
		public readonly code: CodeErreur,
		message: string,
		public readonly statutHttp: number = 400
	) {
		super(message);
		this.name = 'ErreurMetier';
	}
}

export const Erreurs = {
	emailInvalide: () =>
		new ErreurMetier('email_invalide', 'Cette adresse e-mail ne semble pas valide.', 400),
	emailDejaUtilise: () =>
		new ErreurMetier(
			'email_deja_utilise',
			'Un compte existe déjà avec cette adresse. Essayez de vous connecter.',
			409
		),
	motDePasseTropCourt: () =>
		new ErreurMetier(
			'mot_de_passe_trop_court',
			'Votre mot de passe doit contenir au moins 8 caractères.',
			400
		),
	identifiantsInvalides: () =>
		new ErreurMetier('identifiants_invalides', 'E-mail ou mot de passe incorrect.', 401),
	jetonInvalide: () =>
		new ErreurMetier('jeton_invalide', 'Ce lien a expiré ou a déjà été utilisé.', 400),
	nonAuthentifie: () =>
		new ErreurMetier('non_authentifie', 'Connectez-vous pour continuer.', 401),
	accesRefuse: () => new ErreurMetier('acces_refuse', 'Accès refusé.', 403),
	introuvable: () => new ErreurMetier('introuvable', 'Élément introuvable.', 404),
	payloadInvalide: (detail?: string) =>
		new ErreurMetier('payload_invalide', detail ?? 'Requête invalide.', 400),
	limiteUtilisateurs: (detail?: string) =>
		new ErreurMetier(
			'limite_utilisateurs',
			detail ??
				'Pulvo Standard inclut 5 utilisateurs. Retirez un utilisateur inactif pour en inviter un nouveau.',
			409
		),
	invitationDejaEnvoyee: () =>
		new ErreurMetier(
			'invitation_deja_envoyee',
			'Une invitation est déjà en attente pour cette adresse.',
			409
		),
	invitationInvalide: () =>
		new ErreurMetier(
			'invitation_invalide',
			'Cette invitation a expiré, a déjà été utilisée ou ne vous est pas destinée.',
			400
		)
};
