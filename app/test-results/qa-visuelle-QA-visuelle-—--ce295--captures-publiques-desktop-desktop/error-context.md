# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: qa-visuelle.spec.ts >> QA visuelle — site public >> captures publiques desktop
- Location: tests\e2e\qa-visuelle.spec.ts:28:3

# Error details

```
Error: page.goto: net::ERR_ABORTED at http://localhost:5178/blog
Call log:
  - navigating to "http://localhost:5178/blog", waiting until "load"

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - banner [ref=e3]:
    - generic [ref=e4]:
      - link "Pulvo — accueil" [ref=e5] [cursor=pointer]:
        - /url: /
        - img "Pulvo" [ref=e6]
      - navigation "Navigation du site" [ref=e7]:
        - link "Fonctionnalités" [ref=e8] [cursor=pointer]:
          - /url: /fonctionnalites
        - link "Tarifs" [ref=e9] [cursor=pointer]:
          - /url: /tarifs
        - link "Blog" [ref=e10] [cursor=pointer]:
          - /url: /blog
      - generic [ref=e11]:
        - link "Se connecter" [ref=e12] [cursor=pointer]:
          - /url: /connexion
        - link "Essayer gratuitement" [ref=e13] [cursor=pointer]:
          - /url: /inscription
  - main [ref=e14]:
    - generic [ref=e15]:
      - heading "Tout ce qu’il faut pour votre registre. Rien de plus." [level=1] [ref=e16]
      - paragraph [ref=e17]: "Pulvo n’est pas un logiciel de gestion d’exploitation : c’est un registre. Chaque fonctionnalité sert un seul but — que la conformité vous prenne trente secondes, pas une formation."
    - generic [ref=e19]:
      - generic [ref=e20]:
        - heading "Saisie en 30 secondes, depuis la cabine" [level=2] [ref=e21]
        - paragraph [ref=e22]: "Le cas courant ne demande aucune frappe : vos produits déjà utilisés apparaissent en favoris, la dernière dose est proposée, la parcelle se coche dans une liste courte, la date et l’heure sont automatiques. Du déverrouillage du téléphone à l’enregistrement, il vous reste trente secondes chrono."
        - link "Essayer la saisie rapide →" [ref=e23] [cursor=pointer]:
          - /url: /inscription
      - img "Écran de saisie d’un traitement avec produits favoris et dose pré-remplie" [ref=e24]
    - generic [ref=e26]:
      - generic [ref=e27]:
        - heading "Ça marche sans réseau, vraiment" [level=2] [ref=e28]
        - paragraph [ref=e29]: Pas de réseau dans les vignes de Grande Champagne ? Vos saisies sont enregistrées sur votre téléphone et un badge « En attente d’envoi » vous le dit clairement. Dès que vous repassez en zone couverte, tout part automatiquement vers nos serveurs. Aucune donnée perdue, jamais — et vous voyez toujours où en est chaque saisie.
        - link "Comprendre le mode hors ligne →" [ref=e30] [cursor=pointer]:
          - /url: /inscription
      - img "Bandeau hors ligne et badge « En attente d’envoi » sur une ligne de registre" [ref=e31]
    - generic [ref=e33]:
      - generic [ref=e34]:
        - heading "La base E-Phy embarquée, AMM et DAR compris" [level=2] [ref=e35]
        - paragraph [ref=e36]: "La base officielle des produits de l’ANSES est répliquée dans votre téléphone. Vous cherchez un produit par son nom ou son numéro d’AMM, même hors ligne, et le délai avant récolte (DAR) s’affiche à titre informatif au moment de la saisie. Un produit retiré est signalé sans bloquer : le registre reflète ce qui a été fait."
        - link "Voir la recherche de produit →" [ref=e37] [cursor=pointer]:
          - /url: /inscription
      - img "Recherche d’un produit dans la base E-Phy avec numéro d’AMM et délai avant récolte" [ref=e38]
    - generic [ref=e40]:
      - generic [ref=e41]:
        - heading "Plusieurs parcelles en un seul geste" [level=2] [ref=e42]
        - paragraph [ref=e43]: Le même traitement sur cinq parcelles ne se saisit qu’une fois. Vous cochez les parcelles concernées, la surface totale se calcule en direct, et Pulvo crée une ligne de registre par parcelle — la réalité exacte de votre passage, sans la corvée de la ressaisie.
        - link "Voir la sélection multi-parcelles →" [ref=e44] [cursor=pointer]:
          - /url: /inscription
      - img "Sélection de plusieurs parcelles cochées avec le total de surface calculé" [ref=e45]
    - generic [ref=e47]:
      - generic [ref=e48]:
        - heading "Export conforme, en un clic, PDF et CSV" [level=2] [ref=e49]
        - paragraph [ref=e50]: Le jour du contrôle, filtrez par parcelle ou par période et exportez votre registre au format lisible par machine attendu par l’administration — conforme au règlement (UE) 2023/564 et à l’arrêté du 24 décembre 2025. Si le format officiel évolue, la mise à jour est notre problème, pas le vôtre. L’export est inclus, même en formule gratuite.
        - link "Voir l’export conforme →" [ref=e51] [cursor=pointer]:
          - /url: /inscription
      - img "Écran d’export du registre au format PDF et CSV pour une période choisie" [ref=e52]
    - generic [ref=e54]:
      - generic [ref=e55]:
        - heading "Plusieurs utilisateurs, une seule vérité" [level=2] [ref=e56]
        - paragraph [ref=e57]: Votre salarié pulvérise et saisit depuis son propre téléphone ; vous restez responsable du registre. Chaque traitement porte le nom de celui qui l’a enregistré. Jusqu’à cinq utilisateurs sur la formule Standard, sans supplément, sans gestion de droits compliquée.
        - link "Voir la gestion des utilisateurs →" [ref=e58] [cursor=pointer]:
          - /url: /inscription
      - img "Traçabilité indiquant quel utilisateur a saisi chaque traitement" [ref=e59]
    - generic [ref=e61]:
      - generic [ref=e62]:
        - heading "Vos données restent les vôtres" [level=2] [ref=e63]
        - paragraph [ref=e64]: À tout moment, exportez l’intégralité de votre compte — toutes vos parcelles, tous vos traitements, tout l’historique — au format ouvert JSON et CSV. Si un jour Pulvo ne vous convient plus, vous partez avec vos données. C’est écrit dans nos conditions, et c’est non négociable.
        - link "Voir l’export intégral →" [ref=e65] [cursor=pointer]:
          - /url: /inscription
      - img "Export intégral des données du compte au format JSON et CSV" [ref=e66]
    - generic [ref=e67]:
      - heading "Prêt en cinq minutes, gratuit pour commencer" [level=2] [ref=e68]
      - link "Essayer gratuitement — sans carte bancaire" [ref=e69] [cursor=pointer]:
        - /url: /inscription
      - paragraph [ref=e70]: Gratuit jusqu’à 3 parcelles, export conforme inclus.
      - paragraph [ref=e71]:
        - link "Voir le détail des tarifs" [ref=e72] [cursor=pointer]:
          - /url: /tarifs
  - contentinfo [ref=e73]:
    - generic [ref=e74]:
      - generic [ref=e75]:
        - img "Pulvo" [ref=e76]
        - paragraph [ref=e77]: Le registre phyto le plus simple de France.
      - navigation "Produit" [ref=e78]:
        - heading "Produit" [level=2] [ref=e79]
        - link "Fonctionnalités" [ref=e80] [cursor=pointer]:
          - /url: /fonctionnalites
        - link "Tarifs" [ref=e81] [cursor=pointer]:
          - /url: /tarifs
        - link "Créer un compte gratuit" [ref=e82] [cursor=pointer]:
          - /url: /inscription
        - link "Se connecter" [ref=e83] [cursor=pointer]:
          - /url: /connexion
      - navigation "Ressources" [ref=e84]:
        - heading "Ressources" [level=2] [ref=e85]
        - 'link "Obligation 2027 : le guide" [ref=e86] [cursor=pointer]':
          - /url: /registre-phytosanitaire-obligatoire-2027
        - link "Modèle Excel gratuit" [ref=e87] [cursor=pointer]:
          - /url: /modele-registre-phytosanitaire-excel
        - link "Comparatif des logiciels" [ref=e88] [cursor=pointer]:
          - /url: /logiciel-registre-phytosanitaire
        - link "Guide du viticulteur" [ref=e89] [cursor=pointer]:
          - /url: /registre-phytosanitaire-viticulture
        - link "Contrôles et sanctions" [ref=e90] [cursor=pointer]:
          - /url: /controle-phytosanitaire-sanctions
        - link "Blog" [ref=e91] [cursor=pointer]:
          - /url: /blog
      - navigation "Légal" [ref=e92]:
        - heading "Légal" [level=2] [ref=e93]
        - link "Mentions légales" [ref=e94] [cursor=pointer]:
          - /url: /mentions-legales
        - link "Confidentialité" [ref=e95] [cursor=pointer]:
          - /url: /confidentialite
        - link "Conditions d'utilisation" [ref=e96] [cursor=pointer]:
          - /url: /cgu
        - link "contact@pulvo.fr" [ref=e97] [cursor=pointer]:
          - /url: mailto:contact@pulvo.fr
    - paragraph [ref=e98]: © 2026 Pulvo. Conforme au règlement (UE) 2023/564 et à l'arrêté du 24 décembre 2025.
```

# Test source

```ts
  1  | import { test } from '@playwright/test';
  2  | import { inscrireEtPreparer, saisirTraitement } from './aides';
  3  | 
  4  | /**
  5  |  * QA visuelle : captures de chaque écran clé aux 3 breakpoints du doc 06
  6  |  * (mobile 375, tablette 768, desktop 1280), déposées dans tests/e2e/captures/.
  7  |  * Elles sont comparées aux specs du doc 06 lors de la revue — les écarts
  8  |  * relevés sont corrigés avant livraison.
  9  |  */
  10 | const BREAKPOINTS = [
  11 | 	{ nom: 'mobile', largeur: 375, hauteur: 812 },
  12 | 	{ nom: 'tablette', largeur: 768, hauteur: 1024 },
  13 | 	{ nom: 'desktop', largeur: 1280, hauteur: 800 }
  14 | ];
  15 | 
  16 | const PAGES_PUBLIQUES = [
  17 | 	{ nom: 'landing', chemin: '/' },
  18 | 	{ nom: 'tarifs', chemin: '/tarifs' },
  19 | 	{ nom: 'fonctionnalites', chemin: '/fonctionnalites' },
  20 | 	{ nom: 'blog', chemin: '/blog' },
  21 | 	{ nom: 'pilier-obligation-2027', chemin: '/registre-phytosanitaire-obligatoire-2027' },
  22 | 	{ nom: 'inscription', chemin: '/inscription' },
  23 | 	{ nom: 'connexion', chemin: '/connexion' }
  24 | ];
  25 | 
  26 | test.describe('QA visuelle — site public', () => {
  27 | 	for (const bp of BREAKPOINTS) {
  28 | 		test(`captures publiques ${bp.nom}`, async ({ page }) => {
  29 | 			await page.setViewportSize({ width: bp.largeur, height: bp.hauteur });
  30 | 			for (const p of PAGES_PUBLIQUES) {
> 31 | 				await page.goto(p.chemin);
     |                ^ Error: page.goto: net::ERR_ABORTED at http://localhost:5178/blog
  32 | 				await page.waitForLoadState('networkidle');
  33 | 				await page.screenshot({
  34 | 					path: `tests/e2e/captures/${p.nom}-${bp.nom}.png`,
  35 | 					fullPage: true
  36 | 				});
  37 | 			}
  38 | 		});
  39 | 	}
  40 | });
  41 | 
  42 | test.describe('QA visuelle — application', () => {
  43 | 	test('captures app (mobile puis desktop)', async ({ page }) => {
  44 | 		await page.setViewportSize({ width: 375, height: 812 });
  45 | 		await inscrireEtPreparer(page);
  46 | 		await saisirTraitement(page);
  47 | 
  48 | 		const ecrans = [
  49 | 			{ nom: 'app-registre', chemin: '/app' },
  50 | 			{ nom: 'app-saisie', chemin: '/app/traitements/nouveau' },
  51 | 			{ nom: 'app-parcelles', chemin: '/app/parcelles' },
  52 | 			{ nom: 'app-registre-filtrable', chemin: '/app/registre' },
  53 | 			{ nom: 'app-export', chemin: '/app/export' },
  54 | 			{ nom: 'app-reglages', chemin: '/app/reglages' },
  55 | 			{ nom: 'app-synchronisation', chemin: '/app/synchronisation' },
  56 | 			{ nom: 'app-abonnement', chemin: '/app/abonnement' }
  57 | 		];
  58 | 		for (const bp of BREAKPOINTS) {
  59 | 			await page.setViewportSize({ width: bp.largeur, height: bp.hauteur });
  60 | 			for (const e of ecrans) {
  61 | 				await page.goto(e.chemin);
  62 | 				await page.waitForLoadState('networkidle');
  63 | 				await page.screenshot({
  64 | 					path: `tests/e2e/captures/${e.nom}-${bp.nom}.png`,
  65 | 					fullPage: true
  66 | 				});
  67 | 			}
  68 | 		}
  69 | 	});
  70 | });
  71 | 
```