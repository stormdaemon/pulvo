/**
 * Campagnes culturales (doc 04 § 2.1) : 1er septembre N → 31 août N+1.
 * Bornes et libellés partagés par E-08, E-15, E-16.
 */
import { describe, expect, it } from 'vitest';
import { campagneDe, campagnesDepuis, dansCampagne, libelleCampagne } from '$lib/client/campagnes';

describe('campagneDe', () => {
	it('avant le 1er septembre : la campagne a commencé l\'automne précédent', () => {
		const c = campagneDe(new Date('2026-08-31T12:00:00'));
		expect(c.code).toBe('2025-2026');
		expect(c.debut).toBe('2025-09-01');
		expect(c.fin).toBe('2026-08-31');
	});

	it('à partir du 1er septembre : nouvelle campagne', () => {
		const c = campagneDe(new Date('2026-09-01T00:30:00'));
		expect(c.code).toBe('2026-2027');
		expect(c.debut).toBe('2026-09-01');
		expect(c.fin).toBe('2027-08-31');
		expect(c.id).toBe(2026);
	});

	it('cœur d\'hiver : la campagne de l\'automne précédent', () => {
		expect(campagneDe(new Date('2027-02-15T12:00:00')).code).toBe('2026-2027');
	});

	it('libellé complet pour l\'en-tête E-08', () => {
		expect(libelleCampagne(campagneDe(new Date('2026-10-03T12:00:00')))).toBe('Campagne 2026-2027');
	});
});

describe('campagnesDepuis', () => {
	it('sans date : la campagne courante seule', () => {
		const liste = campagnesDepuis(null);
		expect(liste).toHaveLength(1);
		expect(liste[0].id).toBe(campagneDe().id);
	});

	it('de la plus ancienne à la courante, plus récente d\'abord', () => {
		const courante = campagneDe();
		const liste = campagnesDepuis(`${courante.id - 2}-10-15`);
		expect(liste.map((c) => c.id)).toEqual([courante.id, courante.id - 1, courante.id - 2]);
	});
});

describe('dansCampagne', () => {
	it('inclut les bornes, exclut le hors-campagne', () => {
		const c = campagneDe(new Date('2026-10-01T12:00:00')); // 2026-2027
		expect(dansCampagne('2026-09-01', c)).toBe(true);
		expect(dansCampagne('2027-08-31', c)).toBe(true);
		expect(dansCampagne('2027-09-01', c)).toBe(false);
		expect(dansCampagne('2026-08-31', c)).toBe(false);
	});
});
