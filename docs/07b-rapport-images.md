# Pulvo — Rapport de tri, nommage et déclinaison des images

> **Document 07b — Suite opérationnelle de `07-images.md`.**
> Rédigé automatiquement à partir des 39 images déposées en vrac dans `/images` (noms UUID, générées par le fondateur). Traitement Python/Pillow, aucune régénération IA effectuée. Sources originales laissées intactes dans `/images`. Livrables déposés dans `/assets/images` (53 fichiers).

---

## 1. Résumé

| | |
|---|---|
| Images sources fournies | 39 (PNG, en vrac, noms UUID) |
| Images retenues et placées | 34 sources → **53 fichiers** produits dans `/assets/images` (dont variantes de tailles) |
| Images sources non retenues | 5 (voir §4) |
| Identifiants du plan couverts | **53 / 54** |
| Manquant | 1 — `blog-17-registre-bio.webp` (priorité P3, aucune photo du lot ne correspond au sujet « agriculture biologique / enherbement ») |
| P1 manquants nécessitant Pexels | **Aucun** — tous les identifiants P1 sont couverts par le lot fourni |
| Téléchargements Pexels | Aucun (non nécessaire, voir ci-dessus) |
| Logo | Direction 1 « goutte-feuille » retenue parmi les explorations fournies (voir §5) — **vectorisation manuelle encore à faire**, voir points d'attention §7 |

---

## 2. Tableau d'appariement — photos et illustrations

Format cible et priorité repris de `07-images.md` §9. Poids mesuré après compression WebP.

| Fichier source (UUID) | Identifiant final | Dimensions | Poids | Prio |
|---|---|---|---|---|
| `a0cc023e-0178-4588-adc0-ac0fbfb6b166.png` | `hero-landing.webp` | 1600×900 | 73.4 Ko | P1 |
| `beaefd30-a9ce-46d1-996b-98a04bbb7ad5.png` | `pilier-obligation-2027.webp` | 1600×900 | 73.9 Ko | P1 |
| `2e2463a7-faf5-4188-b465-5a0a78f476e5.png` | `pilier-modele-excel.webp` | 1600×900 | 55.8 Ko | P1 |
| `15b95c43-f5d0-4651-b0bd-6c7e5a1845c9.png` | `pilier-logiciel-comparatif.webp` | 1600×900 | 78.4 Ko | P1 |
| `876964e3-e05e-4a89-a5cb-0fe8ca1967c8.png` | `pilier-viticulture.webp` | 1600×900 | 76.1 Ko | P2 |
| `e4163fdc-8711-4eba-878f-033c92987869.png` | `pilier-controle-sanctions.webp` | 1600×900 | 73.1 Ko | P2 |
| `613a6ce7-af9b-48db-86d1-c8353f8d6a75.png` | `blog-01-excel-conforme.webp` | 1200×675 | 40.0 Ko | P1 |
| `11cb79cf-70e2-4eaf-b8b9-a182ec17c175.png` | `blog-02-fin-registre-papier.webp` | 1200×675 | 32.5 Ko | P1 |
| `f8509656-4750-4c69-bcd2-18065e90bb6b.png` | `blog-03-mentions-obligatoires.webp` | 1200×675 | 22.0 Ko | P1 |
| `ffadd9eb-4f66-4ab0-8943-8761cf9f27fb.png` | `blog-04-exemple-registre-vigne.webp` | 1200×675 | 43.7 Ko | P1 |
| `a7ec6987-3c76-4dd9-b42b-7155e00edcb2.png` | `blog-05-amende-sanctions.webp` | 1200×675 | 43.1 Ko | P1 |
| `04f68c85-288b-4a94-b45f-c535d1595ca3.png` | `blog-06-application-hors-ligne.webp` | 1200×675 | 49.7 Ko | P1 |
| `87e5c00b-1848-4489-96a1-2285628e0450.png` | `blog-07-periode-transitoire.webp` | 1200×675 | 39.9 Ko | P2 |
| `40dea705-78bc-4909-b589-48c1dc3f76df.png` | `blog-08-controle-pac.webp` | 1200×675 | 66.0 Ko | P2 |
| `b2b7f05c-52b4-4eac-ab98-4e9d9dd978e8.png` | `blog-09-comparatif-outils.webp` | 1200×675 | 63.0 Ko | P2 |
| `84e722d1-939e-478c-a015-f1e906717061.png` | `blog-10-cec-cognac.webp` | 1200×675 | 69.0 Ko | P2 |
| `05985a55-9ff7-4932-a570-61d4485e68cc.png` | `blog-11-delai-rentree.webp` | 1200×675 | 61.5 Ko | P2 |
| `99c90747-2c31-4e86-8be2-6bb52365f10a.png` | `blog-12-dar-delai-avant-recolte.webp` | 1200×675 | 52.8 Ko | P2 |
| `4d5c6cec-867b-4248-abe3-b4376c9ba6c4.png` | `blog-13-salarie-registre.webp` | 1200×675 | 45.5 Ko | P2 |
| `f2f13f91-10c8-4f0a-acd9-b0a654dab3e1.png` | `blog-14-prix-logiciel.webp` | 1200×675 | 39.7 Ko | P2 |
| `8cc473d5-ec11-4cd4-a806-96e6a720b235.png` | `blog-15-calcul-ift.webp` | 1200×675 | 65.3 Ko | P3 |
| `4407d827-934f-4dfb-a590-f16570d62270.png` | `blog-16-ephy-verifier-amm.webp` | 1200×675 | 30.3 Ko | P3 |
| — | `blog-17-registre-bio.webp` | — | **MANQUANT** | P3 |
| `b791d231-f929-404d-b6a7-7b0edf1bfb5f.png` | `blog-18-eta-prestataire.webp` | 1200×675 | 64.8 Ko | P3 |
| `bcbaf055-23e0-4df7-92fc-4960aaa0c01b.png` | `avatar-placeholder-1.webp` | 400×400 | 15.9 Ko | P3 |
| `90682a47-3148-4346-861b-51517626fea7.png` | `avatar-placeholder-2.webp` | 400×400 | 9.6 Ko | P3 |
| `59d5f303-e114-4046-8a93-acb242ab3d95.png` | `avatar-placeholder-3.webp` | 400×400 | 11.3 Ko | P3 |
| `4f563800-9eb1-4d70-8f70-c242bb11d40c.png` | `feature-saisie-30s.webp` | 800×600 | 12.2 Ko | P1 |
| `535f3aff-aa51-4599-9c15-7424ae5540e0.png` | `feature-offline.webp` | 800×600 | 9.0 Ko | P1 |
| `a755d505-9643-449b-bc90-1f784111d621.png` | `feature-export-conforme.webp` | 800×600 | 10.4 Ko | P1 |
| `ad1b498c-9ccd-4cab-81b3-62add9763c03.png` | `feature-ephy.webp` | 800×600 | 15.0 Ko | P2 |
| `fe98f775-762d-4a44-8e83-13db1fd4ed6d.png` | `feature-multi-parcelles.webp` | 800×600 | 14.5 Ko | P2 |
| `82382c39-736a-452a-8d04-bca8f35efeeb.png` | `feature-multi-utilisateur.webp` | 800×600 | 10.4 Ko | P2 |
| `7d9b981f-9155-4a96-a226-892eda568357.png` | `feature-export-donnees.webp` | 800×600 | 13.6 Ko | P2 |

Tous les fichiers respectent les budgets de poids de `07-images.md` §0.3 (héros ≤90 Ko, pilier ≤80 Ko, blog ≤70 Ko, feature ≤25 Ko, avatar léger).

**Recadrage** : centré par défaut, en préservant le sujet (pas de déformation — `Image.LANCZOS` après crop à l'aspect ratio cible).

**Retouche qualité** : trois photos montraient un écran d'ordinateur/téléphone au texte trop net (contraire à la règle « aucun texte lisible » de `07-images.md` §0.4) : `2e2463a7` (→ pilier-modele-excel), `613a6ce7` (→ blog-01), `b2b7f05c` (→ blog-09, écran laptop + téléphone). Un flou gaussien à bord adouci a été appliqué sur la zone d'écran uniquement, sans toucher au reste de la photo.

---

## 3. Logo, favicon et icônes PWA

### 3.1 Logo — direction retenue

Le fondateur avait généré 4 explorations de logo (§2 de `07-images.md` : 3 directions officielles + 1 variante). La direction **« goutte-feuille »** (`711769c2-9880-4f60-87a7-d73e01654461.png`) a été retenue : c'est la plus propre, la plus proche du prompt d'exploration Direction 1, et la plus polyvalente.

Déclinaisons produites dans `/assets/images` :

| Fichier | Contenu | Dimensions |
|---|---|---|
| `logo-pulvo-icone.svg` | Icône seule, vert `#175E33`, fond transparent | grille 24×24 |
| `favicon.svg` | Icône seule (identique à icone), fond transparent | grille 24×24 |
| `logo-pulvo-horizontal.svg` | Icône + mot-symbole « Pulvo », vert `#175E33` | ~635×240 |
| `logo-pulvo-mono-noir.svg` | Icône + mot-symbole, encre `#1C2420` | ~635×240 |
| `logo-pulvo-blanc.svg` | Icône + mot-symbole, blanc, fond transparent | ~635×240 |

### 3.2 Favicon et icônes PWA (raster, dérivées de l'icône « pleine »)

| Fichier | Dimensions | Poids |
|---|---|---|
| `favicon-32.png` | 32×32 | 1.1 Ko |
| `favicon-16.png` | 16×16 | 0.5 Ko |
| `apple-touch-icon.png` | 180×180, fond `#175E33`, motif blanc ~72 % | 8.0 Ko |
| `icon-192.png` | 192×192, fond `#175E33` | 7.7 Ko |
| `icon-512.png` | 512×512, fond `#175E33` | 21.6 Ko |
| `icon-maskable-192.png` | 192×192, motif dans zone sûre ~80 % | 6.7 Ko |
| `icon-maskable-512.png` | 512×512, motif dans zone sûre ~80 % | 19.2 Ko |
| `email-logo.png` | 423×160 (lockup complet, transparent) | 12.7 Ko |

`email-logo.png` : la boîte nominale 360×80 (@2x 720×160) n'est pas le ratio naturel du lockup icône+texte ; le fichier livré fait 423×160 (haute résolution) — à afficher avec une largeur CSS fixe (`width: 180px` ou équivalent) dans le gabarit d'e-mail plutôt qu'à ses dimensions natives.

---

## 4. Images non retenues

| Fichier UUID | Contenu | Raison |
|---|---|---|
| `bb8a5b33-2f3c-447a-85a3-fb5a5753147b.png` | Vendanges, cagette de raisins, plusieurs personnes | Belle photo mais aucun identifiant du plan ne correspond aux vendanges ; gardée en réserve pour un usage futur (ex. article blog non prévu) |
| `8723a5d1-79a6-4e23-985c-55a076907aed.png` | Logo alternatif — flèche/« K » dans carré arrondi | Ne correspond à aucune des 3 directions officielles du plan (§2) |
| `a7b474ec-a370-45e4-97f0-d096ceb8b9f0.png` | Logo alternatif — Direction 2 « rangs cochés » | Exploration valable mais non retenue au profit de la Direction 1 |
| `c6736513-e420-498b-be79-66669b56ef49.png` | Logo alternatif — variante rangs/coche (barres épaisses) | Idem, non retenue |
| `ff55dec6-bf64-42f8-add9-4337ceca9247.png` | Illustration trait « poste de dev » (cloud/gear/code/laptop) | Ne correspond à aucune des 7 features du plan §4.2 (les 7 identifiants `feature-*` sont déjà couverts par 7 autres illustrations) |

Ces 5 fichiers restent dans `/images` (non copiés dans `/assets/images`), disponibles si un usage futur apparaît.

---

## 5. Images manquantes

| Identifiant | Priorité | Statut |
|---|---|---|
| `blog-17-registre-bio.webp` | P3 (hiver-printemps 2027) | Aucune photo du lot ne montre un enherbement/couvert végétal en vigne bio (sujet spécifique de l'article 17). À générer ou photographier plus tard — pas d'urgence, priorité P3. |

Aucun identifiant **P1** n'est manquant : aucune recherche Pexels n'a donc été nécessaire (le mandat ne l'autorisait que pour combler un manque P1).

---

## 6. Og:images composées

Bien que `07-images.md` §7 prévoie une composition manuelle (Figma/Canva), les 7 og:images ont été **composées automatiquement** par script (photo recadrée 1200×630 + voile vert `#175E33` ~72 % sur la partie gauche avec transition adoucie + titre en gras blanc + logo blanc en bas à gauche), pour livrer une version fonctionnelle immédiatement utilisable.

| Fichier | Poids |
|---|---|
| `og-default.png` | 767.0 Ko |
| `og-tarifs.png` | 762.8 Ko |
| `og-pilier-obligation-2027.png` | 931.1 Ko |
| `og-pilier-modele-excel.png` | 658.0 Ko |
| `og-pilier-logiciel.png` | 818.6 Ko |
| `og-pilier-viticulture.png` | 860.7 Ko |
| `og-pilier-controle.png` | 1080.1 Ko |

Poids plus élevé que les autres familles (PNG photographique non compressé avec perte) : `07-images.md` n'impose pas de budget de poids pour les og:images (elles ne sont chargées que par les robots de réseaux sociaux, pas par les visiteurs du site), donc pas de contrainte violée — mais si le poids doit baisser, les réexporter en JPEG qualité 85 comme le document le permet explicitement (§7).

---

## 7. Points d'attention pour le fondateur

1. **Logo — vectorisation manuelle requise.** Les 4 fichiers `logo-pulvo-*.svg` et `favicon.svg` livrés sont des **conteneurs SVG qui embarquent le PNG source en raster** (via `<image>` base64), pas une géométrie vectorielle éditable. Pillow ne peut pas vectoriser une image matricielle. Le rendu est net à l'écran mais **ne redimensionnera pas parfaitement à l'infini** ni ne s'éditera dans Illustrator/Figma sans retracer les tracés. Il reste recommandé de redessiner le tracé à la main (la description vectorielle est donnée dans `07-images.md` §2.1) puis de remplacer ces 5 fichiers par de vrais SVG à chemins.
2. **Lisibilité du favicon 16 px.** Testé visuellement : à 16×16 réels, les fines nervures internes de la goutte-feuille perdent en netteté (halo/bouillie de pixels). C'est la limite structurelle notée par le plan lui-même (« c'est le test de vérité du logo », §3). Une version simplifiée (moins de détails internes, traits plus épais) sera nécessaire pour un favicon 16 px vraiment net — à traiter lors de la vectorisation manuelle du point 1.
3. **Icônes PWA « pleines ».** Le plan demande une version « pleine » du logo (fond `#175E33`, motif blanc) pour les favicons/icônes, mais seule la version *trait* (outline) était disponible dans les PNG fournis. Les icônes ont donc été produites en traçant le contour blanc de l'icône sur fond vert plein — visuellement propre, mais ce n'est pas la même construction qu'un pictogramme « rempli » tel que décrit dans la description vectorielle (§2.1, variante remplie avec nervures évidées). À revoir à la vectorisation.
4. **Police de substitution.** Archivo Bold n'étant pas installée sur la machine de traitement, **Arial Bold** a été utilisée pour tous les textes composés (mot-symbole « Pulvo » dans les lockups, titres des og:images). À remplacer par Archivo Bold lors de l'intégration finale en Figma/CSS.
5. **Og:images — texte composé automatiquement.** Les 7 og:images ont un rendu fonctionnel correct mais restent une composition automatisée (alignement, taille de texte fixes) ; une repasse à la main en Figma reste conseillée pour un rendu définitif soigné, notamment pour bien caler la césure des titres longs (ex. « Contrôle phyto : déroulé, sanctions, checklist » sur 3 lignes).
6. **`blog-17-registre-bio.webp` manquant** (P3, voir §5) — à couvrir avant hiver-printemps 2027, pas de photo appropriée dans le lot fourni.
7. **Dossier `/images` intact.** Les 39 fichiers sources originaux n'ont pas été modifiés ni déplacés ; seules des copies retraitées ont été écrites dans `/assets/images`.

---

## 8. Contre-vérification du 17/07/2026

Contre-vérification visuelle exhaustive (une par une, à l'œil) des 53 images livrées dans `/assets/images` face au sujet attendu par `07-images.md`, plus relecture des 39 sources UUID de `/images`. Icônes et favicons également contrôlés.

### 8.1 Erreur trouvée et corrigée

**`pilier-controle-sanctions.webp` contenait la mauvaise photo.** Le fichier livré montrait en réalité une rangée de vigne enherbée avec fleurs sauvages et feuillage à reflet bleu-cuivré (traitement bouillie bordelaise) — c'est le sujet de l'article 17 « Registre phyto et agriculture biologique », pas celui de la page pilier P5 (« hands exchanging a document binder over the tailgate of a utility vehicle », mood administratif). Vérification faite : la source `e4163fdc-8711-4eba-878f-033c92987869.png` correspond au prompt de `blog-17-registre-bio.webp`, prompt jusque-là marqué comme non couvert dans ce rapport (§5).

En creusant plus loin, la photo qui correspond réellement au sujet « contrôle / sanctions » existait bien dans le lot fourni, mais avait été classée par erreur comme une **exploration de logo non retenue** dans le tableau §4 du rapport initial (`c6736513-e420-498b-be79-66669b56ef49.png`, décrite à tort comme « Logo alternatif — variante rangs/coche »). C'est en fait une photo documentaire : deux paires de mains échangeant un classeur/registre par-dessus le hayon d'une camionnette utilitaire dans une cour de ferme — exactement le sujet prévu pour `pilier-controle-sanctions.webp`.

Ces deux erreurs se compensaient exactement : une interversion, pas deux problèmes séparés.

**Corrections appliquées :**

| Fichier | Problème constaté | Source de remplacement | Résultat |
|---|---|---|---|
| `pilier-controle-sanctions.webp` | Contenait la photo d'une vigne enherbée bio (sujet de l'article 17), pas la scène administrative attendue | `c6736513-e420-498b-be79-66669b56ef49.png` (mains échangeant un classeur sur un hayon) recadrée 1600×900 | Remplacé, 72.4 Ko |
| `blog-17-registre-bio.webp` | Manquant (signalé à tort comme « aucune photo appropriée dans le lot ») | `e4163fdc-8711-4eba-878f-033c92987869.png` (rang de vigne enherbé, fleurs sauvages, feuillage à reflet cuivré) recadrée 1200×675 | Créé, 65.1 Ko — le fichier manquant identifié en §5 est maintenant livré, 54/54 identifiants couverts |
| `og-pilier-controle.png` | Composée avec l'ancien fond erroné (vigne enherbée) | Recomposée avec le nouveau fond `pilier-controle-sanctions.webp` corrigé, même gabarit (voile vert 72 %, titre Arial Bold blanc, logo blanc bas-gauche repris du pictogramme `icon-192.png`) | Remplacé, 647 Ko |

Les trois fichiers ont été mis à jour à l'identique dans `/app/static/images` (copies conformes, vérifiées par hash MD5). Le dossier `/images` (sources UUID) n'a pas été modifié.

### 8.2 Reste du lot : conforme

Les 51 autres fichiers (18 blog restants, 5 piliers restants, hero, 7 features, 3 avatars, logo + déclinaisons, favicons/icônes PWA, og-images restantes) ont été regardés un par un et correspondent tous à leur sujet attendu — aucune autre interversion, doublon ou recadrage raté constaté. Cohérence de série blog (registre A photographique) respectée sur les 18 images. Aucune illustration au trait égarée parmi les photos, et inversement.

### 8.3 Icônes et favicons

`favicon-16.png`, `favicon-32.png`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png` dérivent bien tous du même pictogramme goutte-feuille (motif blanc sur fond `#175E33` plein pour les PNG, trait vert sur transparent pour les SVG) — cohérence confirmée visuellement à toutes les tailles. Les copies dans `/app/static` sont identiques (hash MD5) à celles de `/assets/images`. Aucune correction nécessaire ici.

---

*Document généré à partir de `07-images.md` v1.0. Traitement : Python 3.12 + Pillow 12.2.0, scripts jetables (non conservés dans le repo). Section 8 ajoutée le 17/07/2026 lors d'une contre-vérification indépendante.*
