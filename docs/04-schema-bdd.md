# Pulvo — Schéma de base de données

> **Document 04 — Modèle relationnel complet, stratégie de synchronisation offline, versionnement de l'export réglementaire, isolation multi-tenant.**
> Version 1.0 — 16 juillet 2026. S'appuie sur `01-concept.md` (périmètre, pricing, risques R1/R5/R8) et `03-parcours-utilisateurs.md` (écrans E-01 à E-26). Cadre réglementaire : règlement d'exécution (UE) 2023/564 précisé par l'**arrêté du 24 décembre 2025** (mentions obligatoires dont SIRET et caractère « agriculture biologique », période transitoire 2027-2029 — sources dans `02-seo.md` § 1). Cible : **PostgreSQL** sur un VPS unique, développeur solo.

---

## 1. Choix fondamentaux

### 1.1 Pourquoi PostgreSQL

- **Intégrité transactionnelle** : un registre légal exige des écritures atomiques (un lot de synchronisation = une transaction, voir § 11). SQLite serveur ou un document store ne donnent pas les mêmes garanties de contraintes déclaratives (FK, CHECK, index partiels uniques).
- **JSONB** : les instantanés de révisions, les charges utiles de synchronisation et les événements Stripe sont naturellement semi-structurés ; PostgreSQL les indexe et les requête sans table par variante.
- **`pg_trgm` + `unaccent`** : la recherche produit tolérante (E-10 : insensible aux accents, à la casse, une faute de frappe) est native, sans moteur de recherche externe à opérer.
- **RLS (Row Level Security)** : isolation multi-tenant en profondeur sans multiplier les bases (voir § 13).
- **Coût opérationnel** : une seule instance, sauvegardes `pg_dump` + WAL archivés, monitoring trivial — compatible avec la contrainte « < 100 €/mois, développeur solo » (R6).

Aucun argument ne justifie une autre cible : pas de volumétrie extrême (1 000 exploitations × ~200 traitements/an = ordres de grandeur dérisoires pour PostgreSQL), pas de besoin géospatial (anti-périmètre SIG), pas d'équipe à spécialiser.

### 1.2 Convention de nommage : français sans accents

Le nommage des tables et colonnes est en **français, `snake_case`, sans accents ni majuscules** (`traitements`, `numero_amm`, `modifie_le_client`).

Justification : le domaine est intrinsèquement français et réglementaire — « AMM », « îlot PAC », « campagne », « DAR » n'ont pas de traduction anglaise non ambiguë. Traduire (`treatment`, `plot`, `withdrawal_date`…) créerait une double terminologie entre les documents produit (01 à 03, en français), l'interface (française, « zéro anglais » — principe E-0.2), les exports réglementaires (français) et le code. Le coût d'un nommage français est nul pour un développeur solo francophone ; le coût d'une double terminologie est permanent. Exceptions assumées : les identifiants techniques universels (`id`, `version`, `jsonb`) et les identifiants imposés par des tiers (`stripe_customer_id`, `user_agent`).

### 1.3 Extensions requises

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS citext;     -- e-mails uniques insensibles à la casse
CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- recherche produit tolérante (E-10)
CREATE EXTENSION IF NOT EXISTS unaccent;   -- recherche insensible aux accents (E-10)

-- unaccent() n'est pas IMMUTABLE ; enveloppe indexable :
CREATE FUNCTION f_sans_accent(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE
  RETURN unaccent('unaccent', $1);
```

### 1.4 Principes transversaux du schéma

1. **Soft delete systématique** sur toute donnée métier : colonne `supprime_le timestamptz` (+ `supprime_par`). Une « suppression » utilisateur est un masquage tracé (principe E-0.2 § 6). La **seule suppression physique** est la purge RGPD (E-26), réalisée par `DELETE` réel en cascade depuis `exploitations` / `utilisateurs` (§ 10).
2. **Identifiants `uuid` partout**. Pour les entités créables hors ligne (`parcelles`, `traitements`, `produits_locaux`, `exports_generes`, `appareils`, lots et opérations de synchro), l'UUID est **généré côté client** (UUIDv4) : c'est la clé de l'idempotence (R8). Pour les entités créées côté serveur, `DEFAULT gen_random_uuid()`.
3. **Instantané réglementaire** : une ligne de traitement embarque en dur (`produit_nom`, `numero_amm`, `culture`, `usage_libelle`, dose, unité) ce qui a été enregistré, indépendamment des évolutions ultérieures d'E-Phy ou du parcellaire. Le registre décrit **ce qui a été fait**, pas l'état courant des référentiels. Les FK vers E-Phy servent à l'enrichissement (DAR, alertes de retrait), jamais de source de vérité rétroactive.
4. **Bloc de colonnes de synchronisation** (défini une fois ici, répété sur chaque table synchronisée — voir § 11 pour la sémantique) :

```sql
-- Bloc « sync » : parcelles, produits_locaux, traitements
cree_le_client    timestamptz NOT NULL,             -- horloge de l'appareil à la création
modifie_le_client timestamptz NOT NULL,             -- horloge de l'appareil à la dernière écriture (base du LWW)
recu_le           timestamptz NOT NULL DEFAULT now(), -- horloge serveur à la réception
modifie_par       uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
appareil_id       uuid REFERENCES appareils(id) ON DELETE SET NULL,
version           integer NOT NULL DEFAULT 1,       -- compteur d'écritures acceptées (détection de concurrence)
supprime_le       timestamptz,                      -- soft delete
supprime_par      uuid REFERENCES utilisateurs(id) ON DELETE SET NULL
```

5. **Horodatage légal en heure locale** : la date et l'heure d'un traitement sont stockées en `date` + `time` **locales** (`date_traitement`, `heure_traitement`), pas en `timestamptz`. Un registre est un document légal ancré dans le temps civil français : « traité le 12 mai à 6 h 41 » ne doit jamais glisser au 11 mai 22 h 41 selon le fuseau d'un serveur ou d'un lecteur. Les horodatages **techniques** (synchro, audit) sont eux en `timestamptz`, comparables entre appareils et serveur.

### 1.5 Vue d'ensemble des 26 tables

| Domaine | Tables |
|---|---|
| Référentiels globaux (non tenant) | `campagnes`, `cultures_reference`, `unites_dose`, `ephy_produits`, `ephy_noms_alternatifs`, `ephy_usages`, `ephy_synchronisations`, `formats_export` |
| Comptes et accès | `utilisateurs`, `exploitations`, `membres_exploitation`, `invitations`, `sessions`, `jetons_action`, `appareils` |
| Registre (cœur, tenant) | `parcelles`, `produits_locaux`, `traitements`, `revisions`, `conflits_sync` |
| Synchronisation | `sync_lots`, `sync_operations` |
| Abonnement | `abonnements`, `stripe_evenements` |
| Exports | `exports_generes` |
| RGPD | `suppressions_rgpd` |

---

## 2. Référentiels globaux

Ces tables ne portent pas de `exploitation_id` : elles sont partagées entre tous les tenants, en lecture seule pour l'application cliente, alimentées par le serveur.

### 2.1 `campagnes`

```sql
CREATE TABLE campagnes (
  id          smallint PRIMARY KEY,   -- année de début : 2026 pour « 2026-2027 »
  code        text NOT NULL UNIQUE,   -- '2026-2027' (libellé affiché, E-15)
  date_debut  date NOT NULL,          -- 1er septembre N
  date_fin    date NOT NULL,          -- 31 août N+1
  CHECK (date_fin > date_debut)
);
```

**Justification.**
- La « campagne » structure trois écrans (E-08 en-tête, E-15 filtre par défaut, E-16 période « Campagne en cours ») et **le verrou de lecture du tier gratuit** (« historique campagne courante »). En faire une table plutôt qu'un calcul à la volée fige la définition (1er septembre → 31 août, convention campagne culturale/PAC) et permet de l'ajuster sans redéployer (si une filière exigeait d'autres bornes, on ajouterait une colonne de variante — pas en V1).
- `id = année de début` : lisible dans les requêtes et les exports, trivialement dérivable d'une date.
- Table minuscule (une ligne par an) : aucun index nécessaire au-delà des clés.

### 2.2 `cultures_reference`

```sql
CREATE TABLE cultures_reference (
  id                     smallserial PRIMARY KEY,
  libelle                text NOT NULL UNIQUE,       -- 'Vigne', 'Blé tendre d'hiver'…
  production_principale  text NOT NULL               -- pré-tri E-04/E-05
);
```

**Justification.** Sert uniquement aux **suggestions** de l'écran E-05 (liste pré-triée selon la production principale de l'exploitation). La culture d'une parcelle reste un `text` libre (E-05 : « toute valeur libre est acceptée ») — pas de FK depuis `parcelles.culture`, car forcer un référentiel fermé contredirait le parcours. Le rapprochement avec les cultures E-Phy est un problème d'affichage (proposition d'usage), pas d'intégrité.

### 2.3 `unites_dose`

```sql
CREATE TABLE unites_dose (
  code     text PRIMARY KEY,                 -- 'l_ha', 'kg_ha', 'g_hl', 'l_hl', 'kg_hl', …
  libelle  text NOT NULL,                    -- 'L/ha', 'kg/ha', 'g/hL'…
  source   text NOT NULL DEFAULT 'ephy'
           CHECK (source IN ('ephy', 'manuel'))
);
```

**Justification — le cas vicieux des unités.**
- Les doses E-Phy s'expriment dans des unités hétérogènes : par surface (L/ha, kg/ha, g/ha) mais aussi **par volume de bouillie** (g/hL, L/hL — courant en viticulture et arboriculture). **Aucune conversion n'est jamais faite ni stockée** : convertir une dose /hL en /ha exige le volume de bouillie par hectare, donnée que Pulvo ne demande pas (anti-périmètre). Le registre enregistre la dose **telle qu'appliquée, dans son unité** — c'est exactement ce que demande le règlement.
- Table de référence plutôt que type `ENUM` ou `CHECK` en dur : la synchronisation E-Phy **insère automatiquement** toute unité inédite rencontrée dans les données ANSES (`source = 'ephy'`), sans migration de schéma. Une unité saisie librement avec un produit manuel est insérée avec `source = 'manuel'`.
- L'UI verrouille l'unité sur celle du produit (E-09 § 2) ; la base, elle, accepte toute unité référencée : le verrou est ergonomique, pas d'intégrité.

### 2.4 `ephy_produits` — miroir E-Phy (produits)

```sql
CREATE TABLE ephy_produits (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_amm         text NOT NULL UNIQUE,       -- 7 chiffres, conservés en text (zéros de tête)
  nom_commercial     text NOT NULL,
  titulaire          text,                        -- détenteur de l'AMM
  type_produit       text,                        -- 'PPP', 'MFSC', 'produit mixte'…
  gamme_usage        text,                        -- 'Professionnel' / 'Amateur'
  etat_autorisation  text NOT NULL
                     CHECK (etat_autorisation IN ('autorise', 'retire')),
  date_retrait       date,                        -- affichée dans l'alerte E-09 (« retrait au 31/12/2026 »)
  cree_le            timestamptz NOT NULL DEFAULT now(),
  modifie_le         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ephy_produits_nom_trgm
  ON ephy_produits USING gin (f_sans_accent(lower(nom_commercial)) gin_trgm_ops);
```

**Justification.**
- `numero_amm` en `text` et non `integer` : les numéros AMM ont des zéros de tête significatifs et le format peut évoluer (permis de commerce parallèle, formats historiques). Un identifiant réglementaire n'est **jamais** un nombre, c'est un code.
- **Les produits retirés ne sont jamais supprimés ni masqués** : `etat_autorisation = 'retire'` + `date_retrait`. Le parcours l'exige deux fois : résultats de recherche « en fin de liste avec le marqueur “N'est plus autorisé” » (E-10) et alerte non bloquante à la sélection (E-09). Un traitement historique doit pouvoir pointer un produit retiré depuis dix ans : le miroir est **append-only** (insertion et mise à jour, jamais de `DELETE`).
- `id` interne distinct du `numero_amm` : si l'ANSES recyclait ou reformatait un numéro, les FK de l'historique ne bougent pas.
- Index trigramme sur le nom normalisé (minuscules, sans accents) : porte la recherche tolérante côté serveur (interface web). Côté mobile, la recherche s'exécute sur la réplique locale (IndexedDB) — même normalisation, implémentée dans le client.

### 2.5 `ephy_noms_alternatifs`

```sql
CREATE TABLE ephy_noms_alternatifs (
  id          bigserial PRIMARY KEY,
  produit_id  uuid NOT NULL REFERENCES ephy_produits(id) ON DELETE CASCADE,
  nom         text NOT NULL,
  UNIQUE (produit_id, nom)
);

CREATE INDEX ephy_noms_alt_trgm
  ON ephy_noms_alternatifs USING gin (f_sans_accent(lower(nom)) gin_trgm_ops);
```

**Justification.** E-Phy publie des **seconds noms commerciaux** (même AMM vendu sous plusieurs marques par des distributeurs différents). L'agriculteur cherche le nom **sur son bidon** : sans cette table, une part significative des recherches échouerait vers la saisie manuelle alors que le produit existe. `bigserial` suffit : table serveur, jamais créée hors ligne.

### 2.6 `ephy_usages`

```sql
CREATE TABLE ephy_usages (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  produit_id                  uuid NOT NULL REFERENCES ephy_produits(id) ON DELETE CASCADE,
  identifiant_usage           text NOT NULL,        -- identifiant du catalogue des usages
  libelle                     text NOT NULL,        -- 'Vigne * Mildiou(s)'
  culture                     text,                 -- libellé culture extrait, pour le pré-tri
  dose_retenue                numeric(12,5),        -- dose homologuée (affichage informatif E-09)
  dose_unite                  text REFERENCES unites_dose(code),
  delai_avant_recolte_jours   smallint,             -- DAR (affichage informatif E-06, § 3.3 concept)
  etat                        text NOT NULL CHECK (etat IN ('autorise', 'retire')),
  modifie_le                  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (produit_id, identifiant_usage)
);

CREATE INDEX ephy_usages_produit ON ephy_usages (produit_id);
```

**Justification.**
- Porte les trois données affichées à la saisie sans jamais bloquer : usage proposé selon la culture de la parcelle (E-06 § 5), dose homologuée « à titre informatif, sans jugement » (E-09), DAR (E-06). Toutes informatives — aucune contrainte du schéma ne valide un traitement contre son usage : Pulvo **enregistre, ne juge pas** (anti-périmètre conseil).
- `dose_retenue numeric(12,5)` : les doses homologuées descendent à des valeurs très fines (0,00625 kg/ha existe dans E-Phy). `numeric` obligatoire — jamais de flottant pour une donnée réglementaire.
- Append-only comme `ephy_produits`, pour les mêmes raisons.

### 2.7 `ephy_synchronisations` — journal du pipeline miroir

```sql
CREATE TABLE ephy_synchronisations (
  id              bigserial PRIMARY KEY,
  demarree_le     timestamptz NOT NULL DEFAULT now(),
  terminee_le     timestamptz,
  statut          text NOT NULL DEFAULT 'en_cours'
                  CHECK (statut IN ('en_cours', 'succes', 'echec', 'rejetee')),
  version_source  text,          -- version / date du jeu open data data.gouv.fr
  somme_controle  text,          -- SHA-256 du fichier source
  nb_produits     integer,
  nb_usages       integer,
  detail_erreur   text
);
```

**Justification.** Mitigation directe du risque R5 : la synchro serveur **valide le schéma source avant diffusion** ; un fichier ANSES malformé produit `statut = 'rejetee'` et la version précédente reste servie. `somme_controle` évite de retraiter un fichier inchangé. L'horodatage de la dernière synchro réussie alimente le message E-10 « Votre liste de produits date du 12 avril » et la ligne E-13 § 4.

---

## 3. Comptes, accès, appareils

### 3.1 `utilisateurs`

```sql
CREATE TABLE utilisateurs (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email              citext NOT NULL UNIQUE,
  mot_de_passe_hash  text NOT NULL,          -- argon2id (jamais de mot de passe en clair)
  email_verifie_le   timestamptz,            -- NULL = bandeau E-03 ; requis pour E-16 et E-19
  nom_affiche        text,                    -- 'Kevin' : E-14 nomme QUI a modifié
  cree_le            timestamptz NOT NULL DEFAULT now(),
  modifie_le         timestamptz NOT NULL DEFAULT now(),
  supprime_le        timestamptz              -- désactivation ; la purge RGPD est un DELETE réel
);
```

**Justification.**
- `citext` : `Jean.Dupont@Gmail.com` et `jean.dupont@gmail.com` sont le même compte — l'unicité insensible à la casse est portée par le type, pas par une discipline applicative fragile.
- `email_verifie_le` en timestamp et non booléen : gratuit et ça date l'événement (utile support et RGPD). La vérification **ne bloque pas l'onboarding** (E-03) ; l'application la contrôle uniquement avant export (E-16) et paiement (E-19).
- Mot de passe : « 8 caractères minimum » (E-02) est une règle applicative, pas une contrainte SQL — le serveur ne voit que le hash.
- `nom_affiche` nullable : l'inscription ne demande pas de nom (E-02, « tout ce qui peut attendre attend ») ; il est demandé à l'acceptation d'invitation et modifiable dans E-22. Repli d'affichage : partie locale de l'e-mail.

### 3.2 `exploitations` — la racine tenant

```sql
CREATE TABLE exploitations (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom                    text NOT NULL,
  siret                  text CHECK (siret ~ '^[0-9]{14}$'),
                                             -- mention obligatoire du registre (arrêté du 24/12/2025),
                                             -- collectée en différé : NULL jusqu'au premier export
  departement            text,               -- code INSEE ('16'), pré-tri des cultures (E-04)
  production_principale  text,               -- 'viticulture', 'grandes_cultures', 'maraichage',
                                             -- 'arboriculture', 'autre' (E-04)
  formule                text NOT NULL DEFAULT 'gratuit'
                         CHECK (formule IN ('gratuit', 'standard')),
  formule_expire_le      timestamptz,        -- fin de la période payée (NULL en gratuit)
  cree_le                timestamptz NOT NULL DEFAULT now(),
  modifie_le             timestamptz NOT NULL DEFAULT now(),
  supprime_le            timestamptz
);
```

**Justification.**
- **L'exploitation est le tenant** (§ 13) : toutes les données de registre y sont rattachées, pas à l'utilisateur — parce que le registre appartient à l'exploitation (Kevin saisit, Jean-Marc est responsable) et que le multi-utilisateur est dans la V1.
- **`siret` nullable, collecté en différé** : l'arrêté du 24 décembre 2025 fait du SIRET une mention obligatoire du registre exporté, mais l'onboarding n'en demande pas (E-04 : « soulagé qu'on ne lui demande ni SIRET, ni numéro PACAGE » — principe « tout ce qui peut attendre attend »). Le SIRET est demandé **au premier export du registre** (E-16), exactement comme la vérification d'e-mail : un seul champ, une seule fois, au moment où l'utilisateur en comprend l'utilité. `CHECK` de format (14 chiffres) mais **pas de validation externe** (pas d'appel à l'API SIRENE : zéro dépendance tierce, cohérent avec R5). Il vit sur l'exploitation — c'est l'identité légale de l'exploitation, pas de l'utilisateur ni de la parcelle.
- `formule` dénormalisée ici (et non déduite de `abonnements`) : c'est **l'état effectif** consulté à chaque requête de quota (3 parcelles), d'invitation (2e utilisateur) et de lecture (campagnes passées). La table `abonnements` est l'historique Stripe qui *pilote* cette colonne via webhooks ; les contrôles d'accès ne doivent pas dépendre d'une jointure sur un historique de facturation. Un seul écrivain : le gestionnaire d'événements Stripe + le job d'échéance.
- Création en ligne uniquement (l'onboarding suit l'inscription E-02 qui exige le réseau) : pas de bloc sync, `gen_random_uuid()` serveur.
- V1 : une exploitation par compte (E-04, « deux entités juridiques → second compte »). Le modèle N-N via `membres_exploitation` coûte zéro aujourd'hui et évite une migration douloureuse pour l'ETA multi-exploitations en V2 (personas, concept § 2.2).

### 3.3 `membres_exploitation`

```sql
CREATE TABLE membres_exploitation (
  exploitation_id  uuid NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  utilisateur_id   uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  role             text NOT NULL DEFAULT 'membre'
                   CHECK (role IN ('proprietaire', 'membre')),
  rejoint_le       timestamptz NOT NULL DEFAULT now(),
  retire_le        timestamptz,     -- soft : « les traitements qu'il a saisis restent » (E-22)
  PRIMARY KEY (exploitation_id, utilisateur_id)
);

CREATE INDEX membres_par_utilisateur ON membres_exploitation (utilisateur_id);
```

**Justification.**
- `role` malgré le principe « tous mêmes droits » (concept § 3.1) : les droits de **saisie** sont identiques, mais un seul membre porte l'abonnement, la résiliation (E-24) et la suppression du compte (E-26). Deux valeurs suffisent — pas de matrice de permissions (anti-périmètre).
- `retire_le` soft : le retrait d'un utilisateur (E-22) ou le downgrade (E-24, « les autres perdront l'accès ») coupe l'accès sans toucher au registre. La limite « 1 utilisateur en gratuit / 5 en Standard » est un contrôle applicatif au moment de l'invitation, pas une contrainte SQL (un downgrade ne doit pas violer une contrainte : il désactive des membres, il ne les supprime pas).

### 3.4 `invitations`

```sql
CREATE TABLE invitations (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exploitation_id  uuid NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  email            citext NOT NULL,
  invite_par       uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  jeton_hash       text NOT NULL UNIQUE,     -- on stocke le hash, jamais le jeton
  statut           text NOT NULL DEFAULT 'envoyee'
                   CHECK (statut IN ('envoyee', 'acceptee', 'revoquee', 'expiree')),
  expire_le        timestamptz NOT NULL,
  cree_le          timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX invitations_une_active
  ON invitations (exploitation_id, email) WHERE statut = 'envoyee';
```

**Justification.** Porte le parcours E-22 § 3 (« Kevin a été invité… dès qu'il aura accepté »). Le jeton est haché comme tout secret transitant par e-mail. L'index partiel unique interdit les doubles invitations en attente vers la même adresse — l'erreur classique du double clic.

### 3.5 `sessions`

```sql
CREATE TABLE sessions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id        uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  appareil_id           uuid REFERENCES appareils(id) ON DELETE SET NULL,
  jeton_hash            text NOT NULL UNIQUE,
  cree_le               timestamptz NOT NULL DEFAULT now(),
  derniere_activite_le  timestamptz NOT NULL DEFAULT now(),
  expire_le             timestamptz NOT NULL,
  revoquee_le           timestamptz
);

CREATE INDEX sessions_par_utilisateur ON sessions (utilisateur_id) WHERE revoquee_le IS NULL;
```

**Justification.**
- Sessions **en base** (et non JWT sans état) : la suppression RGPD exige la « déconnexion de tous les appareils » (E-26 § 3) et le changement d'e-mail exige une révocation possible sous 72 h (E-22) — deux besoins de révocation serveur immédiate qu'un JWT pur ne permet pas.
- Expiration **longue et glissante** (90 jours, prolongée à chaque synchro) : Jean-Marc ne doit jamais se retrouver déconnecté dans une vigne sans réseau, incapable de se reconnecter. Une session expirée ne bloque d'ailleurs **jamais la saisie locale** : elle bloque la synchro, qui attendra la reconnexion (les données restent dans IndexedDB, badge orange).

### 3.6 `jetons_action`

```sql
CREATE TABLE jetons_action (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id  uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  type            text NOT NULL CHECK (type IN (
                    'verification_email',      -- E-03 (48 h)
                    'reinitialisation_mdp',    -- E-02 sad path
                    'changement_email',        -- E-22 (confirmation nouvelle adresse)
                    'annulation_changement_email', -- E-22 (lien « si ce n'est pas vous », 72 h)
                    'suppression_compte'       -- E-26 (confirmation e-mail, 24 h)
                  )),
  jeton_hash      text NOT NULL UNIQUE,
  donnees         jsonb,                      -- ex. { "nouvel_email": "..." }
  expire_le       timestamptz NOT NULL,
  utilise_le      timestamptz,
  cree_le         timestamptz NOT NULL DEFAULT now()
);
```

**Justification.** Une seule table pour tous les jetons à usage unique transitant par e-mail : cinq parcours les exigent, tous avec la même mécanique (hash, expiration, usage unique). `utilise_le` rend le jeton non rejouable. Les durées de vie (48 h vérification, 24 h suppression) sont applicatives — figées dans le code, pas dans le schéma.

### 3.7 `appareils`

```sql
CREATE TABLE appareils (
  id                    uuid PRIMARY KEY,        -- généré CÔTÉ CLIENT à l'installation de la PWA
  utilisateur_id        uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  nom_usuel             text,                    -- 'Android — Chrome' (déduit du user agent)
  user_agent            text,
  derniere_synchro_le   timestamptz,
  version_ephy_locale   text,                    -- version de la réplique E-Phy embarquée
  cree_le               timestamptz NOT NULL DEFAULT now()
);
```

**Justification.**
- L'appareil est une entité de première classe du modèle de conflit : E-14 dit « modifié **depuis deux appareils** » — il faut savoir lequel. Chaque écriture synchronisée porte son `appareil_id`.
- `id` généré côté client (stocké dans IndexedDB) : l'appareil existe avant sa première synchro.
- `version_ephy_locale` et `derniere_synchro_le` : outillage support (« ouvrez Réglages, dites-moi ce qui est écrit », E-13) et détection des répliques anciennes (> 30 jours, message E-10).
- Sert aussi de **départ de la mesure d'horloge** : chaque lot de synchro compare l'horloge déclarée de l'appareil à `now()` serveur (§ 11.3).

---

## 4. Le registre : parcelles, produits locaux, traitements

### 4.1 `parcelles`

```sql
CREATE TABLE parcelles (
  id                  uuid PRIMARY KEY,           -- généré côté client (création offline possible)
  exploitation_id     uuid NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  nom                 text NOT NULL,              -- 'Les Fosses', 'Derrière le hangar'
  surface_ha          numeric(8,4) NOT NULL CHECK (surface_ha > 0),
  culture             text NOT NULL,              -- texte libre avec suggestions (E-05)
  reference_ilot_pac  text,                       -- facultatif (E-05)
  statut_bio          text NOT NULL DEFAULT 'conventionnel'
                      CHECK (statut_bio IN ('conventionnel', 'conversion', 'bio')),
                                                  -- mention AB de l'arrêté du 24/12/2025
  archivee_le         timestamptz,                -- archivage volontaire (E-22)
  verrouillee_le      timestamptz,                -- downgrade : hors des 3 parcelles retenues (E-24)

  -- bloc sync (§ 1.4)
  cree_le_client      timestamptz NOT NULL,
  modifie_le_client   timestamptz NOT NULL,
  recu_le             timestamptz NOT NULL DEFAULT now(),
  modifie_par         uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  appareil_id         uuid REFERENCES appareils(id) ON DELETE SET NULL,
  version             integer NOT NULL DEFAULT 1,
  supprime_le         timestamptz,
  supprime_par        uuid REFERENCES utilisateurs(id) ON DELETE SET NULL
);

CREATE INDEX parcelles_par_exploitation
  ON parcelles (exploitation_id) WHERE supprime_le IS NULL;
```

**Justification.**
- `surface_ha numeric(8,4)` : précision au m² (la planche de 200 m² de Sophie = `0.0200` ha), plafond 9 999,9999 ha. La saisie « 1,85 » avec virgule est convertie côté client. Le garde-fou « > 1 000 ha » (E-05) est applicatif et non bloquant après confirmation — donc pas de CHECK.
- **Pas de géométrie** : une parcelle est « une ligne de liste, pas un polygone » (E-05, anti-périmètre SIG). `reference_ilot_pac` en texte libre suffit réglementairement.
- **Trois états distincts, trois colonnes**, car ils se cumulent et n'ont pas la même sémantique :
  - `supprime_le` — masquage tracé (soft delete) ;
  - `archivee_le` — choix utilisateur, la parcelle sort des listes de saisie mais « n'efface aucun traitement » (E-22) ;
  - `verrouillee_le` — état imposé par le downgrade : parcelle « en lecture-cadenas, visible dans les listes, non modifiable » (E-24). Posé par le job d'échéance sur les parcelles non retenues parmi les 3 ; **remis à NULL au réabonnement** (E-21 : « redevient consultable immédiatement »). Un booléen calculé ne suffirait pas : il faut dater l'événement pour le support et le journal.
- **`statut_bio` au niveau parcelle — le niveau le plus juste.** L'arrêté du 24 décembre 2025 impose la mention du caractère « agriculture biologique » **de la production**. Le poser sur l'exploitation serait faux (les exploitations mixtes bio/conventionnel sont courantes, et toute conversion se fait parcelle par parcelle) ; le demander à chaque traitement serait une question de trop (E-09 : « toute question que l'appli lui pose est une question de trop »). Trois états et non un booléen : la **conversion** (2e/3e année) est un statut réel de la production, conduite en bio mais non encore certifiée — la réduire à oui/non serait une perte d'information ; c'est l'adaptateur d'export qui projette (`conversion` → « oui » ou mention dédiée selon ce que le format cible distingue, § 12). Valeur par défaut `conventionnel` : aucune question à l'onboarding, modifiable dans E-22 ; changement journalisé dans `revisions` comme toute écriture.
- **Le quota de 3 parcelles n'est pas une contrainte SQL** : impossible à exprimer proprement (contrainte d'agrégat), et surtout **faux fonctionnellement** — un compte downgradé peut posséder 20 parcelles dont 17 verrouillées. Le quota est contrôlé par l'application : à la création en ligne (mur E-18 avant insertion) et à la synchro (une création de 4e parcelle active saisie hors ligne avant downgrade est **rejetée** avec `code_rejet = 'quota_parcelles'` ; l'élément reste local, marqué « À vérifier » — sad path E-13).
- Index partiel `WHERE supprime_le IS NULL` : toutes les lectures applicatives excluent les lignes masquées ; l'index ne porte que le vivant.

### 4.2 `produits_locaux` — saisie manuelle et rapprochement différé

```sql
CREATE TABLE produits_locaux (
  id                    uuid PRIMARY KEY,          -- généré côté client
  exploitation_id       uuid NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  nom_saisi             text NOT NULL,             -- le nom tapé par l'utilisateur, conservé en alias
  amm_saisi             text,                      -- « facultatif mais recommandé » (E-10)
  statut_rapprochement  text NOT NULL DEFAULT 'en_attente'
                        CHECK (statut_rapprochement IN ('en_attente', 'rapproche', 'introuvable')),
  ephy_produit_id       uuid REFERENCES ephy_produits(id),
  rapproche_le          timestamptz,

  -- bloc sync (§ 1.4)
  cree_le_client        timestamptz NOT NULL,
  modifie_le_client     timestamptz NOT NULL,
  recu_le               timestamptz NOT NULL DEFAULT now(),
  modifie_par           uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  appareil_id           uuid REFERENCES appareils(id) ON DELETE SET NULL,
  version               integer NOT NULL DEFAULT 1,
  supprime_le           timestamptz,
  supprime_par          uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,

  CHECK ((statut_rapprochement = 'rapproche') = (ephy_produit_id IS NOT NULL))
);

CREATE INDEX produits_locaux_a_rapprocher
  ON produits_locaux (amm_saisi)
  WHERE statut_rapprochement = 'en_attente' AND amm_saisi IS NOT NULL;
```

**Justification — le sad path central d'E-10.**
- Quand le produit est introuvable dans E-Phy (nouveau produit pas encore répliqué, orthographe éloignée, biocontrôle), l'utilisateur crée un produit local — tenant-scopé, car « CUIVROL » saisi par Jean-Marc n'engage que son registre.
- **Rapprochement différé** : après chaque synchro E-Phy réussie, un job parcourt les produits `en_attente` porteurs d'un `amm_saisi` et tente la correspondance exacte sur `ephy_produits.numero_amm`. Trouvé → `statut = 'rapproche'`, `ephy_produit_id` posé, `rapproche_le` daté, révision journalisée (origine `'rapprochement'`) — « automatique et silencieux » (E-10). **`nom_saisi` n'est jamais écrasé** : c'est l'alias promis (« le nom saisi par l'utilisateur est conservé en alias ») et il est réaffiché dans les favoris.
- Le rapprochement **ne réécrit pas les traitements** : ils gardent leur instantané (`produit_nom`, `numero_amm`) et leur FK `produit_local_id` ; l'enrichissement E-Phy (DAR, retrait) devient simplement disponible par jointure transitve. Le registre reste ce qui a été saisi.
- `statut = 'introuvable'` : posé manuellement (support) après échec durable, pour sortir le produit de la file du job sans le supprimer.
- L'index partiel ne porte que la file d'attente du job : quasi vide en régime établi.

### 4.3 `traitements` — la table centrale

```sql
CREATE TABLE traitements (
  id                  uuid PRIMARY KEY,            -- généré côté client (R8 : idempotence)
  exploitation_id     uuid NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  parcelle_id         uuid NOT NULL REFERENCES parcelles(id),
  groupe_saisie_id    uuid,                        -- E-11 : une saisie multi-parcelles = un groupe
  campagne_id         smallint NOT NULL REFERENCES campagnes(id),

  -- produit : instantané réglementaire + rattachements d'enrichissement
  produit_nom         text NOT NULL,               -- nom au moment de la saisie (mention obligatoire)
  numero_amm          text,                        -- NULL possible : produit manuel sans AMM (E-10)
  ephy_produit_id     uuid REFERENCES ephy_produits(id),
  produit_local_id    uuid REFERENCES produits_locaux(id),

  -- dose : mention obligatoire, JAMAIS convertie (§ 2.3)
  dose_valeur         numeric(12,5) NOT NULL CHECK (dose_valeur > 0),
  dose_unite          text NOT NULL REFERENCES unites_dose(code),

  -- culture / usage : mention obligatoire
  culture             text NOT NULL,               -- instantané depuis la parcelle, modifiable
  ephy_usage_id       uuid REFERENCES ephy_usages(id),
  usage_libelle       text,                        -- instantané du libellé d'usage retenu

  -- caractère AB de la production : mention obligatoire (arrêté du 24/12/2025)
  statut_bio          text NOT NULL DEFAULT 'conventionnel'
                      CHECK (statut_bio IN ('conventionnel', 'conversion', 'bio')),
                                                   -- instantané depuis la parcelle AU MOMENT du traitement

  -- quand : temps civil local (§ 1.4 point 5)
  date_traitement     date NOT NULL,
  heure_traitement    time,                        -- « heure si possible » : auto si date = maintenant

  -- combien : surface OU volume (règlement : « surface ou volume traité »)
  surface_traitee_ha  numeric(8,4) CHECK (surface_traitee_ha > 0),
  volume_traite_l     numeric(12,3) CHECK (volume_traite_l > 0),

  commentaire         text,                        -- champ libre (le vent va ici, E-09)

  -- auteur : « trace de qui a saisi quoi » (concept § 3.1)
  auteur_id           uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  auteur_nom          text NOT NULL,               -- instantané, survit à la suppression du compte auteur

  -- bloc sync (§ 1.4)
  cree_le_client      timestamptz NOT NULL,
  modifie_le_client   timestamptz NOT NULL,
  recu_le             timestamptz NOT NULL DEFAULT now(),
  modifie_par         uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  appareil_id         uuid REFERENCES appareils(id) ON DELETE SET NULL,
  version             integer NOT NULL DEFAULT 1,
  supprime_le         timestamptz,
  supprime_par        uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,

  CHECK (surface_traitee_ha IS NOT NULL OR volume_traite_l IS NOT NULL),
  CHECK (ephy_produit_id IS NOT NULL OR produit_local_id IS NOT NULL)
);

-- L'écran d'accueil E-08 et la vue de contrôle E-15 : chronologie par exploitation
CREATE INDEX traitements_registre
  ON traitements (exploitation_id, date_traitement DESC, heure_traitement DESC)
  WHERE supprime_le IS NULL;

-- Filtre par parcelle (E-15 : « montrez-moi les traitements de telle parcelle »)
CREATE INDEX traitements_par_parcelle
  ON traitements (parcelle_id, date_traitement DESC)
  WHERE supprime_le IS NULL;

-- Filtre par campagne + verrou de lecture du tier gratuit (E-15)
CREATE INDEX traitements_par_campagne
  ON traitements (exploitation_id, campagne_id)
  WHERE supprime_le IS NULL;

-- Filtre par produit (E-15) et calcul des favoris (E-09 § 1)
CREATE INDEX traitements_par_produit
  ON traitements (exploitation_id, ephy_produit_id, date_traitement DESC)
  WHERE supprime_le IS NULL;

-- Retrouver les lignes sœurs d'une même saisie multi-parcelles
CREATE INDEX traitements_par_groupe ON traitements (groupe_saisie_id);
```

**Justification, colonne par colonne sensible.**

- **Une ligne par parcelle, un `groupe_saisie_id` par geste** (E-11) : « Pulvo crée une ligne de registre par parcelle (exigence réglementaire), mais l'utilisateur n'a fait qu'une saisie ». Le groupe permet d'afficher « CUPROFIX — 6 parcelles » en une ligne d'interface, d'alimenter « Dupliquer ce traitement », et de modifier en lot si l'utilisateur corrige la saisie mère. La surface pré-remplie est **répartie par ligne** (surface de chaque parcelle) ; si l'utilisateur corrige le total (traitement partiel), le client répartit au prorata avant écriture — la base ne stocke que des valeurs par ligne, jamais un total ambigu.
- **Instantané produit** (`produit_nom`, `numero_amm`) doublé des FK : toutes les mentions de l'arrêté du 24/12/2025 portées par un traitement (produit, AMM, dose, culture, date, surface, statut AB) vivent **dans la ligne**, jamais derrière une jointure — seul le SIRET, mention de niveau exploitation, est joint à l'export. Si l'ANSES renomme un produit, si un produit local est rapproché, si une parcelle est renommée : l'export d'un registre 2026 en 2029 restitue ce qui était vrai en 2026. Les FK ne servent qu'à l'enrichissement d'affichage (badge « retiré », DAR).
- Le `CHECK` produit garantit qu'une ligne est toujours reliée soit au miroir E-Phy, soit à un produit local — les deux à la fois est légal (produit local rapproché : le client peut poser les deux FK sur les nouvelles saisies).
- **`statut_bio` instantané, comme le produit** : la mention AB du registre décrit la production **au moment du traitement**. Cas vicieux : une parcelle passe en conversion en 2028 — les traitements 2027 doivent continuer d'exporter « conventionnel », ceux d'après « conversion ». Sans instantané, un changement de statut de la parcelle réécrirait rétroactivement un registre déjà présenté en contrôle. Pré-rempli depuis la parcelle par le client, non affiché dans le formulaire nominal (zéro question ajoutée à la saisie 30 s).
- **`campagne_id` dénormalisé** : dérivable de `date_traitement`, mais requêté sur chaque affichage (filtre par défaut E-15) et porteur du verrou de lecture du tier gratuit. Maintenu par trigger — la dérive est impossible :

```sql
CREATE FUNCTION maj_campagne_traitement() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  SELECT c.id INTO STRICT NEW.campagne_id
  FROM campagnes c
  WHERE NEW.date_traitement BETWEEN c.date_debut AND c.date_fin;
  RETURN NEW;
END $$;

CREATE TRIGGER traitements_campagne
  BEFORE INSERT OR UPDATE OF date_traitement ON traitements
  FOR EACH ROW EXECUTE FUNCTION maj_campagne_traitement();
```

  (Corollaire opérationnel : la ligne de la campagne N+1 doit exister avant le 1er septembre — le job de synchro E-Phy la crée d'office un mois avant, sinon `STRICT` fait échouer l'insertion, ce qui est le comportement voulu : mieux vaut un échec de synchro re-tentable qu'une ligne sans campagne.)
- **`date_traitement date` + `heure_traitement time` séparés** : la mention réglementaire est « date (heure si possible) ». Quand l'utilisateur choisit « Hier » ou « Autre date » sans préciser l'heure, on stocke `NULL` — **pas une fausse heure** (minuit inventé serait un mensonge dans un document légal). Le tri secondaire des index place les `NULL` de façon stable.
- **`auteur_nom` instantané** en plus de `auteur_id ON DELETE SET NULL` : cas vicieux — Kevin quitte le domaine puis supprime son compte (RGPD). Le registre de Jean-Marc doit continuer d'afficher « saisi par Kevin » (E-22 : « les traitements qu'il a saisis restent dans le registre, à son nom ») alors que la ligne `utilisateurs` de Kevin a été physiquement purgée. Le prénom d'un salarié dans le registre de l'exploitation est une donnée de l'exploitation (intérêt légitime, traçabilité légale), pas du compte supprimé.
- **`parcelle_id` sans `ON DELETE`** particulier (NO ACTION) : une parcelle référencée n'est jamais physiquement supprimée hors purge RGPD ; lors de la purge, le `DELETE` de l'exploitation cascade sur parcelles **et** traitements dans la même instruction — NO ACTION étant vérifié en fin d'instruction, la cascade passe.
- **Index partiels `WHERE supprime_le IS NULL`** partout : le registre visible est toujours filtré sur le vivant ; les lignes masquées ne coûtent rien en lecture. Pas d'index dédié aux lignes supprimées : elles ne sont consultées qu'à l'unité (détail, restauration).

### 4.4 `revisions` — le journal intégral

```sql
CREATE TABLE revisions (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exploitation_id    uuid NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  entite_type        text NOT NULL CHECK (entite_type IN ('traitement', 'parcelle', 'produit_local')),
  entite_id          uuid NOT NULL,
  version            integer NOT NULL,          -- la version que cet instantané REMPLACE
  donnees            jsonb NOT NULL,            -- ligne complète AVANT l'écriture
  origine            text NOT NULL CHECK (origine IN (
                       'modification',          -- édition ordinaire
                       'suppression',           -- masquage
                       'restauration',          -- annulation d'un masquage
                       'conflit',               -- version perdante d'un LWW (E-14)
                       'retablissement',        -- « Rétablir cette version » (E-14 § 3)
                       'rapprochement',         -- job E-Phy sur produit local
                       'verrouillage'           -- pose/levée du verrou de downgrade (E-24)
                     )),
  auteur_id          uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  auteur_nom         text,                      -- instantané (même logique que traitements)
  appareil_id        uuid,                      -- pas de FK : doit survivre à la purge d'un appareil
  modifie_le_client  timestamptz NOT NULL,
  recu_le            timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entite_type, entite_id, version)
);

CREATE INDEX revisions_par_entite ON revisions (entite_type, entite_id, version DESC);
```

**Justification.**
- **Toute écriture acceptée sur une entité du registre archive d'abord l'état précédent** dans `revisions`, dans la même transaction. C'est ce qui rend vraies trois promesses du parcours : « chaque modification est tracée, comme sur un vrai registre » (E-06), « chaque ligne porte son auteur et son historique de modifications » (E-17), et « la version perdante n'est pas détruite » (E-14).
- **Instantané JSONB complet** plutôt que diff : un diff est illisible trois ans plus tard si le schéma a évolué ; un instantané se relit toujours et se **rétablit** en une écriture (E-14 : « Rétablir crée une nouvelle modification tracée »). La volumétrie est négligeable (une ligne de traitement fait ~1 Ko ; un compte actif génère quelques centaines de révisions par an).
- `UNIQUE (entite_type, entite_id, version)` : deux archivages concurrents de la même version sont structurellement impossibles — ceinture de sécurité du protocole de synchro (§ 11).
- Polymorphe (`entite_type` + `entite_id` sans FK vers l'entité) : assumé. La FK polymorphe n'existe pas en SQL ; l'intégrité est garantie par le fait que seules les trois procédures d'écriture (API de synchro, édition en ligne, jobs) insèrent ici. `exploitation_id` est porté en dur pour l'isolation RLS et l'export intégral (E-25 inclut « l'historique des modifications »).

### 4.5 `conflits_sync` — le détail consultable d'E-14

```sql
CREATE TABLE conflits_sync (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exploitation_id        uuid NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  entite_type            text NOT NULL,
  entite_id              uuid NOT NULL,
  revision_perdante_id   uuid NOT NULL REFERENCES revisions(id),
  type                   text NOT NULL DEFAULT 'modification_concurrente'
                         CHECK (type IN ('modification_concurrente',   -- E-14 cas nominal
                                         'modification_sur_supprime')), -- E-14 cas particulier
  detecte_le             timestamptz NOT NULL DEFAULT now(),
  consulte_le            timestamptz,        -- la pastille bleue s'éteint (E-14 § 4)
  retabli_le             timestamptz         -- « Rétablir cette version » utilisé
);

CREATE INDEX conflits_a_signaler
  ON conflits_sync (exploitation_id, entite_id) WHERE consulte_le IS NULL;
```

**Justification.**
- La révision `origine = 'conflit'` contient déjà la version perdante ; cette table ajoute **l'état d'interface** que `revisions` ne doit pas porter : la pastille bleue non consultée (`consulte_le IS NULL`), le lien depuis le journal E-13 § 3, et la trace du rétablissement. Séparer l'événement (révision, immuable) de son statut de lecture (conflit, mutable) garde le journal append-only.
- `revision_perdante_id` suffit à reconstruire tout l'encart E-14 : la version conservée est la ligne courante (ou une révision ultérieure), la perdante est dans `donnees`, avec `auteur_nom` et `modifie_le_client` pour afficher « dose 2,25 kg/ha (Jean-Marc, 12 mai, 9 h 05) ».
- L'index partiel porte exactement la requête « quelles lignes doivent afficher une pastille » — vide en régime normal (les conflits sont rares : comptes multi-utilisateurs uniquement, E-14).

---

## 5. Synchronisation : lots et opérations

### 5.1 `sync_lots`

```sql
CREATE TABLE sync_lots (
  id              uuid PRIMARY KEY,             -- généré côté client : rejouer un lot = même id
  appareil_id     uuid NOT NULL REFERENCES appareils(id) ON DELETE CASCADE,
  utilisateur_id  uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  horloge_client  timestamptz NOT NULL,         -- « il est … » selon l'appareil, à l'envoi
  recu_le         timestamptz NOT NULL DEFAULT now(),
  nb_operations   smallint NOT NULL,
  statut          text NOT NULL DEFAULT 'recu'
                  CHECK (statut IN ('recu', 'traite', 'partiel')),
  traite_le       timestamptz
);

CREATE INDEX sync_lots_par_appareil ON sync_lots (appareil_id, recu_le DESC);
```

### 5.2 `sync_operations`

```sql
CREATE TABLE sync_operations (
  id            uuid PRIMARY KEY,               -- généré côté client : CLÉ D'IDEMPOTENCE
  lot_id        uuid NOT NULL REFERENCES sync_lots(id) ON DELETE CASCADE,
  entite_type   text NOT NULL CHECK (entite_type IN ('traitement', 'parcelle', 'produit_local')),
  entite_id     uuid NOT NULL,
  action        text NOT NULL CHECK (action IN ('creation', 'modification', 'suppression', 'restauration')),
  charge_utile  jsonb NOT NULL,                 -- la ligne proposée + version_base
  resultat      text CHECK (resultat IN (
                  'appliquee',
                  'ignoree_deja_traitee',       -- rejeu détecté
                  'gagnante_conflit',           -- LWW gagné, version adverse archivée
                  'perdante_conflit',           -- LWW perdu, charge utile archivée
                  'rejetee'                     -- refus métier, l'élément reste local
                )),
  code_rejet    text,                           -- 'quota_parcelles', 'parcelle_verrouillee',
                                                -- 'formule_insuffisante', 'campagne_inconnue'…
  recu_le       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX sync_operations_par_entite ON sync_operations (entite_type, entite_id, recu_le DESC);
```

**Justification (les deux tables).**
- **L'idempotence est portée par la clé primaire** : chaque opération de la file locale a un UUID définitif dès sa création dans IndexedDB. Un renvoi après coupure (synchro interrompue, timeout, double clic sur « Envoyer maintenant ») heurte le PK : le serveur répond avec le `resultat` déjà enregistré, sans réappliquer. C'est la traduction directe d'E-12 : « file d'envoi ordonnée et rejouable → une synchro interrompue reprend où elle en était, sans double ligne » (risque R8).
- `charge_utile` conservée **y compris pour les opérations appliquées** : c'est la boîte noire du produit. En cas de litige (« l'appli a perdu ma saisie ») ou de bug de fusion, on peut rejouer l'histoire exacte de chaque appareil. Volumétrie maîtrisée : purge des lots de plus de 24 mois envisageable (jamais les `revisions`, qui sont le journal légal).
- `resultat = 'rejetee'` + `code_rejet` : matérialise le sad path E-13 « élément rejeté par le serveur (ex. compte downgradé entre-temps) — jamais de perte : l'élément reste local, marqué “À vérifier” ». Le serveur ne stocke pas la donnée rejetée dans le registre, mais garde la trace du rejet et sa raison, que le client traduit en langage clair.
- `horloge_client` sur le lot : mesure du **décalage d'horloge de l'appareil** (`recu_le - horloge_client`), utilisée par la règle de plafonnement du LWW (§ 11.3) et précieuse au support (« son téléphone retarde de 3 jours »).

---

## 6. Abonnements et facturation

### 6.1 `abonnements`

```sql
CREATE TABLE abonnements (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exploitation_id         uuid NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  stripe_customer_id      text NOT NULL,
  stripe_subscription_id  text UNIQUE,
  statut                  text NOT NULL CHECK (statut IN (
                            'actif',
                            'en_grace',                 -- échec de prélèvement, 14 jours (E-23)
                            'resiliation_programmee',   -- E-24 : actif jusqu'à l'échéance
                            'expire',
                            'remboursee_rgpd'           -- prorata remboursé à la suppression (E-26)
                          )),
  periode_debut           timestamptz NOT NULL,
  periode_fin             timestamptz NOT NULL,
  grace_jusqua            timestamptz,                  -- periode_fin + 14 jours si impayé
  resilie_le              timestamptz,                  -- date du clic E-24 (réversible jusqu'à l'échéance)
  cree_le                 timestamptz NOT NULL DEFAULT now(),
  modifie_le              timestamptz NOT NULL DEFAULT now()
);

-- Un seul abonnement « vivant » par exploitation : idempotence du paiement (E-20)
CREATE UNIQUE INDEX abonnements_un_seul_vivant
  ON abonnements (exploitation_id)
  WHERE statut IN ('actif', 'en_grace', 'resiliation_programmee');
```

**Justification.**
- **Stripe est la source de vérité du paiement, cette table est la projection locale** pilotée exclusivement par webhooks. On ne stocke ni carte, ni facture (portail Stripe, E-23 § 2-3) — uniquement ce qu'il faut pour décider des droits sans appel réseau : statut, bornes de période, grâce.
- **L'index partiel unique est l'idempotence du double paiement** (E-20 : « une seule souscription possible ; la seconde tentative aboutit sur “Vous êtes déjà abonné” ») : même si deux webhooks `checkout.session.completed` arrivaient en concurrence, le second violerait l'index et serait traité en doublon.
- `resiliation_programmee` + `resilie_le` : « résilier = arrêter le renouvellement » (E-24), réversible en un clic jusqu'à l'échéance (retour à `actif`). Le **job quotidien d'échéance** fait le reste : `periode_fin` (ou `grace_jusqua`) dépassée → `statut = 'expire'`, `exploitations.formule = 'gratuit'`, pose des `verrouillee_le` sur les parcelles non retenues, désactivation (`retire_le`) des membres au-delà du premier — la mécanique complète du downgrade E-24, exécutée côté serveur, jamais côté client.
- Historique conservé (une ligne par cycle de vie d'abonnement) : le support répond à « j'étais abonné en 2027, prouvez-le » sans fouiller Stripe.

### 6.2 `stripe_evenements`

```sql
CREATE TABLE stripe_evenements (
  stripe_event_id  text PRIMARY KEY,      -- idempotence native : l'id Stripe est la clé
  type             text NOT NULL,         -- 'invoice.paid', 'customer.subscription.updated'…
  charge_utile     jsonb NOT NULL,
  recu_le          timestamptz NOT NULL DEFAULT now(),
  traite_le        timestamptz,
  erreur           text
);
```

**Justification.** Stripe rejoue les webhooks non acquittés et ne garantit pas l'ordre : la clé primaire absorbe les doublons (`ON CONFLICT DO NOTHING`), `traite_le IS NULL` forme la file de retraitement après une erreur, `charge_utile` permet de rejouer un événement des mois plus tard (bug de gestionnaire corrigé a posteriori). C'est le pendant côté paiement du sad path E-20 « perte de réseau pendant le paiement : le webhook Stripe fait foi ».

---

## 7. Exports : formats versionnés et traçabilité

### 7.1 `formats_export`

```sql
CREATE TABLE formats_export (
  code         text NOT NULL,        -- 'registre_csv', 'registre_pdf', 'integral_json',
                                     -- 'integral_csv', demain : 'officiel_ministere'
  version      smallint NOT NULL,
  libelle      text NOT NULL,        -- 'Registre CSV (arrêté du 24/12/2025)'
  description  text,
  statut       text NOT NULL DEFAULT 'actif'
               CHECK (statut IN ('actif', 'deprecie', 'retire')),
  publie_le    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (code, version)
);
```

### 7.2 `exports_generes`

```sql
CREATE TABLE exports_generes (
  id                        uuid PRIMARY KEY,     -- généré côté client si export local (E-17)
  exploitation_id           uuid NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  utilisateur_id            uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  type                      text NOT NULL CHECK (type IN ('registre', 'integral')),
  format_code               text NOT NULL,
  format_version            smallint NOT NULL,
  periode_debut             date,
  periode_fin               date,
  filtres                   jsonb,                -- parcelles/produits filtrés (E-15 → E-16)
  nb_traitements            integer,
  contenait_non_synchronise boolean NOT NULL DEFAULT false,  -- mention E-17
  somme_controle            text,                 -- SHA-256 du fichier produit
  origine                   text NOT NULL CHECK (origine IN ('client', 'serveur')),
  genere_le                 timestamptz NOT NULL, -- horloge du générateur (client ou serveur)
  recu_le                   timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (format_code, format_version) REFERENCES formats_export(code, version)
);

CREATE INDEX exports_par_exploitation ON exports_generes (exploitation_id, genere_le DESC);
```

**Justification.**
- Chaque génération (E-17, registre) et chaque archive (E-25, intégral) laisse une trace : quoi, quand, par qui, **dans quelle version de quel format**, sur quel périmètre, avec quelle empreinte. Le jour où un contrôleur conteste un document, l'exploitant peut prouver « ce fichier de somme SHA-256 X a été généré le 16/07/2027 au format registre_csv v2 sur 47 traitements ». C'est aussi le KPI « ≥ 1 export par compte payant » (concept § 6.2).
- **Les exports générés localement** (hors ligne, E-17) sont journalisés dans la file de synchro comme n'importe quelle écriture : `id` client, `origine = 'client'`, remontée au prochain passage réseau. La traçabilité est éventuellement différée, jamais absente.
- On ne stocke **pas le fichier** : régénérable à l'identique depuis `revisions` + paramètres si besoin, et le stockage de fichiers sur le VPS est un coût et une surface RGPD inutiles. La `somme_controle` suffit à l'authentification d'un document présenté.

*(La stratégie de versionnement complète est au § 12.)*

---

## 8. RGPD

### 8.1 `suppressions_rgpd`

```sql
CREATE TABLE suppressions_rgpd (
  id                            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_hash                    text NOT NULL,      -- SHA-256 salé : preuve sans donnée personnelle
  demandee_le                   timestamptz NOT NULL,
  confirmee_le                  timestamptz,        -- clic sur le lien e-mail (E-26 § 3)
  purgee_le                     timestamptz,        -- DELETE effectif exécuté
  purge_sauvegardes_prevue_le   date NOT NULL       -- demandee_le + 90 jours (E-26 § 1)
);
```

**Justification.**
- La suppression E-26 est **la seule suppression physique du système** : `DELETE FROM exploitations WHERE id = …` et `DELETE FROM utilisateurs WHERE id = …` — les `ON DELETE CASCADE` posés sur toutes les tables tenant font le reste en une transaction. C'est un choix de conception délibéré : la purge RGPD ne dépend d'aucune liste de tables à maintenir à la main ; ajouter une table tenant avec sa FK `CASCADE` suffit.
- Cette table de preuve ne contient **aucune donnée personnelle** (hash salé de l'e-mail) : elle démontre qu'une demande a été honorée et dans quels délais, y compris le rendez-vous de purge des sauvegardes (90 jours). Les factures, conservées 10 ans pour obligation comptable (E-26 § 4), vivent chez Stripe — rien à conserver localement.
- Cas croisé déjà traité au § 4.3 : la purge du compte d'un **membre** (Kevin) ne touche pas au registre d'autrui — `auteur_id` passe à NULL (`ON DELETE SET NULL`), `auteur_nom` instantané subsiste.

---

## 9. Ce qui n'a PAS de table (et pourquoi)

| Donnée | Où elle vit | Pourquoi pas en base serveur |
|---|---|---|
| Brouillon de saisie interrompue (E-09) et parcelle en préparation du mur E-18 | IndexedDB de l'appareil | Donnée transitoire mono-appareil ; la synchroniser créerait des conflits de brouillons sans valeur. Le brouillon E-18 est restauré localement après paiement (E-21). |
| File d'attente de synchro côté client | IndexedDB | C'est la source des `sync_operations` ; le serveur n'en connaît que ce qui lui est envoyé. |
| Réplique locale E-Phy | IndexedDB | Copie de lecture des tables `ephy_*`, versionnée par `version_ephy_locale`. |
| Favoris produits et dernières doses (E-09) | Calculés | Dérivés de `traitements` (index `traitements_par_produit`) : toute table de favoris se désynchroniserait du réel. |
| Factures et moyens de paiement | Stripe | E-23 : portail Stripe. Ne jamais dupliquer des données de paiement. |
| Fichiers d'export | Nulle part | Régénérables ; seule l'empreinte est conservée (§ 7.2). |
| Réponse au questionnaire de résiliation (E-24 § 3) | `abonnements` — non | Une colonne `raison_resiliation text` sur `abonnements` suffit… et c'est exactement ce qu'on fait : ajoutée à `abonnements` si le besoin analytique se confirme, pas de table dédiée. |

---

## 10. Cycle de vie : soft delete, verrouillage, purge

Récapitulatif des états d'une donnée de registre, du plus doux au plus définitif :

| État | Colonne | Réversible | Qui le pose | Écrans |
|---|---|---|---|---|
| Vivant | — | — | — | tous |
| Archivé (parcelle) | `archivee_le` | Oui, par l'utilisateur | Utilisateur | E-22 |
| Verrouillé (downgrade) | `verrouillee_le` | Oui, par réabonnement | Job d'échéance | E-24, E-21 |
| Masqué (« supprimé ») | `supprime_le` | Oui, restauration tracée | Utilisateur | E-08, E-14 |
| Purgé RGPD | ligne absente | **Non** | Job de purge après confirmation e-mail | E-26 |

Règle d'or applicative : **aucun `DELETE` dans le code hors procédure de purge RGPD**. Un rôle PostgreSQL applicatif sans privilège `DELETE` sur les tables de registre (le job de purge utilise un rôle distinct) transforme cette règle en garantie mécanique — recommandation reprise au § 13.

---

## 11. Stratégie de synchronisation offline

### 11.1 Vue d'ensemble du protocole

```
Appareil (IndexedDB)                          Serveur (PostgreSQL)
────────────────────                          ────────────────────
saisie → écriture locale (< 1 s, toujours)
       → ajout à la file : operation {id: uuidv4, entite, action,
                                      charge_utile, version_base}
retour réseau / ouverture / cycle 15 min :
       → POST lot {id: uuidv4, horloge_client, operations[...]}
                                              transaction unique :
                                              1. lot déjà connu ? → renvoyer les résultats enregistrés
                                              2. sinon, pour chaque opération, dans l'ordre :
                                                 idempotence → application ou LWW → journal
                                              3. réponse : résultat par opération + nouvelles versions
       ← badges orange éteints un à un ;
         éléments rejetés marqués « À vérifier »
```

Le **pull** (rapatrier les écritures des autres appareils) est un flux séparé : le client demande « tout ce qui a changé pour mon exploitation depuis mon dernier `recu_le` » — les colonnes `recu_le` indexées par le PK et l'index `parcelles_par_exploitation` / `traitements_registre` suffisent à ce delta ; un index dédié `(exploitation_id, recu_le)` sur `traitements` sera ajouté si la mesure le justifie (pas de sur-indexation préventive sur une table à forte écriture).

### 11.2 Identifiants générés côté client

- **UUIDv4 générés dans l'appareil** pour toute entité créable hors ligne, au moment de la saisie. Conséquence structurante : **une création ne peut jamais entrer en conflit** (E-14 : « les créations ne créent jamais de conflit — identifiants distincts ») et **un renvoi ne peut jamais dupliquer** (l'`INSERT` heurte le PK → `ignoree_deja_traitee`).
- Le serveur ne fait **jamais confiance au contenu**, seulement à l'identifiant : chaque charge utile est validée (types, contraintes, appartenance de `parcelle_id` à l'exploitation du membre authentifié) avant application. Un UUID client ne donne aucun droit : l'isolation tenant est revérifiée serveur (§ 13).
- UUIDv4 plutôt qu'UUIDv7 : l'ordre temporel encodé dans v7 serait fondé sur l'horloge client, précisément la donnée dont on se méfie (§ 11.3). L'ordre chronologique vient des colonnes, pas des identifiants. Le coût d'insertion non ordonnée est négligeable à cette volumétrie.

### 11.3 Horloges : client pour le métier, serveur pour la technique

Le problème vicieux : la règle « dernier écrit gagne » d'E-14 est définie sur **« l'horodatage de la modification sur l'appareil »** — c'est le bon choix métier (c'est le geste de l'utilisateur qui compte, pas l'ordre d'arrivée réseau : Kevin peut synchroniser à midi une correction faite à 6 h). Mais une horloge de téléphone peut être fausse, parfois de plusieurs jours.

Décisions :

1. **Deux horodatages partout, jamais mélangés** : `modifie_le_client` (métier, base du LWW, affiché dans E-14) et `recu_le` (technique, ordre serveur, base du delta de pull).
2. **Plafonnement** : à la réception, `modifie_le_client := LEAST(modifie_le_client, now())`. Une horloge client **dans le futur** est corrigée au moment de réception — sinon un téléphone réglé en 2030 gagnerait tous les conflits pour l'éternité (attaque triviale ou simple panne de pile CMOS). Une horloge dans le passé n'est pas corrigée : elle fait perdre les conflits de son appareil, ce qui est l'issue la moins destructrice, et la version « perdante » reste rétablissable — le système est **auto-réparant par conception**.
3. **Mesure du décalage** : `sync_lots.horloge_client` vs `recu_le` donne le décalage d'horloge de chaque appareil à chaque lot. Au-delà d'un seuil (> 5 minutes), le client est informé (« l'heure de votre téléphone semble décalée ») — message non bloquant, dans l'esprit E-0.2.
4. **Égalité stricte** (deux modifications à la même milliseconde) : départage déterministe par `appareil_id` croissant. Arbitraire mais **identique sur tout chemin de code** — l'important n'est pas qui gagne, c'est que le résultat soit reproductible et que le perdant soit journalisé.

### 11.4 Algorithme d'application d'une opération (transaction serveur)

```
si sync_operations[op.id] existe :
    renvoyer le resultat enregistré                     -- idempotence, rien n'est réappliqué

selon op.action :
  creation :
    INSERT … ON CONFLICT (id) DO NOTHING
    si conflit de PK → resultat = 'ignoree_deja_traitee'
    validations métier (quota parcelles, formule, verrouillage) → sinon 'rejetee' + code_rejet

  modification | suppression | restauration :
    ligne := SELECT … FOR UPDATE                        -- verrou ligne, sérialise les lots concurrents
    si op.version_base = ligne.version :                -- cas nominal : personne n'est passé entre
        archiver ligne dans revisions (origine selon action)
        appliquer ; version := version + 1 ; resultat = 'appliquee'
    sinon :                                             -- écriture concurrente détectée
        si ligne.supprime_le IS NOT NULL et op.action = 'modification' :
            -- E-14 cas particulier : modification d'une ligne supprimée ailleurs
            archiver ligne (origine 'conflit') ; restaurer + appliquer la modification
            conflits_sync (type 'modification_sur_supprime') ; resultat = 'gagnante_conflit'
        sinon si op.modifie_le_client > ligne.modifie_le_client (départage § 11.3-4) :
            archiver ligne dans revisions (origine 'conflit')
            appliquer op ; conflits_sync ; resultat = 'gagnante_conflit'
        sinon :
            archiver op.charge_utile dans revisions (origine 'conflit')
            ne pas toucher la ligne ; conflits_sync ; resultat = 'perdante_conflit'

enregistrer sync_operations (id, resultat, …)           -- même transaction que l'application
```

Points structurants :

- **`version_base`** (la version de la ligne telle que l'appareil la connaissait) est le détecteur de concurrence : le LWW ne se déclenche que s'il y a réellement eu écriture croisée. Sans elle, on ne saurait pas distinguer « modification ordinaire » de « conflit » et la pastille bleue E-14 apparaîtrait à tort ou jamais.
- **La version perdante est archivée dans les deux sens** : si l'opération entrante perd, c'est sa charge utile qui va dans `revisions` — la promesse E-14 (« l'autre version reste consultable, vous pouvez la rétablir ») vaut quel que soit le sens du conflit.
- **Tout est dans une transaction** : application, révision, conflit, trace d'opération. Un crash au milieu d'un lot laisse la base cohérente et le client renverra le lot entier (idempotent).
- La règle E-14 « modification d'une ligne supprimée → restauration avec modification appliquée » est un cas explicite de l'algorithme, pas une exception d'interface : « on ne fait jamais disparaître une donnée qu'un utilisateur vient d'éditer ».

### 11.5 Rejets métier : jamais de perte silencieuse

Un rejet (`resultat = 'rejetee'`) ne détruit rien : la donnée **reste dans l'IndexedDB de l'appareil**, marquée « À vérifier » (E-13), avec le `code_rejet` traduit en langage clair. Codes prévus :

| `code_rejet` | Scénario | Issue proposée à l'utilisateur |
|---|---|---|
| `quota_parcelles` | 4e parcelle active créée hors ligne, compte (re)devenu gratuit | Mur E-18 (upgrade) ou renoncer |
| `parcelle_verrouillee` | Traitement saisi hors ligne sur une parcelle verrouillée par downgrade | Upgrade, ou déplacer sur une parcelle active |
| `formule_insuffisante` | Écriture d'un membre désactivé au downgrade | Le propriétaire réinvite après upgrade |
| `campagne_inconnue` | Date hors de toute campagne référencée (horloge très fausse) | Corriger la date |

### 11.6 Colonnes de synchronisation : récapitulatif sémantique

| Colonne | Horloge | Rôle |
|---|---|---|
| `cree_le_client` | client | Date de saisie réelle (affichage « 12 mai, 6 h 41 » dans E-13) |
| `modifie_le_client` | client (plafonnée) | **Base du LWW** ; affichée dans l'encart de conflit E-14 |
| `recu_le` | serveur | Ordre technique ; curseur du pull delta ; jamais montrée comme vérité métier |
| `version` | serveur | Compteur d'écritures acceptées ; `version_base` des clients s'y compare |
| `appareil_id`, `modifie_par` | — | « Qui, depuis où » — l'encart E-14 nomme Kevin et son appareil |
| `supprime_le`, `supprime_par` | serveur/client | Masquage tracé, synchronisé comme toute écriture (E-12 § principes) |

---

## 12. Versionnement du schéma d'export réglementaire

### 12.1 État réglementaire au 16 juillet 2026 — ce qui est fixé, ce qui ne l'est pas

L'**arrêté du 24 décembre 2025** (JORF, sources `02-seo.md` § 1) a partiellement levé le risque R1 :

- **Fixé — la liste des mentions** : SIRET de l'exploitation, nom commercial + n° AMM du produit, date d'utilisation, dose appliquée, surface traitée, culture et localisation (parcelle/îlot), caractère « agriculture biologique » de la production. Toutes capturées par le stockage (§ 3.2, § 4.1, § 4.3).
- **Non fixé — le fichier** : aucun format de fichier officiel unique n'est imposé (« fichiers structurés, tableurs, XML ou exports de logiciels sont acceptés » ; la chambre du Var diffuse son propre Excel « dans l'attente du fichier officiel »). La **période transitoire 2027-2029** (conversion du papier avant le 31 janvier N+1, puis 30 jours à partir de 2030, 10 jours ouvrables en cas de contrôle) laisse en outre présager des précisions ultérieures.

Le découplage stockage/sortie reste donc entier : le risque R1 a changé de forme (« quel fichier ? » au lieu de « quelles mentions ? »), pas de nature.

### 12.2 Le principe : le stockage capture, l'export projette

1. **Le modèle de stockage capture un sur-ensemble des mentions de l'arrêté du 24/12/2025** (SIRET, produit + AMM, dose + unité, culture/usage, parcelle + îlot PAC, date + heure, surface/volume, statut AB) **plus** tout ce qui fait la valeur du produit (auteur, historique, campagne, commentaire). Il ne présume **rien** du fichier de sortie : pas de colonne « champ 12 du CSV », pas de libellés calqués sur un modèle administratif.
2. **Un format d'export = un adaptateur de code pur** : une fonction `(lignes de registre, paramètres) → fichier`, sans écriture en base, versionnée dans `formats_export` et tracée dans `exports_generes`.
3. **Le format cible v1 EST l'arrêté du 24/12/2025** : `registre_csv v1` produit un CSV structuré dont les colonnes couvrent exactement les mentions de l'arrêté (une ligne par traitement et par parcelle), et `registre_pdf v1` en est la présentation lisible. C'est le sens du micro-texte E-16 : « conforme au règlement (UE) 2023/564 » se lit désormais « conforme à l'arrêté du 24 décembre 2025 ». S'y ajoutent `integral_json v1` et `integral_csv v1` (export intégral E-25, hors périmètre réglementaire).
4. **La requête d'extraction est commune à tous les adaptateurs** : elle lit les instantanés des lignes (`produit_nom`, `numero_amm`, `statut_bio`, dose, etc. — § 4.3) joints au seul `exploitations.siret`, jamais les référentiels E-Phy. Deux exports du même périmètre à deux ans d'écart produisent les mêmes valeurs, même si E-Phy ou le parcellaire a bougé entre-temps.

### 12.3 Le jour où le fichier officiel tombe

Scénario : le ministère publie un fichier officiel unique (colonnes imposées, XML, dépôt sur un portail, peu importe) — l'hypothèse que la période transitoire rend crédible d'ici 2029.

1. Écrire l'adaptateur `officiel_ministere v1` (code + gabarit), l'enregistrer dans `formats_export`.
2. L'ajouter aux choix de l'écran E-16 avec le libellé recommandé — le micro-texte promis (« quand l'administration précisera son format officiel, il sera ajouté ici, sans surcoût ») est tenu **sans aucune migration de données** : le stockage n'a pas changé.
3. Si une mention exigée n'était pas capturée (hypothèse improbable : l'arrêté du 24/12/2025 liste déjà les mentions, toutes stockées), c'est une migration additive (colonne nullable + saisie complémentaire), et les adaptateurs antérieurs restent valides.
4. Si le fichier officiel **change** ensuite : `officiel_ministere v2` est publié, `v1` passe `statut = 'deprecie'` puis `'retire'`. Les lignes d'`exports_generes` pointant `v1` restent intactes : on sait exactement quel exploitant a remis quel format à quel contrôle. Même mécanique si un futur arrêté modifie la liste des mentions : `registre_csv v2`, sans toucher `v1` ni le stockage.

### 12.4 Règles de version

- **Immutabilité** : une version publiée d'un adaptateur ne change plus jamais de comportement (un correctif de bug de rendu = nouvelle version). C'est la condition de la traçabilité : `somme_controle` + `(format_code, format_version)` doivent permettre de régénérer le document à l'identique.
- **L'export intégral (E-25) est versionné pareil** (`integral_json v1`) et son schéma JSON est **documenté publiquement** — c'est l'engagement anti-lock-in du concept (« format ouvert documenté »).
- **Les exports locaux embarquent les adaptateurs dans la PWA** : la version du format généré hors ligne est celle du bundle installé, remontée dans `exports_generes.format_version` à la synchro. Un appareil non mis à jour peut générer une version dépréciée : acceptable (le document reste conforme au format de sa version) et visible dans la trace.

---

## 13. Multi-tenant et isolation des données

### 13.1 Options examinées

| Option | Verdict |
|---|---|
| **Base par tenant** | Non. Des milliers d'exploitations = des milliers de bases à migrer, sauvegarder, monitorer. Absurde pour un solo sur un VPS. |
| **Schéma PostgreSQL par tenant** | Non, mêmes raisons atténuées : chaque migration s'exécute × N schémas, le pooling se complique, et le tier gratuit rend la création de tenants très fréquente et jetable. |
| **`exploitation_id` + discipline applicative seule** | Insuffisant seul : une seule requête oubliant son `WHERE` expose le registre légal d'un tiers. Pour un produit dont l'argument est la confiance, c'est un risque de classe R8. |
| **`exploitation_id` + RLS PostgreSQL** | **Retenu.** Le coût est faible (une politique par table, un `SET LOCAL` par transaction), le gain est une garantie mécanique : même une requête boguée ne peut pas franchir le tenant. |

### 13.2 Mise en œuvre retenue

- **`exploitation_id NOT NULL` sur toutes les tables tenant**, y compris quand il est dérivable par jointure (`revisions`, `conflits_sync`, `exports_generes`) : c'est le prix d'une politique RLS simple et d'index composites efficaces — dénormalisation d'isolation assumée.
- **RLS activée et forcée** sur les tables tenant :

```sql
ALTER TABLE traitements ENABLE ROW LEVEL SECURITY;
ALTER TABLE traitements FORCE ROW LEVEL SECURITY;   -- s'applique aussi au propriétaire de la table

CREATE POLICY isolation_tenant ON traitements
  USING (exploitation_id = current_setting('app.exploitation_id')::uuid);
-- (politique identique sur parcelles, produits_locaux, revisions,
--  conflits_sync, exports_generes, abonnements, invitations, membres_exploitation)
```

- **L'application ouvre chaque transaction par** `SET LOCAL app.exploitation_id = '<uuid du tenant authentifié>'`, résolu depuis la session (`sessions` → `membres_exploitation` actif). `SET LOCAL` est compatible avec le pooling en mode transaction (la variable meurt avec la transaction — pas de fuite entre requêtes mutualisées).
- **Deux rôles PostgreSQL** :
  - `pulvo_app` : `SELECT/INSERT/UPDATE` sur les tables tenant, **pas de `DELETE`** (la règle « zéro suppression physique » du § 10 devient un privilège manquant, pas une convention) ; lecture seule sur les référentiels `ephy_*` ;
  - `pulvo_admin` : jobs serveur (synchro E-Phy, webhooks Stripe, job d'échéance, purge RGPD — le seul détenteur de `DELETE`), avec `BYPASSRLS` pour les traitements transverses.
- **Les référentiels globaux (`ephy_*`, `campagnes`, `unites_dose`, `formats_export`, `cultures_reference`) sont hors RLS** : partagés, en lecture seule pour `pulvo_app`.
- La RLS est une **ceinture, pas le pantalon** : l'application continue de filtrer explicitement par `exploitation_id` (requêtes lisibles, plans d'exécution prévisibles) et de vérifier l'appartenance à chaque opération de synchro. La politique RLS n'est là que pour transformer un bug applicatif en résultat vide plutôt qu'en fuite de données.

### 13.3 Quotas et droits par formule (rappel de synthèse)

| Contrôle | Mécanisme | Lieu |
|---|---|---|
| 3 parcelles actives (gratuit) | Comptage applicatif avant `INSERT` + rejet à la synchro (`quota_parcelles`) | Application + § 11.5 |
| 1 utilisateur (gratuit) / 5 (Standard) | Contrôle applicatif à l'invitation ; downgrade → `retire_le` | Application + job d'échéance |
| Lecture campagne courante seule (gratuit) | Filtre `campagne_id = campagne_courante` si `formule = 'gratuit'` | Application (la donnée reste stockée et exportable via E-25) |
| Parcelles au-delà de 3 au downgrade | `verrouillee_le` posé/levé par le job d'échéance | § 4.1, § 6.1 |

Aucun de ces contrôles n'est une contrainte SQL : ce sont des règles **commerciales réversibles** (upgrade/downgrade), pas des invariants d'intégrité. Les mettre dans le schéma rendrait chaque changement de pricing destructeur.

---

## 14. Récapitulatif des cas vicieux et de leur réponse

| Cas vicieux | Réponse du schéma | § |
|---|---|---|
| Dose en L/ha vs g/hL, unités inédites | Valeur + unité stockées telles quelles, table `unites_dose` auto-alimentée, **zéro conversion** | 2.3 |
| Surface d'une planche de 200 m² | `numeric(8,4)` : précision 1 m² | 4.1 |
| Surface **ou** volume traité | Deux colonnes + `CHECK` « au moins l'une » | 4.3 |
| Produit retiré présent dans l'historique | Miroir E-Phy append-only, `etat_autorisation` + `date_retrait`, instantané dans la ligne | 2.4, 4.3 |
| Produit introuvable, rapprochement différé | `produits_locaux` + job post-synchro E-Phy, `nom_saisi` conservé en alias, traitements non réécrits | 4.2 |
| Second nom commercial sur le bidon | `ephy_noms_alternatifs` indexée trigramme | 2.5 |
| Heure inconnue d'un traitement passé | `heure_traitement time NULL` — jamais d'heure inventée | 4.3 |
| Horloge client fausse | LWW sur horloge client **plafonnée** à `now()` serveur, décalage mesuré par lot, départage déterministe | 11.3 |
| Renvoi d'un lot interrompu | UUID d'opération = PK = idempotence ; résultat rejoué, jamais réappliqué | 5.2, 11.4 |
| Modification concurrente (Kevin vs Jean-Marc) | `version_base` détecte, LWW tranche, `revisions` archive, `conflits_sync` signale, rétablissement tracé | 4.4, 4.5, 11.4 |
| Modification d'une ligne supprimée ailleurs | Restauration + application, conflit type dédié (règle E-14) | 11.4 |
| 4e parcelle saisie hors ligne puis compte downgradé | Rejet tracé `quota_parcelles`, donnée conservée localement « À vérifier » | 11.5 |
| Downgrade : choix des 3 parcelles | `verrouillee_le` posé par le job d'échéance (défaut : 3 plus utilisées via `traitements_par_parcelle`), levé au réabonnement | 4.1, 6.1 |
| Double paiement / webhooks Stripe rejoués | Index unique partiel « un abonnement vivant » + PK `stripe_event_id` | 6.1, 6.2 |
| Auteur supprimé (RGPD) cité dans le registre d'autrui | `auteur_id ON DELETE SET NULL` + `auteur_nom` instantané | 4.3, 8.1 |
| SIRET obligatoire à l'export mais absent de l'onboarding | `exploitations.siret` nullable, demandé au premier export (comme la vérification d'e-mail) | 3.2 |
| Exploitation mixte bio/conventionnel, parcelle en conversion | `statut_bio` à 3 états au niveau parcelle + instantané par ligne de traitement | 4.1, 4.3 |
| Parcelle convertie en bio après coup | L'instantané `traitements.statut_bio` fige la mention au moment du traitement — pas de réécriture rétroactive | 4.3 |
| Fichier officiel publié/modifié après lancement | Adaptateurs versionnés `formats_export`, stockage inchangé, exports tracés ; v1 = arrêté du 24/12/2025 | 12 |
| Fuite inter-tenant par bug applicatif | RLS forcée + `SET LOCAL`, rôle applicatif sans `DELETE` | 13 |

---

## 15. Diagramme entité-association (Mermaid)

```mermaid
erDiagram
    UTILISATEURS ||--o{ MEMBRES_EXPLOITATION : "appartient à"
    EXPLOITATIONS ||--o{ MEMBRES_EXPLOITATION : "compte"
    EXPLOITATIONS ||--o{ INVITATIONS : "émet"
    UTILISATEURS ||--o{ SESSIONS : "ouvre"
    UTILISATEURS ||--o{ JETONS_ACTION : "reçoit"
    UTILISATEURS ||--o{ APPAREILS : "installe"

    EXPLOITATIONS ||--o{ PARCELLES : "possède"
    EXPLOITATIONS ||--o{ PRODUITS_LOCAUX : "déclare"
    EXPLOITATIONS ||--o{ TRAITEMENTS : "enregistre"
    EXPLOITATIONS ||--o{ REVISIONS : "journalise"
    EXPLOITATIONS ||--o{ CONFLITS_SYNC : "signale"
    EXPLOITATIONS ||--o{ ABONNEMENTS : "souscrit"
    EXPLOITATIONS ||--o{ EXPORTS_GENERES : "génère"

    PARCELLES ||--o{ TRAITEMENTS : "reçoit"
    CAMPAGNES ||--o{ TRAITEMENTS : "regroupe"
    EPHY_PRODUITS |o--o{ TRAITEMENTS : "enrichit"
    EPHY_USAGES |o--o{ TRAITEMENTS : "qualifie"
    PRODUITS_LOCAUX |o--o{ TRAITEMENTS : "référence"
    UNITES_DOSE ||--o{ TRAITEMENTS : "exprime la dose"
    UTILISATEURS |o--o{ TRAITEMENTS : "a saisi"

    EPHY_PRODUITS ||--o{ EPHY_USAGES : "autorise"
    EPHY_PRODUITS ||--o{ EPHY_NOMS_ALTERNATIFS : "est vendu sous"
    EPHY_PRODUITS |o--o{ PRODUITS_LOCAUX : "rapproche"
    UNITES_DOSE ||--o{ EPHY_USAGES : "exprime"

    REVISIONS ||--o{ CONFLITS_SYNC : "version perdante"

    APPAREILS ||--o{ SYNC_LOTS : "envoie"
    SYNC_LOTS ||--o{ SYNC_OPERATIONS : "contient"

    FORMATS_EXPORT ||--o{ EXPORTS_GENERES : "au format"

    UTILISATEURS {
        uuid id PK
        citext email UK
        text mot_de_passe_hash
        timestamptz email_verifie_le
        text nom_affiche
        timestamptz supprime_le
    }
    EXPLOITATIONS {
        uuid id PK
        text nom
        text siret "arrêté 24/12/2025"
        text departement
        text production_principale
        text formule
        timestamptz formule_expire_le
    }
    MEMBRES_EXPLOITATION {
        uuid exploitation_id PK,FK
        uuid utilisateur_id PK,FK
        text role
        timestamptz retire_le
    }
    INVITATIONS {
        uuid id PK
        uuid exploitation_id FK
        citext email
        text jeton_hash UK
        text statut
    }
    SESSIONS {
        uuid id PK
        uuid utilisateur_id FK
        uuid appareil_id FK
        text jeton_hash UK
        timestamptz expire_le
        timestamptz revoquee_le
    }
    JETONS_ACTION {
        uuid id PK
        uuid utilisateur_id FK
        text type
        text jeton_hash UK
        timestamptz expire_le
        timestamptz utilise_le
    }
    APPAREILS {
        uuid id PK "généré côté client"
        uuid utilisateur_id FK
        timestamptz derniere_synchro_le
        text version_ephy_locale
    }
    CAMPAGNES {
        smallint id PK "année de début"
        text code UK
        date date_debut
        date date_fin
    }
    UNITES_DOSE {
        text code PK
        text libelle
        text source
    }
    EPHY_PRODUITS {
        uuid id PK
        text numero_amm UK
        text nom_commercial
        text etat_autorisation
        date date_retrait
    }
    EPHY_NOMS_ALTERNATIFS {
        bigint id PK
        uuid produit_id FK
        text nom
    }
    EPHY_USAGES {
        uuid id PK
        uuid produit_id FK
        text identifiant_usage
        numeric dose_retenue
        text dose_unite FK
        smallint delai_avant_recolte_jours
        text etat
    }
    PARCELLES {
        uuid id PK "généré côté client"
        uuid exploitation_id FK
        text nom
        numeric surface_ha
        text culture
        text reference_ilot_pac
        text statut_bio
        timestamptz archivee_le
        timestamptz verrouillee_le
        timestamptz supprime_le
        integer version
    }
    PRODUITS_LOCAUX {
        uuid id PK "généré côté client"
        uuid exploitation_id FK
        text nom_saisi
        text amm_saisi
        text statut_rapprochement
        uuid ephy_produit_id FK
        timestamptz supprime_le
    }
    TRAITEMENTS {
        uuid id PK "généré côté client"
        uuid exploitation_id FK
        uuid parcelle_id FK
        uuid groupe_saisie_id
        smallint campagne_id FK
        text produit_nom "instantané"
        text numero_amm "instantané"
        uuid ephy_produit_id FK
        uuid produit_local_id FK
        numeric dose_valeur
        text dose_unite FK
        text culture "instantané"
        uuid ephy_usage_id FK
        text statut_bio "instantané"
        date date_traitement
        time heure_traitement
        numeric surface_traitee_ha
        numeric volume_traite_l
        uuid auteur_id FK
        text auteur_nom "instantané"
        timestamptz modifie_le_client "base LWW"
        timestamptz recu_le
        integer version
        timestamptz supprime_le
    }
    REVISIONS {
        uuid id PK
        uuid exploitation_id FK
        text entite_type
        uuid entite_id
        integer version
        jsonb donnees "instantané complet"
        text origine
        text auteur_nom
        timestamptz modifie_le_client
    }
    CONFLITS_SYNC {
        uuid id PK
        uuid exploitation_id FK
        text entite_type
        uuid entite_id
        uuid revision_perdante_id FK
        text type
        timestamptz consulte_le
        timestamptz retabli_le
    }
    SYNC_LOTS {
        uuid id PK "généré côté client"
        uuid appareil_id FK
        uuid utilisateur_id FK
        timestamptz horloge_client
        timestamptz recu_le
        text statut
    }
    SYNC_OPERATIONS {
        uuid id PK "clé d'idempotence"
        uuid lot_id FK
        text entite_type
        uuid entite_id
        text action
        jsonb charge_utile
        text resultat
        text code_rejet
    }
    ABONNEMENTS {
        uuid id PK
        uuid exploitation_id FK
        text stripe_customer_id
        text stripe_subscription_id UK
        text statut
        timestamptz periode_fin
        timestamptz grace_jusqua
    }
    STRIPE_EVENEMENTS {
        text stripe_event_id PK
        text type
        jsonb charge_utile
        timestamptz traite_le
    }
    FORMATS_EXPORT {
        text code PK
        smallint version PK
        text libelle
        text statut
    }
    EXPORTS_GENERES {
        uuid id PK "généré côté client si local"
        uuid exploitation_id FK
        text type
        text format_code FK
        smallint format_version FK
        jsonb filtres
        text somme_controle
        text origine
    }
    EPHY_SYNCHRONISATIONS {
        bigint id PK
        text statut
        text version_source
        text somme_controle
    }
    SUPPRESSIONS_RGPD {
        uuid id PK
        text email_hash
        timestamptz purgee_le
        date purge_sauvegardes_prevue_le
    }
```

---

*Document précédent : `03-parcours-utilisateurs.md`. Document suivant : `05-stack.md` — choix de stack (le présent schéma reste indépendant du langage backend : SQL PostgreSQL standard, aucune dépendance à un ORM).*
