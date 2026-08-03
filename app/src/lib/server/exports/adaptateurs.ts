/**
 * Adaptateurs d'export : fonctions PURES `(lignes, méta) → contenu de fichier`
 * (doc 04 § 12.2). Règle d'immutabilité : une version publiée ne change plus
 * jamais de comportement — un correctif = une nouvelle version enregistrée
 * dans `formats_export` et ajoutée ici.
 *
 * v1 = mentions de l'arrêté du 24 décembre 2025 : SIRET, produit + n° AMM,
 * dose + unité, culture, parcelle/îlot PAC, date (heure si possible),
 * surface ou volume, caractère « agriculture biologique » de la production.
 */
import type { LigneRegistre } from './extraction';
import { registrePdfV1 } from './pdf';

export interface MetaExport {
	exploitationNom: string;
	siret: string | null;
}

export interface Adaptateur {
	code: string;
	version: number;
	extension: string;
	typeMime: string;
	// Synchrone pour les formats texte (CSV, XML) ; asynchrone toléré pour le PDF
	// (pdf-lib). Le corps binaire du PDF est un Uint8Array transporté sous le type
	// `string` (voir pdf.ts) : le service en fait un SHA-256 et le passe tel quel à
	// Response, qui accepte l'un comme l'autre — cela évite d'élargir ce type à tous
	// les appelants existants (endpoint, tests) restés hors de ce lot.
	generer(lignes: LigneRegistre[], meta: MetaExport): string | Promise<string>;
}

// --- registre_csv v1 --------------------------------------------------------
// Choix documentés : séparateur « ; » (convention française), UTF-8, dates ISO
// (AAAA-MM-JJ) et décimales à point — le fichier est « lisible par machine »
// avant d'être joli ; la présentation humaine est le rôle du PDF.

const COLONNES_CSV_V1 = [
	'siret',
	'exploitation',
	'parcelle',
	'ilot_pac',
	'culture',
	'produit_nom',
	'numero_amm',
	'dose_valeur',
	'dose_unite',
	'date_traitement',
	'heure_traitement',
	'surface_traitee_ha',
	'volume_traite_l',
	'production_bio',
	'auteur',
	'commentaire'
] as const;

/**
 * Caractères qui font interpréter une cellule comme une FORMULE par Excel,
 * LibreOffice et Google Sheets (injection de formule CSV, OWASP).
 * Le registre est ouvert dans un tableur par l'exploitant ET transmis à
 * l'administration : une saisie malveillante (« =cmd|… ») ne doit jamais s'y
 * exécuter. On désamorce en préfixant d'une apostrophe, convention reconnue des
 * tableurs, qui affiche la valeur telle quelle sans l'exécuter.
 */
const DEBUTS_DANGEREUX = /^[=+\-@\t\r]/;

/** Échappe une cellule CSV (séparateur « ; ») avec protection anti-formule. */
export function champCsv(valeur: string | null): string {
	if (valeur === null || valeur === '') return '';
	const sur = DEBUTS_DANGEREUX.test(valeur) ? `'${valeur}` : valeur;
	if (/[;"\n\r]/.test(sur)) return `"${sur.replace(/"/g, '""')}"`;
	return sur;
}

const registreCsvV1: Adaptateur = {
	code: 'registre_csv',
	version: 1,
	extension: 'csv',
	typeMime: 'text/csv; charset=utf-8',
	generer(lignes) {
		const entete = COLONNES_CSV_V1.join(';');
		const corps = lignes.map((l) =>
			[
				l.siret,
				l.exploitationNom,
				l.parcelleNom,
				l.referenceIlotPac,
				l.culture,
				l.produitNom,
				l.numeroAmm,
				l.doseValeur,
				l.doseUniteLibelle,
				l.dateTraitement,
				l.heureTraitement,
				l.surfaceTraiteeHa,
				l.volumeTraiteL,
				l.productionBio,
				l.auteurNom,
				l.commentaire
			]
				.map(champCsv)
				.join(';')
		);
		return [entete, ...corps].join('\n') + '\n';
	}
};

// --- registre_xml v1 --------------------------------------------------------

function xml(valeur: string | null): string {
	if (valeur === null) return '';
	return valeur
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function balise(nom: string, valeur: string | null): string {
	return valeur === null || valeur === '' ? `<${nom}/>` : `<${nom}>${xml(valeur)}</${nom}>`;
}

const registreXmlV1: Adaptateur = {
	code: 'registre_xml',
	version: 1,
	extension: 'xml',
	typeMime: 'application/xml; charset=utf-8',
	generer(lignes, meta) {
		const traitements = lignes
			.map((l) =>
				[
					'    <traitement>',
					`      ${balise('parcelle', l.parcelleNom)}`,
					`      ${balise('ilotPac', l.referenceIlotPac)}`,
					`      ${balise('culture', l.culture)}`,
					`      ${balise('produitNom', l.produitNom)}`,
					`      ${balise('numeroAmm', l.numeroAmm)}`,
					`      ${balise('doseValeur', l.doseValeur)}`,
					`      ${balise('doseUnite', l.doseUniteLibelle)}`,
					`      ${balise('dateTraitement', l.dateTraitement)}`,
					`      ${balise('heureTraitement', l.heureTraitement)}`,
					`      ${balise('surfaceTraiteeHa', l.surfaceTraiteeHa)}`,
					`      ${balise('volumeTraiteL', l.volumeTraiteL)}`,
					`      ${balise('productionBio', l.productionBio)}`,
					`      ${balise('auteur', l.auteurNom)}`,
					`      ${balise('commentaire', l.commentaire)}`,
					'    </traitement>'
				].join('\n')
			)
			.join('\n');
		return [
			'<?xml version="1.0" encoding="UTF-8"?>',
			'<registre format="registre_xml" version="1" reglement="UE-2023/564" arrete="2025-12-24">',
			'  <exploitation>',
			`    ${balise('siret', meta.siret)}`,
			`    ${balise('nom', meta.exploitationNom)}`,
			'  </exploitation>',
			'  <traitements>',
			traitements,
			'  </traitements>',
			'</registre>',
			''
		].join('\n');
	}
};

// --- Registre des adaptateurs ------------------------------------------------

const ADAPTATEURS: Adaptateur[] = [registreCsvV1, registreXmlV1, registrePdfV1];

export function trouverAdaptateur(code: string, version: number): Adaptateur | undefined {
	return ADAPTATEURS.find((a) => a.code === code && a.version === version);
}
