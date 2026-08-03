/**
 * Travaux périodiques exécutés DANS le processus applicatif.
 *
 * Pourquoi pas un conteneur cron : l'image de production est élaguée
 * (`npm prune --omit=dev`), donc sans `tsx` pour exécuter un script TypeScript.
 * Les tâches vivent ici, dans du code déjà compilé par le build — moins de
 * pièces mobiles, rien à réinstaller, et l'architecture reste « un VPS, une
 * instance » (doc 05).
 *
 * Trois tâches quotidiennes (≈ 04 h 30, heure creuse) :
 * 1. échéances d'abonnement (expiration → downgrade, doc 04 § 6.1) ;
 * 2. rafraîchissement du catalogue E-Phy + rapprochement des produits manuels ;
 * 3. newsletter hebdomadaire aux comptes gratuits (opt-out, 40/jour max).
 *
 * Garde-fous : jamais deux exécutions simultanées, une erreur est journalisée
 * sans jamais faire tomber le serveur web.
 */
import { sqlClient } from './db/client';
import { executerJobEcheance } from './stripe/service';
import { rafraichirEphy } from './ephy/telechargement';
import { executerEnvoiNewsletter } from './newsletter/service';

const HEURE_CIBLE = 4;
const MINUTE_CIBLE = 30;
/** Contrôle toutes les 15 min si le créneau quotidien est passé. */
const PERIODE_CONTROLE_MS = 15 * 60 * 1000;
/** Délai avant l'import initial du catalogue, pour ne pas gêner le démarrage. */
const DELAI_AMORCAGE_MS = 20 * 1000;

let demarre = false;
let enCours = false;
let dernierJourExecute: string | null = null;

function jourCourant(): string {
	// Jour civil local du serveur (UTC en conteneur) : la précision horaire
	// n'a aucune importance pour ces tâches, seul « une fois par jour » compte.
	return new Date().toISOString().slice(0, 10);
}

/** Exécute les tâches quotidiennes. Exporté pour pouvoir être déclenché à la main. */
export async function executerTachesQuotidiennes(): Promise<void> {
	if (enCours) return;
	enCours = true;
	const debut = Date.now();
	try {
		try {
			const { nbExpirations } = await executerJobEcheance();
			console.log(`[jobs] échéances traitées : ${nbExpirations}`);
		} catch (e) {
			console.error('[jobs] échéances : échec', e);
		}

		try {
			const r = await rafraichirEphy();
			console.log(
				`[jobs] E-Phy : ${r.statut}${r.inchange ? ' (inchangé)' : ''} — ` +
					`${r.nbProduits ?? 0} produits, ${r.nbUsages ?? 0} usages, ${r.nbRapproches} rapprochés`
			);
		} catch (e) {
			// Une panne de data.gouv.fr ne doit jamais dégrader le service : le
			// miroir précédent reste servi.
			console.error('[jobs] E-Phy : échec du rafraîchissement', e);
		}

		try {
			const { semaine, envoyes, echecs } = await executerEnvoiNewsletter();
			console.log(`[jobs] newsletter ${semaine} : ${envoyes} envoyée(s), ${echecs} échec(s)`);
		} catch (e) {
			// La newsletter ne doit jamais dégrader le service : échec loggé,
			// la tournée reprendra au prochain cycle quotidien.
			console.error('[jobs] newsletter : échec de la tournée', e);
		}
	} finally {
		enCours = false;
		console.log(`[jobs] terminé en ${Math.round((Date.now() - debut) / 1000)} s`);
	}
}

/**
 * Démarre la boucle de planification. Idempotent.
 * Désactivable par `PULVO_JOBS=off` (tests, développement, seconde instance).
 */
export function demarrerPlanificateur(): void {
	if (demarre) return;
	if (process.env.PULVO_JOBS === 'off') return;
	if (process.env.VITEST) return;
	demarre = true;

	const verifier = () => {
		const maintenant = new Date();
		const jour = jourCourant();
		if (dernierJourExecute === jour) return;
		const apresCreneau =
			maintenant.getHours() > HEURE_CIBLE ||
			(maintenant.getHours() === HEURE_CIBLE && maintenant.getMinutes() >= MINUTE_CIBLE);
		if (!apresCreneau) return;
		dernierJourExecute = jour;
		void executerTachesQuotidiennes();
	};

	// Au démarrage, on considère la journée en cours déjà servie : redémarrer le
	// serveur ne doit pas relancer un import complet à chaque déploiement.
	dernierJourExecute = jourCourant();
	setInterval(verifier, PERIODE_CONTROLE_MS).unref?.();
	console.log('[jobs] planificateur démarré (quotidien ~04 h 30).');

	// Amorçage : sur une installation neuve, le catalogue produits est vide et la
	// recherche E-10 ne renverrait rien. On le remplit sans attendre 04 h 30 —
	// mais après un court délai : l'import (13 Mo de CSV, 15 000 insertions)
	// monopolise le processus, et le serveur doit d'abord répondre aux visiteurs.
	setTimeout(() => void amorcerCatalogueSiVide(), DELAI_AMORCAGE_MS).unref?.();
}

/** Premier remplissage du miroir E-Phy si la base n'en contient aucun produit. */
async function amorcerCatalogueSiVide(): Promise<void> {
	try {
		const [{ n }] = await sqlClient()`SELECT count(*)::int AS n FROM ephy_produits`;
		if (Number(n) > 0) return;
		console.log('[jobs] catalogue E-Phy vide : import initial en cours…');
		const r = await rafraichirEphy();
		console.log(`[jobs] import initial E-Phy : ${r.statut} — ${r.nbProduits ?? 0} produits.`);
	} catch (e) {
		// Sans catalogue, la saisie manuelle de produit reste disponible (E-10) :
		// l'application démarre normalement, le prochain cycle réessaiera.
		console.error("[jobs] import initial E-Phy impossible (réessai au prochain cycle)", e);
	}
}
