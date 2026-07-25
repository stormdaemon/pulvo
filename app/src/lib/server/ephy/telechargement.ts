/**
 * Téléchargement du catalogue E-Phy depuis data.gouv.fr (ANSES).
 *
 * L'ANSES publie une archive ZIP hebdomadaire dont le NOM contient la date
 * (`decisionamm-intrant-format-csv-AAAAMMJJ-utf8.zip`) : l'URL change donc
 * chaque semaine. On la résout dynamiquement via l'API data.gouv.fr plutôt que
 * de figer un lien qui casserait au premier mercredi.
 *
 * Le pipeline reste celui du doc 04 § 2.7 : téléchargement → import validé
 * (rejet si le schéma ne correspond pas, l'ancienne version reste servie) →
 * rapprochement des produits saisis manuellement.
 */
import { unzipSync, strFromU8 } from 'fflate';
import { importerEphy, type ResultatImport } from './import';
import { rapprocherProduitsLocaux } from './rapprochement';

const SLUG_JEU_DONNEES =
	'donnees-ouvertes-du-catalogue-e-phy-des-produits-phytopharmaceutiques-matieres-fertilisantes-et-supports-de-culture-adjuvants-produits-mixtes-et-melanges';

const API_DATA_GOUV = `https://www.data.gouv.fr/api/1/datasets/${SLUG_JEU_DONNEES}/`;

/** Fichiers attendus dans l'archive (encodage UTF-8). */
const FICHIER_PRODUITS = 'produits_utf8.csv';
const FICHIER_USAGES = 'usages_des_produits_autorises_utf8.csv';

const DELAI_MS = 180_000;

interface RessourceDataGouv {
	title?: string;
	format?: string;
	url?: string;
}

/**
 * URL de l'archive CSV UTF-8 la plus récente.
 * `EPHY_URL_ZIP` permet de forcer une archive précise (rejeu, hors ligne, test).
 */
export async function resoudreUrlArchive(fetchFn: typeof fetch = fetch): Promise<string> {
	const forcee = process.env.EPHY_URL_ZIP;
	if (forcee) return forcee;

	const reponse = await fetchFn(API_DATA_GOUV, { signal: AbortSignal.timeout(DELAI_MS) });
	if (!reponse.ok) {
		throw new Error(`data.gouv.fr a répondu ${reponse.status} pour le catalogue E-Phy.`);
	}
	const jeu = (await reponse.json()) as { resources?: RessourceDataGouv[] };
	const ressources = jeu.resources ?? [];

	// On veut le CSV en UTF-8 (et surtout pas le windows-1252 ni le XML).
	const cible = ressources.find(
		(r) =>
			(r.format ?? '').toLowerCase() === 'zip' &&
			/utf-?8/i.test(r.title ?? '') &&
			/csv/i.test(r.title ?? '')
	);
	if (!cible?.url) {
		throw new Error("Aucune archive CSV UTF-8 trouvée dans le catalogue E-Phy de data.gouv.fr.");
	}
	return cible.url;
}

/** Extrait les deux CSV utiles de l'archive ZIP. */
export function extraireCsv(archive: Uint8Array): { produitsCsv: string; usagesCsv: string } {
	const contenu = unzipSync(archive, {
		filter: (f) => f.name === FICHIER_PRODUITS || f.name === FICHIER_USAGES
	});
	const produits = contenu[FICHIER_PRODUITS];
	const usages = contenu[FICHIER_USAGES];
	if (!produits || !usages) {
		const trouves = Object.keys(contenu).join(', ') || '(aucun)';
		throw new Error(
			`Archive E-Phy inattendue : ${FICHIER_PRODUITS} et ${FICHIER_USAGES} requis, trouvés : ${trouves}.`
		);
	}
	return { produitsCsv: strFromU8(produits), usagesCsv: strFromU8(usages) };
}

export interface ResultatRafraichissement extends ResultatImport {
	url: string;
	nbRapproches: number;
}

/**
 * Télécharge la dernière archive et met à jour le miroir.
 * Ne lève pas sur un import rejeté : le statut est rendu (et journalisé en base
 * par `importerEphy`), la version précédente reste servie — mitigation R5.
 */
export async function rafraichirEphy(
	fetchFn: typeof fetch = fetch
): Promise<ResultatRafraichissement> {
	const url = await resoudreUrlArchive(fetchFn);

	const reponse = await fetchFn(url, { signal: AbortSignal.timeout(DELAI_MS) });
	if (!reponse.ok) {
		throw new Error(`Téléchargement de l'archive E-Phy échoué (${reponse.status}) : ${url}`);
	}
	const archive = new Uint8Array(await reponse.arrayBuffer());
	const { produitsCsv, usagesCsv } = extraireCsv(archive);

	// La version source est la date portée par le nom de fichier, à défaut le jour.
	const versionSource =
		url.match(/(\d{8})/)?.[1] ?? new Date().toISOString().slice(0, 10).replace(/-/g, '');

	const resultat = await importerEphy({ produitsCsv, usagesCsv, versionSource });

	// Le rapprochement des produits saisis à la main n'a de sens qu'après un
	// import réellement appliqué.
	let nbRapproches = 0;
	if (resultat.statut === 'succes' && !resultat.inchange) {
		nbRapproches = (await rapprocherProduitsLocaux()).nbRapproches;
	}

	return { ...resultat, url, nbRapproches };
}
