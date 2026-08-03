/**
 * Export local : filtres E-15 (parcelle, produit) appliqués au CSV (E-16/E-17),
 * comptage des saisies non envoyées en ligne comme hors ligne, et archive
 * intégrale ZIP (E-25) — JSON + CSV par table, révisions incluses.
 */
import 'fake-indexeddb/auto';
import { strFromU8, unzipSync } from 'fflate';
import { beforeEach, describe, expect, it } from 'vitest';
import { reinitialiserBaseLocale, type BaseLocale } from '$lib/client/db';
import {
	creerParcelleLocale,
	creerTraitementLocal,
	modifierTraitementLocal
} from '$lib/client/registre-local';
import { genererCsvLocal, compterNonSynchronises } from '$lib/client/export-local';
import { genererArchiveIntegrale } from '$lib/client/export-integral';

let db: BaseLocale;

beforeEach(async () => {
	db = await reinitialiserBaseLocale();
});

const META = { exploitationNom: 'Domaine des Brandes', siret: '12345678901234' };

function ligneTraitement(parcelleId: string, surcharges: Record<string, unknown> = {}) {
	return {
		parcelle_id: parcelleId,
		produit_nom: 'CUPROFIX AZ',
		numero_amm: '2100170',
		ephy_produit_id: null,
		produit_local: null,
		dose_valeur: '2.5',
		dose_unite: 'kg_ha',
		culture: 'Vigne',
		statut_bio: 'conventionnel',
		date_traitement: '2026-05-12',
		heure_traitement: '06:41',
		surface_traitee_ha: '1.85',
		volume_traite_l: null,
		commentaire: null,
		supprime_le: null,
		...surcharges
	};
}

describe('genererCsvLocal — filtres E-15', () => {
	it('filtre par produit (?produit= de E-15)', async () => {
		const p = await creerParcelleLocale(db, { nom: 'Les Fosses', surface_ha: '1.85', culture: 'Vigne', statut_bio: 'conventionnel' });
		await creerTraitementLocal(db, [ligneTraitement(p.id)]);
		await creerTraitementLocal(db, [ligneTraitement(p.id, { produit_nom: 'HÉLIOSOUFRE S', numero_amm: '9800225' })]);

		const csv = await genererCsvLocal(db, META, { produitNom: 'CUPROFIX AZ' });

		expect(csv.nbTraitements).toBe(1);
		expect(csv.contenu).toContain('CUPROFIX AZ');
		expect(csv.contenu).not.toContain('HÉLIOSOUFRE S');
	});

	it('filtre par parcelle ET par produit', async () => {
		const p1 = await creerParcelleLocale(db, { nom: 'Les Fosses', surface_ha: '1.85', culture: 'Vigne', statut_bio: 'conventionnel' });
		const p2 = await creerParcelleLocale(db, { nom: 'Les Chaumes', surface_ha: '2', culture: 'Vigne', statut_bio: 'conventionnel' });
		await creerTraitementLocal(db, [ligneTraitement(p1.id)]);
		await creerTraitementLocal(db, [ligneTraitement(p2.id)]);
		await creerTraitementLocal(db, [ligneTraitement(p1.id, { produit_nom: 'AUTRE PRODUIT' })]);

		const csv = await genererCsvLocal(db, META, { parcelleId: p1.id, produitNom: 'CUPROFIX AZ' });

		expect(csv.nbTraitements).toBe(1);
		expect(csv.contenu).toContain('Les Fosses');
		expect(csv.contenu).not.toContain('Les Chaumes');
		expect(csv.contenu).not.toContain('AUTRE PRODUIT');
	});
});

describe('compterNonSynchronises — carte « saisies non envoyées »', () => {
	it('compte les saisies du périmètre pas encore envoyées', async () => {
		const p = await creerParcelleLocale(db, { nom: 'Les Fosses', surface_ha: '1.85', culture: 'Vigne', statut_bio: 'conventionnel' });
		const [t1] = await creerTraitementLocal(db, [ligneTraitement(p.id)]);
		await creerTraitementLocal(db, [ligneTraitement(p.id, { produit_nom: 'HÉLIOSOUFRE S' })]);
		// t1 marqué comme déjà synchronisé
		await db.traitements.update(t1.id, { _statut: 'synchronise' });

		expect(await compterNonSynchronises(db)).toBe(1);
		// le périmètre filtré ne retient que ce qui le concerne
		expect(await compterNonSynchronises(db, { produitNom: 'CUPROFIX AZ' })).toBe(0);
		expect(await compterNonSynchronises(db, { produitNom: 'HÉLIOSOUFRE S' })).toBe(1);
	});
});

describe('archive intégrale ZIP (E-25)', () => {
	it('contient donnees.json et un CSV par table, révisions incluses', async () => {
		const p = await creerParcelleLocale(db, { nom: 'Les Fosses', surface_ha: '1.85', culture: 'Vigne', statut_bio: 'conventionnel' });
		const [t] = await creerTraitementLocal(db, [ligneTraitement(p.id)]);
		await modifierTraitementLocal(db, t.id, { dose_valeur: '3' }); // → révision tracée

		const archive = await genererArchiveIntegrale(db, {
			exploitationNom: META.exploitationNom,
			siret: META.siret,
			utilisateurEmail: 'kevin@example.fr',
			utilisateurNom: 'Kevin'
		});

		const fichiers = unzipSync(new Uint8Array(await archive.arrayBuffer()));
		expect(Object.keys(fichiers).sort()).toEqual([
			'donnees.json',
			'parcelles.csv',
			'produits_locaux.csv',
			'traitements.csv'
		]);

		const json = JSON.parse(strFromU8(fichiers['donnees.json']));
		expect(json.format).toBe('pulvo_export_integral');
		expect(json.exploitation.nom).toBe('Domaine des Brandes');
		expect(json.parcelles).toHaveLength(1);
		expect(json.traitements).toHaveLength(1);
		expect(json.revisions).toHaveLength(1);
		expect(json.revisions[0].donnees.dose_valeur).toBe('2.5'); // état AVANT modification
		// aucune colonne interne ne fuite dans l'export ouvert
		expect(json.traitements[0]._statut).toBeUndefined();

		const csvTraitements = strFromU8(fichiers['traitements.csv']);
		expect(csvTraitements.split('\n')[0]).toContain('produit_nom');
		expect(csvTraitements).toContain('CUPROFIX AZ');
	});
});

describe('révisions locales (E-35 « Historique des modifications »)', () => {
	it('chaque modification archive l\'état antérieur avec sa version_base', async () => {
		const p = await creerParcelleLocale(db, { nom: 'Les Fosses', surface_ha: '1.85', culture: 'Vigne', statut_bio: 'conventionnel' });
		const [t] = await creerTraitementLocal(db, [ligneTraitement(p.id)]);

		await modifierTraitementLocal(db, t.id, { dose_valeur: '3' });
		await modifierTraitementLocal(db, t.id, { commentaire: 'vent faible' });

		const revisions = await db.revisions.where('entite_id').equals(t.id).sortBy('detecte_le');
		expect(revisions).toHaveLength(2);
		expect(revisions[0].donnees.dose_valeur).toBe('2.5');
		expect(revisions[0].version_base).toBe(1);
		expect(revisions[1].donnees.dose_valeur).toBe('3');
		expect(revisions[1].version_base).toBe(1); // version locale non incrémentée avant sync
	});

	it('l\'opération de synchronisation porte toujours version_base (contrat serveur)', async () => {
		const p = await creerParcelleLocale(db, { nom: 'Les Fosses', surface_ha: '1.85', culture: 'Vigne', statut_bio: 'conventionnel' });
		const [t] = await creerTraitementLocal(db, [ligneTraitement(p.id)]);
		await modifierTraitementLocal(db, t.id, { dose_valeur: '3' });

		const operations = await db.operations.toArray();
		const modification = operations.find((op) => op.action === 'modification');
		expect(modification?.chargeUtile.version_base).toBe(1);
	});
});
