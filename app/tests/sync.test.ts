import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation } from '$lib/server/registre/exploitations';
import { traiterLot } from '$lib/server/sync/service';

const sql = () => sqlClient();

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
});
afterAll(async () => {
	await closeDb();
});

const APPAREIL_A = '11111111-1111-4111-8111-111111111111';
const APPAREIL_B = '22222222-2222-4222-8222-222222222222';

async function contexte() {
	const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	const exploitation = await creerExploitation(utilisateur.id, { nom: 'Domaine des Fosses' });
	return { utilisateur, exploitation };
}

function chargeParcelle(id: string, surcharges: Record<string, unknown> = {}) {
	return {
		id,
		nom: 'Les Fosses',
		surface_ha: '1.85',
		culture: 'Vigne',
		reference_ilot_pac: null,
		statut_bio: 'conventionnel',
		cree_le_client: '2026-06-12T06:41:00.000Z',
		modifie_le_client: '2026-06-12T06:41:00.000Z',
		...surcharges
	};
}

function chargeTraitement(id: string, parcelleId: string, surcharges: Record<string, unknown> = {}) {
	return {
		id,
		parcelle_id: parcelleId,
		produit_nom: 'CUIVROL',
		numero_amm: null,
		dose_valeur: '2.5',
		dose_unite: 'kg_ha',
		culture: 'Vigne',
		statut_bio: 'conventionnel',
		date_traitement: '2026-06-12',
		heure_traitement: '06:41',
		surface_traitee_ha: '1.85',
		volume_traite_l: null,
		commentaire: null,
		produit_local: { nom_saisi: 'CUIVROL', amm_saisi: null },
		cree_le_client: '2026-06-12T06:41:00.000Z',
		modifie_le_client: '2026-06-12T06:41:00.000Z',
		...surcharges
	};
}

function lot(
	operations: {
		id?: string;
		entiteType: 'parcelle' | 'traitement' | 'produit_local';
		entiteId: string;
		action: 'creation' | 'modification' | 'suppression' | 'restauration';
		chargeUtile: Record<string, unknown>;
	}[],
	surcharges: Record<string, unknown> = {}
) {
	return {
		id: crypto.randomUUID(),
		appareil: { id: APPAREIL_A, nomUsuel: 'Android — Chrome' },
		horlogeClient: new Date().toISOString(),
		operations: operations.map((op) => ({ id: op.id ?? crypto.randomUUID(), ...op })),
		...surcharges
	};
}

// ---------------------------------------------------------------------------
// Créations et idempotence
// ---------------------------------------------------------------------------

describe('sync — créations et idempotence', () => {
	it('applique un lot création parcelle + traitement, enregistre l’appareil', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = crypto.randomUUID();
		const traitementId = crypto.randomUUID();

		const resultat = await traiterLot(
			utilisateur.id,
			lot([
				{ entiteType: 'parcelle', entiteId: parcelleId, action: 'creation', chargeUtile: chargeParcelle(parcelleId) },
				{ entiteType: 'traitement', entiteId: traitementId, action: 'creation', chargeUtile: chargeTraitement(traitementId, parcelleId) }
			])
		);

		expect(resultat.resultats.map((r) => r.resultat)).toEqual(['appliquee', 'appliquee']);
		expect((await sql()`SELECT id FROM parcelles`).length).toBe(1);
		const [t] = await sql()`SELECT campagne_id, produit_local_id, auteur_nom FROM traitements`;
		expect(t.campagne_id).toBe(2025);
		expect(t.produit_local_id).not.toBeNull();
		expect(t.auteur_nom).toBe('jm');
		const [a] = await sql()`SELECT id, derniere_synchro_le FROM appareils`;
		expect(a.id).toBe(APPAREIL_A);
		expect(a.derniere_synchro_le).not.toBeNull();
	});

	it('rejoue un lot entier sans rien réappliquer (idempotence par PK du lot)', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = crypto.randomUUID();
		const monLot = lot([
			{ entiteType: 'parcelle', entiteId: parcelleId, action: 'creation', chargeUtile: chargeParcelle(parcelleId) }
		]);

		const premier = await traiterLot(utilisateur.id, monLot);
		const rejeu = await traiterLot(utilisateur.id, monLot);

		expect(rejeu.resultats).toEqual(premier.resultats);
		expect((await sql()`SELECT id FROM parcelles`).length).toBe(1);
		expect((await sql()`SELECT id FROM sync_lots`).length).toBe(1);
	});

	it('rejoue une opération dans un NOUVEAU lot : ignoree_deja_traitee', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = crypto.randomUUID();
		const opId = crypto.randomUUID();
		const op = {
			id: opId,
			entiteType: 'parcelle' as const,
			entiteId: parcelleId,
			action: 'creation' as const,
			chargeUtile: chargeParcelle(parcelleId)
		};

		await traiterLot(utilisateur.id, lot([op]));
		const rejeu = await traiterLot(utilisateur.id, lot([op]));
		expect(rejeu.resultats[0].resultat).toBe('appliquee'); // résultat ENREGISTRÉ, rejoué tel quel
		expect((await sql()`SELECT id FROM parcelles`).length).toBe(1);
	});

	it('deux créations de la même entité (op distinctes) : la seconde est ignoree_deja_traitee', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = crypto.randomUUID();
		await traiterLot(utilisateur.id, lot([
			{ entiteType: 'parcelle', entiteId: parcelleId, action: 'creation', chargeUtile: chargeParcelle(parcelleId) }
		]));
		const second = await traiterLot(utilisateur.id, lot([
			{ entiteType: 'parcelle', entiteId: parcelleId, action: 'creation', chargeUtile: chargeParcelle(parcelleId) }
		]));
		expect(second.resultats[0].resultat).toBe('ignoree_deja_traitee');
	});
});

// ---------------------------------------------------------------------------
// Rejets métier : jamais de perte silencieuse (doc 04 § 11.5)
// ---------------------------------------------------------------------------

describe('sync — rejets métier', () => {
	it('4e parcelle créée hors ligne en gratuit : rejetee quota_parcelles, le reste du lot passe', async () => {
		const { utilisateur } = await contexte();
		const ids = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
		const resultat = await traiterLot(
			utilisateur.id,
			lot(
				ids.map((id, i) => ({
					entiteType: 'parcelle' as const,
					entiteId: id,
					action: 'creation' as const,
					chargeUtile: chargeParcelle(id, { nom: `P${i + 1}` })
				}))
			)
		);
		expect(resultat.resultats.map((r) => r.resultat)).toEqual([
			'appliquee', 'appliquee', 'appliquee', 'rejetee'
		]);
		expect(resultat.resultats[3].codeRejet).toBe('quota_parcelles');
		expect((await sql()`SELECT id FROM parcelles`).length).toBe(3);
		const [l] = await sql()`SELECT statut FROM sync_lots`;
		expect(l.statut).toBe('partiel');
	});

	it('traitement sur parcelle verrouillée : rejetee parcelle_verrouillee', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = crypto.randomUUID();
		await traiterLot(utilisateur.id, lot([
			{ entiteType: 'parcelle', entiteId: parcelleId, action: 'creation', chargeUtile: chargeParcelle(parcelleId) }
		]));
		await sql()`UPDATE parcelles SET verrouillee_le = now()`;

		const traitementId = crypto.randomUUID();
		const resultat = await traiterLot(utilisateur.id, lot([
			{ entiteType: 'traitement', entiteId: traitementId, action: 'creation', chargeUtile: chargeTraitement(traitementId, parcelleId) }
		]));
		expect(resultat.resultats[0]).toMatchObject({ resultat: 'rejetee', codeRejet: 'parcelle_verrouillee' });
		expect((await sql()`SELECT id FROM traitements`).length).toBe(0);
	});

	it('date hors de toute campagne : rejetee campagne_inconnue, le lot continue', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = crypto.randomUUID();
		await traiterLot(utilisateur.id, lot([
			{ entiteType: 'parcelle', entiteId: parcelleId, action: 'creation', chargeUtile: chargeParcelle(parcelleId) }
		]));

		const mauvais = crypto.randomUUID();
		const bon = crypto.randomUUID();
		const resultat = await traiterLot(utilisateur.id, lot([
			{ entiteType: 'traitement', entiteId: mauvais, action: 'creation', chargeUtile: chargeTraitement(mauvais, parcelleId, { date_traitement: '1999-01-01' }) },
			{ entiteType: 'traitement', entiteId: bon, action: 'creation', chargeUtile: chargeTraitement(bon, parcelleId) }
		]));
		expect(resultat.resultats[0]).toMatchObject({ resultat: 'rejetee', codeRejet: 'campagne_inconnue' });
		expect(resultat.resultats[1].resultat).toBe('appliquee');
		expect((await sql()`SELECT id FROM traitements`).length).toBe(1);
	});
});

// ---------------------------------------------------------------------------
// Modifications, LWW et conflits (doc 04 § 11.3-11.4)
// ---------------------------------------------------------------------------

describe('sync — modifications et conflits', () => {
	async function parcelleSynchronisee(utilisateurId: string) {
		const parcelleId = crypto.randomUUID();
		await traiterLot(utilisateurId, lot([
			{ entiteType: 'parcelle', entiteId: parcelleId, action: 'creation', chargeUtile: chargeParcelle(parcelleId) }
		]));
		return parcelleId;
	}

	it('modification nominale (version_base à jour) : appliquee, version 2, révision archivée', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = await parcelleSynchronisee(utilisateur.id);

		const resultat = await traiterLot(utilisateur.id, lot([
			{
				entiteType: 'parcelle',
				entiteId: parcelleId,
				action: 'modification',
				chargeUtile: {
					...chargeParcelle(parcelleId, { nom: 'Les Fosses renommées', modifie_le_client: new Date().toISOString() }),
					version_base: 1
				}
			}
		]));

		expect(resultat.resultats[0]).toMatchObject({ resultat: 'appliquee', versionServeur: 2 });
		const [p] = await sql()`SELECT nom, version FROM parcelles`;
		expect(p.nom).toBe('Les Fosses renommées');
		expect(p.version).toBe(2);
		const revisions = await sql()`SELECT origine, version FROM revisions WHERE entite_id = ${parcelleId}`;
		expect(revisions).toEqual([expect.objectContaining({ origine: 'modification', version: 1 })]);
	});

	it('conflit gagnant : version_base périmée + horloge plus récente → gagnante_conflit + pastille', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = await parcelleSynchronisee(utilisateur.id);

		// Kevin (appareil A) modifie en premier — version passe à 2
		await traiterLot(utilisateur.id, lot([
			{
				entiteType: 'parcelle', entiteId: parcelleId, action: 'modification',
				chargeUtile: { ...chargeParcelle(parcelleId, { nom: 'Version Kevin', modifie_le_client: '2026-07-10T08:00:00.000Z' }), version_base: 1 }
			}
		]));

		// Jean-Marc (appareil B), resté sur version 1, a modifié PLUS TARD (9 h) : il gagne le LWW
		const resultat = await traiterLot(utilisateur.id, lot(
			[{
				entiteType: 'parcelle', entiteId: parcelleId, action: 'modification',
				chargeUtile: { ...chargeParcelle(parcelleId, { nom: 'Version Jean-Marc', modifie_le_client: '2026-07-10T09:00:00.000Z' }), version_base: 1 }
			}],
			{ appareil: { id: APPAREIL_B } }
		));

		expect(resultat.resultats[0].resultat).toBe('gagnante_conflit');
		const [p] = await sql()`SELECT nom, version FROM parcelles`;
		expect(p.nom).toBe('Version Jean-Marc');
		expect(p.version).toBe(3);

		// la version perdante (celle de Kevin) est archivée et le conflit signalé
		const conflits = await sql()`
			SELECT c.type, c.consulte_le, r.donnees
			FROM conflits_sync c JOIN revisions r ON r.id = c.revision_perdante_id`;
		expect(conflits).toHaveLength(1);
		expect(conflits[0].type).toBe('modification_concurrente');
		expect(conflits[0].consulte_le).toBeNull();
		expect(conflits[0].donnees.nom).toBe('Version Kevin');
	});

	it('conflit perdant : horloge plus ancienne → perdante_conflit, ligne intacte, charge archivée', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = await parcelleSynchronisee(utilisateur.id);

		await traiterLot(utilisateur.id, lot([
			{
				entiteType: 'parcelle', entiteId: parcelleId, action: 'modification',
				chargeUtile: { ...chargeParcelle(parcelleId, { nom: 'Version récente', modifie_le_client: '2026-07-10T09:00:00.000Z' }), version_base: 1 }
			}
		]));

		const resultat = await traiterLot(utilisateur.id, lot(
			[{
				entiteType: 'parcelle', entiteId: parcelleId, action: 'modification',
				chargeUtile: { ...chargeParcelle(parcelleId, { nom: 'Version tardive mais antérieure', modifie_le_client: '2026-07-10T08:00:00.000Z' }), version_base: 1 }
			}],
			{ appareil: { id: APPAREIL_B } }
		));

		expect(resultat.resultats[0].resultat).toBe('perdante_conflit');
		const [p] = await sql()`SELECT nom FROM parcelles`;
		expect(p.nom).toBe('Version récente'); // la ligne n'a pas bougé

		const conflits = await sql()`
			SELECT r.donnees FROM conflits_sync c JOIN revisions r ON r.id = c.revision_perdante_id`;
		expect(conflits[0].donnees.nom).toBe('Version tardive mais antérieure');
	});

	it('horloge future : modifie_le_client est plafonné à l’horloge serveur', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = crypto.randomUUID();
		await traiterLot(utilisateur.id, lot([
			{
				entiteType: 'parcelle', entiteId: parcelleId, action: 'creation',
				chargeUtile: chargeParcelle(parcelleId, { modifie_le_client: '2030-01-01T00:00:00.000Z' })
			}
		]));
		const [p] = await sql()`SELECT modifie_le_client FROM parcelles`;
		expect(new Date(p.modifie_le_client).getTime()).toBeLessThanOrEqual(Date.now() + 1000);
	});

	it('modification d’une ligne supprimée ailleurs : restaurée + modification appliquée (E-14)', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = await parcelleSynchronisee(utilisateur.id);

		// suppression depuis l'appareil A (version 1 → 2)
		await traiterLot(utilisateur.id, lot([
			{
				entiteType: 'parcelle', entiteId: parcelleId, action: 'suppression',
				chargeUtile: { ...chargeParcelle(parcelleId, { modifie_le_client: '2026-07-10T08:00:00.000Z' }), version_base: 1 }
			}
		]));

		// modification concurrente depuis l'appareil B, basée sur la version 1
		const resultat = await traiterLot(utilisateur.id, lot(
			[{
				entiteType: 'parcelle', entiteId: parcelleId, action: 'modification',
				chargeUtile: { ...chargeParcelle(parcelleId, { nom: 'Modifiée après suppression', modifie_le_client: '2026-07-10T07:00:00.000Z' }), version_base: 1 }
			}],
			{ appareil: { id: APPAREIL_B } }
		));

		expect(resultat.resultats[0].resultat).toBe('gagnante_conflit');
		const [p] = await sql()`SELECT nom, supprime_le FROM parcelles`;
		expect(p.supprime_le).toBeNull(); // restaurée
		expect(p.nom).toBe('Modifiée après suppression');
		const [c] = await sql()`SELECT type FROM conflits_sync`;
		expect(c.type).toBe('modification_sur_supprime');
	});

	it('suppression et restauration synchronisées, tracées dans revisions', async () => {
		const { utilisateur } = await contexte();
		const parcelleId = await parcelleSynchronisee(utilisateur.id);

		await traiterLot(utilisateur.id, lot([
			{
				entiteType: 'parcelle', entiteId: parcelleId, action: 'suppression',
				chargeUtile: { ...chargeParcelle(parcelleId), version_base: 1 }
			}
		]));
		let [p] = await sql()`SELECT supprime_le FROM parcelles`;
		expect(p.supprime_le).not.toBeNull();

		await traiterLot(utilisateur.id, lot([
			{
				entiteType: 'parcelle', entiteId: parcelleId, action: 'restauration',
				chargeUtile: { ...chargeParcelle(parcelleId), version_base: 2 }
			}
		]));
		[p] = await sql()`SELECT supprime_le FROM parcelles`;
		expect(p.supprime_le).toBeNull();

		const revisions = await sql()`SELECT origine FROM revisions ORDER BY recu_le`;
		expect(revisions.map((r) => r.origine)).toEqual(['suppression', 'restauration']);
	});

	it('renvoie le décalage d’horloge mesuré du lot', async () => {
		const { utilisateur } = await contexte();
		const resultat = await traiterLot(utilisateur.id, lot([], {
			horlogeClient: new Date(Date.now() - 3 * 86400_000).toISOString() // téléphone qui retarde de 3 jours
		}));
		expect(resultat.decalageHorlogeSecondes).toBeGreaterThan(2.9 * 86400);
	});
});
