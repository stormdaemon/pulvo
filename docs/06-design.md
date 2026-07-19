# Pulvo — Design system et spécifications d'écrans

> **Document 06 — Direction artistique, design system, spécification écran par écran (E-01 à E-37), accessibilité.**
> Version 1.0 — 16 juillet 2026. S'appuie sur `01-concept.md` (personas, périmètre, pricing), `02-seo.md` (arborescence du site public, pages piliers, blog) et `03-parcours-utilisateurs.md` (écrans E-01 à E-26, conventions transversales).
> Ce document est **agnostique du framework frontend** : il décrit des structures, des dimensions, des couleurs et des comportements, jamais une technologie. Il est écrit pour être implémenté sans question de retour.

---

## 0. Comment lire ce document

### 0.1 Deux surfaces, une seule identité

| Surface | Domaine indicatif | Usage dominant | Densité |
|---|---|---|---|
| **Site public** (landing, tarifs, blog, fonctionnalités) | `pulvo.fr` | Lecture, conviction, SEO — mobile le soir (Jean-Marc) et desktop (presse, prescripteurs) | Aérée, marketing |
| **Application** (PWA) | `app.pulvo.fr` | Saisie au tracteur (mobile), consultation, export et administration (desktop) | Compacte, fonctionnelle, cibles tactiles ≥ 48 px |

Les deux surfaces partagent la palette, les typographies, l'iconographie et le ton. Le site public s'autorise des tailles de titres plus grandes et des illustrations ; l'application n'a **aucun élément décoratif** qui ne serve pas la lecture en plein soleil.

### 0.2 Index des écrans

Les identifiants **E-01 à E-26** sont ceux de `03-parcours-utilisateurs.md` (référence contractuelle). Les identifiants **E-27 à E-37** sont introduits par le présent document pour les pages nécessaires au produit mais non couvertes par les parcours (connexion, site public, parcelles, transversaux). Ils prolongent la même numérotation pour que les phases suivantes n'aient qu'un seul référentiel.

| ID | Écran | Surface | Spécifié en |
|---|---|---|---|
| E-01 | Landing | Site public | § 5.1 |
| E-02 | Inscription | Site public → app | § 6.1 |
| E-03 | Vérification e-mail (bandeau + page de confirmation) | App | § 6.2 |
| E-04 | Onboarding — Exploitation | App | § 7.1 |
| E-05 | Onboarding — Première parcelle | App | § 7.2 |
| E-06 | Onboarding — Premier traitement | App | § 7.3 |
| E-07 | Onboarding — Succès + installation PWA | App | § 7.4 |
| E-08 | Accueil / Registre chronologique | App | § 8.1 |
| E-09 | Saisie d'un traitement | App | § 8.2 |
| E-10 | Recherche produit E-Phy | App | § 8.3 |
| E-11 | Sélection multi-parcelles | App | § 8.4 |
| E-12 | États hors ligne (transversal) | App | § 9.1 |
| E-13 | File de synchronisation | App | § 9.2 |
| E-14 | Détail d'un conflit de synchronisation | App | § 9.3 |
| E-15 | Registre filtrable (« jour de contrôle ») | App | § 10.1 |
| E-16 | Export — période et format | App | § 10.2 |
| E-17 | Export — génération et téléchargement | App | § 10.3 |
| E-18 | Mur des 3 parcelles (paywall) | App | § 11.1 |
| E-19 | Page abonnement (récapitulatif) | App | § 11.2 |
| E-20 | Stripe Checkout (hors Pulvo) + retours | App | § 11.3 |
| E-21 | Confirmation d'abonnement | App | § 11.4 |
| E-22 | Paramètres du compte | App | § 12.1 |
| E-23 | Gestion de l'abonnement | App | § 12.2 |
| E-24 | Downgrade / résiliation | App | § 12.3 |
| E-25 | Export intégral des données | App | § 12.4 |
| E-26 | Suppression du compte (RGPD) | App | § 12.5 |
| **E-27** | Connexion | Site public → app | § 6.3 |
| **E-28** | Mot de passe oublié / réinitialisation | Site public → app | § 6.4 |
| **E-29** | Tarifs (`/tarifs`) | Site public | § 5.2 |
| **E-30** | Fonctionnalités (`/fonctionnalites`) | Site public | § 5.3 |
| **E-31** | Blog — liste (`/blog`) | Site public | § 5.4 |
| **E-32** | Blog — article + pages piliers | Site public | § 5.5 |
| **E-33** | Parcelles — liste | App | § 8.5 |
| **E-34** | Parcelle — détail / édition | App | § 8.6 |
| **E-35** | Traitement — détail / édition | App | § 8.7 |
| **E-36** | États vides (transversal) | App | § 13.1 |
| **E-37** | Pages d'erreur (404, 500, erreur applicative) | Les deux | § 13.2 |

### 0.3 Format des spécifications d'écran

Chaque écran est décrit selon la même grille : **Layout** (zones, de haut en bas), **Hiérarchie visuelle**, **Composants** du design system utilisés (§ 3), **Responsive** aux trois breakpoints (§ 2.5), **Hors ligne** le cas échéant. Les textes entre guillemets « » sont des libellés définitifs, à reprendre au caractère près (la plupart proviennent de `03-parcours-utilisateurs.md`).

---

## 1. Direction artistique

### 1.1 Ambiance : « sérieux agricole moderne »

Pulvo est un **registre légal**, pas un jouet. L'utilisateur type a 35-60 ans, se méfie des logiciels agricoles et lit l'écran en plein soleil avec des gants. La direction artistique en découle entièrement :

1. **Sobre et dense en confiance.** Vert profond, encre presque noire, blanc franc. Aucun dégradé arc-en-ciel, aucune illustration 3D « startup », aucune mascotte, aucun emoji dans l'interface (le ✔ des écrans de succès est une icône, pas un emoji).
2. **Le contraste est un principe de marque, pas une contrainte.** Tout texte porteur d'information atteint au moins 4,5:1 ; les textes essentiels de l'application visent ≥ 7:1. Jamais de gris clair porteur de sens, jamais de texte sur photo dans l'app.
3. **Gros, franc, calme.** Corps de texte 17 px dans l'application, boutons de 56 px de haut, une seule action principale par écran. Le calme visuel est la preuve de la simplicité promise.
4. **La matière agricole par touches, jamais en décor.** Une teinte cuivre (clin d'œil à la bouillie bordelaise) pour les accents chiffrés du site public ; des photos réelles (vraies mains, vrais gants, vrai Android) uniquement sur le site public. L'application est 100 % typographique et iconographique.
5. **Aucun dark pattern.** Les boutons de refus sont de vrais boutons (§ 3.1, variante « secondaire »), les prix sont écrits en grand, les cases ne sont jamais pré-cochées (sauf le choix par défaut « PDF + CSV » de E-16, qui sert l'utilisateur).

**Thème unique clair.** Pas de mode sombre en V1 : le cas nominal est le soleil direct, où le thème clair très contrasté est objectivement le plus lisible. Décision réversible ; la palette sémantique (§ 1.2) est nommée par rôle pour permettre un thème sombre ultérieur sans refactoring.

### 1.2 Palette de couleurs

Tous les ratios de contraste indiqués ont été **calculés** (formule WCAG 2.1) et sont conformes AA (texte ≥ 4,5:1, composants d'interface ≥ 3:1). Le récapitulatif complet des combinaisons vérifiées figure en § 14.2.

#### Couleurs de marque et neutres

| Jeton | Hex | Usage |
|---|---|---|
| `couleur-primaire` | `#175E33` | Vert Pulvo. Boutons principaux, liens, éléments sélectionnés, logo. Texte blanc dessus : 7,82:1. En texte sur blanc : 7,82:1. |
| `couleur-primaire-hover` | `#124C29` | Survol des boutons principaux (10,04:1 avec texte blanc). |
| `couleur-primaire-active` | `#0D3B1F` | État pressé. |
| `couleur-primaire-teinte` | `#E4F0E7` | Fond des éléments sélectionnés (favori actif, ligne cochée), fond des encarts de mise en avant. Texte `#175E33` dessus : 6,67:1. |
| `couleur-accent` | `#8C4A0F` | Cuivre. Accents du site public uniquement (chiffres clés, soulignement du titre landing). Sur blanc : 6,77:1. Jamais utilisé dans l'application. |
| `encre` | `#1C2420` | Texte principal, titres. Sur blanc : 15,88:1 ; sur fond app : 14,63:1. |
| `encre-secondaire` | `#44514A` | Texte secondaire (métadonnées, légendes). Sur blanc : 8,33:1. |
| `encre-attenuee` | `#5C6862` | Placeholders, libellés désactivés. Sur blanc : 5,81:1 (reste AA — même les placeholders sont lisibles au soleil). |
| `fond-page` | `#F5F6F2` | Fond général (blanc cassé légèrement vert, atténue l'éblouissement). |
| `fond-surface` | `#FFFFFF` | Cartes, champs, modales, lignes de liste. |
| `bordure` | `#CBD2CB` | Bordures décoratives (cartes, séparateurs). Non porteuse d'information seule. |
| `bordure-interactive` | `#767E76` | Bordure des champs de saisie et contrôles (4,19:1 sur blanc — conforme au 3:1 exigé pour les composants). |
| `fond-inverse` | `#1C2420` | Footer du site public, fonds inversés. Texte blanc : 15,88:1 ; texte atténué `#A8B3AA` : 7,33:1. |

#### Couleurs sémantiques

Chaque état a trois déclinaisons : **base** (icônes, pastilles, boutons), **fond** (bandeaux, badges) et **texte sur fond**.

| État | Base | Fond | Texte sur fond | Usage et contrastes |
|---|---|---|---|---|
| **Succès** | `#15803D` | `#E3F3E8` | `#0F5B2B` | Confirmations (E-07, E-17, E-21), toasts de succès. Base sur blanc : 5,02:1 ; texte sur fond : 7,15:1. |
| **Erreur** | `#B3261E` | `#FBEBEA` | `#8C1D18` | Messages d'erreur, bouton destructif (E-26). Base sur blanc : 6,54:1 ; blanc sur base : 6,54:1 ; texte sur fond : 7,89:1. |
| **Attente de sync** | `#C2650A` (pastille) | `#FBEED7` | `#7A4A08` | Badge « En attente d'envoi » (§ 3.5), avertissements non bloquants (produit retiré, base E-Phy ancienne, renouvellement échoué). Pastille sur blanc : 4,07:1 ; texte sur fond : 6,52:1. |
| **Info / conflit résolu** | `#2F6FD0` (pastille) | `#E7EEF9` | `#17457F` | Pastille bleue « i » des conflits (E-14), encarts informatifs. Pastille sur blanc : 4,88:1 ; texte sur fond : 8,20:1. |
| **Hors ligne** | — | `#232A25` | `#FFFFFF` | Bandeau offline (§ 3.6). Blanc sur fond : 14,69:1 ; icône ambre `#F2B24C` sur fond : 7,87:1. |

**Règle d'usage :** la couleur n'est jamais le seul vecteur d'information — chaque état sémantique combine couleur + icône + libellé (exigence WCAG 1.4.1, et bon sens pour un écran au soleil).

### 1.3 Typographies

Deux familles Google Fonts, auto-hébergées (pas d'appel à fonts.googleapis.com : performance en 3G de campagne et RGPD), `font-display: swap`, sous-ensemble latin.

| Rôle | Famille | Graisses chargées | Justification |
|---|---|---|---|
| **Titres** | **Archivo** | 600 (SemiBold), 700 (Bold) | Grotesque robuste, large, très lisible en grand ; sérieuse sans être administrative. |
| **Texte et interface** | **Inter** | 400 (Regular), 500 (Medium), 600 (SemiBold) | Lisibilité maximale en petit corps, excellente distinction 0/O et 1/l/I (doses, n° AMM), chiffres tabulaires disponibles. |

**Chiffres :** toutes les valeurs numériques alignées (doses, surfaces, tableaux, prix) utilisent `font-variant-numeric: tabular-nums`.

#### Échelle typographique — Application (base 17 px)

| Jeton | Taille / interligne | Famille, graisse | Usage |
|---|---|---|---|
| `titre-ecran` | 24 px / 30 px | Archivo 700 | Titre de chaque écran de l'app |
| `titre-section` | 19 px / 26 px | Archivo 600 | Sections, titres de cartes |
| `corps` | 17 px / 26 px | Inter 400 | Texte courant, valeurs de liste |
| `corps-fort` | 17 px / 26 px | Inter 600 | Valeurs mises en avant (produit, dose) |
| `libelle` | 15 px / 22 px | Inter 500 | Labels de champs, boutons secondaires |
| `legende` | 13 px / 18 px | Inter 400 | Métadonnées, badges, micro-textes d'aide. **Taille minimale absolue de l'app.** |
| `bouton` | 17 px / 24 px | Inter 600 | Libellés de boutons |
| `donnee-forte` | 28 px / 34 px | Archivo 700, tabular | Compteurs (« 47 traitements »), prix in-app |

Aucun texte de l'application sous 13 px ; aucun texte porteur d'une donnée de registre sous 15 px. Les champs de saisie sont à 17 px minimum (≥ 16 px évite le zoom automatique d'iOS Safari).

#### Échelle typographique — Site public

| Jeton | Mobile | Desktop (≥ 1024) | Famille, graisse |
|---|---|---|---|
| `hero` | 34 px / 40 px | 52 px / 58 px | Archivo 700 |
| `h1-web` | 30 px / 38 px | 40 px / 48 px | Archivo 700 |
| `h2-web` | 24 px / 32 px | 30 px / 38 px | Archivo 600 |
| `h3-web` | 19 px / 28 px | 22 px / 30 px | Archivo 600 |
| `corps-web` | 17 px / 28 px | 18 px / 30 px | Inter 400 |
| `intro-web` | 19 px / 30 px | 21 px / 32 px | Inter 400 |

Largeur de lecture des articles : **max 68 caractères** (~ 700 px à 18 px).

### 1.4 Iconographie

- **Bibliothèque : [Lucide](https://lucide.dev)** (open source, licence ISC, > 1 500 icônes, trait cohérent). Aucune icône propriétaire à dessiner en V1 hormis le logo.
- **Style :** trait (outline) uniquement, épaisseur **2 px**, terminaisons rondes. Jamais de version pleine (le trait reste lisible au soleil et à petite taille).
- **Tailles :** 20 px (dans les badges et textes), 24 px (boutons, listes, navigation), 32 px (états vides, confirmations), 48 px (écrans de succès).
- **Couleur :** héritée du texte adjacent ; jamais une icône seule sans libellé pour une action (exception : le « + » du bouton nouveau traitement, accompagné de son libellé).

Correspondances imposées (cohérence inter-écrans) :

| Concept | Icône Lucide |
|---|---|
| En attente d'envoi | `cloud-off` |
| Envoi en cours | `refresh-cw` (animée, rotation 1 s linéaire) |
| Conflit résolu / information | `info` |
| Hors ligne (bandeau) | `wifi-off` |
| Nouveau traitement | `plus` |
| Parcelle | `map-pin` |
| Produit | `flask-conical` |
| Registre / export | `file-text` |
| Télécharger | `download` |
| Partager | `share-2` |
| Réglages | `settings` |
| Utilisateurs | `users` |
| Campagne verrouillée (tier gratuit) | `lock` |
| Succès | `check` / `check-circle-2` |
| Avertissement | `alert-triangle` |
| Erreur | `alert-circle` |
| Recherche | `search` |
| Date | `calendar` |
| Retour | `arrow-left` |
| Chevron de navigation | `chevron-right` |

### 1.5 Ton rédactionnel et micro-copy

Règles héritées de `03-parcours-utilisateurs.md` § 0.2, précisées ici pour la rédaction d'interface :

1. **Vouvoiement**, phrases courtes, voix active. Jamais d'anglais, jamais de jargon logiciel (« enregistré sur ce téléphone », pas « sauvegardé localement » ; « envoyé », pas « synchronisé » hors E-13).
2. **Les boutons décrivent le résultat**, pas le mécanisme : « Enregistrer le traitement », jamais « Valider » ou « Soumettre ».
3. **Toute erreur dit trois choses** : ce qui s'est passé, ce que ça change, ce que l'utilisateur peut faire. Jamais de code d'erreur seul.
4. **On ne notifie jamais le fonctionnement normal** (succès de synchro silencieux). On rassure de façon proactive uniquement aux moments d'anxiété identifiés (paiement, suppression, hors ligne).
5. **Les chiffres à l'appui, pas d'adjectifs** : « 47 traitements — 12 parcelles », plutôt que « votre registre complet ».
6. **Aucune culpabilisation, aucune urgence artificielle.** Le refus d'un paywall est un bouton normal : « Rester en gratuit pour l'instant ».

Exemples normatifs de micro-copy (à reprendre tels quels) :

| Contexte | Micro-copy |
|---|---|
| Bouton principal landing | « Essayer gratuitement — sans carte bancaire » |
| Sous le bouton d'inscription | « Gratuit, sans carte bancaire, sans engagement. » |
| Bandeau hors ligne | « Hors ligne — vos saisies sont enregistrées sur ce téléphone et seront envoyées automatiquement. » |
| Légende du badge orange (premier usage) | « En attente d'envoi — vos données sont en sécurité sur ce téléphone. » |
| Champ surface (aide) | « Une valeur approximative suffit pour commencer, vous pourrez la corriger. » |
| Toast après enregistrement | « Traitement enregistré. » (2 s, puis disparition) |
| État vide du registre | « Votre registre est prêt. Saisissez votre premier traitement — 30 secondes chrono. » |
| Erreur serveur générique | « Notre serveur ne répond pas. Ce n'est pas de votre faute — réessayez dans une minute. Si le problème persiste, écrivez-nous à contact@pulvo.fr. » |
| Confirmation de résiliation | « C'est noté. Votre abonnement reste actif jusqu'au [date] — aucun prélèvement n'aura lieu. Vous pouvez changer d'avis jusqu'à cette date en un clic. » |

---

## 2. Fondations du design system

### 2.1 Espacements

Échelle sur base 4 px. Jetons : `esp-1` = 4, `esp-2` = 8, `esp-3` = 12, `esp-4` = 16, `esp-5` = 20, `esp-6` = 24, `esp-8` = 32, `esp-10` = 40, `esp-12` = 48, `esp-16` = 64.

- Marges latérales de l'app : **16 px** (mobile), 24 px (tablette), contenu centré max 720 px (desktop).
- Espacement vertical entre champs de formulaire : **20 px** ; entre sections : **32 px**.
- Padding interne des cartes : 16 px (mobile), 20 px (desktop).
- Zone morte sous le bouton fixe bas d'écran : le contenu défilable réserve **88 px** de padding bas (56 px bouton + 16 px marge + zone de geste système).

### 2.2 Rayons

| Jeton | Valeur | Usage |
|---|---|---|
| `rayon-s` | 6 px | Badges, champs compacts |
| `rayon-m` | 10 px | Boutons, champs de saisie |
| `rayon-l` | 14 px | Cartes, encarts |
| `rayon-xl` | 20 px | Modales, bottom sheets (coins supérieurs) |
| `rayon-plein` | 999 px | Pastilles, pilules de filtre, avatars |

### 2.3 Ombres

Les ombres sont discrètes : au soleil, elles disparaissent — **la séparation des surfaces repose d'abord sur les bordures** (`#CBD2CB`) et les fonds (`#F5F6F2` vs `#FFFFFF`).

| Jeton | Valeur | Usage |
|---|---|---|
| `ombre-1` | `0 1px 2px rgba(28,36,32,0.08)` | Cartes au repos |
| `ombre-2` | `0 4px 12px rgba(28,36,32,0.12)` | Éléments flottants (bouton fixe, dropdown) |
| `ombre-3` | `0 12px 32px rgba(28,36,32,0.24)` | Modales, bottom sheets |

### 2.4 Bordures et focus

- Bordure des champs : 1,5 px `#767E76` ; au focus : 2 px `#175E33`.
- **Anneau de focus universel** (clavier et tactile) : contour 3 px `#1C2420` décalé de 2 px du composant, avec liseré blanc 1 px entre le composant et l'anneau (visible sur tout fond, clair ou sombre). Appliqué via `:focus-visible`. **Jamais de `outline: none` sans remplacement.**

### 2.5 Breakpoints et grilles

| Nom | Plage | Grille |
|---|---|---|
| **Mobile** | ≤ 639 px | 1 colonne, marges 16 px. **Point de départ de toutes les specs** (mobile-first). |
| **Tablette** | 640 – 1023 px | Contenu app centré max 640 px ; site public : 2 colonnes possibles, marges 24 px. |
| **Desktop** | ≥ 1024 px | App : colonne centrale max 720 px (écrans de saisie) ou max 960 px (registre E-15, tableaux, réglages) ; site public : conteneur max 1160 px, grille 12 colonnes, gouttières 24 px. |

L'application reste volontairement une **colonne unique** même sur desktop : la parité mobile/desktop élimine tout réapprentissage, et le desktop ne sert qu'à l'export et à l'administration.

### 2.6 Élévations (z-index)

`bandeau-systeme` : 100 (offline, vérification e-mail) · `bouton-fixe` : 90 · `bottom-sheet` : 200 · `modale` : 300 · `toast` : 400.

### 2.7 Mouvement

Transitions 150–200 ms, `ease-out`. Le spinner de chargement tourne en 1 s linéaire. Aucune animation décorative. `prefers-reduced-motion: reduce` supprime toutes les transitions non essentielles (le spinner devient une pulsation d'opacité).

### 2.8 Cibles tactiles

**Minimum absolu 48 × 48 px** pour tout élément interactif (convention `03-parcours-utilisateurs.md` § 0.2), y compris cases à cocher (case visuelle 28 px dans une zone tactile 48 px), liens de liste, icônes d'action. Espacement minimal entre deux cibles adjacentes : 8 px. Boutons principaux mobiles : 56 px de haut, pleine largeur, ancrés en bas d'écran (zone du pouce).

---

## 3. Composants

### 3.1 Boutons

#### Variantes

| Variante | Repos | Usage |
|---|---|---|
| **Primaire** | Fond `#175E33`, texte blanc 17 px Inter 600, rayon 10 px | Une seule par écran. L'action qui fait avancer. |
| **Secondaire** | Fond blanc, bordure 1,5 px `#767E76`, texte `#1C2420` | Actions alternatives, refus honnêtes (« Rester en gratuit pour l'instant »). |
| **Tertiaire (lien-bouton)** | Sans fond ni bordure, texte `#175E33` souligné au survol | Actions discrètes (« Je saisirai mon premier traitement plus tard »). Zone tactile 48 px conservée. |
| **Destructif** | Fond `#B3261E`, texte blanc | Uniquement E-24 (confirmation résiliation) et E-26 (suppression). Jamais en action par défaut d'une modale. |
| **Favori produit** (spécifique E-09) | Pilule fond blanc, bordure 1,5 px `#767E76`, texte 17 px `#1C2420` ; sélectionné : fond `#E4F0E7`, bordure 2 px `#175E33`, icône `check` | Boutons de produits mémorisés, hauteur 56 px. |

#### Tailles

| Taille | Hauteur | Padding horizontal | Contexte |
|---|---|---|---|
| **L** | 56 px | 24 px | Mobile, action principale (pleine largeur) |
| **M** | 48 px | 20 px | Standard, boutons côte à côte |
| **S** | 40 px | 16 px | Desktop uniquement, actions de tableau — jamais sur mobile |

#### États (tous obligatoires)

| État | Primaire | Secondaire |
|---|---|---|
| Repos | `#175E33` / blanc | blanc / bordure `#767E76` |
| Hover (pointeur uniquement) | `#124C29` | fond `#F5F6F2` |
| Focus | anneau universel § 2.4 | idem |
| Actif (pressé) | `#0D3B1F`, scale 0,98 | fond `#E4F0E7` |
| **Désactivé** | fond `#CBD2CB`, texte `#5C6862`, curseur normal. Toujours accompagné d'un texte expliquant pourquoi (jamais un bouton mort sans raison visible). | idem |
| **Chargement** | Le libellé est remplacé par un spinner `refresh-cw` 24 px + verbe d'action (« Envoi… », « Génération… ») ; le bouton garde sa largeur (pas de saut de layout) et devient inerte. | idem |

Règle : **une action = un clic**. Tous les boutons déclenchant une écriture sont protégés contre le double-clic (état chargement immédiat).

### 3.2 Formulaires

#### Champ texte / numérique

- Hauteur 56 px (mobile) / 48 px (desktop), fond blanc, bordure 1,5 px `#767E76`, rayon 10 px, texte 17 px `#1C2420`, padding horizontal 16 px.
- **Label toujours visible au-dessus du champ** (15 px Inter 500 `#1C2420`, marge basse 6 px). Le placeholder (`#5C6862`) est un exemple (« Domaine des Brandes »), **jamais un label**.
- Texte d'aide sous le champ : 13 px `#44514A` (« Une valeur approximative suffit… »).
- Champ facultatif : mention « — facultatif » dans le label, jamais d'astérisque sur les champs obligatoires (dans Pulvo, l'obligatoire est la norme ; on signale l'exception).
- Numérique : `inputmode` adapté (décimal pour les surfaces/doses — la **virgule** est acceptée et affichée à la française ; numérique pour l'AMM).
- Champ avec unité (dose, surface) : l'unité est un suffixe non éditable dans le champ, 17 px `#44514A` (« 2,5 | kg/ha »).

#### Validation et erreurs

- Validation **à la sortie du champ** (blur), jamais à la frappe ; re-validation à la frappe une fois l'erreur affichée (pour la faire disparaître au plus tôt).
- Champ en erreur : bordure 2 px `#B3261E`, icône `alert-circle` 20 px `#B3261E` en fin de champ, message 15 px `#8C1D18` sous le champ, précédé de l'icône. Le message suit la règle des trois informations (§ 1.5). `aria-describedby` relie le message au champ ; `aria-live="polite"` annonce l'apparition.
- À la soumission d'un formulaire invalide : défilement + focus sur le **premier** champ en erreur.
- **Jamais de vidage de formulaire sur erreur** (règle E-02 : perte de réseau = les champs restent remplis, mot de passe compris).

#### Autres contrôles

- **Case à cocher** : case 28 px, coche blanche sur fond `#175E33` cochée, zone tactile 48 px, label cliquable.
- **Boutons radio-cartes** (choix de production E-04, formats d'export E-16) : cartes pleine largeur 64 px min, bordure 1,5 px, sélection = fond `#E4F0E7` + bordure 2 px `#175E33` + icône `check` à droite. Un seul groupe par écran.
- **Liste déroulante** (département E-05) : sur mobile, ouvre une bottom sheet avec recherche ; sur desktop, dropdown classique. Jamais de `<select>` natif stylé à moitié.
- **Sélecteur segmenté** (« Aujourd'hui / Hier / Autre ») : 3 segments max, hauteur 48 px, segment actif fond `#175E33` texte blanc, inactifs fond blanc texte `#1C2420`, bordure commune `#767E76`.
- **Champ de recherche** (E-10) : hauteur 56 px, icône `search` 24 px à gauche, bouton d'effacement `x` 48 px de zone tactile à droite dès qu'un caractère est saisi.

### 3.3 Cartes

- Fond blanc, bordure 1 px `#CBD2CB`, rayon 14 px, `ombre-1`, padding 16 px.
- Carte cliquable : chevron `chevron-right` 24 px `#44514A` à droite, ensemble de la carte en zone tactile, hover desktop : bordure `#767E76`.
- **Carte d'incitation** (rappel PWA sur E-08, saisies en attente > 7 jours) : fond `#E4F0E7` (info produit) ou `#FBEED7` (avertissement), sans ombre, bouton de fermeture « Plus tard » en tertiaire — jamais de croix seule de 20 px.

### 3.4 Listes et tableaux

- **Mobile / tablette : listes.** Ligne de liste : hauteur min 72 px, fond blanc, séparateur 1 px `#CBD2CB`, padding 16 px. Structure type (ligne de registre E-08) : ligne 1 en 17 px Inter 600 « CUPROFIX AZ — 2,5 kg/ha » ; ligne 2 en 15 px `#44514A` « Les Fosses · 12 mai, 6 h 41 » ; badge d'état à droite (§ 3.5). Toute la ligne est tactile → détail (E-35).
- **Desktop (≥ 1024) : tableaux** pour E-15 et les factures E-23. En-têtes 15 px Inter 600 `#44514A` sur fond `#F5F6F2`, lignes 52 px, alignement : texte à gauche, nombres à droite (tabular-nums), zébrage désactivé (bordures 1 px suffisent), ligne survolée fond `#F5F6F2`. Tri par colonne : chevron + `aria-sort`.
- Un tableau ne passe **jamais** en mobile par compression : il devient la liste décrite ci-dessus.

### 3.5 Badges d'état de synchronisation

Implémentation exacte du vocabulaire de `03-parcours-utilisateurs.md` § 0.3 :

| État | Représentation | Spécification |
|---|---|---|
| **Enregistré sur ce téléphone** | Badge pilule : icône `cloud-off` 16 px + « En attente d'envoi » | Fond `#FBEED7`, texte 13 px Inter 500 `#7A4A08`, rayon plein, hauteur 24 px, padding 4/10 px. En liste compacte (desktop), pastille seule 10 px `#C2650A` + infobulle. |
| **Envoyé** | **Aucun badge.** | L'état normal est invisible. |
| **Conflit résolu** | Badge pilule : icône `info` 16 px + « Modifié depuis 2 appareils » | Fond `#E7EEF9`, texte 13 px `#17457F`. Disparaît après consultation du détail (E-14). |

Le badge n'est jamais le seul indicateur : le détail du traitement (E-35) reprend l'état en toutes lettres.

### 3.6 Bandeaux

Tous les bandeaux occupent la pleine largeur, sous l'en-tête, et poussent le contenu (jamais de superposition qui masque).

| Bandeau | Style | Comportement |
|---|---|---|
| **Hors ligne** | Fond `#232A25`, texte blanc 15 px, icône `wifi-off` 20 px `#F2B24C`, hauteur min 40 px, padding 10/16 px | Permanent tant que l'appareil est hors ligne. Tap → E-13. Pendant l'envoi : « Envoi en cours… (3 traitements) » avec `refresh-cw` animée, puis disparition. `role="status"`. |
| **Vérification e-mail** (E-03) | Fond `#E7EEF9`, texte 15 px `#17457F`, lien « Renvoyer l'e-mail » souligné | Persistant jusqu'à vérification ; masquable par session d'un tap (réapparaît à la session suivante). Bloquant uniquement sur E-16 et E-19 (variante fond `#FBEED7`). |
| **Avertissement** (renouvellement échoué E-23) | Fond `#FBEED7`, texte `#7A4A08`, icône `alert-triangle`, bouton M intégré | Persistant jusqu'à résolution. |
| **Succès système** (abonnement activé après retour réseau E-20) | Fond `#E3F3E8`, texte `#0F5B2B`, icône `check-circle-2` | Se ferme d'un tap. |

### 3.7 Modales et bottom sheets

- **Mobile : bottom sheet** (feuille montante) — coins supérieurs rayon 20 px, poignée de 32 × 4 px `#CBD2CB` centrée, fond blanc, `ombre-3`, voile `rgba(28,36,32,0.5)`. Fermeture : glisser vers le bas, bouton « Annuler », ou tap sur le voile — **sauf** modales de confirmation destructive (fermeture explicite seulement).
- **Desktop : modale centrée** max 480 px, rayon 14 px.
- Structure : titre 19 px Archivo 600, corps 17 px, deux boutons max — action principale en bas/droite, jamais destructive par défaut. Focus piégé dans la modale, retour du focus à l'élément déclencheur à la fermeture, fermeture par Échap (desktop).
- Les CGU de E-02 s'ouvrent dans une bottom sheet plein écran avec bouton « Fermer » fixe (conformément au parcours : superposition, pas de nouvel onglet).

### 3.8 Toasts

- Position : bas d'écran au-dessus du bouton fixe (mobile), bas-droite (desktop). Fond `#1C2420`, texte blanc 15 px, rayon 10 px, `ombre-2`, icône d'état 20 px.
- Durée : 2 s (succès simple), 5 s (avec action, ex. « Traitement supprimé. [Annuler] » — l'annulation restaure le masquage).
- Un seul toast à la fois. `role="status"` (succès) ou `role="alert"` (erreur). Jamais utilisé pour une information nécessitant une action obligatoire.

### 3.9 Navigation

#### Application

- **En-tête** : hauteur 56 px, fond `#F5F6F2` (fond de page — pas de barre lourde), titre d'écran 24 px à gauche (ou flèche retour 48 px + titre), icône `settings` 48 px de zone tactile à droite sur E-08.
- **Barre d'onglets basse** (mobile/tablette, écrans de consultation uniquement) : 3 onglets — « Registre » (`file-text`), « Parcelles » (`map-pin`), « Réglages » (`settings`). Hauteur 64 px + zone de geste, icône 24 px + libellé 13 px, actif en `#175E33` avec barre supérieure 3 px, inactif `#44514A`. Elle **s'efface** dans les tunnels (saisie E-09/E-10/E-11, export E-16/E-17, paiement E-19, onboarding) où seul le retour existe.
- **Bouton fixe « + Nouveau traitement »** : voir E-08.
- Desktop : la barre d'onglets devient une barre horizontale sous l'en-tête (mêmes 3 entrées + bouton « + Nouveau traitement » en primaire M à droite).

#### Site public

- En-tête : logo Pulvo à gauche, liens « Fonctionnalités · Tarifs · Blog », bouton « Se connecter » (tertiaire) + « Essayer gratuitement » (primaire M) à droite. Mobile : logo + bouton primaire compact + menu burger (48 px) ouvrant un panneau plein écran à liens de 56 px.
- Pied de page : fond `#1C2420`, texte `#A8B3AA`, liens blancs — colonnes Produit / Ressources (piliers SEO, cf. `02-seo.md` § 4.4) / Légal (CGU, confidentialité, mentions) / contact@pulvo.fr.
- Fil d'Ariane sur toutes les pages blog/piliers : « Accueil > Blog > Article » (13 px, `#44514A`, schéma BreadcrumbList).

### 3.10 Chargement et squelettes

- Ouverture de l'app < 2 s : pas d'écran splash au-delà du logo système PWA.
- Les listes locales s'affichent instantanément (données locales) : **les squelettes ne concernent que le site public et les vues serveur** (factures E-23). Squelette : blocs `#E4E7E1` animés en pulsation d'opacité 1,2 s.
- Toute action > 400 ms affiche un état de chargement (bouton § 3.1) ; toute action > 5 s affiche une progression ou une explication.

### 3.11 État vide (composant)

Structure : icône 32 px `#44514A` dans une pastille 64 px fond `#E4F0E7` → titre 19 px Archivo 600 → phrase 15 px `#44514A` (max 2 lignes) → bouton d'action primaire M. Centré verticalement dans la zone de contenu. Contenus par écran : § 13.1.

---

## 4. Gabarits transversaux de l'application

Tout écran de l'app s'assemble ainsi, de haut en bas :

1. **Zone de bandeaux système** (§ 3.6) — offline d'abord, puis vérification e-mail. Deux bandeaux max simultanément.
2. **En-tête** (§ 3.9).
3. **Contenu défilable** (marges § 2.1).
4. **Bouton principal fixe** en bas le cas échéant (L, pleine largeur moins 16 px de marge, `ombre-2`) puis **barre d'onglets** sur les écrans de consultation.

---

## 5. Site public — E-01, E-29, E-30, E-31, E-32

### 5.1 E-01 — Landing (`pulvo.fr`)

**Objectif.** Répondre en 10 secondes aux trois questions de Jean-Marc : combien ça coûte, est-ce compliqué, va-t-on me piéger. Budget de poids : **< 300 Ko hors vidéo**, vidéo en chargement différé (`03-parcours…` § 1).

**Layout (ordre vertical mobile — l'ordre du parcours E-01 fait foi) :**

1. **En-tête public** (§ 3.9).
2. **Héros** — fond `#F5F6F2` : titre `hero` « Le registre phyto le plus simple de France. » (le mot « simple » souligné d'un trait 6 px `#8C4A0F` légèrement irrégulier — unique fantaisie autorisée) ; sous-titre `intro-web` `#44514A` : « Saisissez votre traitement en 30 secondes depuis le tracteur, exportez votre registre conforme en un clic. Obligatoire au 1er janvier 2027 — prêt en 5 minutes. » ; bouton primaire L « Essayer gratuitement — sans carte bancaire » ; dessous, 13 px `#44514A` : « Gratuit jusqu'à 3 parcelles, export conforme inclus. »
3. **Vidéo 90 s** — conteneur 16:9, rayon 14 px, image d'attente (poster) : photo réelle d'une main gantée tenant un téléphone en cabine. Autoplay muet **seulement** quand la section devient visible, sous-titres incrustés, bouton lecture 64 px. `VideoObject` (cf. `02-seo.md` § 7).
4. **Réassurance** — 3 cartes (§ 3.3) : `wifi-off` « Fonctionne sans réseau » / `file-text` « Export conforme inclus, même en gratuit » / `download` « Vos données vous appartiennent : export complet à tout moment ». Une phrase de 15 px sous chaque titre.
5. **Bloc réglementaire** — fond blanc, bordure gauche 4 px `#175E33` : « Le règlement (UE) 2023/564 impose le registre électronique au 1er janvier 2027. Le cahier papier ne suffira plus. » + lien vers le pilier P1 (`02-seo.md`). Factuel, sans compte à rebours.
6. **Comment ça marche** — 3 étapes numérotées (chiffres 28 px Archivo `#8C4A0F`) : « Créez vos parcelles » / « Saisissez en 30 secondes » / « Exportez le jour du contrôle », chacune illustrée d'une capture d'écran réelle de l'app dans un cadre de téléphone sobre.
7. **Tableau de prix** — reprise exacte des deux cartes de E-29 (§ 5.2), sans la FAQ tarifaire, avec lien « Voir le détail des tarifs ».
8. **FAQ courte** — accordéons (48 px min par en-tête, chevron rotatif) : les 4 questions du parcours E-01 : « Et s'il n'y a pas de réseau dans mes vignes ? », « Et si vous fermez, je perds tout ? », « C'est compliqué à installer ? », « Mon salarié peut-il saisir à ma place ? ». Balisage FAQPage.
9. **CTA final** — bouton primaire répété + lien tertiaire « Se connecter ».
10. **Pied de page** (§ 3.9).

**Hiérarchie.** Un seul message par section ; le bouton primaire apparaît 3 fois (héros, après le prix, final), toujours avec le même libellé. Aucun carrousel, aucun compteur animé.

**Responsive.** Mobile : tout empilé. Tablette : cartes de réassurance en 3 colonnes, prix en 2 colonnes. Desktop : héros en 2 colonnes (texte 7/12, vidéo 5/12 remontée à droite), étapes en 3 colonnes, conteneur 1160 px.

**Hors ligne.** Page statique cachée par le service worker après première visite ; sinon comportement navigateur standard (le site public n'a pas d'exigence offline).

### 5.2 E-29 — Tarifs (`/tarifs`)

**Layout :**

1. Titre `h1-web` : « Un seul prix. Tout compris. » ; sous-titre : « Essayez gratuitement, passez au Standard quand vos parcelles le demandent. »
2. **Deux cartes de prix** côte à côte (desktop/tablette) ou empilées Standard en premier (mobile) :
   - **Gratuit** — « 0 € » (28 px Archivo) ; liste à puces `check` 20 px `#175E33` : 3 parcelles · 1 utilisateur · traitements illimités · campagne en cours · **export conforme inclus** · export intégral des données. Bouton secondaire « Créer un compte gratuit ».
   - **Standard** — bordure 2 px `#175E33`, badge « Recommandé » (pilule `#E4F0E7`, texte `#175E33`) ; « **139 €/an TTC** » (34 px Archivo) + « soit moins de 12 € par mois — facturation annuelle » (15 px `#44514A`) ; liste : parcelles illimitées · jusqu'à 5 utilisateurs · historique de toutes les campagnes · export conforme et intégral · support e-mail prioritaire (< 48 h). Bouton primaire « Essayer gratuitement — sans carte bancaire » (on n'achète pas sans essayer : le CTA reste l'essai).
3. **Ligne d'honnêteté** sous les cartes, 15 px : « Sans engagement au-delà de l'année. Résiliable en deux clics. Vos données restent exportables à tout moment, même en gratuit. »
4. **Tableau comparatif détaillé** (desktop : tableau § 3.4 ; mobile : deux listes empilées par offre — jamais de tableau compressé) reprenant la grille de `01-concept.md` § 4.1, y compris la ligne historique avec sa note de conservation.
5. **FAQ tarifaire** (accordéons) : « Pourquoi la facturation est-elle annuelle ? », « Que se passe-t-il si je résilie ? », « L'export conforme est-il vraiment gratuit ? », « Le compte de mon salarié coûte-t-il plus cher ? » (réponse : non, inclus jusqu'à 5).
6. CTA final + pied de page.

**Hiérarchie.** Le prix 139 € est l'élément le plus grand de la page après le titre. Aucune mention barrée, aucune promo : un prix unique, net (`01-concept.md` § 4.1).

**Responsive.** Cartes 2 colonnes ≥ 640 px (max 400 px chacune, centrées), empilées en dessous.

### 5.3 E-30 — Fonctionnalités (`/fonctionnalites`)

Page produit au service du SEO (`02-seo.md` § 6). Alternance de sections image/texte (capture d'app réelle + titre `h2-web` + paragraphe + micro-CTA) dans cet ordre : saisie 30 secondes (favoris, pré-remplissage) · hors ligne (bandeau et badges montrés tels quels — la transparence sur les états de synchro est un argument) · base E-Phy embarquée (AMM, DAR informatif) · multi-parcelles en un geste · export conforme (PDF + CSV) · multi-utilisateur (« qui a saisi quoi ») · export intégral anti-lock-in. Chaque section référence l'écran d'app correspondant (E-09, E-12, E-10, E-11, E-16, E-22, E-25) pour que les captures restent synchronisées avec le produit. Responsive : image/texte en 2 colonnes alternées ≥ 1024 px, empilé sinon.

### 5.4 E-31 — Blog, liste (`/blog`)

**Layout.** Titre `h1-web` « Le blog Pulvo » + sous-titre « Écrit pour les exploitants, pas pour les juristes. » ; **filtres par pilier** en pilules (48 px : Obligation 2027 · Modèles et outils · Contrôles et sanctions · Viticulture · Technique) ; grille de cartes d'article : image d'illustration sobre facultative, catégorie 13 px `#175E33`, titre 19 px Archivo 600 (2 lignes max), extrait 15 px (2 lignes), « [date de mise à jour] · X min de lecture ». Les 5 **pages piliers** (`02-seo.md` § 4.2) sont épinglées en tête dans une section « Les guides de référence » avec cartes à fond `#E4F0E7`.

**Responsive.** 1 colonne mobile, 2 tablette, 3 desktop. Pagination numérotée (pas de défilement infini : SEO et public peu techno).

### 5.5 E-32 — Blog, article et pages piliers

**Layout (mobile) :** fil d'Ariane → catégorie → titre `h1-web` → ligne de méta : auteur (photo 32 px, nom, lien page auteur — signal E-E-A-T requis par `02-seo.md` § 7) + « Publié le … · Mis à jour le … » (l'affichage de la mise à jour est **obligatoire**, arme de fraîcheur § 8 du doc SEO) → corps `corps-web` max 68 caractères → FAQ de fin d'article (accordéons, FAQPage).

**Éléments récurrents :**
- **Encart CTA contextuel unique** (`02-seo.md` § 4.4) : carte fond `#E4F0E7`, bordure gauche 4 px `#175E33` : « Essayez Pulvo gratuitement — 3 parcelles, export conforme inclus. [Créer mon compte] ». Inséré après le premier tiers de l'article et en conclusion. Jamais de pop-up, jamais d'interstitiel.
- **Encart lead magnet** (P2, P5) : carte bordure `#8C4A0F`, champ e-mail + bouton primaire « Recevoir le modèle », mention 13 px « Un e-mail, le fichier, rien d'autre. Désinscription en un clic. »
- Tableaux réglementaires : composant tableau § 3.4, défilement horizontal encapsulé sur mobile avec ombre de débord.
- Pages piliers : ajout d'un **sommaire** (« Dans ce guide ») — liste ancrée en haut sur mobile, colonne collante à droite (3/12) sur desktop — et d'un encadré daté « Dernière vérification réglementaire : [date] » sous le titre.

**Responsive desktop :** corps 8/12 centré-gauche, sommaire 3/12 à droite.

---

## 6. Authentification — E-02, E-03, E-27, E-28

Gabarit commun : page épurée sans barre d'onglets, logo Pulvo centré 32 px en haut, carte de formulaire max 440 px centrée (fond blanc, rayon 14 px, `ombre-1` — sur mobile la carte devient la page, sans bordure), pied 13 px avec liens légaux.

### 6.1 E-02 — Inscription

**Layout :** titre 24 px « Créer votre compte gratuit » → champ **Adresse e-mail** (`inputmode=email`, autocapitalisation désactivée) → champ **Mot de passe** (bouton « afficher » `eye` 48 px intégré à droite ; sous le champ, indicateur binaire : « Trop court » 15 px `#8C1D18` / « Correct » 15 px `#0F5B2B` dès 8 caractères — pas de jauge de force, pas de règles baroques) → case CGU (§ 3.2, liens ouvrant la bottom sheet § 3.7) → bouton primaire L « Créer mon compte gratuit » → 15 px `#44514A` centré : « Gratuit, sans carte bancaire, sans engagement. » → lien tertiaire « Déjà un compte ? Se connecter » (→ E-27).

**Comportements :** suggestion de coquille e-mail non bloquante sous le champ (« Vouliez-vous dire **@gmail.com** ? » — lien qui corrige d'un tap) ; messages d'erreur = table exacte de `03-parcours…` E-02, affichés selon § 3.2 (l'erreur « e-mail déjà utilisé » propose ses deux liens d'action) ; perte de réseau : bandeau d'erreur au-dessus du bouton, champs conservés, bouton « Réessayer ».

**Hiérarchie.** Trois champs, un bouton. Rien d'autre au-dessus de la ligne de flottaison mobile.

**Responsive.** Identique aux trois breakpoints (carte centrée). **Hors ligne :** écran nécessitant le réseau (l'un des trois seuls) ; l'état est géré par le message de perte de réseau, pas par un blocage préventif.

### 6.2 E-03 — Vérification e-mail

Pas un écran : un **bandeau** (§ 3.6, variante info) affiché sur l'app tant que l'adresse n'est pas vérifiée : « Confirmez votre adresse e-mail pour sécuriser votre compte. [Renvoyer l'e-mail] ». Le bouton de renvoi passe en état chargement puis « E-mail envoyé » 60 s (limite 1/minute). Variante **bloquante** sur E-16 et E-19 uniquement : encart `#FBEED7` remplaçant le bouton principal de l'écran, textes exacts du parcours. La **page de confirmation** (lien cliqué, tout appareil) est une page publique minimale : `check-circle-2` 48 px `#15803D`, « Adresse confirmée. Vous pouvez retourner sur Pulvo. », bouton primaire « Ouvrir Pulvo ». Lien expiré : « Ce lien a expiré. Un nouveau lien vient de vous être envoyé à [adresse]. »

### 6.3 E-27 — Connexion

**Layout :** titre « Se connecter » → champ e-mail → champ mot de passe (+ afficher) → lien tertiaire aligné à droite « Mot de passe oublié ? » (→ E-28) → bouton primaire L « Se connecter » → pied de carte : « Pas encore de compte ? **Créer un compte gratuit** » (réponse au sad path E-01).

**Comportements :** erreur d'identification unique et non énumérante : « E-mail ou mot de passe incorrect. Vérifiez votre saisie ou [réinitialisez votre mot de passe]. » ; session longue durée par défaut (des mois — un appareil personnel au champ ne doit jamais redemander le mot de passe en saison ; pas de case « rester connecté » : c'est le comportement standard). **Hors ligne :** si une session locale existe, l'app s'ouvre sans réseau ; E-27 ne s'affiche qu'en l'absence de session et affiche alors : « La connexion nécessite internet. Réessayez en zone couverte. »

### 6.4 E-28 — Mot de passe oublié

Écran 1 : champ e-mail + bouton « Recevoir le lien de réinitialisation » → confirmation neutre : « Si un compte existe avec cette adresse, un e-mail vient d'être envoyé. Pensez au dossier indésirables. » Écran 2 (depuis le lien) : nouveau mot de passe (mêmes règles que E-02) + bouton « Changer mon mot de passe » → toast succès + redirection connexion.

---

## 7. Onboarding — E-04 à E-07

**Gabarit du tunnel :** en-tête réduit (logo 24 px centré), **indicateur « Étape 1 sur 3 »** (15 px `#44514A`, centré, complété d'une barre de progression 4 px `#175E33` sur fond `#CBD2CB` — largeur 1/3, 2/3, 3/3), un titre, des champs, **un seul bouton principal** fixe en bas. Pas de barre d'onglets, pas de bouton retour sur E-04 (rien avant), retour possible ensuite. Aucune mention de prix ni de limite de parcelles dans tout le tunnel (`03-parcours…` E-05).

### 7.1 E-04 — Exploitation (étape 1 sur 3)

**Layout :** titre 24 px « Bienvenue. Commençons par votre exploitation. » → champ **Nom de l'exploitation** (placeholder « Domaine des Brandes ») → champ **Département** (liste déroulante § 3.2 pré-triée ; bouton discret « Utiliser ma position » qui pré-sélectionne, jamais imposé ; micro-texte : « Sert uniquement à pré-remplir vos cultures les plus probables. ») → **Production principale** : 5 radio-cartes 64 px (§ 3.2) : Viticulture / Grandes cultures / Maraîchage / Arboriculture / Autre → bouton fixe « Continuer ».

**Erreur :** nom vide → « Donnez un nom à votre exploitation — même “Chez moi” fonctionne, vous pourrez le changer plus tard. »

**Responsive :** colonne unique centrée max 440 px partout. **Hors ligne :** fonctionne (données locales, envoyées à la première synchro) — l'inscription E-02 a déjà eu lieu en ligne.

### 7.2 E-05 — Première parcelle (étape 2 sur 3)

**Layout :** titre « Créez votre première parcelle. Les autres viendront après. » → **Nom de la parcelle** (placeholder « Les Fosses », « Derrière le hangar ») → **Surface** en hectares (numérique décimal, virgule acceptée, suffixe « ha » ; aide : « Une valeur approximative suffit pour commencer, vous pourrez la corriger. ») → **Culture** (pré-sélectionnée selon la production : « Vigne » pour la viticulture ; saisie libre avec suggestions, toute valeur acceptée) → **accordéon replié** « Référence îlot PAC — facultatif » (aide : « Facultatif — utile pour vos contrôles PAC ») → bouton fixe « Créer la parcelle » → bas d'écran 13 px : « Vous pourrez ajouter vos autres parcelles à tout moment, ou les dupliquer d'un geste. »

**Aucune carte, aucun dessin** (anti-périmètre). **Erreurs :** textes exacts du parcours (surface vide ; surface > 1 000 ha → confirmation non bloquante en bottom sheet « [C'est bien ça] [Corriger] »).

### 7.3 E-06 — Premier traitement (étape 3 sur 3)

**Même formulaire que E-09** (§ 8.2 fait foi pour chaque champ), avec trois différences d'habillage : titre « Enregistrez votre dernier traitement — même celui d'il y a quinze jours. » ; aucun favori encore (le champ produit ouvre directement la recherche E-10) ; lien tertiaire sous le bouton : « Je saisirai mon premier traitement plus tard » (seule étape sautable). Micro-texte de clôture au-dessus du bouton : « Tout est modifiable après enregistrement. Chaque modification est tracée, comme sur un vrai registre. » Le temps entre l'ouverture de l'écran et l'enregistrement est mesuré (affiché en E-07).

### 7.4 E-07 — Succès + installation PWA

**Layout :** icône `check-circle-2` 48 px `#15803D` dans pastille 80 px `#E3F3E8` → titre 24 px « Votre registre est ouvert. Premier traitement enregistré. » (variante si étape sautée : « Votre registre est prêt. ») → carte de valeur : « Temps de saisie : **41 secondes**. À ce rythme, votre saison entière tient en moins de 10 minutes. » (chiffre en `donnee-forte`, temps réel mesuré ; carte omise si étape sautée) → **bloc principal d'installation** (carte § 3.3) : titre « Installez Pulvo sur votre écran d'accueil » + argument « Une fois installé, Pulvo fonctionne **même sans réseau, au milieu des vignes**. » + selon plateforme : bouton primaire L « Installer Pulvo » (Android/Chrome, déclenche l'invite native) **ou** tutoriel 2 images légendées « 1. Touchez Partager — 2. Sur l'écran d'accueil » (iOS/Safari) **ou** message navigateur non compatible (texte exact du parcours) → bouton secondaire « Plus tard, accéder à mon registre ».

**Hors ligne :** écran entièrement local. Si l'installation est refusée/ignorée, carte de rappel sur E-08 à partir de la deuxième session : « Installez Pulvo pour saisir sans réseau. [Voir comment] [Plus tard] ».

---

## 8. Cœur de l'application — E-08 à E-11, E-33 à E-35

### 8.1 E-08 — Accueil / Registre chronologique

**L'écran le plus utilisé du produit.** Ouvert pour une seule chose : saisir.

**Layout (mobile) :**

1. Zone de bandeaux (offline § 3.6 uniquement si hors ligne ; vérification e-mail le cas échéant).
2. En-tête : « Domaine des Brandes » (24 px) + sous-titre « Campagne 2026-2027 » (15 px `#44514A`) ; à droite, icône `sliders-horizontal` (48 px) → E-15 (filtres).
3. **Cartes contextuelles** éventuelles (une à la fois, § 3.3) : rappel PWA ; « 3 traitements attendent d'être envoyés depuis le 2 mai. Ouvrez Pulvo en zone couverte quelques secondes pour les mettre à l'abri sur nos serveurs. » (saisies > 7 jours, fond `#FBEED7`) ; « Saisissez votre premier traitement — 30 secondes chrono. [C'est parti] » (si E-06 sauté).
4. **Liste chronologique** (§ 3.4), le plus récent en haut, groupée par séparateurs de date (« 12 mai », 15 px Inter 600 `#44514A`, collants au défilement). Chaque ligne : produit + dose (17 px 600), parcelle(s) + heure (15 px), badge d'état (§ 3.5). Un traitement multi-parcelles saisi en une fois apparaît **une ligne par parcelle** (réalité du registre), avec l'heure commune.
5. **Bouton fixe** : primaire L pleine largeur « + Nouveau traitement » (`plus` 24 px + libellé) → E-09. C'est l'élément au contraste le plus fort de l'écran.
6. Barre d'onglets (§ 3.9).

**Hiérarchie.** 1. Le bouton de saisie. 2. Les badges d'attente (seuls éléments colorés de la liste). 3. La liste. L'en-tête et les onglets s'effacent visuellement (fond de page, texte secondaire).

**Responsive.** Tablette : liste max 640 px centrée. Desktop : barre horizontale (§ 3.9), bouton « + Nouveau traitement » en haut à droite (primaire M), liste max 960 px avec colonnes alignées (date · produit · dose · parcelle · badge).

**Hors ligne.** Intégralement fonctionnel (données locales). Bandeau § 3.6, badges orange sur les lignes en attente ; **première apparition** d'un badge : légende éphémère sous la ligne « En attente d'envoi — vos données sont en sécurité sur ce téléphone. » (une seule fois par appareil).

### 8.2 E-09 — Saisie d'un traitement

**L'écran des 30 secondes.** Un formulaire vertical unique, dans l'ordre de réflexion de l'utilisateur, où le cas nominal (produit favori, une parcelle) ne demande **aucune frappe clavier**.

**Layout :**

1. En-tête tunnel : flèche retour + « Nouveau traitement ».
2. **Produit** — label « Produit » ; **rangée de favoris** : pilules § 3.1 des produits déjà utilisés, triées par récence, 2 lignes max avec défilement horizontal au-delà (les 4 fongicides d'un viticulteur tiennent sans défiler) ; dessous, bouton secondaire pleine largeur « Rechercher un autre produit » (`search`) → E-10. Une fois choisi : carte produit compacte (nom 17 px 600, n° AMM 13 px `#44514A`, bouton « Changer ») + **ligne DAR informative** 13 px `#44514A` : « Délai avant récolte : 21 jours (base E-Phy). » — information, jamais alerte. Si produit retiré : encart `#FBEED7` non bloquant, texte exact du parcours (« ⚠ Ce produit n'est plus autorisé selon la base E-Phy… le registre reflète ce qui a été fait. » — le ⚠ est l'icône `alert-triangle`).
3. **Dose** — champ numérique + unité verrouillée sur celle du produit ; **pré-remplie avec la dernière dose utilisée pour ce produit** (badge discret 13 px « dernière dose » sous le champ) ; dessous, 13 px `#44514A` : « Dose homologuée E-Phy : 3 kg/ha » (informatif, sans jugement, anti-périmètre conseil).
4. **Parcelle(s)** — liste de cases à cocher larges (§ 8.4/E-11), tri par usage récent, les 4 premières visibles + « Voir toutes les parcelles (12) ».
5. **Culture / usage** — pré-rempli depuis la (les) parcelle(s), champ replié en une ligne « Vigne — Mildiou (usage E-Phy) [Modifier] ».
6. **Date et heure** — sélecteur segmenté « Aujourd'hui / Hier / Autre date » (§ 3.2) + heure pré-remplie à maintenant (modifiable au tap ; « Autre date » ouvre un calendrier en bottom sheet).
7. **Surface traitée** — pré-remplie avec la somme des parcelles cochées, recalcul en direct, modifiable (traitement partiel), suffixe « ha ».
8. **Accordéon replié « Commentaire — facultatif »** — texte libre (c'est ici qu'on note le vent ; aucun champ météo, anti-périmètre).
9. **Bouton fixe « Enregistrer »** — l'enregistrement est **local d'abord, toujours** : succès en < 1 s, réseau ou pas ; toast « Traitement enregistré. » et retour à E-08 (la nouvelle ligne apparaît en haut, badge orange si hors ligne).

**Hiérarchie.** Produit et dose portent le contraste maximal ; les champs pré-remplis sont visuellement « déjà résolus » (valeur en 17 px normal, pas d'appel visuel). Le seul rouge possible est une erreur de validation.

**Comportements :** brouillon conservé localement à toute interruption ; à la réouverture, bottom sheet « Reprendre la saisie en cours ? [Reprendre] [Abandonner] ». Erreurs (textes exacts du parcours) : dose vide (avec bouton de reprise « [Reprendre 2,5 kg/ha] ») ; aucune parcelle ; date future (bottom sheet non bloquante « [Corriger] [C'est bien ça] »).

**Responsive.** Tablette/desktop : même colonne unique max 640 px — la saisie ne gagne rien à s'étaler ; bouton « Enregistrer » en fin de formulaire (non fixe) sur desktop.

**Hors ligne.** Rigoureusement identique. La perte de réseau **pendant** la saisie n'a strictement aucun effet (R8) : seul le bandeau apparaît.

### 8.3 E-10 — Recherche produit E-Phy

**Plein écran** (pas une bottom sheet : le clavier + les résultats ont besoin de tout l'espace).

**Layout :** en-tête : flèche retour + champ de recherche (§ 3.2) auto-focalisé, placeholder « Nom du produit ou n° AMM » (clavier plein ; bascule numérique si les premiers caractères sont des chiffres) → **bandeau de fraîcheur** éventuel (non bloquant, fond `#E7EEF9`) : « Votre liste de produits date du 12 avril. Elle se mettra à jour au prochain passage en zone couverte. » → **résultats instantanés dès 3 caractères** depuis la base E-Phy locale : lignes 64 px — nom commercial 17 px 600 (occurrences de la requête soulignées), n° AMM + usage principal 13 px `#44514A` ; produits retirés en fin de liste, grisés `#5C6862` avec pilule « N'est plus autorisé » (fond `#FBEED7`) → **pied de liste permanent** (toujours visible, même pendant le défilement) : bouton secondaire « Produit introuvable ? Saisie manuelle ».

**Recherche tolérante** (spécification fonctionnelle pour le développeur) : insensible casse/accents/tirets, tolérance d'une faute de frappe (distance d'édition 1), correspondance par début de mot (« cupro » → « CUPROFIX AZ »).

**Saisie manuelle** (bottom sheet) : texte d'introduction exact du parcours (« Produit introuvable dans la base E-Phy. Vous pouvez l'enregistrer manuellement — votre registre reste valable, c'est la réalité du traitement qui compte. ») ; champ **Nom commercial** ; champ **N° AMM** (numérique, aide : « Sur l'étiquette du bidon, 7 chiffres — facultatif mais recommandé ») ; note 13 px : « Nous rapprocherons automatiquement ce produit de la base E-Phy dès que possible. » ; bouton « Utiliser ce produit ».

**Hors ligne.** 100 % fonctionnel (base répliquée localement) — c'est un argument produit, pas un cas dégradé.

### 8.4 E-11 — Sélection multi-parcelles

Extension du champ Parcelles de E-09 (plein écran si > 6 parcelles) : ligne d'actions « Tout sélectionner / Tout désélectionner » (48 px) → liste de cases larges 64 px : nom 17 px, surface + culture 13 px `#44514A`, case 28 px à droite (zone tactile = toute la ligne) → **pied fixe compteur** : « 6 parcelles — 11,4 ha » (17 px 600, mis à jour en direct) + bouton primaire « Valider ». La surface traitée de E-09 se recalcule à la validation. À l'enregistrement, une ligne de registre par parcelle est créée (une seule saisie utilisateur). Le cas « doses différentes selon parcelles » n'est **pas** géré ici : duplication depuis E-35 (« Dupliquer ce traitement »).

### 8.5 E-33 — Parcelles, liste

**Accès :** onglet « Parcelles ».

**Layout :** en-tête « Parcelles » + **compteur de tier** pour le gratuit (15 px `#44514A`) : « 2 parcelles sur 3 en formule gratuite » (purement factuel, aucune barre de progression anxiogène) → liste : lignes 72 px — nom 17 px 600, « 1,85 ha · Vigne · Îlot 12 » 15 px `#44514A`, chevron → E-34 ; parcelles archivées dans une section repliée « Archivées (2) » en fin de liste (texte `#5C6862`, icône `archive`) ; parcelles verrouillées post-downgrade (E-24) : icône `lock`, ligne non éditable, tap → explication + lien E-19 → **bouton fixe « + Ajouter une parcelle »** (primaire L). Si l'utilisateur gratuit a déjà 3 parcelles, ce bouton mène à **E-18** (le mur), jamais un bouton grisé.

**Hors ligne :** création/édition entièrement locales, badge d'attente § 3.5 sur les lignes concernées.

### 8.6 E-34 — Parcelle, détail / édition

**Layout :** en-tête retour + nom de la parcelle → formulaire identique à E-05 (nom, surface, culture, îlot PAC déplié s'il est renseigné) pré-rempli, bouton « Enregistrer les modifications » (actif seulement si changement) → section « Traitements sur cette parcelle » : 3 dernières lignes + lien « Voir tout dans le registre » (→ E-15 pré-filtré) → zone basse : bouton tertiaire « Archiver cette parcelle » → bottom sheet de confirmation : « Archiver “Les Fosses” ? Ses traitements restent dans le registre et dans vos exports. Vous pourrez la désarchiver à tout moment. [Archiver] [Annuler] ». L'archivage ne supprime rien (règle § 0.2 du parcours).

### 8.7 E-35 — Traitement, détail / édition

**Accès :** tap sur une ligne de E-08 ou E-15.

**Layout :** en-tête retour + « Traitement du 12 mai » → **encart de conflit le cas échéant** (voir E-14, § 9.3 — il vit en tête de cet écran) → fiche en liste de paires label/valeur (label 13 px `#44514A`, valeur 17 px) : produit (+ n° AMM), dose, parcelle, culture/usage, date et heure, surface traitée, commentaire → **traçabilité** (13 px `#44514A`) : « Saisi par Kevin le 12 mai à 6 h 41 » + accordéon « Historique des modifications » listant chaque version (auteur, date, champs modifiés — le journal promis par « chaque modification est tracée ») → rangée d'actions (boutons M) : « Modifier » (rouvre le formulaire E-09 pré-rempli), « Dupliquer ce traitement » (ouvre E-09 pré-rempli sans date — chemin du cas « doses différentes »), « Supprimer » (tertiaire rouge `#B3261E`) → bottom sheet : « Supprimer ce traitement du registre ? Il sera masqué, pas effacé : l'opération est tracée, comme sur un registre papier rayé proprement. [Supprimer] [Annuler] » → toast avec « [Annuler] » 5 s.

**Hors ligne :** toutes les actions fonctionnent localement et rejoignent la file d'envoi.

---

## 9. Hors ligne et synchronisation — E-12, E-13, E-14

### 9.1 E-12 — États hors ligne (transversal)

E-12 n'est pas un écran mais **l'assemblage normatif** des composants offline, récapitulé ici :

| Élément | Composant | Référence |
|---|---|---|
| Bandeau permanent « Hors ligne — vos saisies sont enregistrées sur ce téléphone et seront envoyées automatiquement. » | Bandeau § 3.6, tap → E-13 | Tous écrans app |
| Badge « En attente d'envoi » sur chaque ligne non envoyée | Badge § 3.5 | E-08, E-15, E-33, E-35 |
| Bandeau transitoire « Envoi en cours… (3 traitements) » puis disparition silencieuse | Bandeau § 3.6 | Tous écrans app |
| Carte « saisies en attente > 7 jours » | Carte d'incitation § 3.3 | E-08 |
| Mention d'export « Cet export inclut 3 traitements pas encore envoyés à nos serveurs. Ils sont bien dans le document. » | Ligne 15 px `#7A4A08` | E-17 |
| Blocages réseau explicites (paiement, invitation, suppression de compte) | Encart `#FBEED7` remplaçant le bouton principal : « Le paiement nécessite une connexion internet. Réessayez en zone couverte — rien ne presse, vos saisies continuent de fonctionner. » | E-19/E-20, E-22, E-26 |

**Interdits absolus** (revue de design à chaque écran) : aucun bouton grisé pour cause de réseau hors les trois cas ci-dessus ; aucun écran « pas de connexion » ; aucune roue de chargement liée au réseau dans le parcours de saisie ; aucune notification de succès de synchro.

### 9.2 E-13 — File de synchronisation (« Mes saisies en attente »)

**Accès :** tap sur le bandeau hors ligne, ou Réglages → « Envoi et synchronisation ». C'est le seul écran où le mot « synchronisation » est autorisé.

**Layout :** en-tête retour + « Envoi et synchronisation » → **section « En attente »** : lignes 64 px « Traitement CUPROFIX — Les Fosses — 12 mai, 6 h 41 » + badge § 3.5 ; si vide : « Tout est envoyé. » (15 px `#0F5B2B`, icône `check`) → bouton secondaire M « Envoyer maintenant » (état chargement pendant l'envoi ; masqué si file vide) → **section « Journal »** : « 12 mai 12 h 03 — 4 traitements envoyés » (15 px `#44514A`) ; conflits résolus avec pastille bleue + lien → E-14 ; échecs répétés avec le message exact du parcours (« L'envoi a échoué 3 fois. Vos données restent en sécurité sur ce téléphone… ») ; éléments rejetés marqués « À vérifier » (pilule `#FBEED7`) avec explication en langage clair → **pied** : « Base de produits E-Phy mise à jour le 12 avril. » (13 px).

**Ton :** factuel et apaisant — cet écran existe pour les 5 % d'anxieux et pour le support téléphonique (« ouvrez Réglages, dites-moi ce qui est écrit ») : chaque ligne doit être lisible à voix haute.

### 9.3 E-14 — Détail d'un conflit de synchronisation

Pas d'écran dédié ni de fenêtre bloquante : un **encart en tête de E-35** sur la ligne concernée (signalée par la pastille bleue en liste).

**Spécification de l'encart :** fond `#E7EEF9`, bordure gauche 4 px `#2F6FD0`, icône `info` 24 px `#17457F`. Titre 17 px 600 : « Ce traitement a été modifié depuis deux appareils. » Corps 15 px `#17457F` : « La version la plus récente a été conservée (modifiée par Kevin le 12 mai à 11 h 32). L'autre version reste consultable ci-dessous — vous pouvez la rétablir si c'est la bonne. » **Comparaison en deux lignes** ne montrant que les champs différents : « Version conservée : dose 2,5 kg/ha » (17 px 600) / « Version précédente : dose 2,25 kg/ha (Jean-Marc, 12 mai, 9 h 05) » (15 px). Bouton secondaire M « Rétablir cette version » (crée une nouvelle modification tracée). La consultation de l'écran éteint la pastille en liste.

**Cas particulier** (modification d'une ligne supprimée) : même encart, texte exact du parcours (« Ce traitement avait été supprimé depuis un autre appareil, puis modifié ici. Il a été conservé. ») + bouton tertiaire « Le supprimer à nouveau ». Toujours nommer **qui** et **quand** : le risque du conflit est social, pas technique.

---

## 10. Export — E-15, E-16, E-17

### 10.1 E-15 — Registre filtrable (vue « jour de contrôle »)

**Contexte critique :** le contrôleur est dans la cour ; l'écran doit répondre à « montrez-moi les traitements de telle parcelle » en trois touches.

**Layout (mobile) :** en-tête « Registre » + **rangée de filtres** en pilules 48 px horizontalement défilantes : « Campagne 2026-2027 ▾ » · « Parcelle ▾ » · « Produit ▾ » · « Période ▾ » — chaque pilule ouvre une bottom sheet de sélection ; pilule active : fond `#E4F0E7`, bordure `#175E33`, croix d'effacement intégrée → **compteur de résultats** collant : « 47 traitements — 12 parcelles » (15 px 600) → liste chronologique (composant E-08) → **bouton fixe « Exporter ce registre »** (primaire L, `file-text`) → E-16 avec les filtres actifs en pré-réglage.

**Sélecteur de campagne — tier gratuit :** les campagnes passées apparaissent dans la bottom sheet, grisées `#5C6862` avec icône `lock` : « Campagne 2025-2026 — conservée. Consultable avec Pulvo Standard. [Voir] » (→ E-19). Jamais masquées : la donnée existe et on le montre.

**Responsive desktop :** filtres en barre fixe (dropdowns), liste en tableau § 3.4 (colonnes : date/heure · produit · n° AMM · dose · parcelle · culture · surface · badge), bouton d'export en haut à droite. C'est l'écran qui justifie l'usage desktop.

**Hors ligne :** consultation et filtres 100 % locaux ; l'export reste possible (E-17).

### 10.2 E-16 — Export : période et format

**Layout :** en-tête retour + « Exporter le registre » → **bandeau bloquant e-mail non vérifié** le cas échéant (§ 6.2 — texte exact du parcours) → **Période** : radio-cartes « Campagne en cours » (défaut) / « Campagne précédente » / « Année civile » / « Personnalisée » (déplie deux champs de date) → **Contenu** : « Tout le registre » (défaut) / « Ma sélection filtrée (47 traitements) » — seconde option visible uniquement en venant de E-15 avec filtres → **Format** : deux cartes à cocher (cochables indépendamment, les deux cochées par défaut) : **PDF** « Document de présentation, lisible par tous. Recommandé pour un contrôle sur place. » / **CSV** « Format structuré lisible par machine, conforme au règlement (UE) 2023/564. Recommandé pour transmettre à l'administration. » → micro-texte 13 px `#44514A` : « L'export inclut toutes les mentions obligatoires : produit, n° AMM, dose, culture et usage, parcelle et îlot PAC, date et heure, surface traitée. Quand l'administration précisera son format officiel, il sera ajouté ici, sans surcoût. » → **bouton fixe « Générer mon registre »**.

**Hors ligne :** intégralement fonctionnel (génération locale).

### 10.3 E-17 — Export : génération et téléchargement

Génération locale < 5 s ; pendant : bouton en état chargement « Génération… ».

**Layout (succès) :** icône `check-circle-2` 48 px `#15803D` → « Registre généré — Campagne 2026-2027, 47 traitements, 12 parcelles. » (19 px 600) → mention saisies non envoyées le cas échéant (§ 9.1) → **trois boutons** : « Télécharger le PDF » (primaire L), « Télécharger le CSV » (primaire L — deux actions principales assumées, ce sont deux fichiers), « Partager » (secondaire L, `share-2`, feuille de partage système) → pied 13 px `#44514A` : « Généré le 16/07/2027 à 9 h 12 — chaque ligne porte son auteur et son historique de modifications. »

**Gabarit du PDF généré** (baseline pour le développeur) : A4 portrait, en-tête : « Registre des traitements phytosanitaires — [Exploitation] — Campagne [X] » + SIRET si renseigné + date de génération ; tableau : date/heure · parcelle (+ îlot PAC) · culture/usage · produit · n° AMM · dose · surface traitée · auteur de la saisie ; typographie du document : Inter, 9-10 pt, encre pure ; pied de page : « Généré par Pulvo — pulvo.fr » discret + pagination « page X sur Y ». Aucune couleur de marque envahissante : c'est un document administratif, pas une plaquette.

**Sad paths** (messages exacts du parcours E-17) : période vide → écran intermédiaire avec « [Exporter quand même] [Changer la période] » ; campagne verrouillée (gratuit) → encart avec « [Passer au Standard — 139 €/an] [Export intégral] » ; échec de génération → message « Vos données sont intactes… » + « [Réessayer] ».

---

## 11. Upgrade — E-18 à E-21

### 11.1 E-18 — Mur des 3 parcelles

**Déclenchement :** « + Ajouter une parcelle » avec 3 parcelles existantes (E-33 ou E-05 dupliquée). Présentation : **écran plein** (pas une modale furtive — le moment mérite de l'espace, et l'absence de croix ambiguë évite tout pattern sombre : on sort par l'un des deux boutons).

**Layout :** illustration sobre : 3 pastilles `map-pin` vertes + 1 grise → titre 24 px « Vous avez rempli vos 3 parcelles gratuites. » → corps 17 px : « Pulvo Standard : parcelles illimitées, jusqu'à 5 utilisateurs, historique de toutes vos campagnes. **139 €/an TTC**, soit moins de 12 € par mois — quatre fois moins qu'une suite de gestion. » (prix en `donnee-forte`) → encart réassurance (fond `#E4F0E7`) : « Sans engagement au-delà de l'année. Vos 3 parcelles et tous vos traitements restent exactement où ils sont. » → **bouton primaire L « Passer au Standard — 139 €/an »** (→ E-19) → **bouton secondaire L « Rester en gratuit pour l'instant »** — même taille, même visibilité : un refus non punitif. Le formulaire de parcelle en cours est conservé en brouillon (restauré en E-21 après paiement, ou à l'upgrade ultérieur).

**Hors ligne :** l'écran s'affiche (statique) ; le bouton d'upgrade mène à E-19 qui porte le blocage réseau (§ 9.1).

### 11.2 E-19 — Page abonnement (récapitulatif avant paiement)

**Layout :** en-tête retour + « Passer au Standard » → carte récapitulative : « Pulvo Standard — **139,00 €/an TTC** (115,83 € HT). Renouvellement annuel, résiliable en deux clics depuis vos réglages. » → « Ce qui change » en 3 lignes à icône `check` : parcelles illimitées / jusqu'à 5 utilisateurs / historique de toutes les campagnes (« votre campagne 2025-2026 redevient consultable immédiatement ») → **accordéon replié « Facture au nom de l'exploitation — facultatif »** : raison sociale + adresse (pré-remplissable plus tard depuis Stripe) → **bouton fixe « Payer avec Stripe — 139 € »** → mentions 13 px `#44514A` : « Facture PDF automatique par e-mail. Paiement sécurisé Stripe — nous ne voyons jamais votre numéro de carte. »

**Pré-requis e-mail vérifié :** bandeau bloquant § 6.2 remplaçant le bouton (« Confirmez d'abord votre adresse e-mail : c'est elle qui garantit l'accès à vos factures et à votre compte. [Renvoyer l'e-mail] »). **Hors ligne :** blocage réseau § 9.1.

### 11.3 E-20 — Stripe Checkout et retours

La page de paiement est **Stripe Checkout hébergé** (hors design system : langue française, montant « 139,00 € / an », Apple Pay / Google Pay, 3-D Secure natifs). Pulvo spécifie les **écrans de retour** :

| Retour | Écran Pulvo |
|---|---|
| Succès | E-21 |
| Paiement refusé | E-19 surmonté d'un encart erreur (fond `#FBEBEA`, icône `alert-circle`) : texte exact du parcours (« Votre paiement a été refusé par votre banque. Aucune somme n'a été prélevée… ») + boutons « [Réessayer] [Plus tard] » |
| Échec 3-D Secure | Même encart, texte 3-D Secure du parcours |
| Abandon (retour arrière) | E-19 tel quel, silencieux |
| État indéterminé (réseau perdu pendant le paiement) | E-19 avec encart info (fond `#E7EEF9`) : « Nous vérifions votre paiement auprès de Stripe. Aucun double prélèvement n'est possible. Le résultat s'affichera ici d'ici quelques minutes. » ; si le webhook confirme plus tard : bandeau succès § 3.6 « Votre abonnement Standard est actif. » |
| Double tentative | Redirection E-21 avec toast « Vous êtes déjà abonné. » |

### 11.4 E-21 — Confirmation d'abonnement

**Layout :** icône `check-circle-2` 48 px `#15803D` → « Bienvenue dans Pulvo Standard. » (24 px) → **liste des effets immédiats, montrés et non racontés** (cartes fines à icône `check`) : « Votre parcelle “Les Chaumes” (en préparation) a été créée. » / « Campagne 2025-2026 : de nouveau consultable. » / carte-bouton « Inviter un utilisateur » (→ E-22 § Utilisateurs) → 15 px `#44514A` : « Votre facture arrive par e-mail. Retrouvez-la à tout moment dans Réglages → Abonnement. » → **bouton primaire L « Continuer ma saisie »** — retour exact au point d'interruption (liste E-33 avec la parcelle du brouillon E-18 créée).

---

## 12. Compte — E-22 à E-26

### 12.1 E-22 — Paramètres du compte

**Layout :** liste de navigation groupée (lignes 56 px, chevron), groupes séparés par 24 px avec en-têtes 13 px `#44514A` en capitales :

- **Exploitation** : Nom, département, production (→ formulaire type E-04 pré-rempli) · Parcelles (→ E-33).
- **Équipe** (Standard) : « Utilisateurs (3 sur 5) » → sous-écran : liste (nom, e-mail, pilule « Invitation envoyée » le cas échéant), bouton « Inviter un utilisateur » → bottom sheet e-mail → toast « Kevin a été invité. Il pourra saisir des traitements pour Domaine des Brandes dès qu'il aura accepté. » ; retrait → bottom sheet de confirmation (texte exact du parcours : « …Les traitements qu'il a saisis restent dans le registre, à son nom. ») ; 6e invitation → message quota exact du parcours. **Tier gratuit** : la ligne affiche « Inviter votre salarié ou votre associé nécessite Pulvo Standard (jusqu'à 5 utilisateurs). [Découvrir] » (→ E-19).
- **Profil** : E-mail (changement = confirmation sur la nouvelle adresse + avertissement 72 h sur l'ancienne, parcours § 6) · Mot de passe.
- **Application** : Envoi et synchronisation (→ E-13) · Installation sur l'écran d'accueil (relance du flux E-07).
- **Abonnement** : → E-23.
- **Mes données** : Export intégral (→ E-25) · Supprimer mon compte (→ E-26, libellé en `#B3261E`).
- Pied : version de l'app, « contact@pulvo.fr », liens légaux (13 px `#44514A`).

**Hors ligne :** consultation locale ; invitation et changement d'e-mail portent le blocage réseau § 9.1.

### 12.2 E-23 — Gestion de l'abonnement

**Standard :** carte d'état : « Pulvo Standard — actif jusqu'au 14 mai 2028. Renouvellement automatique : 139 €/an. » → **Factures** : liste (date · montant · `download`), chargée depuis le portail Stripe (squelettes § 3.10, nécessite le réseau : à défaut, « Les factures nécessitent une connexion internet. ») → « Mettre à jour mon moyen de paiement » (secondaire, → portail Stripe) → lien tertiaire « Résilier le renouvellement » (→ E-24) — visible sans être enterré.
**Gratuit :** comparatif deux colonnes (reprise compacte de E-29) + bouton primaire « Passer au Standard — 139 €/an » (→ E-19).
**Échec de renouvellement :** bandeau avertissement § 3.6 persistant (texte exact du parcours : « …Votre compte reste actif 14 jours… [Mettre à jour ma carte] »).

### 12.3 E-24 — Downgrade / résiliation

**Écran 1 :** titre « Résilier le renouvellement ? » → « Votre abonnement reste actif jusqu'au 14 mai 2028. Ensuite, votre compte passera en gratuit. » → **encart d'honnêteté** (fond `#F5F6F2`, bordure) reprenant mot pour mot le texte du parcours (« En gratuit : 3 parcelles… **Rien n'est supprimé.** … ») → bouton **destructif M « Confirmer la résiliation »** + bouton secondaire M « Garder mon abonnement ». **Après** confirmation : écran de confirmation (« C'est noté. Votre abonnement reste actif jusqu'au 14 mai 2028 — aucun prélèvement n'aura lieu. Vous pouvez changer d'avis jusqu'à cette date en un clic. ») portant la question facultative « Pourquoi partez-vous ? » (4 radio-cartes + « Passer ») — jamais en barrière avant la confirmation.

**Écran de choix des 3 parcelles** (à l'approche de l'échéance, depuis l'e-mail J-15) : liste des parcelles avec cases, compteur « 3 sur 3 sélectionnées », note : « Sans choix de votre part, nous garderons les 3 plus utilisées cette campagne. » Bouton « Confirmer mon choix ».

### 12.4 E-25 — Export intégral des données

**Layout :** titre « Exporter toutes mes données » → corps : texte exact du parcours (« Téléchargez l'intégralité de vos données : exploitation, parcelles, utilisateurs, tous les traitements de toutes les campagnes (y compris celles non consultables en formule gratuite), historique des modifications. ») → formats en deux lignes informatives : **JSON** « complet, format ouvert documenté » / **CSV** « un fichier par table, lisible dans Excel » (les deux sont toujours inclus dans l'archive .zip : pas de choix à faire) → **garde-fou saisies locales** le cas échéant (encart `#FBEED7`, texte exact : « 3 traitements sur ce téléphone n'ont pas encore été envoyés… [Envoyer maintenant] ») → bouton primaire « Générer mon archive » → état : « Génération en cours — si elle dépasse quelques secondes, le lien de téléchargement vous sera envoyé par e-mail. »

**Hors ligne :** génération serveur → blocage réseau § 9.1 (avec la formulation « L'export intégral nécessite une connexion internet. »).

### 12.5 E-26 — Suppression du compte (RGPD)

**Écran 1 — information loyale :** titre en encre (pas en rouge — l'alarmisme visuel est réservé à l'acte, pas à l'information) « Supprimer définitivement votre compte » → corps : texte intégral du parcours, y compris l'avertissement réglementaire en encart `#FBEED7` avec `alert-triangle` (« **Attention : la réglementation vous impose de conserver votre registre phytosanitaire**… téléchargez d'abord vos données. ») → mention abonnement actif le cas échéant → **bouton secondaire L « Télécharger mes données d'abord (recommandé) »** (→ E-25) placé **au-dessus** du bouton tertiaire « Continuer la suppression ».
**Écran 2 — confirmation forte :** garde-fou saisies non envoyées (bloquant, texte exact « …[Les envoyer d'abord] [Supprimer quand même] ») → champ « Tapez SUPPRIMER pour confirmer » (comparaison insensible à la casse) → champ mot de passe → **bouton destructif L « Supprimer mon compte »** (désactivé tant que les deux champs ne sont pas valides, avec la raison affichée) → confirmation : « Un e-mail de confirmation finale vient de vous être envoyé — la suppression sera effective quand vous aurez cliqué sur ce lien (valable 24 h). »
**Hors ligne :** blocage réseau § 9.1.

---

## 13. Transversaux — E-36, E-37

### 13.1 E-36 — États vides

Tous utilisent le composant § 3.11. Contenus normatifs :

| Contexte | Icône | Titre | Phrase | Action |
|---|---|---|---|---|
| Registre sans traitement (E-08) | `file-text` | « Votre registre est prêt. » | « Saisissez votre premier traitement — 30 secondes chrono. » | « + Nouveau traitement » |
| Filtres sans résultat (E-15) | `search` | « Aucun traitement ne correspond. » | « Élargissez la période ou retirez un filtre. » | « Effacer les filtres » (secondaire) |
| Une seule parcelle (E-33) | `map-pin` | « Une parcelle, c'est un début. » | « Ajoutez les suivantes maintenant ou au fil de la saison. » | « + Ajouter une parcelle » |
| File d'envoi vide (E-13) | `check` | « Tout est envoyé. » | « Vos saisies sont à l'abri sur nos serveurs. » | — |
| Aucune facture (E-23, gratuit) | `file-text` | « Aucune facture pour l'instant. » | « Les factures apparaîtront ici si vous passez au Standard. » | — |
| Blog sans résultat de filtre (E-31) | `search` | « Aucun article dans cette catégorie. » | — | « Tous les articles » |

Un état vide n'est jamais une impasse : au plus un écran sur lequel il manque un bouton d'action (file vide, factures), parce qu'il n'y a rien à faire — et c'est dit.

### 13.2 E-37 — Pages d'erreur

| Cas | Surface | Contenu |
|---|---|---|
| **404** | Site public + app | Icône `map-pin` barrée 32 px, « Cette page n'existe pas. » + « L'adresse est peut-être mal orthographiée, ou la page a été déplacée. » + boutons « Retour à l'accueil » (primaire) et, sur le site, liens vers Tarifs et Blog. Jamais d'humour forcé, jamais d'anglais. |
| **500 / serveur** | Site public | « Notre serveur ne répond pas. Ce n'est pas de votre faute — réessayez dans une minute. Si le problème persiste, écrivez-nous à contact@pulvo.fr. [Réessayer] » Page statique servie sans dépendance applicative. |
| **Erreur applicative inattendue** (app) | App | Écran de secours : icône `alert-circle` 32 px `#B3261E`, « Pulvo a rencontré un problème. **Vos saisies enregistrées sont en sécurité sur ce téléphone.** » + « [Relancer l'application] » + 13 px « Si cela se reproduit : contact@pulvo.fr ». La phrase sur la sécurité des données est obligatoire : sur un registre légal, la peur n° 1 est la perte. |
| **Mise à jour de la PWA disponible** | App | Jamais de blocage : toast discret « Une nouvelle version est prête. [Actualiser] » — appliquée au prochain démarrage sinon. |

---

## 14. Accessibilité

### 14.1 Règles générales (toutes conformes WCAG 2.1 AA minimum)

1. **Contrastes** : texte ≥ 4,5:1, grands textes et composants ≥ 3:1 — toutes les combinaisons de la palette sont vérifiées (§ 14.2). Aucun texte porteur d'information sous 4,5:1, placeholders compris.
2. **Cibles tactiles** ≥ 48 × 48 px partout (§ 2.8), espacement ≥ 8 px.
3. **Focus visible** : anneau universel § 2.4 sur tout élément interactif, ordre de tabulation = ordre visuel, aucun piège clavier (hors modales, où le piège est volontaire et réversible).
4. **Formulaires** : label visible et associé (`for`/`id`), erreurs reliées par `aria-describedby` et annoncées en `aria-live="polite"`, autocomplétion HTML (`email`, `new-password`, `current-password`).
5. **Couleur jamais seule** : chaque état combine couleur + icône + texte (badges § 3.5, erreurs § 3.2).
6. **Structure** : `lang="fr"`, un `h1` par page, hiérarchie de titres sans saut, points de repère (`header`, `main`, `nav`, `footer`), fil d'Ariane balisé.
7. **Dynamique** : bandeaux d'état en `role="status"`, erreurs en `role="alert"`, toasts non essentiels à l'accomplissement d'une tâche.
8. **Mouvement** : `prefers-reduced-motion` respecté (§ 2.7) ; aucune information portée uniquement par une animation.
9. **Zoom texte 200 %** sans perte de contenu ni de fonction (layouts fluides, aucune hauteur fixe sur du texte).
10. **Vidéo** (E-01) : sous-titrée, jamais de son automatique, contrôles natifs accessibles.

### 14.2 Combinaisons de contraste vérifiées (calcul WCAG 2.1)

| Combinaison | Ratio | Exigence | Statut |
|---|---|---|---|
| Encre `#1C2420` / blanc | 15,88:1 | 4,5:1 | AAA |
| Encre `#1C2420` / fond page `#F5F6F2` | 14,63:1 | 4,5:1 | AAA |
| Encre secondaire `#44514A` / blanc | 8,33:1 | 4,5:1 | AAA |
| Encre secondaire `#44514A` / fond page | 7,67:1 | 4,5:1 | AAA |
| Placeholder `#5C6862` / blanc | 5,81:1 | 4,5:1 | AA |
| Blanc / vert primaire `#175E33` (bouton) | 7,82:1 | 4,5:1 | AAA |
| Blanc / vert hover `#124C29` | 10,04:1 | 4,5:1 | AAA |
| Vert `#175E33` en texte / blanc et fond page | 7,82 · 7,20:1 | 4,5:1 | AAA |
| Vert `#175E33` / teinte `#E4F0E7` | 6,67:1 | 4,5:1 | AA+ |
| Cuivre `#8C4A0F` / blanc | 6,77:1 | 4,5:1 | AA+ |
| Texte ambre `#7A4A08` / fond `#FBEED7` (badge sync) | 6,52:1 | 4,5:1 | AA+ |
| Pastille ambre `#C2650A` / blanc (composant) | 4,07:1 | 3:1 | AA |
| Rouge `#B3261E` / blanc (texte et bouton, deux sens) | 6,54:1 | 4,5:1 | AA+ |
| Texte erreur `#8C1D18` / fond `#FBEBEA` | 7,89:1 | 4,5:1 | AAA |
| Texte succès `#0F5B2B` / fond `#E3F3E8` | 7,15:1 | 4,5:1 | AAA |
| Vert succès `#15803D` / blanc | 5,02:1 | 4,5:1 | AA |
| Texte info `#17457F` / fond `#E7EEF9` | 8,20:1 | 4,5:1 | AAA |
| Bleu info `#1E5AA8` / blanc | 6,81:1 | 4,5:1 | AA+ |
| Pastille bleue `#2F6FD0` / blanc (composant) | 4,88:1 | 3:1 | AA |
| Blanc / bandeau offline `#232A25` | 14,69:1 | 4,5:1 | AAA |
| Icône `#F2B24C` / bandeau offline | 7,87:1 | 3:1 | AA+ |
| Bordure interactive `#767E76` / blanc (composant) | 4,19:1 | 3:1 | AA |
| Encre / fond ambre `#FBEED7` | 13,85:1 | 4,5:1 | AAA |
| Texte atténué `#A8B3AA` / footer sombre `#1C2420` | 7,33:1 | 4,5:1 | AAA |

La bordure décorative `#CBD2CB` (1,54:1) est assumée non conforme au 3:1 car **non porteuse d'information** : toute bordure signifiante (champs, contrôles) utilise `#767E76`.

### 14.3 Vérifications imposées avant livraison

Audit automatique (axe-core ou équivalent) sans violation sur chaque gabarit ; parcours complet E-02 → E-09 au clavier seul ; parcours E-08 → E-09 → enregistrement avec lecteur d'écran mobile (TalkBack — l'Android d'entrée de gamme est le terminal de référence) ; test physique plein soleil + gants fins sur les écrans E-08, E-09, E-10, E-11 avant lancement (critère R7 du concept).

---

## 15. Checklist d'implémentation (phase développement)

1. Implémenter les jetons (§ 1.2, § 2) avant tout composant ; nommer par rôle, pas par valeur.
2. Construire les composants § 3 de manière isolée avec tous leurs états (repos, hover, focus, actif, désactivé, chargement, erreur) — aucun état « à faire plus tard ».
3. Monter les écrans dans l'ordre des parcours : cœur app (E-08 → E-11) d'abord, offline (E-12 → E-14) en même temps que la couche de données locale, export, upgrade, compte, site public.
4. Chaque libellé entre guillemets de ce document et de `03-parcours-utilisateurs.md` est définitif ; tout écart est une régression de spec.
5. Aucun écran de l'app ne doit dépendre du réseau hors E-02, E-19/E-20, invitation, E-25 (génération serveur) et E-26 — vérifié en mode avion sur chaque écran avant recette.

---

*Document précédent : `05-stack.md`. Document suivant : `07-plan-de-developpement.md`.*
