/**
 * Facturation Stripe (doc 04 § 6) : Stripe est la source de vérité du paiement,
 * la table `abonnements` en est la projection locale, pilotée EXCLUSIVEMENT par
 * les webhooks et le job d'échéance. `exploitations.formule` est l'état effectif
 * consulté par les contrôles de quota — un seul écrivain : ce module.
 */
import { sqlClient } from '$lib/server/db/client';
import { ErreurMetier } from '$lib/server/erreurs';
import { verifierMembre } from '$lib/server/registre/acces';
import { archiverRevision } from '$lib/server/registre/revisions';
import { envoyerEmail, type EmailSortant } from '$lib/server/email/mailer';
import { getStripe } from './client';

const GRACE_JOURS = 14;

// ---------------------------------------------------------------------------
// E-mails transactionnels Stripe (E-23, E-24) — JAMAIS bloquants pour le
// webhook : un échec du mailer est loggé, l'événement reste acquitté.
// ---------------------------------------------------------------------------

async function envoyerSansBloquer(email: EmailSortant): Promise<void> {
	try {
		await envoyerEmail(email);
	} catch (e) {
		console.error(`[stripe] échec d’envoi de l’e-mail « ${email.sujet} » :`, e);
	}
}

/** E-mails des propriétaires actifs d'une exploitation (destinataires facturation). */
async function emailsProprietaires(exploitationId: string): Promise<string[]> {
	const lignes = await sqlClient()`
		SELECT u.email FROM membres_exploitation m
		JOIN utilisateurs u ON u.id = m.utilisateur_id AND u.supprime_le IS NULL
		WHERE m.exploitation_id = ${exploitationId}
			AND m.role = 'proprietaire' AND m.retire_le IS NULL`;
	return lignes.map((l) => l.email as string);
}

function urlAppStripe(): string {
	return process.env.PUBLIC_APP_URL ?? 'http://localhost:5173';
}

/** « 14 mai 2028 » — format long français des écrans E-23/E-24. */
function dateLongueFr(date: Date | string): string {
	return new Intl.DateTimeFormat('fr-FR', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	}).format(new Date(date));
}

/** Sous-ensemble de l'API Stripe utilisé — mockable dans les tests. */
export interface StripeMinimal {
	customers: { create(params: unknown): Promise<{ id: string }> };
	checkout: {
		sessions: { create(params: unknown): Promise<{ id: string; url: string | null }> };
	};
	billingPortal: {
		sessions: { create(params: unknown): Promise<{ url: string }> };
	};
	subscriptions: {
		retrieve(id: string): Promise<{
			id: string;
			status: string;
			items: { data: { current_period_start: number; current_period_end: number }[] };
		}>;
		update(id: string, params: unknown): Promise<{ id: string }>;
	};
	invoices: {
		list(params: unknown): Promise<{
			data: {
				id?: string | null;
				created: number;
				amount_paid: number;
				status?: string | null;
				invoice_pdf?: string | null;
			}[];
		}>;
	};
}

function versDate(unixSecondes: number): Date {
	return new Date(unixSecondes * 1000);
}

// ---------------------------------------------------------------------------
// Checkout (E-19, E-20)
// ---------------------------------------------------------------------------

export async function creerSessionCheckout(
	utilisateurId: string,
	exploitationId: string,
	stripe: StripeMinimal = getStripe()
) {
	const contexte = await verifierMembre(utilisateurId, exploitationId);
	const sql = sqlClient();

	const [u] = await sql`SELECT email, email_verifie_le FROM utilisateurs WHERE id = ${utilisateurId}`;
	if (!u?.email_verifie_le) {
		throw new ErreurMetier(
			'email_non_verifie',
			'Confirmez votre adresse e-mail avant de vous abonner. Nous venons de vous renvoyer le lien.',
			403
		);
	}

	const [vivant] = await sql`
		SELECT id FROM abonnements
		WHERE exploitation_id = ${exploitationId}
			AND statut IN ('actif', 'en_grace', 'resiliation_programmee')`;
	if (vivant) {
		throw new ErreurMetier('deja_abonne', 'Vous êtes déjà abonné à Pulvo Standard.', 409);
	}

	// Réutilise le customer Stripe d'un éventuel abonnement passé.
	const [precedent] = await sql`
		SELECT stripe_customer_id FROM abonnements
		WHERE exploitation_id = ${exploitationId} ORDER BY cree_le DESC LIMIT 1`;
	const customerId =
		precedent?.stripe_customer_id ??
		(await stripe.customers.create({
			email: u.email,
			metadata: { exploitation_id: exploitationId }
		})).id;

	const urlApp = process.env.PUBLIC_APP_URL ?? 'http://localhost:5173';
	const session = await stripe.checkout.sessions.create({
		mode: 'subscription',
		customer: customerId,
		line_items: [{ price: process.env.STRIPE_PRICE_ID_ANNUEL, quantity: 1 }],
		success_url: `${urlApp}/app/abonnement/merci?session={CHECKOUT_SESSION_ID}`,
		cancel_url: `${urlApp}/app/abonnement`,
		metadata: { exploitation_id: exploitationId, utilisateur_id: utilisateurId },
		locale: 'fr'
	});

	if (!session.url) throw new Error('Stripe n’a pas renvoyé d’URL de paiement.');
	return { url: session.url, sessionId: session.id, contexte: contexte.formule };
}

// ---------------------------------------------------------------------------
// Gestion de l'abonnement (E-23, E-24) : portail, résiliation, reprise, factures
//
// Règle d'état (doc 04 § 6) : la projection locale `abonnements` est écrite
// EXCLUSIVEMENT par les webhooks — ces fonctions ne font qu'appeler Stripe ;
// les effets (statut, downgrade…) arrivent par customer.subscription.*.
// Elles sont idempotentes : répéter l'appel ne change rien de plus.
// ---------------------------------------------------------------------------

/** Abonnement « vivant » de l'exploitation, s'il existe. */
async function abonnementVivant(exploitationId: string) {
	const [a] = await sqlClient()`
		SELECT stripe_customer_id, stripe_subscription_id, statut, periode_fin
		FROM abonnements
		WHERE exploitation_id = ${exploitationId}
			AND statut IN ('actif', 'en_grace', 'resiliation_programmee')`;
	return a;
}

/** Dernier customer Stripe connu de l'exploitation (même abonnement terminé). */
async function customerConnu(exploitationId: string): Promise<string | null> {
	const [a] = await sqlClient()`
		SELECT stripe_customer_id FROM abonnements
		WHERE exploitation_id = ${exploitationId} ORDER BY cree_le DESC LIMIT 1`;
	return (a?.stripe_customer_id as string | undefined) ?? null;
}

function erreurPasDAbonnement(): ErreurMetier {
	return new ErreurMetier(
		'introuvable',
		'Aucun abonnement en cours pour cette exploitation. Vos données restent accessibles en formule gratuite.',
		404
	);
}

/** E-23 : session du portail client Stripe (factures, moyen de paiement). */
export async function creerSessionPortail(
	utilisateurId: string,
	exploitationId: string,
	stripe: StripeMinimal = getStripe()
) {
	await verifierMembre(utilisateurId, exploitationId);
	const customerId = await customerConnu(exploitationId);
	if (!customerId) throw erreurPasDAbonnement();

	const urlApp = process.env.PUBLIC_APP_URL ?? 'http://localhost:5173';
	const session = await stripe.billingPortal.sessions.create({
		customer: customerId,
		return_url: `${urlApp}/app/abonnement`
	});
	return { url: session.url };
}

/**
 * E-24 : programme la résiliation À ÉCHÉANCE (cancel_at_period_end) — « résilier
 * = arrêter le renouvellement », l'abonné garde le Standard jusqu'à l'échéance
 * payée. La date de fin renvoyée est celle de la période en cours.
 */
export async function programmerResiliation(
	utilisateurId: string,
	exploitationId: string,
	stripe: StripeMinimal = getStripe()
) {
	await verifierMembre(utilisateurId, exploitationId);
	const a = await abonnementVivant(exploitationId);
	if (!a?.stripe_subscription_id) throw erreurPasDAbonnement();

	// Déjà programmée : idempotent, on ne rappelle pas Stripe.
	if (a.statut !== 'resiliation_programmee') {
		await stripe.subscriptions.update(String(a.stripe_subscription_id), {
			cancel_at_period_end: true
		});
	}
	return { ok: true as const, dateFin: a.periode_fin as string };
}

/** E-24 : annule une résiliation programmée (« changer d'avis en un clic »). */
export async function annulerResiliation(
	utilisateurId: string,
	exploitationId: string,
	stripe: StripeMinimal = getStripe()
) {
	await verifierMembre(utilisateurId, exploitationId);
	const a = await abonnementVivant(exploitationId);
	if (!a?.stripe_subscription_id) throw erreurPasDAbonnement();

	// Pas de résiliation en cours : idempotent, rien à faire.
	if (a.statut === 'resiliation_programmee') {
		await stripe.subscriptions.update(String(a.stripe_subscription_id), {
			cancel_at_period_end: false
		});
	}
	return { ok: true as const };
}

// ---------------------------------------------------------------------------
// Factures (E-23) — cache mémoire court : Stripe est la source, mais la liste
// ne change qu'une fois par an par abonné.
// ---------------------------------------------------------------------------

export interface FactureAbonnement {
	id: string;
	date: string; // ISO 8601
	montantCentimes: number;
	urlPdf: string | null;
}

const CACHE_FACTURES_MS = 10 * 60 * 1000;
const cacheFactures = new Map<string, { at: number; factures: FactureAbonnement[] }>();

/** Invalide le cache des factures — réservé aux tests. */
export function invaliderCacheFactures(): void {
	cacheFactures.clear();
}

/** Factures payées de l'exploitation, plus récentes d'abord (24 max). */
export async function listerFactures(
	utilisateurId: string,
	exploitationId: string,
	stripe: StripeMinimal = getStripe()
): Promise<FactureAbonnement[]> {
	await verifierMembre(utilisateurId, exploitationId);
	const customerId = await customerConnu(exploitationId);
	if (!customerId) return [];

	const enCache = cacheFactures.get(customerId);
	if (enCache && Date.now() - enCache.at < CACHE_FACTURES_MS) return enCache.factures;

	const facturesStripe = await stripe.invoices.list({
		customer: customerId,
		status: 'paid',
		limit: 24
	});
	const factures: FactureAbonnement[] = facturesStripe.data
		.filter((f) => f.id)
		.map((f) => ({
			id: String(f.id),
			date: new Date(f.created * 1000).toISOString(),
			montantCentimes: f.amount_paid,
			urlPdf: f.invoice_pdf ?? null
		}));
	cacheFactures.set(customerId, { at: Date.now(), factures });
	return factures;
}

// ---------------------------------------------------------------------------
// Webhooks (idempotence par stripe_event_id — doc 04 § 6.2)
// ---------------------------------------------------------------------------

interface EvenementStripe {
	id: string;
	type: string;
	data: { object: Record<string, unknown> };
}

export async function traiterEvenementStripe(
	evenement: EvenementStripe,
	stripe: StripeMinimal = getStripe()
) {
	const sql = sqlClient();

	// La PK absorbe les doublons : un événement rejoué n'est jamais retraité.
	const insere = await sql`
		INSERT INTO stripe_evenements (stripe_event_id, type, charge_utile)
		VALUES (${evenement.id}, ${evenement.type}, ${sql.json(evenement as never)})
		ON CONFLICT (stripe_event_id) DO NOTHING
		RETURNING stripe_event_id`;
	if (insere.length === 0) return; // doublon

	try {
		await appliquerEvenement(evenement, stripe);
		await sql`UPDATE stripe_evenements SET traite_le = now() WHERE stripe_event_id = ${evenement.id}`;
	} catch (e: unknown) {
		const codePg = (e as { code?: string }).code;
		if (codePg === '23505') {
			// Index « un seul abonnement vivant » : double paiement absorbé (E-20).
			await sql`
				UPDATE stripe_evenements
				SET traite_le = now(), erreur = 'Un abonnement est déjà actif pour cette exploitation — événement traité en doublon.'
				WHERE stripe_event_id = ${evenement.id}`;
			return;
		}
		// Erreur de traitement : l'événement reste en file (traite_le NULL) pour rejeu.
		await sql`
			UPDATE stripe_evenements SET erreur = ${String((e as Error).message ?? e)}
			WHERE stripe_event_id = ${evenement.id}`;
		throw e;
	}
}

async function appliquerEvenement(evenement: EvenementStripe, stripe: StripeMinimal) {
	const objet = evenement.data.object;
	switch (evenement.type) {
		case 'checkout.session.completed':
			return surCheckoutComplete(objet, stripe);
		case 'invoice.paid':
			return surFacturePayee(objet);
		case 'invoice.payment_failed':
			return surEchecPaiement(objet);
		case 'customer.subscription.updated':
			return surAbonnementMisAJour(objet);
		case 'customer.subscription.deleted':
			return surAbonnementSupprime(objet);
		default:
			return; // événement non géré : tracé, ignoré
	}
}

async function surCheckoutComplete(objet: Record<string, unknown>, stripe: StripeMinimal) {
	const exploitationId = (objet.metadata as { exploitation_id?: string })?.exploitation_id;
	if (!exploitationId) throw new Error('checkout.session.completed sans exploitation_id en metadata.');

	const abonnement = await stripe.subscriptions.retrieve(String(objet.subscription));
	const item = abonnement.items.data[0];
	const debut = versDate(item.current_period_start);
	const fin = versDate(item.current_period_end);

	await sqlClient().begin(async (tx) => {
		await tx`
			INSERT INTO abonnements (exploitation_id, stripe_customer_id, stripe_subscription_id,
				statut, periode_debut, periode_fin)
			VALUES (${exploitationId}, ${String(objet.customer)}, ${abonnement.id},
				'actif', ${debut}, ${fin})`;
		await tx`
			UPDATE exploitations SET formule = 'standard', formule_expire_le = ${fin}, modifie_le = now()
			WHERE id = ${exploitationId}`;
	});
	// E-21 : les parcelles verrouillées redeviennent modifiables immédiatement.
	await leverVerrous(exploitationId);

	// E-21 : e-mail de bienvenue Standard à l'initiateur du paiement (sinon aux
	// propriétaires) — jamais bloquant pour le webhook.
	const utilisateurId = (objet.metadata as { utilisateur_id?: string }).utilisateur_id;
	let destinataires: string[] = [];
	if (utilisateurId) {
		const [u] = await sqlClient()`
			SELECT email FROM utilisateurs WHERE id = ${utilisateurId} AND supprime_le IS NULL`;
		if (u) destinataires = [u.email as string];
	}
	if (destinataires.length === 0) destinataires = await emailsProprietaires(exploitationId);
	for (const destinataire of destinataires) {
		await envoyerSansBloquer({
			destinataire,
			sujet: 'Bienvenue dans Pulvo Standard',
			corps: [
				'Bonjour,',
				'',
				'Bienvenue dans Pulvo Standard ! Votre abonnement est actif.',
				'',
				'Ce que vous avez débloqué :',
				'- parcelles illimitées ;',
				'- jusqu’à 5 utilisateurs sur votre exploitation ;',
				'- toutes vos campagnes, consultables et exportables ;',
				'- le support humain : réponse en moins de 48 h à contact@pulvo.fr.',
				'',
				'Vos parcelles verrouillées redeviennent modifiables immédiatement.',
				'',
				'Merci de votre confiance.',
				'',
				'L’équipe Pulvo'
			].join('\n')
		});
	}
}

async function surFacturePayee(objet: Record<string, unknown>) {
	const subscriptionId = objet.subscription ? String(objet.subscription) : null;
	if (!subscriptionId) return;
	const lignes = (objet.lines as { data?: { period?: { end?: number } }[] })?.data;
	const finPeriode = lignes?.[0]?.period?.end;

	await sqlClient()`
		UPDATE abonnements SET
			statut = CASE WHEN statut = 'en_grace' THEN 'actif' ELSE statut END,
			grace_jusqua = NULL,
			periode_fin = COALESCE(${finPeriode ? versDate(finPeriode) : null}, periode_fin),
			modifie_le = now()
		WHERE stripe_subscription_id = ${subscriptionId}
			AND statut IN ('actif', 'en_grace', 'resiliation_programmee')`;
	await sqlClient()`
		UPDATE exploitations e SET formule_expire_le = a.periode_fin
		FROM abonnements a
		WHERE a.exploitation_id = e.id AND a.stripe_subscription_id = ${subscriptionId}`;
}

async function surEchecPaiement(objet: Record<string, unknown>) {
	const subscriptionId = objet.subscription ? String(objet.subscription) : null;
	if (!subscriptionId) return;
	const lignes = await sqlClient()`
		UPDATE abonnements SET
			statut = 'en_grace',
			grace_jusqua = periode_fin + make_interval(days => ${GRACE_JOURS}),
			modifie_le = now()
		WHERE stripe_subscription_id = ${subscriptionId}
			AND statut IN ('actif', 'resiliation_programmee')
		RETURNING exploitation_id`;

	// E-23 sad path : e-mail d'alerte aux propriétaires (grâce de 14 jours).
	for (const ligne of lignes) {
		for (const destinataire of await emailsProprietaires(ligne.exploitation_id as string)) {
			await envoyerSansBloquer({
				destinataire,
				sujet: 'Votre renouvellement a échoué — action requise',
				corps: [
					'Bonjour,',
					'',
					'Le renouvellement de votre abonnement Pulvo Standard a échoué (carte expirée ?).',
					'',
					`Votre compte reste actif ${GRACE_JOURS} jours, le temps de mettre à jour votre moyen de paiement :`,
					`${urlAppStripe()}/app/abonnement`,
					'',
					'Sans mise à jour, votre compte passera ensuite en formule gratuite — vos données restent intactes et consultables.',
					'',
					'L’équipe Pulvo'
				].join('\n')
			});
		}
	}
}

async function surAbonnementMisAJour(objet: Record<string, unknown>) {
	const subscriptionId = String(objet.id);
	if (objet.cancel_at_period_end === true) {
		// RETURNING : l'e-mail de confirmation ne part qu'à la transition
		// effective (un événement rejoué ne le renvoie pas).
		const lignes = await sqlClient()`
			UPDATE abonnements SET statut = 'resiliation_programmee', resilie_le = now(), modifie_le = now()
			WHERE stripe_subscription_id = ${subscriptionId} AND statut IN ('actif', 'en_grace')
			RETURNING exploitation_id, periode_fin`;
		for (const ligne of lignes) {
			const dateFin = dateLongueFr(ligne.periode_fin as string);
			for (const destinataire of await emailsProprietaires(ligne.exploitation_id as string)) {
				await envoyerSansBloquer({
					destinataire,
					sujet: `C’est noté — votre abonnement reste actif jusqu’au ${dateFin}`,
					corps: [
						'Bonjour,',
						'',
						`C’est noté. Votre abonnement reste actif jusqu’au ${dateFin} — aucun prélèvement n’aura lieu. Vous pouvez changer d’avis jusqu’à cette date en un clic :`,
						`${urlAppStripe()}/app/abonnement`,
						'',
						'L’équipe Pulvo'
					].join('\n')
				});
			}
		}
	} else if (objet.cancel_at_period_end === false) {
		await sqlClient()`
			UPDATE abonnements SET statut = 'actif', resilie_le = NULL, modifie_le = now()
			WHERE stripe_subscription_id = ${subscriptionId} AND statut = 'resiliation_programmee'`;
	}
}

async function surAbonnementSupprime(objet: Record<string, unknown>) {
	const [abonnement] = await sqlClient()`
		UPDATE abonnements SET statut = 'expire', modifie_le = now()
		WHERE stripe_subscription_id = ${String(objet.id)}
			AND statut IN ('actif', 'en_grace', 'resiliation_programmee')
		RETURNING exploitation_id`;
	if (abonnement) await appliquerDowngrade(abonnement.exploitation_id as string);
}

// ---------------------------------------------------------------------------
// Downgrade et réabonnement (E-24, E-21) — exécutés côté serveur uniquement
// ---------------------------------------------------------------------------

export const QUOTA_PARCELLES_GRATUIT = 3;

/**
 * Mécanique complète du downgrade : formule gratuite, verrouillage des parcelles
 * au-delà des 3 plus utilisées (posé + journalisé), retrait des membres au-delà
 * du propriétaire. Réversible : le réabonnement lève les verrous.
 */
export async function appliquerDowngrade(exploitationId: string) {
	const sql = sqlClient();
	await sql`
		UPDATE exploitations SET formule = 'gratuit', formule_expire_le = NULL, modifie_le = now()
		WHERE id = ${exploitationId}`;

	// Les 3 parcelles les plus utilisées restent actives (doc 04 § 14).
	const aVerrouiller = await sql`
		SELECT p.* FROM parcelles p
		WHERE p.exploitation_id = ${exploitationId}
			AND p.supprime_le IS NULL AND p.verrouillee_le IS NULL
			AND p.id NOT IN (
				SELECT p2.id FROM parcelles p2
				LEFT JOIN traitements t ON t.parcelle_id = p2.id AND t.supprime_le IS NULL
				WHERE p2.exploitation_id = ${exploitationId}
					AND p2.supprime_le IS NULL AND p2.verrouillee_le IS NULL
				GROUP BY p2.id
				ORDER BY count(t.id) DESC, p2.cree_le_client ASC
				LIMIT ${QUOTA_PARCELLES_GRATUIT}
			)`;

	await sql.begin(async (tx) => {
		for (const parcelle of aVerrouiller) {
			await archiverRevision(tx, {
				exploitationId,
				entiteType: 'parcelle',
				entiteId: parcelle.id as string,
				ligneAvant: parcelle as never,
				origine: 'verrouillage'
			});
			await tx`
				UPDATE parcelles SET verrouillee_le = now(), version = version + 1
				WHERE id = ${parcelle.id}`;
		}
		await tx`
			UPDATE membres_exploitation SET retire_le = now()
			WHERE exploitation_id = ${exploitationId} AND role <> 'proprietaire' AND retire_le IS NULL`;
	});
}

/** E-21 : « redevient consultable immédiatement » — levée journalisée des verrous. */
export async function leverVerrous(exploitationId: string) {
	const sql = sqlClient();
	const verrouillees = await sql`
		SELECT * FROM parcelles
		WHERE exploitation_id = ${exploitationId} AND verrouillee_le IS NOT NULL`;
	if (verrouillees.length === 0) return;
	await sql.begin(async (tx) => {
		for (const parcelle of verrouillees) {
			await archiverRevision(tx, {
				exploitationId,
				entiteType: 'parcelle',
				entiteId: parcelle.id as string,
				ligneAvant: parcelle as never,
				origine: 'verrouillage'
			});
			await tx`
				UPDATE parcelles SET verrouillee_le = NULL, version = version + 1
				WHERE id = ${parcelle.id}`;
		}
	});
}

// ---------------------------------------------------------------------------
// Job quotidien d'échéance (doc 04 § 6.1)
// ---------------------------------------------------------------------------

export async function executerJobEcheance() {
	const sql = sqlClient();
	const expires = await sql`
		UPDATE abonnements SET statut = 'expire', modifie_le = now()
		WHERE (statut IN ('actif', 'resiliation_programmee') AND periode_fin < now())
			OR (statut = 'en_grace' AND grace_jusqua < now())
		RETURNING exploitation_id`;
	for (const a of expires) {
		await appliquerDowngrade(a.exploitation_id as string);
	}
	return { nbExpirations: expires.length };
}
