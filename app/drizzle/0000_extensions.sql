-- Extensions requises (doc 04 § 1.3) — AVANT la création des tables (citext).
CREATE EXTENSION IF NOT EXISTS pgcrypto;--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS citext;--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS unaccent;--> statement-breakpoint
-- unaccent() n'est pas IMMUTABLE ; enveloppe indexable pour les index trigramme.
CREATE OR REPLACE FUNCTION f_sans_accent(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE
  RETURN unaccent('unaccent', $1);
