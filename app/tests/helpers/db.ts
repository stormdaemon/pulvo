import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { sqlClient } from '$lib/server/db/client';

let migrationsAppliquees = false;

/** Applique les migrations Drizzle sur la base de test (une fois par processus). */
export async function appliquerMigrations() {
	if (migrationsAppliquees) return;
	const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
	try {
		await migrate(drizzle(sql), { migrationsFolder: 'drizzle' });
	} finally {
		await sql.end();
	}
	migrationsAppliquees = true;
}

/** Tables mutables vidées entre les tests (les référentiels seedés par migration restent). */
const TABLES_A_VIDER = [
	'suppressions_rgpd',
	'newsletter_envois',
	'leads_magnet',
	'exports_generes',
	'stripe_evenements',
	'abonnements',
	'sync_operations',
	'sync_lots',
	'conflits_sync',
	'revisions',
	'traitements',
	'produits_locaux',
	'parcelles',
	'appareils',
	'jetons_action',
	'sessions',
	'invitations',
	'membres_exploitation',
	'exploitations',
	'utilisateurs',
	'ephy_noms_alternatifs',
	'ephy_usages',
	'ephy_produits',
	'ephy_synchronisations'
];

export async function viderBase() {
	const sql = sqlClient();
	await sql.unsafe(`TRUNCATE ${TABLES_A_VIDER.join(', ')} RESTART IDENTITY CASCADE`);
}

/**
 * Connexion applicative `pulvo_app` (rôle non superutilisateur soumis à la RLS).
 * À fermer par l'appelant.
 */
export function connexionApp() {
	const url = new URL(process.env.DATABASE_URL!);
	url.username = 'pulvo_app';
	url.password = 'pulvo_app_dev';
	return postgres(url.toString(), { max: 2, onnotice: () => {} });
}
