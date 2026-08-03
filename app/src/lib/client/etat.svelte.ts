/**
 * État réactif global du client (runes Svelte 5) : connectivité, file d'attente,
 * toasts. Le succès de synchro est silencieux — on n'expose que l'attente et
 * l'anomalie (doc 06 § 1.5).
 */
import { ouvrirBaseLocale } from './db';
import { synchroniser, nbOperationsEnAttente } from './sync';
import { synchroniserRepliqueEphy } from './recherche-produit';

export const etatSync = $state({
	horsLigne: false,
	envoiEnCours: false,
	nbEnAttente: 0,
	nbConflitsNonConsultes: 0
});

/**
 * Signal de rafraîchissement du registre local. Incrémenté après chaque
 * synchronisation (et à la demande) : les écrans qui affichent le registre le
 * lisent dans un `$effect` pour se ré-interroger quand les données locales
 * changent — c'est ce qui fait disparaître le badge « En attente d'envoi » dès
 * que l'envoi a réussi, sans rechargement.
 */
export const signaux = $state({ registre: 0 });

export function invaliderRegistre() {
	signaux.registre += 1;
}

export interface Toast {
	message: string;
	type: 'succes' | 'erreur';
	action?: { libelle: string; fn: () => void };
}

export const toasts = $state<{ actuel: Toast | null }>({ actuel: null });

let minuterieToast: ReturnType<typeof setTimeout> | undefined;

/** Un seul toast à la fois : 2 s (succès), 5 s (avec action) — doc 06 § 3.8. */
export function afficherToast(
	message: string,
	type: 'succes' | 'erreur' = 'succes',
	action?: Toast['action']
) {
	clearTimeout(minuterieToast);
	toasts.actuel = { message, type, action };
	minuterieToast = setTimeout(() => (toasts.actuel = null), action ? 5000 : 2000);
}

export async function rafraichirCompteurs() {
	const db = ouvrirBaseLocale();
	etatSync.nbEnAttente = await nbOperationsEnAttente(db);
	etatSync.nbConflitsNonConsultes = await db.conflits.filter((c) => !c.consulte_le).count();
}

/** Synchronisation déclenchée : retour réseau, ouverture, cycle 15 min (E-12). */
export async function lancerSynchronisation() {
	if (etatSync.horsLigne || etatSync.envoiEnCours) return;
	etatSync.envoiEnCours = true;
	try {
		const db = ouvrirBaseLocale();
		await synchroniser(db);
	} finally {
		etatSync.envoiEnCours = false;
		await rafraichirCompteurs();
		// Les listes affichées se ré-interrogent : badges d'attente à jour,
		// conflits rapatriés visibles, etc.
		invaliderRegistre();
	}
}

let initialise = false;

/** À appeler une fois au montage du layout applicatif. */
export function initialiserEtatClient() {
	if (initialise || typeof window === 'undefined') return;
	initialise = true;

	etatSync.horsLigne = !navigator.onLine;
	window.addEventListener('online', () => {
		etatSync.horsLigne = false;
		void lancerSynchronisation();
		// Retour réseau : la réplique E-Phy se rafraîchit aussi (anti-rebond 24 h).
		void synchroniserRepliqueEphy(ouvrirBaseLocale());
	});
	window.addEventListener('offline', () => {
		etatSync.horsLigne = true;
	});
	// cycle de fond : toutes les 15 minutes (E-12)
	setInterval(() => void lancerSynchronisation(), 15 * 60 * 1000);
	void rafraichirCompteurs();
	void lancerSynchronisation();
}
