# Pulvo — Plan des images et prompts de génération

> **Document 07 — Inventaire complet des images du site et de l'application, prompts de génération prêts à l'emploi, conventions de dépôt.**
> Version 1.0 — 16 juillet 2026. S'appuie sur `06-design.md` (direction artistique, écrans E-01 à E-37), `02-seo.md` (pages piliers, 18 articles de blog) et `01-concept.md` (positionnement, personas).
> **À l'intention du fondateur** : vous générez chaque image avec un outil d'IA générative (Midjourney, Flux, Ideogram, DALL·E…), vous la recadrez et compressez aux dimensions indiquées, puis vous la déposez dans `/assets/images` sous l'identifiant exact convenu ci-dessous. Les prompts sont en anglais (meilleurs résultats), tout le reste est en français.

---

## 0. Mode d'emploi

1. **Copier-coller le prompt tel quel.** Chaque prompt est autonome : il contient le style, la scène et les exclusions. Ne pas raccourcir la partie style — c'est elle qui garantit la cohérence de série.
2. **Générer en plus grand que la cible** (au moins 1,5×), puis recadrer et exporter aux dimensions exactes. Exporter en **WebP qualité 80** pour les photos et illustrations, **PNG** pour les og:images et icônes à transparence, **SVG** pour le logo (refonte manuelle recommandée, voir § 2).
3. **Budget de poids** : la landing doit rester **sous 300 Ko hors vidéo** (`06-design.md` § 5.1). Cible indicative : héros ≤ 90 Ko, image de blog ≤ 70 Ko, illustration de feature ≤ 25 Ko.
4. **Aucun texte lisible dans les images générées.** Les générateurs produisent du charabia typographique : tout écran de téléphone, étiquette ou document visible doit être flou ou de dos. Le texte (titres des og:images, légendes) s'ajoute ensuite à la main (Figma, Canva…).
5. **Vérification systématique avant dépôt** : pas de logo de marque réelle (tracteur, téléphone, bidon), pas de visage reconnaissable présenté comme un vrai client, pas de main à six doigts, pas d'incohérence agricole flagrante (vigne palissée à l'envers, pulvérisateur fantaisiste). En cas de doute sur le matériel, cadrer plus serré.

---

## 1. Direction artistique des images

Deux registres, et seulement deux, sur tout le site. Ils partagent la palette du design system : vert profond `#175E33`, encre `#1C2420`, blanc cassé `#F5F6F2`, accent cuivre `#8C4A0F`.

### 1.1 Registre A — Photographie documentaire (site public uniquement)

Conforme au principe « photos réelles… uniquement sur le site public » (`06-design.md` § 1.1). Les photos générées doivent être **indiscernables d'un reportage** : lumière naturelle, gestes vrais, matériel crédible, jamais de mise en scène « stock photo souriante ».

- **Sujet** : vignes charentaises (Ugni blanc, rangs palissés, coteaux doux de Grande Champagne), tracteur et pulvérisateur, mains d'agriculteur (45-60 ans, gantées ou marquées par le travail), smartphone Android sobre utilisé au travail, hangar, cour de ferme, bureau de cuisine.
- **Lumière** : dorée de début de matinée ou de fin de journée, ou ciel voilé lumineux. Jamais de midi écrasé, jamais de HDR saturé.
- **Colorimétrie** : verts profonds et feuillages désaturés, terres et bois chauds (écho du cuivre), ciels blanc cassé. Contraste doux, grain photographique léger.
- **Cadrage** : 35 mm, profondeur de champ courte, sujets souvent de dos ou cadrés aux mains (évite les visages générés douteux et les questions de droit à l'image).

**Bloc de style photo** (inclus dans chaque prompt du registre A) :

```text
Documentary editorial photograph, vineyard region of Charente, France. Natural light (early morning golden hour or bright overcast), muted color palette of deep greens, warm earth and copper tones, off-white sky. Shot on a 35mm lens, shallow depth of field, subtle film grain, authentic and unposed, working-hands realism, no faces in sharp focus. No text, no watermark, no visible brand or logo, no oversaturation, no HDR look.
```

### 1.2 Registre B — Illustration au trait (features, e-mails, appoint)

Prolonge l'iconographie Lucide (trait 2 px, terminaisons rondes, jamais de version pleine — `06-design.md` § 1.4). Sert aux illustrations de features et aux rares visuels d'appoint. **Jamais dans l'application** (l'app est 100 % typographique et iconographique).

**Bloc de style illustration** (inclus dans chaque prompt du registre B) :

```text
Minimal flat line illustration, clean consistent 2px rounded strokes in deep green #175E33 on an off-white background #F5F6F2, one single copper accent color #8C4A0F used sparingly, generous negative space, calm geometric composition in the style of a modern technical pictogram set, matching the Lucide icon family. No gradients, no 3D, no shadows, no characters with faces, no text, no watermark.
```

### 1.3 Ce qu'on ne génère PAS (rappels de la spec design)

| Besoin visuel | Pourquoi aucune image générée |
|---|---|
| Sections de `/fonctionnalites` (E-30) et « Comment ça marche » (E-01, section 6) | La spec exige des **captures d'écran réelles de l'app** dans un cadre de téléphone sobre — à produire depuis le produit fini, jamais par IA. |
| Écran 404 / erreurs (E-37) | Composition d'icônes Lucide (`map-pin` barrée, `alert-circle`) définie dans la spec. |
| Mur des 3 parcelles (E-18) | Illustration = 3 pastilles `map-pin` vertes + 1 grise, à faire en code. |
| États vides (E-36), badges, bandeaux | Icônes Lucide, définies écran par écran. |
| Tutoriel d'installation iOS (E-07) | 2 captures d'écran réelles annotées, pas des images génératives. |

---

## 2. Logo

Le logo est la **seule icône propriétaire** du projet (`06-design.md` § 1.4). Recommandation forte : utiliser les prompts ci-dessous pour **explorer**, puis redessiner la direction retenue **manuellement en SVG** (les descriptions vectorielles sont fournies pour cela). Un logo IA livré tel quel est rarement propre en petit (favicon 16 px).

**Cahier des charges commun** : monochrome d'abord (vert `#175E33` sur blanc, et blanc sur vert), lisible à 16 px, aucun dégradé, aucune finesse de trait sous l'équivalent 2 px, sérieux agricole — pas de mascotte, pas de « tech gadget ». Le mot-symbole utilise **Archivo Bold**, « Pulvo » en bas de casse avec majuscule initiale.

### 2.1 Direction 1 — « La goutte-feuille »

Une goutte de pulvérisation qui est aussi une feuille de vigne stylisée : le produit et la plante en un seul signe. La plus polyvalente (toutes cultures).

**Prompt d'exploration :**

```text
Minimalist vector logo mark for "Pulvo", a French agricultural spray-record app. A single geometric droplet shape that doubles as a stylized vine leaf: the droplet outline with one central vein splitting into two short veins, drawn with uniform thick 2px-style strokes, rounded terminals. Solid deep green #175E33 on pure white background. Flat design, no gradients, no 3D, no text, single isolated mark, extremely simple, readable at 16 pixels. Swiss-design logo style.
```

**Description vectorielle (refonte manuelle) :** une forme de goutte (pointe en haut, panse circulaire en bas) construite sur une grille 24×24 ; à l'intérieur, une nervure centrale verticale partant de la pointe, se séparant en deux nervures courtes à 45° aux deux tiers de la hauteur (évocation des nervures d'une feuille). Trait uniforme 2/24 d'épaisseur, terminaisons rondes, aucun remplissage en version trait ; une variante « pleine » (goutte remplie, nervures évidées en blanc) pour le favicon.

### 2.2 Direction 2 — « Les rangs cochés »

Trois lignes horizontales évoquant des rangs de vigne vus du coteau, dont la dernière se termine en coche (`check`) : le registre tenu, la conformité tranquille. La plus « registre », très proche du cœur de la promesse.

**Prompt d'exploration :**

```text
Minimalist vector logo mark for an agricultural record-keeping app. Three parallel horizontal lines suggesting rows of vines on a gentle slope, the bottom line bending upward at its end into a clean checkmark tick. Uniform thick rounded strokes, geometric, flat solid deep green #175E33 on white. No gradients, no 3D, no text, single isolated mark, minimal Swiss logo design, readable at very small sizes.
```

**Description vectorielle :** grille 24×24 ; trois segments horizontaux de longueur décroissante (20, 16, 12 unités) espacés de 6 unités, alignés à gauche ; le troisième segment s'infléchit à son extrémité droite en une coche montante (angle 45°, branche courte 4 unités, branche longue 7 unités). Trait 2,5/24, terminaisons et jonctions arrondies.

### 2.3 Direction 3 — « Le tampon P »

Un « P » majuscule inscrit dans un carré arrondi, dont la panse est dessinée comme un éventail de pulvérisation (trois traits rayonnants). Évoque le tampon officiel, le sceau du registre légal — la plus institutionnelle.

**Prompt d'exploration :**

```text
Minimalist vector logo monogram: capital letter "P" inside a rounded square badge, where the bowl of the P is replaced by three short radiating spray lines fanning out from the stem, like a fine mist from a sprayer nozzle. Uniform stroke weight, rounded terminals, flat solid deep green #175E33 on white, official stamp-like feel, geometric and sober. No gradients, no 3D, no extra text, single isolated mark, readable at 16 pixels.
```

**Description vectorielle :** carré arrondi 24×24 (rayon 6), trait 2 ; hampe verticale du P de (8,6) à (8,18) ; depuis le haut de la hampe, trois segments rayonnants de 6 unités à 20°, 45° et 70°, terminaisons rondes. Variante inversée : fond plein `#175E33`, tracés blancs (favicon et icônes PWA).

### 2.4 Déclinaisons à produire (direction retenue)

| Identifiant | Contenu | Dimensions / format | Usage |
|---|---|---|---|
| `logo-pulvo-horizontal.svg` | Icône + mot-symbole « Pulvo » (Archivo Bold), vert `#175E33` | SVG (boîte ~480×120) | En-tête du site public (§ 3.9), pages d'auth (E-02/E-27/E-28) |
| `logo-pulvo-icone.svg` | Icône seule, vert sur transparent | SVG (24×24 de grille) | Onboarding (E-04 à E-06), petits emplacements |
| `logo-pulvo-mono-noir.svg` | Version monochrome encre `#1C2420` | SVG | Documents, presse, PDF d'export (pied « Généré par Pulvo ») |
| `logo-pulvo-blanc.svg` | Version blanche sur transparent | SVG | Pied de page sombre `#1C2420` du site public |

---

## 3. Favicon et icônes PWA

Toutes dérivées de l'icône seule du logo (version « pleine » : fond `#175E33`, motif blanc). **Pas de génération IA ici** : export direct depuis le SVG final. Les dimensions sont normatives.

| Identifiant | Dimensions | Format | Notes |
|---|---|---|---|
| `favicon.svg` | vectoriel | SVG | Favicon moderne (navigateurs récents), motif seul, sans fond ou fond vert selon lisibilité |
| `favicon-32.png` | 32×32 | PNG | Fallback classique |
| `favicon-16.png` | 16×16 | PNG | Vérifier la lisibilité — c'est le test de vérité du logo |
| `apple-touch-icon.png` | 180×180 | PNG | Fond plein `#175E33`, motif blanc centré (72 % de la surface), coins droits (iOS arrondit) |
| `icon-192.png` | 192×192 | PNG | Manifest PWA, fond `#175E33` |
| `icon-512.png` | 512×512 | PNG | Manifest PWA, fond `#175E33` |
| `icon-maskable-192.png` | 192×192 | PNG | **Maskable** : motif dans la zone sûre centrale de 80 % (jamais rogné en cercle Android) |
| `icon-maskable-512.png` | 512×512 | PNG | Idem |

---

## 4. Site public — héros et features

### 4.1 `hero-landing.webp` — Héros / poster vidéo (E-01)

- **Emplacement** : E-01, sections 2-3 — sur desktop, visuel 5/12 à droite du héros ; sert aussi de **poster de la vidéo 90 s** (la spec § 5.1 impose « photo réelle d'une main gantée tenant un téléphone en cabine »). Un seul fichier pour les deux usages.
- **Dimensions** : 1600×900 (16:9), affiché max ~740 px de large. Poids ≤ 90 Ko.
- **Format** : WebP.

```text
Documentary editorial photograph, vineyard region of Charente, France. Inside a tractor cab at dawn: a gloved hand of a middle-aged farmer holds a simple Android smartphone, screen softly glowing but unreadable, blurred. Through the windshield, rows of Ugni blanc vines stretch across gentle hills in early morning golden light. Natural light, muted deep greens, warm earth and copper tones, off-white sky. Shot on a 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No text, no watermark, no visible brand or logo, no face in focus, no oversaturation.
```

### 4.2 Illustrations des features (registre B)

- **Emplacement** : cartes de réassurance et sections d'appoint du site public (E-01 section 4 en renfort des icônes Lucide si besoin, encarts des piliers, e-mails de nurturing). Rappel : les sections principales de E-30 utilisent des **captures d'app réelles** — ces illustrations sont des visuels d'appoint, pas des remplaçants.
- **Dimensions** : 800×600 (4:3). Poids ≤ 25 Ko.
- **Format** : WebP (ou refonte SVG manuelle si le résultat s'y prête).

| Identifiant | Feature | Prompt |
|---|---|---|
| `feature-saisie-30s.webp` | Saisie en 30 secondes | Voir ci-dessous |
| `feature-offline.webp` | Hors ligne | Voir ci-dessous |
| `feature-export-conforme.webp` | Export conforme | Voir ci-dessous |
| `feature-ephy.webp` | Base E-Phy | Voir ci-dessous |
| `feature-multi-parcelles.webp` | Multi-parcelles | Voir ci-dessous |
| `feature-multi-utilisateur.webp` | Multi-utilisateur | Voir ci-dessous |
| `feature-export-donnees.webp` | Export intégral anti-lock-in | Voir ci-dessous |

```text
[feature-saisie-30s] Minimal flat line illustration, clean consistent 2px rounded strokes in deep green #175E33 on an off-white background #F5F6F2, one single copper accent #8C4A0F used sparingly. A simple smartphone outline showing a large checkmark on its screen, next to a small stopwatch whose hand and a short arc segment are in copper. Generous negative space, calm geometric composition matching the Lucide icon family. No gradients, no 3D, no shadows, no text, no watermark.
```

```text
[feature-offline] Minimal flat line illustration, clean consistent 2px rounded strokes in deep green #175E33 on an off-white background #F5F6F2, one single copper accent #8C4A0F used sparingly. A smartphone outline with a small crossed-out wifi symbol above it, and a cloud outline to the right connected by a dotted arrow with a small copper arrowhead, suggesting data safely stored on the phone and sent later. Generous negative space, geometric, matching the Lucide icon family. No gradients, no 3D, no shadows, no text, no watermark.
```

```text
[feature-export-conforme] Minimal flat line illustration, clean consistent 2px rounded strokes in deep green #175E33 on an off-white background #F5F6F2, one single copper accent #8C4A0F used sparingly. Two overlapping document sheets with abstract table lines, the front one bearing a circular seal containing a checkmark, the seal ring in copper. Generous negative space, geometric, official and calm, matching the Lucide icon family. No gradients, no 3D, no shadows, no readable text, no watermark.
```

```text
[feature-ephy] Minimal flat line illustration, clean consistent 2px rounded strokes in deep green #175E33 on an off-white background #F5F6F2, one single copper accent #8C4A0F used sparingly. A conical laboratory flask outline next to a magnifying glass hovering over a short list of abstract line items, the magnifying glass handle in copper. Generous negative space, geometric, matching the Lucide icon family. No gradients, no 3D, no shadows, no text, no watermark.
```

```text
[feature-multi-parcelles] Minimal flat line illustration, clean consistent 2px rounded strokes in deep green #175E33 on an off-white background #F5F6F2, one single copper accent #8C4A0F used sparingly. Three simple field-plot outlines (irregular rounded polygons) each topped with a map-pin icon, linked by one single curved arrow in copper sweeping across all three, suggesting one gesture covering several plots. Generous negative space, geometric, matching the Lucide icon family. No gradients, no 3D, no shadows, no text, no watermark.
```

```text
[feature-multi-utilisateur] Minimal flat line illustration, clean consistent 2px rounded strokes in deep green #175E33 on an off-white background #F5F6F2, one single copper accent #8C4A0F used sparingly. Two abstract user silhouettes (head-and-shoulders outlines, no facial features) side by side, both connected by thin lines to a single document sheet with table lines below them, one connecting line in copper. Generous negative space, geometric, matching the Lucide icon family. No gradients, no 3D, no shadows, no text, no watermark.
```

```text
[feature-export-donnees] Minimal flat line illustration, clean consistent 2px rounded strokes in deep green #175E33 on an off-white background #F5F6F2, one single copper accent #8C4A0F used sparingly. An open box outline from which two document sheets are lifting out, with a downward-pointing download arrow beside it, the arrow in copper — suggesting "your data leaves with you, anytime". Generous negative space, geometric, matching the Lucide icon family. No gradients, no 3D, no shadows, no text, no watermark.
```

---

## 5. Pages piliers (E-32)

- **Emplacement** : image d'en-tête de chaque page pilier (sous le titre, avant le sommaire) + recadrage 1200×630 pour l'og:image spécifique (§ 7).
- **Dimensions** : 1600×900 (16:9). Poids ≤ 80 Ko.
- **Format** : WebP.

**`pilier-obligation-2027.webp`** — P1, `/registre-phytosanitaire-obligatoire-2027` :

```text
Documentary editorial photograph, vineyard region of Charente, France. Wide landscape of Ugni blanc vine rows on gentle hills in thin early-morning fog, a dirt track leading forward between the rows toward the light, sense of a horizon and an approaching deadline, calm and serious mood. Natural light, muted deep greens, warm earth tones, off-white sky. Shot on a 35mm lens, subtle film grain, authentic and unposed. No text, no watermark, no people, no buildings with signage, no oversaturation.
```

**`pilier-modele-excel.webp`** — P2, `/modele-registre-phytosanitaire-excel` :

```text
Documentary editorial photograph, French farmhouse kitchen used as a farm office. Weathered hands of a 55-year-old farmer at a wooden table, an open laptop showing a blurred unreadable spreadsheet, a paper notebook and pen beside it, reading glasses, a cup of coffee, soft window light from the side. Muted deep greens and warm earth tones, off-white light. Shot on a 35mm lens, shallow depth of field, subtle film grain, authentic and unposed, no face in focus. No text readable anywhere, no watermark, no visible brand or logo, no oversaturation.
```

**`pilier-logiciel-comparatif.webp`** — P3, `/logiciel-registre-phytosanitaire` :

```text
Documentary editorial photograph, vineyard region of Charente, France. A simple Android smartphone mounted on a holder inside a tractor cab, screen glowing but blurred and unreadable, a gloved hand about to tap it; through the side window, vine rows in soft daylight. Natural light, muted deep greens, warm earth and copper tones. Shot on a 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No text, no watermark, no visible brand or logo on phone or tractor, no face, no oversaturation.
```

**`pilier-viticulture.webp`** — P4, `/registre-phytosanitaire-viticulture` :

```text
Documentary editorial photograph, Grande Champagne vineyards near Cognac, France. A vineyard worker seen from behind walking between palissaded Ugni blanc vine rows in late-afternoon golden light, leaves backlit, gentle chalky slope, a distant stone farm building softly out of focus. Muted deep greens and warm copper-toned light, off-white sky. Shot on a 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No text, no watermark, no visible logos, no face, no oversaturation.
```

**`pilier-controle-sanctions.webp`** — P5, `/controle-phytosanitaire-sanctions` :

```text
Documentary editorial photograph, farm courtyard in rural Charente, France. Close view of two pairs of hands exchanging a thick document binder over the tailgate of a utility vehicle, one person in work clothes, the other in a plain sober jacket, morning overcast light, serious but calm administrative mood. Muted deep greens and warm earth tones. Shot on a 35mm lens, shallow depth of field, subtle film grain, authentic and unposed, no faces in frame. No readable text, no watermark, no visible logos or official insignia, no oversaturation.
```

---

## 6. Articles de blog — 18 images (E-31, E-32)

- **Emplacement** : image de tête de chaque article + vignette des cartes de la liste `/blog` (même fichier, la carte recadre).
- **Dimensions** : 1200×675 (16:9). Poids ≤ 70 Ko.
- **Format** : WebP.
- **Cohérence de série** : toutes en registre A (photo documentaire). La série doit se lire comme **un seul reportage** dans la même exploitation charentaise — même lumière générale, même colorimétrie, mêmes protagonistes anonymes (mains, silhouettes de dos).

**`blog-01-excel-conforme.webp`** — « Registre phyto : Excel est-il encore conforme en 2027 ? » :

```text
Documentary editorial photograph, French farm office corner. Close-up over the shoulder of a farmer's weathered hand on a laptop trackpad, screen showing a blurred unreadable spreadsheet grid, a worn paper logbook lying next to the keyboard as a silent comparison, soft window light. Muted deep greens and warm earth tones, off-white light, 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No readable text, no watermark, no brand logos, no face, no oversaturation.
```

**`blog-02-fin-registre-papier.webp`** — « Fin du registre phyto papier » :

```text
Documentary editorial photograph, inside a dim farm shed in Charente, France. A worn, dusty paper logbook closed on a wooden shelf, a pen resting on top, a faint shaft of daylight falling on it from a side opening, quiet end-of-an-era mood. Muted deep greens and warm earth tones, 35mm lens, shallow depth of field, subtle film grain, authentic still life, unposed. No readable text on the cover, no watermark, no logos, no oversaturation.
```

**`blog-03-mentions-obligatoires.webp`** — « Les 8 mentions obligatoires du registre » :

```text
Documentary editorial photograph, vineyard region of Charente, France. A gloved hand holding a plant-protection product jug at an angle, its label turned toward the camera but completely out of focus and unreadable, shelves of similar jugs softly blurred in the background of a tidy phytosanitary storage room, cool daylight from a doorway. Muted deep greens and warm earth tones, 35mm lens, very shallow depth of field, subtle film grain, authentic and unposed. No readable text, no watermark, no real brand labels, no face, no oversaturation.
```

**`blog-04-exemple-registre-vigne.webp`** — « Exemple de registre rempli : une campagne en vigne » :

```text
Documentary editorial photograph, Charente vineyard, France. Over-the-shoulder view of a farmer standing at the end of a vine row holding a smartphone horizontally, screen showing a blurred unreadable table-like interface, palissaded Ugni blanc vines receding in soft morning light. Muted deep greens and warm copper tones, off-white sky, 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No readable text, no watermark, no logos, no face, no oversaturation.
```

**`blog-05-amende-sanctions.webp`** — « Quelle amende pour un registre absent ou incomplet ? » :

```text
Documentary editorial photograph, French farmhouse kitchen table. An opened official-looking envelope and folded administrative letters lying on worn wood next to a calculator and reading glasses, hard sidelight from a window, sober and slightly tense administrative mood, no people. Muted deep greens and warm earth tones, 35mm lens, shallow depth of field, subtle film grain, authentic still life. All documents blurred and unreadable, no watermark, no official insignia, no oversaturation.
```

**`blog-06-application-hors-ligne.webp`** — « Application registre phyto sans réseau » :

```text
Documentary editorial photograph, remote hillside vineyard in Grande Champagne, Charente, France. A farmer's hand holding up a simple Android smartphone amid vine rows, screen glowing softly and unreadable, vast empty countryside rolling to the horizon with no village or antenna in sight, bright overcast light conveying isolation and self-reliance. Muted deep greens, warm earth tones, off-white sky, 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No text, no watermark, no logos, no face, no oversaturation.
```

**`blog-07-periode-transitoire.webp`** — « La période transitoire 2027-2029 expliquée » :

```text
Documentary editorial photograph, French farm office wall. A paper wall calendar hanging beside a corkboard with pinned notes, all text blurred and unreadable, a farmer's hand reaching to turn the calendar page, soft warm lamp light mixed with daylight, sense of planning ahead across seasons. Muted deep greens and warm earth tones, 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No readable text, no watermark, no logos, no face, no oversaturation.
```

**`blog-08-controle-pac.webp`** — « Contrôle conditionnalité PAC : ce que vérifie le contrôleur » :

```text
Documentary editorial photograph, Charente vineyard, France. Two people seen from behind walking slowly between vine rows, one in work clothes, the other in a plain sober jacket carrying a clipboard under the arm, mid-morning overcast light, calm and factual inspection mood. Muted deep greens and warm earth tones, off-white sky, 35mm lens, medium depth of field, subtle film grain, authentic and unposed. No faces, no readable text, no watermark, no official insignia, no oversaturation.
```

**`blog-09-comparatif-outils.webp`** — « MesParcelles, Smag, Excel ou appli dédiée : que choisir ? » :

```text
Documentary editorial photograph, French farmhouse table, top-down view. Side by side on worn wood: a simple smartphone with a blurred glowing screen, an open laptop showing an unreadable blurred spreadsheet, and a worn paper notebook with a pen — three tools, one choice. Soft window light, muted deep greens and warm earth tones, 35mm lens, subtle film grain, authentic still life. No readable text, no watermark, no brand logos, no hands, no oversaturation.
```

**`blog-10-cec-cognac.webp`** — « Certification Environnementale Cognac : préparer l'audit » :

```text
Documentary editorial photograph, Cognac region, France. In the foreground, the warm gleam of a traditional copper pot still (alambic charentais) softly out of focus inside a dim distillery doorway; through the opening, sunlit Ugni blanc vine rows on chalky slopes. The copper tones echo against deep greens, late-afternoon golden light, 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No people, no readable text, no watermark, no logos, no oversaturation.
```

**`blog-11-delai-rentree.webp`** — « Délai de rentrée (6 h, 24 h, 48 h) » :

```text
Documentary editorial photograph, Charente vineyard at dawn, France. The empty entrance of a vine row just after spraying, a very fine mist still hanging low between the leaves, droplets on the wire trellis catching first light, nobody in the frame — a row you must not enter yet. Muted deep greens, cool morning light warming at the horizon, 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No people, no signs, no text, no watermark, no oversaturation.
```

**`blog-12-dar-delai-avant-recolte.webp`** — « DAR : comprendre le délai avant récolte » :

```text
Documentary editorial photograph, Charente vineyard in late summer, France. Close-up of a weathered hand gently lifting a ripening bunch of white Ugni blanc grapes on the vine, leaves backlit by low golden evening light, harvest feels near but not yet. Muted deep greens and warm copper tones, 35mm lens, very shallow depth of field, subtle film grain, authentic and unposed. No face, no text, no watermark, no logos, no oversaturation.
```

**`blog-13-salarie-registre.webp`** — « Mon salarié traite, qui remplit le registre ? » :

```text
Documentary editorial photograph, farm courtyard in Charente, France. A young tractor driver in his late twenties leaning from the open door of a tractor cab, handing a smartphone down to an older farmer standing beside the wheel, both seen in profile and softly out of focus, morning light, quiet moment of handover and trust between generations. Muted deep greens and warm earth tones, 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. Faces soft and not recognizable, no readable text, no watermark, no brand logos, no oversaturation.
```

**`blog-14-prix-logiciel.webp`** — « Combien coûte vraiment un logiciel de registre phyto ? » :

```text
Documentary editorial photograph, French farmhouse kitchen table. Close-up of a farmer's weathered hands using a small calculator next to a stack of folded invoices and a cup of coffee, warm evening lamp light, honest bookkeeping mood. Muted deep greens and warm earth tones, 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. All paperwork blurred and unreadable, no face, no watermark, no logos, no oversaturation.
```

**`blog-15-calcul-ift.webp`** — « Calculer son IFT : formule, doses de référence » :

```text
Documentary editorial photograph, Charente vineyard, France. Close-up of the boom of a vineyard sprayer: a neat row of spray nozzles seen in raking morning light, fine engineering detail, droplets beading on the stainless parts, vine leaves softly blurred behind — precision and measure. Muted deep greens with warm copper glints, 35mm lens, very shallow depth of field, subtle film grain, authentic and unposed. No people, no text, no watermark, no brand logos, no oversaturation.
```

**`blog-16-ephy-verifier-amm.webp`** — « E-Phy : vérifier l'AMM d'un produit en 2 minutes » :

```text
Documentary editorial photograph, French farm office in the evening. A farmer seen from behind at a desk, laptop screen glowing with a blurred unreadable search page, a plant-protection product jug standing next to the keyboard with its label turned away, warm desk lamp light against cool dusk from the window. Muted deep greens and warm earth tones, 35mm lens, shallow depth of field, subtle film grain, authentic and unposed. No readable text, no watermark, no brand labels, no face, no oversaturation.
```

**`blog-17-registre-bio.webp`** — « Registre phyto et agriculture biologique » :

```text
Documentary editorial photograph, organic vineyard in Charente, France. Vine rows with lush grass and wildflower cover crop between them, leaves showing the faint blue-green bloom of copper-based treatment, morning light, biodiversity and order side by side. Muted deep greens with a subtle blue-copper accent on the foliage, off-white sky, 35mm lens, medium depth of field, subtle film grain, authentic and unposed. No people, no text, no watermark, no logos, no oversaturation.
```

**`blog-18-eta-prestataire.webp`** — « ETA et traitements : récupérer des lignes de registre conformes » :

```text
Documentary editorial photograph, open farmland at the edge of Charente vineyards, France. In the middle distance, a large trailed sprayer working a field behind a tractor, fine spray drifting in low morning light; in the soft foreground, the corner of a parked utility pickup suggesting the contractor's visit. Muted deep greens and warm earth tones, off-white sky, 35mm lens, medium depth of field, subtle film grain, authentic and unposed. No readable text, no watermark, no brand logos, no people in focus, no oversaturation.
```

---

## 7. og:images (partage social)

- **Dimensions** : 1200×630. **Format** : PNG (compatibilité maximale des scrapers ; le JPG qualité 85 est acceptable si le poids l'exige).
- **Méthode** : on ne demande **jamais** au générateur d'écrire le texte. Le fondateur compose chaque og:image à la main (Figma/Canva) : photo de fond + voile vert `#175E33` à 70 % sur la moitié gauche + titre en Archivo Bold blanc + logo `logo-pulvo-blanc.svg` en bas à gauche. Un gabarit, sept sorties.

| Identifiant | Page | Fond photo à utiliser | Texte à composer (à la main) |
|---|---|---|---|
| `og-default.png` | Accueil + toute page sans og spécifique | `hero-landing.webp` (recadrée 1200×630) | « Le registre phyto le plus simple de France. » + « Gratuit jusqu'à 3 parcelles » |
| `og-tarifs.png` | `/tarifs` (E-29) | `hero-landing.webp` (variante de cadrage) | « 139 €/an tout compris. Ou gratuit jusqu'à 3 parcelles. » |
| `og-pilier-obligation-2027.png` | P1 | `pilier-obligation-2027.webp` | « Registre phyto obligatoire 2027 : le guide complet » |
| `og-pilier-modele-excel.png` | P2 | `pilier-modele-excel.webp` | « Modèle Excel gratuit, conforme 2027 » |
| `og-pilier-logiciel.png` | P3 | `pilier-logiciel-comparatif.webp` | « Logiciel registre phyto : le comparatif honnête » |
| `og-pilier-viticulture.png` | P4 | `pilier-viticulture.webp` | « Le registre phyto du viticulteur » |
| `og-pilier-controle.png` | P5 | `pilier-controle-sanctions.webp` | « Contrôle phyto : déroulé, sanctions, checklist » |

Les articles de blog utilisent leur image de tête recadrée 1200×630 avec le même gabarit de voile + titre — générée à la publication de chaque article, sans identifiant réservé ici.

---

## 8. Visuels annexes

### 8.1 Avatars de témoignages — placeholders de maquette

- **Emplacement** : maquettes des sections témoignages (landing, tarifs) **tant qu'aucun vrai témoignage n'existe**.
- **Dimensions** : 400×400 (affichés 64 px, rayon plein). **Format** : WebP.
- **Règle d'honnêteté (non négociable)** : ces portraits générés ne doivent **jamais** être publiés en production comme de vrais clients — ce serait un faux témoignage, à l'opposé de la marque (« aucun dark pattern ») et exposant juridiquement. Usage maquette/interne uniquement ; en production, de vraies photos de vrais clients avec leur accord, ou pas de section témoignages.

**`avatar-placeholder-1.webp`** (profil type Jean-Marc) :

```text
Documentary portrait photograph, head and shoulders of a French winegrower in his early fifties, weathered friendly face, plain work shirt, standing in front of softly blurred vine rows, natural overcast light, muted deep greens and warm earth tones, 35mm lens, subtle film grain, authentic and unposed, looking slightly off-camera. No text, no watermark, no logos, no oversaturation.
```

**`avatar-placeholder-2.webp`** (profil type Kevin) :

```text
Documentary portrait photograph, head and shoulders of a young French farm worker in his late twenties, short hair, plain t-shirt, standing by a tractor wheel softly blurred behind him, natural morning light, muted deep greens and warm earth tones, 35mm lens, subtle film grain, authentic and unposed, looking slightly off-camera. No text, no watermark, no logos, no oversaturation.
```

**`avatar-placeholder-3.webp`** (profil type Sophie) :

```text
Documentary portrait photograph, head and shoulders of a French market gardener in her late thirties, hair tied back, plain work jacket, standing in front of softly blurred vegetable tunnels, natural overcast light, muted deep greens and warm earth tones, 35mm lens, subtle film grain, authentic and unposed, looking slightly off-camera. No text, no watermark, no logos, no oversaturation.
```

### 8.2 E-mails transactionnels

- **`email-logo.png`** — 360×80 (export @2x : 720×160), PNG transparent, dérivé de `logo-pulvo-horizontal.svg`. En-tête de tous les e-mails (vérification, factures, nurturing). Pas de génération IA.
- Les e-mails restent typographiques (cohérence avec l'app) : **aucune autre image** dans les transactionnels. Les e-mails de nurturing (`02-seo.md` § 5.2) peuvent réutiliser les illustrations § 4.2 avec parcimonie (une par e-mail maximum).

### 8.3 Page tarifs (E-29)

Aucune image dédiée : la spec E-29 est entièrement typographique (cartes de prix, tableau, FAQ). L'og:image `og-tarifs.png` (§ 7) est le seul visuel propre à cette page. Ne rien générer de plus.

### 8.4 Lead magnets (rappel)

La **frise « calendrier réglementaire 2026-2030 »** (P1, `02-seo.md` § 5.3) est un document infographique avec beaucoup de texte exact : à composer à la main (Figma) avec la palette et Archivo/Inter, **pas** par génération d'image. Idem pour la checklist contrôle (PDF typographique).

---

## 9. Tableau récapitulatif

Priorités : **P1** = indispensable au lancement (octobre 2026 : landing, piliers P1-P3, 6 articles P0, identité). **P2** = avant le pic (novembre-décembre 2026). **P3** = hiver-printemps 2027.

| Identifiant | Emplacement | Dimensions | Format | Priorité |
|---|---|---|---|---|
| `logo-pulvo-horizontal.svg` | En-tête site, auth | ~480×120 | SVG | P1 |
| `logo-pulvo-icone.svg` | Onboarding, divers | 24×24 (grille) | SVG | P1 |
| `logo-pulvo-mono-noir.svg` | PDF export, presse | — | SVG | P1 |
| `logo-pulvo-blanc.svg` | Footer sombre, og | — | SVG | P1 |
| `favicon.svg` | Navigateurs | vectoriel | SVG | P1 |
| `favicon-32.png` / `favicon-16.png` | Navigateurs | 32×32 / 16×16 | PNG | P1 |
| `apple-touch-icon.png` | iOS | 180×180 | PNG | P1 |
| `icon-192.png` / `icon-512.png` | Manifest PWA | 192 / 512 | PNG | P1 |
| `icon-maskable-192.png` / `icon-maskable-512.png` | Manifest PWA | 192 / 512 | PNG | P1 |
| `hero-landing.webp` | E-01 héros + poster vidéo | 1600×900 | WebP | P1 |
| `feature-saisie-30s.webp` | Site public, e-mails | 800×600 | WebP | P1 |
| `feature-offline.webp` | Site public, e-mails | 800×600 | WebP | P1 |
| `feature-export-conforme.webp` | Site public, e-mails | 800×600 | WebP | P1 |
| `feature-ephy.webp` | Site public, e-mails | 800×600 | WebP | P2 |
| `feature-multi-parcelles.webp` | Site public, e-mails | 800×600 | WebP | P2 |
| `feature-multi-utilisateur.webp` | Site public, e-mails | 800×600 | WebP | P2 |
| `feature-export-donnees.webp` | Site public, e-mails | 800×600 | WebP | P2 |
| `pilier-obligation-2027.webp` | P1 (E-32) | 1600×900 | WebP | P1 |
| `pilier-modele-excel.webp` | P2 (E-32) | 1600×900 | WebP | P1 |
| `pilier-logiciel-comparatif.webp` | P3 (E-32) | 1600×900 | WebP | P1 |
| `pilier-viticulture.webp` | P4 (E-32) | 1600×900 | WebP | P2 |
| `pilier-controle-sanctions.webp` | P5 (E-32) | 1600×900 | WebP | P2 |
| `blog-01-excel-conforme.webp` | Article 1 (P0) | 1200×675 | WebP | P1 |
| `blog-02-fin-registre-papier.webp` | Article 2 (P0) | 1200×675 | WebP | P1 |
| `blog-03-mentions-obligatoires.webp` | Article 3 (P0) | 1200×675 | WebP | P1 |
| `blog-04-exemple-registre-vigne.webp` | Article 4 (P0) | 1200×675 | WebP | P1 |
| `blog-05-amende-sanctions.webp` | Article 5 (P0) | 1200×675 | WebP | P1 |
| `blog-06-application-hors-ligne.webp` | Article 6 (P0) | 1200×675 | WebP | P1 |
| `blog-07-periode-transitoire.webp` | Article 7 (P1) | 1200×675 | WebP | P2 |
| `blog-08-controle-pac.webp` | Article 8 (P1) | 1200×675 | WebP | P2 |
| `blog-09-comparatif-outils.webp` | Article 9 (P1) | 1200×675 | WebP | P2 |
| `blog-10-cec-cognac.webp` | Article 10 (P1) | 1200×675 | WebP | P2 |
| `blog-11-delai-rentree.webp` | Article 11 (P1) | 1200×675 | WebP | P2 |
| `blog-12-dar-delai-avant-recolte.webp` | Article 12 (P1) | 1200×675 | WebP | P2 |
| `blog-13-salarie-registre.webp` | Article 13 (P1) | 1200×675 | WebP | P2 |
| `blog-14-prix-logiciel.webp` | Article 14 (P1) | 1200×675 | WebP | P2 |
| `blog-15-calcul-ift.webp` | Article 15 (P2) | 1200×675 | WebP | P3 |
| `blog-16-ephy-verifier-amm.webp` | Article 16 (P2) | 1200×675 | WebP | P3 |
| `blog-17-registre-bio.webp` | Article 17 (P2) | 1200×675 | WebP | P3 |
| `blog-18-eta-prestataire.webp` | Article 18 (P2) | 1200×675 | WebP | P3 |
| `og-default.png` | Toutes pages (défaut) | 1200×630 | PNG | P1 |
| `og-tarifs.png` | E-29 | 1200×630 | PNG | P1 |
| `og-pilier-obligation-2027.png` | P1 | 1200×630 | PNG | P1 |
| `og-pilier-modele-excel.png` | P2 | 1200×630 | PNG | P1 |
| `og-pilier-logiciel.png` | P3 | 1200×630 | PNG | P1 |
| `og-pilier-viticulture.png` | P4 | 1200×630 | PNG | P2 |
| `og-pilier-controle.png` | P5 | 1200×630 | PNG | P2 |
| `avatar-placeholder-1.webp` | Maquettes témoignages | 400×400 | WebP | P3 |
| `avatar-placeholder-2.webp` | Maquettes témoignages | 400×400 | WebP | P3 |
| `avatar-placeholder-3.webp` | Maquettes témoignages | 400×400 | WebP | P3 |
| `email-logo.png` | E-mails transactionnels | 360×80 (@2x 720×160) | PNG | P2 |

**Total : 54 fichiers** — dont 21 en P1, 21 en P2, 12 en P3. Les captures d'écran d'application (E-01 § 6, E-30, E-07 iOS) s'ajouteront à cette liste une fois le produit développé ; elles ne sont pas générables par IA.

---

## 10. Convention de nommage et dépôt

- **Dossier unique de dépôt : `/assets/images`** — à plat, sans sous-dossiers en V1 (54 fichiers restent gérables ; on introduira `/assets/images/blog/` si la V2 dépasse la centaine).
- **Kebab-case strict**, sans accents, sans majuscules, sans espaces ni underscores : `pilier-controle-sanctions.webp`, jamais `Pilier_Contrôle.webp`.
- **Préfixe = famille** (`logo-`, `favicon`/`icon-`, `hero-`, `feature-`, `pilier-`, `blog-NN-`, `og-`, `avatar-`, `email-`) : le tri alphabétique du dossier regroupe naturellement les séries.
- Les images de blog portent leur **numéro d'article sur deux chiffres** (`blog-01-` à `blog-18-`), aligné sur la numérotation de `02-seo.md` § 4.3 — l'identifiant ne change pas si le titre de l'article évolue.
- **Pas de suffixe de dimensions** dans les noms (les dimensions sont normées par ce document) ; seule exception : les icônes à tailles multiples (`favicon-32.png`, `icon-512.png`, `icon-maskable-192.png`).
- Un fichier remplacé garde **le même nom** (le cache-busting est l'affaire du build, pas du nommage).
- Chaque `<img>` du site portera un attribut `alt` descriptif en français, `width`/`height` explicites (anti-CLS) et `loading="lazy"` hors héros — à câbler en phase développement.

---

*Document précédent : `06-design.md`. Document parallèle : `04-schema-bdd.md` (rédigé par un autre agent).*
