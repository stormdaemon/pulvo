import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation, modifierExploitation } from '$lib/server/registre/exploitations';
import { creerParcelle } from '$lib/server/registre/parcelles';
import { creerTraitements } from '$lib/server/registre/traitements';
import { genererExport } from '$lib/server/exports/service';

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

/** Fixture complète : utilisateur vérifié, exploitation avec SIRET, parcelle, traitements. */
async function contexte(options: { siret?: boolean; verifie?: boolean; formule?: string } = {}) {
	const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	if (options.verifie !== false) {
		await sql()`UPDATE utilisateurs SET email_verifie_le = now()`;
	}
	const exploitation = await creerExploitation(utilisateur.id, {
		nom: 'Domaine des Fosses',
		departement: '16'
	});
	if (options.siret !== false) {
		await modifierExploitation(utilisateur.id, exploitation.id, { siret: '12345678901234' });
	}
	if (options.formule) {
		await sql()`UPDATE exploitations SET formule = ${options.formule}`;
	}
	const parcelle = await creerParcelle(utilisateur.id, exploitation.id, {
		nom: 'Les Fosses',
		surfaceHa: '1.85',
		culture: 'Vigne',
		referenceIlotPac: 'ILOT-42',
		statutBio: 'conversion'
	});
	return { utilisateur, exploitation, parcelle };
}

async function traitementDeReference(
	utilisateurId: string,
	exploitationId: string,
	parcelleId: string,
	surcharges: Record<string, unknown> = {}
) {
	return creerTraitements(utilisateurId, exploitationId, {
		lignes: [{ parcelleId, surfaceTraiteeHa: '1.85' }],
		produit: { nomSaisi: 'CUPROFIX 30 DISPERSS', ammSaisi: '2100170' },
		doseValeur: '2.5',
		doseUnite: 'kg_ha',
		dateTraitement: '2026-06-12',
		heureTraitement: '06:41',
		...surcharges
	});
}

describe('exports — préconditions (E-16)', () => {
	it("refuse l'export si l'e-mail n'est pas vérifié", async () => {
		const { utilisateur, exploitation } = await contexte({ verifie: false });
		await expect(
			genererExport(utilisateur.id, exploitation.id, { type: 'registre', formatCode: 'registre_csv', formatVersion: 1 })
		).rejects.toMatchObject({ code: 'email_non_verifie' });
	});

	it('refuse le registre si le SIRET est absent (mention obligatoire, arrêté du 24/12/2025)', async () => {
		const { utilisateur, exploitation } = await contexte({ siret: false });
		await expect(
			genererExport(utilisateur.id, exploitation.id, { type: 'registre', formatCode: 'registre_csv', formatVersion: 1 })
		).rejects.toMatchObject({ code: 'siret_manquant' });
	});

	it('refuse un format inconnu ou retiré', async () => {
		const { utilisateur, exploitation } = await contexte();
		await expect(
			genererExport(utilisateur.id, exploitation.id, { type: 'registre', formatCode: 'format_fantome', formatVersion: 9 })
		).rejects.toMatchObject({ code: 'payload_invalide' });
	});
});

describe('exports — registre CSV v1 (arrêté du 24/12/2025)', () => {
	it('produit un CSV avec toutes les mentions obligatoires et le trace dans exports_generes', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id);

		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre',
			formatCode: 'registre_csv',
			formatVersion: 1
		});

		expect(resultat.nomFichier).toMatch(/\.csv$/);
		const lignes = resultat.contenu.split('\n').filter((l) => l.trim());
		// en-tête : mentions de l'arrêté
		expect(lignes[0]).toContain('siret');
		expect(lignes[0]).toContain('numero_amm');
		expect(lignes[0]).toContain('dose_valeur');
		expect(lignes[0]).toContain('production_bio');
		// une ligne de données par traitement
		expect(lignes).toHaveLength(2);
		expect(lignes[1]).toContain('12345678901234');
		expect(lignes[1]).toContain('CUPROFIX 30 DISPERSS');
		expect(lignes[1]).toContain('2100170');
		expect(lignes[1]).toContain('2.5');
		expect(lignes[1]).toContain('kg/ha');
		expect(lignes[1]).toContain('2026-06-12');
		expect(lignes[1]).toContain('06:41');
		expect(lignes[1]).toContain('Les Fosses');
		expect(lignes[1]).toContain('ILOT-42');
		expect(lignes[1]).toContain('conversion');

		// traçabilité
		const [trace] = await sql()`SELECT * FROM exports_generes`;
		expect(trace.format_code).toBe('registre_csv');
		expect(trace.format_version).toBe(1);
		expect(trace.nb_traitements).toBe(1);
		expect(trace.origine).toBe('serveur');
		const sha = createHash('sha256').update(resultat.contenu).digest('hex');
		expect(trace.somme_controle).toBe(sha);
		expect(resultat.sommeControle).toBe(sha);
	});

	it('est déterministe : deux générations identiques → même somme de contrôle', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id);
		const params = { type: 'registre' as const, formatCode: 'registre_csv', formatVersion: 1 };
		const a = await genererExport(utilisateur.id, exploitation.id, params);
		const b = await genererExport(utilisateur.id, exploitation.id, params);
		expect(a.sommeControle).toBe(b.sommeControle);
	});

	it('échappe les champs contenant des points-virgules et des guillemets', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id, {
			produit: { nomSaisi: 'PRODUIT; "SPÉCIAL"', ammSaisi: null },
			commentaire: 'vent 12 km/h; rafales'
		});
		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre', formatCode: 'registre_csv', formatVersion: 1
		});
		expect(resultat.contenu).toContain('"PRODUIT; ""SPÉCIAL"""');
	});

	it('neutralise les formules de tableur (injection CSV, OWASP)', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		// Un nom de produit malveillant : ouvert dans Excel, « = » lance une formule.
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id, {
			produit: { nomSaisi: '=cmd|\'/c calc\'!A1', ammSaisi: null },
			commentaire: '@SUM(1+1)'
		});

		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre',
			formatCode: 'registre_csv',
			formatVersion: 1
		});

		// Aucune cellule ne commence par un caractère exécutable…
		for (const ligne of resultat.contenu.split('\n').slice(1).filter(Boolean)) {
			for (const cellule of ligne.split(';')) {
				const nu = cellule.replace(/^"|"$/g, '');
				expect(nu.startsWith('=') || nu.startsWith('@') || nu.startsWith('+')).toBe(false);
			}
		}
		// … mais la donnée reste lisible (désamorcée, pas effacée).
		expect(resultat.contenu).toContain('calc');
		expect(resultat.contenu).toContain('SUM(1+1)');
	});

	it('filtre par période', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id, { dateTraitement: '2026-06-12' });
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id, { dateTraitement: '2026-03-01' });

		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre', formatCode: 'registre_csv', formatVersion: 1,
			periodeDebut: '2026-06-01', periodeFin: '2026-06-30'
		});
		expect(resultat.nbTraitements).toBe(1);
	});

	it('gratuit : seule la campagne courante est exportable dans le registre', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte({ formule: 'gratuit' });
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id, { dateTraitement: '2026-06-12' }); // campagne 2025 (courante au 17/07/2026)
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id, { dateTraitement: '2025-06-12' }); // campagne 2024

		const gratuit = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre', formatCode: 'registre_csv', formatVersion: 1
		});
		expect(gratuit.nbTraitements).toBe(1);

		await sql()`UPDATE exploitations SET formule = 'standard'`;
		const standard = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre', formatCode: 'registre_csv', formatVersion: 1
		});
		expect(standard.nbTraitements).toBe(2);
	});

	it('les traitements supprimés (soft delete) sont exclus du registre', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id);
		await sql()`UPDATE traitements SET supprime_le = now()`;
		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre', formatCode: 'registre_csv', formatVersion: 1
		});
		expect(resultat.nbTraitements).toBe(0);
	});
});

describe('exports — registre XML v1', () => {
	it('produit un XML structuré portant les mêmes mentions', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id);

		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre', formatCode: 'registre_xml', formatVersion: 1
		});

		expect(resultat.nomFichier).toMatch(/\.xml$/);
		expect(resultat.contenu).toContain('<?xml version="1.0" encoding="UTF-8"?>');
		expect(resultat.contenu).toContain('<registre');
		expect(resultat.contenu).toContain('<siret>12345678901234</siret>');
		expect(resultat.contenu).toContain('<numeroAmm>2100170</numeroAmm>');
		expect(resultat.contenu).toContain('<doseUnite>kg/ha</doseUnite>');
		expect(resultat.contenu).toContain('<productionBio>conversion</productionBio>');
	});

	it('échappe les caractères XML spéciaux', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitementDeReference(utilisateur.id, exploitation.id, parcelle.id, {
			produit: { nomSaisi: 'BOUILLIE <SUD> & FILS', ammSaisi: null }
		});
		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre', formatCode: 'registre_xml', formatVersion: 1
		});
		expect(resultat.contenu).toContain('BOUILLIE &lt;SUD&gt; &amp; FILS');
	});
});
