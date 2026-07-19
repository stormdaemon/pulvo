/**
 * Moteur de synchronisation offline — implémentation fidèle du doc 04 § 11.
 *
 * Principes :
 * - idempotence portée par les PK : rejouer un lot ou une opération renvoie le
 *   résultat enregistré, sans rien réappliquer (§ 11.4) ;
 * - LWW sur l'horloge CLIENT plafonnée à l'horloge serveur (§ 11.3) : une horloge
 *   dans le futur est corrigée, une horloge en retard perd ses conflits (les
 *   versions perdantes restent rétablissables) ;
 * - `version_base` détecte la concurrence réelle : sans écriture croisée, pas de
 *   conflit signalé ;
 * - un rejet métier ne détruit RIEN : la donnée reste sur l'appareil, le serveur
 *   trace le rejet et sa raison (§ 11.5) ;
 * - tout le lot est traité dans UNE transaction ; chaque opération dans un
 *   savepoint (un échec d'opération n'invalide pas le lot).
 */
import { z } from 'zod';
import type { TransactionSql } from 'postgres';
import { sqlClient } from '$lib/server/db/client';
import { Erreurs } from '$lib/server/erreurs';
import { archiverRevision, type OrigineRevision } from '$lib/server/registre/revisions';
import { nomAuteur } from '$lib/server/registre/acces';
import { QUOTA_PARCELLES_GRATUIT } from '$lib/server/registre/parcelles';

// ---------------------------------------------------------------------------
// Types et validation d'enveloppe
// ---------------------------------------------------------------------------

const schemaLot = z.object({
	id: z.string().uuid(),
	appareil: z.object({
		id: z.string().uuid(),
		nomUsuel: z.string().nullable().optional(),
		userAgent: z.string().nullable().optional(),
		versionEphyLocale: z.string().nullable().optional()
	}),
	horlogeClient: z.string().datetime(),
	operations: z.array(
		z.object({
			id: z.string().uuid(),
			entiteType: z.enum(['parcelle', 'traitement', 'produit_local']),
			entiteId: z.string().uuid(),
			action: z.enum(['creation', 'modification', 'suppression', 'restauration']),
			chargeUtile: z.record(z.string(), z.unknown())
		})
	)
});

export type Lot = z.infer<typeof schemaLot>;

export interface ResultatOperation {
	operationId: string;
	entiteId: string;
	resultat: 'appliquee' | 'ignoree_deja_traitee' | 'gagnante_conflit' | 'perdante_conflit' | 'rejetee';
	codeRejet?: string;
	versionServeur?: number;
}

class RejetMetier extends Error {
	constructor(public readonly codeRejet: string) {
		super(codeRejet);
	}
}

const TABLES = { parcelle: 'parcelles', traitement: 'traitements', produit_local: 'produits_locaux' } as const;

/** Colonnes acceptées depuis la charge utile, par entité (le reste est ignoré). */
const COLONNES_MUTABLES: Record<keyof typeof TABLES, string[]> = {
	parcelle: ['nom', 'surface_ha', 'culture', 'reference_ilot_pac', 'statut_bio', 'archivee_le'],
	produit_local: ['nom_saisi', 'amm_saisi'],
	traitement: [
		'parcelle_id', 'groupe_saisie_id', 'produit_nom', 'numero_amm', 'ephy_produit_id',
		'produit_local_id', 'dose_valeur', 'dose_unite', 'culture', 'ephy_usage_id',
		'usage_libelle', 'statut_bio', 'date_traitement', 'heure_traitement',
		'surface_traitee_ha', 'volume_traite_l', 'commentaire'
	]
};

function extraireColonnes(charge: Record<string, unknown>, colonnes: string[]) {
	const extrait: Record<string, unknown> = {};
	for (const c of colonnes) if (c in charge) extrait[c] = charge[c];
	return extrait;
}

/** Plafonnement § 11.3 : une horloge client dans le futur est ramenée à maintenant. */
function plafonner(horlogeClient: unknown): Date {
	const d = new Date(String(horlogeClient ?? ''));
	const maintenant = new Date();
	if (Number.isNaN(d.getTime())) return maintenant;
	return d > maintenant ? maintenant : d;
}

// ---------------------------------------------------------------------------
// Traitement d'un lot
// ---------------------------------------------------------------------------

export async function traiterLot(utilisateurId: string, lotBrut: unknown) {
	const parse = schemaLot.safeParse(lotBrut);
	if (!parse.success) throw Erreurs.payloadInvalide(parse.error.issues[0]?.message);
	const lot = parse.data;

	// Tenant : l'exploitation active de l'utilisateur — jamais celle de la charge.
	const [membre] = await sqlClient()`
		SELECT e.id AS exploitation_id, e.formule, u.email, u.nom_affiche
		FROM membres_exploitation m
		JOIN exploitations e ON e.id = m.exploitation_id AND e.supprime_le IS NULL
		JOIN utilisateurs u ON u.id = m.utilisateur_id AND u.supprime_le IS NULL
		WHERE m.utilisateur_id = ${utilisateurId} AND m.retire_le IS NULL`;
	if (!membre) throw Erreurs.accesRefuse();
	const exploitationId = membre.exploitation_id as string;
	const formule = membre.formule as 'gratuit' | 'standard';
	const auteurNom = nomAuteur({ email: membre.email, nomAffiche: membre.nom_affiche });

	return sqlClient().begin(async (tx) => {
		// Appareil : upsert (l'id vient du client, il existe avant sa première synchro).
		await tx`
			INSERT INTO appareils (id, utilisateur_id, nom_usuel, user_agent, version_ephy_locale, derniere_synchro_le)
			VALUES (${lot.appareil.id}, ${utilisateurId}, ${lot.appareil.nomUsuel ?? null},
				${lot.appareil.userAgent ?? null}, ${lot.appareil.versionEphyLocale ?? null}, now())
			ON CONFLICT (id) DO UPDATE SET
				derniere_synchro_le = now(),
				version_ephy_locale = COALESCE(EXCLUDED.version_ephy_locale, appareils.version_ephy_locale)`;

		// Idempotence de LOT : déjà connu → renvoyer les résultats enregistrés.
		const [lotExistant] = await tx`SELECT id, recu_le FROM sync_lots WHERE id = ${lot.id}`;
		if (lotExistant) {
			const resultats = await rejouerResultats(tx, lot);
			return reponse(lot, resultats, lotExistant.recu_le as Date);
		}

		const [lotInsere] = await tx`
			INSERT INTO sync_lots (id, appareil_id, utilisateur_id, horloge_client, nb_operations)
			VALUES (${lot.id}, ${lot.appareil.id}, ${utilisateurId}, ${lot.horlogeClient}, ${lot.operations.length})
			RETURNING recu_le`;

		const contexte = {
			utilisateurId, exploitationId, formule, auteurNom,
			appareilId: lot.appareil.id
		};

		const resultats: ResultatOperation[] = [];
		for (const op of lot.operations) {
			// Idempotence d'OPÉRATION : déjà traitée (dans un lot antérieur) → résultat enregistré.
			const [opExistante] = await tx`
				SELECT resultat, code_rejet FROM sync_operations WHERE id = ${op.id}`;
			if (opExistante) {
				resultats.push({
					operationId: op.id,
					entiteId: op.entiteId,
					resultat: opExistante.resultat,
					...(opExistante.code_rejet ? { codeRejet: opExistante.code_rejet } : {})
				});
				continue;
			}

			let resultat: ResultatOperation;
			try {
				resultat = await tx.savepoint((sp) => appliquerOperation(sp, contexte, op));
			} catch (e) {
				if (e instanceof RejetMetier) {
					resultat = { operationId: op.id, entiteId: op.entiteId, resultat: 'rejetee', codeRejet: e.codeRejet };
				} else if (estErreurPg(e)) {
					resultat = {
						operationId: op.id, entiteId: op.entiteId, resultat: 'rejetee',
						codeRejet: codePg(e) === 'P0002' ? 'campagne_inconnue' : 'charge_invalide'
					};
				} else {
					throw e;
				}
			}

			await tx`
				INSERT INTO sync_operations (id, lot_id, entite_type, entite_id, action, charge_utile, resultat, code_rejet)
				VALUES (${op.id}, ${lot.id}, ${op.entiteType}, ${op.entiteId}, ${op.action},
					${tx.json(op.chargeUtile as never)}, ${resultat.resultat}, ${resultat.codeRejet ?? null})`;
			resultats.push(resultat);
		}

		const statut = resultats.some((r) => r.resultat === 'rejetee') ? 'partiel' : 'traite';
		await tx`UPDATE sync_lots SET statut = ${statut}, traite_le = now() WHERE id = ${lot.id}`;

		return reponse(lot, resultats, lotInsere.recu_le as Date);
	});
}

function reponse(lot: Lot, resultats: ResultatOperation[], recuLe: Date) {
	return {
		lotId: lot.id,
		resultats,
		decalageHorlogeSecondes: (recuLe.getTime() - new Date(lot.horlogeClient).getTime()) / 1000
	};
}

async function rejouerResultats(tx: TransactionSql, lot: Lot): Promise<ResultatOperation[]> {
	const enregistrees = await tx`
		SELECT id, entite_id, resultat, code_rejet FROM sync_operations
		WHERE id = ANY(${lot.operations.map((o) => o.id)})`;
	const parId = new Map(enregistrees.map((o) => [o.id as string, o]));

	// La version courante des entités appliquées accompagne le rejeu : c'est ce
	// dont le client a besoin pour remettre à jour ses version_base.
	const versions = new Map<string, number>();
	for (const type of Object.keys(TABLES) as (keyof typeof TABLES)[]) {
		const ids = lot.operations.filter((o) => o.entiteType === type).map((o) => o.entiteId);
		if (ids.length === 0) continue;
		const lignes = await tx`SELECT id, version FROM ${tx(TABLES[type])} WHERE id = ANY(${ids})`;
		for (const l of lignes) versions.set(`${type}:${l.id}`, l.version as number);
	}

	return lot.operations.map((op) => {
		const e = parId.get(op.id);
		const resultat = (e?.resultat ?? 'ignoree_deja_traitee') as ResultatOperation['resultat'];
		const version = versions.get(`${op.entiteType}:${op.entiteId}`);
		return {
			operationId: op.id,
			entiteId: op.entiteId,
			resultat,
			...(e?.code_rejet ? { codeRejet: e.code_rejet as string } : {}),
			...(version !== undefined && (resultat === 'appliquee' || resultat === 'gagnante_conflit')
				? { versionServeur: version }
				: {})
		};
	});
}

// ---------------------------------------------------------------------------
// Application d'une opération (algorithme § 11.4)
// ---------------------------------------------------------------------------

interface Contexte {
	utilisateurId: string;
	exploitationId: string;
	formule: 'gratuit' | 'standard';
	auteurNom: string;
	appareilId: string;
}

async function appliquerOperation(
	tx: TransactionSql,
	ctx: Contexte,
	op: Lot['operations'][number]
): Promise<ResultatOperation> {
	if (op.action === 'creation') return creerEntite(tx, ctx, op);
	return modifierEntite(tx, ctx, op);
}

async function creerEntite(
	tx: TransactionSql,
	ctx: Contexte,
	op: Lot['operations'][number]
): Promise<ResultatOperation> {
	const charge = op.chargeUtile;
	const horloge = plafonner(charge.modifie_le_client);
	const commun = {
		id: op.entiteId,
		exploitation_id: ctx.exploitationId,
		cree_le_client: plafonner(charge.cree_le_client),
		modifie_le_client: horloge,
		modifie_par: ctx.utilisateurId,
		appareil_id: ctx.appareilId
	};

	let insere: { length: number };
	if (op.entiteType === 'parcelle') {
		await verifierQuotaSync(tx, ctx);
		insere = await tx`
			INSERT INTO parcelles ${tx({ ...commun, ...extraireColonnes(charge, COLONNES_MUTABLES.parcelle) } as never)}
			ON CONFLICT (id) DO NOTHING RETURNING id`;
	} else if (op.entiteType === 'produit_local') {
		insere = await tx`
			INSERT INTO produits_locaux ${tx({ ...commun, ...extraireColonnes(charge, COLONNES_MUTABLES.produit_local) } as never)}
			ON CONFLICT (id) DO NOTHING RETURNING id`;
	} else {
		const colonnes = await preparerCreationTraitement(tx, ctx, charge);
		insere = await tx`
			INSERT INTO traitements ${tx({ ...commun, ...colonnes, auteur_id: ctx.utilisateurId, auteur_nom: ctx.auteurNom } as never)}
			ON CONFLICT (id) DO NOTHING RETURNING id`;
	}

	if (insere.length === 0) {
		return { operationId: op.id, entiteId: op.entiteId, resultat: 'ignoree_deja_traitee' };
	}
	return { operationId: op.id, entiteId: op.entiteId, resultat: 'appliquee', versionServeur: 1 };
}

/** Quota du tier gratuit, revérifié à la synchro (§ 11.5 — sad path E-13). */
async function verifierQuotaSync(tx: TransactionSql, ctx: Contexte) {
	if (ctx.formule !== 'gratuit') return;
	const [{ nb }] = await tx`
		SELECT count(*)::int AS nb FROM parcelles
		WHERE exploitation_id = ${ctx.exploitationId}
			AND supprime_le IS NULL AND verrouillee_le IS NULL`;
	if (nb >= QUOTA_PARCELLES_GRATUIT) throw new RejetMetier('quota_parcelles');
}

async function preparerCreationTraitement(
	tx: TransactionSql,
	ctx: Contexte,
	charge: Record<string, unknown>
) {
	const colonnes = extraireColonnes(charge, COLONNES_MUTABLES.traitement);

	// La parcelle doit appartenir au tenant, être vivante et non verrouillée.
	const [parcelle] = await tx`
		SELECT id, verrouillee_le FROM parcelles
		WHERE id = ${String(colonnes.parcelle_id ?? '')} AND exploitation_id = ${ctx.exploitationId}
			AND supprime_le IS NULL`;
	if (!parcelle) throw new RejetMetier('parcelle_inconnue');
	if (parcelle.verrouillee_le) throw new RejetMetier('parcelle_verrouillee');

	// Produit : FK explicite fournie, ou produit local embarqué (réutilisé si existant).
	if (!colonnes.ephy_produit_id && !colonnes.produit_local_id) {
		const local = charge.produit_local as { nom_saisi?: string; amm_saisi?: string | null } | undefined;
		if (!local?.nom_saisi) throw new RejetMetier('charge_invalide');
		const [existant] = await tx`
			SELECT id FROM produits_locaux
			WHERE exploitation_id = ${ctx.exploitationId} AND nom_saisi = ${local.nom_saisi}
				AND amm_saisi IS NOT DISTINCT FROM ${local.amm_saisi ?? null} AND supprime_le IS NULL`;
		if (existant) {
			colonnes.produit_local_id = existant.id;
		} else {
			const [nouveau] = await tx`
				INSERT INTO produits_locaux (id, exploitation_id, nom_saisi, amm_saisi,
					cree_le_client, modifie_le_client, modifie_par, appareil_id)
				VALUES (gen_random_uuid(), ${ctx.exploitationId}, ${local.nom_saisi}, ${local.amm_saisi ?? null},
					now(), now(), ${ctx.utilisateurId}, ${ctx.appareilId})
				RETURNING id`;
			colonnes.produit_local_id = nouveau.id;
		}
	}

	// Une unité inédite saisie manuellement est référencée à la volée (doc 04 § 2.3).
	if (colonnes.dose_unite) {
		await tx`
			INSERT INTO unites_dose (code, libelle, source)
			VALUES (${String(colonnes.dose_unite)}, ${String(colonnes.dose_unite)}, 'manuel')
			ON CONFLICT (code) DO NOTHING`;
	}
	return colonnes;
}

async function modifierEntite(
	tx: TransactionSql,
	ctx: Contexte,
	op: Lot['operations'][number]
): Promise<ResultatOperation> {
	const table = TABLES[op.entiteType];
	const charge = op.chargeUtile;
	const versionBase = typeof charge.version_base === 'number' ? charge.version_base : null;
	if (versionBase === null) throw new RejetMetier('charge_invalide');

	// Verrou ligne : sérialise les lots concurrents (§ 11.4).
	const [ligne] = await tx`
		SELECT * FROM ${tx(table)}
		WHERE id = ${op.entiteId} AND exploitation_id = ${ctx.exploitationId}
		FOR UPDATE`;
	if (!ligne) throw new RejetMetier('entite_inconnue');

	const horlogeOp = plafonner(charge.modifie_le_client);
	const revisionCommune = {
		exploitationId: ctx.exploitationId,
		entiteType: op.entiteType,
		entiteId: op.entiteId,
		auteurId: ctx.utilisateurId,
		auteurNom: ctx.auteurNom,
		appareilId: ctx.appareilId
	};

	// --- Cas nominal : personne n'est passé entre --------------------------------
	if (versionBase === ligne.version) {
		const origine: OrigineRevision =
			op.action === 'modification' ? 'modification' : op.action === 'suppression' ? 'suppression' : 'restauration';
		await archiverRevision(tx, { ...revisionCommune, ligneAvant: ligne as never, origine });
		const version = await appliquer(tx, table, op, ctx, charge, horlogeOp, ligne);
		return { operationId: op.id, entiteId: op.entiteId, resultat: 'appliquee', versionServeur: version };
	}

	// --- Écriture concurrente détectée -------------------------------------------
	// E-14 cas particulier : modification d'une ligne supprimée ailleurs →
	// restauration + application, quel que soit le LWW.
	const modificationSurSupprime = ligne.supprime_le !== null && op.action === 'modification';

	const horlogeLigne = new Date(ligne.modifie_le_client as string);
	const gagneLww =
		horlogeOp.getTime() > horlogeLigne.getTime() ||
		(horlogeOp.getTime() === horlogeLigne.getTime() &&
			ctx.appareilId < String(ligne.appareil_id ?? '￿')); // départage déterministe § 11.3-4

	if (modificationSurSupprime || gagneLww) {
		const [revision] = await archiverRevisionEtRetourner(tx, {
			...revisionCommune, ligneAvant: ligne as never, origine: 'conflit'
		});
		const version = await appliquer(tx, table, op, ctx, charge, horlogeOp, ligne, {
			restaurer: modificationSurSupprime
		});
		await tx`
			INSERT INTO conflits_sync (exploitation_id, entite_type, entite_id, revision_perdante_id, type)
			VALUES (${ctx.exploitationId}, ${op.entiteType}, ${op.entiteId}, ${revision.id},
				${modificationSurSupprime ? 'modification_sur_supprime' : 'modification_concurrente'})`;
		return { operationId: op.id, entiteId: op.entiteId, resultat: 'gagnante_conflit', versionServeur: version };
	}

	// LWW perdu : la charge entrante est archivée (rétablissable), la ligne ne bouge pas —
	// mais la version est incrémentée : chaque écriture traitée consomme un numéro de
	// version, ce qui garantit l'unicité (entite, version) du journal.
	const [revision] = await tx`
		INSERT INTO revisions (exploitation_id, entite_type, entite_id, version, donnees,
			origine, auteur_id, auteur_nom, appareil_id, modifie_le_client)
		VALUES (${ctx.exploitationId}, ${op.entiteType}, ${op.entiteId}, ${ligne.version},
			${tx.json(charge as never)}, 'conflit', ${ctx.utilisateurId}, ${ctx.auteurNom},
			${ctx.appareilId}, ${horlogeOp})
		RETURNING id`;
	await tx`UPDATE ${tx(table)} SET version = version + 1 WHERE id = ${op.entiteId}`;
	await tx`
		INSERT INTO conflits_sync (exploitation_id, entite_type, entite_id, revision_perdante_id, type)
		VALUES (${ctx.exploitationId}, ${op.entiteType}, ${op.entiteId}, ${revision.id}, 'modification_concurrente')`;
	return { operationId: op.id, entiteId: op.entiteId, resultat: 'perdante_conflit' };
}

async function archiverRevisionEtRetourner(
	tx: TransactionSql,
	params: Parameters<typeof archiverRevision>[1]
) {
	await archiverRevision(tx, params);
	return tx`
		SELECT id FROM revisions
		WHERE entite_type = ${params.entiteType} AND entite_id = ${params.entiteId}
			AND version = ${params.ligneAvant.version}`;
}

/** Applique l'écriture (modification, suppression ou restauration) et renvoie la nouvelle version. */
async function appliquer(
	tx: TransactionSql,
	table: string,
	op: Lot['operations'][number],
	ctx: Contexte,
	charge: Record<string, unknown>,
	horlogeOp: Date,
	ligne: Record<string, unknown>,
	options: { restaurer?: boolean } = {}
): Promise<number> {
	const commun = {
		modifie_le_client: horlogeOp,
		modifie_par: ctx.utilisateurId,
		appareil_id: ctx.appareilId,
		version: (ligne.version as number) + 1
	};

	let colonnes: Record<string, unknown>;
	if (op.action === 'suppression') {
		colonnes = { ...commun, supprime_le: horlogeOp, supprime_par: ctx.utilisateurId };
	} else if (op.action === 'restauration') {
		colonnes = { ...commun, supprime_le: null, supprime_par: null };
	} else {
		colonnes = {
			...commun,
			...extraireColonnes(charge, COLONNES_MUTABLES[op.entiteType]),
			...(options.restaurer ? { supprime_le: null, supprime_par: null } : {})
		};
	}

	await tx`UPDATE ${tx(table)} SET ${tx(colonnes as never)} WHERE id = ${op.entiteId}`;
	return commun.version;
}

function estErreurPg(e: unknown): boolean {
	return typeof (e as { code?: unknown }).code === 'string';
}

function codePg(e: unknown): string {
	return (e as { code: string }).code;
}
