import { describe, expect, it } from 'vitest';
import { trouverAdaptateur } from '$lib/server/exports/adaptateurs';
import type { LigneRegistre } from '$lib/server/exports/extraction';

/**
 * Injection de formule CSV (CWE-1236) : une valeur saisie par l'utilisateur qui
 * commence par un caractère déclencheur (`=`, `+`, `-`, `@`, tabulation) ne doit
 * jamais rester interprétable comme une formule à l'ouverture dans un tableur.
 */
function ligne(surcharges: Partial<LigneRegistre>): LigneRegistre {
	return {
		siret: '12345678901234',
		exploitationNom: 'Domaine des Fosses',
		parcelleNom: 'Les Fosses',
		referenceIlotPac: 'ILOT-42',
		culture: 'Vigne',
		produitNom: 'CUPROFIX',
		numeroAmm: '2100170',
		doseValeur: '2.5',
		doseUniteLibelle: 'kg/ha',
		dateTraitement: '2026-06-12',
		heureTraitement: '06:41',
		surfaceTraiteeHa: '1.85',
		volumeTraiteL: null,
		productionBio: 'conversion',
		auteurNom: 'Jean',
		commentaire: null,
		...surcharges
	};
}

describe('export CSV — neutralisation de l’injection de formule', () => {
	const csv = trouverAdaptateur('registre_csv', 1)!;
	const meta = { exploitationNom: 'Domaine des Fosses', siret: '12345678901234' };

	it('préfixe d’une apostrophe les cellules commençant par un déclencheur', () => {
		const contenu = csv.generer(
			[ligne({ commentaire: '=1+2', produitNom: '+SUM(A1)', culture: '@cmd', auteurNom: '-2' })],
			meta
		) as string;
		const cellules = contenu.split('\n')[1].split(';');
		expect(cellules).toContain("'=1+2");
		expect(cellules).toContain("'+SUM(A1)");
		expect(cellules).toContain("'@cmd");
		expect(cellules).toContain("'-2");
		// Aucune cellule ne commence par un caractère de formule non neutralisé.
		for (const c of cellules) expect(/^[=+\-@\t]/.test(c)).toBe(false);
	});

	it('neutralise puis échappe une formule contenant un séparateur', () => {
		const contenu = csv.generer([ligne({ commentaire: '=HYPERLINK("http://x";"a")' })], meta) as string;
		expect(contenu).toContain('"\'=HYPERLINK(""http://x"";""a"")"');
	});

	it('laisse intactes les valeurs légitimes', () => {
		const contenu = csv.generer([ligne({ produitNom: 'CUPROFIX 30 DISPERSS' })], meta) as string;
		expect(contenu).toContain('CUPROFIX 30 DISPERSS');
		expect(contenu).not.toContain("'CUPROFIX");
	});
});
