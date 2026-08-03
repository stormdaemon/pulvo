/**
 * Schéma PostgreSQL de Pulvo — traduction Drizzle du document `docs/04-schema-bdd.md`.
 *
 * Principes (doc 04 § 1.4) :
 * - soft delete systématique (`supprime_le`), la purge RGPD est la seule suppression physique ;
 * - UUID générés côté client pour les entités créables hors ligne ;
 * - instantané réglementaire embarqué dans chaque ligne de traitement ;
 * - temps civil local (`date` + `time`) pour le légal, `timestamptz` pour la technique.
 *
 * Les éléments inexprimables en Drizzle (extensions, f_sans_accent, index trigramme,
 * trigger campagne, RLS, rôles, seeds) vivent dans les migrations custom du dossier `drizzle/`.
 */
import { sql } from 'drizzle-orm';
import {
	bigserial,
	boolean,
	check,
	customType,
	date,
	foreignKey,
	index,
	integer,
	jsonb,
	numeric,
	pgTable,
	primaryKey,
	smallint,
	smallserial,
	text,
	time,
	timestamp,
	uniqueIndex,
	uuid
} from 'drizzle-orm/pg-core';

/** citext : e-mails uniques insensibles à la casse (doc 04 § 3.1). */
const citext = customType<{ data: string }>({ dataType: () => 'citext' });

const timestamptz = (nom: string) => timestamp(nom, { withTimezone: true, mode: 'string' });

// ---------------------------------------------------------------------------
// 2. Référentiels globaux (hors tenant, lecture seule côté client)
// ---------------------------------------------------------------------------

export const campagnes = pgTable(
	'campagnes',
	{
		// Année de début : 2026 pour « 2026-2027 »
		id: smallint('id').primaryKey(),
		code: text('code').notNull().unique(),
		dateDebut: date('date_debut').notNull(),
		dateFin: date('date_fin').notNull()
	},
	(t) => [check('campagnes_bornes', sql`${t.dateFin} > ${t.dateDebut}`)]
);

export const culturesReference = pgTable('cultures_reference', {
	id: smallserial('id').primaryKey(),
	libelle: text('libelle').notNull().unique(),
	productionPrincipale: text('production_principale').notNull()
});

export const unitesDose = pgTable(
	'unites_dose',
	{
		code: text('code').primaryKey(), // 'l_ha', 'kg_ha', 'g_hl'…
		libelle: text('libelle').notNull(), // 'L/ha', 'kg/ha', 'g/hL'…
		source: text('source').notNull().default('ephy')
	},
	(t) => [check('unites_dose_source', sql`${t.source} IN ('ephy', 'manuel')`)]
);

export const ephyProduits = pgTable(
	'ephy_produits',
	{
		id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
		numeroAmm: text('numero_amm').notNull().unique(), // code réglementaire, jamais un nombre
		nomCommercial: text('nom_commercial').notNull(),
		titulaire: text('titulaire'),
		typeProduit: text('type_produit'),
		gammeUsage: text('gamme_usage'),
		etatAutorisation: text('etat_autorisation').notNull(),
		dateRetrait: date('date_retrait'),
		creeLe: timestamptz('cree_le').notNull().defaultNow(),
		modifieLe: timestamptz('modifie_le').notNull().defaultNow()
	},
	(t) => [
		check('ephy_produits_etat', sql`${t.etatAutorisation} IN ('autorise', 'retire')`)
		// L'index trigramme sur f_sans_accent(lower(nom_commercial)) est créé en migration custom.
	]
);

export const ephyNomsAlternatifs = pgTable(
	'ephy_noms_alternatifs',
	{
		id: bigserial('id', { mode: 'number' }).primaryKey(),
		produitId: uuid('produit_id')
			.notNull()
			.references(() => ephyProduits.id, { onDelete: 'cascade' }),
		nom: text('nom').notNull()
	},
	(t) => [uniqueIndex('ephy_noms_alt_unique').on(t.produitId, t.nom)]
);

export const ephyUsages = pgTable(
	'ephy_usages',
	{
		id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
		produitId: uuid('produit_id')
			.notNull()
			.references(() => ephyProduits.id, { onDelete: 'cascade' }),
		identifiantUsage: text('identifiant_usage').notNull(),
		libelle: text('libelle').notNull(), // 'Vigne * Mildiou(s)'
		culture: text('culture'),
		doseRetenue: numeric('dose_retenue', { precision: 12, scale: 5 }),
		doseUnite: text('dose_unite').references(() => unitesDose.code),
		delaiAvantRecolteJours: smallint('delai_avant_recolte_jours'),
		etat: text('etat').notNull(),
		modifieLe: timestamptz('modifie_le').notNull().defaultNow()
	},
	(t) => [
		uniqueIndex('ephy_usages_produit_usage').on(t.produitId, t.identifiantUsage),
		index('ephy_usages_produit').on(t.produitId),
		check('ephy_usages_etat', sql`${t.etat} IN ('autorise', 'retire')`)
	]
);

export const ephySynchronisations = pgTable(
	'ephy_synchronisations',
	{
		id: bigserial('id', { mode: 'number' }).primaryKey(),
		demarreeLe: timestamptz('demarree_le').notNull().defaultNow(),
		termineeLe: timestamptz('terminee_le'),
		statut: text('statut').notNull().default('en_cours'),
		versionSource: text('version_source'),
		sommeControle: text('somme_controle'),
		nbProduits: integer('nb_produits'),
		nbUsages: integer('nb_usages'),
		detailErreur: text('detail_erreur')
	},
	(t) => [
		check('ephy_sync_statut', sql`${t.statut} IN ('en_cours', 'succes', 'echec', 'rejetee')`)
	]
);

export const formatsExport = pgTable(
	'formats_export',
	{
		code: text('code').notNull(), // 'registre_csv', 'registre_pdf', 'integral_json'…
		version: smallint('version').notNull(),
		libelle: text('libelle').notNull(),
		description: text('description'),
		statut: text('statut').notNull().default('actif'),
		publieLe: timestamptz('publie_le').notNull().defaultNow()
	},
	(t) => [
		primaryKey({ columns: [t.code, t.version] }),
		check('formats_export_statut', sql`${t.statut} IN ('actif', 'deprecie', 'retire')`)
	]
);

/**
 * Produits phytosanitaires les plus utilisés en France (seed en migration) :
 * suggestions affichées avant la première frappe de recherche (E-10). Référentiel
 * statique, sans rapport avec le miroir E-Phy — `amm` permet le rattachement.
 */
export const ephyProduitsPopulaires = pgTable('ephy_produits_populaires', {
	amm: text('amm').primaryKey(),
	nom: text('nom').notNull(),
	note: text('note'),
	ordre: integer('ordre').notNull()
});

// ---------------------------------------------------------------------------
// 3. Comptes, accès, appareils
// ---------------------------------------------------------------------------

export const utilisateurs = pgTable('utilisateurs', {
	id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
	email: citext('email').notNull().unique(),
	motDePasseHash: text('mot_de_passe_hash').notNull(), // argon2id
	emailVerifieLe: timestamptz('email_verifie_le'), // NULL = bandeau E-03
	nomAffiche: text('nom_affiche'),
	newsletterDesabonneLe: timestamptz('newsletter_desabonne_le'), // NULL = abonné (opt-out)
	creeLe: timestamptz('cree_le').notNull().defaultNow(),
	modifieLe: timestamptz('modifie_le').notNull().defaultNow(),
	supprimeLe: timestamptz('supprime_le')
});

/**
 * Journal des envois de la newsletter hebdomadaire (opt-out) : la PK
 * (utilisateur_id, semaine) rend l'envoi idempotent — une relance du job dans
 * la même semaine ISO ne renvoie jamais deux fois au même utilisateur.
 */
export const newsletterEnvois = pgTable(
	'newsletter_envois',
	{
		utilisateurId: uuid('utilisateur_id')
			.notNull()
			.references(() => utilisateurs.id, { onDelete: 'cascade' }),
		semaine: text('semaine').notNull(), // semaine ISO 8601 : '2026-S32'
		envoyeLe: timestamptz('envoye_le').notNull().defaultNow()
	},
	(t) => [primaryKey({ columns: [t.utilisateurId, t.semaine] })]
);

export const exploitations = pgTable(
	'exploitations',
	{
		id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
		nom: text('nom').notNull(),
		// Mention obligatoire (arrêté du 24/12/2025), collectée au premier export — NULL avant.
		siret: text('siret'),
		departement: text('departement'),
		productionPrincipale: text('production_principale'),
		formule: text('formule').notNull().default('gratuit'),
		formuleExpireLe: timestamptz('formule_expire_le'),
		creeLe: timestamptz('cree_le').notNull().defaultNow(),
		modifieLe: timestamptz('modifie_le').notNull().defaultNow(),
		supprimeLe: timestamptz('supprime_le')
	},
	(t) => [
		check('exploitations_siret', sql`${t.siret} ~ '^[0-9]{14}$'`),
		check('exploitations_formule', sql`${t.formule} IN ('gratuit', 'standard')`)
	]
);

export const membresExploitation = pgTable(
	'membres_exploitation',
	{
		exploitationId: uuid('exploitation_id')
			.notNull()
			.references(() => exploitations.id, { onDelete: 'cascade' }),
		utilisateurId: uuid('utilisateur_id')
			.notNull()
			.references(() => utilisateurs.id, { onDelete: 'cascade' }),
		role: text('role').notNull().default('membre'),
		rejointLe: timestamptz('rejoint_le').notNull().defaultNow(),
		retireLe: timestamptz('retire_le') // soft : le registre garde ses traitements
	},
	(t) => [
		primaryKey({ columns: [t.exploitationId, t.utilisateurId] }),
		index('membres_par_utilisateur').on(t.utilisateurId),
		check('membres_role', sql`${t.role} IN ('proprietaire', 'membre')`)
	]
);

export const invitations = pgTable(
	'invitations',
	{
		id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
		exploitationId: uuid('exploitation_id')
			.notNull()
			.references(() => exploitations.id, { onDelete: 'cascade' }),
		email: citext('email').notNull(),
		invitePar: uuid('invite_par').references(() => utilisateurs.id, { onDelete: 'set null' }),
		jetonHash: text('jeton_hash').notNull().unique(),
		statut: text('statut').notNull().default('envoyee'),
		expireLe: timestamptz('expire_le').notNull(),
		creeLe: timestamptz('cree_le').notNull().defaultNow()
	},
	(t) => [
		// Interdit la double invitation en attente vers la même adresse (double clic).
		uniqueIndex('invitations_une_active')
			.on(t.exploitationId, t.email)
			.where(sql`${t.statut} = 'envoyee'`),
		check('invitations_statut', sql`${t.statut} IN ('envoyee', 'acceptee', 'revoquee', 'expiree')`)
	]
);

export const appareils = pgTable('appareils', {
	id: uuid('id').primaryKey(), // généré CÔTÉ CLIENT à l'installation de la PWA
	utilisateurId: uuid('utilisateur_id')
		.notNull()
		.references(() => utilisateurs.id, { onDelete: 'cascade' }),
	nomUsuel: text('nom_usuel'),
	userAgent: text('user_agent'),
	derniereSynchroLe: timestamptz('derniere_synchro_le'),
	versionEphyLocale: text('version_ephy_locale'),
	creeLe: timestamptz('cree_le').notNull().defaultNow()
});

export const sessions = pgTable(
	'sessions',
	{
		id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
		utilisateurId: uuid('utilisateur_id')
			.notNull()
			.references(() => utilisateurs.id, { onDelete: 'cascade' }),
		appareilId: uuid('appareil_id').references(() => appareils.id, { onDelete: 'set null' }),
		jetonHash: text('jeton_hash').notNull().unique(),
		creeLe: timestamptz('cree_le').notNull().defaultNow(),
		derniereActiviteLe: timestamptz('derniere_activite_le').notNull().defaultNow(),
		expireLe: timestamptz('expire_le').notNull(),
		revoqueeLe: timestamptz('revoquee_le')
	},
	(t) => [
		index('sessions_par_utilisateur').on(t.utilisateurId).where(sql`${t.revoqueeLe} IS NULL`)
	]
);

export const jetonsAction = pgTable(
	'jetons_action',
	{
		id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
		utilisateurId: uuid('utilisateur_id')
			.notNull()
			.references(() => utilisateurs.id, { onDelete: 'cascade' }),
		type: text('type').notNull(),
		jetonHash: text('jeton_hash').notNull().unique(),
		donnees: jsonb('donnees'), // ex. { "nouvel_email": "..." }
		expireLe: timestamptz('expire_le').notNull(),
		utiliseLe: timestamptz('utilise_le'),
		creeLe: timestamptz('cree_le').notNull().defaultNow()
	},
	(t) => [
		check(
			'jetons_action_type',
			sql`${t.type} IN ('verification_email', 'reinitialisation_mdp', 'changement_email', 'annulation_changement_email', 'suppression_compte')`
		)
	]
);

// ---------------------------------------------------------------------------
// 4. Le registre (tenant) — bloc sync commun : doc 04 § 1.4
// ---------------------------------------------------------------------------

/** Bloc de colonnes de synchronisation, répété sur chaque table synchronisée. */
const blocSync = {
	creeLeClient: timestamptz('cree_le_client').notNull(),
	modifieLeClient: timestamptz('modifie_le_client').notNull(), // base du LWW (plafonnée)
	recuLe: timestamptz('recu_le').notNull().defaultNow(),
	modifiePar: uuid('modifie_par').references(() => utilisateurs.id, { onDelete: 'set null' }),
	appareilId: uuid('appareil_id').references(() => appareils.id, { onDelete: 'set null' }),
	version: integer('version').notNull().default(1),
	supprimeLe: timestamptz('supprime_le'),
	supprimePar: uuid('supprime_par').references(() => utilisateurs.id, { onDelete: 'set null' })
};

export const parcelles = pgTable(
	'parcelles',
	{
		id: uuid('id').primaryKey(), // généré côté client (création offline)
		exploitationId: uuid('exploitation_id')
			.notNull()
			.references(() => exploitations.id, { onDelete: 'cascade' }),
		nom: text('nom').notNull(),
		surfaceHa: numeric('surface_ha', { precision: 8, scale: 4 }).notNull(),
		culture: text('culture').notNull(), // texte libre avec suggestions (E-05)
		referenceIlotPac: text('reference_ilot_pac'),
		statutBio: text('statut_bio').notNull().default('conventionnel'),
		archiveeLe: timestamptz('archivee_le'), // choix utilisateur (E-22)
		verrouilleeLe: timestamptz('verrouillee_le'), // downgrade (E-24), levé au réabonnement
		...blocSync
	},
	(t) => [
		index('parcelles_par_exploitation').on(t.exploitationId).where(sql`${t.supprimeLe} IS NULL`),
		check('parcelles_surface', sql`${t.surfaceHa} > 0`),
		check('parcelles_statut_bio', sql`${t.statutBio} IN ('conventionnel', 'conversion', 'bio')`)
	]
);

export const produitsLocaux = pgTable(
	'produits_locaux',
	{
		id: uuid('id').primaryKey(), // généré côté client
		exploitationId: uuid('exploitation_id')
			.notNull()
			.references(() => exploitations.id, { onDelete: 'cascade' }),
		nomSaisi: text('nom_saisi').notNull(), // conservé en alias, jamais écrasé
		ammSaisi: text('amm_saisi'),
		statutRapprochement: text('statut_rapprochement').notNull().default('en_attente'),
		ephyProduitId: uuid('ephy_produit_id').references(() => ephyProduits.id),
		rapprocheLe: timestamptz('rapproche_le'),
		...blocSync
	},
	(t) => [
		index('produits_locaux_a_rapprocher')
			.on(t.ammSaisi)
			.where(sql`${t.statutRapprochement} = 'en_attente' AND ${t.ammSaisi} IS NOT NULL`),
		check(
			'produits_locaux_statut',
			sql`${t.statutRapprochement} IN ('en_attente', 'rapproche', 'introuvable')`
		),
		check(
			'produits_locaux_coherence',
			sql`(${t.statutRapprochement} = 'rapproche') = (${t.ephyProduitId} IS NOT NULL)`
		)
	]
);

export const traitements = pgTable(
	'traitements',
	{
		id: uuid('id').primaryKey(), // généré côté client (R8 : idempotence)
		exploitationId: uuid('exploitation_id')
			.notNull()
			.references(() => exploitations.id, { onDelete: 'cascade' }),
		parcelleId: uuid('parcelle_id')
			.notNull()
			.references(() => parcelles.id), // NO ACTION : la cascade RGPD passe en fin d'instruction
		groupeSaisieId: uuid('groupe_saisie_id'), // E-11 : une saisie multi-parcelles = un groupe
		campagneId: smallint('campagne_id')
			.notNull()
			.references(() => campagnes.id),

		// produit : instantané réglementaire + rattachements d'enrichissement
		produitNom: text('produit_nom').notNull(),
		numeroAmm: text('numero_amm'), // NULL : produit manuel sans AMM (E-10)
		ephyProduitId: uuid('ephy_produit_id').references(() => ephyProduits.id),
		produitLocalId: uuid('produit_local_id').references(() => produitsLocaux.id),

		// dose : mention obligatoire, JAMAIS convertie
		doseValeur: numeric('dose_valeur', { precision: 12, scale: 5 }).notNull(),
		doseUnite: text('dose_unite')
			.notNull()
			.references(() => unitesDose.code),

		// culture / usage : mention obligatoire (instantané)
		culture: text('culture').notNull(),
		ephyUsageId: uuid('ephy_usage_id').references(() => ephyUsages.id),
		usageLibelle: text('usage_libelle'),

		// caractère AB de la production AU MOMENT du traitement (arrêté du 24/12/2025)
		statutBio: text('statut_bio').notNull().default('conventionnel'),

		// quand : temps civil local — jamais d'heure inventée
		dateTraitement: date('date_traitement').notNull(),
		heureTraitement: time('heure_traitement'),

		// combien : surface OU volume (règlement)
		surfaceTraiteeHa: numeric('surface_traitee_ha', { precision: 8, scale: 4 }),
		volumeTraiteL: numeric('volume_traite_l', { precision: 12, scale: 3 }),

		commentaire: text('commentaire'),

		// auteur : instantané, survit à la purge RGPD du compte auteur
		auteurId: uuid('auteur_id').references(() => utilisateurs.id, { onDelete: 'set null' }),
		auteurNom: text('auteur_nom').notNull(),

		...blocSync
	},
	(t) => [
		index('traitements_registre')
			.on(t.exploitationId, t.dateTraitement.desc(), t.heureTraitement.desc())
			.where(sql`${t.supprimeLe} IS NULL`),
		index('traitements_par_parcelle')
			.on(t.parcelleId, t.dateTraitement.desc())
			.where(sql`${t.supprimeLe} IS NULL`),
		index('traitements_par_campagne')
			.on(t.exploitationId, t.campagneId)
			.where(sql`${t.supprimeLe} IS NULL`),
		index('traitements_par_produit')
			.on(t.exploitationId, t.ephyProduitId, t.dateTraitement.desc())
			.where(sql`${t.supprimeLe} IS NULL`),
		index('traitements_par_groupe').on(t.groupeSaisieId),
		check('traitements_dose', sql`${t.doseValeur} > 0`),
		check('traitements_statut_bio', sql`${t.statutBio} IN ('conventionnel', 'conversion', 'bio')`),
		check('traitements_surface', sql`${t.surfaceTraiteeHa} > 0`),
		check('traitements_volume', sql`${t.volumeTraiteL} > 0`),
		check(
			'traitements_surface_ou_volume',
			sql`${t.surfaceTraiteeHa} IS NOT NULL OR ${t.volumeTraiteL} IS NOT NULL`
		),
		check(
			'traitements_produit_rattache',
			sql`${t.ephyProduitId} IS NOT NULL OR ${t.produitLocalId} IS NOT NULL`
		)
	]
);

export const revisions = pgTable(
	'revisions',
	{
		id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
		exploitationId: uuid('exploitation_id')
			.notNull()
			.references(() => exploitations.id, { onDelete: 'cascade' }),
		entiteType: text('entite_type').notNull(),
		entiteId: uuid('entite_id').notNull(),
		version: integer('version').notNull(), // la version que cet instantané REMPLACE
		donnees: jsonb('donnees').notNull(), // ligne complète AVANT l'écriture
		origine: text('origine').notNull(),
		auteurId: uuid('auteur_id').references(() => utilisateurs.id, { onDelete: 'set null' }),
		auteurNom: text('auteur_nom'),
		appareilId: uuid('appareil_id'), // pas de FK : survit à la purge d'un appareil
		modifieLeClient: timestamptz('modifie_le_client').notNull(),
		recuLe: timestamptz('recu_le').notNull().defaultNow()
	},
	(t) => [
		uniqueIndex('revisions_entite_version').on(t.entiteType, t.entiteId, t.version),
		index('revisions_par_entite').on(t.entiteType, t.entiteId, t.version.desc()),
		check('revisions_entite_type', sql`${t.entiteType} IN ('traitement', 'parcelle', 'produit_local')`),
		check(
			'revisions_origine',
			sql`${t.origine} IN ('modification', 'suppression', 'restauration', 'conflit', 'retablissement', 'rapprochement', 'verrouillage')`
		)
	]
);

export const conflitsSync = pgTable(
	'conflits_sync',
	{
		id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
		exploitationId: uuid('exploitation_id')
			.notNull()
			.references(() => exploitations.id, { onDelete: 'cascade' }),
		entiteType: text('entite_type').notNull(),
		entiteId: uuid('entite_id').notNull(),
		revisionPerdanteId: uuid('revision_perdante_id')
			.notNull()
			.references(() => revisions.id),
		type: text('type').notNull().default('modification_concurrente'),
		detecteLe: timestamptz('detecte_le').notNull().defaultNow(),
		consulteLe: timestamptz('consulte_le'), // la pastille bleue s'éteint (E-14)
		retabliLe: timestamptz('retabli_le')
	},
	(t) => [
		index('conflits_a_signaler').on(t.exploitationId, t.entiteId).where(sql`${t.consulteLe} IS NULL`),
		check(
			'conflits_type',
			sql`${t.type} IN ('modification_concurrente', 'modification_sur_supprime')`
		)
	]
);

// ---------------------------------------------------------------------------
// 5. Synchronisation : lots et opérations
// ---------------------------------------------------------------------------

export const syncLots = pgTable(
	'sync_lots',
	{
		id: uuid('id').primaryKey(), // généré côté client : rejouer un lot = même id
		appareilId: uuid('appareil_id')
			.notNull()
			.references(() => appareils.id, { onDelete: 'cascade' }),
		utilisateurId: uuid('utilisateur_id')
			.notNull()
			.references(() => utilisateurs.id, { onDelete: 'cascade' }),
		horlogeClient: timestamptz('horloge_client').notNull(),
		recuLe: timestamptz('recu_le').notNull().defaultNow(),
		nbOperations: smallint('nb_operations').notNull(),
		statut: text('statut').notNull().default('recu'),
		traiteLe: timestamptz('traite_le')
	},
	(t) => [
		index('sync_lots_par_appareil').on(t.appareilId, t.recuLe.desc()),
		check('sync_lots_statut', sql`${t.statut} IN ('recu', 'traite', 'partiel')`)
	]
);

export const syncOperations = pgTable(
	'sync_operations',
	{
		id: uuid('id').primaryKey(), // généré côté client : CLÉ D'IDEMPOTENCE
		lotId: uuid('lot_id')
			.notNull()
			.references(() => syncLots.id, { onDelete: 'cascade' }),
		entiteType: text('entite_type').notNull(),
		entiteId: uuid('entite_id').notNull(),
		action: text('action').notNull(),
		chargeUtile: jsonb('charge_utile').notNull(), // la ligne proposée + version_base
		resultat: text('resultat'),
		codeRejet: text('code_rejet'), // 'quota_parcelles', 'parcelle_verrouillee'…
		recuLe: timestamptz('recu_le').notNull().defaultNow()
	},
	(t) => [
		index('sync_operations_par_entite').on(t.entiteType, t.entiteId, t.recuLe.desc()),
		check(
			'sync_operations_entite_type',
			sql`${t.entiteType} IN ('traitement', 'parcelle', 'produit_local')`
		),
		check(
			'sync_operations_action',
			sql`${t.action} IN ('creation', 'modification', 'suppression', 'restauration')`
		),
		check(
			'sync_operations_resultat',
			sql`${t.resultat} IN ('appliquee', 'ignoree_deja_traitee', 'gagnante_conflit', 'perdante_conflit', 'rejetee')`
		)
	]
);

// ---------------------------------------------------------------------------
// 6. Abonnements et facturation
// ---------------------------------------------------------------------------

export const abonnements = pgTable(
	'abonnements',
	{
		id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
		exploitationId: uuid('exploitation_id')
			.notNull()
			.references(() => exploitations.id, { onDelete: 'cascade' }),
		stripeCustomerId: text('stripe_customer_id').notNull(),
		stripeSubscriptionId: text('stripe_subscription_id').unique(),
		statut: text('statut').notNull(),
		periodeDebut: timestamptz('periode_debut').notNull(),
		periodeFin: timestamptz('periode_fin').notNull(),
		graceJusqua: timestamptz('grace_jusqua'),
		resilieLe: timestamptz('resilie_le'),
		creeLe: timestamptz('cree_le').notNull().defaultNow(),
		modifieLe: timestamptz('modifie_le').notNull().defaultNow()
	},
	(t) => [
		// Idempotence du double paiement : un seul abonnement « vivant » (E-20).
		uniqueIndex('abonnements_un_seul_vivant')
			.on(t.exploitationId)
			.where(sql`${t.statut} IN ('actif', 'en_grace', 'resiliation_programmee')`),
		check(
			'abonnements_statut',
			sql`${t.statut} IN ('actif', 'en_grace', 'resiliation_programmee', 'expire', 'remboursee_rgpd')`
		)
	]
);

export const stripeEvenements = pgTable('stripe_evenements', {
	stripeEventId: text('stripe_event_id').primaryKey(), // idempotence native
	type: text('type').notNull(),
	chargeUtile: jsonb('charge_utile').notNull(),
	recuLe: timestamptz('recu_le').notNull().defaultNow(),
	traiteLe: timestamptz('traite_le'),
	erreur: text('erreur')
});

// ---------------------------------------------------------------------------
// 7. Exports
// ---------------------------------------------------------------------------

export const exportsGeneres = pgTable(
	'exports_generes',
	{
		id: uuid('id').primaryKey(), // généré côté client si export local (E-17)
		exploitationId: uuid('exploitation_id')
			.notNull()
			.references(() => exploitations.id, { onDelete: 'cascade' }),
		utilisateurId: uuid('utilisateur_id').references(() => utilisateurs.id, {
			onDelete: 'set null'
		}),
		type: text('type').notNull(),
		formatCode: text('format_code').notNull(),
		formatVersion: smallint('format_version').notNull(),
		periodeDebut: date('periode_debut'),
		periodeFin: date('periode_fin'),
		filtres: jsonb('filtres'),
		nbTraitements: integer('nb_traitements'),
		contenaitNonSynchronise: boolean('contenait_non_synchronise').notNull().default(false),
		sommeControle: text('somme_controle'), // SHA-256 du fichier produit
		origine: text('origine').notNull(),
		genereLe: timestamptz('genere_le').notNull(),
		recuLe: timestamptz('recu_le').notNull().defaultNow()
	},
	(t) => [
		index('exports_par_exploitation').on(t.exploitationId, t.genereLe.desc()),
		foreignKey({
			columns: [t.formatCode, t.formatVersion],
			foreignColumns: [formatsExport.code, formatsExport.version],
			name: 'exports_generes_format_fk'
		}),
		check('exports_type', sql`${t.type} IN ('registre', 'integral')`),
		check('exports_origine', sql`${t.origine} IN ('client', 'serveur')`)
	]
);

// ---------------------------------------------------------------------------
// 8. RGPD
// ---------------------------------------------------------------------------

export const suppressionsRgpd = pgTable('suppressions_rgpd', {
	id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
	emailHash: text('email_hash').notNull(), // SHA-256 salé : preuve sans donnée personnelle
	demandeeLe: timestamptz('demandee_le').notNull(),
	confirmeeLe: timestamptz('confirmee_le'),
	purgeeLe: timestamptz('purgee_le'),
	purgeSauvegardesPrevueLe: date('purge_sauvegardes_prevue_le').notNull()
});

// ---------------------------------------------------------------------------
// 9. Marketing (hors tenant, hors registre)
// ---------------------------------------------------------------------------

/**
 * Adresses collectées par le lead magnet « modèle Excel de registre »
 * (doc 02 § 5). Anti-énumération : l'endpoint répond succès même si l'adresse
 * est déjà connue — l'unicité est garantie par la clé primaire citext.
 */
export const leadsMagnet = pgTable('leads_magnet', {
	email: citext('email').primaryKey(),
	createdLe: timestamptz('created_le').notNull().defaultNow(),
	source: text('source') // profil déclaré ('viticulteur', 'céréalier'…) ou origine
});
