/**
 * pulvo-mailer — passerelle d'envoi d'e-mails pour l'app Pulvo.
 *
 * Déploiement : Web App Apps Script — « Exécuter en tant que : Moi »,
 * « Qui peut accéder : Tout le monde » (appels serveur-à-serveur).
 *
 * Contrat (POST JSON uniquement) :
 *   { secret, action: 'ping' }
 *     → { ok: true, quota: <emails restants aujourd'hui> }
 *   { secret, action: 'send', to, subject, text, from?, replyTo?,
 *       attachmentUrl?, attachmentName? }
 *     → { ok: true } | { ok: false, error: 'quota' | '<message>' }
 *
 * Le secret partagé vit ici (script privé du compte Google) et dans
 * GAS_MAILER_SECRET côté serveur. La version versionnée dans le dépôt
 * contient un placeholder — le vrai secret ne quitte pas ce script.
 */
const SECRET = 'REMPLACER_PAR_LE_SECRET_PROD';

/** Marge de sécurité quota : on refuse d'envoyer sous ce seuil. */
const QUOTA_MIN = 1;

function doPost(e) {
	try {
		const p = JSON.parse((e && e.postData && e.postData.contents) || '{}');

		if (p.secret !== SECRET) {
			return json({ ok: false, error: 'unauthorized' });
		}
		if (p.action === 'ping') {
			return json({ ok: true, quota: MailApp.getRemainingDailyQuota() });
		}
		if (p.action === 'send') {
			return envoyer(p);
		}
		return json({ ok: false, error: 'action_inconnue' });
	} catch (err) {
		return json({ ok: false, error: String(err) });
	}
}

/** Petit statut lisible dans un navigateur pour vérifier le déploiement. */
function doGet() {
	return json({ ok: true, service: 'pulvo-mailer', quota: MailApp.getRemainingDailyQuota() });
}

function envoyer(p) {
	if (!p.to || !p.subject || !p.text) {
		return json({ ok: false, error: 'parametres_manquants' });
	}
	if (MailApp.getRemainingDailyQuota() < QUOTA_MIN) {
		return json({ ok: false, error: 'quota' });
	}

	const options = { name: (p.from || 'Pulvo').replace(/<[^>]*>/, '').trim() || 'Pulvo' };
	if (p.replyTo) options.replyTo = p.replyTo;

	if (p.attachmentUrl) {
		const rep = UrlFetchApp.fetch(p.attachmentUrl);
		// MailApp exige un blob avec nom ET type de contenu remplis — le blob
		// brut d'UrlFetchApp n'a pas toujours le second.
		const typeContenu = String(rep.getHeaders()['Content-Type'] || 'application/octet-stream')
			.split(';')[0]
			.trim();
		const nomFichier = p.attachmentName || 'piece-jointe';
		options.attachments = [
			rep.getBlob().copyBlob().setName(nomFichier).setContentType(typeContenu)
		];
	}

	MailApp.sendEmail(p.to, p.subject, p.text, options);
	return json({ ok: true });
}

function json(obj) {
	return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
		ContentService.MimeType.JSON
	);
}
