/**
 * Store de synchronisation client — file d'envoi ordonnée et rejouable (E-12),
 * traitement des résultats serveur (E-13, E-14), pull delta.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reinitialiserBaseLocale, type BaseLocale } from '$lib/client/db';
import { creerParcelleLocale, modifierParcelleLocale } from '$lib/client/registre-local';
import { synchroniser, nbOperationsEnAttente } from '$lib/client/sync';

let db: BaseLocale;

beforeEach(async () => {
	db = await reinitialiserBaseLocale();
});

type AppelFetch = { url: string; corps?: Record<string, unknown> };

/** Fabrique un faux fetch : répond aux lots et au delta, journalise les appels. */
function fauxFetch(options: {
	resultats?: (op: Record<string, unknown>) => Record<string, unknown>;
	delta?: Record<string, unknown>;
	echoue?: boolean;
}) {
	const appels: AppelFetch[] = [];
	const fetchFn = vi.fn(async (url: string, init?: RequestInit) => {
		const corps = init?.body ? JSON.parse(init.body as string) : undefined;
		appels.push({ url, corps });
		if (options.echoue) throw new TypeError('Failed to fetch');
		if (url.includes('/api/sync/lots')) {
			const resultats = (corps.operations as Record<string, unknown>[]).map(
				(op) =>
					options.resultats?.(op) ?? {
						operationId: op.id,
						entiteId: op.entiteId,
						resultat: 'appliquee',
						versionServeur: 1
					}
			);
			return new Response(JSON.stringify({ lotId: corps.id, resultats, decalageHorlogeSecondes: 0 }), {
				status: 200
			});
		}
		if (url.includes('/api/sync/delta')) {
			return new Response(
				JSON.stringify(
					options.delta ?? {
						curseur: '2026-07-17T09:00:00.000Z',
						parcelles: [],
						produitsLocaux: [],
						traitements: [],
						conflits: []
					}
				),
				{ status: 200 }
			);
		}
		return new Response('{}', { status: 404 });
	});
	return { fetchFn, appels };
}

describe('sync client — push', () => {
	it('envoie la file en un lot, vide la file, marque les entités synchronisées', async () => {
		const p1 = await creerParcelleLocale(db, { nom: 'P1', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		const p2 = await creerParcelleLocale(db, { nom: 'P2', surface_ha: '2', culture: 'Vigne', statut_bio: 'conventionnel' });
		const { fetchFn, appels } = fauxFetch({});

		const bilan = await synchroniser(db, { fetchFn: fetchFn as never });

		expect(bilan.envoyees).toBe(2);
		const lot = appels.find((a) => a.url.includes('/lots'))!.corps!;
		expect((lot.operations as unknown[]).length).toBe(2);
		expect(lot.appareil).toBeTruthy();

		expect(await nbOperationsEnAttente(db)).toBe(0);
		expect((await db.parcelles.get(p1.id))?._statut).toBe('synchronise');
		expect((await db.parcelles.get(p2.id))?._statut).toBe('synchronise');
		expect(await db.lots_en_cours.count()).toBe(0);
	});

	it('hors ligne : n’appelle pas le réseau, la file reste intacte', async () => {
		await creerParcelleLocale(db, { nom: 'P1', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		const { fetchFn } = fauxFetch({});

		const bilan = await synchroniser(db, { fetchFn: fetchFn as never, enLigne: false });

		expect(bilan.envoyees).toBe(0);
		expect(fetchFn).not.toHaveBeenCalled();
		expect(await nbOperationsEnAttente(db)).toBe(1);
	});

	it('coupure en plein envoi : la file reste intacte et le MÊME lot est renvoyé ensuite', async () => {
		await creerParcelleLocale(db, { nom: 'P1', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });

		const casse = fauxFetch({ echoue: true });
		await synchroniser(db, { fetchFn: casse.fetchFn as never });
		expect(await nbOperationsEnAttente(db)).toBe(1);
		expect(await db.lots_en_cours.count()).toBe(1);
		const lotIdInterrompu = casse.appels[0].corps!.id;

		const ok = fauxFetch({});
		await synchroniser(db, { fetchFn: ok.fetchFn as never });
		const lotRenvoye = ok.appels.find((a) => a.url.includes('/lots'))!.corps!;
		expect(lotRenvoye.id).toBe(lotIdInterrompu); // idempotence : rejouer = même id
		expect(await nbOperationsEnAttente(db)).toBe(0);
	});

	it('coupure réseau (TypeError) : silencieuse, aucune erreur journalisée', async () => {
		await creerParcelleLocale(db, { nom: 'P1', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		const journal = vi.spyOn(console, 'error').mockImplementation(() => {});

		const { fetchFn } = fauxFetch({ echoue: true });
		const bilan = await synchroniser(db, { fetchFn: fetchFn as never });

		expect(bilan.erreurReseau).toBe(true);
		expect(journal).not.toHaveBeenCalled(); // hors ligne = cas nominal, jamais bruyant
		journal.mockRestore();
	});

	it('rejet serveur (réponse non-2xx) : journalisé au lieu d’être avalé', async () => {
		await creerParcelleLocale(db, { nom: 'P1', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		const journal = vi.spyOn(console, 'error').mockImplementation(() => {});

		const fetchFn = vi.fn(async (url: string) => {
			if (url.includes('/lots')) return new Response('boom', { status: 500 });
			return new Response(
				JSON.stringify({ curseur: 'c', parcelles: [], produitsLocaux: [], traitements: [], conflits: [] }),
				{ status: 200 }
			);
		});

		const bilan = await synchroniser(db, { fetchFn: fetchFn as never });

		expect(bilan.erreurReseau).toBe(true); // données conservées localement
		expect(journal).toHaveBeenCalled(); // un 500 n'est PAS une coupure : il remonte
		expect(await nbOperationsEnAttente(db)).toBe(1); // la file reste intacte
		journal.mockRestore();
	});

	it('rejet métier : l’élément passe « À vérifier » avec sa raison, jamais perdu (E-13)', async () => {
		const parcelle = await creerParcelleLocale(db, { nom: 'P4', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		const { fetchFn } = fauxFetch({
			resultats: (op) => ({
				operationId: op.id,
				entiteId: op.entiteId,
				resultat: 'rejetee',
				codeRejet: 'quota_parcelles'
			})
		});

		const bilan = await synchroniser(db, { fetchFn: fetchFn as never });

		expect(bilan.rejetees).toBe(1);
		const enBase = await db.parcelles.get(parcelle.id);
		expect(enBase).toBeTruthy(); // jamais de perte
		expect(enBase?._statut).toBe('a_verifier');
		expect(enBase?._code_rejet).toBe('quota_parcelles');
		expect(await nbOperationsEnAttente(db)).toBe(0); // l'opération ne sera pas rejouée
	});

	it('met à jour la version locale avec versionServeur (base des prochains version_base)', async () => {
		const parcelle = await creerParcelleLocale(db, { nom: 'P1', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		await db.parcelles.update(parcelle.id, { version: 5 });
		await modifierParcelleLocale(db, parcelle.id, { statut_bio: 'bio' });

		const { fetchFn } = fauxFetch({
			resultats: (op) => ({
				operationId: op.id,
				entiteId: op.entiteId,
				resultat: 'appliquee',
				versionServeur: 6
			})
		});
		await synchroniser(db, { fetchFn: fetchFn as never });

		expect((await db.parcelles.get(parcelle.id))?.version).toBe(6);
	});
});

describe('sync client — pull delta', () => {
	it('rapatrie les écritures des autres appareils et avance le curseur', async () => {
		const idServeur = crypto.randomUUID();
		const { fetchFn, appels } = fauxFetch({
			delta: {
				curseur: '2026-07-17T10:00:00.000Z',
				parcelles: [{
					id: idServeur, nom: 'Depuis le PC', surface_ha: '3.2', culture: 'Vigne',
					statut_bio: 'conventionnel', version: 2, supprime_le: null,
					cree_le_client: '2026-07-17T08:00:00.000Z', modifie_le_client: '2026-07-17T08:00:00.000Z'
				}],
				produitsLocaux: [], traitements: [], conflits: []
			}
		});

		await synchroniser(db, { fetchFn: fetchFn as never });

		const locale = await db.parcelles.get(idServeur);
		expect(locale?.nom).toBe('Depuis le PC');
		expect(locale?._statut).toBe('synchronise');
		expect((await db.meta.get('curseur_delta'))?.valeur).toBe('2026-07-17T10:00:00.000Z');

		// le prochain pull repart du curseur
		await synchroniser(db, { fetchFn: fetchFn as never });
		const dernierDelta = appels.filter((a) => a.url.includes('/delta')).pop()!;
		expect(dernierDelta.url).toContain(encodeURIComponent('2026-07-17T10:00:00.000Z'));
	});

	it('ne rapatrie PAS par-dessus une entité qui a une opération locale en attente', async () => {
		const parcelle = await creerParcelleLocale(db, { nom: 'Version locale', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		const { fetchFn } = fauxFetch({
			echoue: false,
			resultats: () => { throw new Error('pas de push dans ce test'); },
			delta: {
				curseur: '2026-07-17T10:00:00.000Z',
				parcelles: [{ id: parcelle.id, nom: 'Version serveur', version: 9 }],
				produitsLocaux: [], traitements: [], conflits: []
			}
		});
		// on vide artificiellement le push en simulant un échec réseau UNIQUEMENT sur /lots
		const fetchMixte = vi.fn(async (url: string, init?: RequestInit) => {
			if (url.includes('/lots')) throw new TypeError('Failed to fetch');
			return fetchFn(url, init);
		});

		await synchroniser(db, { fetchFn: fetchMixte as never });

		// l'op locale n'est pas partie ; le pull n'a pas écrasé la version locale
		expect((await db.parcelles.get(parcelle.id))?.nom).toBe('Version locale');
	});

	it('normalise les dates du serveur : date_traitement → AAAA-MM-JJ, heure → HH:MM', async () => {
		const id = crypto.randomUUID();
		const { fetchFn } = fauxFetch({
			delta: {
				curseur: '2026-07-17T10:00:00.000Z',
				parcelles: [],
				produitsLocaux: [],
				// Le serveur peut renvoyer un horodatage ISO complet pour une colonne date/time.
				traitements: [
					{
						id,
						parcelle_id: crypto.randomUUID(),
						produit_nom: 'CUIVROL',
						dose_valeur: '2.5',
						dose_unite: 'kg_ha',
						culture: 'Vigne',
						statut_bio: 'conventionnel',
						date_traitement: '2026-07-17T00:00:00.000Z',
						heure_traitement: '06:41:00',
						surface_traitee_ha: '1.85',
						version: 3,
						supprime_le: null,
						cree_le_client: '2026-07-17T06:41:00.000Z',
						modifie_le_client: '2026-07-17T06:41:00.000Z'
					}
				],
				conflits: []
			}
		});

		await synchroniser(db, { fetchFn: fetchFn as never });

		const t = await db.traitements.get(id);
		expect(t?.date_traitement).toBe('2026-07-17'); // plus d'ISO brut dans le registre
		expect(t?.heure_traitement).toBe('06:41');
	});

	it('stocke les conflits rapatriés pour la pastille bleue (E-14)', async () => {
		const entiteId = crypto.randomUUID();
		const { fetchFn } = fauxFetch({
			delta: {
				curseur: '2026-07-17T10:00:00.000Z',
				parcelles: [], produitsLocaux: [], traitements: [],
				conflits: [{
					id: crypto.randomUUID(), entite_type: 'traitement', entite_id: entiteId,
					type: 'modification_concurrente', detecte_le: '2026-07-17T09:59:00.000Z',
					consulte_le: null,
					version_perdante: { dose_valeur: '2.25' }, auteur_nom: 'Jean-Marc',
					modifie_le_client: '2026-07-17T09:05:00.000Z'
				}]
			}
		});

		await synchroniser(db, { fetchFn: fetchFn as never });

		const conflits = await db.conflits.toArray();
		expect(conflits).toHaveLength(1);
		expect(conflits[0].entite_id).toBe(entiteId);
		expect(conflits[0].version_perdante.dose_valeur).toBe('2.25');
	});
});

describe('sync client — appareil', () => {
	it('génère un identifiant d’appareil UNE fois et le réutilise', async () => {
		await creerParcelleLocale(db, { nom: 'P1', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		const a = fauxFetch({});
		await synchroniser(db, { fetchFn: a.fetchFn as never });
		const appareil1 = (a.appels[0].corps!.appareil as { id: string }).id;

		await creerParcelleLocale(db, { nom: 'P2', surface_ha: '1', culture: 'Vigne', statut_bio: 'conventionnel' });
		const b = fauxFetch({});
		await synchroniser(db, { fetchFn: b.fetchFn as never });
		const appareil2 = (b.appels[0].corps!.appareil as { id: string }).id;

		expect(appareil2).toBe(appareil1);
	});
});
