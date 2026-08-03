/**
 * Lead magnet « modèle Excel de registre » (doc 02 § 5) : enregistrement de
 * l'adresse dans leads_magnet, envoi de l'e-mail avec le lien, anti-énumération.
 */
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { derniersEmails, viderBoiteEmails } from '$lib/server/email/mailer';
import { POST as leadMagnetPost } from '../src/routes/api/lead-magnet/+server';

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

describe('POST /api/lead-magnet', () => {
	it('enregistre le lead et envoie le lien de téléchargement', async () => {
		const reponse = await leadMagnetPost(
			fabriquerEvent({ body: { email: 'Viticulteur@Example.fr', profil: 'viticulteur' } }) as never
		);
		expect(reponse.status).toBe(200);
		expect((await corps(reponse)).recu).toBe(true);

		// Adresse normalisée (citext), source conservée.
		const leads = await sqlClient()`SELECT email, source FROM leads_magnet`;
		expect(leads).toHaveLength(1);
		expect(leads[0].email).toBe('viticulteur@example.fr');
		expect(leads[0].source).toBe('viticulteur');

		// E-mail de livraison : ton Pulvo, lien vers le modèle statique.
		const envois = derniersEmails();
		expect(envois).toHaveLength(1);
		expect(envois[0].destinataire).toBe('viticulteur@example.fr');
		expect(envois[0].sujet).toContain('registre phytosanitaire');
		expect(envois[0].corps).toContain('/modeles/modele-registre-phytosanitaire.xlsx');
	});

	it('anti-énumération : adresse déjà connue → même succès, pas de doublon', async () => {
		const premier = await leadMagnetPost(fabriquerEvent({ body: { email: 'jm@example.fr' } }) as never);
		const second = await leadMagnetPost(fabriquerEvent({ body: { email: 'JM@example.fr' } }) as never);
		expect(premier.status).toBe(200);
		expect(second.status).toBe(200);
		expect(await corps(premier)).toEqual(await corps(second));

		const leads = await sqlClient()`SELECT email FROM leads_magnet`;
		expect(leads).toHaveLength(1);
		// L'e-mail est renvoyé (fichier perdu) — la réponse ne change rien.
		expect(derniersEmails()).toHaveLength(2);
	});

	it('400 sur adresse invalide (sans écriture ni envoi)', async () => {
		const reponse = await leadMagnetPost(fabriquerEvent({ body: { email: 'pas-un-email' } }) as never);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).recu).toBe(false);
		expect((await sqlClient()`SELECT email FROM leads_magnet`)).toHaveLength(0);
		expect(derniersEmails()).toHaveLength(0);
	});
});
