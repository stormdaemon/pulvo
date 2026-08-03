/**
 * Session applicative côté client. L'app s'ouvre SANS réseau si une session a
 * déjà été établie sur cet appareil : l'identité est mise en cache local et la
 * session serveur (90 j glissants) se revalide au premier passage réseau.
 */
import { ouvrirBaseLocale } from './db';
import { synchroniserRepliqueEphy } from './recherche-produit';

export interface UtilisateurSession {
	id: string;
	email: string;
	nomAffiche: string | null;
	emailVerifieLe: string | null;
}

export interface ExploitationSession {
	id: string;
	nom: string;
	formule: 'gratuit' | 'standard';
	siret: string | null;
	role: string;
	departement?: string | null;
	productionPrincipale?: string | null;
	/** Échéance de la formule courante (renouvellement ou fin), si connue. */
	formuleExpireLe?: string | null;
}

export const session = $state<{
	chargee: boolean;
	horsLigne: boolean;
	utilisateur: UtilisateurSession | null;
	exploitation: ExploitationSession | null;
}>({ chargee: false, horsLigne: false, utilisateur: null, exploitation: null });

const CLE_CACHE = 'session_cache';

export async function chargerSession(fetchFn: typeof fetch = fetch): Promise<void> {
	const db = ouvrirBaseLocale();
	try {
		const reponse = await fetchFn('/api/auth/moi');
		if (reponse.status === 401) {
			session.utilisateur = null;
			session.exploitation = null;
			await db.meta.delete(CLE_CACHE);
			session.chargee = true;
			return;
		}
		const { utilisateur } = await reponse.json();
		session.utilisateur = utilisateur;

		const reponseExploitation = await fetchFn('/api/exploitations/moi');
		session.exploitation = reponseExploitation.ok
			? (await reponseExploitation.json()).exploitation
			: null;

		await db.meta.put({
			cle: CLE_CACHE,
			valeur: JSON.stringify({ utilisateur: session.utilisateur, exploitation: session.exploitation })
		});
		session.horsLigne = false;
		// Réplique E-Phy : chargée après connexion (et au retour réseau, cf.
		// etat.svelte.ts) — la recherche produit est ensuite 100 % locale (E-10).
		void synchroniserRepliqueEphy(db);
		// Synchronisation déclenchée ICI et pas seulement à l'init du module :
		// après une déconnexion (purge IndexedDB) suivie d'une reconnexion en
		// navigation SPA, `initialiserEtat` ne rejoue pas — sans cet appel le
		// registre restait vide jusqu'au cycle des 15 minutes.
		const { lancerSynchronisation } = await import('./etat.svelte');
		void lancerSynchronisation();
	} catch {
		// Hors ligne : on repart du cache local — la saisie ne dépend jamais du réseau.
		const cache = await db.meta.get(CLE_CACHE);
		if (cache) {
			const donnees = JSON.parse(cache.valeur);
			session.utilisateur = donnees.utilisateur;
			session.exploitation = donnees.exploitation;
		}
		session.horsLigne = true;
	}
	session.chargee = true;
}

export async function rafraichirExploitation(fetchFn: typeof fetch = fetch) {
	try {
		const reponse = await fetchFn('/api/exploitations/moi');
		if (reponse.ok) session.exploitation = (await reponse.json()).exploitation;
	} catch {
		/* hors ligne : on garde le cache */
	}
}
