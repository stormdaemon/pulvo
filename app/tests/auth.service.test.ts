import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import {
	inscrire,
	connecter,
	validerSession,
	revoquerSession,
	demanderVerificationEmail,
	confirmerEmail,
	demanderReinitialisationMdp,
	reinitialiserMdp
} from '$lib/server/auth/service';
import { ErreurMetier } from '$lib/server/erreurs';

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

// ---------------------------------------------------------------------------
// Inscription (E-02)
// ---------------------------------------------------------------------------

describe('auth — inscription', () => {
	it('crée un utilisateur, son exploitation implicite absente, et ouvre une session', async () => {
		const res = await inscrire({ email: 'jean-marc@example.fr', motDePasse: 'vigne2026!' });
		expect(res.utilisateur.email).toBe('jean-marc@example.fr');
		expect(res.jetonSession).toMatch(/^[A-Za-z0-9_-]{20,}$/);

		// le mot de passe n'est jamais stocké en clair, le jeton jamais stocké tel quel
		const [u] = await sql()`SELECT mot_de_passe_hash FROM utilisateurs`;
		expect(u.mot_de_passe_hash).not.toContain('vigne2026!');
		const [s] = await sql()`SELECT jeton_hash FROM sessions`;
		expect(s.jeton_hash).not.toBe(res.jetonSession);
	});

	it("normalise l'e-mail (espaces, casse insensible à l'unicité)", async () => {
		await inscrire({ email: '  Jean.Dupont@Gmail.com ', motDePasse: 'vigne2026!' });
		await expect(
			inscrire({ email: 'jean.dupont@gmail.com', motDePasse: 'autremdp1' })
		).rejects.toMatchObject({ code: 'email_deja_utilise' });
	});

	it("refuse un e-mail invalide", async () => {
		await expect(inscrire({ email: 'pas-un-email', motDePasse: 'vigne2026!' })).rejects.toMatchObject({
			code: 'email_invalide'
		});
	});

	it('refuse un mot de passe de moins de 8 caractères (E-02)', async () => {
		await expect(
			inscrire({ email: 'jm@example.fr', motDePasse: 'court7c' })
		).rejects.toMatchObject({ code: 'mot_de_passe_trop_court' });
	});
});

// ---------------------------------------------------------------------------
// Connexion
// ---------------------------------------------------------------------------

describe('auth — connexion', () => {
	beforeEach(async () => {
		await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	});

	it('accepte le bon couple e-mail / mot de passe', async () => {
		const res = await connecter({ email: 'JM@example.fr', motDePasse: 'vigne2026!' });
		expect(res.utilisateur.email).toBe('jm@example.fr');
		expect(res.jetonSession).toBeTruthy();
	});

	it("refuse un mauvais mot de passe et un e-mail inconnu avec LA MÊME erreur (anti-énumération)", async () => {
		const e1 = await connecter({ email: 'jm@example.fr', motDePasse: 'mauvais!' }).catch((e) => e);
		const e2 = await connecter({ email: 'inconnu@example.fr', motDePasse: 'vigne2026!' }).catch((e) => e);
		expect(e1).toBeInstanceOf(ErreurMetier);
		expect(e1.code).toBe('identifiants_invalides');
		expect(e2.code).toBe('identifiants_invalides');
		expect(e1.message).toBe(e2.message);
	});

	it('refuse la connexion d’un compte désactivé (supprime_le)', async () => {
		await sql()`UPDATE utilisateurs SET supprime_le = now()`;
		await expect(
			connecter({ email: 'jm@example.fr', motDePasse: 'vigne2026!' })
		).rejects.toMatchObject({ code: 'identifiants_invalides' });
	});
});

// ---------------------------------------------------------------------------
// Sessions (longues et glissantes, doc 04 § 3.5)
// ---------------------------------------------------------------------------

describe('auth — sessions', () => {
	it('valide un jeton et prolonge la session (expiration glissante)', async () => {
		const { jetonSession } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
		// vieillit artificiellement la session : expire dans 10 jours
		await sql()`UPDATE sessions SET expire_le = now() + interval '10 days'`;
		const session = await validerSession(jetonSession);
		expect(session?.utilisateur.email).toBe('jm@example.fr');
		const [s] = await sql()`SELECT expire_le FROM sessions`;
		// re-prolongée à ~90 jours
		expect(new Date(s.expire_le).getTime()).toBeGreaterThan(Date.now() + 80 * 86400_000);
	});

	it('rejette un jeton inconnu, une session expirée, une session révoquée', async () => {
		const { jetonSession } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
		expect(await validerSession('jeton-bidon')).toBeNull();

		await sql()`UPDATE sessions SET expire_le = now() - interval '1 minute'`;
		expect(await validerSession(jetonSession)).toBeNull();

		await sql()`UPDATE sessions SET expire_le = now() + interval '90 days'`;
		await revoquerSession(jetonSession);
		expect(await validerSession(jetonSession)).toBeNull();
	});
});

// ---------------------------------------------------------------------------
// Vérification d'e-mail (E-03) — non bloquante, requise avant export/paiement
// ---------------------------------------------------------------------------

describe('auth — vérification e-mail', () => {
	it('émet un jeton (48 h) puis marque l’e-mail vérifié', async () => {
		const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
		const jeton = await demanderVerificationEmail(utilisateur.id);
		expect(jeton).toBeTruthy();

		await confirmerEmail(jeton);
		const [u] = await sql()`SELECT email_verifie_le FROM utilisateurs`;
		expect(u.email_verifie_le).not.toBeNull();
	});

	it('refuse un jeton expiré et un jeton déjà utilisé', async () => {
		const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
		const jeton = await demanderVerificationEmail(utilisateur.id);

		await sql()`UPDATE jetons_action SET expire_le = now() - interval '1 minute'`;
		await expect(confirmerEmail(jeton)).rejects.toMatchObject({ code: 'jeton_invalide' });

		await sql()`UPDATE jetons_action SET expire_le = now() + interval '48 hours'`;
		await confirmerEmail(jeton);
		await expect(confirmerEmail(jeton)).rejects.toMatchObject({ code: 'jeton_invalide' });
	});
});

// ---------------------------------------------------------------------------
// Mot de passe oublié (E-02 sad path)
// ---------------------------------------------------------------------------

describe('auth — réinitialisation du mot de passe', () => {
	it("renvoie null pour un e-mail inconnu (pas d'énumération), un jeton sinon", async () => {
		await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
		expect(await demanderReinitialisationMdp('inconnu@example.fr')).toBeNull();
		expect(await demanderReinitialisationMdp('jm@example.fr')).toBeTruthy();
	});

	it('réinitialise le mot de passe, révoque les sessions, invalide le jeton', async () => {
		const { jetonSession } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
		const jeton = (await demanderReinitialisationMdp('jm@example.fr'))!;

		await reinitialiserMdp(jeton, 'nouveauMdp1!');

		// l'ancien mot de passe ne passe plus, le nouveau oui
		await expect(
			connecter({ email: 'jm@example.fr', motDePasse: 'vigne2026!' })
		).rejects.toMatchObject({ code: 'identifiants_invalides' });
		await connecter({ email: 'jm@example.fr', motDePasse: 'nouveauMdp1!' });

		// toutes les sessions antérieures sont révoquées
		expect(await validerSession(jetonSession)).toBeNull();

		// le jeton ne se rejoue pas
		await expect(reinitialiserMdp(jeton, 'encoreUnAutre1')).rejects.toMatchObject({
			code: 'jeton_invalide'
		});
	});

	it('refuse un nouveau mot de passe trop court', async () => {
		await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
		const jeton = (await demanderReinitialisationMdp('jm@example.fr'))!;
		await expect(reinitialiserMdp(jeton, 'court7c')).rejects.toMatchObject({
			code: 'mot_de_passe_trop_court'
		});
	});
});
