/**
 * État local de la résiliation (E-23/E-24). Après « Confirmer la résiliation »,
 * l'exploitation reste `standard` jusqu'à l'échéance : c'est ici qu'on retient
 * que le renouvellement est résilié, pour afficher l'état exact et le bouton
 * « Me réabonner ». La réponse du serveur (dateFin) fait foi.
 */

const cleStockage = (exploitationId: string) => `pulvo_resiliation_${exploitationId}`;

export interface ResiliationLocale {
	dateFin: string;
	notifieeLe: string;
}

/** Résiliation programmée connue de cet appareil (null sinon). */
export function lireResiliationLocale(exploitationId: string): ResiliationLocale | null {
	try {
		const brut = localStorage.getItem(cleStockage(exploitationId));
		if (!brut) return null;
		const donnees = JSON.parse(brut) as ResiliationLocale;
		return donnees?.dateFin ? donnees : null;
	} catch {
		return null;
	}
}

export function noterResiliationLocale(exploitationId: string, dateFin: string): void {
	try {
		localStorage.setItem(
			cleStockage(exploitationId),
			JSON.stringify({ dateFin, notifieeLe: new Date().toISOString() } satisfies ResiliationLocale)
		);
	} catch {
		/* stockage indisponible : l'état serveur restera la référence au prochain passage */
	}
}

export function effacerResiliationLocale(exploitationId: string): void {
	try {
		localStorage.removeItem(cleStockage(exploitationId));
	} catch {
		/* idem */
	}
}
