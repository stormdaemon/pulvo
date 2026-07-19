CREATE TABLE "abonnements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exploitation_id" uuid NOT NULL,
	"stripe_customer_id" text NOT NULL,
	"stripe_subscription_id" text,
	"statut" text NOT NULL,
	"periode_debut" timestamp with time zone NOT NULL,
	"periode_fin" timestamp with time zone NOT NULL,
	"grace_jusqua" timestamp with time zone,
	"resilie_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "abonnements_stripe_subscription_id_unique" UNIQUE("stripe_subscription_id"),
	CONSTRAINT "abonnements_statut" CHECK ("abonnements"."statut" IN ('actif', 'en_grace', 'resiliation_programmee', 'expire', 'remboursee_rgpd'))
);
--> statement-breakpoint
CREATE TABLE "appareils" (
	"id" uuid PRIMARY KEY NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"nom_usuel" text,
	"user_agent" text,
	"derniere_synchro_le" timestamp with time zone,
	"version_ephy_locale" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campagnes" (
	"id" smallint PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"date_debut" date NOT NULL,
	"date_fin" date NOT NULL,
	CONSTRAINT "campagnes_code_unique" UNIQUE("code"),
	CONSTRAINT "campagnes_bornes" CHECK ("campagnes"."date_fin" > "campagnes"."date_debut")
);
--> statement-breakpoint
CREATE TABLE "conflits_sync" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exploitation_id" uuid NOT NULL,
	"entite_type" text NOT NULL,
	"entite_id" uuid NOT NULL,
	"revision_perdante_id" uuid NOT NULL,
	"type" text DEFAULT 'modification_concurrente' NOT NULL,
	"detecte_le" timestamp with time zone DEFAULT now() NOT NULL,
	"consulte_le" timestamp with time zone,
	"retabli_le" timestamp with time zone,
	CONSTRAINT "conflits_type" CHECK ("conflits_sync"."type" IN ('modification_concurrente', 'modification_sur_supprime'))
);
--> statement-breakpoint
CREATE TABLE "cultures_reference" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"libelle" text NOT NULL,
	"production_principale" text NOT NULL,
	CONSTRAINT "cultures_reference_libelle_unique" UNIQUE("libelle")
);
--> statement-breakpoint
CREATE TABLE "ephy_noms_alternatifs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"produit_id" uuid NOT NULL,
	"nom" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ephy_produits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"numero_amm" text NOT NULL,
	"nom_commercial" text NOT NULL,
	"titulaire" text,
	"type_produit" text,
	"gamme_usage" text,
	"etat_autorisation" text NOT NULL,
	"date_retrait" date,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ephy_produits_numero_amm_unique" UNIQUE("numero_amm"),
	CONSTRAINT "ephy_produits_etat" CHECK ("ephy_produits"."etat_autorisation" IN ('autorise', 'retire'))
);
--> statement-breakpoint
CREATE TABLE "ephy_synchronisations" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"demarree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"terminee_le" timestamp with time zone,
	"statut" text DEFAULT 'en_cours' NOT NULL,
	"version_source" text,
	"somme_controle" text,
	"nb_produits" integer,
	"nb_usages" integer,
	"detail_erreur" text,
	CONSTRAINT "ephy_sync_statut" CHECK ("ephy_synchronisations"."statut" IN ('en_cours', 'succes', 'echec', 'rejetee'))
);
--> statement-breakpoint
CREATE TABLE "ephy_usages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"produit_id" uuid NOT NULL,
	"identifiant_usage" text NOT NULL,
	"libelle" text NOT NULL,
	"culture" text,
	"dose_retenue" numeric(12, 5),
	"dose_unite" text,
	"delai_avant_recolte_jours" smallint,
	"etat" text NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ephy_usages_etat" CHECK ("ephy_usages"."etat" IN ('autorise', 'retire'))
);
--> statement-breakpoint
CREATE TABLE "exploitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nom" text NOT NULL,
	"siret" text,
	"departement" text,
	"production_principale" text,
	"formule" text DEFAULT 'gratuit' NOT NULL,
	"formule_expire_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	"supprime_le" timestamp with time zone,
	CONSTRAINT "exploitations_siret" CHECK ("exploitations"."siret" ~ '^[0-9]{14}$'),
	CONSTRAINT "exploitations_formule" CHECK ("exploitations"."formule" IN ('gratuit', 'standard'))
);
--> statement-breakpoint
CREATE TABLE "exports_generes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"exploitation_id" uuid NOT NULL,
	"utilisateur_id" uuid,
	"type" text NOT NULL,
	"format_code" text NOT NULL,
	"format_version" smallint NOT NULL,
	"periode_debut" date,
	"periode_fin" date,
	"filtres" jsonb,
	"nb_traitements" integer,
	"contenait_non_synchronise" boolean DEFAULT false NOT NULL,
	"somme_controle" text,
	"origine" text NOT NULL,
	"genere_le" timestamp with time zone NOT NULL,
	"recu_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exports_type" CHECK ("exports_generes"."type" IN ('registre', 'integral')),
	CONSTRAINT "exports_origine" CHECK ("exports_generes"."origine" IN ('client', 'serveur'))
);
--> statement-breakpoint
CREATE TABLE "formats_export" (
	"code" text NOT NULL,
	"version" smallint NOT NULL,
	"libelle" text NOT NULL,
	"description" text,
	"statut" text DEFAULT 'actif' NOT NULL,
	"publie_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "formats_export_code_version_pk" PRIMARY KEY("code","version"),
	CONSTRAINT "formats_export_statut" CHECK ("formats_export"."statut" IN ('actif', 'deprecie', 'retire'))
);
--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exploitation_id" uuid NOT NULL,
	"email" "citext" NOT NULL,
	"invite_par" uuid,
	"jeton_hash" text NOT NULL,
	"statut" text DEFAULT 'envoyee' NOT NULL,
	"expire_le" timestamp with time zone NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitations_jeton_hash_unique" UNIQUE("jeton_hash"),
	CONSTRAINT "invitations_statut" CHECK ("invitations"."statut" IN ('envoyee', 'acceptee', 'revoquee', 'expiree'))
);
--> statement-breakpoint
CREATE TABLE "jetons_action" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"type" text NOT NULL,
	"jeton_hash" text NOT NULL,
	"donnees" jsonb,
	"expire_le" timestamp with time zone NOT NULL,
	"utilise_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jetons_action_jeton_hash_unique" UNIQUE("jeton_hash"),
	CONSTRAINT "jetons_action_type" CHECK ("jetons_action"."type" IN ('verification_email', 'reinitialisation_mdp', 'changement_email', 'annulation_changement_email', 'suppression_compte'))
);
--> statement-breakpoint
CREATE TABLE "membres_exploitation" (
	"exploitation_id" uuid NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"role" text DEFAULT 'membre' NOT NULL,
	"rejoint_le" timestamp with time zone DEFAULT now() NOT NULL,
	"retire_le" timestamp with time zone,
	CONSTRAINT "membres_exploitation_exploitation_id_utilisateur_id_pk" PRIMARY KEY("exploitation_id","utilisateur_id"),
	CONSTRAINT "membres_role" CHECK ("membres_exploitation"."role" IN ('proprietaire', 'membre'))
);
--> statement-breakpoint
CREATE TABLE "parcelles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"exploitation_id" uuid NOT NULL,
	"nom" text NOT NULL,
	"surface_ha" numeric(8, 4) NOT NULL,
	"culture" text NOT NULL,
	"reference_ilot_pac" text,
	"statut_bio" text DEFAULT 'conventionnel' NOT NULL,
	"archivee_le" timestamp with time zone,
	"verrouillee_le" timestamp with time zone,
	"cree_le_client" timestamp with time zone NOT NULL,
	"modifie_le_client" timestamp with time zone NOT NULL,
	"recu_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_par" uuid,
	"appareil_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"supprime_le" timestamp with time zone,
	"supprime_par" uuid,
	CONSTRAINT "parcelles_surface" CHECK ("parcelles"."surface_ha" > 0),
	CONSTRAINT "parcelles_statut_bio" CHECK ("parcelles"."statut_bio" IN ('conventionnel', 'conversion', 'bio'))
);
--> statement-breakpoint
CREATE TABLE "produits_locaux" (
	"id" uuid PRIMARY KEY NOT NULL,
	"exploitation_id" uuid NOT NULL,
	"nom_saisi" text NOT NULL,
	"amm_saisi" text,
	"statut_rapprochement" text DEFAULT 'en_attente' NOT NULL,
	"ephy_produit_id" uuid,
	"rapproche_le" timestamp with time zone,
	"cree_le_client" timestamp with time zone NOT NULL,
	"modifie_le_client" timestamp with time zone NOT NULL,
	"recu_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_par" uuid,
	"appareil_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"supprime_le" timestamp with time zone,
	"supprime_par" uuid,
	CONSTRAINT "produits_locaux_statut" CHECK ("produits_locaux"."statut_rapprochement" IN ('en_attente', 'rapproche', 'introuvable')),
	CONSTRAINT "produits_locaux_coherence" CHECK (("produits_locaux"."statut_rapprochement" = 'rapproche') = ("produits_locaux"."ephy_produit_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exploitation_id" uuid NOT NULL,
	"entite_type" text NOT NULL,
	"entite_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"donnees" jsonb NOT NULL,
	"origine" text NOT NULL,
	"auteur_id" uuid,
	"auteur_nom" text,
	"appareil_id" uuid,
	"modifie_le_client" timestamp with time zone NOT NULL,
	"recu_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "revisions_entite_type" CHECK ("revisions"."entite_type" IN ('traitement', 'parcelle', 'produit_local')),
	CONSTRAINT "revisions_origine" CHECK ("revisions"."origine" IN ('modification', 'suppression', 'restauration', 'conflit', 'retablissement', 'rapprochement', 'verrouillage'))
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"appareil_id" uuid,
	"jeton_hash" text NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"derniere_activite_le" timestamp with time zone DEFAULT now() NOT NULL,
	"expire_le" timestamp with time zone NOT NULL,
	"revoquee_le" timestamp with time zone,
	CONSTRAINT "sessions_jeton_hash_unique" UNIQUE("jeton_hash")
);
--> statement-breakpoint
CREATE TABLE "stripe_evenements" (
	"stripe_event_id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"charge_utile" jsonb NOT NULL,
	"recu_le" timestamp with time zone DEFAULT now() NOT NULL,
	"traite_le" timestamp with time zone,
	"erreur" text
);
--> statement-breakpoint
CREATE TABLE "suppressions_rgpd" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email_hash" text NOT NULL,
	"demandee_le" timestamp with time zone NOT NULL,
	"confirmee_le" timestamp with time zone,
	"purgee_le" timestamp with time zone,
	"purge_sauvegardes_prevue_le" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_lots" (
	"id" uuid PRIMARY KEY NOT NULL,
	"appareil_id" uuid NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"horloge_client" timestamp with time zone NOT NULL,
	"recu_le" timestamp with time zone DEFAULT now() NOT NULL,
	"nb_operations" smallint NOT NULL,
	"statut" text DEFAULT 'recu' NOT NULL,
	"traite_le" timestamp with time zone,
	CONSTRAINT "sync_lots_statut" CHECK ("sync_lots"."statut" IN ('recu', 'traite', 'partiel'))
);
--> statement-breakpoint
CREATE TABLE "sync_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"lot_id" uuid NOT NULL,
	"entite_type" text NOT NULL,
	"entite_id" uuid NOT NULL,
	"action" text NOT NULL,
	"charge_utile" jsonb NOT NULL,
	"resultat" text,
	"code_rejet" text,
	"recu_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sync_operations_entite_type" CHECK ("sync_operations"."entite_type" IN ('traitement', 'parcelle', 'produit_local')),
	CONSTRAINT "sync_operations_action" CHECK ("sync_operations"."action" IN ('creation', 'modification', 'suppression', 'restauration')),
	CONSTRAINT "sync_operations_resultat" CHECK ("sync_operations"."resultat" IN ('appliquee', 'ignoree_deja_traitee', 'gagnante_conflit', 'perdante_conflit', 'rejetee'))
);
--> statement-breakpoint
CREATE TABLE "traitements" (
	"id" uuid PRIMARY KEY NOT NULL,
	"exploitation_id" uuid NOT NULL,
	"parcelle_id" uuid NOT NULL,
	"groupe_saisie_id" uuid,
	"campagne_id" smallint NOT NULL,
	"produit_nom" text NOT NULL,
	"numero_amm" text,
	"ephy_produit_id" uuid,
	"produit_local_id" uuid,
	"dose_valeur" numeric(12, 5) NOT NULL,
	"dose_unite" text NOT NULL,
	"culture" text NOT NULL,
	"ephy_usage_id" uuid,
	"usage_libelle" text,
	"statut_bio" text DEFAULT 'conventionnel' NOT NULL,
	"date_traitement" date NOT NULL,
	"heure_traitement" time,
	"surface_traitee_ha" numeric(8, 4),
	"volume_traite_l" numeric(12, 3),
	"commentaire" text,
	"auteur_id" uuid,
	"auteur_nom" text NOT NULL,
	"cree_le_client" timestamp with time zone NOT NULL,
	"modifie_le_client" timestamp with time zone NOT NULL,
	"recu_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_par" uuid,
	"appareil_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"supprime_le" timestamp with time zone,
	"supprime_par" uuid,
	CONSTRAINT "traitements_dose" CHECK ("traitements"."dose_valeur" > 0),
	CONSTRAINT "traitements_statut_bio" CHECK ("traitements"."statut_bio" IN ('conventionnel', 'conversion', 'bio')),
	CONSTRAINT "traitements_surface" CHECK ("traitements"."surface_traitee_ha" > 0),
	CONSTRAINT "traitements_volume" CHECK ("traitements"."volume_traite_l" > 0),
	CONSTRAINT "traitements_surface_ou_volume" CHECK ("traitements"."surface_traitee_ha" IS NOT NULL OR "traitements"."volume_traite_l" IS NOT NULL),
	CONSTRAINT "traitements_produit_rattache" CHECK ("traitements"."ephy_produit_id" IS NOT NULL OR "traitements"."produit_local_id" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "unites_dose" (
	"code" text PRIMARY KEY NOT NULL,
	"libelle" text NOT NULL,
	"source" text DEFAULT 'ephy' NOT NULL,
	CONSTRAINT "unites_dose_source" CHECK ("unites_dose"."source" IN ('ephy', 'manuel'))
);
--> statement-breakpoint
CREATE TABLE "utilisateurs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" "citext" NOT NULL,
	"mot_de_passe_hash" text NOT NULL,
	"email_verifie_le" timestamp with time zone,
	"nom_affiche" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	"supprime_le" timestamp with time zone,
	CONSTRAINT "utilisateurs_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "abonnements" ADD CONSTRAINT "abonnements_exploitation_id_exploitations_id_fk" FOREIGN KEY ("exploitation_id") REFERENCES "public"."exploitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appareils" ADD CONSTRAINT "appareils_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conflits_sync" ADD CONSTRAINT "conflits_sync_exploitation_id_exploitations_id_fk" FOREIGN KEY ("exploitation_id") REFERENCES "public"."exploitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conflits_sync" ADD CONSTRAINT "conflits_sync_revision_perdante_id_revisions_id_fk" FOREIGN KEY ("revision_perdante_id") REFERENCES "public"."revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ephy_noms_alternatifs" ADD CONSTRAINT "ephy_noms_alternatifs_produit_id_ephy_produits_id_fk" FOREIGN KEY ("produit_id") REFERENCES "public"."ephy_produits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ephy_usages" ADD CONSTRAINT "ephy_usages_produit_id_ephy_produits_id_fk" FOREIGN KEY ("produit_id") REFERENCES "public"."ephy_produits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ephy_usages" ADD CONSTRAINT "ephy_usages_dose_unite_unites_dose_code_fk" FOREIGN KEY ("dose_unite") REFERENCES "public"."unites_dose"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exports_generes" ADD CONSTRAINT "exports_generes_exploitation_id_exploitations_id_fk" FOREIGN KEY ("exploitation_id") REFERENCES "public"."exploitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exports_generes" ADD CONSTRAINT "exports_generes_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exports_generes" ADD CONSTRAINT "exports_generes_format_fk" FOREIGN KEY ("format_code","format_version") REFERENCES "public"."formats_export"("code","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_exploitation_id_exploitations_id_fk" FOREIGN KEY ("exploitation_id") REFERENCES "public"."exploitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invite_par_utilisateurs_id_fk" FOREIGN KEY ("invite_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jetons_action" ADD CONSTRAINT "jetons_action_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membres_exploitation" ADD CONSTRAINT "membres_exploitation_exploitation_id_exploitations_id_fk" FOREIGN KEY ("exploitation_id") REFERENCES "public"."exploitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membres_exploitation" ADD CONSTRAINT "membres_exploitation_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parcelles" ADD CONSTRAINT "parcelles_exploitation_id_exploitations_id_fk" FOREIGN KEY ("exploitation_id") REFERENCES "public"."exploitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parcelles" ADD CONSTRAINT "parcelles_modifie_par_utilisateurs_id_fk" FOREIGN KEY ("modifie_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parcelles" ADD CONSTRAINT "parcelles_appareil_id_appareils_id_fk" FOREIGN KEY ("appareil_id") REFERENCES "public"."appareils"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parcelles" ADD CONSTRAINT "parcelles_supprime_par_utilisateurs_id_fk" FOREIGN KEY ("supprime_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produits_locaux" ADD CONSTRAINT "produits_locaux_exploitation_id_exploitations_id_fk" FOREIGN KEY ("exploitation_id") REFERENCES "public"."exploitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produits_locaux" ADD CONSTRAINT "produits_locaux_ephy_produit_id_ephy_produits_id_fk" FOREIGN KEY ("ephy_produit_id") REFERENCES "public"."ephy_produits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produits_locaux" ADD CONSTRAINT "produits_locaux_modifie_par_utilisateurs_id_fk" FOREIGN KEY ("modifie_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produits_locaux" ADD CONSTRAINT "produits_locaux_appareil_id_appareils_id_fk" FOREIGN KEY ("appareil_id") REFERENCES "public"."appareils"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produits_locaux" ADD CONSTRAINT "produits_locaux_supprime_par_utilisateurs_id_fk" FOREIGN KEY ("supprime_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisions" ADD CONSTRAINT "revisions_exploitation_id_exploitations_id_fk" FOREIGN KEY ("exploitation_id") REFERENCES "public"."exploitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisions" ADD CONSTRAINT "revisions_auteur_id_utilisateurs_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_appareil_id_appareils_id_fk" FOREIGN KEY ("appareil_id") REFERENCES "public"."appareils"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sync_lots" ADD CONSTRAINT "sync_lots_appareil_id_appareils_id_fk" FOREIGN KEY ("appareil_id") REFERENCES "public"."appareils"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sync_lots" ADD CONSTRAINT "sync_lots_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sync_operations" ADD CONSTRAINT "sync_operations_lot_id_sync_lots_id_fk" FOREIGN KEY ("lot_id") REFERENCES "public"."sync_lots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_exploitation_id_exploitations_id_fk" FOREIGN KEY ("exploitation_id") REFERENCES "public"."exploitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_parcelle_id_parcelles_id_fk" FOREIGN KEY ("parcelle_id") REFERENCES "public"."parcelles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_campagne_id_campagnes_id_fk" FOREIGN KEY ("campagne_id") REFERENCES "public"."campagnes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_ephy_produit_id_ephy_produits_id_fk" FOREIGN KEY ("ephy_produit_id") REFERENCES "public"."ephy_produits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_produit_local_id_produits_locaux_id_fk" FOREIGN KEY ("produit_local_id") REFERENCES "public"."produits_locaux"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_dose_unite_unites_dose_code_fk" FOREIGN KEY ("dose_unite") REFERENCES "public"."unites_dose"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_ephy_usage_id_ephy_usages_id_fk" FOREIGN KEY ("ephy_usage_id") REFERENCES "public"."ephy_usages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_auteur_id_utilisateurs_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_modifie_par_utilisateurs_id_fk" FOREIGN KEY ("modifie_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_appareil_id_appareils_id_fk" FOREIGN KEY ("appareil_id") REFERENCES "public"."appareils"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traitements" ADD CONSTRAINT "traitements_supprime_par_utilisateurs_id_fk" FOREIGN KEY ("supprime_par") REFERENCES "public"."utilisateurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "abonnements_un_seul_vivant" ON "abonnements" USING btree ("exploitation_id") WHERE "abonnements"."statut" IN ('actif', 'en_grace', 'resiliation_programmee');--> statement-breakpoint
CREATE INDEX "conflits_a_signaler" ON "conflits_sync" USING btree ("exploitation_id","entite_id") WHERE "conflits_sync"."consulte_le" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "ephy_noms_alt_unique" ON "ephy_noms_alternatifs" USING btree ("produit_id","nom");--> statement-breakpoint
CREATE UNIQUE INDEX "ephy_usages_produit_usage" ON "ephy_usages" USING btree ("produit_id","identifiant_usage");--> statement-breakpoint
CREATE INDEX "ephy_usages_produit" ON "ephy_usages" USING btree ("produit_id");--> statement-breakpoint
CREATE INDEX "exports_par_exploitation" ON "exports_generes" USING btree ("exploitation_id","genere_le" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "invitations_une_active" ON "invitations" USING btree ("exploitation_id","email") WHERE "invitations"."statut" = 'envoyee';--> statement-breakpoint
CREATE INDEX "membres_par_utilisateur" ON "membres_exploitation" USING btree ("utilisateur_id");--> statement-breakpoint
CREATE INDEX "parcelles_par_exploitation" ON "parcelles" USING btree ("exploitation_id") WHERE "parcelles"."supprime_le" IS NULL;--> statement-breakpoint
CREATE INDEX "produits_locaux_a_rapprocher" ON "produits_locaux" USING btree ("amm_saisi") WHERE "produits_locaux"."statut_rapprochement" = 'en_attente' AND "produits_locaux"."amm_saisi" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "revisions_entite_version" ON "revisions" USING btree ("entite_type","entite_id","version");--> statement-breakpoint
CREATE INDEX "revisions_par_entite" ON "revisions" USING btree ("entite_type","entite_id","version" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "sessions_par_utilisateur" ON "sessions" USING btree ("utilisateur_id") WHERE "sessions"."revoquee_le" IS NULL;--> statement-breakpoint
CREATE INDEX "sync_lots_par_appareil" ON "sync_lots" USING btree ("appareil_id","recu_le" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "sync_operations_par_entite" ON "sync_operations" USING btree ("entite_type","entite_id","recu_le" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "traitements_registre" ON "traitements" USING btree ("exploitation_id","date_traitement" DESC NULLS LAST,"heure_traitement" DESC NULLS LAST) WHERE "traitements"."supprime_le" IS NULL;--> statement-breakpoint
CREATE INDEX "traitements_par_parcelle" ON "traitements" USING btree ("parcelle_id","date_traitement" DESC NULLS LAST) WHERE "traitements"."supprime_le" IS NULL;--> statement-breakpoint
CREATE INDEX "traitements_par_campagne" ON "traitements" USING btree ("exploitation_id","campagne_id") WHERE "traitements"."supprime_le" IS NULL;--> statement-breakpoint
CREATE INDEX "traitements_par_produit" ON "traitements" USING btree ("exploitation_id","ephy_produit_id","date_traitement" DESC NULLS LAST) WHERE "traitements"."supprime_le" IS NULL;--> statement-breakpoint
CREATE INDEX "traitements_par_groupe" ON "traitements" USING btree ("groupe_saisie_id");