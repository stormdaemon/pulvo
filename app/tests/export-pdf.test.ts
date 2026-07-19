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

async function contexte() {
	const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	await sql()`UPDATE utilisateurs SET email_verifie_le = now()`;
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
	return { utilisateur, exploitation, parcelle };
}

async function traitement(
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

const debut = (u: Uint8Array, n = 5) => new TextDecoder().decode(u.slice(0, n));

describe('export — registre PDF v1', () => {
	it('génère un vrai PDF (%PDF-) et le trace dans exports_generes', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitement(utilisateur.id, exploitation.id, parcelle.id);

		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre',
			formatCode: 'registre_pdf',
			formatVersion: 1
		});

		expect(resultat.nomFichier).toMatch(/\.pdf$/);
		expect(resultat.typeMime).toContain('application/pdf');
		expect(resultat.contenu).toBeInstanceOf(Uint8Array);
		expect(debut(resultat.contenu as unknown as Uint8Array)).toBe('%PDF-');
		expect(resultat.nbTraitements).toBe(1);

		const [trace] = await sql()`SELECT * FROM exports_generes`;
		expect(trace.format_code).toBe('registre_pdf');
		expect(trace.format_version).toBe(1);
		expect(trace.nb_traitements).toBe(1);
		const sha = createHash('sha256').update(resultat.contenu).digest('hex');
		expect(trace.somme_controle).toBe(sha);
		expect(resultat.sommeControle).toBe(sha);
	});

	it('est déterministe : deux générations → même somme de contrôle', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitement(utilisateur.id, exploitation.id, parcelle.id);
		const params = { type: 'registre' as const, formatCode: 'registre_pdf', formatVersion: 1 };
		const a = await genererExport(utilisateur.id, exploitation.id, params);
		const b = await genererExport(utilisateur.id, exploitation.id, params);
		expect(a.sommeControle).toBe(b.sommeControle);
	});

	it('ne plante pas sur une fixture avec accents et caractères spéciaux', async () => {
		const { utilisateur, exploitation, parcelle } = await contexte();
		await traitement(utilisateur.id, exploitation.id, parcelle.id, {
			produit: { nomSaisi: 'BOUILLIE BORDELAISE « SPÉCIALE » — Côte-d’Or', ammSaisi: null },
			commentaire: 'Météo : vent léger, hygrométrie élevée — traitement à l’aube'
		});
		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre',
			formatCode: 'registre_pdf',
			formatVersion: 1
		});
		expect(debut(resultat.contenu as unknown as Uint8Array)).toBe('%PDF-');
		expect(resultat.nbTraitements).toBe(1);
	});

	it('génère un PDF même sur un registre vide (E-17)', async () => {
		const { utilisateur, exploitation } = await contexte();
		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'registre',
			formatCode: 'registre_pdf',
			formatVersion: 1
		});
		expect(debut(resultat.contenu as unknown as Uint8Array)).toBe('%PDF-');
		expect(resultat.nbTraitements).toBe(0);
	});
});
