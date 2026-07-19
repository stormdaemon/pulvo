/**
 * Formatage du temps civil du registre. Toujours défensif : on ne garde que la
 * partie date (AAAA-MM-JJ) ou heure (HH:MM), même si la source contient un
 * horodatage ISO complet — un registre légal n'affiche jamais une chaîne brute.
 */
const FORMAT_JOUR_MOIS = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });

function partieDate(valeur: string | null | undefined): string | null {
	if (!valeur) return null;
	const m = String(valeur).match(/(\d{4})-(\d{2})-(\d{2})/);
	return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/** « 2026-07-17 » → « 17 juillet ». */
export function jourMois(valeur: string | null | undefined): string {
	const iso = partieDate(valeur);
	if (!iso) return '';
	return FORMAT_JOUR_MOIS.format(new Date(`${iso}T12:00:00`));
}

/** « 2026-07-17 » → « 17/07/2026 ». */
export function dateFr(valeur: string | null | undefined): string {
	const iso = partieDate(valeur);
	if (!iso) return '';
	const [a, m, j] = iso.split('-');
	return `${j}/${m}/${a}`;
}

/** « 18:26:00 » ou horodatage ISO → « 18 h 26 » ; vide si absent. */
export function heureFr(valeur: string | null | undefined): string {
	if (!valeur) return '';
	const m = String(valeur).match(/(\d{2}):(\d{2})/);
	return m ? `${Number(m[1])} h ${m[2]}` : '';
}

/** Unité de dose lisible : « kg_ha » → « kg/ha ». */
export function uniteLisible(code: string): string {
	const table: Record<string, string> = {
		l_ha: 'L/ha', kg_ha: 'kg/ha', g_ha: 'g/ha', ml_ha: 'mL/ha',
		l_hl: 'L/hL', kg_hl: 'kg/hL', g_hl: 'g/hL', ml_hl: 'mL/hL'
	};
	return table[code] ?? code;
}

/**
 * Nombre lisible : retire les zéros décimaux inutiles, virgule française.
 * « 2.5 » → « 2,5 », « 2.50000 » → « 2,5 », « 0.00625 » → « 0,00625 »,
 * « 10.0000 » → « 10 ». Indispensable car PostgreSQL renvoie les `numeric`
 * avec toute leur précision (« 2.50000 ») après synchronisation.
 */
export function nombreFr(valeur: string | number | null | undefined): string {
	if (valeur === null || valeur === undefined || valeur === '') return '';
	const s = String(valeur);
	// On ne rogne que s'il y a une partie décimale, pour ne pas toucher aux entiers.
	const nettoye = s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
	return nettoye.replace('.', ',');
}

/**
 * Surface lisible : retire les zéros décimaux inutiles puis virgule française.
 * « 1.8500 » → « 1,85 », « 0.0200 » → « 0,02 », « 10.0000 » → « 10 ».
 */
export function surfaceFr(valeur: string | number | null | undefined): string {
	if (valeur === null || valeur === undefined || valeur === '') return '';
	const n = Number(valeur);
	if (!Number.isFinite(n)) return String(valeur).replace('.', ',');
	// jusqu'à 4 décimales (précision au m²), sans zéros superflus
	return n
		.toFixed(4)
		.replace(/\.?0+$/, '')
		.replace('.', ',');
}
