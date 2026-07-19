import { z } from 'zod';
import { sqlClient } from '$lib/server/db/client';
import { ErreurMetier, Erreurs } from '$lib/server/erreurs';
import { verifierMembre, nomAuteur, type ContexteMembre } from './acces';
import { archiverRevision } from './revisions';

export const QUOTA_PARCELLES_GRATUIT = 3;

const surfaceValide = z
	.string()
	.or(z.number())
	.transform((v) => String(v))
	.refine((v) => Number(v) > 0 && Number.isFinite(Number(v)), {
		message: 'La surface doit être un nombre positif.'
	});

const schemaCreation = z.object({
	nom: z.string().trim().min(1, 'Le nom de la parcelle est requis.'),
	surfaceHa: surfaceValide,
	culture: z.string().trim().min(1, 'La culture est requise.'),
	referenceIlotPac: z.string().trim().nullable().optional(),
	statutBio: z.enum(['conventionnel', 'conversion', 'bio']).default('conventionnel')
});

const schemaModification = z.object({
	nom: z.string().trim().min(1).optional(),
	surfaceHa: surfaceValide.optional(),
	culture: z.string().trim().min(1).optional(),
	referenceIlotPac: z.string().trim().nullable().optional(),
	statutBio: z.enum(['conventionnel', 'conversion', 'bio']).optional(),
	archivee: z.boolean().optional()
});

function valider<T>(schema: z.ZodType<T>, donnees: unknown): T {
	const res = schema.safeParse(donnees);
	if (!res.success) throw Erreurs.payloadInvalide(res.error.issues[0]?.message);
	return res.data;
}

/** Le quota gratuit compte les parcelles actives (ni supprimées, ni verrouillées). */
export async function verifierQuotaParcelles(contexte: ContexteMembre) {
	if (contexte.formule !== 'gratuit') return;
	const [{ nb }] = await sqlClient()`
		SELECT count(*)::int AS nb FROM parcelles
		WHERE exploitation_id = ${contexte.exploitationId}
			AND supprime_le IS NULL AND verrouillee_le IS NULL`;
	if (nb >= QUOTA_PARCELLES_GRATUIT) {
		throw new ErreurMetier(
			'quota_parcelles',
			'Votre formule gratuite est limitée à 3 parcelles. Passez à Pulvo Standard pour en ajouter d’autres — vos données restent intactes.',
			403
		);
	}
}

export async function creerParcelle(
	utilisateurId: string,
	exploitationId: string,
	donnees: unknown
) {
	const contexte = await verifierMembre(utilisateurId, exploitationId);
	const p = valider(schemaCreation, donnees);
	await verifierQuotaParcelles(contexte);

	const [ligne] = await sqlClient()`
		INSERT INTO parcelles (id, exploitation_id, nom, surface_ha, culture,
			reference_ilot_pac, statut_bio, cree_le_client, modifie_le_client, modifie_par)
		VALUES (gen_random_uuid(), ${exploitationId}, ${p.nom}, ${p.surfaceHa}, ${p.culture},
			${p.referenceIlotPac ?? null}, ${p.statutBio}, now(), now(), ${utilisateurId})
		RETURNING id, nom, surface_ha, culture, reference_ilot_pac, statut_bio, version`;
	return versParcelle(ligne);
}

export async function listerParcelles(utilisateurId: string, exploitationId: string) {
	await verifierMembre(utilisateurId, exploitationId);
	const lignes = await sqlClient()`
		SELECT id, nom, surface_ha, culture, reference_ilot_pac, statut_bio,
			archivee_le, verrouillee_le, version
		FROM parcelles
		WHERE exploitation_id = ${exploitationId} AND supprime_le IS NULL
		ORDER BY nom`;
	return lignes.map(versParcelle);
}

async function chargerParcellePourEcriture(utilisateurId: string, parcelleId: string) {
	const [ligne] = await sqlClient()`
		SELECT * FROM parcelles WHERE id = ${parcelleId} AND supprime_le IS NULL`;
	if (!ligne) throw Erreurs.introuvable();
	const contexte = await verifierMembre(utilisateurId, ligne.exploitation_id);
	return { ligne, contexte };
}

export async function modifierParcelle(utilisateurId: string, parcelleId: string, donnees: unknown) {
	const patch = valider(schemaModification, donnees);
	const { ligne, contexte } = await chargerParcellePourEcriture(utilisateurId, parcelleId);

	await sqlClient().begin(async (tx) => {
		await archiverRevision(tx, {
			exploitationId: ligne.exploitation_id,
			entiteType: 'parcelle',
			entiteId: parcelleId,
			ligneAvant: ligne as never,
			origine: 'modification',
			auteurId: utilisateurId,
			auteurNom: nomAuteur(contexte.utilisateur)
		});
		await tx`
			UPDATE parcelles SET
				nom = COALESCE(${patch.nom ?? null}, nom),
				surface_ha = COALESCE(${patch.surfaceHa ?? null}, surface_ha),
				culture = COALESCE(${patch.culture ?? null}, culture),
				reference_ilot_pac = CASE WHEN ${patch.referenceIlotPac !== undefined} THEN ${patch.referenceIlotPac ?? null} ELSE reference_ilot_pac END,
				statut_bio = COALESCE(${patch.statutBio ?? null}, statut_bio),
				archivee_le = CASE
					WHEN ${patch.archivee === true} THEN COALESCE(archivee_le, now())
					WHEN ${patch.archivee === false} THEN NULL
					ELSE archivee_le END,
				version = version + 1,
				modifie_le_client = now(),
				modifie_par = ${utilisateurId}
			WHERE id = ${parcelleId}`;
	});
}

export async function supprimerParcelle(utilisateurId: string, parcelleId: string) {
	const { ligne, contexte } = await chargerParcellePourEcriture(utilisateurId, parcelleId);
	await sqlClient().begin(async (tx) => {
		await archiverRevision(tx, {
			exploitationId: ligne.exploitation_id,
			entiteType: 'parcelle',
			entiteId: parcelleId,
			ligneAvant: ligne as never,
			origine: 'suppression',
			auteurId: utilisateurId,
			auteurNom: nomAuteur(contexte.utilisateur)
		});
		await tx`
			UPDATE parcelles SET
				supprime_le = now(), supprime_par = ${utilisateurId},
				version = version + 1, modifie_le_client = now(), modifie_par = ${utilisateurId}
			WHERE id = ${parcelleId}`;
	});
}

function versParcelle(l: Record<string, unknown>) {
	return {
		id: l.id as string,
		nom: l.nom as string,
		surfaceHa: l.surface_ha as string,
		culture: l.culture as string,
		referenceIlotPac: (l.reference_ilot_pac as string | null) ?? null,
		statutBio: l.statut_bio as 'conventionnel' | 'conversion' | 'bio',
		archiveeLe: (l.archivee_le as string | null) ?? null,
		verrouilleeLe: (l.verrouillee_le as string | null) ?? null,
		version: l.version as number
	};
}
