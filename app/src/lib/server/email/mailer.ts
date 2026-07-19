/**
 * Envoi d'e-mails transactionnels.
 * - En test (VITEST) : boîte mémoire inspectable, rien ne part.
 * - Si SMTP_URL est définie (hors test) : envoi réel via nodemailer.
 * - Sinon (dev) : contenu loggé en console — aucun envoi accidentel.
 */
export interface EmailSortant {
	destinataire: string;
	sujet: string;
	corps: string;
}

const boiteMemoire: EmailSortant[] = [];

/** Adresse d'expéditeur des e-mails transactionnels. */
function expediteur(): string {
	return process.env.EMAIL_FROM ?? 'Pulvo <no-reply@pulvo.fr>';
}

// Transporteur nodemailer paresseux : construit au premier envoi SMTP, réutilisé.
let transporteur: { sendMail(o: unknown): Promise<unknown> } | undefined;

async function transporteurSmtp() {
	if (!transporteur) {
		const nodemailer = await import('nodemailer');
		transporteur = nodemailer.createTransport(process.env.SMTP_URL!);
	}
	return transporteur;
}

export async function envoyerEmail(email: EmailSortant): Promise<void> {
	if (process.env.VITEST) {
		boiteMemoire.push(email);
		return;
	}
	if (process.env.SMTP_URL) {
		const t = await transporteurSmtp();
		await t.sendMail({
			from: expediteur(),
			to: email.destinataire,
			subject: email.sujet,
			text: email.corps
		});
		return;
	}
	// eslint-disable-next-line no-console
	console.log(`[email] → ${email.destinataire} — ${email.sujet}\n${email.corps}`);
}

export function derniersEmails(): readonly EmailSortant[] {
	return boiteMemoire;
}

export function viderBoiteEmails(): void {
	boiteMemoire.length = 0;
}

export function urlApp(): string {
	return process.env.PUBLIC_APP_URL ?? 'http://localhost:5173';
}
