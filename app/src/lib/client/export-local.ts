/**
 * Export CSV généré LOCALEMENT (E-17 hors ligne). Miroir exact du format
 * serveur `registre_csv v1` (arrêté du 24/12/2025) — les colonnes et
 * l'échappement doivent rester identiques à src/lib/server/exports/adaptateurs.ts.
 * Toute évolution du format v1 côté serveur est interdite (immutabilité) :
 * un nouveau format = une nouvelle version, ajoutée des deux côtés.
 */
import type { BaseLocale } from './db';

const COLONNES = [
	'siret', 'exploitation', 'parcelle', 'ilot_pac', 'culture', 'produit_nom',
	'numero_amm', 'dose_valeur', 'dose_unite', 'date_traitement', 'heure_traitement',
	'surface_traitee_ha', 'volume_traite_l', 'production_bio', 'auteur', 'commentaire'
];

const LIBELLES_UNITES: Record<string, string> = {
	l_ha: 'L/ha', kg_ha: 'kg/ha', g_ha: 'g/ha', ml_ha: 'mL/ha',
	l_hl: 'L/hL', kg_hl: 'kg/hL', g_hl: 'g/hL', ml_hl: 'mL/hL'
};

// Miroir exact de src/lib/server/exports/adaptateurs.ts : neutralise l'injection
// de formule (CWE-1236) avant l'échappement CSV, à l'identique côté serveur.
function neutraliserFormule(valeur: string): string {
	return /^[=+\-@\t\r]/.test(valeur) ? `'${valeur}` : valeur;
}

function champ(valeur: string | null | undefined): string {
	if (valeur === null || valeur === undefined || valeur === '') return '';
	const sur = neutraliserFormule(valeur);
	if (/[;"\n\r]/.test(sur)) return `"${sur.replace(/"/g, '""')}"`;
	return sur;
}

export async function genererCsvLocal(
	db: BaseLocale,
	meta: { exploitationNom: string; siret: string | null },
	filtres: { parcelleId?: string | null } = {}
): Promise<{ contenu: string; nbTraitements: number; nbNonSynchronises: number }> {
	const parcelles = new Map(
		(await db.parcelles.toArray()).map((p) => [p.id, p])
	);
	let traitements = await db.traitements.filter((t) => !t.supprime_le).toArray();
	if (filtres.parcelleId) traitements = traitements.filter((t) => t.parcelle_id === filtres.parcelleId);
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
			LIBELLES_UNITES[t.dose_unite] ?? t.dose_unite, t.date_traitement,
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

export function telechargerFichier(contenu: string | Blob, nomFichier: string, typeMime: string) {
	const blob = contenu instanceof Blob ? contenu : new Blob([contenu], { type: typeMime });
	const url = URL.createObjectURL(blob);
	const lien = document.createElement('a');
	lien.href = url;
	lien.download = nomFichier;
	lien.click();
	URL.revokeObjectURL(url);
}
