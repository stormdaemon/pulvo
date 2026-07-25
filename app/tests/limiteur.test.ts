/**
 * Limitation de débit (OWASP A07 — anti-force brute).
 * Le limiteur est neutralisé sous Vitest par défaut : on l'active explicitement
 * ici pour éprouver sa logique.
 */
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	REGLES,
	ipClient,
	reinitialiserLimite,
	verifierLimite,
	viderLimites
} from '$lib/server/securite/limiteur';

process.env.PULVO_LIMITEUR = 'on';

beforeEach(() => {
	viderLimites();
	vi.useRealTimers();
});

afterAll(() => {
	delete process.env.PULVO_LIMITEUR;
	vi.useRealTimers();
});

function tenter(action: Parameters<typeof verifierLimite>[0], id: string, fois: number) {
	for (let i = 0; i < fois; i++) verifierLimite(action, id);
}

describe('limiteur — blocage', () => {
	it('laisse passer jusqu’à la limite puis bloque en 429', () => {
		const max = REGLES.connexion.max;
		expect(() => tenter('connexion', '10.0.0.1', max)).not.toThrow();

		try {
			verifierLimite('connexion', '10.0.0.1');
			throw new Error('aurait dû être bloqué');
		} catch (e) {
			expect((e as { code: string }).code).toBe('trop_de_tentatives');
			expect((e as { statutHttp: number }).statutHttp).toBe(429);
			// Le message ne révèle ni compteur ni existence de compte.
			expect((e as Error).message).toMatch(/Trop de tentatives\. Réessayez dans \d+ minutes?\./);
		}
	});

	it('cloisonne par identifiant : bloquer une IP n’affecte pas les autres', () => {
		tenter('connexion', '10.0.0.1', REGLES.connexion.max + 1 - 1);
		expect(() => verifierLimite('connexion', '10.0.0.1')).toThrow();
		// une autre exploitation, depuis une autre adresse, reste servie
		expect(() => verifierLimite('connexion', '10.0.0.2')).not.toThrow();
	});

	it('cloisonne par action : une limite d’export ne bloque pas la connexion', () => {
		tenter('export', 'user-1', REGLES.export.max);
		expect(() => verifierLimite('export', 'user-1')).toThrow();
		expect(() => verifierLimite('connexion', 'user-1')).not.toThrow();
	});

	it('reste bloqué pendant toute la durée de blocage, puis relâche', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-07-18T10:00:00Z'));
		tenter('connexion', '10.0.0.9', REGLES.connexion.max);
		expect(() => verifierLimite('connexion', '10.0.0.9')).toThrow();

		// encore bloqué juste avant l'échéance
		vi.advanceTimersByTime((REGLES.connexion.blocageSecondes - 5) * 1000);
		expect(() => verifierLimite('connexion', '10.0.0.9')).toThrow();

		// relâché après
		vi.advanceTimersByTime(10 * 1000);
		expect(() => verifierLimite('connexion', '10.0.0.9')).not.toThrow();
	});

	it('fenêtre glissante : des tentatives anciennes ne comptent plus', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-07-18T10:00:00Z'));
		tenter('connexion', '10.0.0.7', REGLES.connexion.max);
		// on sort de la fenêtre : le compteur repart
		vi.advanceTimersByTime((REGLES.connexion.fenetreSecondes + 1) * 1000);
		expect(() => verifierLimite('connexion', '10.0.0.7')).not.toThrow();
	});

	it('une connexion réussie efface le compteur (pas de punition du légitime)', () => {
		tenter('connexion', '10.0.0.3', REGLES.connexion.max - 1);
		reinitialiserLimite('connexion', '10.0.0.3');
		expect(() => tenter('connexion', '10.0.0.3', REGLES.connexion.max)).not.toThrow();
	});

	it('les règles sensibles sont strictes, la synchro reste utilisable', () => {
		// L'authentification doit rester très contrainte…
		expect(REGLES.connexion.max).toBeLessThanOrEqual(10);
		expect(REGLES.inscription.max).toBeLessThanOrEqual(5);
		expect(REGLES.mot_de_passe_oublie.max).toBeLessThanOrEqual(5);
		// … alors qu'un appareil rattrapant une semaine hors ligne envoie beaucoup
		// de lots légitimes : la synchro ne doit pas être étranglée.
		expect(REGLES.sync.max).toBeGreaterThanOrEqual(100);
	});
});

describe('limiteur — adresse du client', () => {
	const requete = (entetes: Record<string, string>) =>
		new Request('https://pulvo.fr/api/auth/connexion', { headers: entetes });

	it('prend le PREMIER maillon de X-Forwarded-For (les suivants sont falsifiables)', () => {
		expect(ipClient(requete({ 'x-forwarded-for': '203.0.113.7, 10.1.1.1, 10.1.1.2' }))).toBe(
			'203.0.113.7'
		);
	});

	it('accepte X-Real-IP puis se replie sur l’adresse de socket', () => {
		expect(ipClient(requete({ 'x-real-ip': '203.0.113.9' }))).toBe('203.0.113.9');
		expect(ipClient(requete({}), '198.51.100.4')).toBe('198.51.100.4');
		expect(ipClient(requete({}))).toBe('inconnu');
	});

	it('un client ne peut pas se rendre anonyme en usurpant X-Forwarded-For', () => {
		// Deux requêtes usurpant des IP différentes derrière la MÊME adresse réelle
		// partagent le premier maillon posé par le proxy de confiance.
		const a = ipClient(requete({ 'x-forwarded-for': '203.0.113.7, 1.2.3.4' }));
		const b = ipClient(requete({ 'x-forwarded-for': '203.0.113.7, 5.6.7.8' }));
		expect(a).toBe(b);
	});
});

describe('limiteur — interrupteur', () => {
	it('désactivé, il laisse tout passer (bancs de test)', () => {
		process.env.PULVO_LIMITEUR = 'off';
		expect(() => tenter('connexion', '10.0.0.42', REGLES.connexion.max * 5)).not.toThrow();
		process.env.PULVO_LIMITEUR = 'on';
	});
});
