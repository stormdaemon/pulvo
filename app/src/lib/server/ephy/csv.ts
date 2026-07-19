/**
 * Parseur CSV maison, robuste au format open data ANSES E-Phy :
 * - séparateur `;` ;
 * - champs entre guillemets `"…"`, guillemet interne échappé par `""` ;
 * - fins de ligne LF ou CRLF ; BOM UTF-8 toléré en tête.
 *
 * On n'utilise pas de dépendance externe : le format est simple et maîtrisé,
 * et l'import réglementaire ne doit pas dépendre d'un paquet tiers (cf. R5).
 */
export interface TableCsv {
	entetes: string[];
	/** En-têtes normalisées (voir {@link normaliserEntete}) → index de colonne. */
	indexParEntete: Map<string, number>;
	lignes: string[][];
}

/**
 * Normalise une en-tête pour un appariement tolérant :
 * minuscules, accents retirés, apostrophes/ponctuation réduites à des espaces.
 * « Etat d'autorisation » et « delai avant recolte (jour) » deviennent ainsi
 * « etat d autorisation » et « delai avant recolte jour ».
 */
export function normaliserEntete(brut: string): string {
	return brut
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '') // diacritiques combinants (NFD)
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

/** Découpe le texte CSV en tableau de lignes, chaque ligne en tableau de champs. */
function decouper(texte: string, separateur = ';'): string[][] {
	const sansBom = texte.charCodeAt(0) === 0xfeff ? texte.slice(1) : texte;
	const lignes: string[][] = [];
	let champ = '';
	let ligne: string[] = [];
	let dansGuillemets = false;

	for (let i = 0; i < sansBom.length; i++) {
		const c = sansBom[i];
		if (dansGuillemets) {
			if (c === '"') {
				if (sansBom[i + 1] === '"') {
					champ += '"';
					i++;
				} else {
					dansGuillemets = false;
				}
			} else {
				champ += c;
			}
			continue;
		}
		if (c === '"') {
			dansGuillemets = true;
		} else if (c === separateur) {
			ligne.push(champ);
			champ = '';
		} else if (c === '\n') {
			ligne.push(champ);
			lignes.push(ligne);
			ligne = [];
			champ = '';
		} else if (c === '\r') {
			// ignoré : le \n qui suit clôt la ligne
		} else {
			champ += c;
		}
	}
	// Dernière ligne sans saut final.
	if (champ.length > 0 || ligne.length > 0) {
		ligne.push(champ);
		lignes.push(ligne);
	}
	return lignes;
}

/** Parse un CSV E-Phy : première ligne = en-têtes, reste = données. */
export function parserCsv(texte: string): TableCsv {
	const brut = decouper(texte);
	if (brut.length === 0) return { entetes: [], indexParEntete: new Map(), lignes: [] };
	const entetes = brut[0].map((e) => e.trim());
	const indexParEntete = new Map<string, number>();
	entetes.forEach((e, i) => indexParEntete.set(normaliserEntete(e), i));
	// On ignore les lignes entièrement vides (dernier saut de ligne du fichier).
	const lignes = brut.slice(1).filter((l) => l.some((v) => v.trim().length > 0));
	return { entetes, indexParEntete, lignes };
}

/** Accès à une colonne par en-tête normalisée ; renvoie '' si absente. */
export function champ(table: TableCsv, ligne: string[], enteteNormalisee: string): string {
	const idx = table.indexParEntete.get(enteteNormalisee);
	if (idx === undefined) return '';
	return (ligne[idx] ?? '').trim();
}
