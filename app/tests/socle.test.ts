import { describe, expect, it } from 'vitest';
import { getDb, sqlClient } from '$lib/server/db/client';

describe('socle — connexion base de données', () => {
	it('se connecte à la base de test et répond à SELECT 1', async () => {
		const rows = await sqlClient()`select 1 as un`;
		expect(rows[0].un).toBe(1);
	});

	it('expose un client Drizzle', () => {
		expect(getDb()).toBeDefined();
	});

	it('refuse de tourner ailleurs que sur la base de test', () => {
		expect(process.env.DATABASE_URL).toMatch(/_test\b/);
	});
});
