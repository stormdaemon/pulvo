/**
 * Synchronisation client — pendant côté appareil du protocole doc 04 § 11.
 *
 * PUSH : la file d'opérations part en lots idempotents. Un lot interrompu est
 * renvoyé À L'IDENTIQUE (même id, mêmes opérations) : le serveur rejoue les
 * résultats sans réappliquer. Un rejet métier retire l'opération de la file
 * mais LAISSE la donnée locale, marquée « À vérifier » (E-13).
 *
 * PULL : delta serveur depuis le dernier curseur (horloge SERVEUR). Une entité
 * qui a encore une opération locale en attente n'est jamais écrasée — sa
 * version partira au prochain push et le LWW serveur tranchera.
 */
import type { BaseLocale, OperationLocale, StatutLocal } from './db';

export interface OptionsSync {
	fetchFn?: typeof fetch;
	enLigne?: boolean;
	base?: string;
}

export interface BilanSync {
	envoyees: number;
	rejetees: number;
	conflits: number;
	erreurReseau: boolean;
}

const TABLES = {
	parcelle: 'parcelles',
	traitement: 'traitements',
	produit_local: 'produits_locaux'
} as const;

export async function nbOperationsEnAttente(db: BaseLocale): Promise<number> {
	return db.operations.count();
}

// ---------------------------------------------------------------------------
// Journal d'envois et échecs répétés (E-13)
// ---------------------------------------------------------------------------

export interface EntreeJournal {
	date: string; // ISO
	nb: number; // opérations du lot envoyé
}

const CLE_JOURNAL = 'journal_envois';
const CLE_ECHECS = 'echecs_envoi_consecutifs';
const JOURNAL_MAX = 30;

export async function journalEnvois(db: BaseLocale): Promise<EntreeJournal[]> {
	const brut = (await db.meta.get(CLE_JOURNAL))?.valeur;
	if (!brut) return [];
	try {
		return JSON.parse(brut) as EntreeJournal[];
	} catch {
		return [];
	}
}

/** Nombre d'échecs réseau consécutifs (remis à zéro au premier envoi réussi). */
export async function nbEchecsEnvois(db: BaseLocale): Promise<number> {
	return Number((await db.meta.get(CLE_ECHECS))?.valeur ?? 0);
}

async function noterLotEnvoye(db: BaseLocale, nb: number): Promise<void> {
	const journal = await journalEnvois(db);
	journal.unshift({ date: new Date().toISOString(), nb });
	await db.meta.put({ cle: CLE_JOURNAL, valeur: JSON.stringify(journal.slice(0, JOURNAL_MAX)) });
}

async function noterEchec(db: BaseLocale): Promise<void> {
	await db.meta.put({ cle: CLE_ECHECS, valeur: String((await nbEchecsEnvois(db)) + 1) });
}

async function noterReussite(db: BaseLocale): Promise<void> {
	await db.meta.put({ cle: CLE_ECHECS, valeur: '0' });
}

export async function idAppareil(db: BaseLocale): Promise<string> {
	const existant = await db.meta.get('appareil_id');
	if (existant) return existant.valeur;
	const id = crypto.randomUUID();
	await db.meta.put({ cle: 'appareil_id', valeur: id });
	return id;
}

export async function synchroniser(db: BaseLocale, options: OptionsSync = {}): Promise<BilanSync> {
	const bilan: BilanSync = { envoyees: 0, rejetees: 0, conflits: 0, erreurReseau: false };
	// « en ligne » par défaut : seul un navigator.onLine === false explicite dit hors ligne.
	const enLigne = options.enLigne ?? (typeof navigator === 'undefined' || navigator.onLine !== false);
	if (!enLigne) return bilan;

	const fetchFn = options.fetchFn ?? fetch;
	const base = options.base ?? '';

	try {
		await pousser(db, fetchFn, base, bilan);
	} catch {
		// Coupure en plein envoi : la file et le lot en cours restent intacts.
		bilan.erreurReseau = true;
	}

	try {
		bilan.conflits += await tirer(db, fetchFn, base);
	} catch {
		bilan.erreurReseau = true;
	}

	// E-13 : le message « échecs répétés » se base sur ce compteur, jamais sur
	// une impression — il ne retombe qu'après un aller-retour complet réussi.
	if (bilan.erreurReseau) await noterEchec(db);
	else await noterReussite(db);

	return bilan;
}

// ---------------------------------------------------------------------------
// PUSH
// ---------------------------------------------------------------------------

async function pousser(
	db: BaseLocale,
	fetchFn: typeof fetch,
	base: string,
	bilan: BilanSync
): Promise<void> {
	// Boucle : lot interrompu d'abord, puis la file restante, lot par lot.
	for (;;) {
		const lot = await prochainLot(db);
		if (!lot) return;

		const operations = (
			await Promise.all(lot.operationIds.map((id) => db.operations.get(id)))
		).filter((op): op is OperationLocale => op !== undefined);

		if (operations.length === 0) {
			await db.lots_en_cours.delete(lot.id);
			continue;
		}

		const reponse = await fetchFn(`${base}/api/sync/lots`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				id: lot.id,
				appareil: { id: await idAppareil(db), nomUsuel: nomAppareil() },
				horlogeClient: new Date().toISOString(),
				operations: operations.map((op) => ({
					id: op.id,
					entiteType: op.entiteType,
					entiteId: op.entiteId,
					action: op.action,
					chargeUtile: op.chargeUtile
				}))
			})
		});
		if (!reponse.ok) throw new Error(`Synchronisation refusée (${reponse.status})`);
		const { resultats } = (await reponse.json()) as {
			resultats: {
				operationId: string;
				entiteId: string;
				resultat: string;
				codeRejet?: string;
				versionServeur?: number;
			}[];
		};

		const parOperation = new Map(operations.map((op) => [op.id, op]));
		for (const resultat of resultats) {
			const op = parOperation.get(resultat.operationId);
			if (!op) continue;
			const table = db.table(TABLES[op.entiteType]);

			if (resultat.resultat === 'rejetee') {
				bilan.rejetees += 1;
				await table.update(op.entiteId, {
					_statut: 'a_verifier' satisfies StatutLocal,
					_code_rejet: resultat.codeRejet ?? 'inconnu'
				});
			} else {
				bilan.envoyees += 1;
				const misesAJour: Record<string, unknown> = {
					_statut: 'synchronise' satisfies StatutLocal,
					_code_rejet: null
				};
				if (resultat.versionServeur !== undefined) misesAJour.version = resultat.versionServeur;
				await table.update(op.entiteId, misesAJour);
			}
			await db.operations.delete(op.id);
		}
		await db.lots_en_cours.delete(lot.id);
		// Journal E-13 : « 12 mai 12 h 03 — 4 traitements envoyés ».
		await noterLotEnvoye(db, operations.length);
	}
}

/** Lot interrompu s'il existe (MÊME id — idempotence), sinon lot neuf depuis la file. */
async function prochainLot(db: BaseLocale) {
	const interrompu = await db.lots_en_cours.toCollection().first();
	if (interrompu) return interrompu;

	const enAttente = await db.operations.orderBy('ordre').toArray();
	if (enAttente.length === 0) return undefined;

	const lot = {
		id: crypto.randomUUID(),
		operationIds: enAttente.map((op) => op.id),
		creeLe: new Date().toISOString()
	};
	await db.lots_en_cours.add(lot);
	return lot;
}

function nomAppareil(): string | null {
	if (typeof navigator === 'undefined') return null;
	const ua = navigator.userAgent ?? '';
	const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : 'Appareil';
	const navigateurs: [RegExp, string][] = [
		[/Edg\//, 'Edge'],
		[/Chrome\//, 'Chrome'],
		[/Safari\//, 'Safari'],
		[/Firefox\//, 'Firefox']
	];
	const navigateur = navigateurs.find(([re]) => re.test(ua))?.[1] ?? 'Navigateur';
	return `${os} — ${navigateur}`;
}

// ---------------------------------------------------------------------------
// PULL
// ---------------------------------------------------------------------------

async function tirer(db: BaseLocale, fetchFn: typeof fetch, base: string): Promise<number> {
	const curseur = (await db.meta.get('curseur_delta'))?.valeur;
	const url = curseur
		? `${base}/api/sync/delta?depuis=${encodeURIComponent(curseur)}`
		: `${base}/api/sync/delta`;
	const reponse = await fetchFn(url);
	if (!reponse.ok) throw new Error(`Delta refusé (${reponse.status})`);
	const delta = (await reponse.json()) as {
		curseur: string;
		parcelles: Record<string, unknown>[];
		produitsLocaux: Record<string, unknown>[];
		traitements: Record<string, unknown>[];
		conflits: Record<string, unknown>[];
	};

	// Les entités portant encore une opération locale en attente ne sont pas écrasées.
	const idsEnAttente = new Set((await db.operations.toArray()).map((op) => op.entiteId));

	const rapatrier = async (
		table: 'parcelles' | 'traitements' | 'produits_locaux',
		lignes: Record<string, unknown>[]
	) => {
		for (const ligne of lignes) {
			const id = ligne.id as string;
			if (idsEnAttente.has(id)) continue;
			await db.table(table).put({
				...normaliserDatesServeur(ligne),
				_statut: 'synchronise',
				_code_rejet: null
			});
		}
	};
	await rapatrier('parcelles', delta.parcelles);
	await rapatrier('produits_locaux', delta.produitsLocaux);
	await rapatrier('traitements', delta.traitements);

	for (const conflit of delta.conflits) {
		await db.conflits.put(conflit as never);
	}

	await db.meta.put({ cle: 'curseur_delta', valeur: delta.curseur });
	return delta.conflits.length;
}

/**
 * Le serveur peut sérialiser une colonne `date`/`time` PostgreSQL en horodatage
 * ISO complet (« 2026-07-17T00:00:00.000Z ») selon le pilote. On reramène
 * `date_traitement` à AAAA-MM-JJ et `heure_traitement` à HH:MM pour que le
 * registre affiche un temps civil propre, jamais une chaîne ISO brute.
 */
function normaliserDatesServeur(ligne: Record<string, unknown>): Record<string, unknown> {
	const copie = { ...ligne };
	if (typeof copie.date_traitement === 'string') {
		copie.date_traitement = copie.date_traitement.slice(0, 10);
	}
	if (typeof copie.heure_traitement === 'string' && copie.heure_traitement) {
		// « 18:26:00 » ou « 2026-07-17T18:26:00Z » → « 18:26 »
		const correspondance = copie.heure_traitement.match(/(\d{2}:\d{2})/);
		copie.heure_traitement = correspondance ? correspondance[1] : copie.heure_traitement;
	}
	return copie;
}
