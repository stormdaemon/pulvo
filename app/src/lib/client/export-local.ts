/**
 * Export CSV généré LOCALEMENT (E-17 hors ligne). Miroir exact du format
 * serveur `registre_csv v1` (arrêté du 24/12/2025) — les colonnes et
 * l'échappement doivent rester identiques à src/lib/server/exports/adaptateurs.ts.
 * Toute évolution du format v1 côté serveur est interdite (immutabilité) :
 * un nouveau format = une nouvelle version, ajoutée des deux côtés.
 */
import type { BaseLocale, TraitementLocal } from './db';
import { uniteLisible } from './dates';

const COLONNES = [
	'siret', 'exploitation', 'parcelle', 'ilot_pac', 'culture', 'produit_nom',
	'numero_amm', 'dose_valeur', 'dose_unite', 'date_traitement', 'heure_traitement',
	'surface_traitee_ha', 'volume_traite_l', 'production_bio', 'auteur', 'commentaire'
];

function champ(valeur: string | null | undefined): string {
	if (valeur === null || valeur === undefined || valeur === '') return '';
	if (/[;"\n\r]/.test(valeur)) return `"${valeur.replace(/"/g, '""')}"`;
	return valeur;
}

export interface FiltresExportLocal {
	parcelleId?: string | null;
	produitNom?: string | null;
}

function filtrerTraitements(
	traitements: TraitementLocal[],
	filtres: FiltresExportLocal
): TraitementLocal[] {
	return traitements.filter(
		(t) =>
			!t.supprime_le &&
			(!filtres.parcelleId || t.parcelle_id === filtres.parcelleId) &&
			(!filtres.produitNom || t.produit_nom === filtres.produitNom)
	);
}

export async function genererCsvLocal(
	db: BaseLocale,
	meta: { exploitationNom: string; siret: string | null },
	filtres: FiltresExportLocal = {}
): Promise<{ contenu: string; nbTraitements: number; nbNonSynchronises: number }> {
	const parcelles = new Map(
		(await db.parcelles.toArray()).map((p) => [p.id, p])
	);
	const traitements = filtrerTraitements(await db.traitements.toArray(), filtres);
	traitements.sort((a, b) =>
		a.date_traitement === b.date_traitement
			? (a.heure_traitement ?? '') < (b.heure_traitement ?? '') ? -1 : 1
			: a.date_traitement < b.date_traitement ? -1 : 1
	);

	const lignes = traitements.map((t) => {
		const parcelle = parcelles.get(t.parcelle_id);
		return [
			meta.siret, meta.exploitationNom, parcelle?.nom ?? '', parcelle?.reference_ilot_pac ?? '',
			t.culture, t.produit_nom, t.numero_amm ?? '', t.dose_valeur,
			uniteLisible(t.dose_unite), t.date_traitement,
			t.heure_traitement?.slice(0, 5) ?? '', t.surface_traitee_ha ?? '', t.volume_traite_l ?? '',
			t.statut_bio, t.auteur_nom ?? '', t.commentaire ?? ''
		].map(champ).join(';');
	});

	return {
		contenu: [COLONNES.join(';'), ...lignes].join('\n') + '\n',
		nbTraitements: traitements.length,
		nbNonSynchronises: traitements.filter((t) => t._statut !== 'synchronise').length
	};
}

/**
 * Saisies du périmètre pas encore envoyées (E-16/E-17). Comptées localement
 * dans tous les cas — en ligne comme hors ligne — pour que la carte « saisies
 * non envoyées » de l'écran d'export soit toujours exacte pour cet appareil.
 */
export async function compterNonSynchronises(
	db: BaseLocale,
	filtres: FiltresExportLocal = {}
): Promise<number> {
	const traitements = filtrerTraitements(await db.traitements.toArray(), filtres);
	return traitements.filter((t) => t._statut !== 'synchronise').length;
}

export function telechargerFichier(contenu: string | Blob, nomFichier: string, typeMime: string) {
	const blob = contenu instanceof Blob ? contenu : new Blob([contenu], { type: typeMime });
	const url = URL.createObjectURL(blob);
	const lien = document.createElement('a');
	lien.href = url;
	lien.download = nomFichier;
	lien.click();
	URL.revokeObjectURL(url);
}
