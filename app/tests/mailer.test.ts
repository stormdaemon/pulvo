import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	derniersEmails,
	envoyerEmail,
	urlApp,
	viderBoiteEmails
} from '$lib/server/email/mailer';

// Transport nodemailer simulé : on inspecte les options passées à sendMail sans
// jamais ouvrir de connexion SMTP réelle.
const sendMail = vi.fn(async () => ({ messageId: 'test' }));
const createTransport = vi.fn(() => ({ sendMail }));
vi.mock('nodemailer', () => ({
	default: { createTransport },
	createTransport
}));

/** Sauvegarde/restaure les variables d'environnement pilotant le routage des e-mails. */
const envInitial = {
	VITEST: process.env.VITEST,
	SMTP_URL: process.env.SMTP_URL,
	EMAIL_FROM: process.env.EMAIL_FROM,
	PUBLIC_APP_URL: process.env.PUBLIC_APP_URL
};

beforeEach(() => {
	viderBoiteEmails();
	sendMail.mockClear();
	createTransport.mockClear();
});

afterEach(() => {
	for (const [cle, valeur] of Object.entries(envInitial)) {
		if (valeur === undefined) delete process.env[cle];
		else process.env[cle] = valeur;
	}
});

describe('mailer — boîte mémoire en test', () => {
	it('capture les e-mails sans rien envoyer quand VITEST est actif', async () => {
		await envoyerEmail({ destinataire: 'jm@example.fr', sujet: 'Bonjour', corps: 'Contenu' });
		expect(derniersEmails()).toHaveLength(1);
		expect(derniersEmails()[0]).toMatchObject({
			destinataire: 'jm@example.fr',
			sujet: 'Bonjour'
		});
		expect(sendMail).not.toHaveBeenCalled();
	});

	it('viderBoiteEmails remet la boîte à zéro', async () => {
		await envoyerEmail({ destinataire: 'a@example.fr', sujet: 'X', corps: 'Y' });
		viderBoiteEmails();
		expect(derniersEmails()).toHaveLength(0);
	});
});

describe('mailer — envoi SMTP réel (hors test)', () => {
	it("envoie via nodemailer avec l'expéditeur par défaut", async () => {
		delete process.env.VITEST;
		delete process.env.EMAIL_FROM;
		process.env.SMTP_URL = 'smtp://user:pass@smtp.example.fr:587';

		await envoyerEmail({ destinataire: 'jm@example.fr', sujet: 'Sujet', corps: 'Corps' });

		expect(createTransport).toHaveBeenCalledWith('smtp://user:pass@smtp.example.fr:587');
		expect(sendMail).toHaveBeenCalledTimes(1);
		expect(sendMail).toHaveBeenCalledWith({
			from: 'Pulvo <no-reply@pulvo.fr>',
			to: 'jm@example.fr',
			subject: 'Sujet',
			text: 'Corps'
		});
	});

	it('respecte EMAIL_FROM quand il est défini', async () => {
		delete process.env.VITEST;
		process.env.EMAIL_FROM = 'Support Pulvo <support@pulvo.fr>';
		process.env.SMTP_URL = 'smtp://user:pass@smtp.example.fr:587';

		await envoyerEmail({ destinataire: 'x@example.fr', sujet: 'S', corps: 'C' });
		expect(sendMail).toHaveBeenCalledWith(
			expect.objectContaining({ from: 'Support Pulvo <support@pulvo.fr>' })
		);
	});
});

describe('mailer — repli console (dev sans SMTP)', () => {
	it('logge le message et ne contacte aucun transport', async () => {
		delete process.env.VITEST;
		delete process.env.SMTP_URL;
		const log = vi.spyOn(console, 'log').mockImplementation(() => {});

		await envoyerEmail({ destinataire: 'jm@example.fr', sujet: 'Console', corps: 'Corps' });

		expect(sendMail).not.toHaveBeenCalled();
		expect(log).toHaveBeenCalledWith(expect.stringContaining('jm@example.fr'));
		log.mockRestore();
	});
});

describe('mailer — urlApp', () => {
	it('utilise PUBLIC_APP_URL quand elle est définie', () => {
		process.env.PUBLIC_APP_URL = 'https://app.pulvo.fr';
		expect(urlApp()).toBe('https://app.pulvo.fr');
	});

	it('retombe sur localhost par défaut', () => {
		delete process.env.PUBLIC_APP_URL;
		expect(urlApp()).toBe('http://localhost:5173');
	});
});
