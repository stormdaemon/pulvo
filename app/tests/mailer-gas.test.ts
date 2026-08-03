/**
 * Transports du mailer : GAS prioritaire (payload exact du contrat, quota,
 * 401, HTTP en échec), repli SMTP intact, console en dernier recours,
 * `emailEstConfigure()`. La boîte mémoire VITEST reste le comportement
 * d'`envoyerEmail` — ces tests ciblent `transporterReel` / `envoyerViaGas`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const envoiSmtp = vi.fn().mockResolvedValue({});
vi.mock('nodemailer', () => {
	const createTransport = vi.fn(() => ({ sendMail: envoiSmtp }));
	return { default: { createTransport }, createTransport };
});

import {
	emailEstConfigure,
	envoyerEmail,
	envoyerViaGas,
	quotaGasMailer,
	transporterReel,
	derniersEmails,
	viderBoiteEmails,
	type EmailSortant
} from '$lib/server/email/mailer';

const EMAIL: EmailSortant = {
	destinataire: 'jm@example.fr',
	sujet: 'Sujet test',
	corps: 'Corps test'
};

const ENV_SAUVES: Record<string, string | undefined> = {};
const CLES = ['GAS_MAILER_URL', 'GAS_MAILER_SECRET', 'SMTP_URL'] as const;

function poserEnv(valeurs: Partial<Record<(typeof CLES)[number], string | undefined>>) {
	for (const cle of CLES) {
		if (cle in valeurs) {
			if (valeurs[cle] === undefined) delete process.env[cle];
			else process.env[cle] = valeurs[cle];
		}
	}
}

beforeEach(() => {
	for (const cle of CLES) ENV_SAUVES[cle] = process.env[cle];
	viderBoiteEmails();
});

afterEach(() => {
	poserEnv(ENV_SAUVES);
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

function fetchFactice(reponse: unknown, statut = 200) {
	const fetchMock = vi.fn().mockResolvedValue(
		new Response(typeof reponse === 'string' ? reponse : JSON.stringify(reponse), { status: statut })
	);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

function poserGas() {
	poserEnv({
		GAS_MAILER_URL: 'https://script.google.com/macros/s/AKfyc_test/exec',
		GAS_MAILER_SECRET: 'secret-partage'
	});
}

describe('transport GAS (contrat exact)', () => {
	it('envoie le payload du contrat, pièce jointe incluse', async () => {
		poserGas();
		const fetchMock = fetchFactice({ ok: true });

		await envoyerViaGas(EMAIL, {
			pieceJointeUrl: 'https://pulvo.fr/modeles/modele.xlsx',
			pieceJointeNom: 'modele.xlsx'
		});

		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, init] = fetchMock.mock.calls[0];
		expect(url).toBe('https://script.google.com/macros/s/AKfyc_test/exec');
		expect(init.method).toBe('POST');
		const corps = JSON.parse(init.body);
		expect(corps).toEqual({
			secret: 'secret-partage',
			action: 'send',
			to: 'jm@example.fr',
			subject: 'Sujet test',
			text: 'Corps test',
			from: 'Pulvo <no-reply@pulvo.fr>',
			attachmentUrl: 'https://pulvo.fr/modeles/modele.xlsx',
			attachmentName: 'modele.xlsx'
		});
	});

	it('sans pièce jointe : pas de clés attachment* dans le payload', async () => {
		poserGas();
		const fetchMock = fetchFactice({ ok: true });
		await envoyerViaGas(EMAIL);
		const corps = JSON.parse(fetchMock.mock.calls[0][1].body);
		expect(corps).not.toHaveProperty('attachmentUrl');
		expect(corps).not.toHaveProperty('attachmentName');
	});

	it('{ ok:false, error:quota } → erreur levée (aucun retry)', async () => {
		poserGas();
		const fetchMock = fetchFactice({ ok: false, error: 'quota' });
		await expect(envoyerViaGas(EMAIL)).rejects.toThrow(/quota/);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('401 (secret invalide) et HTTP 500 → erreur levée', async () => {
		poserGas();
		fetchFactice({}, 401);
		await expect(envoyerViaGas(EMAIL)).rejects.toThrow(/401/);
		fetchFactice({}, 500);
		await expect(envoyerViaGas(EMAIL)).rejects.toThrow(/500/);
	});

	it('ping : renvoie le quota du jour', async () => {
		poserGas();
		const fetchMock = fetchFactice({ ok: true, quota: 87 });
		expect(await quotaGasMailer()).toBe(87);
		expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
			secret: 'secret-partage',
			action: 'ping'
		});
	});
});

describe('sélection du transport', () => {
	it('GAS prioritaire sur SMTP quand les deux sont définis', async () => {
		poserGas();
		poserEnv({ SMTP_URL: 'smtp://user:pass@mail.example.fr:587' });
		const fetchMock = fetchFactice({ ok: true });
		await transporterReel(EMAIL);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(envoiSmtp).not.toHaveBeenCalled();
	});

	it('repli SMTP intact quand GAS est absent', async () => {
		poserEnv({ GAS_MAILER_URL: undefined, GAS_MAILER_SECRET: undefined });
		poserEnv({ SMTP_URL: 'smtp://user:pass@mail.example.fr:587' });
		const fetchMock = fetchFactice({ ok: true });
		await transporterReel(EMAIL);
		expect(envoiSmtp).toHaveBeenCalledTimes(1);
		expect(envoiSmtp.mock.calls[0][0]).toMatchObject({
			to: 'jm@example.fr',
			subject: 'Sujet test',
			text: 'Corps test'
		});
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('emailEstConfigure : faux sans transport, vrai avec GAS ou SMTP', () => {
		poserEnv({ GAS_MAILER_URL: undefined, GAS_MAILER_SECRET: undefined, SMTP_URL: undefined });
		expect(emailEstConfigure()).toBe(false);
		poserGas();
		expect(emailEstConfigure()).toBe(true);
		poserEnv({ GAS_MAILER_URL: undefined, GAS_MAILER_SECRET: undefined, SMTP_URL: 'smtp://x' });
		expect(emailEstConfigure()).toBe(true);
	});

	it('sous VITEST, envoyerEmail reste en boîte mémoire (aucun appel réseau)', async () => {
		poserGas();
		const fetchMock = fetchFactice({ ok: true });
		await envoyerEmail(EMAIL);
		expect(derniersEmails()).toHaveLength(1);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});

describe('Protocole de redirection Apps Script (POST /exec → GET echo)', () => {
	it('suit le 302 en GET SANS corps (le re-POST du corps provoque le 405 de l’echo)', async () => {
		poserGas();
		const echo = 'https://script.googleusercontent.com/macros/echo?user_content_key=abc&lib=def';
		const fetchMock = vi
			.fn()
			// 1re étape : /exec dépose le corps et répond 302 vers l'echo
			.mockResolvedValueOnce(
				new Response(null, { status: 302, headers: { location: echo } })
			)
			// 2e étape : l'echo exécute doPost et répond sur le GET
			.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));
		vi.stubGlobal('fetch', fetchMock);

		await envoyerViaGas(EMAIL);

		expect(fetchMock).toHaveBeenCalledTimes(2);
		const [url1, init1] = fetchMock.mock.calls[0] as [string, RequestInit];
		expect(url1).toBe('https://script.google.com/macros/s/AKfyc_test/exec');
		expect(init1.method).toBe('POST');
		expect(init1.redirect).toBe('manual');
		const [url2, init2] = fetchMock.mock.calls[1] as [string, RequestInit | undefined];
		expect(url2).toBe(echo);
		// Le second appel est un simple GET : ni méthode POST ni corps ré-émis.
		expect(init2?.method ?? 'GET').toBe('GET');
		expect(init2?.body).toBeUndefined();
	});

	it('quotaGasMailer suit le même protocole et lit le quota', async () => {
		poserGas();
		const echo = 'https://script.googleusercontent.com/macros/echo?user_content_key=xyz';
		vi.stubGlobal(
			'fetch',
			vi.fn()
				.mockResolvedValueOnce(new Response(null, { status: 302, headers: { location: echo } }))
				.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, quota: 98 }), { status: 200 }))
		);
		expect(await quotaGasMailer()).toBe(98);
	});

	it('une réponse en forme de doGet (clé « service ») est une erreur, jamais un succès', async () => {
		poserGas();
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(
				new Response(JSON.stringify({ ok: true, service: 'pulvo-mailer', quota: 100 }), { status: 200 })
			)
		);
		await expect(envoyerViaGas(EMAIL)).rejects.toThrow(/doGet/);
	});

	it('302 sans en-tête Location : erreur explicite', async () => {
		poserGas();
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(new Response(null, { status: 302 }))
		);
		await expect(envoyerViaGas(EMAIL)).rejects.toThrow(/Location/);
	});
});
