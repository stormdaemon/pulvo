/**
 * Runner de migrations pour l'image de production (aucune dépendance dev).
 * Utilise le migrateur de drizzle-orm (dépendance de production) et le dossier
 * `drizzle/` embarqué. Exécuté par l'entrypoint du conteneur AVANT le démarrage
 * du serveur : `docker compose up` crée le schéma et les seeds tout seul.
 *
 * Idempotent : les migrations déjà appliquées sont ignorées (table de suivi
 * `drizzle.__drizzle_migrations`). On tolère une base indisponible au démarrage
 * (le conteneur db peut mettre quelques secondes) via quelques tentatives.
 */
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';

const url = process.env.DATABASE_URL;
if (!url) {
	console.error('[migrate] DATABASE_URL manquante.');
	process.exit(1);
}

const MAX_TENTATIVES = 15;
const DELAI_MS = 2000;

async function attendre(ms) {
	return new Promise((r) => setTimeout(r, ms));
}

for (let tentative = 1; tentative <= MAX_TENTATIVES; tentative++) {
	const sql = postgres(url, { max: 1, onnotice: () => {} });
	try {
		await migrate(drizzle(sql), { migrationsFolder: 'drizzle' });
		await sql.end();
		console.log('[migrate] Migrations appliquées.');
		process.exit(0);
	} catch (e) {
		await sql.end().catch(() => {});
		const cause = e?.code === 'ECONNREFUSED' || /ECONNREFUSED|starting up|the database system/i.test(String(e?.message));
		if (cause && tentative < MAX_TENTATIVES) {
			console.log(`[migrate] Base pas encore prête (tentative ${tentative}/${MAX_TENTATIVES})…`);
			await attendre(DELAI_MS);
			continue;
		}
		console.error('[migrate] Échec des migrations :', e);
		process.exit(1);
	}
}
