CREATE TABLE "newsletter_envois" (
	"utilisateur_id" uuid NOT NULL,
	"semaine" text NOT NULL,
	"envoye_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "newsletter_envois_utilisateur_id_semaine_pk" PRIMARY KEY("utilisateur_id","semaine")
);
--> statement-breakpoint
ALTER TABLE "utilisateurs" ADD COLUMN "newsletter_desabonne_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "newsletter_envois" ADD CONSTRAINT "newsletter_envois_utilisateur_id_utilisateurs_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- ---------------------------------------------------------------------------
-- Droits du rôle applicatif : nouvelle table (le job y insère), nouvelle
-- colonne (lue pour la sélection des abonnés, écrite au désabonnement).
-- ---------------------------------------------------------------------------
GRANT SELECT, INSERT ON newsletter_envois TO pulvo_app;--> statement-breakpoint
GRANT SELECT (newsletter_desabonne_le) ON utilisateurs TO pulvo_app;