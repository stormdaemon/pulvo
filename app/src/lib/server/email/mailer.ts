/**
 * Envoi d'e-mails transactionnels — trois transports, par priorité :
 * 1. Google Apps Script (GAS_MAILER_URL + GAS_MAILER_SECRET définis) : Web App
 *    déployée sur le compte Google du client — POST JSON `{ secret, action:
 *    'send', to, subject, text, from?, attachmentUrl?, attachmentName? }`,
 *    réponse JSON `{ ok:true }` ou `{ ok:false, error }` (401 = secret
 *    invalide). Timeout 10 s, pas de retry : un échec lève, à l'appelant de
 *    décider (certains chemins, ex. webhooks Stripe, absorbent et loggent).
 * 2. SMTP (SMTP_URL, hors test) : envoi réel via nodemailer — repli historique.
 * 3. Sinon (dev) : contenu loggé en console — aucun envoi accidentel.
 * En test (VITEST) : boîte mémoire inspectable, rien ne part.
 */
export interface EmailSortant {
	destinataire: string;
	sujet: string;
	corps: string;
}

export interface OptionsEmail {
	/** URL publique du fichier à joindre (le GAS le télécharge et le joint). */
	pieceJointeUrl?: string;
	/** Nom du fichier joint tel que vu par le destinataire. */
	pieceJointeNom?: string;
}

const boiteMemoire: EmailSortant[] = [];

/** Adresse d'expéditeur des e-mails transactionnels. */
function expediteur(): string {
	return process.env.EMAIL_FROM ?? 'Pulvo <no-reply@pulvo.fr>';
}

/** Vrai si un transport réel est configuré (GAS prioritaire, SMTP en repli). */
export function emailEstConfigure(): boolean {
	return Boolean(
		(process.env.GAS_MAILER_URL && process.env.GAS_MAILER_SECRET) || process.env.SMTP_URL
	);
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

const DELAI_GAS_MS = 10_000;

/**
 * POST JSON vers le GAS — protocole exact d'Apps Script :
 *
 * 1. POST sur /exec avec le corps : Google le DÉPOSE côté serveur sous la clé
 *    de l'URL générée, et répond 302 (jamais 307).
 * 2. On suit alors cette URL en GET, SANS corps — la ré-émettre en POST est
 *    ce qui provoque le fameux 405 « Page Not Found » de l'echo. Le doPost
 *    tourne avec le corps initial et sa réponse arrive sur ce GET.
 *
 * Le fetch standard fait d'ailleurs exactement ça tout seul (POST → GET sur
 * 302) ; on garde la démarche explicite pour être sûr du comportement et
 * refuser toute réponse ayant la forme du doGet de statut (anti-faux-positif).
 */
async function postGas(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
	const premiere = await fetch(process.env.GAS_MAILER_URL!, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(payload),
		redirect: 'manual',
		signal: AbortSignal.timeout(DELAI_GAS_MS)
	});

	let reponse = premiere;
	if (premiere.status === 302) {
		const location = premiere.headers.get('location');
		if (!location) throw new Error('GAS mailer : 302 sans en-tête Location.');
		reponse = await fetch(location, { signal: AbortSignal.timeout(DELAI_GAS_MS) });
	}

	if (reponse.status === 401) {
		throw new Error('GAS mailer : secret invalide (401) — vérifier GAS_MAILER_SECRET.');
	}
	if (!reponse.ok) throw new Error(`GAS mailer : HTTP ${reponse.status}.`);

	const corps = (await reponse.json().catch(() => null)) as Record<string, unknown> | null;
	if (!corps) {
		throw new Error(
			'GAS mailer : réponse non JSON (le Web App est-il bien déployé en « Tout le monde » ?).'
		);
	}
	if ('service' in corps) {
		// La réponse vient du doGet de statut, pas du doPost : jamais un succès d'envoi.
		throw new Error('GAS mailer : réponse du doGet reçue au lieu du doPost (routage GAS inattendu).');
	}
	return corps;
}

/**
 * Envoi via le Google Apps Script déployé en Web App. Lève une erreur dans
 * tous les cas d'échec (HTTP, 401, `{ ok:false }` — quota inclus) : même
 * sémantique que le transport SMTP.
 */
export async function envoyerViaGas(email: EmailSortant, options: OptionsEmail = {}): Promise<void> {
	const corps = await postGas({
		secret: process.env.GAS_MAILER_SECRET,
		action: 'send',
		to: email.destinataire,
		subject: email.sujet,
		text: email.corps,
		from: expediteur(),
		...(options.pieceJointeUrl
			? { attachmentUrl: options.pieceJointeUrl, attachmentName: options.pieceJointeNom }
			: {})
	});
	if (!corps.ok) {
		throw new Error(`GAS mailer : envoi refusé (${String(corps.error ?? 'réponse illisible')}).`);
	}
}

/** Sonde de disponibilité du GAS : `{ ok:true, quota }` ou erreur levée. */
export async function quotaGasMailer(): Promise<number> {
	const corps = await postGas({
		secret: process.env.GAS_MAILER_SECRET,
		action: 'ping'
	});
	if (!corps.ok) throw new Error('GAS mailer : ping refusé.');
	return typeof corps.quota === 'number' ? corps.quota : -1;
}

/**
 * Transport réel, SANS le court-circuit de test — réservé à `envoyerEmail` et
 * aux tests d'intégration des transports (la boîte mémoire reste le seul
 * comportement d'`envoyerEmail` sous VITEST).
 */
export async function transporterReel(email: EmailSortant, options: OptionsEmail = {}): Promise<void> {
	if (process.env.GAS_MAILER_URL && process.env.GAS_MAILER_SECRET) {
		await envoyerViaGas(email, options);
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

export async function envoyerEmail(email: EmailSortant, options: OptionsEmail = {}): Promise<void> {
	if (process.env.VITEST) {
		boiteMemoire.push(email);
		return;
	}
	await transporterReel(email, options);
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
