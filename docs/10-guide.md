# Pulvo — Guide de passation et d'exploitation

> Document 10 — Comment lancer, tester, déployer et maintenir Pulvo.
> À jour au 3 août 2026. Public : le fondateur-développeur (toi).

---

## 0. En 30 secondes

Pulvo est **une seule application web** (un serveur SvelteKit) qui sert :
- le **site public** (landing, tarifs, blog, pages SEO) ;
- l'**application** (PWA offline-first : registre, saisie, export) ;
- l'**API** (`/api/*`) consommée par la PWA et les webhooks Stripe.

Ce n'est donc pas « un site + une app » séparés : c'est un monolithe TypeScript. La base de données est PostgreSQL. Tout tourne dans Docker.

**Pour tout lancer et tester tout de suite :**

```bash
docker compose up --build      # depuis la racine du dépôt
# → http://localhost:3000
```

Cette commande démarre le serveur web **et** sa base, applique les migrations et les données de référence automatiquement. C'est aussi la commande de production (avec un fichier d'environnement, § 5).

---

## 1. Architecture

```
                    Internet
                        │
                   ┌────▼─────┐   TLS auto (Let's Encrypt)
                   │  Caddy   │   (production uniquement)
                   └────┬─────┘
                        │  http :3000
        ┌───────────────▼────────────────┐
        │   App SvelteKit (adapter-node)  │
        │  ┌──────────────────────────┐   │
        │  │ Site public (SSR)        │   │
        │  │ PWA offline-first        │   │   Service worker : cache du shell
        │  │ API /api/* + webhooks    │   │   IndexedDB (Dexie) : données locales
        │  └──────────────────────────┘   │
        └───────────────┬────────────────┘
                        │  postgres.js
                   ┌────▼─────┐
                   │ Postgres │   RLS multi-tenant, migrations Drizzle
                   └──────────┘
        ┌────────────────────────────────┐
        │ Conteneur cron (jobs quotidiens)│  échéances Stripe + refresh E-Phy
        └────────────────────────────────┘
```

**Stack** (voir `docs/05-stack.md` pour la justification) :
- **Langage** : TypeScript de bout en bout.
- **Framework** : SvelteKit 2 (Svelte 5, runes), `adapter-node`.
- **Base** : PostgreSQL 17, accès via `postgres.js`, schéma et migrations via **Drizzle**.
- **Auth** : maison (email + mot de passe, argon2id, sessions en base 90 j glissantes).
- **Client offline** : Dexie (IndexedDB), file de synchronisation maison, service worker.
- **Paiement** : Stripe (checkout hébergé + webhooks).
- **Hébergement** : un VPS, Docker Compose, Caddy en frontal (TLS automatique).

**Arborescence :**
```
PUVO/
├─ app/                     ← l'application (tout le code)
│  ├─ src/
│  │  ├─ routes/
│  │  │  ├─ (publique)/     ← site public
│  │  │  ├─ (auth)/         ← inscription, connexion, mot de passe
│  │  │  ├─ (app)/app/      ← la PWA (registre, saisie, parcelles, export, réglages)
│  │  │  └─ api/            ← endpoints JSON + webhooks Stripe
│  │  ├─ lib/
│  │  │  ├─ server/         ← logique métier serveur (auth, registre, sync, exports, stripe, ephy)
│  │  │  ├─ client/         ← couche offline (db Dexie, sync, session, dates)
│  │  │  ├─ composants/     ← composants UI partagés
│  │  │  └─ styles/         ← jetons du design system
│  │  └─ service-worker.ts  ← cache PWA
│  ├─ drizzle/              ← migrations SQL (0000 extensions, 0001 tables, 0002 seeds/RLS/rôles, 0003 leads_magnet + ephy_produits_populaires — 42 produits seedés)
│  ├─ scripts/              ← migrate.mjs, ephy-import.ts, jobs-quotidiens.ts, seed-demo.ts, genere-modele-xlsx.mjs
│  └─ tests/                ← unitaires (vitest) + e2e (playwright)
├─ infra/                   ← Dockerfile, compose de production, Caddyfile, entrypoint
├─ docker-compose.yml       ← stack COMPLET local (app + db)
├─ docker-compose.dev.yml   ← base seule pour le développement/tests (port 5433)
└─ docs/                    ← les 10 documents de conception (dont celui-ci)
```

---

## 2. Lancer en local

Deux modes selon ce que tu veux faire.

### 2.a Tester le produit fini (Docker, recommandé pour « voir »)

```bash
docker compose up --build
```
- Ouvre **http://localhost:3000**.
- Crée un compte, fais l'onboarding, saisis un traitement, exporte.
- Les e-mails (vérification, invitation…) ne partent pas : ils sont écrits dans les logs. Pour récupérer un lien :
  ```bash
  docker compose logs app | grep -A3 "email"
  ```
- Pour tout arrêter : `docker compose down`. Pour repartir de zéro (efface la base locale) : `docker compose down -v`.

> **Note Docker Desktop / Windows.** Si `localhost:3000` ne répond pas alors que `docker compose logs app` affiche « Listening on http://0.0.0.0:3000 », c'est le proxy de port de Docker Desktop (WSL2) qui a calé — redémarre Docker Desktop. Ce problème n'existe pas sur un VPS Linux.

### 2.b Développer (serveur de dev avec rechargement à chaud)

```bash
# 1. la base de dev (Postgres sur le port 5433, distinct de tout Postgres local)
docker compose -f docker-compose.dev.yml up -d

# 2. les dépendances (une fois)
cd app && npm install

# 3. le serveur de dev
npm run dev            # → http://localhost:5173

# 4. (optionnel) un compte de démonstration rempli (exploitation viticole,
#    campagne de traitements réels) — idempotent, ré-exécutable sans doublon
npm run seed:demo      # demo@pulvo.fr / demo-pulvo-2026 (+ kevin@pulvo.fr, salarié)
```

> **Données de démo uniquement** : `seed:demo` sert aux présentations, à la presse et à la recette. Ne JAMAIS le lancer contre la base de production — le mot de passe `demo-pulvo-2026` est public par construction.

Variables d'environnement : copie `app/.env.example` vers `app/.env` (les valeurs par défaut pointent vers la base de dev et suffisent). Pour tester le paiement, renseigne des clés **Stripe de test**.

---

## 3. Lancer les tests

Depuis `app/`. La base de dev (§ 2.b) doit tourner (port 5433).

```bash
# Tests unitaires + intégration (Vitest) — backend, sync, exports, Stripe, RGPD…
npm run test                 # ~250 tests
npm run test:coverage        # + rapport de couverture (app/coverage/index.html)

# Vérification des types (0 erreur attendue)
npm run check

# Tests end-to-end (Playwright) — parcours réels, mode offline, QA visuelle
npx playwright test                       # tout
npx playwright test tests/e2e/offline.spec.ts   # un fichier
```

- Les tests unitaires s'exécutent sur la base **`pulvo_test`** (recréée/migrée automatiquement).
- Les e2e démarrent leur propre serveur de dev sur le port 5178 (voir `playwright.config.ts`).
- La **QA visuelle** (`tests/e2e/qa-visuelle.spec.ts`) dépose des captures de chaque écran aux 3 breakpoints dans `tests/e2e/captures/` — à comparer aux specs de `docs/06-design.md`.

> **Rappel important sur les deux bases Docker.** `docker-compose.yml` (projet `pulvo`) et `docker-compose.dev.yml` (projet `pulvo-dev`) portent des **noms de projet distincts** exprès : ils cohabitent sans se supprimer. Ne retire pas les lignes `name:` en tête de ces fichiers.

---

## 4. La synchronisation offline (pour la débugger)

C'est le cœur du produit. Principe : **toute écriture est locale d'abord, toujours** ; la synchro est un flux séparé, jamais bloquant.

### Où ça vit
- **Client** : `app/src/lib/client/`
  - `db.ts` — la base IndexedDB (Dexie) : `parcelles`, `traitements`, `produits_locaux`, `operations` (la file d'envoi), `ephy_produits` (réplique), `conflits`, `meta`.
  - `registre-local.ts` — les écritures locales (créent l'entité + empilent une opération).
  - `sync.ts` — le moteur : **push** (envoi de la file par lots idempotents) puis **pull** (delta serveur).
  - `etat.svelte.ts` — l'état réactif (hors-ligne, file en attente) et le déclenchement de la synchro.
- **Serveur** : `app/src/lib/server/sync/service.ts` — application des lots (idempotence, LWW, conflits) ; endpoints `POST /api/sync/lots` et `GET /api/sync/delta`.

### Le protocole (résumé de `docs/04-schema-bdd.md` § 11)
1. Chaque écriture locale génère une **opération** avec un UUID définitif (clé d'idempotence).
2. Au retour réseau / à l'ouverture / toutes les 15 min, la file part en **un lot** (`sync_lots` + `sync_operations`).
3. Le serveur applique dans une transaction : idempotence par PK → application ou **dernier-écrit-gagne** (horloge client **plafonnée** à l'horloge serveur) → journalisation. Un conflit archive la version perdante (rétablissable) et pose une pastille.
4. Un **rejet métier** (quota, parcelle verrouillée…) ne détruit rien : la donnée reste locale, marquée « À vérifier ».
5. Le **pull** rapatrie ce qui a changé depuis le dernier curseur ; les entités ayant encore une opération locale en attente ne sont jamais écrasées.

### Points de débogage utiles
- **Voir la file locale** : DevTools → Application → IndexedDB → `pulvo` → `operations`.
- **Forcer une synchro** : dans l'app, écran Réglages → « Envoi et synchronisation » → « Envoyer maintenant ».
- **Un badge « En attente » qui ne part pas** : vérifier que `POST /api/sync/lots` répond 200 (onglet Réseau). Après une synchro réussie, le registre se rafraîchit tout seul (signal `signaux.registre` dans `etat.svelte.ts`).
- **Dates affichées bizarrement** : le serveur renvoie les `numeric`/`date` avec toute leur précision ; l'affichage passe par `app/src/lib/client/dates.ts` (`dateFr`, `heureFr`, `nombreFr`, `surfaceFr`) qui normalise. Toujours passer par ces helpers, jamais afficher une valeur brute.
- **Piège classique** : une horloge de téléphone dans le futur. Le serveur plafonne `modifie_le_client` à `now()` — c'est voulu (§ 11.3 du doc 04).

---

## 5. Déployer sur le VPS

### 5.a Le déploiement EN PLACE (à jour au 25 juillet 2026)

Pulvo tourne sur le VPS Hostinger `72.62.190.249`, à l'adresse
**https://pulvo.duckdns.org**.

Particularité : ce VPS héberge **plusieurs sites** (`irenee-institut.org`,
`wikibible.fr`, Pulvo). Le reverse-proxy TLS est donc le **nginx de l'hôte**
(certificats Let's Encrypt via certbot), et surtout **pas Caddy** — qui ne
pourrait pas prendre les ports 80/443 déjà occupés. L'application n'écoute que
sur `127.0.0.1:3002`, nginx la publie.

```
Internet → nginx (hôte, TLS certbot) → 127.0.0.1:3002 → conteneur app → conteneur db
```

Fichiers :
- code et configuration : `/root/pulvo` (clone de la branche `static`) ;
- secrets : `/root/pulvo/.env` (**clés Stripe LIVE**, SMTP, mot de passe base) ;
- compose : `infra/docker-compose.deploy.yml` (versionné) ;
- vhost nginx : `/etc/nginx/sites-enabled/pulvo.duckdns.org` ;
- sauvegardes : `/root/sauvegardes/`.

**Mettre à jour (la procédure courante) :**
```bash
ssh root@72.62.190.249
cd /root/pulvo
# sauvegarde d'abord — Stripe est en LIVE
docker compose -f infra/docker-compose.deploy.yml --env-file .env exec -T db \
  pg_dump -U pulvo pulvo | gzip > /root/sauvegardes/pulvo-$(date +%F-%H%M).sql.gz
git fetch origin && git reset --hard origin/static
docker compose -f infra/docker-compose.deploy.yml --env-file .env up -d --build
docker compose -f infra/docker-compose.deploy.yml --env-file .env logs -f app
```
Les migrations s'appliquent seules au démarrage ; le catalogue E-Phy se remplit
tout seul s'il est vide (≈ 15 000 produits, 1 minute).

**Revenir en arrière :**
```bash
cd /root/pulvo && git reset --hard <commit_precedent>
docker compose -f infra/docker-compose.deploy.yml --env-file .env up -d --build
# et si une migration doit être annulée :
gunzip -c /root/sauvegardes/pulvo-<date>.sql.gz | \
  docker compose -f infra/docker-compose.deploy.yml --env-file .env exec -T db psql -U pulvo pulvo
```

### 5.b Repartir de zéro sur un VPS DÉDIÉ (avec Caddy)

Si un jour Pulvo a son propre serveur, `infra/docker-compose.prod.yml` embarque
Caddy et gère le TLS tout seul — il suffit de renseigner `PULVO_HOST`
(un domaine, ou `<ip-avec-tirets>.sslip.io` en l'absence de domaine).

### Procédure (VPS dédié)
```bash
# 1. Sur le VPS, cloner le dépôt
git clone <url> /srv/pulvo && cd /srv/pulvo

# 2. Créer le fichier d'environnement de production
cp app/.env.example /srv/pulvo/.env
nano /srv/pulvo/.env
```
Renseigner dans `/srv/pulvo/.env` :
```
DATABASE_URL=postgres://pulvo:<MOT_DE_PASSE_FORT>@db:5432/pulvo
POSTGRES_PASSWORD=<MOT_DE_PASSE_FORT>
AUTH_SECRET=<openssl rand -base64 32>
PUBLIC_APP_URL=https://pulvo.fr
STRIPE_SECRET_KEY=sk_live_…
STRIPE_WEBHOOK_SECRET=whsec_…        # créé à l'étape webhook ci-dessous
STRIPE_PRICE_ID_ANNUEL=price_…       # le prix 139 €/an dans Stripe
SMTP_URL=smtp://user:pass@smtp.fournisseur.fr:587
EMAIL_FROM=Pulvo <no-reply@pulvo.fr>
```
```bash
# 3. Adapter le domaine dans infra/Caddyfile (remplacer pulvo.fr)

# 4. Lancer (build + migrations + serveur + Caddy TLS + cron)
docker compose -f infra/docker-compose.prod.yml --env-file /srv/pulvo/.env up -d --build
```
Caddy obtient le certificat TLS automatiquement au premier démarrage. Les migrations s'appliquent seules (entrypoint).

**Webhook Stripe** : dans le tableau de bord Stripe, ajouter un endpoint `https://pulvo.fr/api/webhooks/stripe` écoutant `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`. Copier le secret `whsec_…` dans `.env` puis `docker compose … up -d` à nouveau.

**Gestion de l'abonnement (E-23/E-24, implémentée)** : l'écran `/app/abonnement` s'appuie sur `POST /api/abonnement/portail` (session du portail client Stripe), `GET /api/abonnement/factures` (factures payées, PDF), `POST /api/abonnement/resiliation` (résiliation programmée à échéance — écran dédié `/app/abonnement/resiliation`) et `POST /api/abonnement/reprise` (annulation de la résiliation, idempotent). L'état local suit via les webhooks ci-dessus.

### Mettre à jour
```bash
cd /srv/pulvo && git pull
docker compose -f infra/docker-compose.prod.yml --env-file /srv/pulvo/.env up -d --build
```
Les migrations additionnelles s'appliquent au démarrage. Zéro downtime notable (l'app redémarre en quelques secondes ; Caddy encaisse).

### Rollback
```bash
# Revenir au commit précédent
cd /srv/pulvo && git checkout <commit_precedent>
docker compose -f infra/docker-compose.prod.yml --env-file /srv/pulvo/.env up -d --build
```
**Attention aux migrations** : les migrations Drizzle sont additives et ne se « dé-migrent » pas automatiquement. Si un déploiement a ajouté une migration incompatible, restaure d'abord la base (voir backups ci-dessous) puis reviens au code. En pratique, garder les migrations additives (ajout de colonnes nullable) rend le rollback de code sûr sans toucher à la base.

### Backups
```bash
# Sauvegarde quotidienne (à mettre dans un cron VPS)
docker compose -f infra/docker-compose.prod.yml exec -T db \
  pg_dump -U pulvo pulvo | gzip > /srv/backups/pulvo-$(date +%F).sql.gz

# Restauration
gunzip -c /srv/backups/pulvo-2027-01-15.sql.gz | \
  docker compose -f infra/docker-compose.prod.yml exec -T db psql -U pulvo pulvo
```
Conserver 30 jours de sauvegardes hors du VPS (rsync vers un stockage objet). **La suppression RGPD purge aussi les sauvegardes sous 90 jours** — documenter la procédure d'expurgation des dumps (voir `docs/04-schema-bdd.md` § 8).

---

## 6. Mettre à jour la base E-Phy et le format d'export réglementaire

### Rafraîchir la base produits E-Phy (ANSES)
Le référentiel produits/AMM vient de l'open data ANSES. Il se rafraîchit tout seul **chaque nuit** (conteneur `cron`, `scripts/jobs-quotidiens.ts`). Pour forcer une mise à jour manuelle :
```bash
docker compose -f infra/docker-compose.prod.yml exec app npx tsx scripts/ephy-import.ts --download
```
Le pipeline valide le fichier avant diffusion : un fichier malformé est **rejeté** et l'ancienne version reste servie (aucun risque de casser la recherche produit). Il rapproche ensuite automatiquement les produits saisis manuellement (voir `docs/04-schema-bdd.md` § 4.2).

**Réplique locale de la PWA (alimentée)** : `GET /api/ephy/replique?depuis=<version>` sert le catalogue complet (ou un accusé `delta: true` si la PWA est déjà à jour) pour remplir `ephy_produits` côté Dexie — la recherche produit fonctionne désormais hors ligne. `GET /api/ephy/produits/[id]` sert la fiche complète d'un produit (identité, état réglementaire, noms alternatifs, usages). La migration `0003` ajoute en outre `ephy_produits_populaires` (42 produits courants seedés, vérifiés autorisés) pour peupler les suggestions avant le premier refresh.

### Le jour où l'arrêté définitif fixe le format de fichier officiel
Le stockage est **découplé** de l'export (doc 04 § 12). Le format officiel actuel visé est l'arrêté du 24/12/2025 (`registre_csv v1`, `registre_xml v1`, `registre_pdf v1`). S'y ajoutent les exports **intégraux** anti-lock-in (E-25) : `integral_json v1` et `integral_csv v1` (ZIP d'un CSV par table du tenant) — toutes les données de l'exploitation, chemin de génération dédié dans `app/src/lib/server/exports/integral.ts`. Quand un nouveau format tombe :
1. Écrire un **nouvel adaptateur** dans `app/src/lib/server/exports/` (fonction pure `(lignes, méta) → fichier`) — voir `adaptateurs.ts` / `pdf.ts` comme modèles.
2. L'enregistrer dans la table `formats_export` (une nouvelle ligne `(code, version)`), et l'ajouter au tableau `ADAPTATEURS`.
3. L'exposer dans l'écran d'export (`app/src/routes/(app)/app/export/+page.svelte`).
4. **Ne jamais modifier un adaptateur déjà publié** (règle d'immutabilité) : un correctif = une nouvelle version. Le stockage n'a pas à changer — les mentions de l'arrêté sont déjà toutes capturées.

L'export local (hors ligne) a son miroir dans `app/src/lib/client/export-local.ts` : garder les deux en phase pour le CSV.

---

## 6 bis. E-mails : transport GAS, transactionnels et newsletter

### Transport (priorité)
`src/lib/server/email/mailer.ts` choisit le transport dans cet ordre :
1. **Google Apps Script** (`GAS_MAILER_URL` + `GAS_MAILER_SECRET` définis) — Web App déployée sur le compte Google du client. Contrat : `POST { secret, action:'send'|'ping', to, subject, text, from?, attachmentUrl?, attachmentName? }` → `{ ok:true }` / `{ ok:false, error }` (401 = secret invalide, quota = `ok:false, error:'quota'`). Timeout 10 s, **pas de retry** : un échec lève une erreur (même sémantique que SMTP) — les chemins critiques absorbent et loggent. Sonde d'exploitation : `quotaGasMailer()` (action `ping` → quota du jour).
   - **Protocole de redirection (critique)** : le `/exec` d'Apps Script répond 302 après avoir *déposé* le corps côté serveur ; il faut suivre l'URL de `Location` en **GET, sans corps** — ré-émettre le corps en POST sur l'echo provoque un 405. Le mailer applique exactement ça (`redirect: 'manual'` puis GET), et refuse toute réponse en forme de doGet (clé `service`) comme faux positif. Tests de régression : `tests/mailer-gas.test.ts` (bloc « Protocole de redirection »).
   - **Déploiement / mise à jour du script** (`infra/gas/pulvo-mailer.gs`, placeholder dans le dépôt — le vrai secret vit dans le script déployé et dans `.env` du VPS) : coller le code dans le projet Apps Script → Déployer → Gérer les déploiements → crayon → **Nouvelle version** → Déployer. `/exec` sert la VERSION déployée, jamais le code tête ; après chaque nouvelle version, l'endpoint met ~1-2 min à propager (404/405 transitoires). Accès requis : « Exécuter en tant que : Moi » + « Qui a accès : Tout le monde ». Quota du compte Gmail gratuit : **100 e-mails/jour** (la newsletter est plafonnée à 40/jour).
2. **SMTP** (`SMTP_URL`, nodemailer) — repli historique, conservé.
3. **Console** (dev, rien ne part) ; **boîte mémoire** en test (VITEST).

`emailEstConfigure()` indique si un transport réel existe. Pièce jointe : le lead magnet passe `attachmentUrl` (le GAS télécharge et joint le XLSX) en plus du lien dans le corps.

### E-mails transactionnels envoyés
| Déclencheur | Sujet |
|---|---|
| Inscription (endpoint, jeton 48 h créé) | « Bienvenue sur Pulvo — confirmez votre e-mail » |
| `verification/demander` (bandeau E-03) | « Confirmez votre adresse e-mail — Pulvo » |
| `mdp/demander` | réinitialisation (2 h) |
| Lead magnet (`/api/lead-magnet`) | « Votre modèle de registre phytosanitaire (Excel, conforme 2027) » + pièce jointe |
| Invitation membre | lien d'invitation (7 j) |
| Suppression de compte (RGPD) | jeton de confirmation (24 h) |
| Stripe `checkout.session.completed` | « Bienvenue dans Pulvo Standard » |
| Stripe `invoice.payment_failed` | « Votre renouvellement a échoué — action requise » (grâce 14 j) |
| Stripe `customer.subscription.updated` → résiliation programmée | « C'est noté — votre abonnement reste actif jusqu'au [date] » |

Les e-mails Stripe sont **non bloquants** : un échec du mailer est loggé, le webhook reste acquitté. Celui de résiliation ne part qu'à la transition effective (`UPDATE … RETURNING`) : un événement rejoué ne le renvoie pas.

### Newsletter hebdomadaire (opt-out, inscrits d'office)
- **Tâche quotidienne** du planificateur (~04 h 30, après échéances et E-Phy) : sélection des utilisateurs en **formule gratuite** (pas d'abonnement vivant), e-mail vérifié, non désabonnés, pas déjà servis — **40 envois/jour max** (quota Gmail). Sujet : « Pulvo — le geste de la semaine » ; corps : un conseil rotatif parmi 4 (hors ligne, recherche produit, multi-parcelles, export de campagne), rappel Standard 139 €/an, lien de désabonnement obligatoire.
- **Idempotence** : table `newsletter_envois` (PK `(utilisateur_id, semaine)` — semaine ISO `'2026-S32'`), insérée après chaque envoi réussi (migration `0004` ; `utilisateurs.newsletter_desabonne_le` NULL = abonné).
- **Désabonnement stateless** : jeton = HMAC-SHA256(`AUTH_SECRET`, e-mail normalisé), vérifié en temps constant. Page publique `/desabonnement` (load serveur vérifie le lien) → `POST /api/newsletter/desabonnement` ; « Se réabonner » = même endpoint avec `action:'reabonner'`. Idempotent des deux côtés.
- Mention légale : paragraphe dédié dans `/confidentialite`.

---

## 7. Checklist de mise en production

- [ ] **Domaine** configuré (A/AAAA vers le VPS), `infra/Caddyfile` adapté.
- [ ] **TLS** : vérifié automatique via Caddy (https + redirection www).
- [ ] **Secrets** : `AUTH_SECRET` aléatoire, `POSTGRES_PASSWORD` fort, jamais commités.
- [ ] **Stripe live** : produit 139 €/an créé, `STRIPE_PRICE_ID_ANNUEL` renseigné, webhook `https://pulvo.fr/api/webhooks/stripe` configuré et testé (paiement de test réussi → formule passe à Standard).
- [ ] **Rôle base** : en production, faire tourner l'app avec le rôle `pulvo_app` (sans `DELETE`, RLS forcée) plutôt que le superutilisateur — changer le mot de passe de `pulvo_app` créé par la migration 0002 (`ALTER ROLE pulvo_app PASSWORD …`) et pointer `DATABASE_URL` dessus. Le rôle admin reste pour les jobs (purge RGPD, E-Phy).
- [ ] **E-mails** : `GAS_MAILER_URL` + `GAS_MAILER_SECRET` renseignés (transport prioritaire — voir § 6 bis) et un e-mail de vérification arrive réellement ; à défaut `SMTP_URL` en repli.
- [ ] **Backups** : cron `pg_dump` quotidien + copie hors-site testée (faire une restauration à blanc une fois).
- [ ] **Monitoring** : au minimum une sonde HTTP externe sur `https://pulvo.fr` (UptimeRobot gratuit) + surveiller `docker compose logs`. Envisager une alerte sur l'espace disque du VPS.
- [ ] **Jobs quotidiens** : conteneur `cron` up (échéances Stripe + refresh E-Phy s'exécutent à 4 h 30).
- [ ] **RGPD / légal** : compléter les pages `/mentions-legales`, `/confidentialite`, `/cgu` (placeholders `[À COMPLÉTER : …]` à renseigner : raison sociale, hébergeur, délégué éventuel). Vérifier la bannière de vérification e-mail et le parcours de suppression de compte.
- [ ] **Lighthouse** : landing > 90 en performance et accessibilité (voir `docs/09-…` / rapport de la phase 9).
- [ ] **Images** : les 54 visuels dans `app/static/images/` ; **le logo reste à vectoriser proprement** (les SVG actuels encapsulent du PNG — voir `docs/07b-rapport-images.md`).

---

## 7 bis. Sécurité — ce qui est en place (OWASP)

| Risque | Mesure |
|---|---|
| **Force brute** (A07) | Limitation de débit par IP **et** par compte visé : 10 connexions / 5 min puis blocage 15 min ; 5 inscriptions ou demandes de mot de passe / heure. Une connexion réussie efface le compteur. Code : `src/lib/server/securite/limiteur.ts`, réglages dans `REGLES`. |
| **XSS / injection de contenu** (A03) | CSP stricte sans aucune source externe (`script-src 'self'`), posée par `src/hooks.server.ts`. Pulvo auto-héberge polices, images et scripts — aucun tiers à autoriser. |
| **Injection de formule CSV** | Une cellule commençant par `= + - @` est désamorcée par une apostrophe : le registre ouvert dans Excel (par l'exploitant ou par l'administration) n'exécute rien. |
| **Clickjacking** | `frame-ancestors 'none'` + `X-Frame-Options: DENY`. |
| **Vol de session** | Cookie `httpOnly`, `sameSite=lax`, `secure` en production ; jeton de 256 bits stocké **haché** (SHA-256) en base ; révocation serveur possible. |
| **Mots de passe** | argon2id (paramètres OWASP), jamais de mot de passe en clair ni en journal. |
| **Énumération de comptes** | Connexion et « mot de passe oublié » renvoient une réponse identique que le compte existe ou non. |
| **Injection SQL** (A03) | Requêtes paramétrées (postgres.js) ; aucune concaténation ; noms de tables issus d'une liste fermée. |
| **Cloisonnement des exploitations** | Chaque écriture passe par `verifierMembre()` et chaque requête filtre `exploitation_id`. Tests de non-régression inter-tenant dans `tests/registre.test.ts`. |
| **Webhooks Stripe** | Signature vérifiée (`constructEvent`) ; événements idempotents par `stripe_event_id`. |
| **Transport** | HTTPS forcé (redirection 301) + HSTS 1 an. |
| **Surface** | Aucun port de base exposé hors Docker ; conteneur applicatif en utilisateur `node` (non-root) ; `BODY_SIZE_LIMIT` à 1 Mo. |

**Limite connue, à traiter avant d'avoir beaucoup de clients** : la RLS
PostgreSQL est bien créée par la migration `0002`, mais l'application se
connecte avec un rôle **superutilisateur**, qui contourne toute RLS. Le
cloisonnement repose donc aujourd'hui sur la couche applicative (systématique et
testée), pas sur la base. Pour activer la ceinture : créer le rôle `pulvo_app`
(déjà prévu, sans `DELETE`), y pointer `DATABASE_URL`, et ouvrir chaque
transaction par `SET LOCAL app.exploitation_id`. C'est un chantier à part
entière (toutes les requêtes passent aujourd'hui hors transaction).

---

## 8. Ce qui reste ouvert (dette connue, non bloquant pour le lancement)

- **Logo** à refaire en vrai vectoriel (SVG géométrique) — cf. `docs/07b-rapport-images.md`.
- **Blog** : la route `/blog/[slug]` est en ligne et le 1er article est publié (« Fin du registre phyto papier : ce qui change exactement au 1ᵉʳ janvier 2027 ») ; les 17 autres articles sont listés dans `app/src/lib/contenu/articles.ts` avec `publie: false`, le contenu reste à rédiger (les 5 pages piliers, elles, sont écrites). Un article passé à `publie: true` rejoint automatiquement le sitemap.
- **Remboursement Stripe à la suppression RGPD** : l'abonnement est marqué `remboursee_rgpd`, mais le remboursement réel via l'API Stripe est un TODO opérationnel documenté.
- **Avertissements Svelte** (`state_referenced_locally` dans `FormulaireTraitement.svelte`) : bénins (props stables), à nettoyer un jour.
- **Vidéos livrées** : `pulvo-demo.mp4` (+ `pulvo-demo.vtt`), `onboarding-parcelle.mp4`, `onboarding-saisie.mp4` sont dans `app/static/videos/` (produites par `app/scripts/enregistre-videos.mjs` + `monte-videos.mjs` depuis le compte démo).
- **Déconnexion** : IndexedDB et caches SW purgés (appareil partagé), purge bornée à 6 s ; la synchro est relancée par `chargerSession` (régression « registre vide après reconnexion » corrigée) et l'accueil affiche un squelette « Récupération de votre registre… » tant que le premier tirage n'est pas fait. Diagnostic rejouable : `node scripts/diagnostic-deconnexion.mjs` (preview en cours sur :4178).

---

## 9. On teste ensemble

Quand tu es prêt, on déroule les parcours critiques toi aux commandes, moi en support :
1. **Inscription → onboarding → saisie** d'un traitement (< 5 min chrono).
2. **Mode avion** : couper le réseau, saisir, voir le badge « En attente », rétablir, voir la synchro.
3. **Export** : vérifier l'e-mail, renseigner le SIRET, télécharger PDF + CSV, ouvrir le CSV dans un tableur.
4. **Passage payant** : atteindre le mur des 3 parcelles, payer en mode test Stripe, vérifier le retour à Standard.
5. **Suppression de compte** : vérifier l'avertissement réglementaire et l'e-mail de confirmation.

Dis-moi quand tu veux commencer.
