import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { viderBoiteEmails } from '$lib/server/email/mailer';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation, modifierExploitation } from '$lib/server/registre/exploitations';
import { creerParcelle } from '$lib/server/registre/parcelles';
import { creerTraitements } from '$lib/server/registre/traitements';
import { inviterMembre, accepterInvitation } from '$lib/server/registre/membres';
import { genererExport } from '$lib/server/exports/service';
import { genererIntegralJson } from '$lib/server/exports/integral';

const sql = () => sqlClient();

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
	viderBoiteEmails();
});
afterAll(async () => {
	await closeDb();
});

/** Tenant complet : propriétaire vérifié + membre invité, parcelle, traitement, export. */
async function tenantComplet() {
	const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	await sql()`UPDATE utilisateurs SET email_verifie_le = now() WHERE id = ${utilisateur.id}`;
	const exploitation = await creerExploitation(utilisateur.id, {
		nom: 'Domaine des Fosses',
		departement: '16'
	});
	await modifierExploitation(utilisateur.id, exploitation.id, { siret: '12345678901234' });
	const parcelle = await creerParcelle(utilisateur.id, exploitation.id, {
		nom: 'Les Fosses',
		surfaceHa: '1.85',
		culture: 'Vigne',
		referenceIlotPac: 'ILOT-42',
		statutBio: 'conversion'
	});
	await creerTraitements(utilisateur.id, exploitation.id, {
		lignes: [{ parcelleId: parcelle.id, surfaceTraiteeHa: '1.85' }],
		produit: { nomSaisi: 'CUPROFIX 30 DISPERSS', ammSaisi: '2100170' },
		doseValeur: '2.5',
		doseUnite: 'kg_ha',
		dateTraitement: '2026-06-12',
		heureTraitement: '06:41'
	});
	await genererExport(utilisateur.id, exploitation.id, {
		type: 'registre',
		formatCode: 'registre_csv',
		formatVersion: 1
	});
	return { utilisateur, exploitation, parcelle };
}

describe('export intégral (E-25) — integral_json v1', () => {
	it('produit un JSON versionné et documenté portant chaque table du tenant', async () => {
		const { exploitation } = await tenantComplet();

		const json = await genererIntegralJson(exploitation.id);
		const donnees = JSON.parse(json);

		expect(donnees.format).toBe('integral_json');
		expect(donnees.version).toBe(1);
		expect(donnees.documentation).toBe('https://pulvo.fr/aide/export-integral');
		// Toutes les clés attendues du schéma public sont présentes.
		expect(donnees).toHaveProperty('membres');
		expect(donnees).toHaveProperty('parcelles');
		expect(donnees).toHaveProperty('produits_locaux');
		expect(donnees).toHaveProperty('traitements');
		expect(donnees).toHaveProperty('historique_modifications');
		expect(donnees).toHaveProperty('exports_generes');
	});

	it("inclut l'exploitation, ses membres et ses données métier", async () => {
		const { exploitation, utilisateur } = await tenantComplet();
		await sql()`UPDATE exploitations SET formule = 'standard' WHERE id = ${exploitation.id}`;
		const invite = await inscrire({ email: 'kevin@example.fr', motDePasse: 'tracteur2026!' });
		const inv = await inviterMembre(utilisateur.id, exploitation.id, 'kevin@example.fr');
		await accepterInvitation(invite.utilisateur.id, inv.jeton, 'Kevin');

		const donnees = JSON.parse(await genererIntegralJson(exploitation.id));

		expect(donnees.exploitation.nom).toBe('Domaine des Fosses');
		expect(donnees.exploitation.siret).toBe('12345678901234');
		// Propriétaire + membre invité.
		expect(donnees.membres).toHaveLength(2);
		expect(donnees.membres.map((m: { email: string }) => m.email)).toContain('kevin@example.fr');
		expect(donnees.parcelles).toHaveLength(1);
		expect(donnees.parcelles[0].nom).toBe('Les Fosses');
		expect(donnees.traitements).toHaveLength(1);
		expect(Array.isArray(donnees.historique_modifications)).toBe(true);
		// L'export généré est tracé dans le bundle.
		expect(donnees.exports_generes).toHaveLength(1);
		expect(donnees.exports_generes[0].format_code).toBe('registre_csv');
	});

	it('cloisonne les tenants : un autre tenant ne fuit jamais', async () => {
		const { exploitation } = await tenantComplet();
		const autre = await inscrire({ email: 'autre@example.fr', motDePasse: 'motdepasse1!' });
		const autreExpl = await creerExploitation(autre.utilisateur.id, {
			nom: 'Autre Domaine',
			departement: '33'
		});
		await creerParcelle(autre.utilisateur.id, autreExpl.id, {
			nom: 'Parcelle voisine',
			surfaceHa: '3.2',
			culture: 'Blé'
		});

		const donnees = JSON.parse(await genererIntegralJson(exploitation.id));
		expect(donnees.parcelles).toHaveLength(1);
		expect(donnees.parcelles[0].nom).toBe('Les Fosses');
	});

	it('reste valide pour un tenant sans données métier (tableaux vides)', async () => {
		const { utilisateur } = await inscrire({ email: 'vide@example.fr', motDePasse: 'vigne2026!' });
		const exploitation = await creerExploitation(utilisateur.id, {
			nom: 'Nouveau Domaine',
			departement: '84'
		});

		const donnees = JSON.parse(await genererIntegralJson(exploitation.id));
		expect(donnees.exploitation.nom).toBe('Nouveau Domaine');
		expect(donnees.membres).toHaveLength(1); // le propriétaire
		expect(donnees.parcelles).toEqual([]);
		expect(donnees.traitements).toEqual([]);
		expect(donnees.exports_generes).toEqual([]);
	});
});
