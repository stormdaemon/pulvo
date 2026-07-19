# Pulvo — Parcours utilisateurs

> **Document 03 — Parcours complets écran par écran : découverte, onboarding, usage quotidien (offline inclus), export, upgrade, gestion de compte.**
> Version 1.0 — 16 juillet 2026. S'appuie sur `01-concept.md` (personas, périmètre V1, anti-périmètre, pricing). Les identifiants d'écrans (E-01 à E-26) sont la référence commune pour les phases design et développement.

---

## 0. Conventions et principes transversaux

### 0.1 Index des écrans

| ID | Écran | Parcours |
|---|---|---|
| E-01 | Landing | Découverte |
| E-02 | Inscription | Découverte |
| E-03 | Vérification e-mail | Découverte |
| E-04 | Onboarding — Exploitation | Onboarding |
| E-05 | Onboarding — Première parcelle | Onboarding |
| E-06 | Onboarding — Premier traitement | Onboarding |
| E-07 | Onboarding — Succès + installation PWA | Onboarding |
| E-08 | Accueil / Registre chronologique | Quotidien |
| E-09 | Saisie d'un traitement | Quotidien |
| E-10 | Recherche produit E-Phy | Quotidien |
| E-11 | Sélection multi-parcelles (duplication) | Quotidien |
| E-12 | États hors ligne (bandeau, badges) — transversal | Quotidien / offline |
| E-13 | File de synchronisation (« Mes saisies en attente ») | Quotidien / offline |
| E-14 | Détail d'un conflit de synchronisation | Quotidien / offline |
| E-15 | Registre filtrable (vue « jour de contrôle ») | Export |
| E-16 | Export du registre — période et format | Export |
| E-17 | Export du registre — génération et téléchargement | Export |
| E-18 | Mur des 3 parcelles (paywall) | Upgrade |
| E-19 | Page abonnement (récapitulatif avant paiement) | Upgrade |
| E-20 | Stripe Checkout | Upgrade |
| E-21 | Confirmation d'abonnement | Upgrade |
| E-22 | Paramètres du compte | Compte |
| E-23 | Gestion de l'abonnement (portail Stripe) | Compte |
| E-24 | Downgrade / résiliation | Compte |
| E-25 | Export intégral des données | Compte |
| E-26 | Suppression du compte (RGPD) | Compte |

### 0.2 Principes d'interface non négociables

Dérivés du contexte réel d'usage (cabine de tracteur, gants, soleil, réseau absent) :

1. **Cibles tactiles ≥ 48 px**, boutons principaux pleine largeur en bas d'écran (zone du pouce). Utilisable avec des gants fins ou un doigt humide.
2. **Contraste élevé par défaut** (thème clair très contrasté, texte gros). Le soleil direct sur un écran Android d'entrée de gamme est le cas nominal, pas le cas limite.
3. **Jamais de blocage réseau.** Aucune action de saisie ou de consultation ne requiert la connexion. Les seuls écrans nécessitant le réseau sont : inscription (E-02), paiement (E-20) et suppression de compte (E-26).
4. **Zéro jargon logiciel.** On dit « enregistré sur le téléphone », pas « persisté localement » ; « envoyé », pas « synchronisé » (le mot « synchronisation » n'apparaît que dans le journal détaillé E-13).
5. **Tout message d'erreur dit trois choses** : ce qui s'est passé, ce que ça change pour l'utilisateur, ce qu'il peut faire. Jamais de code d'erreur seul, jamais d'anglais.
6. **Aucune donnée de registre n'est supprimée physiquement** (soft delete + journal). Les « suppressions » vues par l'utilisateur sont des masquages tracés — sauf la suppression RGPD du compte (E-26), qui est réelle et irréversible.

### 0.3 Vocabulaire des états de synchronisation

Trois états, trois représentations, partout les mêmes :

| État | Badge sur la ligne | Signification |
|---|---|---|
| Enregistré sur ce téléphone | Pastille orange + icône nuage barré | La donnée est en sécurité localement, en attente d'envoi |
| Envoyé | Aucun badge (état normal, invisible) | La donnée est sur le serveur |
| Conflit résolu | Pastille bleue + icône « i » | Deux versions ont existé, la plus récente a été gardée, détail consultable |

Le succès de la synchro est **silencieux** : on ne notifie que l'attente et l'anomalie, jamais le fonctionnement normal.

---

## 1. Parcours 1 — Découverte → landing → inscription

**Persona de référence : Jean-Marc**, 52 ans, viticulteur charentais. Il arrive sur Pulvo un soir de novembre 2026, depuis son canapé, sur son téléphone Android, après un article de la presse agricole ou le lien envoyé par un collègue de la CUMA (« regarde, c'est ça que je te montrais »).

### E-01 — Landing

**Contenu de l'écran (ordre vertical, mobile d'abord) :**

1. Titre : **« Le registre phyto le plus simple de France. »**
2. Sous-titre : « Saisissez votre traitement en 30 secondes depuis le tracteur, exportez votre registre conforme en un clic. Obligatoire au 1er janvier 2027 — prêt en 5 minutes. »
3. Bouton principal : **« Essayer gratuitement — sans carte bancaire »**
4. Vidéo de 90 secondes filmée dans une cabine de tracteur (autoplay muet, sous-titrée).
5. Bloc réassurance en trois points : « Fonctionne sans réseau » / « Export conforme inclus, même en gratuit » / « Vos données vous appartiennent : export complet à tout moment ».
6. Bloc réglementaire : « Le règlement (UE) 2023/564 impose le registre électronique au 1er janvier 2027. Le cahier papier ne suffira plus. » — factuel, sans catastrophisme.
7. Tableau de prix à deux colonnes : Gratuit (3 parcelles, 1 utilisateur, campagne en cours, export inclus) / Standard 139 €/an TTC (parcelles illimitées, 5 utilisateurs, historique illimité).
8. FAQ courte : « Et s'il n'y a pas de réseau dans mes vignes ? », « Et si vous fermez, je perds tout ? », « C'est compliqué à installer ? », « Mon salarié peut-il saisir à ma place ? ».
9. Bouton secondaire répété en pied de page + lien discret « Se connecter ».

**État d'esprit.** Méfiant et pressé. Jean-Marc a déjà vu passer des logiciels « faits pour les céréaliers de la Beauce ». Il cherche trois réponses en dix secondes : combien ça coûte, est-ce que c'est compliqué, est-ce qu'on va le piéger. Il lit en diagonale, sur mobile, le soir.

**Frictions et désamorçage.**

| Friction | Désamorçage |
|---|---|
| « Encore un abonnement » | Prix affiché dès la landing, sans clic. « Sans carte bancaire » écrit dans le bouton principal lui-même, pas en petit dessous. |
| Peur du piège (lock-in) | « Export complet à tout moment » en bloc de réassurance, repris dans la FAQ. |
| Doute sur sa capacité à s'en servir | La vidéo montre un vrai viticulteur, des gants, un vrai téléphone — pas une démo studio. |
| « Pas de réseau chez moi » = disqualification immédiate des autres outils | « Fonctionne sans réseau » est le premier point de réassurance, avant même le prix. |

**Sad paths.**
- *Landing consultée sans réseau stable (3G de campagne)* : la page pèse < 300 Ko hors vidéo, la vidéo est en chargement différé. Aucun contenu bloquant.
- *L'utilisateur clique « Se connecter » alors qu'il n'a pas de compte* : l'écran de connexion propose en pied « Pas encore de compte ? Créer un compte gratuit ».

### E-02 — Inscription

**Contenu.** Un seul écran, trois champs :

1. Adresse e-mail
2. Mot de passe (8 caractères minimum, indicateur simple « correct / trop court », **pas** de règles baroques majuscule-chiffre-symbole)
3. Case à cocher : « J'accepte les [conditions d'utilisation] et la [politique de confidentialité] » (liens ouvrant en superposition, pas en nouvel onglet)
4. Bouton : **« Créer mon compte gratuit »**
5. Rappel sous le bouton : « Gratuit, sans carte bancaire, sans engagement. »

Pas de nom, pas de téléphone, pas de SIRET à ce stade : tout ce qui peut attendre attend.

**État d'esprit.** C'est le moment où il peut décrocher. Chaque champ supplémentaire est une raison de « voir ça plus tard » — et plus tard n'arrive jamais.

**Frictions et désamorçage.**
- *Il n'a pas d'adresse e-mail « propre »* : n'importe quelle adresse fonctionne (gmail, orange.fr, adresse de l'exploitation). Aucune validation snob.
- *Il tape mal son e-mail (gros doigts, petit clavier)* : détection des coquilles fréquentes avec suggestion douce : « Vouliez-vous dire **@gmail.com** ? » (non bloquant).
- *Peur de la CB* : elle n'est demandée nulle part dans ce parcours, et l'écran le dit.

**Messages d'erreur (texte exact).**

| Cas | Message |
|---|---|
| E-mail déjà utilisé | « Un compte existe déjà avec cette adresse. [Se connecter] ou [Recevoir un lien de réinitialisation du mot de passe]. » |
| E-mail invalide | « Cette adresse e-mail ne semble pas correcte. Vérifiez qu'elle contient bien un @ et un point (exemple : jean.dupont@gmail.com). » |
| Mot de passe trop court | « Votre mot de passe doit contenir au moins 8 caractères. Astuce : une phrase courte fonctionne très bien. » |
| CGU non cochées | « Merci de cocher la case d'acceptation des conditions pour continuer. » |
| Perte de réseau au moment de valider | « Impossible de créer le compte : pas de connexion internet. Vos informations sont conservées sur cet écran — réessayez dès que le réseau revient. [Réessayer] » (les champs restent remplis, le mot de passe n'est pas effacé) |
| Erreur serveur | « Notre serveur ne répond pas. Ce n'est pas de votre faute — réessayez dans une minute. Si le problème persiste, écrivez-nous à contact@pulvo.fr. [Réessayer] » |

### E-03 — Vérification e-mail

**Comportement.** L'inscription connecte immédiatement l'utilisateur et lance l'onboarding (E-04) : **la vérification d'e-mail ne bloque rien**. Un bandeau discret persiste en haut de l'application : « Confirmez votre adresse e-mail pour sécuriser votre compte. [Renvoyer l'e-mail] ». L'e-mail envoyé contient un lien à un clic ; il est requis uniquement avant le premier export (E-16) et avant tout paiement (E-19), pour garantir la récupérabilité du compte.

**État d'esprit.** L'élan est là ; l'interrompre pour aller fouiller une boîte mail sur le même téléphone (changement d'application, spam, mot de passe de la boîte oublié) tuerait la moitié des activations.

**Sad paths.**
- *E-mail jamais reçu* : bouton « Renvoyer l'e-mail » (limité à 1/minute) + texte « Pensez à vérifier le dossier indésirables. Adresse erronée ? [Corriger mon adresse e-mail] ».
- *Lien expiré (48 h)* : page « Ce lien a expiré. Un nouveau lien vient de vous être envoyé à jean.dupont@gmail.com. »
- *Lien ouvert sur un autre appareil* : la vérification aboutit quel que soit l'appareil ; message « Adresse confirmée. Vous pouvez retourner sur Pulvo. »

---

## 2. Parcours 2 — Onboarding : exploitation, première parcelle, premier traitement

**Objectif contractuel : moins de 5 minutes entre la fin de l'inscription et le premier traitement enregistré.** Le chronomètre ci-dessous est l'hypothèse nominale pour Jean-Marc, à valider en test terrain (critère `01-concept.md` § 6.1 : activation ≥ 60 %).

| Étape | Écran | Durée cible | Cumul |
|---|---|---|---|
| Nommer l'exploitation | E-04 | 0:30 | 0:30 |
| Créer la première parcelle | E-05 | 1:00 | 1:30 |
| Saisir le premier traitement | E-06 | 2:30 | 4:00 |
| Écran de succès + proposition d'installation | E-07 | 0:30 | 4:30 |

Un indicateur de progression sobre (« Étape 1 sur 3 ») figure en haut de chaque écran. Chaque écran a un seul bouton principal. **Aucune étape n'est sautable sauf le traitement** (lien discret « Je saisirai mon premier traitement plus tard » sur E-06 — on préfère une activation partielle à un abandon).

### E-04 — Onboarding : exploitation

**Contenu.**
1. Titre : « Bienvenue. Commençons par votre exploitation. »
2. Champ : **Nom de l'exploitation** (exemple en placeholder : « Domaine des Brandes »)
3. Champ : **Département** (liste déroulante pré-triée, géolocalisation proposée mais jamais imposée)
4. Choix : **Production principale** — Viticulture / Grandes cultures / Maraîchage / Arboriculture / Autre (gros boutons, un seul choix ; sert uniquement à pré-trier les cultures proposées ensuite, jamais à restreindre)
5. Bouton : « Continuer »

**État d'esprit.** Soulagé qu'on ne lui demande ni SIRET, ni numéro PACAGE, ni surface totale. Il s'attend au pire (le souvenir de MesParcelles) ; chaque champ absent est une bonne surprise.

**Frictions et désamorçage.**
- *« Pourquoi le département ? »* : micro-texte sous le champ : « Sert uniquement à pré-remplir vos cultures les plus probables. »
- *Il gère deux entités juridiques* : hors sujet en V1 (une exploitation par compte) ; s'il le demande au support, la réponse est un second compte. Aucune complexité multi-exploitations dans l'interface (anti-périmètre).

**Messages d'erreur.**
- Nom vide : « Donnez un nom à votre exploitation — même “Chez moi” fonctionne, vous pourrez le changer plus tard. »

### E-05 — Onboarding : première parcelle

**Contenu.**
1. Titre : « Créez votre première parcelle. Les autres viendront après. »
2. Champ : **Nom de la parcelle** (placeholder : « Les Fosses », « Derrière le hangar »)
3. Champ : **Surface** en hectares (clavier numérique, virgule acceptée : « 1,85 »)
4. Champ : **Culture** (liste pré-triée selon la production principale : pour la viticulture, « Vigne » est pré-sélectionnée)
5. Champ facultatif replié : **Référence îlot PAC** (« Facultatif — utile pour vos contrôles PAC »)
6. Bouton : « Créer la parcelle »

Conformément à l'anti-périmètre : **aucune carte, aucun dessin de parcelle**. Une parcelle est une ligne de liste, pas un polygone.

**État d'esprit.** C'est ici qu'il compare mentalement avec « le logiciel de la chambre » où il fallait importer son parcellaire PAC avant de pouvoir faire quoi que ce soit. La saisie d'UNE parcelle en 4 champs dont un facultatif est l'anti-démonstration.

**Frictions et désamorçage.**
- *Il ne connaît pas la surface exacte de tête* : micro-texte « Une valeur approximative suffit pour commencer, vous pourrez la corriger. »
- *Il a 25 parcelles et redoute la corvée* : texte de bas d'écran : « Vous pourrez ajouter vos autres parcelles à tout moment, ou les dupliquer d'un geste. » (La limite de 3 du tier gratuit n'est **pas** mentionnée ici — on ne parle pas d'argent pendant l'onboarding ; le mur arrivera naturellement à la 4e parcelle, voir E-18.)
- *La culture exacte n'est pas dans la liste* : champ à saisie libre avec suggestions ; toute valeur libre est acceptée.

**Messages d'erreur.**
- Surface vide ou nulle : « Indiquez la surface de la parcelle en hectares (exemple : 1,5). Une valeur approximative suffit. »
- Surface aberrante (> 1 000 ha) : « 1 200 ha pour une parcelle, c'est inhabituel. Confirmez ou corrigez la valeur. [C'est bien ça] [Corriger] » (non bloquant après confirmation).

### E-06 — Onboarding : premier traitement

**Contenu.** C'est le même formulaire que la saisie quotidienne (E-09), présenté avec un accompagnement supplémentaire.

1. Titre : « Enregistrez votre dernier traitement — même celui d'il y a quinze jours. »
2. **Produit** : champ de recherche E-Phy (voir E-10) — par nom commercial ou n° AMM.
3. **Dose** : valeur + unité (unités proposées selon le produit : l/ha, kg/ha, g/hl…).
4. **Parcelle** : la parcelle créée en E-05 est pré-sélectionnée.
5. **Culture / usage** : pré-rempli depuis la parcelle ; l'usage E-Phy correspondant est proposé.
6. **Date et heure** : pré-remplies à maintenant, modifiables en deux touches (« Aujourd'hui / Hier / Autre date »).
7. **Surface traitée** : pré-remplie avec la surface de la parcelle, modifiable.
8. Bouton : **« Enregistrer le traitement »**
9. Lien discret en bas : « Je saisirai mon premier traitement plus tard »

Affichage informatif du **DAR** (délai avant récolte) issu d'E-Phy sous le produit sélectionné — simple information, aucun blocage, aucune alerte prescriptive (périmètre `01-concept.md` § 3.3).

**État d'esprit.** En novembre, il n'a pas traité depuis août : le titre l'autorise explicitement à saisir un traitement passé, sinon il ne saurait pas quoi mettre et abandonnerait. C'est aussi le moment de vérité : « est-ce que je trouve MON produit ? »

**Frictions et désamorçage.**
- *Orthographe des noms commerciaux* : recherche tolérante (insensible aux accents, majuscules, tirets ; tolérance de frappe d'un caractère) — voir E-10.
- *Trop de champs d'un coup* : cinq des sept champs sont pré-remplis ou pré-sélectionnés ; il ne tape réellement que le produit et la dose.
- *Peur de « mal remplir » un document légal* : micro-texte de clôture : « Tout est modifiable après enregistrement. Chaque modification est tracée, comme sur un vrai registre. »

**Messages d'erreur et sad paths** : identiques à la saisie quotidienne — voir E-09 et E-10.

### E-07 — Onboarding : succès + installation PWA

**Contenu.**
1. Confirmation visuelle forte : « ✔ Votre registre est ouvert. Premier traitement enregistré. »
2. Compteur de valeur immédiate : « Temps de saisie : 41 secondes. À ce rythme, votre saison entière tient en moins de 10 minutes. » (temps réel mesuré sur E-06)
3. Bloc principal : **« Installez Pulvo sur votre écran d'accueil »** — instructions adaptées au navigateur détecté (Android/Chrome : bouton d'installation direct ; iOS/Safari : visuel en deux images « Partager → Sur l'écran d'accueil »).
4. Argument : « Une fois installé, Pulvo fonctionne **même sans réseau, au milieu des vignes**. »
5. Bouton secondaire : « Plus tard, accéder à mon registre »

**État d'esprit.** Petit sommet de satisfaction — c'est le moment de demander l'installation, pas avant (avant, il n'a aucune raison d'accepter) ni après (il ne reviendra pas sur cet écran).

**Frictions et sad paths.**
- *iOS ne propose pas d'installation automatique* : le tutoriel en deux images remplace le bouton ; s'il ignore l'étape, une carte de rappel non intrusive apparaît sur E-08 après la deuxième session : « Installez Pulvo pour saisir sans réseau. [Voir comment] [Plus tard] ».
- *Navigateur exotique sans support PWA* : « Votre navigateur ne permet pas l'installation. Pulvo fonctionne aussi depuis le navigateur, mais pour la saisie sans réseau nous recommandons Chrome (Android) ou Safari (iPhone). »
- *Il a cliqué « plus tard » sur le premier traitement en E-06* : E-07 s'adapte : « ✔ Votre registre est prêt. » et E-08 affiche une carte « Saisissez votre premier traitement — 30 secondes chrono. [C'est parti] ».

---

## 3. Parcours 3 — Usage quotidien : saisie en mobilité, mode offline

**Persona de référence : Jean-Marc en mai 2027, 6 h 30, cabine du pulvérisateur**, gants fins, soleil rasant sur l'écran, zéro barre de réseau, pressé de finir avant le vent. Persona secondaire : **Kevin**, tractoriste, qui saisit pour le compte de son patron (compte Standard multi-utilisateurs).

### E-08 — Accueil / Registre chronologique

**Contenu.**
1. Bouton principal, énorme, fixe en bas d'écran : **« + Nouveau traitement »**
2. Liste chronologique des traitements (le plus récent en haut) : date, produit, parcelle(s), dose — une ligne par traitement, badges d'état de synchro (§ 0.3).
3. En-tête : nom de l'exploitation, campagne en cours, accès aux filtres (E-15), aux parcelles, aux réglages (E-22).
4. Bandeau d'état réseau **uniquement si hors ligne** (voir E-12).

**État d'esprit.** Il ouvre l'application pour une seule chose : saisir. Tout le reste est secondaire et doit s'effacer.

**Friction.** *Il ouvre l'appli avec des gants, en plein soleil* : le bouton « + Nouveau traitement » occupe toute la largeur, contraste maximal ; l'application s'ouvre en < 2 secondes même hors ligne (tout est local).

### E-09 — Saisie d'un traitement

**Contenu.** Formulaire unique, vertical, dans l'ordre de la réflexion de l'utilisateur :

1. **Produit** — les **favoris d'abord** : les produits déjà utilisés s'affichent en boutons avant toute recherche (en mai, ses 4 fongicides habituels couvrent 90 % des cas : zéro frappe). Sinon, recherche E-Phy (E-10).
2. **Dose** — pré-remplie avec la **dernière dose utilisée pour ce produit**, modifiable. Unité verrouillée sur celle du produit.
3. **Parcelle(s)** — liste courte des parcelles, tri par usage récent, sélection multiple (E-11).
4. **Culture / usage** — pré-rempli depuis la parcelle.
5. **Date et heure** — automatiques (= maintenant), modifiables : « Aujourd'hui / Hier / Autre ».
6. **Surface ou volume traité** — pré-rempli avec la somme des surfaces des parcelles sélectionnées, modifiable (traitement partiel).
7. Champ **Commentaire** libre, replié par défaut (c'est ici que qui veut note le vent — pas de champ météo, anti-périmètre).
8. Bouton : **« Enregistrer »** — l'enregistrement est **local d'abord, toujours** : il réussit en < 1 seconde, réseau ou pas.

**Scénario nominal chronométré (produit favori, une parcelle) :** ouvrir l'appli (2 s) → « + Nouveau traitement » (2 s) → toucher le favori « CUPROFIX » (2 s) → dose pré-remplie, OK (3 s) → toucher la parcelle « Les Fosses » (3 s) → date/heure/surface automatiques (0 s) → « Enregistrer » (2 s). **Total : ~15 s de manipulation, marge conforme à la promesse des 30 s.**

**État d'esprit.** Il est dans une tâche physique, l'appli est une parenthèse à réduire au minimum. Toute question que l'appli lui pose est une question de trop.

**Frictions et désamorçage.**

| Friction | Désamorçage |
|---|---|
| Gants → frappe pénible | Le parcours nominal ne demande **aucune frappe clavier** (favoris + pré-remplissages + listes). |
| Soleil → écran illisible | Contraste maximal, polices grandes, pas d'éléments gris clair porteurs d'information. |
| Interruption en cours de saisie (appel, manœuvre) | Le brouillon est conservé localement ; à la réouverture : « Reprendre la saisie en cours ? [Reprendre] [Abandonner] ». |
| Doute sur la dose réglementaire | Pulvo **n'alerte pas et ne valide pas** les doses (anti-périmètre conseil) ; il affiche la dose homologuée E-Phy à titre informatif sous le champ, sans jugement. |

**Messages d'erreur (texte exact).**

| Cas | Message |
|---|---|
| Dose vide | « Indiquez la dose appliquée. La dernière fois, vous aviez saisi 2,5 kg/ha pour ce produit. [Reprendre 2,5 kg/ha] » |
| Aucune parcelle sélectionnée | « Sélectionnez au moins une parcelle traitée. » |
| Date future | « Cette date est dans le futur. Un registre enregistre ce qui a été fait — vérifiez la date. [Corriger] [C'est bien ça] » (non bloquant : le semis d'un doute suffit, on n'interdit rien) |
| Produit retiré du marché (donnée E-Phy) | Alerte non bloquante à la sélection : « ⚠ Ce produit n'est plus autorisé selon la base E-Phy (retrait au 31/12/2026). Vous pouvez tout de même l'enregistrer : le registre reflète ce qui a été fait. » |

### E-10 — Recherche produit E-Phy

**Contenu.**
1. Champ de recherche : « Nom du produit ou n° AMM » — clavier plein pour le nom, bascule numérique si l'utilisateur commence par des chiffres.
2. Résultats instantanés dès 3 caractères, **depuis la base E-Phy répliquée localement** (la recherche fonctionne intégralement hors ligne).
3. Chaque résultat : nom commercial, n° AMM, mention d'usage principal. Produits retirés affichés en fin de liste avec le marqueur « N'est plus autorisé ».
4. En bas de liste, toujours visible : **« Produit introuvable ? Saisie manuelle »**.

**Recherche tolérante** : insensible à la casse, aux accents et aux tirets ; tolérance d'une faute de frappe ; recherche par début de mot (« cupro » trouve « CUPROFIX AZ »).

**Sad path central : produit introuvable dans E-Phy.** (Nouveau produit pas encore répliqué, base locale pas à jour, orthographe trop éloignée, produit de biocontrôle au nom d'usage différent du nom commercial.)

Écran de saisie manuelle :
> « **Produit introuvable dans la base E-Phy.** Vous pouvez l'enregistrer manuellement — votre registre reste valable, c'est la réalité du traitement qui compte.
> Nom commercial : [______]
> N° AMM (sur l'étiquette du bidon, 7 chiffres) : [______] (facultatif mais recommandé)
> Nous rapprocherons automatiquement ce produit de la base E-Phy dès que possible. »

Si le n° AMM saisi manuellement correspond ultérieurement à une entrée E-Phy (mise à jour de la base), le rapprochement est automatique et silencieux ; le nom saisi par l'utilisateur est conservé en alias.

**Message si la base locale est ancienne** (> 30 jours sans synchro, affiché en tête de résultats, non bloquant) : « Votre liste de produits date du 12 avril. Elle se mettra à jour au prochain passage en zone couverte. »

### E-11 — Sélection multi-parcelles (duplication en un geste)

**Contenu.** Dans le champ Parcelle de E-09 : liste à sélection multiple avec cases larges, bouton « Tout sélectionner », compteur en pied (« 6 parcelles — 11,4 ha »). La surface traitée (champ 6 de E-09) se recalcule en direct. À l'enregistrement, Pulvo crée **une ligne de registre par parcelle** (exigence réglementaire), mais l'utilisateur n'a fait qu'une saisie.

**État d'esprit.** Le passage fongicide type couvre 8 parcelles dans la matinée : sans cette fonction, Pulvo serait 8 fois plus lent que le cahier, avec elle il est 8 fois plus rapide.

**Friction.** *Doses différentes selon les parcelles (bas de coteau plus poussant)* : le cas nominal est une dose unique ; pour l'exception, il enregistre puis duplique-modifie depuis la ligne créée (« Dupliquer ce traitement » dans le détail d'une ligne). On ne complexifie pas le formulaire principal pour le cas minoritaire.

### E-12 — États hors ligne (transversal)

**Ce que voit exactement l'utilisateur sans réseau :**

1. **Bandeau fin en haut de l'écran**, gris foncé, non intrusif, permanent tant que l'appareil est hors ligne :
   > « Hors ligne — vos saisies sont enregistrées sur ce téléphone et seront envoyées automatiquement. »
2. **Tout le reste est identique.** Saisie (E-09), recherche produit (E-10), consultation du registre (E-08, E-15) : aucune fonction dégradée, aucun bouton grisé, aucun écran « pas de connexion ». C'est le cœur de la promesse : le mode offline n'est pas un mode.
3. Chaque traitement enregistré hors ligne porte le **badge orange « nuage barré »** (§ 0.3) dans la liste E-08, avec en légende au premier usage : « En attente d'envoi — vos données sont en sécurité sur ce téléphone. »
4. Les **exports (E-16) sont possibles hors ligne** (générés localement) ; seule mention : « Cet export contient vos saisies non encore envoyées » le cas échéant.

**Ce qui est indisponible hors ligne** (et le message affiché) :
- Paiement / abonnement : « Le paiement nécessite une connexion internet. Réessayez en zone couverte — rien ne presse, vos saisies continuent de fonctionner. »
- Invitation d'un utilisateur, suppression de compte : même construction (« nécessite une connexion internet »).

**Comment la synchronisation se manifeste :**

- **Déclenchement automatique** : au retour du réseau (événement système), à l'ouverture de l'application, et toutes les 15 minutes en arrière-plan si l'application est ouverte. Aucun bouton « Synchroniser » à actionner dans le parcours nominal (un bouton « Envoyer maintenant » existe dans E-13 pour les anxieux et le support).
- **Pendant l'envoi** : le bandeau devient brièvement « Envoi en cours… (3 traitements) », puis disparaît. Les badges orange s'éteignent un à un.
- **Après l'envoi** : rien. Pas de notification de succès, pas de coche verte qui clignote. Le silence est l'état normal (§ 0.3).
- **Perte de réseau EN PLEINE saisie** (le réseau tombe entre l'ouverture du formulaire et l'enregistrement) : **strictement aucun effet**. L'enregistrement est local d'abord dans tous les cas ; l'utilisateur ne voit que l'apparition du bandeau « Hors ligne » et du badge orange sur sa ligne. C'est le scénario R8 du concept : il ne doit jamais exister de fenêtre temporelle où une saisie peut se perdre.
- **Fermeture de l'application avec des saisies en attente** : les données sont dans le stockage persistant local (IndexedDB) ; elles survivent au redémarrage du téléphone. Si des saisies attendent depuis plus de 7 jours, une carte apparaît sur E-08 : « 3 traitements attendent d'être envoyés depuis le 2 mai. Ouvrez Pulvo en zone couverte quelques secondes pour les mettre à l'abri sur nos serveurs. »

**Principes techniques exposés à l'utilisateur (formulés sans jargon) :**
- Identifiants générés côté client (UUID) → jamais de doublon lors des renvois (file idempotente).
- File d'envoi ordonnée et rejouable → une synchro interrompue reprend où elle en était, sans double ligne.
- Aucune suppression physique → une « suppression » hors ligne se synchronise comme un masquage tracé.

### E-13 — File de synchronisation (« Mes saisies en attente »)

**Accès** : toucher le bandeau hors ligne, ou Réglages → « Envoi et synchronisation ».

**Contenu.**
1. Liste des éléments en attente : « Traitement CUPROFIX — Les Fosses — 12 mai, 6 h 41 — en attente d'envoi ».
2. Bouton « Envoyer maintenant » (utile après retour en zone couverte si l'utilisateur ne veut pas attendre le cycle automatique).
3. Journal des dernières synchronisations : « 12 mai 12 h 03 — 4 traitements envoyés » ; les conflits résolus y figurent avec lien vers E-14.
4. Horodatage de la dernière mise à jour de la base E-Phy locale.

**État d'esprit.** 95 % des utilisateurs n'ouvriront jamais cet écran ; il existe pour les 5 % anxieux (« un registre légal, je veux VOIR que c'est parti ») et pour le support téléphonique (« ouvrez Réglages, dites-moi ce qui est écrit »).

**Messages d'erreur.**
- Échec d'envoi répété (serveur injoignable alors que le réseau est là) : « L'envoi a échoué 3 fois. Vos données restent en sécurité sur ce téléphone. Nous réessaierons automatiquement. Si le problème dure plus de 24 h, écrivez-nous à contact@pulvo.fr. »
- Élément rejeté par le serveur (cas limite, ex. compte downgradé entre-temps — voir E-24) : jamais de perte : l'élément reste local, marqué « À vérifier », avec explication en langage clair.

### E-14 — Détail d'un conflit de synchronisation

**Quand un conflit survient-il ?** Deux appareils modifient **la même ligne** hors ligne (ex. : Kevin corrige la dose depuis le tracteur pendant que Jean-Marc corrige la parcelle depuis le bureau), puis synchronisent. Les créations ne créent jamais de conflit (identifiants distincts) ; seules les modifications concurrentes d'une même ligne en créent.

**Règle (fixée dans `01-concept.md` § 3.1)** : **dernier écrit gagne** (horodatage de la modification sur l'appareil), **plus journal intégral** — la version perdante n'est pas détruite, elle est archivée dans l'historique de la ligne.

**Ce que voit l'utilisateur.** Pas de fenêtre bloquante « CONFLIT ! » — la résolution est automatique et l'information est disponible, pas imposée :

1. La ligne concernée porte la **pastille bleue « i »** (§ 0.3) dans E-08.
2. Au toucher, encart en tête du détail :
   > « **Ce traitement a été modifié depuis deux appareils.** La version la plus récente a été conservée (modifiée par Kevin le 12 mai à 11 h 32). L'autre version reste consultable ci-dessous — vous pouvez la rétablir si c'est la bonne.
   > Version conservée : dose 2,5 kg/ha — Version précédente : dose 2,25 kg/ha (Jean-Marc, 12 mai, 9 h 05). [Rétablir cette version] »
3. « Rétablir » crée une nouvelle modification tracée (jamais d'effacement d'historique).
4. La pastille disparaît une fois le détail consulté.

**Cas particulier — modification d'une ligne supprimée** : la suppression étant un masquage, la ligne est **restaurée avec la modification appliquée** (règle : on ne fait jamais disparaître une donnée qu'un utilisateur vient d'éditer) et l'encart l'explique : « Ce traitement avait été supprimé depuis un autre appareil, puis modifié ici. Il a été conservé. [Le supprimer à nouveau] ».

**État d'esprit.** Le conflit typique concerne un compte multi-utilisateurs (patron + salarié). Le danger n'est pas technique, il est social : « l'appli a écrasé ma correction ». D'où : nommer QUI a modifié et QUAND, et toujours offrir le rétablissement.

---

## 4. Parcours 4 — Export du registre conforme

**Personas et contextes : Jean-Marc, un matin de contrôle conditionnalité PAC** (le contrôleur est dans la cour — stress maximal, besoin en 2 minutes) ; ou en décembre, pour l'audit de certification environnementale demandé par son négociant.

### E-15 — Registre filtrable (vue « jour de contrôle »)

**Contenu.** Vue chronologique complète avec filtres combinables : **campagne** (2026-2027 par défaut), **parcelle**, **produit**, période libre. Compteur de résultats (« 47 traitements — 12 parcelles »). Bouton en bas : **« Exporter ce registre »** (reprend les filtres actifs comme pré-réglage de E-16).

Sur le **tier gratuit**, le sélecteur de campagne montre les campagnes passées grisées avec un cadenas : « Campagne 2025-2026 — conservée. Consultable avec Pulvo Standard. [Voir] » (déclencheur d'upgrade n° 2, mène à E-19). La donnée n'est jamais supprimée, seulement inaccessible en lecture — et elle reste incluse dans l'export intégral (E-25).

**État d'esprit (jour de contrôle).** Tendu, pas le moment d'apprendre une interface. L'écran doit répondre à la question du contrôleur (« montrez-moi les traitements de telle parcelle ») en trois touches. C'est l'écran qui justifie l'abonnement à lui seul.

### E-16 — Export : période et format

**Contenu.**
1. **Période** : boutons rapides « Campagne en cours » (par défaut) / « Campagne précédente » / « Année civile » / « Personnalisée » (deux dates).
2. **Contenu** : « Tout le registre » (par défaut) ou « Ma sélection filtrée » (si l'on vient de E-15 avec filtres).
3. **Format** :
   - **PDF** — « Document de présentation, lisible par tous. Recommandé pour un contrôle sur place. »
   - **CSV** — « Format structuré lisible par machine, conforme au règlement (UE) 2023/564. Recommandé pour transmettre à l'administration. »
   - Les deux à la fois (option cochée par défaut).
4. Bouton : **« Générer mon registre »**

Micro-texte : « L'export inclut toutes les mentions obligatoires : produit, n° AMM, dose, culture et usage, parcelle et îlot PAC, date et heure, surface traitée. Quand l'administration précisera son format officiel, il sera ajouté ici, sans surcoût. » (Le risque R1 retourné en argument, conformément au concept.)

**Frictions et désamorçage.**
- *E-mail non vérifié* (voir E-03) : bandeau bloquant sur ce seul écran : « Confirmez votre adresse e-mail avant votre premier export, pour garantir la récupération de votre compte. [Renvoyer l'e-mail] ».
- *Il ne sait pas quel format choisir* : le choix par défaut (les deux) rend la question optionnelle.

### E-17 — Export : génération et téléchargement

**Comportement.** Génération **locale** (les données sont sur l'appareil) : fonctionne hors ligne, résultat en < 5 secondes. Écran de succès :

1. « ✔ Registre généré — Campagne 2026-2027, 47 traitements, 12 parcelles. »
2. Boutons : **« Télécharger le PDF »**, **« Télécharger le CSV »**, **« Partager »** (feuille de partage système : e-mail au contrôleur, au négociant, à soi-même).
3. Pied : « Généré le 16/07/2027 à 9 h 12 — chaque ligne porte son auteur et son historique de modifications. »

**Sad paths et messages.**

| Cas | Message |
|---|---|
| Période sans aucun traitement | « Aucun traitement enregistré sur cette période. Vérifiez la période choisie — ou, si vous n'avez pas traité, c'est une information en soi : un registre vide peut aussi être exporté. [Exporter quand même] [Changer la période] » |
| Saisies locales non synchronisées incluses | Mention sur l'écran de succès : « Cet export inclut 3 traitements pas encore envoyés à nos serveurs. Ils sont bien dans le document. » |
| Période demandée hors du droit de lecture (tier gratuit, campagne passée) | « La campagne 2025-2026 est conservée mais sa consultation nécessite Pulvo Standard. Vos données ne sont pas perdues : elles figurent aussi dans l'export intégral de vos données (Réglages). [Passer au Standard — 139 €/an] [Export intégral] » |
| Échec de génération (stockage plein, erreur inattendue) | « La génération a échoué. Vos données sont intactes. Libérez un peu d'espace sur votre téléphone ou réessayez — si le problème persiste : contact@pulvo.fr. [Réessayer] » |

---

## 5. Parcours 5 — Passage gratuit → payant

**Déclencheurs, par ordre d'efficacité attendue (`01-concept.md` § 4.2)** :
1. **Le mur des 3 parcelles** (E-18) — survient dans les 10 premières minutes pour tout viticulteur sérieux.
2. **La fin de campagne** : perte d'accès en lecture à la campagne écoulée (cadenas dans E-15 + e-mail « Votre registre 2026 reste conservé — passez au Standard pour le consulter et le présenter en contrôle »).
3. **Le deuxième utilisateur** : l'écran d'invitation (E-22) affiche pour le tier gratuit : « Inviter votre salarié ou votre associé nécessite Pulvo Standard (jusqu'à 5 utilisateurs). [Découvrir] ».
4. **L'échéance réglementaire** : séquence e-mail octobre-décembre 2026, factuelle, chaque e-mail pointant vers E-19.

### E-18 — Mur des 3 parcelles

**Déclenchement.** L'utilisateur touche « + Ajouter une parcelle » alors qu'il en a déjà 3.

**Contenu.**
1. Titre : « Vous avez rempli vos 3 parcelles gratuites. »
2. Corps : « Pulvo Standard : parcelles illimitées, jusqu'à 5 utilisateurs, historique de toutes vos campagnes. **139 €/an TTC**, soit moins de 12 € par mois — quatre fois moins qu'une suite de gestion. »
3. Réassurance : « Sans engagement au-delà de l'année. Vos 3 parcelles et tous vos traitements restent exactement où ils sont. »
4. Bouton principal : **« Passer au Standard — 139 €/an »** → E-19
5. Bouton secondaire, visible, non honteux : **« Rester en gratuit pour l'instant »** — retour à la liste, aucune parcelle créée, aucune donnée saisie perdue (le formulaire en cours est conservé en brouillon : s'il paie plus tard, la parcelle en préparation réapparaît).

**État d'esprit.** C'est LE moment de vérité commercial, et il arrive tôt — souvent le premier soir. L'utilisateur est en plein élan de saisie de son parcellaire : la friction doit être minimale, mais sans dark pattern (pas de croix cachée, pas de compte à rebours). Ce public a une mémoire longue pour les pièges.

**Friction majeure.** *« Je voulais juste essayer et on me demande déjà de payer. »* Désamorçage : le gratuit reste pleinement fonctionnel sur 3 parcelles (traitements illimités, export inclus) et l'écran le dit. Le refus est un bouton normal, pas un lien gris pâle.

### E-19 — Page abonnement (récapitulatif avant paiement)

**Contenu.**
1. Récapitulatif : « Pulvo Standard — 139,00 €/an TTC (115,83 € HT). Renouvellement annuel, résiliable en deux clics depuis vos réglages. »
2. Ce qui change, en trois lignes : parcelles illimitées / 5 utilisateurs / historique de toutes les campagnes (« votre campagne 2025-2026 redevient consultable immédiatement »).
3. Champ facultatif : raison sociale + adresse pour la facture (pré-rempli plus tard depuis Stripe si ignoré ici).
4. Bouton : **« Payer avec Stripe — 139 € »**
5. Mentions : facture PDF automatique par e-mail ; paiement sécurisé Stripe ; « nous ne voyons jamais votre numéro de carte ».

**Pré-requis** : e-mail vérifié (E-03). Sinon : « Confirmez d'abord votre adresse e-mail : c'est elle qui garantit l'accès à vos factures et à votre compte. [Renvoyer l'e-mail] ».

### E-20 — Stripe Checkout

**Comportement.** Redirection vers la page Stripe Checkout hébergée (pas de champs carte dans Pulvo) : carte bancaire, Apple Pay / Google Pay actifs (précieux sur mobile : pas de carte à dégainer dans un tracteur). Langue française, montant « 139,00 € / an ». 3-D Secure géré nativement par Stripe.

**État d'esprit.** Un paiement en ligne de 139 € n'est pas anodin pour ce public : le passage par une page au cadenas connu (Stripe, Apple Pay) rassure davantage qu'un formulaire maison.

**Sad paths et messages (au retour dans Pulvo).**

| Cas | Message |
|---|---|
| Paiement refusé par la banque | « **Votre paiement a été refusé par votre banque.** Aucune somme n'a été prélevée. C'est fréquent avec les plafonds de paiement en ligne : contactez votre banque ou essayez une autre carte. Votre compte gratuit et toutes vos données restent intacts. [Réessayer] [Plus tard] » |
| Échec 3-D Secure (validation abandonnée) | « La validation de votre banque n'a pas abouti. Aucune somme n'a été prélevée. Réessayez en gardant votre téléphone à portée de main : votre banque vous enverra une demande de confirmation. [Réessayer] » |
| Abandon (retour arrière depuis Stripe) | Retour silencieux sur E-19, rien de perdu. Un seul e-mail de relance à J+2 : « Votre passage au Standard n'a pas abouti — vos 3 parcelles gratuites restent actives. » Pas de harcèlement. |
| Perte de réseau pendant le paiement | Le webhook Stripe fait foi côté serveur : si le paiement a abouti, le compte passe Standard à la synchro suivante, avec bandeau « ✔ Votre abonnement Standard est actif. » Si l'état est indéterminé : « Nous vérifions votre paiement auprès de Stripe. Aucun double prélèvement n'est possible. Le résultat s'affichera ici d'ici quelques minutes. » |
| Double clic / double tentative de paiement | Idempotence côté serveur (une seule souscription possible) : la seconde tentative aboutit sur « Vous êtes déjà abonné. » |

### E-21 — Confirmation d'abonnement

**Contenu.**
1. « ✔ Bienvenue dans Pulvo Standard. »
2. Effets immédiats, montrés et non racontés : « Votre parcelle “Les Chaumes” (en préparation) a été créée. » / « Campagne 2025-2026 : de nouveau consultable. » / bouton « Inviter un utilisateur ».
3. « Votre facture arrive par e-mail. Retrouvez-la à tout moment dans Réglages → Abonnement. »
4. Bouton : « Continuer ma saisie » — retour exactement là où le mur l'avait interrompu (la parcelle en brouillon de E-18 est restaurée).

---

## 6. Parcours 6 — Gestion de compte, annulation, RGPD

**Persona de référence : Jean-Marc en novembre 2027**, à réception de l'e-mail de pré-renouvellement — ou déçu, ou parti à la retraite, ou simplement en train de vérifier « qu'on ne le vole pas ».

### E-22 — Paramètres du compte

**Contenu (liste simple) :**
1. **Exploitation** : nom, département, production principale.
2. **Parcelles** : gestion (renommer, archiver — l'archivage n'efface aucun traitement).
3. **Utilisateurs** (Standard) : liste, invitation par e-mail, retrait. Tous les utilisateurs ont les mêmes droits ; chaque ligne de registre garde la trace de son auteur (multi-utilisateur minimal, § 3.1 du concept). Message d'invitation : « Kevin a été invité. Il pourra saisir des traitements pour Domaine des Brandes dès qu'il aura accepté. »
4. **Profil** : e-mail, mot de passe.
5. **Envoi et synchronisation** → E-13.
6. **Abonnement** → E-23.
7. **Mes données** → E-25 (export intégral) et E-26 (suppression).

**Sad paths.**
- *Changement d'e-mail* : confirmation requise sur la **nouvelle** adresse + avertissement sur l'ancienne (« Votre adresse Pulvo a été modifiée. Si ce n'est pas vous, cliquez ici sous 72 h. »).
- *Retrait d'un utilisateur* : « Kevin n'aura plus accès à l'exploitation. Les traitements qu'il a saisis restent dans le registre, à son nom. [Retirer] [Annuler] » — jamais d'effacement des saisies de l'utilisateur retiré (intégrité du registre).
- *Invitation d'un 6e utilisateur* : « Pulvo Standard inclut 5 utilisateurs. Retirez un utilisateur inactif pour en inviter un nouveau. » (Pas de tier supérieur en V1 : on ne vend pas ce qui n'existe pas.)

### E-23 — Gestion de l'abonnement

**Contenu.**
1. État : « Pulvo Standard — actif jusqu'au 14 mai 2028. Renouvellement automatique : 139 €/an. »
2. **Factures** : liste, téléchargement PDF (portail client Stripe).
3. **Moyen de paiement** : mise à jour via le portail Stripe.
4. Lien : « Résilier le renouvellement » → E-24.
5. Pour un compte gratuit, cet écran montre le comparatif gratuit/Standard et le bouton d'upgrade (→ E-19).

**Sad path — échec du prélèvement de renouvellement** : e-mails Stripe de relance (J0, J+3, J+7) + bandeau in-app : « Le renouvellement de votre abonnement a échoué (carte expirée ?). Votre compte reste actif 14 jours le temps de mettre à jour votre moyen de paiement. [Mettre à jour ma carte] ». À J+14 sans paiement : passage automatique au tier gratuit selon la mécanique E-24 — **jamais de suspension d'accès brutale, jamais de perte de données.**

### E-24 — Downgrade / résiliation

**Principe : résilier = arrêter le renouvellement.** L'abonné garde le Standard jusqu'à l'échéance payée, puis passe au tier gratuit. Deux clics, aucun e-mail à écrire, aucun humain à convaincre (self-serve intégral).

**Contenu.**
1. Écran 1 : « Résilier le renouvellement ? Votre abonnement reste actif jusqu'au 14 mai 2028. Ensuite, votre compte passera en gratuit. »
2. **Ce que le passage en gratuit change, dit honnêtement AVANT confirmation** :
   > « En gratuit : 3 parcelles consultables et modifiables (vous choisirez lesquelles), 1 utilisateur (les autres perdront l'accès), lecture limitée à la campagne en cours.
   > **Rien n'est supprimé.** Vos parcelles au-delà de 3 et vos campagnes passées sont conservées : elles redeviennent accessibles si vous vous réabonnez, et restent incluses dans l'export intégral de vos données, disponible à tout moment, gratuitement. »
3. Question facultative à choix unique (« Pourquoi partez-vous ? » — trop cher / je n'ai plus l'exploitation / il manque quelque chose / autre) — **facultative et après** le bouton de confirmation, jamais comme barrière.
4. Bouton : **« Confirmer la résiliation »** ; confirmation : « C'est noté. Votre abonnement reste actif jusqu'au 14 mai 2028 — aucun prélèvement n'aura lieu. Vous pouvez changer d'avis jusqu'à cette date en un clic. »

**Mécanique du downgrade effectif (à l'échéance) :**
- L'utilisateur reçoit 15 jours avant un e-mail : « Votre compte passera en gratuit le 14 mai. Choisissez vos 3 parcelles actives — sinon, nous garderons les 3 plus utilisées cette campagne. » L'écran correspondant liste les parcelles avec 3 cases à cocher.
- Les parcelles non retenues passent en lecture-cadenas (visibles dans les listes, non modifiables, traitements de la campagne courante toujours lisibles pour l'intégrité du registre en cours).
- Les utilisateurs supplémentaires reçoivent : « Votre accès à Domaine des Brandes prend fin le 14 mai (passage du compte en formule gratuite). Vos saisies restent dans le registre. »

**État d'esprit.** L'utilisateur qui résilie est le futur prescripteur ou détracteur : une résiliation propre et honnête est un investissement commercial. Aucune rétention manipulatoire (pas de « offre de la dernière chance » agressive, pas de parcours à 5 écrans).

### E-25 — Export intégral des données

**Contenu.** Disponible à tout moment, pour tous les tiers, gratuitement (argument anti-lock-in contractuel, § 3.1 du concept).

1. « Téléchargez l'intégralité de vos données : exploitation, parcelles, utilisateurs, tous les traitements de toutes les campagnes (y compris celles non consultables en formule gratuite), historique des modifications. »
2. Formats : **JSON** (complet, format ouvert documenté) + **CSV** (un fichier par table, lisible dans Excel).
3. Bouton : « Générer mon archive » → fichier .zip, génération serveur, lien de téléchargement envoyé par e-mail si la génération dépasse quelques secondes.

**Message si des saisies locales ne sont pas synchronisées** : « 3 traitements sur ce téléphone n'ont pas encore été envoyés à nos serveurs : ils ne figureront pas dans l'archive. Synchronisez d'abord (Réglages → Envoi), puis relancez l'export. [Envoyer maintenant] »

### E-26 — Suppression du compte (RGPD)

**Contenu.**
1. Écran 1 — information loyale :
   > « **Supprimer définitivement votre compte.** Cette action est irréversible : exploitation, parcelles, traitements, factures d'accès, tout sera supprimé de nos serveurs sous 30 jours (sauvegardes techniques purgées sous 90 jours).
   > ⚠ **Attention : la réglementation vous impose de conserver votre registre phytosanitaire** (au moins 3 ans, davantage selon vos certifications). Supprimer votre compte ne vous libère pas de cette obligation — **téléchargez d'abord vos données.**
   > [Télécharger mes données d'abord (recommandé)] [Continuer la suppression] »
2. Écran 2 — confirmation forte : saisie du mot « SUPPRIMER » + mot de passe. « Un e-mail de confirmation finale vient de vous être envoyé — la suppression sera effective quand vous aurez cliqué sur ce lien (valable 24 h). »
3. Le lien e-mail (protection contre la suppression par un tiers ayant accès au téléphone) déclenche la suppression : déconnexion de tous les appareils, purge des données locales sur les appareils à leur prochaine ouverture, résiliation immédiate de l'abonnement Stripe le cas échéant.
4. E-mail final : « Votre compte Pulvo a été supprimé. Prorata de votre abonnement en cours remboursé sous 5 à 10 jours ouvrés le cas échéant. Les factures émises restent archivées 10 ans conformément à nos obligations comptables — c'est la seule donnée conservée. »

**Sad paths.**
- *Compte avec abonnement actif* : l'écran 1 le signale : « Votre abonnement est actif jusqu'au 14 mai 2028. La suppression y met fin ; le temps restant sera remboursé au prorata. »
- *Saisies locales non synchronisées* : même garde-fou qu'en E-25, bloquant ici : « Des saisies sur ce téléphone n'ont jamais été envoyées. Supprimez le compte maintenant et elles seront définitivement perdues. [Les envoyer d'abord] [Supprimer quand même] »
- *Demande RGPD par e-mail (utilisateur ayant perdu son accès)* : procédure support documentée — vérification d'identité par l'adresse e-mail du compte, mêmes délais. Aucune suppression par simple demande orale ou depuis une adresse tierce.

---

## 7. Récapitulatif des sad paths couverts

| Sad path | Écran(s) | Message clé |
|---|---|---|
| E-mail déjà utilisé | E-02 | Redirection connexion / réinitialisation |
| E-mail de vérification non reçu / lien expiré | E-03 | Renvoi + correction d'adresse |
| Produit introuvable dans E-Phy | E-10 | Saisie manuelle nom + AMM, rapprochement automatique ultérieur |
| Produit retiré du marché | E-09/E-10 | Alerte non bloquante, enregistrement possible |
| Perte de réseau en pleine saisie | E-09/E-12 | Aucun effet — enregistrement local systématique |
| Saisies en attente depuis > 7 jours | E-08/E-12 | Carte d'incitation à repasser en zone couverte |
| Échec d'envoi répété | E-13 | Données en sécurité localement, relance automatique |
| Conflit de synchronisation | E-14 | Dernier écrit gagne + journal + rétablissement possible |
| Registre vide sur la période d'export | E-17 | Export d'un registre vide possible et expliqué |
| Campagne passée verrouillée (gratuit) | E-15/E-17 | Donnée conservée, upgrade ou export intégral |
| Quota de 3 parcelles atteint | E-18 | Paywall honnête, refus non punitif, brouillon conservé |
| Paiement refusé / 3DS échoué / réseau perdu pendant paiement | E-20 | Aucun prélèvement, aucune perte, idempotence |
| Échec du prélèvement de renouvellement | E-23 | 14 jours de grâce, jamais de coupure brutale |
| Downgrade : choix des 3 parcelles | E-24 | Rien n'est supprimé, sélection assistée |
| Suppression RGPD avec obligation légale de conservation | E-26 | Avertissement conservation + export préalable recommandé |

---

*Document précédent : `02-seo.md`. Document suivant : `04-design.md` — maquettes des écrans E-01 à E-26.*
