# Pulvo — Stratégie SEO

> **Document 02 — Recherche de requêtes, état de la SERP, architecture SEO, lead magnet, balises, données structurées.**
> Version 1.0 — 16 juillet 2026. Basé sur `01-concept.md` (positionnement « registre pur », 139 €/an, tête de pont viticulture Charente/Cognac, lancement ≤ octobre 2026, CAC cible < 30 €).
> Méthode : recherche web réelle (SERP françaises, presse agricole, chambres d'agriculture, sites concurrents) menée en juillet 2026. Les volumes de recherche sont des estimations qualitatives argumentées — aucun outil de volumétrie n'a été utilisé ; à recaler avec Search Console dès les premières impressions.

---

## 1. Contexte réglementaire vérifié (socle de tout le contenu)

Les faits ci-dessous sont la matière première de nos contenus. Chaque affirmation est sourcée : ne jamais publier un article réglementaire sans vérifier contre ces sources primaires.

| Fait vérifié | Source |
|---|---|
| Le règlement d'exécution (UE) 2023/564 du 10 mars 2023 impose un registre des traitements au format électronique « lisible par machine ». Application en France au **1er janvier 2027** (après report initial de 2026). | [La France Agricole](https://www.lafranceagricole.fr/phytosanitaire/article/889766/l-obligation-de-registre-phyto-numerique-est-reportee-a-2027), [Terre-net](https://www.terre-net.fr/produits-phytos/article/888638/la-dematerialisation-du-registre-phytosanitaire-reportee) |
| L'**arrêté du 24 décembre 2025** (JORF) fixe les modalités françaises : SIRET de l'exploitation, nom commercial + n° AMM du produit, date d'utilisation, dose appliquée, surface traitée, culture et localisation, caractère « agriculture biologique » de la production. | [Légifrance](https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000053228465), [Terre-net](https://www.terre-net.fr/produits-phytos/article/892753/le-ministere-precise-les-modalites-pour-le-registre-phytosanitaire-numerique) |
| **Période transitoire 2027-2029** : saisie papier tolérée à condition de convertir au format électronique **avant le 31 janvier de l'année suivante**. À partir du 1er janvier 2030 : conversion sous 30 jours. En cas de contrôle : 10 jours ouvrables pour transmettre les données au format électronique. | [Terre-net](https://www.terre-net.fr/produits-phytos/article/892753/le-ministere-precise-les-modalites-pour-le-registre-phytosanitaire-numerique) |
| Le manuscrit scanné en PDF est **refusé** ; fichiers structurés, tableurs, XML ou exports de logiciels sont acceptés. Aucun logiciel n'est imposé par l'État ; pas (encore) de fichier officiel unique du ministère — la chambre du Var diffuse son propre Excel « dans l'attente du fichier officiel ». | [Réussir Vigne](https://www.reussir.fr/vigne/registre-phytosanitaire-numerique-comment-etre-en-regle-au-1er-janvier-2027), [Chambres PACA](https://paca.chambres-agriculture.fr/toutes-les-actualites/detail-de-lactualite/registre-phytosanitaire-une-nouvelle-reglementation-a-compter-de-2026) |
| Conservation du registre : **5 ans minimum** (obligation issue de l'arrêté du 16 juin 2009). | [Guide du viticulteur en Bourgogne](https://www.guide-viticulteur.com/ma-production/utilisation-de-produits-phytosanitaires-vos-obligations-nos-conseils/le-registre) |
| Sanctions : registre absent ou incomplet ≈ 450 € d'amende, jusqu'à 1 500 € en sanction administrative, **réduction/perte d'aides PAC**, blocage de certification ; jusqu'à 30 000 € pour usage de produit non autorisé (AMM). | [Isagri](https://www.isagri.fr/ressources/articles/contr%C3%B4le-phytosanitaire-guide-complet-pour-%C3%AAtre-pr%C3%AAt-le-jour-j), [DRAAF Centre-Val de Loire (PDF)](https://draaf.centre-val-de-loire.agriculture.gouv.fr/IMG/pdf/Tableau_recapitulant_les_sanctions_applicables_a_ces_infractions_cle8a179e.pdf) |
| Contrôle conditionnalité PAC : le contrôleur tire typiquement 3 cultures au sort et vérifie exhaustivité, cohérence produit/culture/dose, conservation 5 ans, saisie « sans tarder ». | [Réussir Grandes Cultures](https://www.reussir.fr/grandes-cultures/controle-phytosanitaire-ce-que-vous-devez-savoir-pour-etre-pret-sur-votre-exploitation) |
| Délai de rentrée (DRE) : arrêté du 4 mai 2017, 6 h par défaut, 24 h (H318/H319), 48 h (H334 notamment). Figure sur l'étiquette et dans E-Phy. | [DRAAF PACA](https://draaf.paca.agriculture.gouv.fr/conditions-relatives-aux-delais-de-rentree-dans-les-parcelles-et-aux-delais-a1067.html) |
| DAR (délai avant récolte) : 3 jours minimum, jusqu'à 120 jours selon produit ; donnée présente dans E-Phy. | [DRAAF PACA](https://draaf.paca.agriculture.gouv.fr/conditions-relatives-aux-delais-de-rentree-dans-les-parcelles-et-aux-delais-a1067.html), [Wikipédia](https://fr.wikipedia.org/wiki/D%C3%A9lai_avant_r%C3%A9colte) |
| IFT : formule = dose appliquée × part de parcelle traitée / dose homologuée de référence. Atelier de calcul gratuit du ministère depuis 2018. Utilisé pour MAEC, HVE, BCAE. | [Entraid](https://www.entraid.com/articles/methode-calcul-indice-de-frequence-de-traitement-ift-de-reference), [Syngenta](https://www.syngenta.fr/agriculture-durable/proteger-eau-et-air/article/comprendre-et-calculer-ift) |
| Certification Environnementale Cognac (CEC, portée par le BNIC, intègre HVE) : la traçabilité des traitements est un critère audité ; objectif filière **100 % des exploitations certifiées en 2028**. | [BNIC](https://www.cognac.fr/en/our-commitments/cognac-environmental-certification/), [Chambre d'agriculture de Charente](https://charente.chambres-agriculture.fr/sinformer/mon-exploitation/certification-environnementale) |

**Implication éditoriale n° 1 :** la SERP contient encore beaucoup de contenus datés « obligatoire en 2026 » jamais mis à jour (chambres PACA, Loir-et-Cher, Meurthe-et-Moselle ont des URLs mentionnant 2026). La fraîcheur et l'exactitude (arrêté du 24 décembre 2025, période transitoire, délai de 10 jours en contrôle) sont une arme de différenciation immédiate.

---

## 2. État de la SERP : qui occupe le terrain aujourd'hui

### 2.1 Typologie des acteurs positionnés

| Acteur | Type | Requêtes où il ressort | Force SEO | Faille exploitable |
|---|---|---|---|---|
| **Chambres d'agriculture** (Ain, Hautes-Pyrénées, Ardennes, Bretagne, Nièvre, PACA, Charente…) | Institutionnel | Toutes les requêtes réglementaires « registre phytosanitaire numérique 2027 » | Très forte (autorité de domaine, maillage national) | Contenus courts, souvent datés, non orientés « comment faire concrètement » ; poussent MesParcelles (juge et partie) |
| **Presse agricole** : Réussir (Vigne, Grandes Cultures), Terre-net, La France Agricole, Vitisphere, Entraid | Média | Actualité réglementaire, sanctions, contrôles | Très forte | Articles d'actualité périssables, pas de contenu evergreen structuré ni d'outil |
| **Smag** ([blog](https://smag.tech/blog/registre-phytosanitaire-numerique/)) | Suite de gestion (concurrent) | « registre phytosanitaire PDF/Excel », « informations obligatoires », « calculer IFT » | Forte — stratégie de contenu délibérée avec modèles en lead magnet | Vend un logiciel à ~399 € HT/an ; son contenu convertit vers une usine à gaz — notre angle prix/simplicité reste imprenable |
| **Isagri** ([articles](https://www.isagri.fr/ressources/articles/registre-phytosanitaire-numerique-soyez-pret-pour-2027)) | Suite de gestion (concurrent) | « registre 2027 », « contrôle phytosanitaire guide » | Forte | Idem Smag : cible grandes structures, vente par commerciaux |
| **MesParcelles** | Suite chambres (concurrent) | Requêtes IFT, poussé par les sites des chambres | Forte via le réseau des chambres | Prix, complexité ; perçu « fait pour les céréaliers » (persona Jean-Marc) |
| **Phyto-Sync** ([phyto-sync.fr](https://www.phyto-sync.fr/)) | **Micro-SaaS concurrent direct** | « comment tenir son registre 2026 », « registre conforme 2026-2027 », requêtes mobile/hors ligne | Moyenne mais **stratégie SEO identique à la nôtre, déjà en place** (guides complets, blog, freemium 5 parcelles, appli hors ligne) | Positionnement brouillé (ETA + coopératives + exploitants), encore en « accès anticipé », pas d'ancrage filière |
| **registre-phytosanitaire.com** | **Micro-SaaS concurrent direct, domaine exact** | Requêtes transactionnelles « registre phytosanitaire » | Domaine exact (EMD) = avantage CTR sur la requête reine | Gratuit limité à 1 parcelle et 1 traitement/jour (piège perçu), 9,99 € HT/mois, promesse « 30 secondes » identique à la nôtre — pas de contenu éditorial visible |
| **Agritrace** ([agritrace.fr](https://www.agritrace.fr/)) | Micro-SaaS concurrent | « registre phytosanitaire numérique traçabilité » | Faible-moyenne | Peu de contenu |
| **AgriXP** ([agrixp.com](https://agrixp.com/index?lang=fr)) | Logiciel gratuit | « registre phytosanitaire excel », « logiciel gratuit » | Moyenne | Gratuit = pas de moyens marketing ; UX datée |
| **iD Systemes** ([modèle viticole](https://www.idsystemes.com/ressources/docs-pratiques/modele-registre-phytosanitaire-viticulteur/)) | Éditeur filière vin | « modèle registre phytosanitaire viticulture » | Moyenne | Lead magnet viticole déjà en place — à surpasser en qualité |
| **CGO / Cerfrance** (centres comptables) | Prescripteurs | « registre 2027 » régional, « CEC Cognac » | Moyenne | Contenu générique ; ce sont des partenaires potentiels plus que des concurrents |
| **guide-viticulteur.com** (CAVB Bourgogne) | Institutionnel filière | « registre phytosanitaire viticulture » | Moyenne | Centré Bourgogne — le pendant charentais n'existe pas |

### 2.2 Ce que cherchent réellement les agriculteurs (signaux terrain)

- **Peur de la corvée, pas de la technologie.** Vitisphere a interrogé des viticulteurs : un vigneron du Beaujolais craint que la dématérialisation devienne « une corvée » plus chronophage que son cahier ; ceux déjà équipés valorisent la saisie « au fur et à mesure » depuis le smartphone et la sortie des documents « en deux clics » lors des contrôles HVE ([Vitisphere](https://www.vitisphere.com/actualite-101750-une-contrainte-pour-certains-une-formalit-pour-dautres-exit-le-registre-phytosanitaire-papier-en-2026.html)). Le message « moins de temps que votre cahier » répond mot pour mot à l'objection dominante.
- **Confusion massive sur Excel.** La question « un Excel suffit-il ? » traverse toute la SERP sans réponse nette : les chambres écrivent que « la réglementation ne précise pas quels exports seront conformes » ([Chambre de Bretagne](https://bretagne.chambres-agriculture.fr/detail-actu/registre-phytosanitaire-numerique-bien-choisir-son-outil)), le ministère répond qu'aucun « logiciel professionnel payant » n'est imposé. Cette ambiguïté est LA requête d'opportunité : y répondre honnêtement (oui, un tableur bien structuré est conforme — voici le modèle, et voici pourquoi c'est pénible à tenir à la main) capte l'audience exactement au moment du choix.
- **Confusion 2026 / 2027.** Le report a laissé des contenus contradictoires en ligne ; les gens cherchent à savoir « c'est pour quand, finalement ? ».
- **Questions périphériques récurrentes** (forums type [Agriavis](https://forum.agriavis.com/viewtopic.php?id=2197), FAQ des chambres) : que note-t-on exactement ? l'heure est-elle obligatoire ? qui remplit quand un salarié ou une ETA traite ? combien de temps conserver ? que regarde le contrôleur ? quid des exploitations bio (réponse : concernées aussi) ?

### 2.3 Angles vacants identifiés (personne n'y est solidement positionné)

1. **Le croisement viticulture charentaise × registre** : rien n'existe sur « registre phyto Cognac / CEC + registre » hors pages institutionnelles généralistes. Or la filière vise 100 % d'exploitations certifiées CEC en 2028 — chaque audit CEC est un moment de vérité du registre.
2. **Sanctions et contrôle, traité en profondeur côté exploitant** (montants réels, déroulé d'un contrôle, checklist) : la presse en parle en actu, personne n'a le guide evergreen de référence.
3. **La saisie hors ligne / « pas de réseau dans les parcelles »** : préoccupation réelle, quasi absente des contenus (seul Phyto-Sync l'effleure).
4. **Comparatif honnête des solutions par prix** (« faut-il payer 400-600 € pour un registre ? ») : seuls des acteurs juges et parties publient des comparatifs.
5. **Le cas du salarié / de l'ETA qui traite** : qui est responsable, comment tracer qui a saisi — angle multi-utilisateur où Pulvo a une vraie réponse produit.
6. **Contenus à jour de l'arrêté du 24 décembre 2025** (période transitoire, 31 janvier N+1, 10 jours en contrôle) : la majorité des pages positionnées sont antérieures ou imprécises.

---

## 3. Univers de requêtes : classement par intention et difficulté

Légende difficulté (estimée d'après l'occupation constatée de la SERP, pas d'outil de volumétrie) :
**Faible** = SERP occupée par des pages génériques, datées ou hors sujet. **Moyenne** = acteurs établis mais contenus battables en qualité/fraîcheur. **Élevée** = institutions + presse + éditeurs installés avec contenus dédiés récents.
Volume estimé : ★☆☆ confidentiel · ★★☆ notable · ★★★ fort (avec pic attendu automne 2026 sur tout le cluster « obligation 2027 »).

### 3.1 Cluster A — Obligation réglementaire 2027 (le cœur de la vague)

| Requête | Intention | Volume est. | Difficulté | Qui occupe la SERP (constaté) |
|---|---|---|---|---|
| registre phytosanitaire numérique obligatoire 2027 | Info (→ transac à l'approche de l'échéance) | ★★★ (pic automne 2026) | **Élevée** | Chambres d'agriculture (×8), Réussir, Isagri, CGO, Cerfrance |
| registre phytosanitaire | Info/navigationnelle | ★★★ | **Élevée** | Chambres, Smag, guide-viticulteur, EMD registre-phytosanitaire.com |
| règlement 2023/564 registre | Info | ★☆☆ | Moyenne | Presse, chambres — requête de niche mais très qualifiée |
| registre phyto papier interdit / fin du registre papier | Info | ★★☆ | Moyenne | Vitisphere, Terre-net — angle « actu » périssable, battable en evergreen |
| arrêté 24 décembre 2025 registre phytosanitaire | Info | ★☆☆ | **Faible** | Légifrance, Terre-net, Agri-Mutuel — aucun guide pédagogique dédié |
| registre phytosanitaire lisible par machine format | Info | ★★☆ | Moyenne | Chambres (réponses vagues), CGO — la SERP ne répond pas clairement |
| registre phytosanitaire 2027 excel suffit-il / est-il conforme | Info à forte valeur commerciale | ★★☆ | **Faible** | Personne ne répond frontalement — angle d'or (§2.3) |
| registre phyto bio obligatoire | Info | ★☆☆ | Faible | Quasi vide ; l'arrêté impose la mention « bio » — angle neuf |

### 3.2 Cluster B — Modèles et outils gratuits (porte d'entrée lead magnet)

| Requête | Intention | Volume est. | Difficulté | Qui occupe la SERP |
|---|---|---|---|---|
| modèle registre phytosanitaire excel gratuit | Transactionnelle (téléchargement) | ★★★ | **Moyenne** | [Smag](https://smag.tech/blog/registre-phytosanitaire-pdf/), AgriXP, chambre du Var, CAVB — lead magnets existants mais non conformes arrêté 2025 pour la plupart |
| registre phytosanitaire pdf à imprimer | Transac (mais besoin obsolète en 2027 !) | ★★☆ | Moyenne | Smag — angle : « le PDF imprimé meurt en 2027, voici quoi faire à la place » |
| modèle registre phytosanitaire viticulture | Transac | ★★☆ | **Moyenne** | [iD Systemes](https://www.idsystemes.com/ressources/docs-pratiques/modele-registre-phytosanitaire-viticulteur/), guide-viticulteur — battable avec un modèle pré-rempli vigne |
| cahier de traitement phytosanitaire | Info/transac | ★★☆ | Moyenne | Chambres PACA, Smag (« fiche de travaux ») — vocabulaire du persona (c'est le mot qu'emploie Jean-Marc) |
| registre phytosanitaire exemple rempli | Info | ★★☆ | **Faible** | Quasi vide — très fort potentiel (exemple concret vigne = démonstration produit déguisée) |

### 3.3 Cluster C — Technique réglementaire (autorité topique + trafic récurrent hors saison d'achat)

| Requête | Intention | Volume est. | Difficulté | Qui occupe la SERP |
|---|---|---|---|---|
| calcul IFT / indice de fréquence de traitement | Info | ★★★ (récurrent, pics PAC/HVE) | **Élevée** | Entraid, MesParcelles, Syngenta, Smag, chambres, ministère — gros morceau, à traiter pour l'autorité topique sans en attendre du lead direct |
| délai de rentrée parcelle 6h 24h 48h | Info | ★★★ (récurrent en saison) | **Moyenne** | DRAAF, Bayer, Agrifind, chambres — pas de contenu orienté « comment le tracer dans le registre » |
| DAR délai avant récolte | Info | ★★☆ | **Moyenne** | DRAAF, Wikipédia, IFV — angle Pulvo : le DAR est affiché à la saisie (feature V1) |
| mentions obligatoires registre phytosanitaire | Info | ★★☆ | Moyenne | Smag (article dédié), Phyto-Sync, guide-viticulteur — à surpasser avec tableau conforme arrêté 2025 |
| durée conservation registre phytosanitaire 5 ans | Info | ★☆☆ | Faible | Réponses éparses — featured snippet prenable |
| E-Phy recherche produit AMM | Info/navigationnelle | ★★☆ | Élevée (site ANSES) | Ne pas viser la tête ; longue traîne « comment vérifier qu'un produit est autorisé » prenable |
| stade phénologique BBCH registre | Info | ★☆☆ | Faible | Quasi vide |

### 3.4 Cluster D — Contrôles et sanctions (déclencheur d'achat n° 2 du persona)

| Requête | Intention | Volume est. | Difficulté | Qui occupe la SERP |
|---|---|---|---|---|
| contrôle phytosanitaire exploitation que vérifie-t-on | Info anxiogène → transac | ★★☆ | **Moyenne** | Isagri (guide dédié), Réussir, La France Agricole, DRAAF |
| sanction registre phytosanitaire amende | Info | ★★☆ | **Faible-moyenne** | Pas de page de référence dédiée ; les montants sont éparpillés (450 €, 1 500 €, PAC) — snippet prenable |
| contrôle conditionnalité PAC phyto | Info | ★★☆ | Moyenne | Chambres, Réussir, Terre Connect |
| contrôle PAC registre manquant conséquences aides | Info | ★☆☆ | Faible | Vide en dédié |

### 3.5 Cluster E — Transactionnel logiciel (les requêtes qui signent)

| Requête | Intention | Volume est. | Difficulté | Qui occupe la SERP |
|---|---|---|---|---|
| logiciel registre phytosanitaire | **Transactionnelle** | ★★☆ (→★★★ automne 2026) | **Moyenne** | AgriXP, Agritrace, Smag, Agroptima, registre-phytosanitaire.com — aucun acteur dominant, SERP fragmentée : prioritaire absolu |
| application registre phyto smartphone / mobile | Transac | ★★☆ | **Faible-moyenne** | Phyto-Sync, WiziFarm (listicle) — angle offline différenciant |
| logiciel registre phytosanitaire gratuit | Transac (prix 0) | ★★☆ | Moyenne | AgriXP, Capterra — notre tier gratuit 3 parcelles y répond frontalement |
| meilleur logiciel traçabilité phyto comparatif prix | Transac | ★★☆ | **Faible** | Listicles faibles (WikiAgri, blogs génériques), aucun comparatif sérieux registre-seul vs suites |
| alternative MesParcelles / MesParcelles prix / Smag Farmer prix | Transac concurrentielle | ★☆☆ | **Faible** | Quasi vide — pages « alternative à X » classiques du playbook SaaS, très rentables |
| registre phytosanitaire application hors ligne sans réseau | Transac | ★☆☆ | **Faible** | Phyto-Sync seul — notre cœur produit |
| registre phyto ETA prestataire client | Info/transac | ★☆☆ | Faible | Phyto-Sync (angle assumé), LEA — utile même si l'ETA est persona V2 : l'exploitant client d'ETA cherche aussi |

### 3.6 Cluster F — Local et filière (tête de pont Charente/Cognac)

| Requête | Intention | Volume est. | Difficulté | Qui occupe la SERP |
|---|---|---|---|---|
| registre phytosanitaire viticulture / vigne | Info/transac | ★★☆ | **Moyenne** | guide-viticulteur (Bourgogne), iD Systemes, Réussir Vigne, IFV — pas d'acteur charentais |
| certification environnementale Cognac CEC registre | Info | ★☆☆ | **Faible** | BNIC, chambre de Charente, Cerfrance, CGO — aucun contenu opérationnel « préparer son audit CEC côté registre » |
| HVE registre traitements exigences | Info | ★★☆ | Moyenne | Chambres, Terre Connect |
| traitement vigne mildiou oïdium enregistrement | Info longue traîne | ★☆☆ | Faible | Contenus agronomiques sans angle traçabilité |

**Lecture stratégique :** les clusters E et B convertissent, le cluster A apporte le volume de la vague 2027, les clusters C, D et F construisent l'autorité topique et le trafic hors saison. Priorité de production : B + E d'abord (conversion dès le lancement), A ensuite (avant le pic d'automne 2026), C/D/F en continu.

---

## 4. Architecture SEO du site

### 4.1 Arborescence

```
pulvo.fr
├── / ............................................ Accueil (transactionnel)
├── /fonctionnalites ............................. Produit (transactionnel)
├── /tarifs ...................................... Pricing (transactionnel)
├── /inscription ................................. Signup (conversion)
├── /registre-phytosanitaire-obligatoire-2027 .... PILIER 1 (info, tête de vague)
├── /modele-registre-phytosanitaire-excel ........ PILIER 2 (lead magnet)
├── /logiciel-registre-phytosanitaire ............ PILIER 3 (transactionnel, comparatif)
├── /registre-phytosanitaire-viticulture ......... PILIER 4 (filière, tête de pont)
├── /controle-phytosanitaire-sanctions ........... PILIER 5 (info anxiogène)
└── /blog/ ....................................... Articles satellites
```

### 4.2 Les 5 pages piliers

| Pilier | Mot-clé principal | Rôle | Contenu |
|---|---|---|---|
| **P1 — Registre phyto obligatoire 2027 : le guide complet** | registre phytosanitaire numérique obligatoire 2027 | Capter la vague réglementaire ; page la plus mise à jour du site (datée, changelog visible) | Qui est concerné, calendrier exact (2027, transitoire 2029, 2030), mentions obligatoires de l'arrêté du 24/12/2025, formats acceptés/refusés, FAQ 15 questions |
| **P2 — Modèle Excel de registre phytosanitaire (gratuit, conforme 2027)** | modèle registre phytosanitaire excel | Lead magnet (§5) — capter l'intention « gratuit » et convertir par l'usage | Téléchargement contre e-mail, mode d'emploi, limites honnêtes du tableur, pont vers le tier gratuit |
| **P3 — Logiciel de registre phytosanitaire : comparatif 2027** | logiciel registre phytosanitaire | Page commerciale de référence ; comparatif honnête (Pulvo, Excel, MesParcelles, Smag, micro-SaaS) par prix, complexité, mobile/offline | Tableau comparatif tenu à jour, méthodologie affichée, CTA essai gratuit |
| **P4 — Le registre phyto en viticulture** | registre phytosanitaire viticulture | Tête de pont filière : le « guide du viticulteur » version charentaise et nationale | Spécificités vigne (12-16 passages fongicides, CEC/HVE, audits négociants), exemple de registre rempli sur une campagne vigne |
| **P5 — Contrôle phyto : déroulé, sanctions, checklist** | contrôle phytosanitaire sanctions | Capter le déclencheur d'achat « peur du contrôle » | Déroulé réel d'un contrôle (3 cultures tirées au sort), montants des sanctions sourcés, checklist téléchargeable (2e lead magnet) |

### 4.3 Articles de blog priorisés (18)

P0 = avant lancement (sept.-oct. 2026), P1 = avant le pic (nov.-déc. 2026), P2 = hiver-printemps 2027.

| # | Prio | Titre (H1) | Mot-clé cible | Intention | Pilier parent |
|---|---|---|---|---|---|
| 1 | P0 | Registre phyto : Excel est-il encore conforme en 2027 ? La réponse honnête | registre phytosanitaire excel conforme 2027 | Info → transac | P2 |
| 2 | P0 | Fin du registre phyto papier : ce qui change exactement au 1er janvier 2027 | fin registre phytosanitaire papier | Info | P1 |
| 3 | P0 | Les 8 mentions obligatoires du registre phytosanitaire (arrêté du 24 décembre 2025) | mentions obligatoires registre phytosanitaire | Info | P1 |
| 4 | P0 | Exemple de registre phytosanitaire rempli : une campagne complète en vigne | registre phytosanitaire exemple rempli | Info → démo | P4 |
| 5 | P0 | Quelle amende pour un registre phyto absent ou incomplet ? Montants réels | sanction registre phytosanitaire amende | Info | P5 |
| 6 | P0 | Application registre phyto sans réseau : traiter et saisir là où ça ne capte pas | application registre phyto hors ligne | Transac | P3 |
| 7 | P1 | Registre phyto numérique : la période transitoire 2027-2029 expliquée simplement | registre phytosanitaire période transitoire | Info | P1 |
| 8 | P1 | Contrôle conditionnalité PAC : ce que le contrôleur vérifie dans votre registre | contrôle PAC registre phytosanitaire | Info | P5 |
| 9 | P1 | MesParcelles, Smag, Excel ou appli dédiée : que choisir pour le seul registre ? | alternative MesParcelles registre | Transac | P3 |
| 10 | P1 | Certification Environnementale Cognac : préparer l'audit côté registre de traitements | certification environnementale cognac registre | Info filière | P4 |
| 11 | P1 | Délai de rentrée (6 h, 24 h, 48 h) : règles et bonnes pratiques de traçabilité | délai de rentrée parcelle traitement | Info | P4/P1 |
| 12 | P1 | DAR : comprendre le délai avant récolte et le retrouver en un clin d'œil | délai avant récolte DAR | Info | P4 |
| 13 | P1 | Mon salarié traite, qui remplit le registre ? Responsabilité et multi-utilisateur | registre phytosanitaire salarié responsabilité | Info → transac | P3 |
| 14 | P1 | Combien coûte vraiment un logiciel de registre phyto en 2027 ? (grille de prix) | logiciel registre phytosanitaire prix | Transac | P3 |
| 15 | P2 | Calculer son IFT : formule, doses de référence et pièges classiques | calcul IFT indice fréquence traitement | Info (autorité) | P1 |
| 16 | P2 | E-Phy : vérifier l'AMM d'un produit en 2 minutes (tutoriel) | e-phy vérifier AMM produit | Info | P1 |
| 17 | P2 | Registre phyto et agriculture biologique : ce que l'arrêté 2025 change pour les bios | registre phytosanitaire bio | Info | P1 |
| 18 | P2 | ETA et traitements : comment récupérer des lignes de registre conformes de son prestataire | registre phytosanitaire ETA | Info → transac (V2) | P3 |

Rythme réaliste pour un fondateur solo : 6 articles P0 avant lancement, puis 2/mois. Chaque article : 1 200-2 000 mots, sources primaires citées, date de mise à jour affichée, FAQ en fin d'article (cible featured snippets + schéma FAQPage).

### 4.4 Plan de maillage interne

Modèle hub-and-spoke à trois étages :

1. **Articles → pilier parent** : chaque article lie son pilier dans l'introduction (ancre exacte du mot-clé pilier) et en conclusion.
2. **Piliers ↔ piliers** : P1 lie P2 (« téléchargez le modèle »), P3 (« comparez les outils ») et P5 ; P2 lie P3 (« les limites d'Excel → logiciel ») ; P4 lie P1 et P2 ; P5 lie P1. Tous les piliers lient **/tarifs** et **/inscription** via un CTA contextuel unique (encart « Essayez Pulvo gratuitement — 3 parcelles, export conforme inclus »).
3. **Pages produit → piliers** : l'accueil lie P1 et P3 dans le footer éditorial (« Comprendre l'obligation 2027 ») — transfert d'autorité de la home vers les piliers, et signal de crédibilité pour le visiteur.

Règles : ancres descriptives variées (jamais « cliquez ici »), 3-6 liens internes par article, aucun article orphelin, fil d'Ariane sur toutes les pages (Accueil > Blog > Article), silo par URL plat (pas de /blog/categorie/ profond).

---

## 5. Stratégie lead magnet

### 5.1 Lead magnet principal : le modèle Excel conforme

**Constat concurrentiel :** Smag, iD Systemes, la chambre du Var et la CAVB offrent déjà des modèles — mais antérieurs à l'arrêté du 24 décembre 2025 pour la plupart, non spécialisés vigne, et sans accompagnement. Notre modèle doit être objectivement le meilleur fichier disponible en France : colonnes exactes de l'arrêté (SIRET, AMM, dose, surface, culture, localisation, mention bio), validation des saisies, onglet « exemple rempli vigne », onglet « aide-mémoire mentions », versionné et mis à jour à chaque évolution réglementaire.

**Position honnête assumée :** « Ce fichier est conforme. Si vous préférez le tableur, gardez-le, il est à vous. Mais après l'avoir rempli quinze fois depuis un tracteur, vous comprendrez pourquoi Pulvo existe. » C'est cohérent avec l'anti-lock-in du concept et ça désarme la méfiance du persona.

### 5.2 Funnel complet

```
Trafic SEO (P2, articles 1, 3, 4, 14)
        │
        ▼
Page /modele-registre-phytosanitaire-excel
  formulaire e-mail minimal (e-mail seul + case « je suis viticulteur/céréalier/autre »)
        │
        ▼
E-mail 0 (immédiat) — lien de téléchargement + mode d'emploi 3 points
        │
        ▼
Séquence de nurturing (6 e-mails, cadence hebdo, calée sur le calendrier) :
  J+3   « Les 3 erreurs qui rendent un registre non conforme en contrôle »
  J+10  « Ce que le contrôleur regarde vraiment » (→ article 8 / P5)
  J+17  « Excel vs appli : le vrai coût en temps sur une saison » (chiffré : 14 passages × 4 parcelles)
  J+24  « Démo 90 secondes : un traitement saisi depuis le tracteur » (vidéo du concept, R7)
  J+31  « Passez au registre en 30 secondes » → CTA compte gratuit 3 parcelles
  Rappels saisonniers hors séquence : oct.-déc. 2026 « au 1er janvier, le papier ne suffit plus »
        │
        ▼
Compte gratuit (3 parcelles) ──► mur de la 4e parcelle ──► Standard 139 €/an
```

**KPI du funnel** (à câbler dès le jour 1) : visiteurs P2 → téléchargements ≥ 25 % ; téléchargements → compte gratuit ≥ 10 % ; compte gratuit → payant ≥ 15 % (aligné critère de succès §6.1 du concept). Un CAC < 30 € est atteignable uniquement si ce funnel est organique — cohérent avec le refus de publicité payante avant preuve de conversion.

### 5.3 Lead magnets secondaires

| Lead magnet | Page hôte | Cible |
|---|---|---|
| **Checklist contrôle phyto** (PDF 1 page : les 12 points vérifiés) | P5 | Déclencheur « peur du contrôle » |
| **Calendrier réglementaire 2026-2030** (frise : échéances registre, transitoire, 2030) | P1 | Partage chambres/CUMA, presse locale — actif « linkable » pour le netlinking |
| **Exemple de registre vigne rempli** (PDF) | P4 / article 4 | Viticulteurs — démonstration produit déguisée |

### 5.4 Netlinking de lancement (réaliste pour un solo)

- Presse agricole régionale (L'Agriculteur Charentais, Vitisphere) : angle « un développeur charentais lance le registre à 139 € » — les médias couvrent activement le sujet 2027, un angle local + prix cassé est un bon papier.
- Chambres d'agriculture 16/17 : proposer le calendrier réglementaire et le modèle Excel en ressource libre (elles diffusent déjà celui du Var).
- Annuaire/comparatifs : Capterra, listicles WikiAgri/WiziFarm déjà positionnés (article 14 les vise en parallèle).
- CUMA et BNIC : partenariats de diffusion plus que de liens.

---

## 6. Balises title et meta description

Contraintes : title ≤ 60 caractères affichés, meta ≤ 155 ; le mot-clé en tête de title ; le prix et « gratuit » comme aimants à clic ; « 2027 » systématique sur les pages réglementaires (fraîcheur perçue dans la SERP).

| Page | Title | Meta description |
|---|---|---|
| Accueil `/` | Pulvo — Registre phytosanitaire simple, conforme 2027 | Le registre phyto le plus simple de France. Saisie en 30 secondes depuis le tracteur, même sans réseau. Export conforme en 1 clic. Gratuit jusqu'à 3 parcelles. |
| Fonctionnalités `/fonctionnalites` | Fonctionnalités Pulvo : saisie 30 s, hors ligne, export conforme | Saisie hors ligne depuis la parcelle, base E-Phy intégrée (AMM, DAR), multi-utilisateur, export conforme au règlement 2023/564. Sans formation, sans paramétrage. |
| Tarifs `/tarifs` | Tarifs Pulvo : registre phyto à 139 €/an, essai gratuit | Un seul prix : 139 €/an tout compris, jusqu'à 5 utilisateurs. Ou gratuit jusqu'à 3 parcelles, export conforme inclus. Sans engagement, résiliable en ligne. |
| Inscription `/inscription` | Créer un compte Pulvo — gratuit, sans carte bancaire | Créez votre registre phyto numérique en 2 minutes. 3 parcelles gratuites, export conforme inclus. Aucune carte bancaire demandée. |
| P1 `/registre-phytosanitaire-obligatoire-2027` | Registre phytosanitaire obligatoire 2027 : le guide complet | Qui est concerné, quelles mentions, quels formats acceptés : tout sur l'obligation de registre phyto numérique au 1er janvier 2027 (arrêté du 24/12/2025). |
| P2 `/modele-registre-phytosanitaire-excel` | Modèle Excel registre phytosanitaire gratuit (conforme 2027) | Téléchargez gratuitement notre modèle Excel de registre phyto : les 8 mentions de l'arrêté 2025, exemple rempli en vigne, mis à jour à chaque évolution. |
| P3 `/logiciel-registre-phytosanitaire` | Logiciel registre phytosanitaire : comparatif 2027 et prix | Excel, MesParcelles, Smag ou appli dédiée ? Comparatif honnête des solutions de registre phyto par prix, simplicité et conformité 2027. |
| P4 `/registre-phytosanitaire-viticulture` | Registre phytosanitaire en viticulture : le guide du vigneron | Registre phyto en vigne : mentions obligatoires, CEC et HVE, exemple de campagne complète. Le guide pratique du viticulteur pour l'échéance 2027. |
| P5 `/controle-phytosanitaire-sanctions` | Contrôle phytosanitaire : déroulé, sanctions et checklist | Ce que vérifie le contrôleur dans votre registre, les amendes réelles (450 € à 30 000 €), l'impact sur les aides PAC — et la checklist pour être prêt. |
| Blog `/blog` | Blog Pulvo — registre phyto, réglementation 2027, conformité | Guides pratiques sur le registre phytosanitaire numérique : obligation 2027, contrôles, IFT, DAR, viticulture. Écrit pour les exploitants, pas pour les juristes. |

Notes d'implémentation : title unique par page ; `og:title`/`og:description` distincts autorisés (plus incitatifs) ; canonicals absolus ; les articles suivent le gabarit « {Question du H1} | Pulvo » tronqué à 60 caractères.

---

## 7. Plan de données structurées (schema.org)

| Type de page | Schémas | Détails d'implémentation |
|---|---|---|
| **Toutes les pages** | `Organization` + `WebSite` | Dans un `@graph` global : nom, logo, `sameAs` (LinkedIn, presse), `contactPoint`. Pas de `SearchAction` tant qu'il n'y a pas de recherche interne. |
| **Accueil + Fonctionnalités** | `SoftwareApplication` | `applicationCategory: BusinessApplication`, `operatingSystem: Web (PWA)`, `offers` : deux `Offer` (0 € et 139 €/an, `priceCurrency: EUR`), `aggregateRating` **uniquement** quand de vrais avis existeront (jamais fabriqués — public méfiant + risque de pénalité). |
| **Tarifs** | `Product` + `Offer` (×2) | Prix, périodicité (`priceSpecification` avec `billingDuration: P1Y`), `hasMerchantReturnPolicy` absent (SaaS), lien CGV. Objectif : rich snippet prix sur les requêtes « pulvo tarif / prix ». |
| **Piliers P1, P4, P5** | `Article` + `FAQPage` + `BreadcrumbList` | `dateModified` réel et affiché (cohérence avec le contenu — Google vérifie), FAQPage sur les 5-8 questions de fin de page. Attention : les rich results FAQ sont restreints par Google aux sites d'autorité, mais le balisage reste utile pour la compréhension de la page. |
| **P2 (lead magnet)** | `Article` + `HowTo` (mode d'emploi du modèle) | Le fichier lui-même n'est pas balisé ; le `HowTo` décrit « remplir son registre en 5 étapes ». |
| **P3 (comparatif)** | `Article` + `ItemList` | `ItemList` des solutions comparées — cible les carrousels de liste. |
| **Articles de blog** | `BlogPosting` + `BreadcrumbList` (+ `FAQPage` si FAQ) | `author` : personne réelle (le fondateur, avec page auteur — signal E-E-A-T décisif sur un sujet réglementaire), `datePublished`/`dateModified`. |
| **Vidéo démo 90 s** (quand elle existera) | `VideoObject` | Sur l'accueil et P3 : miniature dans la SERP. |

Format : JSON-LD injecté dans le `<head>`, un seul bloc `@graph` par page, validation Rich Results Test à chaque gabarit. À ne PAS faire : `Review` auto-attribuées, `FAQPage` sur des questions dupliquées entre pages, `LocalBusiness` (Pulvo est un SaaS national malgré la tête de pont locale).

---

## 8. Synthèse des priorités

1. **Avant tout** : publier P1, P2, P3 + les 6 articles P0 avant le lancement d'octobre 2026 — la fenêtre est courte et Phyto-Sync a de l'avance sur le contenu.
2. **L'arme n° 1 est la fraîcheur réglementaire** : être le seul site systématiquement à jour de l'arrêté du 24/12/2025 (période transitoire, 31 janvier N+1, 10 jours en contrôle) quand la moitié de la SERP dit encore « 2026 ».
3. **L'angle « Excel est-il conforme ? » est la porte d'entrée la plus rentable** : intention maximale, SERP sans réponse claire, pont naturel vers le lead magnet puis le produit.
4. **Le mot-clé transactionnel « logiciel registre phytosanitaire » est prenable** : SERP fragmentée, aucun acteur dominant — c'est la page à faire ranker avant l'automne 2026.
5. **Surveiller Phyto-Sync et registre-phytosanitaire.com** (veille mensuelle SERP) : mêmes promesses, même cible ; notre différenciation défendable = prix annuel unique, export gratuit y compris en tier gratuit, ancrage Cognac/CEC, fraîcheur éditoriale.

---

*Document suivant : `03-parcours-utilisateurs.md` (rédigé en parallèle par un autre agent).*
