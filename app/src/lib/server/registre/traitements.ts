import { z } from 'zod';
import type { TransactionSql } from 'postgres';
import { sqlClient } from '$lib/server/db/client';
import { ErreurMetier, Erreurs } from '$lib/server/erreurs';
import { verifierMembre, nomAuteur, campagneCourante } from './acces';
import { archiverRevision } from './revisions';

const nombrePositif = z
	.string()
	.or(z.number())
	.transform((v) => String(v))
	.refine((v) => Number(v) > 0 && Number.isFinite(Number(v)), {
		message: 'La valeur doit être un nombre positif.'
	});

const schemaLigne = z
	.object({
		parcelleId: z.string().uuid(),
		surfaceTraiteeHa: nombrePositif.nullable().optional(),
		volumeTraiteL: nombrePositif.nullable().optional()
	})
	.refine((l) => l.surfaceTraiteeHa != null || l.volumeTraiteL != null, {
		message: 'Indiquez la surface ou le volume traité.'
	});

const schemaCreation = z.object({
	lignes: z.array(schemaLigne).min(1, 'Au moins une parcelle est requise.'),
	produit: z
		.object({
			ephyProduitId: z.string().uuid().nullable().optional(),
			ephyUsageId: z.string().uuid().nullable().optional(),
			nomSaisi: z.string().trim().min(1).nullable().optional(),
			ammSaisi: z.string().trim().nullable().optional()
		})
		.refine((p) => p.ephyProduitId || p.nomSaisi, {
			message: 'Choisissez un produit ou saisissez son nom.'
		}),
	doseValeur: nombrePositif,
	doseUnite: z.string().trim().min(1),
	usageLibelle: z.string().trim().nullable().optional(),
	dateTraitement: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date invalide.'),
	heureTraitement: z
		.string()
		.regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Heure invalide.')
		.nullable()
		.optional(),
	commentaire: z.string().trim().max(2000).nullable().optional()
});

const schemaModification = z.object({
	doseValeur: nombrePositif.optional(),
	doseUnite: z.string().trim().min(1).optional(),
	usageLibelle: z.string().trim().nullable().optional(),
	dateTraitement: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
	heureTraitement: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable().optional(),
	surfaceTraiteeHa: nombrePositif.nullable().optional(),
	volumeTraiteL: nombrePositif.nullable().optional(),
	culture: z.string().trim().min(1).optional(),
	commentaire: z.string().trim().max(2000).nullable().optional()
});

function valider<T>(schema: z.ZodType<T>, donnees: unknown): T {
	const res = schema.safeParse(donnees);
	if (!res.success) throw Erreurs.payloadInvalide(res.error.issues[0]?.message);
	return res.data;
}

function traduireErreurPg(e: unknown): never {
	const code = (e as { code?: string }).code;
	if (code === 'P0002') {
		throw new ErreurMetier(
			'campagne_inconnue',
			'La date saisie ne correspond à aucune campagne connue. Vérifiez la date du traitement.',
			400
		);
	}
	if (code === '23514' || code === '23503') {
		throw Erreurs.payloadInvalide('Les données du traitement sont invalides.');
	}
	throw e;
}

/**
 * Résout le produit d'une saisie : miroir E-Phy si un produit y est désigné,
 * sinon produit local (réutilisé s'il existe déjà — E-10, jamais de doublon).
 */
async function resoudreProduit(
	tx: TransactionSql,
	exploitationId: string,
	utilisateurId: string,
	produit: {
		ephyProduitId?: string | null;
		nomSaisi?: string | null;
		ammSaisi?: string | null;
	}
) {
	if (produit.ephyProduitId) {
		const [p] = await tx`
			SELECT id, nom_commercial, numero_amm FROM ephy_produits
			WHERE id = ${produit.ephyProduitId}`;
		if (!p) throw Erreurs.payloadInvalide('Produit E-Phy inconnu.');
		return {
			produitNom: p.nom_commercial as string,
			numeroAmm: p.numero_amm as string,
			ephyProduitId: p.id as string,
			produitLocalId: null as string | null
		};
	}

	const nomSaisi = produit.nomSaisi!;
	const ammSaisi = produit.ammSaisi ?? null;
	const [existant] = await tx`
		SELECT id FROM produits_locaux
		WHERE exploitation_id = ${exploitationId} AND nom_saisi = ${nomSaisi}
			AND amm_saisi IS NOT DISTINCT FROM ${ammSaisi} AND supprime_le IS NULL`;
	let produitLocalId = existant?.id as string | undefined;
	if (!produitLocalId) {
		const [nouveau] = await tx`
			INSERT INTO produits_locaux (id, exploitation_id, nom_saisi, amm_saisi,
				cree_le_client, modifie_le_client, modifie_par)
			VALUES (gen_random_uuid(), ${exploitationId}, ${nomSaisi}, ${ammSaisi},
				now(), now(), ${utilisateurId})
			RETURNING id`;
		produitLocalId = nouveau.id as string;
	}
	return { produitNom: nomSaisi, numeroAmm: ammSaisi, ephyProduitId: null, produitLocalId };
}

export async function creerTraitements(
	utilisateurId: string,
	exploitationId: string,
	donnees: unknown
) {
	const contexte = await verifierMembre(utilisateurId, exploitationId);
	const saisie = valider(schemaCreation, donnees);

	// Les parcelles doivent appartenir au tenant, être vivantes et non verrouillées.
	const ids = saisie.lignes.map((l) => l.parcelleId);
	const parcelles = await sqlClient()`
		SELECT id, exploitation_id, culture, statut_bio, verrouillee_le
		FROM parcelles WHERE id = ANY(${ids}) AND supprime_le IS NULL`;
	const parIdParcelle = new Map(parcelles.map((p) => [p.id as string, p]));
	for (const id of ids) {
		const p = parIdParcelle.get(id);
		if (!p || p.exploitation_id !== exploitationId) throw Erreurs.accesRefuse();
		if (p.verrouillee_le) {
			throw new ErreurMetier(
				'parcelle_verrouillee',
				'Cette parcelle est en lecture seule depuis le passage en formule gratuite. Réabonnez-vous pour y saisir des traitements.',
				403
			);
		}
	}

	const auteurNom = nomAuteur(contexte.utilisateur);
	const groupeSaisieId = crypto.randomUUID();

	try {
		return await sqlClient().begin(async (tx) => {
			const produit = await resoudreProduit(tx, exploitationId, utilisateurId, saisie.produit);
			const creees: { id: string; parcelleId: string }[] = [];
			for (const ligne of saisie.lignes) {
				const parcelle = parIdParcelle.get(ligne.parcelleId)!;
				const [t] = await tx`
					INSERT INTO traitements (id, exploitation_id, parcelle_id, groupe_saisie_id,
						produit_nom, numero_amm, ephy_produit_id, produit_local_id,
						dose_valeur, dose_unite, culture, ephy_usage_id, usage_libelle, statut_bio,
						date_traitement, heure_traitement, surface_traitee_ha, volume_traite_l,
						commentaire, auteur_id, auteur_nom,
						cree_le_client, modifie_le_client, modifie_par)
					VALUES (gen_random_uuid(), ${exploitationId}, ${ligne.parcelleId}, ${groupeSaisieId},
						${produit.produitNom}, ${produit.numeroAmm}, ${produit.ephyProduitId},
						${produit.produitLocalId},
						${saisie.doseValeur}, ${saisie.doseUnite}, ${parcelle.culture},
						${saisie.produit.ephyUsageId ?? null}, ${saisie.usageLibelle ?? null},
						${parcelle.statut_bio},
						${saisie.dateTraitement}, ${saisie.heureTraitement ?? null},
						${ligne.surfaceTraiteeHa ?? null}, ${ligne.volumeTraiteL ?? null},
						${saisie.commentaire ?? null}, ${utilisateurId}, ${auteurNom},
						now(), now(), ${utilisateurId})
					RETURNING id, parcelle_id`;
				creees.push({ id: t.id as string, parcelleId: t.parcelle_id as string });
			}
			return creees;
		});
	} catch (e) {
		traduireErreurPg(e);
	}
}

export async function listerTraitements(
	utilisateurId: string,
	exploitationId: string,
	filtres: { campagneId?: number; parcelleId?: string }
) {
	const contexte = await verifierMembre(utilisateurId, exploitationId);

	// Verrou de lecture du tier gratuit : campagne courante uniquement (doc 04 § 13.3).
	let campagneImposee: number | null = null;
	if (contexte.formule === 'gratuit') campagneImposee = await campagneCourante();
	const campagneFiltre = campagneImposee ?? filtres.campagneId ?? null;

	const sql = sqlClient();
	const lignes = await sql`
		SELECT id, parcelle_id, groupe_saisie_id, campagne_id, produit_nom, numero_amm,
			ephy_produit_id, produit_local_id, dose_valeur, dose_unite, culture,
			usage_libelle, statut_bio, date_traitement, heure_traitement,
			surface_traitee_ha, volume_traite_l, commentaire, auteur_nom, version
		FROM traitements
		WHERE exploitation_id = ${exploitationId}
			AND supprime_le IS NULL
			${campagneFiltre !== null ? sql`AND campagne_id = ${campagneFiltre}` : sql``}
			${filtres.parcelleId ? sql`AND parcelle_id = ${filtres.parcelleId}` : sql``}
		ORDER BY date_traitement DESC, heure_traitement DESC NULLS LAST`;
	return lignes.map((t) => ({
		id: t.id as string,
		parcelleId: t.parcelle_id as string,
		groupeSaisieId: t.groupe_saisie_id as string | null,
		campagneId: t.campagne_id as number,
		produitNom: t.produit_nom as string,
		numeroAmm: t.numero_amm as string | null,
		doseValeur: t.dose_valeur as string,
		doseUnite: t.dose_unite as string,
		culture: t.culture as string,
		usageLibelle: t.usage_libelle as string | null,
		statutBio: t.statut_bio as string,
		dateTraitement: t.date_traitement as string,
		heureTraitement: t.heure_traitement as string | null,
		surfaceTraiteeHa: t.surface_traitee_ha as string | null,
		volumeTraiteL: t.volume_traite_l as string | null,
		commentaire: t.commentaire as string | null,
		auteurNom: t.auteur_nom as string,
		version: t.version as number
	}));
}

async function chargerTraitementPourEcriture(utilisateurId: string, traitementId: string) {
	const [ligne] = await sqlClient()`
		SELECT * FROM traitements WHERE id = ${traitementId} AND supprime_le IS NULL`;
	if (!ligne) throw Erreurs.introuvable();
	const contexte = await verifierMembre(utilisateurId, ligne.exploitation_id);
	return { ligne, contexte };
}

export async function modifierTraitement(
	utilisateurId: string,
	traitementId: string,
	donnees: unknown
) {
	const patch = valider(schemaModification, donnees);
	const { ligne, contexte } = await chargerTraitementPourEcriture(utilisateurId, traitementId);

	try {
		await sqlClient().begin(async (tx) => {
			await archiverRevision(tx, {
				exploitationId: ligne.exploitation_id,
				entiteType: 'traitement',
				entiteId: traitementId,
				ligneAvant: ligne as never,
				origine: 'modification',
				auteurId: utilisateurId,
				auteurNom: nomAuteur(contexte.utilisateur)
			});
			await tx`
				UPDATE traitements SET
					dose_valeur = COALESCE(${patch.doseValeur ?? null}, dose_valeur),
					dose_unite = COALESCE(${patch.doseUnite ?? null}, dose_unite),
					usage_libelle = CASE WHEN ${patch.usageLibelle !== undefined} THEN ${patch.usageLibelle ?? null} ELSE usage_libelle END,
					date_traitement = COALESCE(${patch.dateTraitement ?? null}, date_traitement),
					heure_traitement = CASE WHEN ${patch.heureTraitement !== undefined} THEN ${patch.heureTraitement ?? null} ELSE heure_traitement END,
					surface_traitee_ha = CASE WHEN ${patch.surfaceTraiteeHa !== undefined} THEN ${patch.surfaceTraiteeHa ?? null} ELSE surface_traitee_ha END,
					volume_traite_l = CASE WHEN ${patch.volumeTraiteL !== undefined} THEN ${patch.volumeTraiteL ?? null} ELSE volume_traite_l END,
					culture = COALESCE(${patch.culture ?? null}, culture),
					commentaire = CASE WHEN ${patch.commentaire !== undefined} THEN ${patch.commentaire ?? null} ELSE commentaire END,
					version = version + 1,
					modifie_le_client = now(),
					modifie_par = ${utilisateurId}
				WHERE id = ${traitementId}`;
		});
	} catch (e) {
		traduireErreurPg(e);
	}
}

export async function supprimerTraitement(utilisateurId: string, traitementId: string) {
	const { ligne, contexte } = await chargerTraitementPourEcriture(utilisateurId, traitementId);
	await sqlClient().begin(async (tx) => {
		await archiverRevision(tx, {
			exploitationId: ligne.exploitation_id,
			entiteType: 'traitement',
			entiteId: traitementId,
			ligneAvant: ligne as never,
			origine: 'suppression',
			auteurId: utilisateurId,
			auteurNom: nomAuteur(contexte.utilisateur)
		});
		await tx`
			UPDATE traitements SET
				supprime_le = now(), supprime_par = ${utilisateurId},
				version = version + 1, modifie_le_client = now(), modifie_par = ${utilisateurId}
			WHERE id = ${traitementId}`;
	});
}
