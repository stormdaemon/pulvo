CREATE TABLE "ephy_produits_populaires" (
	"amm" text PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"note" text,
	"ordre" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads_magnet" (
	"email" "citext" PRIMARY KEY NOT NULL,
	"created_le" timestamp with time zone DEFAULT now() NOT NULL,
	"source" text
);
--> statement-breakpoint
-- ---------------------------------------------------------------------------
-- Droits du rôle applicatif (les grants de 0002 ne couvrent que les tables
-- existantes à l'époque). Référentiel en lecture seule ; lead magnet en
-- écriture seule côté métier (SELECT utile au suivi d'exploitation).
-- ---------------------------------------------------------------------------
GRANT SELECT ON ephy_produits_populaires TO pulvo_app;--> statement-breakpoint
GRANT SELECT, INSERT ON leads_magnet TO pulvo_app;--> statement-breakpoint
-- ---------------------------------------------------------------------------
-- Seed : produits phytosanitaires parmi les plus utilisés en France,
-- vérifiés AUTORISE (gamme « Professionnel ») dans le catalogue E-Phy
-- ANSES du 28/07/2026. Vigne d'abord (cœur de cible), puis grandes
-- cultures, maïs/betterave/pomme de terre. Produits retirés connus exclus
-- (mancozebe, dimétomorphe, S-métolachlore, métribuzine, acétamipride,
-- spirotetramat, sulfoxaflor : plus aucun produit autorisé au 28/07/2026).
-- ---------------------------------------------------------------------------
INSERT INTO ephy_produits_populaires (amm, nom, note, ordre) VALUES
  ('9500452', 'BOUILLIE BORDELAISE RSR DISPERSS', 'Bouillie bordelaise (cuivre) — mildiou, toutes cultures', 1),
  ('2000517', 'CHAMP FLO AMPLI', 'Hydroxyde de cuivre — mildiou vigne', 2),
  ('2090119', 'CUPROXAT SC', 'Cuivre tribasique — mildiou, arboriculture', 3),
  ('2000018', 'THIOVIT JET MICROBILLES', 'Soufre — oïdium vigne', 4),
  ('9200214', 'KUMULUS DF', 'Soufre mouillable — oïdium, toutes cultures', 5),
  ('9800245', 'MICROTHIOL SPECIAL DISPERSS', 'Soufre mouillable — oïdium', 6),
  ('9300143', 'FOLPAN 80 WDG', 'Folpel — mildiou vigne', 7),
  ('2180894', 'CURAME 25WG', 'Cymoxanil + cuivre — mildiou', 8),
  ('2120067', 'CYMBAL 45', 'Cymoxanil — mildiou vigne et pomme de terre', 9),
  ('2080098', 'REVUS', 'Mandipropamide — mildiou vigne', 10),
  ('2250421', 'ZORVEC VINABEL', 'Oxathiapiproline + zoxamide — mildiou vigne', 11),
  ('2090136', 'INFINITO', 'Fluopicolide + propamocarbe — mildiou', 12),
  ('2010398', 'PANDERO GOLD', 'Folpel + métalaxyl-M — mildiou vigne', 13),
  ('9600025', 'ALIETTE FLASH', 'Fosétyl-Al — mildiou', 14),
  ('2100059', 'PERTINAN', 'Phosphonates de potassium — mildiou vigne', 15),
  ('9800420', 'PROSPER', 'Spiroxamine — oïdium vigne', 16),
  ('2100056', 'INPUT', 'Spiroxamine + prothioconazole — oïdium', 17),
  ('9700214', 'STROBY DF', 'Krésoxime-méthyle — oïdium vigne', 18),
  ('2060050', 'VIVANDO', 'Métrafénone — oïdium vigne', 19),
  ('9800244', 'TELDOR', 'Fenhexamide — botrytis vigne', 20),
  ('9200159', 'SCALA', 'Pyriméthanil — botrytis', 21),
  ('9500568', 'SWITCH', 'Cyprodinil + fludioxonil — botrytis', 22),
  ('2010513', 'DIPEL DF', 'Bacillus thuringiensis — vers de la grappe, utilisable en bio', 23),
  ('2180404', 'SERENADE ASO', 'Bacillus amyloliquefaciens — biocontrôle, utilisable en bio', 24),
  ('2220443', 'ROUNDUP DYNAMIC', 'Glyphosate — interculture, défanage', 25),
  ('8700462', 'DEFI', 'Prosulfocarbe — vulpin et ray-grass blé/orge', 26),
  ('2150125', 'DIFLANIL SD', 'Diflufénican — désherbage céréales', 27),
  ('2010239', 'STARANE GOLD', 'Fluroxypyr + florasulame — dicotylées céréales', 28),
  ('2140002', 'SARACEN', 'Florasulame — dicotylées céréales', 29),
  ('2100138', 'AXIAL PRATIC', 'Pinoxaden — graminées blé/orge', 30),
  ('9400336', 'TYRAN', 'Chlorméquat — anti-verse blé', 31),
  ('9100046', 'MODDUS', 'Trinéxapac — anti-verse céréales et colza', 32),
  ('2100057', 'MADISON', 'Prothioconazole + trifloxystrobine — septoriose blé', 33),
  ('2160959', 'ELATUS ERA', 'Prothioconazole + benzovindiflupyr — septoriose', 34),
  ('2150279', 'RIZA', 'Tébuconazole — rouilles blé et colza', 35),
  ('9800336', 'KARATE AVEC TECHNOLOGIE ZEON', 'Lambda-cyhalothrine — insecticide céréales et colza', 36),
  ('8900564', 'MAVRIK FLO', 'Tau-fluvalinate — méligèthe du colza', 37),
  ('2100121', 'CORAGEN', 'Chlorantraniliprole — pyrale du maïs', 38),
  ('9900047', 'CALLISTO', 'Mésotrione — désherbage maïs', 39),
  ('2140159', 'MILAGRO 240', 'Nicosulfuron — graminées maïs', 40),
  ('9800098', 'GOLTIX 90 ULTRADISPERSIBLE', 'Métamitrone — désherbage betterave', 41),
  ('2090017', 'NANDO', 'Fluaziname — mildiou pomme de terre', 42)
ON CONFLICT (amm) DO NOTHING;
