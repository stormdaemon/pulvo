# Pulvo — Concept produit

> **Document 01 — Vision, personas, périmètre, modèle économique, risques, critères de succès.**
> Version 1.0 — 16 juillet 2026. Propriétaire : fondateur (développeur solo).

---

## 1. Vision, positionnement, proposition de valeur

### 1.1 Le problème, en une phrase

Au 1er janvier 2027, le règlement d'exécution (UE) 2023/564 rend obligatoire la tenue du registre des traitements phytosanitaires **au format électronique lisible par machine**. Le cahier papier et le PDF scanné — la pratique de la majorité des petites et moyennes exploitations françaises — deviennent non conformes. Des centaines de milliers d'exploitants doivent changer d'outil en dix-huit mois, et l'offre existante est pensée pour les grandes structures : chère, complexe, vendue par des commerciaux.

### 1.2 Vision

**Pulvo veut que la conformité phytosanitaire soit un non-sujet.** L'agriculteur ne devrait pas passer plus de temps à documenter un traitement qu'à atteler son pulvérisateur. Notre vision : chaque traitement saisi en moins de 30 secondes, depuis la cabine du tracteur, sans réseau, et un registre conforme exportable en un clic le jour du contrôle. Rien de plus. La conformité comme un réflexe, pas comme une corvée.

### 1.3 Positionnement

Pulvo n'est **pas** un logiciel de gestion d'exploitation. C'est un **registre**. Cette phrase est notre fossé défensif autant que notre message marketing.

| | Smag, MesParcelles, TerraGrow, Agrigestion | **Pulvo** |
|---|---|---|
| Promesse | Piloter toute l'exploitation | Tenir le registre obligatoire |
| Prix | 400–800 €/an | 120–150 €/an |
| Prise en main | Formation, paramétrage, souvent un commercial | Inscription à premier traitement saisi : < 10 minutes |
| Mobile / hors ligne | Variable, souvent secondaire | Cœur du produit (PWA offline-first) |
| Vente | Force commerciale, coopératives | 100 % self-serve |
| Cible | Grandes exploitations, groupes | Exploitations individuelles, 5–80 ha |

Nous ne nous battons pas contre les suites de gestion parcellaire : nous refusons leur terrain. Le concurrent réel de Pulvo n'est pas Smag, c'est **le cahier papier** — et le cahier papier meurt réglementairement le 1er janvier 2027.

### 1.4 Proposition de valeur

**« Le registre phyto le plus simple de France. Saisissez votre traitement en 30 secondes depuis le tracteur, exportez votre registre conforme en un clic. »**

Trois piliers, dans cet ordre :

1. **Vitesse de saisie.** 30 secondes chrono du déverrouillage du téléphone à l'enregistrement : produit pré-mémorisé, dose habituelle proposée, parcelle sélectionnée sur une liste courte, date et heure automatiques. La saisie répétée d'un même traitement sur plusieurs parcelles se fait en un geste.
2. **Fiabilité hors ligne.** Pas de réseau dans les vignes de Grande Champagne : la saisie fonctionne à 100 % sans connexion, la synchronisation se fait toute seule au retour du réseau. Aucune donnée perdue, jamais.
3. **Conformité garantie.** Toutes les mentions exigées (produit, n° AMM via la base E-Phy de l'ANSES, dose, culture/usage, parcelle ou îlot PAC, date et heure, surface/volume traité) sont capturées à la saisie. L'export produit un registre lisible par machine, dans le format attendu par l'administration — et si ce format change, c'est notre problème, pas celui du client.

Le message de vente tient en une objection retournée : *« Vous allez devoir passer au registre numérique de toute façon. Autant que ça vous prenne 30 secondes par traitement et 120 € par an, plutôt qu'une formation et 600 €. »*

---

## 2. Personas

### 2.1 Persona principal — Jean-Marc, viticulteur charentais

| Attribut | Détail |
|---|---|
| Âge / profil | 52 ans, exploitant individuel, 22 ha de vignes (Ugni blanc) en appellation Cognac, livre à un négociant |
| Équipe | Seul la plupart de l'année, un saisonnier aux vendanges |
| Techno | Smartphone Android d'entrée de gamme, WhatsApp et la météo ; ordinateur portable « pour la MSA et la PAC », utilisé à reculons |
| Traitements | 12 à 16 passages fongicides par saison (mildiou, oïdium, black-rot), d'avril à août, souvent décidés la veille pour le lendemain |
| Registre actuel | Cahier papier dans le hangar, complété le soir « quand j'y pense », parfois reconstitué en fin de semaine de mémoire |

**Contexte.** Le viticulteur charentais fait partie des exploitants les plus traités de France : la pression fongique sur vigne impose un rythme de passages soutenu de fin avril à début août. Le registre est une obligation qu'il connaît (contrôles conditionnalité PAC, audits de la filière Cognac, certification environnementale demandée par les maisons de négoce), mais qu'il gère au minimum. Il a entendu parler de « l'obligation numérique 2027 » par sa chambre d'agriculture ou son technicien de coopérative, sans savoir précisément ce que ça implique.

**Frustrations.**
- Les logiciels qu'on lui a montrés (MesParcelles via la chambre) lui ont paru « faits pour les céréaliers de la Beauce » : trop de menus, trop de notions, obligation de tout paramétrer avant de pouvoir saisir quoi que ce soit.
- Il oublie de remplir le cahier et reconstitue de mémoire — il sait que c'est fragile en cas de contrôle.
- Pas de réseau dans une bonne partie de ses parcelles.
- Il refuse de payer 500 €/an pour « un cahier ».

**Déclencheurs d'achat.**
- L'échéance du 1er janvier 2027, surtout quand elle sera relayée par la presse agricole, la chambre et le négociant à l'automne 2026.
- Un contrôle (ou celui d'un voisin) qui s'est mal passé.
- La certification environnementale (CEC / HVE) exigée par sa maison de négoce, qui demande un registre propre.
- Le bouche-à-oreille : un collègue de la CUMA qui lui montre l'appli sur son téléphone en trois gestes.

**Objections.**
- « Encore un abonnement. » → Réponse : tier gratuit pour essayer, prix annuel inférieur à une heure de son comptable.
- « Je ne suis pas à l'aise avec les applis. » → Réponse : démonstration en 3 écrans, zéro paramétrage obligatoire, saisie possible dès la première minute.
- « Et si votre boîte ferme, je perds tout ? » → Réponse : export complet de ses données à tout moment, format ouvert.
- « Il n'y a pas de réseau chez moi. » → Réponse : c'est précisément le cœur du produit.

### 2.2 Personas secondaires

#### Céréalier — Philippe, 45 ans, 140 ha en Poitou-Charentes

- **Contexte** : grandes cultures (blé, orge, colza, tournesol), 8–12 interventions phyto par an mais sur de grandes surfaces, déjà équipé d'un outil de gestion parcellaire ou tenté par MesParcelles via la chambre. Raisonne en îlots PAC.
- **Frustrations** : son outil actuel est cher et il n'en utilise que 20 % ; la saisie mobile y est médiocre ; il paie pour de la cartographie et des marges brutes qu'il calcule déjà sous Excel.
- **Déclencheurs** : renouvellement de son abonnement actuel (moment de bascule), échéance 2027, comparaison de prix brute (600 € vs 150 €).
- **Objections** : « Pulvo ne fait pas mes plans de fumure ni ma PAC. » C'est exact et assumé — Philippe n'est converti que s'il accepte de dissocier registre et gestion. Persona de deuxième vague, pas de lancement.

#### Maraîcher — Sophie, 38 ans, 4 ha diversifiés, vente directe

- **Contexte** : dizaines de cultures sur petites surfaces (planches, tunnels), traitements peu nombreux mais très variés, forte exigence de traçabilité (clients AMAP, GlobalGAP éventuel). Très sensible au prix.
- **Frustrations** : les outils existants ne gèrent pas bien la granularité « planche de 200 m² » ; le rapport prix/surface des suites classiques est absurde pour 4 ha.
- **Déclencheurs** : tier gratuit (3 parcelles) comme porte d'entrée, exigence de traçabilité d'un débouché.
- **Objections** : « 3 parcelles gratuites, c'est trop peu pour du maraîchage diversifié. » Vrai — le tier gratuit est calibré pour la viticulture ; le passage au payant à ~120 €/an reste défendable pour elle (10 €/mois).

#### Salarié d'exploitation — Kevin, 28 ans, tractoriste sur un domaine viticole de 60 ha

- **Contexte** : c'est lui qui pulvérise, mais c'est le chef qui est responsable du registre. Il a un smartphone récent et aucune réticence techno. Il ne décide pas de l'achat.
- **Frustrations** : il doit rapporter les infos au bureau (papier, SMS, photo du cahier) et se fait reprendre quand une dose ou une parcelle manque.
- **Rôle dans la vente** : **utilisateur prescripteur**. Si Kevin trouve l'appli agréable, il pousse son patron. Implication produit : la V1 doit permettre plusieurs utilisateurs sur un même compte (saisie par le salarié, responsabilité chez l'exploitant) — c'est un multi-utilisateur minimal, pas une gestion de droits fine.
- **Objections** : aucune de sa part ; l'objection est chez l'employeur (« un compte pour mon salarié, c'est plus cher ? » → non, inclus).

#### ETA — Entreprise de travaux agricoles, gérant 50 ans, 3 chauffeurs

- **Contexte** : traite pour le compte de dizaines de clients. Doit fournir à chaque client les éléments de son registre (le registre reste la responsabilité de l'exploitant). Volume de saisie élevé, multi-clients, multi-parcellaires.
- **Frustrations** : ressaisie des bons de travaux, transmission aux clients par papier ou SMS, aucune trace propre.
- **Déclencheurs** : gain de temps administratif chiffrable ; argument commercial vis-à-vis de ses clients (« je vous fournis vos lignes de registre au format conforme »).
- **Objections** : « Il me faut une vue par client » — c'est une vraie feature (multi-exploitations) qui n'est **pas dans la V1**. L'ETA est un persona V2, potentiellement avec un tarif dédié (~300 €/an). On le note, on ne le construit pas maintenant.

**Hiérarchie assumée : la V1 est conçue pour Jean-Marc, testée avec Kevin, vendable à Sophie. Philippe et l'ETA attendront.**

---

## 3. Périmètre V1 strict

### 3.1 Features IN

| # | Feature | Précision de périmètre |
|---|---|---|
| 1 | **Saisie d'un traitement en < 30 s** | Produit (recherche E-Phy + favoris), dose, parcelle(s), culture/usage, date-heure auto, surface/volume. Duplication d'un traitement sur plusieurs parcelles en un geste. |
| 2 | **PWA offline-first** | Saisie et consultation 100 % hors ligne ; file de synchronisation différée avec résolution de conflits simple (dernier écrit gagne + journal) ; installable sur l'écran d'accueil Android/iOS. |
| 3 | **Référentiel produits E-Phy** | Base ANSES synchronisée côté serveur (open data data.gouv.fr), répliquée en local sur l'appareil : nom commercial, n° AMM, usages autorisés. Alerte non bloquante si produit retiré. Zéro API tierce payante. |
| 4 | **Parcellaire minimal** | Liste de parcelles : nom, surface, culture, référence îlot PAC facultative. Pas de dessin cartographique — la référence PAC suffit réglementairement. |
| 5 | **Registre consultable et filtrable** | Vue chronologique, filtres par parcelle, produit, campagne. C'est l'écran du jour de contrôle. |
| 6 | **Export conforme découplé** | Couche d'export isolée du stockage (le modèle interne ne présume rien du format cible). V1 : CSV structuré + PDF de présentation. Le format officiel, quand il sera arrêté, sera un adaptateur de plus. |
| 7 | **Multi-utilisateur minimal** | N utilisateurs par exploitation, tous mêmes droits, trace de qui a saisi quoi. Pas de rôles ni permissions fines. |
| 8 | **Self-serve complet** | Inscription e-mail, essai via tier gratuit, paiement Stripe (abonnement annuel), upgrade/downgrade et résiliation sans intervention humaine, factures automatiques. |
| 9 | **Export intégral des données** | JSON + CSV de tout le compte, à tout moment. Argument anti-lock-in décisif pour ce public. |

### 3.2 Anti-périmètre : ce que Pulvo REFUSE de faire

L'anti-périmètre est contractuel : toute demande client portant sur cette liste reçoit un « non » poli et une explication, pas un ticket backlog.

| Feature refusée | Justification |
|---|---|
| **Météo et données de pulvérisation (vent, hygrométrie)** | Chaque agriculteur a déjà sa source météo. En faire une donnée du registre créerait une charge de saisie et une responsabilité (conseil implicite de traiter ou non) que nous ne voulons pas porter. Champ « commentaire » libre pour qui veut noter le vent. |
| **Cartographie satellite / dessin de parcelles (SIG)** | Coûteux à développer et maintenir, inutile réglementairement (la référence d'îlot PAC suffit), et c'est le terrain de jeu des suites à 600 €/an. C'est LA feature qui transforme un registre en usine à gaz. |
| **Calcul de marges, coûts d'intrants, stocks** | C'est de la gestion, pas du registre. Rentrer là-dedans nous met en concurrence frontale avec Smag et MesParcelles sur leur terrain, avec leurs moyens. |
| **Conseil phytosanitaire, recommandations de traitement, OAD** | Terrain réglementé (séparation conseil/vente, agrément conseil) et risque juridique majeur en cas de mauvais conseil. Pulvo enregistre ce qui a été fait, ne suggère jamais quoi faire. |
| **Plans de fumure, registre d'irrigation, cahier d'épandage** | Autres obligations, autres référentiels, autres échéances. Chaque registre supplémentaire double la surface réglementaire à maintenir. Éventuel terrain d'expansion post-PMF, jamais en V1. |
| **Interfaçage matériel (consoles de pulvérisateur, ISOBUS)** | Écosystème fragmenté, intégrations coûteuses, cible équipée = grandes exploitations qui ne sont pas notre marché. |
| **Application native iOS/Android (App Store / Play Store)** | Une PWA couvre le besoin (offline, installation écran d'accueil) sans doubler l'effort de développement ni subir les cycles de validation des stores. Décision réversible si un blocage PWA majeur apparaît sur iOS. |
| **Télédéclaration automatique vers un portail d'État** | Ce portail n'existe pas. On ne construit pas d'intégration vers une cible imaginaire ; on garde l'export découplé pour s'adapter le jour venu. |
| **Gestion multi-exploitations (vue ETA, comptables, groupes)** | Vraie opportunité, mais complexité de modèle de données et de facturation disproportionnée pour une V1 solo. Reporté en V2 avec un tarif dédié. |
| **Mode « conseiller » pour chambres et coopératives** | Canal de distribution séduisant mais qui impose des features d'administration déléguée et casse le self-serve pur. Pas avant d'avoir prouvé la traction directe. |
| **API publique** | Personne ne l'a demandée ; une API est un contrat de maintenance perpétuel. L'export JSON/CSV couvre l'interopérabilité de base. |
| **Traductions / autres pays UE** | Le règlement est européen, l'opportunité est réelle, mais chaque pays a ses référentiels produits (équivalents E-Phy) et ses subtilités. La France d'abord, à fond. |

### 3.3 Zone grise tranchée

- **Photos jointes à un traitement** (étiquette, facture) : OUT en V1. Coût de stockage et de synchro offline non trivial, valeur réglementaire nulle.
- **Rappels de saisie** (notification « vous avez traité hier ? ») : OUT en V1, IN en V1.1 si la rétention le justifie. Faible coût, mais on ne retarde pas le lancement pour ça.
- **Délais avant récolte (DAR) affichés depuis E-Phy** : IN en simple affichage informatif à la saisie (la donnée est déjà dans E-Phy, coût marginal quasi nul, valeur perçue forte). Aucun blocage, aucune alerte prescriptive.

---

## 4. Modèle économique

### 4.1 Structure des tiers

| | **Gratuit** | **Pulvo Standard** |
|---|---|---|
| Prix | 0 € | **139 €/an TTC** (soit ~11,60 €/mois, facturation annuelle uniquement) |
| Parcelles | **3 maximum** | Illimitées |
| Traitements | Illimités sur les 3 parcelles | Illimités |
| Utilisateurs | 1 | Jusqu'à 5 |
| Historique consultable | Campagne en cours | Illimité (obligation légale de conservation : l'historique n'est jamais supprimé, seulement inaccessible en lecture au-delà de la campagne courante sur le tier gratuit — restitué intégralement à l'upgrade et toujours présent dans l'export de données) |
| Export registre conforme | **Oui** (CSV + PDF) | Oui |
| Export intégral des données | Oui | Oui |
| Support | FAQ / e-mail sans engagement | E-mail prioritaire (< 48 h) |

**Choix assumés :**

- **139 € et pas 120–150 « environ »** : un prix unique, net, sous la barre psychologique des 150 €, qui laisse dire « moins de 12 € par mois » et « quatre fois moins cher que les suites de gestion ». Facturation annuelle uniquement : trésorerie immédiate, churn mécanique réduit, et cohérent avec un usage saisonnier.
- **L'export conforme est GRATUIT, y compris sur le tier gratuit.** Contre-intuitif, mais décisif : verrouiller l'export ferait de Pulvo un piège, et ce public a une mémoire longue pour les pièges. La limite du gratuit est **structurelle (3 parcelles)**, pas fonctionnelle. Un vrai viticulteur a 15–40 parcelles : le gratuit lui sert à essayer, pas à vivre.
- **Pas de tier « Pro » en V1.** Un seul prix = une seule page de pricing, zéro arbitrage mental. Le tarif ETA/multi-exploitations (~300 €/an) viendra avec la feature, en V2.

### 4.2 Logique d'upgrade

Le tier gratuit est un **essai grandeur nature**, pas un produit de destination.

**Déclencheurs d'upgrade, par ordre d'efficacité attendue :**

1. **Le mur des 3 parcelles.** L'utilisateur saisit son parcellaire réel à l'onboarding ; dès la 4e parcelle, écran d'upgrade avec le prix et le bouton Stripe. C'est le déclencheur principal : il survient dans les 10 premières minutes pour tout viticulteur sérieux.
2. **La fin de campagne.** À l'automne, le tier gratuit perd l'accès en lecture à la campagne écoulée : e-mail « Votre registre 2026 reste conservé — passez au Standard pour le consulter et le présenter en contrôle ».
3. **Le deuxième utilisateur.** L'exploitant qui veut faire saisir son salarié doit passer au Standard.
4. **L'échéance réglementaire.** Séquence e-mail calée sur le calendrier : rappels en octobre-décembre 2026 (« au 1er janvier, le papier ne suffit plus »), sans catastrophisme mais sans détour.

### 4.3 Ordres de grandeur économiques

- **Coûts fixes cibles : < 100 €/mois** (un VPS, sauvegardes externalisées, e-mails transactionnels, nom de domaine, Stripe à la transaction). Marge brute > 95 %.
- **Seuil de viabilité psychologique : 300 abonnés = ~41 700 €/an** de revenu récurrent — vivable en solo. **1 000 abonnés = ~139 000 €/an** : objectif de croisière à 24 mois.
- Le marché adressable ne manque pas de profondeur : plusieurs dizaines de milliers d'exploitations viticoles en France, des centaines de milliers d'exploitations toutes cultures confondues, toutes soumises à l'obligation 2027. Capter 1 000 comptes payants représente une pénétration inférieure à 1 % du segment — l'enjeu est l'exécution et la distribution, pas la taille du marché.
- **CAC cible : < 30 €** (contenu SEO « registre phyto obligatoire 2027 », bouche-à-oreille, présence sur les salons locaux type salons des vins de Cognac — pas de publicité payante avant preuve de conversion organique).

---

## 5. Risques et mitigations

| # | Risque | Probabilité | Impact | Mitigation |
|---|---|---|---|---|
| R1 | **Format réglementaire mouvant** — le format d'export exigé par l'administration n'est pas encore arrêté ; il peut être publié tard, changer, ou varier selon les contrôles. | Élevée | Moyen | Architecture : couche d'export totalement découplée du stockage (le modèle interne capture toutes les données minimales + heure ; un format cible = un adaptateur). Veille active (DGAL, presse agricole, chambres). Communication client honnête : « nous garantissons la mise à jour de l'export, incluse dans l'abonnement » — le risque devient un argument de vente. |
| R2 | **Report ou assouplissement de l'échéance 2027** — le calendrier a déjà glissé de 2026 à 2027 ; un nouveau report casserait l'urgence d'achat. | Moyenne | Élevé | Ne pas construire le message uniquement sur la peur du gendarme : vendre d'abord le gain de temps et la tranquillité (valables même sans obligation). Diversifier les déclencheurs (certifications filière, exigences des négociants, HVE). Structure de coûts si basse que l'entreprise survit à un report d'un an. |
| R3 | **Concurrence** — les suites établies peuvent lancer une offre « registre seul » à bas prix ; d'autres micro-SaaS auront la même idée. | Élevée | Moyen | Vitesse : être présent et référencé avant l'automne 2026, quand la demande explosera. Les gros sont structurellement incapables de vendre un produit à 139 € en self-serve sans cannibaliser leur gamme. Contre les micro-concurrents : l'exécution offline (difficile à bien faire) et l'ancrage local Charente/Cognac comme tête de pont de bouche-à-oreille. |
| R4 | **Saisonnalité** — les traitements vont d'avril à août ; hors saison, ni usage ni acquisition naturelle ; risque de churn massif au premier renouvellement. | Certaine | Élevé | Facturation annuelle (le renouvellement tombe une fois, pas douze). Calendrier d'acquisition calé sur les moments décisionnels : automne-hiver = période où l'agriculteur choisit ses outils et où tombera la pression réglementaire pré-2027 — c'est la vraie saison commerciale, pas le printemps. E-mails de fin de campagne (« votre registre 2026 est complet et archivé ») pour matérialiser la valeur juste avant renouvellement. |
| R5 | **Dépendance à la base E-Phy** — changement de format open data, interruption de publication, données erronées. | Faible | Moyen | Synchronisation côté serveur avec validation de schéma avant diffusion aux clients ; la base répliquée localement continue de fonctionner même si la source est interrompue ; saisie manuelle libre (produit + AMM) toujours possible en secours. |
| R6 | **Facteur solo** — un seul développeur : maladie, accident, tunnel de maintenance ; et un produit « registre légal » exige une fiabilité de conservation irréprochable. | Moyenne | Élevé | Périmètre volontairement minuscule (l'anti-périmètre est la première mesure de gestion du risque). Stack ennuyeuse et éprouvée, sauvegardes automatisées testées, monitoring simple. Export intégral des données côté client = même en cas de disparition du service, aucun client n'est piégé (et c'est écrit dans les CGV). |
| R7 | **Adoption par un public peu technophile** — l'inscription self-serve peut être un mur pour le cœur de cible. | Moyenne | Élevé | Onboarding réduit à l'os : e-mail, nom d'exploitation, première parcelle, premier traitement — moins de 10 minutes, testé sur le terrain avec de vrais viticulteurs charentais avant lancement. Le salarié techno (persona Kevin) comme cheval de Troie. Vidéo de 90 secondes filmée dans un tracteur, pas une doc de 40 pages. |
| R8 | **Défaillance de synchronisation offline** — perte ou doublon de données de registre = perte de confiance fatale sur un produit dont la promesse est la conformité. | Moyenne | Critique | C'est LE chantier technique de la V1 : file de synchro idempotente, identifiants générés côté client, journal d'audit, tests automatisés des scénarios de conflit. Aucune suppression physique de lignes de registre (soft delete + trace). Budget de test disproportionné sur ce point précis, assumé. |

---

## 6. Critères de succès mesurables

Hypothèse de calendrier : lancement public au plus tard **octobre 2026**, pour capter la vague décisionnelle pré-échéance. Les objectifs « 3 mois » s'entendent à fin décembre 2026, les « 12 mois » à fin septembre 2027 (soit une campagne de traitements complète couverte).

### 6.1 À 3 mois (fin décembre 2026)

| Indicateur | Cible | Seuil d'alerte |
|---|---|---|
| Comptes créés (gratuit inclus) | ≥ 300 | < 100 |
| Abonnés payants | ≥ 50 | < 15 |
| Taux de conversion gratuit → payant | ≥ 15 % | < 5 % |
| Activation (compte avec ≥ 1 parcelle et ≥ 1 traitement saisi dans les 7 jours) | ≥ 60 % des inscrits | < 35 % |
| Temps médian de saisie d'un traitement (mesuré in-app) | ≤ 45 s (cible produit : 30 s) | > 90 s |
| Incidents de perte de données de synchronisation | **0** | ≥ 1 (critique, arrêt des chantiers features) |
| Part des inscriptions venant de Charente/Nouvelle-Aquitaine | ≥ 50 % | — (contrôle de la stratégie tête de pont) |

*Nota : décembre est hors saison de traitement — les 3 premiers mois mesurent l'acquisition et l'activation (saisie du parcellaire, éventuellement ressaisie de la campagne 2026), pas l'usage intensif.*

### 6.2 À 12 mois (fin septembre 2027)

| Indicateur | Cible | Seuil d'alerte |
|---|---|---|
| Abonnés payants | ≥ 400 (≥ 55 000 € ARR) | < 150 |
| Rétention des payants au premier renouvellement | ≥ 80 % | < 60 % |
| Usage en saison (comptes actifs ayant saisi ≥ 5 traitements entre avril et août 2027) | ≥ 70 % des payants | < 40 % (signal : ils paient mais ressaisissent a posteriori ou ont abandonné — churn différé garanti) |
| Saisies effectuées hors ligne puis synchronisées | ≥ 30 % du volume | < 10 % (la promesse offline ne rencontre pas l'usage réel) |
| Exports de registre générés (proxy de la valeur « jour de contrôle ») | ≥ 1 export par compte payant sur la campagne | — |
| NPS (enquête in-app post-campagne) | ≥ 50 | < 20 |
| Coût d'acquisition client moyen | ≤ 30 € | > 80 € |
| Coûts d'infrastructure mensuels | ≤ 100 €/mois | > 300 €/mois |

### 6.3 Critère de pivot

Si à fin décembre 2026 les abonnés payants sont sous le seuil d'alerte (< 15) **et** que la conversion gratuit → payant est < 5 % malgré une activation correcte, le problème n'est pas le produit mais le canal ou le prix : avant tout ajout de feature, revoir la distribution (partenariats négociants/CUMA, prescription par les techniciens) et tester un prix d'appel « première année ». **Aucun élargissement du périmètre fonctionnel n'est une réponse acceptable à un problème de distribution.**

---

*Document suivant : `02-architecture.md` — choix techniques (PWA, stockage local, file de synchronisation, modèle de données registre, pipeline E-Phy, couche d'export).*
