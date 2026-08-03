/**
 * Écritures locales du registre — « le mode offline n'est pas un mode » (E-12) :
 * chaque écriture atterrit dans IndexedDB en < 1 s, TOUJOURS, et pousse son
 * opération dans la file d'envoi. La synchronisation est l'affaire de sync.ts.
 */
import {
	prochainOrdre,
	type BaseLocale,
	type OperationLocale,
	type ParcelleLocale,
	type TraitementLocal
} from './db';

function maintenant(): string {
	return new Date().toISOString();
}

/**
 * Horodatage strictement croissant pour les révisions locales : deux
 * modifications dans la même milliseconde gardent un ordre total (l'historique
 * E-35 se trie dessus, sans exotisme de tri Dexie sur clés égales).
 */
let dernierHorodatageRevision = 0;
function maintenantMonotone(): string {
	dernierHorodatageRevision = Math.max(Date.now(), dernierHorodatageRevision + 1);
	return new Date(dernierHorodatageRevision).toISOString();
}

/** Colonnes locales `_*` exclues de toute charge utile envoyée au serveur. */
function versCharge(entite: Record<string, unknown>): Record<string, unknown> {
	const charge: Record<string, unknown> = {};
	for (const [cle, valeur] of Object.entries(entite)) {
		if (!cle.startsWith('_')) charge[cle] = valeur;
	}
	return charge;
}

async function empiler(
	db: BaseLocale,
	op: Omit<OperationLocale, 'id' | 'ordre' | 'creeLe'>
): Promise<void> {
	await db.operations.add({
		...op,
		id: crypto.randomUUID(),
		ordre: await prochainOrdre(db),
		creeLe: maintenant()
	});
}

/**
 * Instantané de la version remplacée, consultable hors ligne dans
 * l'« Historique des modifications » (E-35). Même esprit que la table
 * `revisions` serveur : on garde ce qui était écrit avant.
 */
async function archiverRevisionLocale(
	db: BaseLocale,
	entiteType: 'parcelle' | 'traitement',
	entiteId: string,
	versionBase: number,
	avant: Record<string, unknown>,
	auteurNom?: string | null
): Promise<void> {
	await db.revisions.add({
		id: crypto.randomUUID(),
		entite_type: entiteType,
		entite_id: entiteId,
		version_base: versionBase,
		donnees: versCharge(avant),
		auteur_nom: auteurNom ?? null,
		detecte_le: maintenantMonotone()
	});
}

// ---------------------------------------------------------------------------
// Parcelles
// ---------------------------------------------------------------------------

export async function creerParcelleLocale(
	db: BaseLocale,
	donnees: Pick<ParcelleLocale, 'nom' | 'surface_ha' | 'culture' | 'statut_bio'> &
		Partial<ParcelleLocale>
): Promise<ParcelleLocale> {
	const t = maintenant();
	const parcelle: ParcelleLocale = {
		reference_ilot_pac: null,
		...donnees,
		id: crypto.randomUUID(),
		version: 1,
		cree_le_client: t,
		modifie_le_client: t,
		supprime_le: null,
		_statut: 'en_attente'
	};
	await db.transaction('rw', db.parcelles, db.operations, async () => {
		await db.parcelles.add(parcelle);
		await empiler(db, {
			entiteType: 'parcelle',
			entiteId: parcelle.id,
			action: 'creation',
			chargeUtile: versCharge(parcelle as never)
		});
	});
	return parcelle;
}

export async function modifierParcelleLocale(
	db: BaseLocale,
	parcelleId: string,
	patch: Partial<ParcelleLocale>
): Promise<void> {
	await db.transaction('rw', db.parcelles, db.operations, db.revisions, async () => {
		const parcelle = await db.parcelles.get(parcelleId);
		if (!parcelle) throw new Error('Parcelle introuvable sur cet appareil.');
		const versionBase = parcelle.version;
		await archiverRevisionLocale(db, 'parcelle', parcelleId, versionBase, parcelle as never);
		const modifiee: ParcelleLocale = {
			...parcelle,
			...patch,
			modifie_le_client: maintenant(),
			_statut: 'en_attente'
		};
		await db.parcelles.put(modifiee);
		await empiler(db, {
			entiteType: 'parcelle',
			entiteId: parcelleId,
			action: 'modification',
			chargeUtile: { ...versCharge(modifiee as never), version_base: versionBase }
		});
	});
}

export async function supprimerParcelleLocale(db: BaseLocale, parcelleId: string): Promise<void> {
	await db.transaction('rw', db.parcelles, db.operations, async () => {
		const parcelle = await db.parcelles.get(parcelleId);
		if (!parcelle) return;
		const t = maintenant();
		await db.parcelles.update(parcelleId, {
			supprime_le: t,
			modifie_le_client: t,
			_statut: 'en_attente'
		});
		await empiler(db, {
			entiteType: 'parcelle',
			entiteId: parcelleId,
			action: 'suppression',
			chargeUtile: {
				...versCharge({ ...parcelle, supprime_le: t, modifie_le_client: t } as never),
				version_base: parcelle.version
			}
		});
	});
}

// ---------------------------------------------------------------------------
// Traitements
// ---------------------------------------------------------------------------

type SaisieTraitement = Omit<
	TraitementLocal,
	'id' | 'groupe_saisie_id' | 'version' | 'cree_le_client' | 'modifie_le_client' | '_statut'
>;

/** Une saisie multi-parcelles = une ligne par parcelle, même groupe (E-11). */
export async function creerTraitementLocal(
	db: BaseLocale,
	lignes: SaisieTraitement[]
): Promise<TraitementLocal[]> {
	const t = maintenant();
	const groupe = crypto.randomUUID();
	const creees: TraitementLocal[] = lignes.map((ligne) => ({
		...ligne,
		id: crypto.randomUUID(),
		groupe_saisie_id: groupe,
		version: 1,
		cree_le_client: t,
		modifie_le_client: t,
		supprime_le: null,
		_statut: 'en_attente'
	}));
	await db.transaction('rw', db.traitements, db.operations, async () => {
		for (const traitement of creees) {
			await db.traitements.add(traitement);
			await empiler(db, {
				entiteType: 'traitement',
				entiteId: traitement.id,
				action: 'creation',
				chargeUtile: versCharge(traitement as never)
			});
		}
	});
	return creees;
}

export async function modifierTraitementLocal(
	db: BaseLocale,
	traitementId: string,
	patch: Partial<TraitementLocal>
): Promise<TraitementLocal> {
	let modifie: TraitementLocal | undefined;
	await db.transaction('rw', db.traitements, db.operations, db.revisions, async () => {
		const traitement = await db.traitements.get(traitementId);
		if (!traitement) throw new Error('Traitement introuvable sur cet appareil.');
		const versionBase = traitement.version;
		await archiverRevisionLocale(
			db,
			'traitement',
			traitementId,
			versionBase,
			traitement as never,
			traitement.auteur_nom
		);
		modifie = {
			...traitement,
			...patch,
			modifie_le_client: maintenant(),
			_statut: 'en_attente'
		};
		await db.traitements.put(modifie);
		await empiler(db, {
			entiteType: 'traitement',
			entiteId: traitementId,
			action: 'modification',
			chargeUtile: { ...versCharge(modifie as never), version_base: versionBase }
		});
	});
	return modifie!;
}

export async function supprimerTraitementLocal(
	db: BaseLocale,
	traitementId: string
): Promise<void> {
	await db.transaction('rw', db.traitements, db.operations, async () => {
		const traitement = await db.traitements.get(traitementId);
		if (!traitement) return;
		const t = maintenant();
		await db.traitements.update(traitementId, {
			supprime_le: t,
			modifie_le_client: t,
			_statut: 'en_attente'
		});
		await empiler(db, {
			entiteType: 'traitement',
			entiteId: traitementId,
			action: 'suppression',
			chargeUtile: {
				...versCharge({ ...traitement, supprime_le: t, modifie_le_client: t } as never),
				version_base: traitement.version
			}
		});
	});
}

// ---------------------------------------------------------------------------
// Lecture du registre local
// ---------------------------------------------------------------------------

export async function listerRegistreLocal(db: BaseLocale) {
	const [parcelles, traitements] = await Promise.all([
		db.parcelles.filter((p) => !p.supprime_le).sortBy('nom'),
		db.traitements.filter((t) => !t.supprime_le).toArray()
	]);
	traitements.sort((a, b) => {
		if (a.date_traitement !== b.date_traitement) {
			return a.date_traitement < b.date_traitement ? 1 : -1;
		}
		return (b.heure_traitement ?? '') < (a.heure_traitement ?? '') ? -1 : 1;
	});
	return { parcelles, traitements };
}
