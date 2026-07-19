import 'dotenv/config';
import postgres from 'postgres';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';

// Client paresseux : l'URL est lue au premier usage, ce qui permet au harnais
// de tests de rebrancher DATABASE_URL vers pulvo_test avant toute connexion.
let sql: ReturnType<typeof postgres> | undefined;
let db: PostgresJsDatabase | undefined;

function databaseUrl(): string {
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error("Variable d'environnement manquante : DATABASE_URL");
	return url;
}

export function sqlClient() {
	sql ??= postgres(databaseUrl(), { max: 10, onnotice: () => {} });
	return sql;
}

export function getDb() {
	db ??= drizzle(sqlClient());
	return db;
}

export async function closeDb() {
	await sql?.end({ timeout: 5 });
	sql = undefined;
	db = undefined;
}
