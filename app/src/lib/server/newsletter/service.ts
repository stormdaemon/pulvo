/**
 * Newsletter hebdomadaire Pulvo (opt-out, inscrits d'office — voir la page
 * confidentialité) : un conseil d'usage par semaine aux comptes en formule
 * gratuite, envoyé par la tâche quotidienne du planificateur.
 *
 * Garde-fous :
 * - sélection stricte : e-mail vérifié, formule 'gratuit' (= pas d'abonnement
 *   vivant, projection tenue par stripe/service), non désabonné, pas déjà
 *   servi cette semaine (PK de `newsletter_envois` = idempotence) ;
 * - quota : 40 envois par jour maximum (quota Gmail du GAS) ;
 * - désabonnement stateless par HMAC-SHA256(AUTH_SECRET, e-mail normalisé),
 *   vérifié en temps constant — aucun jeton stocké.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { sqlClient } from '$lib/server/db/client';
import { envoyerEmail, urlApp } from '$lib/server/email/mailer';

/** Quota quotidien d'envois (marge sous le quota Gmail grand public). */
export const LIMITE_ENVOIS_JOUR = 40;

/** Semaine ISO 8601 au format du journal : '2026-S32'. */
export function semaineIso(date: Date = new Date()): string {
	const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
	// Jeudi de la semaine courante : il détermine l'année ISO.
	d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
	const anneeIso = d.getUTCFullYear();
	const premierJanvier = new Date(Date.UTC(anneeIso, 0, 1));
	const semaine = Math.ceil(((d.getTime() - premierJanvier.getTime()) / 86400_000 + 1) / 7);
	return `${anneeIso}-S${String(semaine).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Jeton de désabonnement (HMAC stateless)
// ---------------------------------------------------------------------------

function normaliser(email: string): string {
	return email.trim().toLowerCase();
}

/** Jeton public du lien de désabonnement : HMAC-SHA256 hex de l'e-mail normalisé. */
export function jetonDesabonnement(email: string): string {
	const secret = process.env.AUTH_SECRET;
	if (!secret) throw new Error("Variable d'environnement manquante : AUTH_SECRET");
	return createHmac('sha256', secret).update(normaliser(email)).digest('hex');
}

/** Vérification en temps constant (jamais de comparaison de chaînes directe). */
export function verifierJetonDesabonnement(email: string, jeton: string): boolean {
	let attendu: string;
	try {
		attendu = jetonDesabonnement(email);
	} catch {
		return false;
	}
	const a = Buffer.from(jeton, 'utf8');
	const b = Buffer.from(attendu, 'utf8');
	return a.length === b.length && timingSafeEqual(a, b);
}

/** Lien complet de désabonnement, tel qu'inséré dans chaque newsletter. */
export function lienDesabonnement(email: string): string {
	const parametres = new URLSearchParams({
		email: normaliser(email),
		jeton: jetonDesabonnement(email)
	});
	return `${urlApp()}/desabonnement?${parametres}`;
}

// ---------------------------------------------------------------------------
// Contenu : 4 conseils rotatifs (un par semaine, cycle de 4 semaines)
// ---------------------------------------------------------------------------

interface Conseil {
	titre: string;
	corps: string;
}

const CONSEILS: Conseil[] = [
	{
		titre: 'Saisissez depuis la parcelle, même sans réseau',
		corps: 'Pulvo fonctionne hors ligne : saisissez le traitement dans la cabine du tracteur, il est enregistré sur votre téléphone et envoyé automatiquement dès que le réseau revient. Plus besoin de se rappeler quoi que ce soit le soir au bureau.'
	},
	{
		titre: 'Retrouvez vos produits en deux frappes',
		corps: 'La recherche produit tolère les fautes de frappe et les accents : « bouillie » suffit pour retrouver la bouillie bordelaise, même mal orthographiée. Le n° AMM est repris automatiquement sur la ligne — c’est lui qui fait foi en contrôle.'
	},
	{
		titre: 'Un passage, plusieurs parcelles, une seule saisie',
		corps: 'Même produit, même dose, même jour sur trois parcelles ? Sélectionnez-les ensemble : une seule saisie crée les trois lignes du registre, groupées pour rester lisibles. C’est le geste qui fait passer la saisie sous les 30 secondes.'
	},
	{
		titre: 'Pensez à l’export de fin de campagne',
		corps: 'En fin de campagne, exportez votre registre en CSV ou PDF depuis l’écran Export : le fichier porte toutes les mentions de l’arrêté du 24 décembre 2025 (SIRET, AMM, doses, îlots PAC). En cas de contrôle, il suffit de le présenter.'
	}
];

/**
 * Corps de la newsletter de la semaine : conseil rotatif (n° de semaine % 4),
 * rappel Standard, lien de désabonnement obligatoire.
 */
export function corpsNewsletter(email: string, date: Date = new Date()): { sujet: string; corps: string } {
	const semaine = semaineIso(date);
	const numeroSemaine = Number(semaine.split('-S')[1]);
	const conseil = CONSEILS[numeroSemaine % CONSEILS.length];
	return {
		sujet: 'Pulvo — le geste de la semaine',
		corps: [
			'Bonjour,',
			'',
			`Le geste de la semaine : ${conseil.titre}`,
			'',
			conseil.corps,
			'',
			'—',
			'',
			'Pulvo Standard : parcelles illimitées, 5 utilisateurs, toutes vos campagnes exportables — 139 €/an.',
			`${urlApp()}/app/abonnement`,
			'',
			'Vous recevez cet e-mail parce que vous avez un compte Pulvo. Pour ne plus recevoir nos conseils hebdomadaires, un clic suffit :',
			lienDesabonnement(email),
			'',
			'L’équipe Pulvo'
		].join('\n')
	};
}

// ---------------------------------------------------------------------------
// Sélection et envoi (tâche quotidienne)
// ---------------------------------------------------------------------------

interface Candidat {
	id: string;
	email: string;
}

/** Utilisateurs éligibles cette semaine, limités au quota journalier. */
export async function selectionnerCandidats(
	semaine: string,
	limite: number = LIMITE_ENVOIS_JOUR
): Promise<Candidat[]> {
	const lignes = await sqlClient()`
		SELECT u.id, u.email
		FROM utilisateurs u
		JOIN membres_exploitation m ON m.utilisateur_id = u.id AND m.retire_le IS NULL
		JOIN exploitations e ON e.id = m.exploitation_id AND e.supprime_le IS NULL
		WHERE u.supprime_le IS NULL
			AND u.email_verifie_le IS NOT NULL
			AND u.newsletter_desabonne_le IS NULL
			AND e.formule = 'gratuit'
			AND NOT EXISTS (
				SELECT 1 FROM newsletter_envois n
				WHERE n.utilisateur_id = u.id AND n.semaine = ${semaine}
			)
		ORDER BY u.cree_le
		LIMIT ${limite}`;
	return lignes.map((l) => ({ id: l.id as string, email: l.email as string }));
}

export interface ResultatNewsletter {
	semaine: string;
	envoyes: number;
	echecs: number;
}

/**
 * Envoie la newsletter de la semaine courante aux comptes gratuits éligibles.
 * Chaque envoi réussi est journalisé dans `newsletter_envois` (idempotence) ;
 * chaque échec est loggé sans interrompre la tournée.
 */
export async function executerEnvoiNewsletter(
	maintenant: Date = new Date(),
	limite: number = LIMITE_ENVOIS_JOUR
): Promise<ResultatNewsletter> {
	const semaine = semaineIso(maintenant);
	const candidats = await selectionnerCandidats(semaine, limite);
	const sql = sqlClient();

	let envoyes = 0;
	let echecs = 0;
	for (const candidat of candidats) {
		try {
			const { sujet, corps } = corpsNewsletter(candidat.email, maintenant);
			await envoyerEmail({ destinataire: candidat.email, sujet, corps });
			await sql`
				INSERT INTO newsletter_envois (utilisateur_id, semaine)
				VALUES (${candidat.id}, ${semaine})
				ON CONFLICT (utilisateur_id, semaine) DO NOTHING`;
			envoyes++;
		} catch (e) {
			echecs++;
			console.error(`[newsletter] échec pour l’utilisateur ${candidat.id} :`, e);
		}
	}
	console.log(`[newsletter] semaine ${semaine} : ${envoyes} envoyée(s), ${echecs} échec(s), ${candidats.length} candidat(s).`);
	return { semaine, envoyes, echecs };
}

// ---------------------------------------------------------------------------
// Désabonnement / réabonnement (idempotents)
// ---------------------------------------------------------------------------

/** Pose le marqueur de désabonnement. Succès même si déjà posé ou e-mail inconnu. */
export async function desabonner(email: string): Promise<void> {
	await sqlClient()`
		UPDATE utilisateurs SET newsletter_desabonne_le = now(), modifie_le = now()
		WHERE email = ${normaliser(email)} AND newsletter_desabonne_le IS NULL`;
}

/** Retire le marqueur (réabonnement). Succès même si déjà abonné. */
export async function reabonner(email: string): Promise<void> {
	await sqlClient()`
		UPDATE utilisateurs SET newsletter_desabonne_le = NULL, modifie_le = now()
		WHERE email = ${normaliser(email)} AND newsletter_desabonne_le IS NOT NULL`;
}
