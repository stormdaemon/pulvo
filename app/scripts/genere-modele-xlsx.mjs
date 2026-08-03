/**
 * Génère app/static/modeles/modele-registre-phytosanitaire.xlsx — le lead magnet
 * « modèle Excel de registre conforme » (doc 02 § 5.1).
 *
 * Lancement (depuis app/) :
 *   node scripts/genere-modele-xlsx.mjs
 *
 * exceljs est volontairement HORS des dépendances du projet : le script
 * l'installe dans un dossier temporaire (npm cache), génère le fichier, puis
 * nettoie. Le XLSX produit est, lui, versionné dans static/modeles/ — ne
 * relancer ce script qu'en cas d'évolution réglementaire du modèle.
 */
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE_APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const SORTIE = join(RACINE_APP, 'static', 'modeles', 'modele-registre-phytosanitaire.xlsx');

// --- Installation éphémère d'exceljs ---------------------------------------
const repertoireTemp = mkdtempSync(join(tmpdir(), 'pulvo-xlsx-'));
console.log('[xlsx] Installation éphémère d’exceljs…');
// Sans package.json local, npm remonterait l'arborescence et irait installer
// exceljs dans un node_modules parent (hors du dossier temporaire).
writeFileSync(join(repertoireTemp, 'package.json'), '{ "name": "pulvo-xlsx-temp", "private": true }\n');
// execSync (chaîne constante, aucune entrée utilisateur) : Windows exige un
// shell pour lancer npm.cmd, ce que execSync fait par défaut.
execSync('npm install --silent --no-save --no-audit --no-fund "exceljs@^4.4.0"', {
	cwd: repertoireTemp,
	stdio: 'inherit'
});
const { default: ExcelJS } = await import(
	pathToFileURL(join(repertoireTemp, 'node_modules', 'exceljs', 'lib', 'exceljs.nodejs.js')).href
);

// --- Couleurs Pulvo (tokens.css, sans le '#') --------------------------------
const VERT = 'FF175E33';
const CUIVRE = 'FF8C4A0F';
const FOND = 'FFF5F6F2';

const classeur = new ExcelJS.Workbook();
classeur.creator = 'Pulvo';
classeur.company = 'Pulvo';
classeur.title = 'Modèle de registre phytosanitaire (conforme 2027)';
classeur.description =
	'Modèle de registre d’utilisation des produits phytopharmaceutiques — mentions de l’arrêté du 24 décembre 2025, règlement d’exécution (UE) 2023/564.';

// ---------------------------------------------------------------------------
// Onglet « registre »
// ---------------------------------------------------------------------------
const registre = classeur.addWorksheet('registre');
registre.views = [{ state: 'frozen', ySplit: 3 }];

registre.columns = [
	{ key: 'date', width: 12 },
	{ key: 'produit', width: 34 },
	{ key: 'amm', width: 12 },
	{ key: 'dose', width: 9 },
	{ key: 'unite', width: 10 },
	{ key: 'culture', width: 26 },
	{ key: 'parcelle', width: 28 },
	{ key: 'surface', width: 16 },
	{ key: 'volume', width: 11 },
	{ key: 'operateur', width: 18 },
	{ key: 'bio', width: 20 }
];

// Ligne 1 : mentions d'en-tête de l'exploitation (SIRET obligatoire).
registre.getCell('A1').value = 'Exploitation :';
registre.getCell('A1').font = { bold: true };
registre.getCell('C1').value = 'SIRET :';
registre.getCell('C1').font = { bold: true };
registre.getCell('F1').value =
	'Registre phytosanitaire — mentions obligatoires de l’arrêté du 24 décembre 2025';
registre.getCell('F1').font = { italic: true, color: { argb: CUIVRE } };

// Ligne 3 : en-têtes de colonnes.
const ENTETES = [
	'Date',
	'Produit (nom commercial)',
	'N° AMM',
	'Dose',
	'Unité',
	'Culture / usage',
	'Parcelle / îlot PAC',
	'Surface traitée (ha)',
	'Volume (L)',
	'Opérateur',
	'Production bio (oui/non)'
];
const ligneEntetes = registre.getRow(3);
ligneEntetes.values = ENTETES;
ligneEntetes.height = 30;
ligneEntetes.eachCell((cellule) => {
	cellule.font = { bold: true, color: { argb: 'FFFFFFFF' } };
	cellule.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERT } };
	cellule.alignment = { vertical: 'middle', wrapText: true };
	cellule.border = { bottom: { style: 'thin', color: { argb: VERT } } };
});

// Ligne 4 : exemple rempli (vigne) — à effacer, rappelé dans l'onglet « mentions ».
const ligneExemple = registre.getRow(4);
ligneExemple.values = [
	new Date(2026, 4, 12),
	'BOUILLIE BORDELAISE RSR DISPERSS',
	'9500452',
	2,
	'kg/ha',
	'Vigne — mildiou',
	'Chez Bréaud — îlot 16025001',
	1.85,
	400,
	'Jean-Marc (exemple — ligne à effacer)',
	'non'
];
ligneExemple.eachCell((cellule) => {
	cellule.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FOND } };
	cellule.font = { italic: true, color: { argb: CUIVRE } };
});
registre.getCell('A4').numFmt = 'DD/MM/YYYY';

// Saisies encadrées : dates au format français sur 500 lignes, listes
// déroulantes pour l'unité et le caractère bio.
const UNITES = ['L/ha', 'kg/ha', 'g/ha', 'mL/ha', 'L/hL', 'kg/hL', 'g/hL', 'mL/hL'];
for (let ligne = 4; ligne <= 500; ligne++) {
	registre.getCell(`A${ligne}`).numFmt = 'DD/MM/YYYY';
	registre.getCell(`E${ligne}`).dataValidation = {
		type: 'list',
		allowBlank: true,
		formulae: [`"${UNITES.join(',')}"`],
		showErrorMessage: true,
		errorTitle: 'Unité inconnue',
		error: 'Choisissez une unité dans la liste (ex. : L/ha, kg/ha, g/hL).'
	};
	registre.getCell(`K${ligne}`).dataValidation = {
		type: 'list',
		allowBlank: true,
		formulae: ['"oui,non"'],
		showErrorMessage: true,
		errorTitle: 'Valeur inattendue',
		error: 'Indiquez « oui » ou « non ».'
	};
	registre.getCell(`D${ligne}`).dataValidation = {
		type: 'decimal',
		operator: 'greaterThan',
		allowBlank: true,
		formulae: [0],
		showErrorMessage: true,
		errorTitle: 'Dose invalide',
		error: 'La dose doit être un nombre positif.'
	};
}

// ---------------------------------------------------------------------------
// Onglet « mentions » — aide-mémoire des obligations légales
// ---------------------------------------------------------------------------
const mentions = classeur.addWorksheet('mentions');
mentions.columns = [{ width: 110 }];
const LIGNES_MENTIONS = [
	['Registre phytosanitaire — aide-mémoire des obligations', { bold: true, size: 14, color: { argb: VERT } }],
	['', {}],
	['Cadre légal', { bold: true, size: 12 }],
	[
		'• Règlement d’exécution (UE) 2023/564 : le registre d’utilisation des produits phytopharmaceutiques se tient par voie électronique. Il devient obligatoire sous cette forme au 1er janvier 2027.',
		{}
	],
	['• Arrêté du 24 décembre 2025 : il fixe les mentions exactes à enregistrer pour chaque traitement.', {}],
	['', {}],
	['Mentions obligatoires pour chaque traitement', { bold: true, size: 12 }],
	['• SIRET de l’exploitation (à renseigner une fois en haut de l’onglet « registre »).', {}],
	['• Date du traitement (avec l’heure si possible).', {}],
	['• Produit utilisé : nom commercial ET numéro d’autorisation de mise sur le marché (n° AMM).', {}],
	['• Dose appliquée ET son unité (ex. : 2 kg/ha, 0,4 L/hL).', {}],
	['• Culture traitée (et l’usage, c’est-à-dire le ravageur ou la maladie visés).', {}],
	['• Localisation : parcelle et/ou référence de l’îlot PAC.', {}],
	['• Surface traitée (ha) OU volume traité (L).', {}],
	['• Caractère « agriculture biologique » de la production traitée (oui / non).', {}],
	['• Opérateur ayant réalisé le traitement.', {}],
	['', {}],
	['Bonnes pratiques', { bold: true, size: 12 }],
	['• Renseignez le registre le jour même du traitement : c’est la valeur de l’enregistrement qui fait foi en contrôle.', {}],
	['• Une ligne par traitement ET par parcelle (un passage sur 3 parcelles = 3 lignes).', {}],
	['• Ne modifiez jamais une ligne déjà exportée ou présentée : ajoutez une ligne de correction datée.', {}],
	['• Conservez ce fichier et ses exports pour pouvoir le présenter à toute réquisition de l’administration (contrôle conditionnalité PAC, DDT…).', {}],
	['', {}],
	['La première ligne de l’onglet « registre » est un exemple rempli (vigne) : effacez-la avant usage.', { italic: true, color: { argb: CUIVRE } }],
	['', {}],
	[
		'Modèle fourni par Pulvo — pulvo.fr. Ce fichier est conforme : gardez-le si le tableur vous convient. Et si le remplir depuis un tracteur devient pénible, Pulvo saisit un traitement en 30 secondes, même sans réseau.',
		{ italic: true }
	]
];
LIGNES_MENTIONS.forEach(([texte, style], index) => {
	const cellule = mentions.getCell(`A${index + 1}`);
	cellule.value = texte;
	cellule.font = style;
	cellule.alignment = { wrapText: true, vertical: 'top' };
});

// --- Écriture ----------------------------------------------------------------
mkdirSync(dirname(SORTIE), { recursive: true });
await classeur.xlsx.writeFile(SORTIE);
rmSync(repertoireTemp, { recursive: true, force: true });

if (!existsSync(SORTIE) || statSync(SORTIE).size < 4000) {
	throw new Error('Fichier XLSX absent ou anormalement petit : ' + SORTIE);
}
console.log(`[xlsx] Modèle généré : ${SORTIE} (${statSync(SORTIE).size} octets)`);
