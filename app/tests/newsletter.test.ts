/**
 * Newsletter hebdomadaire : semaine ISO, HMAC de désabonnement, sélection des
 * candidats (formule gratuite, vérifiés, non désabonnés, pas déjà servis,
 * quota 40/j), envoi idempotent, endpoint de désabonnement/réabonnement.
 */
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation } from '$lib/server/registre/exploitations';
import { derniersEmails, viderBoiteEmails } from '$lib/server/email/mailer';
import {
	semaineIso,
	jetonDesabonnement,
	verifierJetonDesabonnement,
	corpsNewsletter,
	selectionnerCandidats,
	executerEnvoiNewsletter,
	desabonner,
	reabonner,
	LIMITE_ENVOIS_JOUR
} from '$lib/server/newsletter/service';
import { POST as desabonnementPost } from '../src/routes/api/newsletter/desabonnement/+server';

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

/** Crée un compte + exploitation (formule gratuite par défaut). */
async function utilisateurGratuit(email: string, { verifie = true } = {}) {
	const { utilisateur } = await inscrire({ email, motDePasse: 'vigne2026!' });
	if (verifie) {
		await sql()`UPDATE utilisateurs SET email_verifie_le = now() WHERE id = ${utilisateur.id}`;
	}
	await creerExploitation(utilisateur.id, { nom: 'Domaine' });
	return utilisateur;
}

describe('semaineIso', () => {
	it('formate la semaine ISO au format AAAA-SNN', () => {
		expect(semaineIso(new Date('2026-08-03T12:00:00Z'))).toBe('2026-S32');
		expect(semaineIso(new Date('2026-01-01T12:00:00Z'))).toBe('2026-S01');
		// 29/12/2025 (lundi) appartient à la semaine 1 ISO de 2026.
		expect(semaineIso(new Date('2025-12-29T12:00:00Z'))).toBe('2026-S01');
	});
});

describe('HMAC de désabonnement', () => {
	it('jeton stable, hexadécimal, vérifiable ; insensible à la casse de l’e-mail', () => {
		const jeton = jetonDesabonnement('JM@Example.fr');
		expect(jeton).toMatch(/^[0-9a-f]{64}$/);
		expect(jeton).toBe(jetonDesabonnement('jm@example.fr'));
		expect(verifierJetonDesabonnement('jm@example.fr', jeton)).toBe(true);
	});

	it('rejette un jeton faux, un e-mail différent, une chaîne quelconque', () => {
		const jeton = jetonDesabonnement('jm@example.fr');
		expect(verifierJetonDesabonnement('jm@example.fr', '0'.repeat(64))).toBe(false);
		expect(verifierJetonDesabonnement('autre@example.fr', jeton)).toBe(false);
		expect(verifierJetonDesabonnement('jm@example.fr', 'pas-du-hex')).toBe(false);
		expect(verifierJetonDesabonnement('', jeton)).toBe(false);
	});
});

describe('corpsNewsletter', () => {
	it('sujet exact, conseil, rappel Standard et lien de désabonnement valide', () => {
		const { sujet, corps } = corpsNewsletter('jm@example.fr', new Date('2026-08-03T12:00:00Z'));
		expect(sujet).toBe('Pulvo — le geste de la semaine');
		expect(corps).toContain('139 €/an');
		const lien = corps.match(/\/desabonnement\?email=[^&\s]+&jeton=[0-9a-f]{64}/)?.[0];
		expect(lien).toBeTruthy();
		expect(lien).toContain(encodeURIComponent('jm@example.fr'));
	});

	it('le conseil tourne d’une semaine à l’autre', () => {
		const s32 = corpsNewsletter('jm@example.fr', new Date('2026-08-03T12:00:00Z')).corps;
		const s33 = corpsNewsletter('jm@example.fr', new Date('2026-08-10T12:00:00Z')).corps;
		expect(s32).not.toBe(s33);
	});
});

describe('selectionnerCandidats', () => {
	it('retient un compte gratuit vérifié', async () => {
		await utilisateurGratuit('jm@example.fr');
		const candidats = await selectionnerCandidats('2026-S32');
		expect(candidats.map((c) => c.email)).toEqual(['jm@example.fr']);
	});

	it('écarte : Standard, non vérifié, désabonné, déjà servi cette semaine', async () => {
		const standard = await utilisateurGratuit('standard@example.fr');
		await sql()`UPDATE exploitations SET formule = 'standard'`;
		const nonVerifie = await inscrire({ email: 'nonverifie@example.fr', motDePasse: 'vigne2026!' });
		await creerExploitation(nonVerifie.utilisateur.id, { nom: 'Domaine 2' });
		const desabonne = await utilisateurGratuit('desabonne@example.fr');
		await desabonner('desabonne@example.fr');
		const dejaServi = await utilisateurGratuit('servi@example.fr');
		await sql()`INSERT INTO newsletter_envois (utilisateur_id, semaine)
			VALUES (${dejaServi.id}, '2026-S32')`;
		const eligible = await utilisateurGratuit('eligible@example.fr');

		const candidats = await selectionnerCandidats('2026-S32');
		expect(candidats.map((c) => c.email)).toEqual(['eligible@example.fr']);
		// … mais « déjà servi S32 » redevient candidat la semaine suivante.
		const semaineSuivante = await selectionnerCandidats('2026-S33');
		expect(semaineSuivante.map((c) => c.email).sort()).toEqual([
			'eligible@example.fr',
			'servi@example.fr'
		]);
		expect(standard.id).toBeTruthy();
	});

	it('respecte la limite d’envois (quota 40/jour par défaut)', async () => {
		for (const n of [1, 2, 3]) await utilisateurGratuit(`u${n}@example.fr`);
		expect(LIMITE_ENVOIS_JOUR).toBe(40);
		const candidats = await selectionnerCandidats('2026-S32', 2);
		expect(candidats).toHaveLength(2);
	});
});

describe('executerEnvoiNewsletter', () => {
	it('envoie, journalise, et ne renvoie pas deux fois la même semaine', async () => {
		await utilisateurGratuit('jm@example.fr');

		const premier = await executerEnvoiNewsletter(new Date('2026-08-03T12:00:00Z'));
		expect(premier).toMatchObject({ semaine: '2026-S32', envoyes: 1, echecs: 0 });
		expect(derniersEmails()).toHaveLength(1);
		expect(derniersEmails()[0].sujet).toBe('Pulvo — le geste de la semaine');
		expect(derniersEmails()[0].corps).toContain('/desabonnement?email=');
		const [trace] = await sql()`SELECT semaine FROM newsletter_envois`;
		expect(trace.semaine).toBe('2026-S32');

		// Relance le même jour : plus personne à servir.
		const relance = await executerEnvoiNewsletter(new Date('2026-08-03T18:00:00Z'));
		expect(relance.envoyes).toBe(0);
		expect(derniersEmails()).toHaveLength(1);
	});
});

describe('POST /api/newsletter/desabonnement', () => {
	it('désabonne avec un jeton valide (idempotent), réabonne sur action reabonner', async () => {
		await utilisateurGratuit('jm@example.fr');
		const jeton = jetonDesabonnement('jm@example.fr');

		const premiere = await desabonnementPost(
			fabriquerEvent({ body: { email: 'jm@example.fr', jeton } }) as never
		);
		expect(premiere.status).toBe(200);
		expect((await corps(premiere)).abonne).toBe(false);
		const [u] = await sql()`SELECT newsletter_desabonne_le FROM utilisateurs`;
		expect(u.newsletter_desabonne_le).not.toBeNull();

		// Idempotent : second désabonnement = même succès.
		const doublon = await desabonnementPost(
			fabriquerEvent({ body: { email: 'jm@example.fr', jeton } }) as never
		);
		expect(doublon.status).toBe(200);

		// Plus candidat à la newsletter.
		expect(await selectionnerCandidats('2026-S32')).toHaveLength(0);

		const reabo = await desabonnementPost(
			fabriquerEvent({ body: { email: 'jm@example.fr', jeton, action: 'reabonner' } }) as never
		);
		expect(reabo.status).toBe(200);
		expect((await corps(reabo)).abonne).toBe(true);
		const [u2] = await sql()`SELECT newsletter_desabonne_le FROM utilisateurs`;
		expect(u2.newsletter_desabonne_le).toBeNull();
		expect(await selectionnerCandidats('2026-S32')).toHaveLength(1);
	});

	it('400 jeton_invalide sur jeton faux ou paramètres manquants', async () => {
		const faux = await desabonnementPost(
			fabriquerEvent({ body: { email: 'jm@example.fr', jeton: '0'.repeat(64) } }) as never
		);
		expect(faux.status).toBe(400);
		expect((await corps(faux)).code).toBe('jeton_invalide');

		const manquant = await desabonnementPost(fabriquerEvent({ body: {} }) as never);
		expect(manquant.status).toBe(400);
	});

	it('succès même pour un e-mail inconnu (pas d’énumération)', async () => {
		const jeton = jetonDesabonnement('inconnu@example.fr');
		const reponse = await desabonnementPost(
			fabriquerEvent({ body: { email: 'inconnu@example.fr', jeton } }) as never
		);
		expect(reponse.status).toBe(200);
	});
});
