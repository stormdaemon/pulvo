/**
 * Export intégral des données (E-25, anti-lock-in) : archive .zip générée
 * côté client avec fflate. Choix documenté : la base IndexedDB est la source
 * de vérité de l'appareil — l'archive fonctionne donc aussi hors ligne et ne
 * dépend d'aucun endpoint (l'alternative serveur `integral_csv` n'existe pas ;
 * seul `integral_json` existe, sans CSV par table).
 *
 * Contenu de l'archive :
 * - `donnees.json` : exploitation, utilisateur, parcelles, traitements,
 *   produits locaux, révisions locales (format ouvert, clés = colonnes BDD) ;
 * - `parcelles.csv`, `traitements.csv`, `produits_locaux.csv` : un fichier par
 *   table, séparateur « ; » lisible dans Excel.
 */
import { strToU8, zipSync } from 'fflate';
import type { BaseLocale } from './db';

function champCsv(valeur: unknown): string {
	if (valeur === null || valeur === undefined || valeur === '') return '';
	const s = typeof valeur === 'object' ? JSON.stringify(valeur) : String(valeur);
	if (/[;"\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
	return s;
}

/** Colonnes `_*` internes (statut de sync…) exclues de l'export ouvert. */
function ligneCsv(entite: Record<string, unknown>, colonnes: string[]): string {
	return colonnes.map((c) => champCsv(entite[c])).join(';');
}

function tableCsv(entites: Record<string, unknown>[], colonnes: string[]): string {
	return [colonnes.join(';'), ...entites.map((e) => ligneCsv(e, colonnes))].join('\n') + '\n';
}

const COLONNES_PARCELLES = [
	'id', 'nom', 'surface_ha', 'culture', 'reference_ilot_pac', 'statut_bio',
	'archivee_le', 'verrouillee_le', 'version', 'cree_le_client', 'modifie_le_client', 'supprime_le'
];

const COLONNES_TRAITEMENTS = [
	'id', 'parcelle_id', 'groupe_saisie_id', 'produit_nom', 'numero_amm', 'ephy_produit_id',
	'dose_valeur', 'dose_unite', 'culture', 'ephy_usage_id', 'usage_libelle', 'statut_bio',
	'date_traitement', 'heure_traitement', 'surface_traitee_ha', 'volume_traite_l',
	'commentaire', 'auteur_nom', 'version', 'cree_le_client', 'modifie_le_client', 'supprime_le'
];

const COLONNES_PRODUITS_LOCAUX = [
	'id', 'nom_saisi', 'amm_saisi', 'statut_rapprochement', 'ephy_produit_id',
	'version', 'cree_le_client', 'modifie_le_client', 'supprime_le'
];

export interface MetaExportIntegral {
	exploitationNom: string;
	siret: string | null;
	utilisateurEmail: string | null;
	utilisateurNom: string | null;
}

export async function genererArchiveIntegrale(
	db: BaseLocale,
	meta: MetaExportIntegral
): Promise<Blob> {
	const [parcelles, traitements, produitsLocaux, revisions] = await Promise.all([
		db.parcelles.toArray(),
		db.traitements.toArray(),
		db.produits_locaux.toArray(),
		db.revisions.toArray()
	]);

	const donnees = {
		format: 'pulvo_export_integral',
		version: 1,
		genere_le: new Date().toISOString(),
		exploitation: { nom: meta.exploitationNom, siret: meta.siret },
		utilisateur: { email: meta.utilisateurEmail, nom: meta.utilisateurNom },
		parcelles: parcelles.map((p) => versExport(p as never)),
		traitements: traitements.map((t) => versExport(t as never)),
		produits_locaux: produitsLocaux.map((p) => versExport(p as never)),
		revisions: revisions.map((r) => versExport(r as never))
	};

	const archive = zipSync({
		'donnees.json': strToU8(JSON.stringify(donnees, null, 2)),
		'parcelles.csv': strToU8(tableCsv(parcelles.map((p) => versExport(p as never)), COLONNES_PARCELLES)),
		'traitements.csv': strToU8(
			tableCsv(traitements.map((t) => versExport(t as never)), COLONNES_TRAITEMENTS)
		),
		'produits_locaux.csv': strToU8(
			tableCsv(produitsLocaux.map((p) => versExport(p as never)), COLONNES_PRODUITS_LOCAUX)
		)
	});

	// zipSync renvoie un Uint8Array potentiellement partagé : copie franche pour le Blob.
	return new Blob([archive.slice()], { type: 'application/zip' });
}

/** Retire les colonnes internes `_*` ; les objets imbriqués restent tels quels en JSON. */
function versExport(entite: Record<string, unknown>): Record<string, unknown> {
	const propre: Record<string, unknown> = {};
	for (const [cle, valeur] of Object.entries(entite)) {
		if (cle.startsWith('_')) continue;
		propre[cle] = valeur;
	}
	return propre;
}
