/**
 * Campagnes culturales (doc 04 § 2.1) : 1er septembre N → 31 août N+1,
 * code affiché « 2026-2027 », id = année de début. Partagé par E-08
 * (sous-titre), E-15 (filtre) et E-16 (période « Campagne en cours »).
 */

export interface Campagne {
	/** Année de début : 2026 pour « 2026-2027 ». */
	id: number;
	/** Libellé affiché : « 2026-2027 ». */
	code: string;
	/** AAAA-MM-JJ inclus. */
	debut: string;
	/** AAAA-MM-JJ inclus. */
	fin: string;
}

function iso(a: number, m: number, j: number): string {
	return `${a}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
}

/** Campagne contenant une date (défaut : aujourd'hui). */
export function campagneDe(date: Date = new Date()): Campagne {
	const a = date.getFullYear();
	// Avant le 1er septembre, la campagne en cours a commencé l'automne précédent.
	const debut = date >= new Date(a, 8, 1) ? a : a - 1;
	return {
		id: debut,
		code: `${debut}-${debut + 1}`,
		debut: iso(debut, 9, 1),
		fin: iso(debut + 1, 8, 31)
	};
}

/** « Campagne 2026-2027 ». */
export function libelleCampagne(campagne: Campagne): string {
	return `Campagne ${campagne.code}`;
}

/**
 * Campagnes de la plus ancienne date donnée (AAAA-MM-JJ) à aujourd'hui,
 * de la plus récente à la plus ancienne. Sans date : la campagne courante seule.
 */
export function campagnesDepuis(dateMinIso: string | null | undefined): Campagne[] {
	const courante = campagneDe();
	if (!dateMinIso) return [courante];
	const debut = campagneDe(new Date(`${dateMinIso.slice(0, 10)}T12:00:00`));
	const liste: Campagne[] = [];
	for (let annee = courante.id; annee >= debut.id; annee--) {
		liste.push({
			id: annee,
			code: `${annee}-${annee + 1}`,
			debut: iso(annee, 9, 1),
			fin: iso(annee + 1, 8, 31)
		});
	}
	return liste;
}

/** Un traitement (date AAAA-MM-JJ) appartient-il à la campagne ? */
export function dansCampagne(dateIso: string, campagne: Campagne): boolean {
	const d = dateIso.slice(0, 10);
	return d >= campagne.debut && d <= campagne.fin;
}
