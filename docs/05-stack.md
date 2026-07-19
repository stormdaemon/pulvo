# Pulvo — Stack technique

> **Document 05 — Analyse comparative backend, challenge du « full JS », architecture frontend PWA, recommandation ferme d'infrastructure.**
> Version 1.0 — 16 juillet 2026. S'appuie sur `01-concept.md` (périmètre V1, risques R6/R8, coûts fixes < 100 €/mois) et `03-parcours-utilisateurs.md` (E-01 à E-26, notamment E-12 à E-14 pour la synchronisation et E-16/E-17 pour l'export).
> Statut : **proposition — rien n'est acté tant que le fondateur n'a pas validé** (voir encadré final).

---

## 0. Cadrage : qu'est-ce qu'on choisit, exactement ?

Avant de comparer des langages, posons ce que le serveur de Pulvo fait réellement :

1. **CRUD authentifié** : exploitations, parcelles, utilisateurs, lignes de registre (soft delete + journal).
2. **Point de synchronisation** : réception de batchs de mutations idempotentes (UUID clients), résolution « dernier écrit gagne » + journal, renvoi d'un delta par curseur. C'est le chantier critique R8 — mais sa difficulté est **protocolaire** (conception, invariants, tests), pas computationnelle.
3. **Stripe** : Checkout, portail client, webhooks (`checkout.session.completed`, `invoice.payment_failed`, etc.), idempotence des souscriptions.
4. **Miroir E-Phy** : job planifié qui télécharge l'open data ANSES, valide le schéma, publie des versions diffables aux clients.
5. **Exports** : archive intégrale JSON + CSV côté serveur (E-25). **Le registre conforme CSV/PDF (E-16/E-17) est généré localement sur l'appareil** — ce point, fixé dans le parcours, pèse lourd dans la décision ci-dessous.
6. **Transactionnel** : e-mails de vérification, relances, factures.

Ordres de grandeur de charge à l'objectif 24 mois (1 000 abonnés, `01-concept.md` § 4.3) : usage saisonnier, quelques milliers de mutations par **jour** en pic de saison, des batchs de sync de quelques dizaines de lignes, quelques exports serveur par jour. Soit, en pointe réaliste : **moins de 10 requêtes/seconde**. Aucune des quatre stacks comparées n'est même effleurée par cette charge. Ce constat désamorce d'avance la moitié du débat performance.

Contraintes non négociables du commanditaire :

- **Développeur solo** maîtrisant Rust et le full-stack JS/TypeScript, Svelte/Vite en particulier.
- **Un seul petit VPS**, coûts fixes totaux < 100 €/mois.
- **Maintenance minimale** : un SaaS de conformité ne doit pas planter, et l'astreinte, c'est lui.
- **Développement assisté par agents IA** (Claude Code) : la boucle éditer → compiler → tester doit être rapide et l'écosystème bien couvert par les LLM.
- **TDD strict** prévu en phase 8.

---

## 1. Analyse comparative backend

### 1.1 Option A — Rust / Axum

**Pour.**
- Performance et empreinte mémoire imbattables : un binaire Axum + SQLx tient dans 20–50 Mo de RAM. Sur le critère « petit VPS », c'est l'optimum absolu.
- Fiabilité par construction : pas de `undefined is not a function` en production, exhaustivité des `match`, `Option`/`Result` forcent le traitement des cas d'erreur. Pour un produit de conformité, l'argument est réel.
- Le fondateur connaît bien Rust : pas de coût d'apprentissage du langage lui-même.
- `cargo test` + le typage font un excellent socle TDD ; les refactorings sont sereins.
- Maintenance long terme : un projet Axum/SQLx compilé aujourd'hui recompilera dans trois ans avec très peu de churn.

**Contre.**
- **Stripe : pas de SDK officiel.** Le crate de référence, [`async-stripe`](https://github.com/arlyon/async-stripe), est communautaire. Il est activement maintenu (code régénéré chaque semaine sur l'API Stripe) mais il est **en pleine réécriture majeure** (branche `next`, éclatement en crates `async-stripe-*`, versions 1.0.0-alpha/rc) : API instable entre versions, temps de compilation historiquement lourds (l'un des objectifs affichés de la réécriture est justement de faire passer le build de ~4 min à ~50 s). Miser la brique la plus sensible du business (facturation, webhooks) sur un crate communautaire en refonte, c'est accepter un risque de migration forcée au pire moment.
- **PDF : faisable mais artisanal.** [`typst`](https://typst.app/blog/2025/automated-generation/) en bibliothèque ou [`printpdf`](https://github.com/fschutt/printpdf)/`genpdf` fonctionnent, mais rien n'égale la productivité des générateurs JS pour un document tabulaire. (Atténuation : le PDF du registre est généré côté client de toute façon — voir § 1.6.)
- **Duplication de la logique métier.** C'est l'argument massue, détaillé au § 2.3 : validation, formats d'export, sémantique de résolution de conflit devraient exister en TypeScript (client) **et** en Rust (serveur), avec obligation de stricte équivalence.
- Vélocité : même pour un dev Rust expérimenté, le débit sur du CRUD + intégrations (Stripe, e-mails, jobs) est nettement inférieur à TS — plus de code cérémoniel, moins de bibliothèques « il y a un paquet pour ça », temps de compilation qui ralentissent la boucle des agents IA.
- LLM : les agents produisent du Rust correct mais bouclent plus souvent (borrow checker, lifetimes, trait bounds) et chaque itération paie le coût de `cargo check`. Le corpus d'entraînement TS/Node est sensiblement plus dense.

### 1.2 Option B — Go

**Pour.**
- Le meilleur rapport simplicité/robustesse du marché : binaire statique, ~30–80 Mo de RAM, déploiement trivial, GC sans réglage à cette échelle.
- **SDK Stripe officiel** (`stripe-go`), maintenu par Stripe.
- Stabilité légendaire du langage et de la stdlib : un service Go écrit en 2026 se maintient en 2031 quasiment sans intervention. Sur le critère « maintenance minimale en solo », Go est excellent.
- Très bien couvert par les LLM (code idiomatique simple, peu de pièges), compilation quasi instantanée : boucle agent rapide.

**Contre.**
- **Le fondateur ne connaît pas Go.** Le langage s'apprend en deux semaines, mais l'idiomatique (gestion d'erreurs, interfaces, organisation de projet, écosystème de test) prend des mois. En solo avec une échéance marché (lancement octobre 2026), c'est un handicap sec.
- Même problème de duplication de la logique métier que Rust (§ 2.3).
- Expressivité du typage inférieure à Rust et TS : pas d'unions discriminées, la modélisation fine des états de sync (le cœur du produit) y est plus verbeuse et moins vérifiée.
- PDF côté serveur : correct (`gofpdf`, etc.) sans plus — point mineur ici.

Go serait la bonne réponse pour une **équipe** qui cherche le plus petit dénominateur commun maintenable. Pour **ce** solo-là, il cumule le coût d'apprentissage sans apporter ce que Rust apporte déjà (il le connaît) ni ce que TS apporte (le partage de code).

### 1.3 Option C — Node.js / TypeScript

**Pour.**
- **Un seul langage du champ de formulaire à la ligne SQL.** Les schémas de validation (Zod), les types du protocole de sync, les générateurs d'export CSV/PDF, la logique de campagne et de quotas s'écrivent **une fois** et s'exécutent côté client (PWA offline) et côté serveur. Pour un produit dont le risque n°1 (R8) est une divergence de sémantique entre client et serveur, c'est un avantage architectural, pas un confort.
- **SDK Stripe officiel de première classe** (`stripe-node`) : c'est la plateforme de référence de Stripe, chaque exemple de leur documentation est en TS.
- Écosystème exports inégalé : `csv-stringify`, `fast-xml-parser`/`xmlbuilder2` (pour le futur format réglementaire, risque R1), `pdfmake`/`pdf-lib` (qui tournent aussi dans le navigateur — encore le partage de code), `archiver` pour le zip E-25.
- Vélocité maximale pour ce fondateur : il est chez lui, l'outillage (Vite, Vitest, pnpm) est celui du frontend.
- LLM : TypeScript est l'écosystème le mieux couvert par les agents de code, avec une boucle de feedback quasi instantanée (pas de compilation lourde, typecheck incrémental).
- TDD : Vitest est rapide et agréable ; `fast-check` (property-based testing) est idéal pour marteler le protocole de sync ; Playwright pilote les scénarios offline de bout en bout.

**Contre.**
- **RAM : 250–400 Mo** pour un process Node chargé, contre 30 Mo en Rust/Go. Réel, mais à relativiser : PostgreSQL consommera davantage, et le tout tient très à l'aise dans un VPS à 4–8 Go facturé quelques euros (§ 4.6).
- Fiabilité runtime : TypeScript n'existe plus à l'exécution. Une donnée mal validée en bordure traverse le système. Atténuations obligatoires : `strict: true`, Zod à **toutes** les frontières (HTTP, webhooks, fichiers E-Phy), pas de `any`, tests. C'est une discipline, pas une garantie de compilateur — c'est le vrai point faible face à Rust.
- Churn de l'écosystème npm : dépendances qui bougent, risque supply chain. Atténuations : surface de dépendances volontairement minuscule, lockfile, mises à jour groupées et testées. Discipline encore.
- Mono-thread : sans objet à < 10 req/s ; les exports lourds éventuels partent dans un `worker_thread`.

### 1.4 Option D — Elixir / Phoenix

**Pour.**
- OTP est la meilleure machine à fiabilité de l'industrie (supervision, redémarrages propres) ; Phoenix est très productif ; ExUnit est un excellent cadre TDD.
- Bonne tenue en RAM et en concurrence pour la catégorie « VM managée ».

**Contre — élimination rapide.**
- Le fondateur ne connaît ni Elixir ni la BEAM : coût d'apprentissage supérieur à Go (paradigme fonctionnel + OTP + outillage).
- Stripe communautaire (`stripity_stripe`), écosystème PDF/XML plus mince, couverture LLM la plus faible des quatre.
- Les super-pouvoirs d'OTP (millions de connexions, temps réel distribué) ne servent à rien à un registre CRUD à 10 req/s.

**Écartée.** Excellente stack, mauvais casting pour ce produit et ce profil.

### 1.5 Tableau de synthèse noté

Notes sur 5. Les critères sont ceux du commanditaire, plus deux critères imposés par le produit lui-même (partage de code avec la PWA, aptitude des LLM).

| Critère | Rust / Axum | Go | Node / TS | Elixir / Phoenix |
|---|:---:|:---:|:---:|:---:|
| Performance brute | **5** | 4 | 3 | 3 |
| RAM / coût sur petit VPS | **5** | **5** | 3 | 3 |
| Vélocité de dev en solo (pour CE profil) | 3 | 3 | **5** | 2 |
| Maintenance long terme (churn, astreinte) | 4 | **5** | 3 | 4 |
| Fiabilité (classes de bugs évitées) | **5** | 4 | 3 | **5** |
| Écosystème Stripe / PDF / CSV / XML | 3 | 4 | **5** | 3 |
| Adéquation TDD strict (phase 8) | **5** | 4 | 4 | 4 |
| Fiabilité du code produit par agents IA | 3 | 4 | **5** | 3 |
| Partage de code avec la PWA (validation, exports, sync) | 2 | 1 | **5** | 1 |
| **Total (sur 45)** | **35** | **34** | **36** | **28** |

**Lecture honnête du tableau : le total brut est un match serré Rust/Go/Node — et c'est précisément pourquoi il ne faut pas décider au total brut.** Les critères ne pèsent pas pareil pour Pulvo :

- Les deux critères où Node perd le plus (performance, RAM) sont **non contraignants** : à 10 req/s, l'écart entre 30 Mo et 400 Mo de RAM se paie environ 4 € par mois de VPS en plus. C'est le prix d'un café.
- Les trois critères où Node gagne (vélocité solo, partage de code, agents IA) sont **contraignants** : ils déterminent si le produit sort avant octobre 2026 et si le protocole de sync a une seule implémentation ou deux à garder synchrones à la main.

Pondérez les critères par « est-ce que ça peut faire échouer le projet ? » et Node/TypeScript gagne nettement.

### 1.6 Le fait d'architecture qui verrouille la décision

Le parcours E-17 (`03-parcours-utilisateurs.md`) fixe que **l'export du registre conforme est généré localement, sur l'appareil, hors ligne, en moins de 5 secondes**. Conséquence inévitable : les générateurs CSV et PDF, la sérialisation des mentions obligatoires, la logique de période et de campagne **doivent exister en JavaScript/TypeScript**, quel que soit le backend.

De même, la résolution de conflit « dernier écrit gagne + journal » (E-14) s'exécute côté serveur à la réception des batchs, mais le client doit en **prédire exactement le résultat** pour afficher un état cohérent avant synchronisation.

Avec un backend Rust ou Go, chacune de ces briques existe donc **deux fois**, dans deux langages, avec une exigence d'équivalence stricte — et chaque divergence est précisément un bug de la classe R8 (« perte ou doublon de données = perte de confiance fatale »). L'alternative « domaine en Rust compilé en WASM, partagé client/serveur » existe sur le papier ; en pratique elle ajoute une chaîne d'outillage (wasm-bindgen, interop IndexedDB/Dexie, debugging opaque) que rien ne justifie ici. **Écartée.**

---

## 2. Le challenge honnête : « je doute qu'un full JS soit le meilleur choix »

Tu as demandé à être challengé, y compris contre ton intuition. Voici le verdict, sans coussin : **ton doute est légitime en général et faux en particulier — pour CE produit, le full TypeScript est le bon choix, et un backend Rust serait une erreur de gestion de projet.** Détail du raisonnement.

### 2.1 Où tu as raison

1. **La fiabilité runtime de JS est objectivement inférieure.** TypeScript s'efface à l'exécution ; Rust t'aurait donné l'exhaustivité des `match`, des états impossibles irreprésentables, zéro exception nulle. Pour un produit de conformité, cette préoccupation est saine. Elle se compense — Zod aux frontières, `strict: true`, TDD, property-based testing — mais par de la **discipline**, pas par le compilateur. C'est un vrai coût de vigilance permanent, et il faut l'assumer en connaissance de cause.
2. **Le churn npm est réel.** Dépendances qui cassent en mineure, attaques supply chain, frameworks à la mode. Un service Go ou Rust laissé deux ans sans contact redémarre ; un service Node de 200 dépendances, rarement. La parade est une politique de dépendances spartiate (cf. § 4.10) — encore de la discipline.
3. **« Rapide et puissant » : oui, Rust écrase Node.** Sur un produit compute-bound ou à forte concurrence, ton instinct serait le bon.

### 2.2 Où tu as tort

1. **Erreur de catégorie sur le produit.** Pulvo n'est pas « un produit d'ampleur, rapide et puissant » au sens systèmes. C'est un registre : CRUD, un protocole de sync, des exports, Stripe. La charge cible à 24 mois est de l'ordre de **10 req/s en pointe saisonnière**. Le facteur 10–50× de performance de Rust s'applique à une grandeur qui ne contraint rien. Tu optimiserais la variable libre du problème.
2. **La difficulté de Pulvo n'est pas là où Rust aide.** Le chantier critique (R8) est la **conception du protocole** : idempotence, ordre des mutations, curseurs, tombstones, sémantique LWW + journal, quotas au downgrade. Ce sont des bugs de **logique métier**, que le borrow checker ne voit pas et que seuls les tests attrapent — dans n'importe quel langage. Rust protège magistralement contre des classes de bugs (mémoire, data races) qui **n'existent pas** dans un serveur CRUD à un seul process devant PostgreSQL.
3. **Tu comptes le coût de Node, pas le coût de Rust.** Le vrai prix d'un backend Rust pour toi, sur ce produit : (a) la **double implémentation** de la validation, des exports et de la sémantique de conflit (§ 1.6) — le pire endroit possible pour introduire de la divergence ; (b) **Stripe sur un crate communautaire en pleine réécriture** ([`async-stripe`](https://github.com/arlyon/async-stripe) est sérieux et régénéré chaque semaine, mais sa refonte `next` casse l'API — comparé au SDK officiel `stripe-node`, c'est un risque que la brique facturation ne devrait pas porter) ; (c) une vélocité divisée par un facteur significatif sur les 80 % du code qui sont de l'intégration banale, y compris dans la boucle des agents IA. Estimation franche : **le backend Rust te coûte 1,5× à 2× le temps de développement pour éliminer peut-être 15–20 % des incidents runtime — lesquels, dans un système correctement testé, sont déjà les moins probables.** Avec un lancement visé en octobre 2026, ce temps est ta ressource la plus rare.
4. **« Full JS » n'est pas « JS des années 2015 ».** Ce qui est proposé n'est pas un tas de callbacks non typés : c'est TypeScript strict de bout en bout, validation par schémas à chaque frontière, une couche domaine pure et testée, une base de dépendances minimale. Le full-TS discipliné d'un solo est plus fiable que le Rust + TS de deux moitiés d'application qui doivent rester d'accord.

### 2.3 La phrase à retenir

**Ton registre a UN protocole de synchronisation et UN format d'export. Ils doivent avoir UNE implémentation.** Comme le client est nécessairement en TypeScript (PWA, exports locaux), c'est le serveur qui doit venir au TypeScript — pas l'inverse. Rust reste le bon outil pour un autre produit ; garde-le pour un éventuel outil interne de traitement E-Phy si un jour le volume l'exige (il ne l'exigera probablement jamais).

---

## 3. Frontend : la PWA offline-first

### 3.1 Framework : SvelteKit 2 + Svelte 5 — sans hésitation

- Tu maîtrises Svelte/Vite : vélocité maximale, zéro apprentissage.
- Svelte produit les bundles les plus légers des frameworks majeurs — décisif pour la contrainte « landing < 300 Ko » (E-01) et pour un Android d'entrée de gamme en 3G de campagne (persona Jean-Marc).
- SvelteKit fournit le routage, le SSR de la landing (SEO « registre phyto 2027 », cf. `02-seo.md`), les routes serveur (`+server.ts`) et un [support natif des service workers](https://vite-pwa-org.netlify.app/frameworks/sveltekit.html).
- Alternatives écartées : **React/Next** (bundles plus lourds, aucun avantage pour toi), **SolidStart** (écosystème plus jeune, aucun gain déterminant), **Nuxt/Vue** (même raisonnement).

### 3.2 Service worker : écrit à la main sur le module natif de SvelteKit

**Recommandation : service worker maison (~150 lignes) via le module natif `$service-worker` de SvelteKit, plutôt que `@vite-pwa/sveltekit`/Workbox.**

Justification : le besoin de cache de Pulvo est **volontairement trivial**, parce que les données ne transitent pas par HTTP en usage courant — elles vivent dans IndexedDB. Le service worker ne sert que l'app shell :

| Ressource | Stratégie |
|---|---|
| App shell (JS/CSS/HTML buildés, fournis par `$service-worker`) | **Precache à l'installation, cache-first** ; nouvelle version = nouveau cache versionné, purge de l'ancien à l'activation |
| Polices, icônes, manifest | Precache, cache-first |
| API (`/api/*`, `/sync`) | **Network-only, jamais de cache HTTP.** La persistance offline est le travail de Dexie, pas du service worker — mélanger les deux est la source classique de bugs d'états fantômes |
| Pages marketing (landing) | Network-first avec fallback cache (confort, non critique) |

Mise à jour applicative : détection du nouveau service worker, bandeau discret « Une mise à jour est disponible — [Recharger] », jamais de `skipWaiting` sauvage pendant une saisie (risque de casser un brouillon). [`@vite-pwa/sveltekit`](https://github.com/vite-pwa/sveltekit) est maintenu et sérieux, mais c'est une couche de génération Workbox au-dessus d'un besoin qui tient en 150 lignes lisibles et testables — pour un produit dont l'offline est le cœur, tu veux **comprendre chaque ligne de ton service worker**. Manifest PWA écrit à la main (une fois, statique).

Contrainte iOS assumée : pas de Background Sync API sur Safari — la sync ne tourne qu'application ouverte (déclencheurs : événement `online`, ouverture, minuterie 15 min, conformes à E-12). Sur Android/Chrome (persona principal), Background Sync est disponible en bonus. Vigilance iOS : IndexedDB peut être purgé après ~7 jours d'inactivité Safari en onglet, mais **l'installation sur l'écran d'accueil (E-07) + `navigator.storage.persist()`** protègent le stockage — c'est une raison produit de pousser l'installation, pas seulement du confort.

### 3.3 IndexedDB : Dexie 4 — confirmé

**Recommandation : [Dexie.js 4](https://dexie.org/)** (maintenu activement, ~1,5 M de téléchargements/semaine, v4.4.x).

- Schéma déclaratif versionné avec migrations — indispensable pour faire évoluer le stockage local d'une PWA installée chez des utilisateurs qui n'ouvrent l'appli qu'en saison.
- Transactions multi-tables propres (écrire la ligne de registre **et** l'entrée d'outbox dans la même transaction : c'est l'invariant anti-R8 n°1).
- `liveQuery()` s'intègre naturellement aux stores Svelte : le registre E-08 se met à jour tout seul quand la sync écrit.
- Testable sous Vitest avec `fake-indexeddb` (TDD phase 8).

Écartés : **`idb`** (excellent mais bas niveau : tu réécrirais à la main ce que Dexie fournit — plus de code à toi = plus de bugs à toi) ; **RxDB** (son moteur de réplication est séduisant mais impose SA sémantique de sync, or la nôtre est réglementaire et spécifique — append-only, soft delete, journal d'audit — et ses fonctionnalités avancées sont sous licence payante) ; **IndexedDB nu** (non).

Tables locales principales : `traitements`, `parcelles`, `exploitation`, `ephy_produits` (réplica versionné), `outbox` (file de mutations), `sync_meta` (curseurs, horodatages), `brouillons`.

### 3.4 Stratégie de synchronisation (le chantier R8)

Conception ferme, à implémenter en TDD avec tests property-based (`fast-check`) :

1. **File d'attente locale (outbox).** Toute écriture utilisateur = une mutation `{mutation_id: UUIDv7 client, entity_id: UUID client, type, payload, horodatage appareil, seq local}` ajoutée à `outbox` **dans la même transaction Dexie** que l'écriture locale. L'interface lit toujours l'état local : l'enregistrement « réussit » en < 1 s, réseau ou pas (E-09).
2. **Push par batch.** `POST /api/sync` envoie les mutations en ordre `seq`. Le serveur tient une table `mutations_appliquees(mutation_id)` : une mutation déjà vue est acquittée sans effet (**idempotence totale** — un batch peut être rejoué à l'infini, coupé au milieu, doublé ; jamais de double ligne, conformément à E-12).
3. **Acquittement par mutation, pas par batch.** Réponse : liste d'acks + éventuels rejets typés (ex. quota downgrade, cas E-13 « À vérifier »). Une mutation rejetée reste locale et visible, jamais détruite.
4. **Pull par curseur.** Le client envoie son `curseur` (id de journal serveur monotone) ; le serveur renvoie le delta (lignes modifiées, tombstones de soft delete, version E-Phy). Pas de diff par horodatage mural côté serveur — les horloges d'appareils ne servent qu'à la règle LWW métier, pas au transport.
5. **Conflits.** Uniquement sur modification concurrente d'une même ligne (les créations ont des UUID distincts, E-14). Résolution serveur : LWW à la ligne sur l'horodatage de modification appareil, version perdante archivée dans le journal de la ligne, drapeau « conflit résolu » redescendu au client (pastille bleue). Le client applique **la même fonction de résolution** (module TS partagé) pour l'affichage optimiste — une seule implémentation de la sémantique, cf. § 1.6.
6. **Reprise et robustesse.** Retry avec backoff exponentiel + jitter, plafonné ; reprise au premier non-acquitté ; batchs bornés (50 mutations) pour survivre aux timeouts 3G ; déclencheurs conformes à E-12 (retour réseau, ouverture, 15 min, bouton manuel E-13).
7. **Horloge.** L'heure appareil est enregistrée telle quelle (donnée de registre) ; le serveur ajoute son propre horodatage de réception au journal — les deux sont conservés, l'audit tranche.

### 3.5 Réplica E-Phy local

Le serveur publie des **versions numérotées** du référentiel (job quotidien : téléchargement data.gouv.fr, validation de schéma, diff). Le client télécharge le delta quand une version plus récente existe (à la sync). Recherche locale (E-10) : normalisation accents/casse/tirets à l'indexation, index par préfixes dans Dexie, tolérance d'une faute par distance d'édition sur les candidats — 15–20 000 produits, ça tient en mémoire sans bibliothèque de recherche dédiée.

---

## 4. Recommandation finale — ferme

### 4.1 Vue d'ensemble

**Un monolithe TypeScript : application SvelteKit unique (adapter-node), servant la PWA, la landing SSR et l'API (`/api/*` en `+server.ts`), un process Node, PostgreSQL à côté, Caddy devant, le tout en Docker Compose sur un VPS Hetzner.** Pas de microservices, pas de serverless, pas de file de messages, pas de Kubernetes. La stack tient sur une ligne et redémarre avec `docker compose up -d`.

| Couche | Choix ferme | Écarté (et pourquoi) |
|---|---|---|
| Langage | **TypeScript strict partout** | Rust backend (§ 2), Go (§ 1.2), Elixir (§ 1.4) |
| Framework | **SvelteKit 2 / Svelte 5, adapter-node, monolithe front + API** | API séparée Fastify/Hono : un deuxième déployable et un contrat HTTP interne à maintenir, sans bénéfice à cette échelle |
| Domaine partagé | Modules purs dans `src/lib/shared/` (types, schémas Zod, générateurs d'export, résolution de conflit) — importables client ET serveur, zéro dépendance d'E/S | Monorepo multi-packages : cérémonie inutile pour un seul déployable |
| BDD | **PostgreSQL 17** — pressenti confirmé | SQLite + Litestream : honnêtement viable à cette échelle, mais Postgres gagne sur l'outillage de sauvegarde/restauration éprouvé, les migrations, la voie de sortie vers du managé, et la connaissance LLM. MySQL : aucun avantage |
| ORM / requêtes | **Drizzle ORM** : schéma en TS, migrations SQL générées et lisibles, requêtes typées proches du SQL, très bien maîtrisé par les LLM | Prisma (couche runtime plus lourde, migrations plus opaques, moteur historique complexe) ; Kysely (très bon, mais pas de couche schéma/migrations intégrée — second choix honorable si tu préfères écrire ton SQL) |
| Validation | **Zod** à toutes les frontières (API, webhooks Stripe, fichiers E-Phy, imports) | — |
| Auth | **Better Auth** (e-mail + mot de passe, vérification e-mail, sessions en BDD via cookie httpOnly, adaptateur Drizzle) | Lucia (dépréciée en tant que bibliothèque) ; OAuth social (inutile pour ce public) ; auth maison : plan B parfaitement tenable (~300 lignes) si Better Auth te déplaît à l'essai |
| Paiement | **Stripe Checkout hébergé + portail client + webhooks** (`stripe-node` officiel), idempotence par `checkout.session.id`, réconciliation par cron quotidien | Formulaire carte intégré (PCI, confiance — E-20 impose Checkout de toute façon) |
| PDF/CSV (registre) | **`pdfmake`** (layout tabulaire déclaratif) + `csv-stringify`, exécutés **dans le navigateur** (E-17) et réutilisables côté serveur | `pdf-lib` (bas niveau, pas de moteur de mise en page) ; Puppeteer/HTML-to-PDF (un Chrome headless sur le VPS : non) |
| E-mails | **Brevo** (français, SMTP/API, gratuit jusqu'à 300/jour puis bon marché) | Postmark : meilleure délivrabilité pure, plus cher — bascule si les taux de délivrance vers orange.fr/gmail déçoivent |
| Jobs planifiés | Cron **in-process** (`node-cron`) : sync E-Phy quotidienne, réconciliation Stripe, relances — acceptable car instance unique ; chaque job pingue healthchecks.io | Worker séparé, BullMQ + Redis : une brique de plus sans besoin |

### 4.2 Hébergement

- **VPS : Hetzner Cloud CX32 — 4 vCPU, 8 Go de RAM, 80 Go NVMe, ~8 €/mois**, datacenter Falkenstein ou Nuremberg (UE, RGPD conforme avec DPA standard). Le CX22 (4 Go, ~4 €) suffirait techniquement ; les ~4 € d'écart paient un environnement de **staging** co-hébergé (second compose, sous-domaine) et une marge qui évite toute gymnastique mémoire. C'est le meilleur euro dépensé de la stack.
- Alternative souveraineté : **Scaleway ou OVH** (France) si « hébergé en France » devient un argument commercial auprès du public agricole — à prix comparable, qualité d'API moindre chez OVH. Décision marketing plus que technique (voir encadré).
- **Reverse proxy : Caddy 2** — TLS Let's Encrypt automatique, config de 15 lignes, HTTP/2-3, en-têtes de sécurité. Écartés : nginx (config manuelle des certificats), Traefik (pensé pour des besoins dynamiques qu'on n'a pas).
- **Conteneurs : Docker Compose** (`app`, `postgres`, `caddy`) + `restart: always`. Écarté : K3s/Kubernetes (évidemment), déploiement systemd nu (possible, mais Compose fige les versions et rend le VPS reconstructible en 30 minutes).

### 4.3 CI/CD — GitHub Actions

1. Sur PR : typecheck, lint, **Vitest** (domaine partagé, résolution de conflit, générateurs d'export — avec `fast-check` sur le protocole de sync), tests d'intégration API contre un Postgres de service, **Playwright** (parcours E-01→E-09 dont scénarios offline via `context.setOffline(true)`).
2. Sur tag : build de l'image Docker, push sur GHCR, déploiement par SSH (`docker compose pull && up -d`), migrations Drizzle exécutées au démarrage, healthcheck post-déploiement, rollback = re-tag de l'image précédente.
3. Staging déployé sur chaque merge vers `main`, production sur tag manuel. En solo, le tag manuel est ton bouton « je suis là et je regarde ».

### 4.4 Monitoring / alerting (calibré astreinte solo)

- **Sentry** (tiers gratuit) : erreurs front (PWA — c'est là que vivent les bugs de sync côté client) et back, avec release tracking.
- **Uptime externe : Better Stack ou UptimeRobot** (gratuit) sur `https://pulvo.fr/api/health` (vérifie Node + Postgres) — alerte e-mail + push. Le monitoring ne doit **pas** habiter le VPS qu'il surveille.
- **healthchecks.io** (gratuit) : chaque cron (E-Phy, backup, réconciliation Stripe) pingue à la fin ; silence = alerte. C'est le filet des jobs, la panne la plus sournoise du solo.
- Logs : JSON structuré (pino) vers stdout, `docker logs` + rotation. Pas de stack Grafana/Loki/Prometheus en V1 : c'est de la maintenance, pas de la valeur.
- Métrique produit critique (R8) : compteur d'anomalies de sync (rejets, conflits, batchs incomplets) exposé sur un endpoint admin — seuil = alerte e-mail.

### 4.5 Sauvegardes (produit de conformité : c'est un chantier de premier rang)

- **`pg_dump` chiffré (age) toutes les nuits** vers **deux destinations hors VPS** : Hetzner Storage Box (BX11, ~4 €/mois) + Backblaze B2 (quelques centimes). Rétention : 30 quotidiennes, 12 mensuelles.
- **Test de restauration mensuel scripté** : job CI qui restaure le dernier dump dans un Postgres jetable et exécute des assertions (comptes, lignes de registre, intégrité du journal). Une sauvegarde non testée n'existe pas — et R6 dit que l'obligation légale de conservation repose sur toi.
- Snapshots Hetzner hebdomadaires du VPS entier (reconstruction rapide).
- Rappel : les données clients existent aussi **sur leurs appareils** (IndexedDB) et dans leurs exports — c'est une redondance de fait, pas une stratégie.

### 4.6 Budget RAM estimé sur le VPS (CX32, 8 Go)

| Composant | RAM estimée |
|---|---|
| OS + systemd + Docker | ~350 Mo |
| PostgreSQL 17 (shared_buffers 1 Go, prod) | ~1,2 Go |
| Node / SvelteKit (prod) | ~350 Mo |
| Caddy | ~50 Mo |
| Staging (app + postgres allégés) | ~600 Mo |
| Pointes transitoires (pg_dump, build E-Phy, exports zip) | ~500 Mo |
| **Total en charge** | **~3 Go** |
| **Marge libre** | **~5 Go** |

Même sur un CX22 (4 Go, sans staging co-hébergé), la prod tient à ~2 Go avec marge. Le « surcoût RAM de Node » — l'argument central anti-JS sur petit VPS — se chiffre donc à **environ 300 Mo, soit ~4 €/mois d'écart de gamme**. Budget infra total : VPS ~8 € + Storage Box ~4 € + B2 ~1 € + domaine ~1 € + Brevo 0–20 € = **~15–35 €/mois**, très en dessous du plafond de 100 € fixé dans le concept.

### 4.7 Ce que cette stack n'a PAS (et c'est voulu)

Redis, files de messages, microservices, GraphQL, Kubernetes, serverless, CDN payant, feature flags SaaS, framework CSS lourd. Chaque brique absente est une astreinte absente. La règle pour en ajouter une : une douleur mesurée en production, pas une anticipation.

---

## 5. Décision

> ### Cette stack n'est pas actée tant que tu n'as pas dit OUI.
>
> **La décision structurante — celle qui engage tout :**
> 1. **Abandon de Rust côté serveur au profit du monolithe TypeScript/SvelteKit.** C'est le cœur de ce document (§ 2). Si tu la refuses, tout le § 4 est à rejouer. Dis-le explicitement : OUI ou NON.
>
> **Les décisions secondaires, tranchées ici mais ouvertes à ton veto :**
> 2. **Monolithe SvelteKit (API en `+server.ts`)** vs API Node séparée (Fastify/Hono) — j'ai tranché monolithe pour un seul déployable ; si tu veux une frontière HTTP explicite entre front et back, c'est défendable, dis-le maintenant (coût : +1 déployable, +1 contrat à maintenir).
> 3. **Better Auth** vs sessions maison (~300 lignes) — jeune bibliothèque vs code à toi ; les deux sont tenables, j'ai tranché Better Auth pour ne pas réécrire vérification e-mail + reset + invitations multi-utilisateurs.
> 4. **Drizzle** vs Kysely — si tu préfères écrire ton SQL à la main avec juste du typage, Kysely est le second choix légitime.
> 5. **Hetzner (UE/Allemagne)** vs Scaleway/OVH (France) — question d'argument commercial « hébergé en France » plus que technique. À trancher avant l'achat du VPS.
> 6. **CX32 8 Go avec staging co-hébergé (~8 €)** vs CX22 4 Go prod seule (~4 €).
> 7. **Brevo** vs Postmark pour le transactionnel — délivrabilité vers orange.fr/gmail à surveiller dès les premiers envois.
> 8. **Service worker maison** vs `@vite-pwa/sveltekit` — j'ai tranché maison pour la lisibilité totale du composant le plus critique ; si tu préfères l'outillage Workbox (prompt de mise à jour fourni), c'est réversible tant que la règle « jamais de cache HTTP pour les données » est respectée.
>
> Réponds point par point (un « OK tout » vaut validation globale). Toute décision non contestée est réputée actée à l'ouverture de la phase suivante.

---

### Sources consultées (état des écosystèmes, juillet 2026)

- [async-stripe (GitHub)](https://github.com/arlyon/async-stripe) — maintenance active, régénération hebdomadaire, réécriture majeure en cours · [crates.io](https://crates.io/crates/async-stripe)
- [Typst — Automated PDF Generation](https://typst.app/blog/2025/automated-generation/) · [printpdf (GitHub)](https://github.com/fschutt/printpdf)
- [@vite-pwa/sveltekit (GitHub)](https://github.com/vite-pwa/sveltekit) · [Vite PWA — SvelteKit](https://vite-pwa-org.netlify.app/frameworks/sveltekit.html)
- [Dexie.js](https://dexie.org/) · [Dexie.js (GitHub)](https://github.com/dexie/Dexie.js) · [comparatif Dexie / idb / localForage](https://www.pkgpulse.com/guides/dexie-vs-localforage-vs-idb-indexeddb-browser-storage-2026)

*Document précédent : `04-schema-bdd.md`. Document suivant : `06-design.md`.*
