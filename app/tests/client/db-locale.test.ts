/**
 * Couche de données locale (IndexedDB via Dexie) — principe E-12 :
 * « le mode offline n'est pas un mode » : TOUTE écriture est locale d'abord,
 * puis mise en file d'attente pour synchronisation.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
	ouvrirBaseLocale,
	reinitialiserBaseLocale,
	type BaseLocale
} from '$lib/client/db';
import {
	creerParcelleLocale,
	modifierParcelleLocale,
	supprimerParcelleLocale,
	creerTraitementLocal,
	listerRegistreLocal
} from '$lib/client/registre-local';
import { rechercherProduitLocal, chargerRepliqueEphy } from '$lib/client/recherche-produit';

let db: BaseLocale;

beforeEach(async () => {
	db = await reinitialiserBaseLocale();
});

const donneesParcelle = {
	nom: 'Les Fosses',
	surface_ha: '1.85',
	culture: 'Vigne',
	statut_bio: 'conventionnel' as const
};

function donneesTraitement(parcelleId: string) {
	return {
		parcelle_id: parcelleId,
		produit_nom: 'CUIVROL',
		produit_local: { nom_saisi: 'CUIVROL', amm_saisi: null },
		dose_valeur: '2.5',
		dose_unite: 'kg_ha',
		culture: 'Vigne',
		statut_bio: 'conventionnel',
		date_traitement: '2026-06-12',
		heure_traitement: '06:41',
		surface_traitee_ha: '1.85',
		volume_traite_l: null
	};
}

describe('écriture locale d’abord', () => {
	it('crée une parcelle localement avec un UUID client et la met en file d’attente', async () => {
		const parcelle = await creerParcelleLocale(db, donneesParcelle);

		expect(parcelle.id).toMatch(/^[0-9a-f-]{36}$/);
		expect(parcelle._statut).toBe('en_attente');

		const enBase = await db.parcelles.get(parcelle.id);
		expect(enBase?.nom).toBe('Les Fosses');

		const file = await db.operations.toArray();
		expect(file).toHaveLength(1);
		expect(file[0]).toMatchObject({
			entiteType: 'parcelle',
			entiteId: parcelle.id,
			action: 'creation'
		});
		expect(file[0].chargeUtile.nom).toBe('Les Fosses');
		expect(file[0].chargeUtile.modifie_le_client).toBeTruthy();
	});

	it('crée un traitement localement (une ligne par parcelle, même groupe de saisie)', async () => {
		const p1 = await creerParcelleLocale(db, donneesParcelle);
		const p2 = await creerParcelleLocale(db, { ...donneesParcelle, nom: 'P2' });

		const lignes = await creerTraitementLocal(db, [
			{ ...donneesTraitement(p1.id), surface_traitee_ha: '1.85' },
			{ ...donneesTraitement(p2.id), surface_traitee_ha: '0.9' }
		]);

		expect(lignes).toHaveLength(2);
		expect(lignes[0].groupe_saisie_id).toBe(lignes[1].groupe_saisie_id);

		const file = await db.operations.toArray();
		// 2 créations de parcelles + 2 créations de traitements, dans l'ordre
		expect(file.map((o) => o.action)).toEqual(['creation', 'creation', 'creation', 'creation']);
	});

	it('modifie localement : version_base embarquée, statut en_attente', async () => {
		const parcelle = await creerParcelleLocale(db, donneesParcelle);
		// simule une parcelle déjà synchronisée en version 3
		await db.parcelles.update(parcelle.id, { version: 3, _statut: 'synchronise' });

		await modifierParcelleLocale(db, parcelle.id, { statut_bio: 'bio' });

		const enBase = await db.parcelles.get(parcelle.id);
		expect(enBase?.statut_bio).toBe('bio');
		expect(enBase?._statut).toBe('en_attente');

		const ops = await db.operations.toArray();
		const modification = ops.find((o) => o.action === 'modification')!;
		expect(modification.chargeUtile.version_base).toBe(3);
		expect(modification.chargeUtile.statut_bio).toBe('bio');
	});

	it('supprime localement (soft) : la ligne reste, masquée, l’opération part en file', async () => {
		const parcelle = await creerParcelleLocale(db, donneesParcelle);
		await supprimerParcelleLocale(db, parcelle.id);

		const enBase = await db.parcelles.get(parcelle.id);
		expect(enBase?.supprime_le).toBeTruthy();

		const registre = await listerRegistreLocal(db);
		expect(registre.parcelles.find((p) => p.id === parcelle.id)).toBeUndefined();
	});

	it('le registre local liste les traitements par date décroissante, sans les supprimés', async () => {
		const p = await creerParcelleLocale(db, donneesParcelle);
		await creerTraitementLocal(db, [{ ...donneesTraitement(p.id), date_traitement: '2026-06-01' }]);
		await creerTraitementLocal(db, [{ ...donneesTraitement(p.id), date_traitement: '2026-06-15' }]);
		const [ancien] = await creerTraitementLocal(db, [
			{ ...donneesTraitement(p.id), date_traitement: '2026-05-01' }
		]);
		await db.traitements.update(ancien.id, { supprime_le: new Date().toISOString() });

		const registre = await listerRegistreLocal(db);
		expect(registre.traitements.map((t) => t.date_traitement)).toEqual([
			'2026-06-15',
			'2026-06-01'
		]);
	});
});

describe('réplique E-Phy locale et recherche produit', () => {
	beforeEach(async () => {
		await chargerRepliqueEphy(db, {
			version: '2026-07-01',
			produits: [
				{ id: '1', numero_amm: '2100170', nom_commercial: 'CUPROFIX 30 DISPERSS', etat_autorisation: 'autorise', noms_alternatifs: [] },
				{ id: '2', numero_amm: '9800225', nom_commercial: 'HÉLIOSOUFRE S', etat_autorisation: 'autorise', noms_alternatifs: ['THIOVIT JET'] },
				{ id: '3', numero_amm: '2000018', nom_commercial: 'VIEUX PRODUIT RETIRÉ', etat_autorisation: 'retire', noms_alternatifs: [] }
			]
		});
	});

	it('trouve un produit sans accents ni casse (héliosoufre → HÉLIOSOUFRE S)', async () => {
		const resultats = await rechercherProduitLocal(db, 'heliosoufre');
		expect(resultats[0]?.nom_commercial).toBe('HÉLIOSOUFRE S');
	});

	it('trouve par second nom commercial (le nom sur le bidon)', async () => {
		const resultats = await rechercherProduitLocal(db, 'thiovit');
		expect(resultats[0]?.nom_commercial).toBe('HÉLIOSOUFRE S');
	});

	it('trouve par numéro AMM exact', async () => {
		const resultats = await rechercherProduitLocal(db, '2100170');
		expect(resultats[0]?.nom_commercial).toBe('CUPROFIX 30 DISPERSS');
	});

	it('place les produits retirés en fin de liste, marqués', async () => {
		const resultats = await rechercherProduitLocal(db, 'produit');
		const retire = resultats.find((r) => r.etat_autorisation === 'retire');
		expect(retire).toBeTruthy();
		expect(resultats[resultats.length - 1].etat_autorisation).toBe('retire');
	});

	it('mémorise la version de la réplique', async () => {
		expect(await db.meta.get('version_ephy')).toMatchObject({ valeur: '2026-07-01' });
	});
});
