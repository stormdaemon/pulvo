/**
 * Limitation de débit (anti-force brute) — OWASP A07.
 *
 * Fenêtre glissante en mémoire : suffisant et adapté à une instance unique sur
 * un VPS (l'architecture retenue, doc 05). Si Pulvo passait un jour à plusieurs
 * instances, il faudrait déporter les compteurs dans PostgreSQL ou Redis — le
 * point d'entrée `verifierLimite()` resterait identique.
 *
 * Principes :
 * - la clé combine l'action et l'identifiant (IP, e-mail…) : bloquer une IP ne
 *   doit jamais bloquer les autres exploitants ;
 * - le message d'erreur ne révèle rien (ni existence de compte, ni compteur) ;
 * - purge périodique pour que la mémoire ne grossisse pas indéfiniment.
 */
import { ErreurMetier } from '$lib/server/erreurs';

interface Fenetre {
	horodatages: number[];
	/** Fin du blocage en cours (ms epoch), 0 si non bloqué. */
	bloqueJusqua: number;
}

const compteurs = new Map<string, Fenetre>();

export interface RegleLimite {
	/** Nombre de tentatives autorisées dans la fenêtre. */
	max: number;
	/** Durée de la fenêtre, en secondes. */
	fenetreSecondes: number;
	/** Blocage appliqué au dépassement, en secondes. */
	blocageSecondes: number;
}

/**
 * Règles par action. Volontairement strictes sur l'authentification (l'attaque
 * réelle la plus courante), tolérantes sur la synchronisation (un appareil qui
 * rattrape une semaine hors ligne envoie beaucoup de lots légitimes).
 */
export const REGLES = {
	connexion: { max: 10, fenetreSecondes: 300, blocageSecondes: 900 },
	inscription: { max: 5, fenetreSecondes: 3600, blocageSecondes: 3600 },
	mot_de_passe_oublie: { max: 5, fenetreSecondes: 3600, blocageSecondes: 3600 },
	verification_email: { max: 5, fenetreSecondes: 3600, blocageSecondes: 1800 },
	export: { max: 30, fenetreSecondes: 3600, blocageSecondes: 600 },
	sync: { max: 240, fenetreSecondes: 300, blocageSecondes: 300 },
	recherche: { max: 300, fenetreSecondes: 300, blocageSecondes: 120 },
	ephy: { max: 30, fenetreSecondes: 3600, blocageSecondes: 300 },
	lead_magnet: { max: 10, fenetreSecondes: 3600, blocageSecondes: 3600 },
	desabonnement: { max: 30, fenetreSecondes: 3600, blocageSecondes: 600 },
	invitation: { max: 20, fenetreSecondes: 3600, blocageSecondes: 1800 },
	suppression_compte: { max: 5, fenetreSecondes: 3600, blocageSecondes: 3600 }
} as const satisfies Record<string, RegleLimite>;

export type ActionLimitee = keyof typeof REGLES;

let dernierNettoyage = Date.now();
const INTERVALLE_NETTOYAGE_MS = 10 * 60 * 1000;

function nettoyer(maintenant: number) {
	if (maintenant - dernierNettoyage < INTERVALLE_NETTOYAGE_MS) return;
	dernierNettoyage = maintenant;
	for (const [cle, fenetre] of compteurs) {
		const recent = fenetre.horodatages.some((t) => maintenant - t < 3600_000);
		if (!recent && fenetre.bloqueJusqua < maintenant) compteurs.delete(cle);
	}
}

/**
 * Le limiteur est ACTIF par défaut (production). Il n'est désactivé que dans les
 * bancs de test, où des centaines de comptes sont créés depuis la même adresse :
 * - automatiquement sous Vitest ;
 * - via `PULVO_LIMITEUR=off` pour le serveur des tests end-to-end.
 * La logique elle-même reste testée directement (voir tests/limiteur.test.ts).
 */
function limiteurActif(): boolean {
	if (process.env.PULVO_LIMITEUR === 'off') return false;
	if (process.env.PULVO_LIMITEUR === 'on') return true;
	return !process.env.VITEST;
}

/**
 * Consomme une tentative. Lève une ErreurMetier 429 si la limite est dépassée.
 * `identifiant` : IP du client, e-mail visé, ou identifiant d'utilisateur.
 */
export function verifierLimite(action: ActionLimitee, identifiant: string): void {
	if (!limiteurActif()) return;
	const regle: RegleLimite = REGLES[action];
	const maintenant = Date.now();
	nettoyer(maintenant);

	const cle = `${action}:${identifiant}`;
	const fenetre = compteurs.get(cle) ?? { horodatages: [], bloqueJusqua: 0 };

	if (fenetre.bloqueJusqua > maintenant) {
		throw erreurTropDeTentatives(Math.ceil((fenetre.bloqueJusqua - maintenant) / 1000));
	}

	const debutFenetre = maintenant - regle.fenetreSecondes * 1000;
	fenetre.horodatages = fenetre.horodatages.filter((t) => t > debutFenetre);
	fenetre.horodatages.push(maintenant);

	if (fenetre.horodatages.length > regle.max) {
		fenetre.bloqueJusqua = maintenant + regle.blocageSecondes * 1000;
		fenetre.horodatages = [];
		compteurs.set(cle, fenetre);
		throw erreurTropDeTentatives(regle.blocageSecondes);
	}

	compteurs.set(cle, fenetre);
}

/**
 * Efface le compteur d'une action réussie : une connexion réussie ne doit pas
 * pénaliser l'utilisateur légitime qui s'est trompé deux fois avant.
 */
export function reinitialiserLimite(action: ActionLimitee, identifiant: string): void {
	compteurs.delete(`${action}:${identifiant}`);
}

function erreurTropDeTentatives(secondes: number): ErreurMetier {
	const minutes = Math.max(1, Math.ceil(secondes / 60));
	return new ErreurMetier(
		'trop_de_tentatives',
		`Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`,
		429
	);
}

/** Réservé aux tests : repart de compteurs vides. */
export function viderLimites(): void {
	compteurs.clear();
}

/**
 * IP du client. Derrière Caddy, l'adresse réelle arrive dans X-Forwarded-For ;
 * on ne prend que le PREMIER maillon (les suivants sont falsifiables par le
 * client). Repli sur l'adresse de socket si l'en-tête est absent.
 */
export function ipClient(requete: Request, adresseSocket?: string): string {
	const transmis = requete.headers.get('x-forwarded-for');
	if (transmis) {
		const premier = transmis.split(',')[0]?.trim();
		if (premier) return premier;
	}
	return requete.headers.get('x-real-ip') ?? adresseSocket ?? 'inconnu';
}
