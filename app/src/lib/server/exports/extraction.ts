import { sqlClient } from '$lib/server/db/client';

/**
 * Requête d'extraction COMMUNE à tous les adaptateurs (doc 04 § 12.2-4) :
 * elle lit les INSTANTANÉS des lignes de traitement (jamais les référentiels
 * E-Phy) joints au seul `exploitations.siret` et au nom de la parcelle.
 * Deux exports du même périmètre à deux ans d'écart produisent les mêmes valeurs.
 */
export interface LigneRegistre {
	siret: string | null;
	exploitationNom: string;
	parcelleNom: string;
	referenceIlotPac: string | null;
	culture: string;
	produitNom: string;
	numeroAmm: string | null;
	doseValeur: string;
	doseUniteLibelle: string;
	dateTraitement: string;
	heureTraitement: string | null;
	surfaceTraiteeHa: string | null;
	volumeTraiteL: string | null;
	productionBio: string;
	auteurNom: string;
	commentaire: string | null;
}

export interface FiltresExtraction {
	periodeDebut?: string;
	periodeFin?: string;
	campagneId?: number;
	parcelleId?: string;
}

export async function extraireRegistre(
	exploitationId: string,
	filtres: FiltresExtraction
): Promise<LigneRegistre[]> {
	const sql = sqlClient();
	const lignes = await sql`
		SELECT e.siret, e.nom AS exploitation_nom,
			p.nom AS parcelle_nom, p.reference_ilot_pac,
			t.culture, t.produit_nom, t.numero_amm,
			t.dose_valeur, COALESCE(u.libelle, t.dose_unite) AS dose_unite_libelle,
			t.date_traitement::text AS date_traitement, t.heure_traitement,
			t.surface_traitee_ha, t.volume_traite_l,
			t.statut_bio, t.auteur_nom, t.commentaire
		FROM traitements t
		JOIN exploitations e ON e.id = t.exploitation_id
		JOIN parcelles p ON p.id = t.parcelle_id
		LEFT JOIN unites_dose u ON u.code = t.dose_unite
		WHERE t.exploitation_id = ${exploitationId}
			AND t.supprime_le IS NULL
			${filtres.periodeDebut ? sql`AND t.date_traitement >= ${filtres.periodeDebut}` : sql``}
			${filtres.periodeFin ? sql`AND t.date_traitement <= ${filtres.periodeFin}` : sql``}
			${filtres.campagneId !== undefined ? sql`AND t.campagne_id = ${filtres.campagneId}` : sql``}
			${filtres.parcelleId ? sql`AND t.parcelle_id = ${filtres.parcelleId}` : sql``}
		ORDER BY t.date_traitement, t.heure_traitement NULLS LAST, t.id`;

	return lignes.map((l) => ({
		siret: l.siret,
		exploitationNom: l.exploitation_nom,
		parcelleNom: l.parcelle_nom,
		referenceIlotPac: l.reference_ilot_pac,
		culture: l.culture,
		produitNom: l.produit_nom,
		numeroAmm: l.numero_amm,
		doseValeur: String(l.dose_valeur),
		doseUniteLibelle: l.dose_unite_libelle,
		dateTraitement: String(l.date_traitement),
		heureTraitement: l.heure_traitement ? String(l.heure_traitement).slice(0, 5) : null,
		surfaceTraiteeHa: l.surface_traitee_ha === null ? null : String(l.surface_traitee_ha),
		volumeTraiteL: l.volume_traite_l === null ? null : String(l.volume_traite_l),
		productionBio: l.statut_bio,
		auteurNom: l.auteur_nom,
		commentaire: l.commentaire
	}));
}
