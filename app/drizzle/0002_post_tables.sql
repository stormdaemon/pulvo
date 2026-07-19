-- ===========================================================================
-- Migration post-tables : index trigramme, trigger campagne, rôles, RLS, seeds
-- (doc 04 § 2.4, 4.3, 10, 13)
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Index trigramme (recherche produit tolérante, E-10)
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS ephy_produits_nom_trgm
  ON ephy_produits USING gin (f_sans_accent(lower(nom_commercial)) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS ephy_noms_alt_trgm
  ON ephy_noms_alternatifs USING gin (f_sans_accent(lower(nom)) gin_trgm_ops);--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Trigger : campagne_id dérivé de date_traitement (doc 04 § 4.3)
-- STRICT : une date hors campagne fait échouer l'insertion (comportement voulu).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION maj_campagne_traitement() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  SELECT c.id INTO STRICT NEW.campagne_id
  FROM campagnes c
  WHERE NEW.date_traitement BETWEEN c.date_debut AND c.date_fin;
  RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER traitements_campagne
  BEFORE INSERT OR UPDATE OF date_traitement ON traitements
  FOR EACH ROW EXECUTE FUNCTION maj_campagne_traitement();--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Rôle applicatif pulvo_app : SELECT/INSERT/UPDATE, JAMAIS DELETE (doc 04 § 10, 13)
-- Le mot de passe est un placeholder de dev : à changer en production
-- (ALTER ROLE pulvo_app PASSWORD '...' — voir guide de déploiement).
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pulvo_app') THEN
    CREATE ROLE pulvo_app LOGIN PASSWORD 'pulvo_app_dev';
  END IF;
END $$;--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO pulvo_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO pulvo_app;--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO pulvo_app;--> statement-breakpoint
-- Les référentiels sont en lecture seule pour l'application.
REVOKE INSERT, UPDATE ON campagnes, cultures_reference, ephy_produits,
  ephy_noms_alternatifs, ephy_usages, ephy_synchronisations, formats_export
  FROM pulvo_app;--> statement-breakpoint
-- L'application peut référencer des unités inédites saisies manuellement.
GRANT INSERT ON unites_dose TO pulvo_app;--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- RLS : isolation tenant forcée (doc 04 § 13.2)
-- Politique : exploitation_id = current_setting('app.exploitation_id', true)
-- (variante tolérante : setting absent → NULL → aucune ligne, pas d'erreur)
-- ---------------------------------------------------------------------------
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['parcelles', 'produits_locaux', 'traitements', 'revisions',
                           'conflits_sync', 'exports_generes', 'abonnements',
                           'invitations', 'membres_exploitation']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY isolation_tenant ON %I
         USING (exploitation_id = NULLIF(current_setting(''app.exploitation_id'', true), '''')::uuid)',
      t);
  END LOOP;
END $$;--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Seeds : campagnes, unités de dose, formats d'export, cultures de référence
-- ---------------------------------------------------------------------------
INSERT INTO campagnes (id, code, date_debut, date_fin) VALUES
  (2024, '2024-2025', '2024-09-01', '2025-08-31'),
  (2025, '2025-2026', '2025-09-01', '2026-08-31'),
  (2026, '2026-2027', '2026-09-01', '2027-08-31'),
  (2027, '2027-2028', '2027-09-01', '2028-08-31')
ON CONFLICT (id) DO NOTHING;--> statement-breakpoint

INSERT INTO unites_dose (code, libelle, source) VALUES
  ('l_ha',  'L/ha',  'ephy'),
  ('kg_ha', 'kg/ha', 'ephy'),
  ('g_ha',  'g/ha',  'ephy'),
  ('ml_ha', 'mL/ha', 'ephy'),
  ('l_hl',  'L/hL',  'ephy'),
  ('kg_hl', 'kg/hL', 'ephy'),
  ('g_hl',  'g/hL',  'ephy'),
  ('ml_hl', 'mL/hL', 'ephy')
ON CONFLICT (code) DO NOTHING;--> statement-breakpoint

INSERT INTO formats_export (code, version, libelle, description) VALUES
  ('registre_csv',  1, 'Registre CSV (arrêté du 24/12/2025)',
   'CSV structuré : une ligne par traitement et par parcelle, mentions de l''arrêté du 24 décembre 2025.'),
  ('registre_xml',  1, 'Registre XML (arrêté du 24/12/2025)',
   'XML structuré équivalent au registre CSV, mentions de l''arrêté du 24 décembre 2025.'),
  ('registre_pdf',  1, 'Registre PDF (présentation lisible)',
   'Présentation lisible du registre — mêmes données que le CSV v1.'),
  ('integral_json', 1, 'Export intégral JSON (anti-lock-in)',
   'Toutes les données du compte, y compris l''historique des modifications. Schéma documenté publiquement.'),
  ('integral_csv',  1, 'Export intégral CSV',
   'Toutes les données du compte en fichiers CSV.')
ON CONFLICT (code, version) DO NOTHING;--> statement-breakpoint

INSERT INTO cultures_reference (libelle, production_principale) VALUES
  ('Vigne', 'viticulture'),
  ('Blé tendre d''hiver', 'grandes_cultures'),
  ('Blé dur', 'grandes_cultures'),
  ('Orge d''hiver', 'grandes_cultures'),
  ('Maïs grain', 'grandes_cultures'),
  ('Colza d''hiver', 'grandes_cultures'),
  ('Tournesol', 'grandes_cultures'),
  ('Tomate', 'maraichage'),
  ('Salade', 'maraichage'),
  ('Carotte', 'maraichage'),
  ('Pomme de terre', 'maraichage'),
  ('Pommier', 'arboriculture'),
  ('Poirier', 'arboriculture'),
  ('Prunier', 'arboriculture')
ON CONFLICT (libelle) DO NOTHING;
