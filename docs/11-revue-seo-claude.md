# Revue SEO et lancement — analyse critique (claude, 3 août 2026)

> Demande de « challenge » sur la stratégie SEO et le plan de lancement Pulvo, réalisée par Claude (Opus) sur la base du contexte produit complet. Ses points actionnables intégrés au code : `X-Robots-Tag: noindex` hors domaine canonique, transcription VideoObject + visible, bascule du message post-échéance du compte à rebours. La date du 1er janvier 2027 (son R1) a été vérifiée et confirmée (report voté en octobre 2025, arrêté du 24 décembre 2025).

---

Je n'ai pas pu lancer de recherche web (permission `WebSearch` non accordée dans cette session) — donc le point réglementaire ci-dessous est à vérifier par toi, mais c'est justement le risque n°1.

J'ai en revanche lu ton code SEO. Trois constats factuels qui alimentent l'analyse :

- `app/src/lib/composants/publics/Seo.svelte:31` et `app/src/routes/sitemap.xml/+server.ts:7` : `origine = 'https://pulvo.fr'` est **codé en dur**. Le site tourne sur duckdns et sert des canonicals + un sitemap pointant vers un domaine que tu ne possèdes pas encore.
- `app/static/robots.txt` : `Disallow:` vide → duckdns est **entièrement crawlable**. Aucun `noindex` nulle part dans `src/` (vérifié par grep).
- `articles.ts` : 18 entrées, `publie: false` sauf une. Aucun `prerender`/`ssr` déclaré → SSR par défaut, c'est bien.

---

# 1. Les 10 risques par ordre d'impact

### R1 — Ta date de référence est peut-être fausse (existentiel)

Le règlement d'exécution (UE) 2023/564 fixe le contenu et le format des registres électroniques au titre de l'art. 67 du règlement 1107/2009. **Ma mémoire dit que sa date d'application est le 1ᵉʳ janvier 2026, pas 2027** — avec des discussions ultérieures de report dans le cadre du paquet simplification agricole. Je ne peux pas le confirmer sans accès web, et je peux me tromper.

Mais l'asymétrie est brutale : toute ta landing, tes 5 piliers, tes 18 titres d'articles, ton compte à rebours et ton nom de domaine d'URL pilier (`/registre-phytosanitaire-obligatoire-2027`) reposent sur « 2027 ». Si c'est 2026 avec tolérance, ou si un texte français de transposition décale la date, tu as un site entier à réécrire — et surtout tu perds toute crédibilité auprès du premier technicien de coopérative qui te lit.

**Action : va lire l'article final de 2023/564 sur EUR-Lex (« Il est applicable à partir du… ») et l'arrêté français correspondant. Aujourd'hui. Avant tout le reste.** Au passage : tes métadonnées d'articles citent un « arrêté du 24 décembre 2025 » — vérifie qu'il existe et son numéro NOR. Citer un texte inexistant sur du contenu à sanctions pénales, c'est la mort E-E-A-T.

### R2 — Le SEO n'arrivera pas à temps pour la fenêtre d'achat

C'est le défaut structurel de ton plan, et tu ne sembles pas l'avoir chiffré.

- Domaine acheté : ~août 2026 → âge 0.
- Publication du gros du contenu : septembre-décembre 2026.
- Délai réaliste pour qu'un domaine neuf français ranke top 5 sur des requêtes réglementaires concurrencées par service-public.fr, les Chambres d'agriculture, Terre-net et les éditeurs installés : **6 à 12 mois**.
- Fenêtre où l'argent se dépense : novembre 2026 – mars 2027.

Ton contenu sèmera exactement pendant la récolte et récoltera quand la panique sera retombée. Le SEO est le bon canal pour Pulvo **en 2027-2028**. Ce n'est pas le canal de lancement. Continuer à le traiter comme tel est le pari le plus coûteux du dossier.

### R3 — Le domaine non acheté + Stripe LIVE sur duckdns

Trois problèmes empilés :

1. **Réputation** : `duckdns.org` est un fournisseur de sous-domaines gratuits massivement utilisé pour du phishing et du C2. Tu construis ta preuve sociale sur un voisinage toxique.
2. **Conversion** : tu encaisses 139 € en LIVE sur une URL en `.duckdns.org`. Pour un viticulteur de 55 ans, c'est un signal d'arnaque. Ton taux de conversion actuel n'est pas mesurable, il est nul par construction.
3. **Index** : robots.txt autorise tout, les canonicals pointent vers un domaine mort. Si Googlebot passe maintenant, il enregistre des URLs duckdns comme dupliquées d'une cible inexistante. Tu démarres avec des signaux pourris et un historique de duplication à traîner.

Correctif immédiat, une ligne dans `hooks.server.ts` (plus robuste que robots.txt, ça survit à l'oubli) :

```ts
if (event.url.hostname !== 'pulvo.fr') {
	reponse.headers.set('X-Robots-Tag', 'noindex, nofollow');
}
```

### R4 — La marque « Pulvo » n'est probablement pas déposée

Tu vas investir 8 semaines de contenu, des og:image, une vidéo et des backlinks sur un nom. S'il est déjà déposé en classe 9/42 (ou proche d'une marque agricole existante — « Pulvé » est le terme métier), tu recommences tout. Recherche d'antériorité INPI gratuite, dépôt ~250 € en 2 classes. **À faire avant de publier le moindre article.**

### R5 — Tes requêtes prioritaires sont des requêtes zéro-clic

En 2026, « registre phytosanitaire obligatoire 2027 » déclenche un AI Overview qui répond à la question dans le SERP. Tu produis la matière première que Google sert sans que l'utilisateur clique. Les requêtes qui rapportent encore des clics sont **transactionnelles et comparatives** : « logiciel registre phytosanitaire », « alternative MesParcelles », « prix Smag agriculture », « registre phyto gratuit », « application registre phyto hors ligne ».

Ton P3 est bien orienté. Ton P1 — ton pilier vedette et l'objet de ton choix n°6 — est le plus exposé. Tu as priorisé le pilier le plus vulnérable.

### R6 — E-E-A-T + mentions légales non conformes

Deux problèmes qui se renforcent :

- **Juridique** : la LCEN (art. 6-III) impose nom, prénom, adresse et contact de l'éditeur. Des mentions légales sans nom de personne physique sont non conformes. Tu es en LIVE sur Stripe, donc en activité commerciale.
- **SEO** : contenu réglementaire à sanctions pénales = territoire YMYL-adjacent. Auteur « L'équipe Pulvo », fondateur anonyme, domaine de 2 mois : c'est le profil type que les core updates écrasent.

Mets ton nom. Crée `/a-propos` avec un `Person` en données structurées, ton parcours, pourquoi tu construis ça. Et si tu peux faire co-signer ou relire tes piliers par un conseiller titulaire du Certiphyto conseil (nommé, avec son numéro), tu gagnes plus d'autorité qu'avec 12 articles.

### R7 — 18 articles à 2-3/semaine par un dev solo = signal de contenu industrialisé

Tu es seul, tu lances une app, tu migres un domaine, tu produis une vidéo, tu vas gérer du support client. Écrire 2-3 articles de qualité E-E-A-T sur du droit réglementaire en plus, ce n'est pas tenable. Donc ce sera généré. Et 18 satellites publiés en rafale sur un domaine neuf, tous structurés pareil, tous avec FAQPage, tous maillés vers 5 piliers — c'est exactement le pattern que la politique *scaled content abuse* cible.

Note au passage : **depuis août 2023, Google n'affiche plus les rich results FAQ** hors sites gouvernementaux et santé. Ton FAQPage partout ne te rapporte aucun CTR. Ce n'est pas nocif (ça sert pour l'ingestion par les LLM), mais l'effort investi là a un ROI d'affichage nul. Recadre tes attentes.

### R8 — La saisonnalité charentaise, ton angle mort

Les vendanges Cognac courent de mi-septembre à fin octobre. Lancer en octobre, c'est lancer quand ta cible est à 14 h/jour dans les vignes et au chai. Elle ne lira rien, ne testera rien, n'achètera rien.

La vraie fenêtre d'attention du viticulteur charentais : **décembre à février** — taille, formations, AG de coopérative, salons, déclarations. Ça ne condamne pas octobre (mieux vaut que le site tourne avant), mais ça déplace ton effort commercial de 2-3 mois et ça rend le contenu *encore* plus tardif.

À caler dans ton calendrier : **Vinitech-Sifel à Bordeaux fin novembre 2026** (édition paire — à confirmer), à 2 h de la Charente, c'est ton salon. Puis le SIA fin février 2027. Un badge visiteur coûte 0 €, 40 conversations avec des viticulteurs valent plus que tes 18 articles.

### R9 — Tu n'as pas de canal de distribution, tu as un canal d'acquisition

Ta cible n'achète pas de logiciel en cherchant sur Google. Elle achète ce que son technicien de coopérative, son conseiller de Chambre, son centre de gestion ou son comptable lui recommande. En Charente/Cognac, cet écosystème est **hyper concentré** : BNIC, les grandes maisons, les distilleries de coopératives, les CUMA, les centres de gestion agricole (Cogedis, AS), la Chambre d'agriculture 16/17.

Un partenariat avec une cave coopérative de 400 adhérents = 400 comptes potentiels en un rendez-vous. Ton objectif de CAC < 30 € n'est atteignable *que* par ce canal — pas en Ads (CPC 1-3 € × 2 % de conversion ≈ 100-150 € de CAC), pas en SEO sur un domaine neuf.

Problème corollaire : **à 139 €/an tu n'as pas de marge pour rétrocéder une commission à un prescripteur.** Il te faut soit une offre « groupe » vendue à la coopérative pour ses adhérents, soit un mécanisme de parrainage, soit une tarification à deux étages. À réfléchir maintenant, pas en janvier.

### R10 — Fragilité technique en prod + zéro mesure

Tes trois derniers commits corrigent une CSP qui cassait l'hydratation en dev **puis** en prod. Tu as un service worker. Si Googlebot crawle pendant une fenêtre de casse, il indexe des pages vides — et une PWA offline-first mal réglée peut servir du HTML caché.

Et je ne vois aucune trace de Search Console ni d'analytics. Tu vises un CAC < 30 € sans instrument de mesure. Dès l'achat du domaine : GSC + Bing Webmaster + un analytics léger sans cookie (Plausible auto-hébergé, tu as déjà le VPS — et ça évite le bandeau cookies, qui tue 20 % de tes conversions).

---

# 2. Tes 6 choix : verdicts

| # | Choix | Verdict |
|---|---|---|
| 1 | SEO plutôt que pub | **Cassé sur le timing** |
| 2 | duckdns puis migration | **Cassé** |
| 3 | Compte à rebours 2027 | **Nuancé** |
| 4 | Vidéo muette sous-titrée | **Validé** |
| 5 | Lead magnet Excel | **Validé mais sous-optimal** |
| 6 | Requêtes « obligatoire 2027 » | **Cassé à moitié** |

### 1. SEO vs pub — cassé sur le timing, pas sur le fond

Tu as raison de ne pas mettre d'argent en Ads : ton CAC cible < 30 € y est inatteignable, et tu n'as pas de budget de toute façon. Mais tu en tires la mauvaise conclusion. Le contraire de « pub payante » n'est pas « SEO », c'est **distribution**. Pour un lancement à 8 semaines sur un marché à prescripteurs concentrés, le SEO est le canal le plus lent disponible, et tu l'as choisi comme unique canal.

Garde le SEO comme investissement 2027. Mais ton plan de lancement doit être : 20 rendez-vous prescripteurs, 1 salon, 10 clients pilotes nommés en Charente qui deviennent tes témoignages.

### 2. Migration duckdns → pulvo.fr — cassé, ne migre pas

Il n'y a pas de « risque de migration » à gérer, il y a une migration à ne jamais faire. Achète `pulvo.fr` aujourd'hui (10 €), et **n'indexe jamais duckdns** (patch R3). Tu n'auras alors ni redirections 301 à maintenir, ni dilution, ni historique de duplication.

Si tu avais déjà laissé indexer : 301 systématiques URL-à-URL, changement d'adresse GSC, conservation des deux domaines 12 mois. Tu peux éviter tout ça pour 10 € et une ligne de code. Le fait que ce ne soit pas déjà fait — alors que Stripe est en LIVE — est le signal le plus inquiétant du dossier.

### 3. Compte à rebours — garde l'échéance, tue le chrono

Ce n'est pas de la fausse urgence : la date est réelle et vérifiable, tu es dans ton droit. Mes trois objections sont ailleurs :

- **Il vieillit atrocement.** Le 2 janvier 2027, ta landing dit soit « 00:00:00 », soit « vous êtes en retard ». Or il y aura une **deuxième vague** en janvier-mars 2027 : ceux qui n'ont rien fait et qui paniquent sous menace de contrôle. Ton chrono leur dit « c'est foutu » au lieu de « on vous met en règle en 20 minutes ». Prévois la bascule de message dès maintenant, dans le code.
- **Il ne lève pas la vraie objection**, qui n'est pas « quand » mais « est-ce que je vais savoir m'en servir ». L'anxiété sans réassurance fait fuir.
- **Le chrono à la seconde décrédibilise** sur un sujet réglementaire. Un compteur JS qui défile, c'est le code visuel de l'infoproduit.

Passe à un bandeau statique et sobre : « Obligation applicable au [date vérifiée] — il vous reste 5 mois. » Daté, ré-affirmé, sans théâtre.

### 4. Vidéo muette + sous-titres incrustés — validé

Bon choix : autoplay muet est la seule option qui marche sur une landing, et les sous-titres incrustés survivent aux captures et aux réseaux sociaux. Quatre réserves techniques :

- **Publie le transcript en HTML** sur la page et renseigne `transcript` dans ton `VideoObject`. Sans ça, 90 secondes de contenu sont invisibles pour Google et pour les LLM.
- **`preload="none"` + poster image**, et sors la vidéo du LCP. Un LCP dégradé sur mobile 4G en zone rurale te coûte plus qu'elle ne rapporte.
- **Mets-la aussi sur YouTube** — deuxième moteur de recherche mondial, et « tuto registre phyto » y est un désert. Coût marginal nul.
- **Voix off en v2** : sur YouTube et en salon, le muet handicape. Mais ce n'est pas un chantier de tes 8 semaines.

### 5. Lead magnet Excel — validé, mais tu as mieux sous la main

L'ironie ne t'a pas échappé, j'espère : ton principal aimant à leads est le **substitut direct de ton produit payant**, et le titre de ton premier article dit explicitement qu'Excel reste conforme. Tu finances ta propre objection.

Ce n'est pas rédhibitoire — c'est du « seed then upgrade » classique — à deux conditions : (a) le fichier doit faire **sentir la douleur** (ressaisie, pas de calcul de DAR/ZNT, pas de contrôle AMM, pas d'export lisible par machine), avec un onglet « ce que ce fichier ne fait pas » ; (b) vérifie ta conformité RGPD sur la capture (mention d'information, base légale, désinscription).

Mais le lead magnet supérieur est ailleurs, et tu l'as déjà dans ton code — voir Q3.

### 6. Requêtes prioritaires — cassé à moitié

Deux défauts sur « registre phytosanitaire obligatoire 2027 » : c'est **informationnel** (donc zéro-clic via AI Overview), et sa courbe d'intérêt **s'effondre le 2 janvier 2027**. Tu as choisi comme requête n°1 celle qui convertit le moins et qui meurt le plus vite.

Ordre de priorité que je défendrais :

1. **Transactionnel** : « logiciel registre phytosanitaire », « application registre phyto », « registre phyto gratuit », « registre phyto hors ligne »
2. **Comparatif concurrent** : « alternative MesParcelles », « avis Smag », « prix MesParcelles », « MesParcelles vs » — faible volume, intention d'achat maximale, et personne n'écrit ces pages
3. **Longue traîne produit E-Phy** (voir Q3) — volume massif cumulé, concurrence quasi nulle
4. **Local** : « registre phyto Charente », « logiciel viticulture Cognac »
5. Puis seulement l'informationnel 2027

---

# 3. Ce que je ferais différemment : 8 semaines, dev solo, 0 €

Le changement de posture : **arrête de traiter octobre comme un lancement SEO, traite-le comme un lancement commercial**. Et exploite l'actif que tu as déjà et que personne ne peut copier.

### L'idée à plus fort levier : tes pages produit E-Phy

Tu as déjà `app/src/lib/server/ephy/import.ts` — tu as importé le catalogue officiel. C'est de loin ton actif SEO le plus sous-exploité.

Génère des pages `/produits/{nom-commercial}` : AMM, substances actives, usages autorisés, **DAR**, **ZNT**, délai de rentrée, statut d'autorisation, dates. Puis des pages d'agrégation : `/produits/vigne`, `/produits/mildiou-vigne`, `/substances/{nom}`.

Pourquoi ça gagne là où tes 18 articles perdent :

- **Volume** : des milliers de requêtes longue traîne (« DAR [produit] vigne », « ZNT [produit] », « [produit] autorisé vigne 2027 »), chacune à 20-200 recherches/mois, qui se cumulent.
- **Concurrence quasi nulle** : le site E-Phy officiel de l'Anses est fonctionnel mais austère et mal indexé sur ces intentions.
- **Vitesse** : ce sont des faits structurés, pas de l'opinion. Un domaine neuf ranke bien plus vite là-dessus que sur du contenu d'autorité réglementaire.
- **Intention parfaite** : quelqu'un qui cherche un DAR est en train de traiter. C'est exactement ton utilisateur, au moment exact où ton produit sert.
- **Coût marginal** : tu es développeur. C'est deux jours de travail, pas 18 semaines de rédaction.
- **Ça devient ton lead magnet** : un calculateur DAR/ZNT gratuit capture des e-mails *et* démontre la valeur produit, contrairement au fichier Excel qui démontre que tu es dispensable.

Deux garde-fous : vérifie la licence de réutilisation des données Anses (Licence Ouverte Etalab en principe — cite la source et la date d'extraction sur chaque page), et n'adopte aucun code visuel qui laisserait croire à un site officiel. Ajoute des `dateModified` réels et une page méthodologie.

**Et coupe 12 de tes 18 articles.** Six articles excellents, dont trois comparatifs concurrents, battent 18 articles moyens publiés en rafale — en ranking comme en risque de pénalité.

### Le calendrier que je tiendrais

| Semaine | Priorité |
|---|---|
| **S1 (cette semaine)** | Vérif date réglementaire à la source · Achat `pulvo.fr` + `noindex` duckdns + GSC/Bing · Recherche INPI |
| **S2** | Migration DNS + Caddy, `origine` en variable d'env · Mentions légales conformes (ton nom) · `/a-propos` avec `Person` · Analytics sans cookie |
| **S3-S4** | Génération des pages produit E-Phy (lot 1 : vigne, ~200-500 pages) + calculateur DAR/ZNT public · sitemap segmenté (index + sitemap produits) |
| **S5** | 3 pages comparatives concurrents (« Pulvo vs MesParcelles », « vs Smag », « alternative au cahier papier ») · Reprise du positionnement autour du **hors ligne** |
| **S6** | Commercial : 20 e-mails/appels — Chambre 16, BNIC, 3 caves coop, 2 CUMA, 2 centres de gestion, 3 techniciens indépendants · Objectif : 5 rendez-vous |
| **S7** | 10 clients pilotes charentais gratuits à vie contre témoignage nommé + photo + verbatim · Ces 10 témoignages valent plus que 18 articles |
| **S8** | Durcissement prod (monitoring uptime, test GSC post-déploiement) · Préparation Vinitech · Bascule automatique du message post-échéance |

Note ce qui n'est **pas** dans ce calendrier : 12 articles de blog. Assumé.

### Le repositionnement que je ferais

« Le registre phyto le plus simple de France » est (a) une revendication de supériorité non étayée — donc juridiquement fragile face à la DGCCRF, (b) invérifiable, (c) muette sur ton vrai avantage.

Ton avantage réel, c'est l'**offline-first**. En Charente, la couverture réseau dans les parcelles est mauvaise, et aucune suite web à 600 €/an ne fait ça correctement. Ce n'est nulle part dans ton positionnement.

Proposition à tester : *« Votre registre phyto conforme, saisi au champ en 30 secondes — même sans réseau. »* Concret, différenciant, vérifiable, et ça parle immédiatement à quelqu'un qui a déjà pesté sur une appli qui ne charge pas au bout du rang.

---

# 4. Les 3 actions de cette semaine

### Action 1 — Vérifier la date réglementaire à la source (2 heures)

EUR-Lex, règlement d'exécution (UE) 2023/564, article final : lis la date d'application exacte. Puis Légifrance pour l'arrêté français et les éventuelles tolérances. Vérifie aussi l'« arrêté du 24 décembre 2025 » que tu cites dans `articles.ts`.

Tout le reste dépend de cette réponse. Si c'est 2026 ou si un report existe, tu as une semaine de réécriture à faire avant de produire quoi que ce soit de plus.

### Action 2 — Acheter `pulvo.fr` + fermer la fuite duckdns (3 heures)

1. Recherche d'antériorité INPI sur « Pulvo » (30 min, gratuit) — **avant** l'achat, pour ne pas payer un domaine que tu devras abandonner.
2. Achat du domaine (~10 €).
3. Patch `hooks.server.ts` : `X-Robots-Tag: noindex` sur tout hostname ≠ `pulvo.fr`.
4. Sors `origine` en variable d'environnement dans `Seo.svelte:31` et `sitemap.xml/+server.ts:7` — le hardcodage te mordra à chaque environnement de préproduction.
5. Vérifie dans GSC (dès que le domaine résout) qu'aucune URL duckdns n'a été indexée : `site:pulvo.duckdns.org`.

C'est 10 € et trois heures pour supprimer le risque n°3 et une partie du n°2. Rien d'autre dans ta semaine n'a ce ratio.

### Action 3 — Prototyper 50 pages produit E-Phy vigne (1 à 2 jours)

Prends les 50 produits phyto les plus utilisés en viticulture dans ta base E-Phy. Génère la route `/produits/[amm]` avec un template : nom commercial, AMM, substances, usages vigne, DAR, ZNT, délai de rentrée, source + date d'extraction Anses, `Product`/`Dataset` en données structurées, et un CTA « enregistrez ce traitement dans Pulvo en 30 s ».

Ajoute-les au sitemap, soumets, et **mesure**. Si ces 50 pages commencent à prendre des impressions dans GSC sous 4-6 semaines — ce que j'anticipe — tu as la validation pour en générer 2 000 et tu as trouvé ton moteur SEO. Si elles ne bougent pas, tu as perdu deux jours au lieu de trois mois de rédaction.

C'est un test de canal à faible coût sur ton actif le plus différenciant. Fais-le avant d'écrire ton article n°2.

---

Si tu veux, je peux enchaîner directement sur le code : le patch `noindex` + externalisation de `origine`, ou le prototype des pages produit E-Phy. Dis-moi lequel.
