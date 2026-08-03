import { createHash } from 'node:crypto';
import { z } from 'zod';
import { sqlClient } from '$lib/server/db/client';
import { ErreurMetier, Erreurs } from '$lib/server/erreurs';
import { verifierMembre, campagneCourante } from '$lib/server/registre/acces';
import { extraireRegistre, type FiltresExtraction } from './extraction';
import { trouverAdaptateur } from './adaptateurs';
import { genererIntegralJson, genererIntegralCsv } from './integral';

/**
 * Générateurs d'export intégral (E-25) : le type 'integral' ne projette pas des
 * lignes de registre mais TOUTES les données du tenant — chemin dédié, un
 * générateur par format publié dans `formats_export`.
 */
const GENERATEURS_INTEGRAL: Record<
	string,
	{ version: number; generer(id: string): Promise<string>; nomFichier: string; typeMime: string }
> = {
	integral_json: {
		version: 1,
		generer: genererIntegralJson,
		nomFichier: 'pulvo-integral-v1.json',
		typeMime: 'application/json; charset=utf-8'
	},
	integral_csv: {
		version: 1,
		generer: genererIntegralCsv,
		nomFichier: 'pulvo-integral-csv-v1.zip',
		typeMime: 'application/zip'
	}
};

const schemaParams = z.object({
	type: z.enum(['registre', 'integral']),
	formatCode: z.string(),
	formatVersion: z.number().int(),
	periodeDebut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
	periodeFin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
	campagneId: z.number().int().optional(),
	parcelleId: z.string().uuid().optional()
});

export async function genererExport(
	utilisateurId: string,
	exploitationId: string,
	paramsBruts: unknown
) {
	const parse = schemaParams.safeParse(paramsBruts);
	if (!parse.success) throw Erreurs.payloadInvalide(parse.error.issues[0]?.message);
	const params = parse.data;

	const contexte = await verifierMembre(utilisateurId, exploitationId);

	// Préconditions E-16 : e-mail vérifié, puis SIRET (mention obligatoire de l'arrêté).
	const [u] = await sqlClient()`
		SELECT email_verifie_le FROM utilisateurs WHERE id = ${utilisateurId}`;
	if (!u?.email_verifie_le) {
		throw new ErreurMetier(
			'email_non_verifie',
			'Confirmez votre adresse e-mail avant d’exporter votre registre. Nous venons de vous renvoyer le lien.',
			403
		);
	}
	const [e] = await sqlClient()`
		SELECT siret, nom FROM exploitations WHERE id = ${exploitationId} AND supprime_le IS NULL`;
	if (params.type === 'registre' && !e?.siret) {
		throw new ErreurMetier(
			'siret_manquant',
			'Le SIRET de votre exploitation est une mention obligatoire du registre. Renseignez-le une seule fois, il figurera sur tous vos exports.',
			400
		);
	}

	// Le format doit être publié et actif (doc 04 § 7.1, 12.4).
	const [format] = await sqlClient()`
		SELECT code, version FROM formats_export
		WHERE code = ${params.formatCode} AND version = ${params.formatVersion} AND statut = 'actif'`;

	// L'export intégral (E-25) suit un chemin dédié : il ne projette pas des
	// lignes de registre mais TOUTES les données du tenant.
	if (params.type === 'integral') {
		const generateur = format ? GENERATEURS_INTEGRAL[params.formatCode] : undefined;
		if (!generateur || generateur.version !== params.formatVersion) {
			throw Erreurs.payloadInvalide('Ce format d’export n’existe pas ou n’est plus proposé.');
		}
		const contenu = await generateur.generer(exploitationId);
		const sommeControle = createHash('sha256').update(contenu).digest('hex');
		const [{ nb }] = await sqlClient()`
			SELECT count(*)::int AS nb FROM traitements
			WHERE exploitation_id = ${exploitationId} AND supprime_le IS NULL`;
		await sqlClient()`
			INSERT INTO exports_generes (id, exploitation_id, utilisateur_id, type,
				format_code, format_version, filtres, nb_traitements, somme_controle, origine, genere_le)
			VALUES (gen_random_uuid(), ${exploitationId}, ${utilisateurId}, 'integral',
				${params.formatCode}, ${params.formatVersion}, '{}', ${nb}, ${sommeControle}, 'serveur', now())`;
		return {
			contenu,
			nomFichier: generateur.nomFichier,
			typeMime: generateur.typeMime,
			sommeControle,
			nbTraitements: nb as number
		};
	}

	const adaptateur = format ? trouverAdaptateur(params.formatCode, params.formatVersion) : undefined;
	if (!adaptateur) {
		throw Erreurs.payloadInvalide('Ce format d’export n’existe pas ou n’est plus proposé.');
	}

	// Verrou de lecture du tier gratuit : le registre exportable est celui de la
	// campagne courante (l'export intégral E-25, lui, n'est jamais restreint).
	const filtres: FiltresExtraction = {
		periodeDebut: params.periodeDebut,
		periodeFin: params.periodeFin,
		campagneId: params.campagneId,
		parcelleId: params.parcelleId
	};
	if (contexte.formule === 'gratuit' && params.type === 'registre') {
		filtres.campagneId = (await campagneCourante()) ?? undefined;
	}

	const lignes = await extraireRegistre(exploitationId, filtres);
	const contenu = await adaptateur.generer(lignes, {
		exploitationNom: e.nom as string,
		siret: (e.siret as string | null) ?? null
	});
	const sommeControle = createHash('sha256').update(contenu).digest('hex');

	const nomFichier = `pulvo-${params.type}-${params.formatCode.replace(/_/g, '-')}-v${params.formatVersion}.${adaptateur.extension}`;

	await sqlClient()`
		INSERT INTO exports_generes (id, exploitation_id, utilisateur_id, type,
			format_code, format_version, periode_debut, periode_fin, filtres,
			nb_traitements, somme_controle, origine, genere_le)
		VALUES (gen_random_uuid(), ${exploitationId}, ${utilisateurId}, ${params.type},
			${params.formatCode}, ${params.formatVersion},
			${params.periodeDebut ?? null}, ${params.periodeFin ?? null},
			${sqlClient().json(filtres as never)},
			${lignes.length}, ${sommeControle}, 'serveur', now())`;

	return {
		contenu,
		nomFichier,
		typeMime: adaptateur.typeMime,
		sommeControle,
		nbTraitements: lignes.length
	};
}

export async function listerExports(utilisateurId: string, exploitationId: string) {
	await verifierMembre(utilisateurId, exploitationId);
	return sqlClient()`
		SELECT id, type, format_code, format_version, periode_debut, periode_fin,
			nb_traitements, somme_controle, origine, genere_le
		FROM exports_generes
		WHERE exploitation_id = ${exploitationId}
		ORDER BY genere_le DESC
		LIMIT 100`;
}
