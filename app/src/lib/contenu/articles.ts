// Contenu éditorial du blog (docs/02-seo.md § 4.3) : les 18 articles satellites
// planifiés. Tant qu'un article n'est pas rédigé, `publie` reste à false et la
// grille du blog ne l'affiche pas — pas de page fantôme, pas de lien mort.

/** Catégories affichées et filtrables sur /blog (doc 06 § 5.4). */
export type Categorie =
	| 'Obligation 2027'
	| 'Modèles et outils'
	| 'Contrôles et sanctions'
	| 'Viticulture'
	| 'Technique';

export const CATEGORIES: Categorie[] = [
	'Obligation 2027',
	'Modèles et outils',
	'Contrôles et sanctions',
	'Viticulture',
	'Technique'
];

/** Question/réponse de la FAQ de fin d'article (doc 06 § 5.5) : rendue en
 * accordéons et en données structurées FAQPage — une seule source. */
export interface QuestionFaq {
	question: string;
	reponse: string;
}

export interface Article {
	/** Segment d'URL final (silo plat : /blog/{slug}). */
	slug: string;
	/** Titre H1 de l'article. */
	titre: string;
	/** Catégorie affichée (pilule 13 px sur la carte). */
	categorie: Categorie;
	/** Pilier parent, pour le maillage interne (slug de la page pilier). */
	pilier: string;
	/** Chapô de 2 lignes affiché sous le titre dans la grille. */
	extrait: string;
	/** Title SEO dédié (doc 02 § 6) ; sinon « {titre} | Pulvo » tronqué à 60. */
	seoTitre?: string;
	/** Meta description dédiée (≤ 155) ; sinon l'extrait tronqué. */
	seoDescription?: string;
	/** Illustration sobre facultative (vide si l'image n'existe pas encore). */
	image: string;
	/** Texte alternatif de l'illustration sur la page article (vide si décorative). */
	imageAlt?: string;
	/** Temps de lecture estimé, en minutes. */
	lecture: number;
	/** Faux tant que l'article n'est pas rédigé : masqué de la grille. */
	publie: boolean;
	/** Date ISO de première publication (affichée et BlogPosting.datePublished). */
	publieLe?: string;
	/** Date ISO de dernière mise à jour (affichée, dateModified, lastmod sitemap). */
	misAJourLe?: string;
	/** FAQ de fin d'article (accordéons + FAQPage). */
	faq?: QuestionFaq[];
}

const P1 = 'registre-phytosanitaire-obligatoire-2027';
const P2 = 'modele-registre-phytosanitaire-excel';
const P3 = 'logiciel-registre-phytosanitaire';
const P4 = 'registre-phytosanitaire-viticulture';
const P5 = 'controle-phytosanitaire-sanctions';

export const articles: Article[] = [
	{
		slug: 'registre-phyto-excel-conforme-2027',
		titre: 'Registre phyto : Excel est-il encore conforme en 2027 ? La réponse honnête',
		categorie: 'Modèles et outils',
		pilier: P2,
		extrait:
			'Un tableur bien structuré reste accepté au 1ᵉʳ janvier 2027 — à condition de respecter les colonnes de l’arrêté du 24 décembre 2025. Voici ce que ça implique, et ses limites.',
		image: '/images/blog-01-excel-conforme.webp',
		lecture: 8,
		publie: false
	},
	{
		slug: 'fin-registre-phyto-papier-2027',
		titre: 'Fin du registre phyto papier : ce qui change exactement au 1ᵉʳ janvier 2027',
		categorie: 'Obligation 2027',
		pilier: P1,
		extrait:
			'Le cahier manuscrit et le PDF scanné ne suffiront plus. On fait le point sur le calendrier réel, la période transitoire et les formats désormais exigés.',
		seoTitre: 'Fin du registre phyto papier : ce qui change en 2027',
		image: '/images/blog-02-fin-registre-papier.webp',
		imageAlt:
			'Un vieux cahier de traitements usé et son stylo, posés sur une étagère en bois dans un hangar agricole',
		lecture: 6,
		publie: true,
		publieLe: '2026-08-02',
		misAJourLe: '2026-08-02',
		faq: [
			{
				question: 'Le cahier papier est-il totalement interdit au 1ᵉʳ janvier 2027 ?',
				reponse:
					'Non. Pendant la période transitoire, de 2027 à 2029, vous pouvez continuer à noter vos traitements sur papier, à condition de convertir ces données au format électronique avant le 31 janvier de l’année suivante. À partir du 1ᵉʳ janvier 2030, la conversion devra se faire dans les 30 jours.'
			},
			{
				question: 'Un scan ou une photo de mon cahier est-il accepté ?',
				reponse:
					'Non. Le manuscrit scanné en PDF est explicitement refusé : le registre doit être « lisible par machine », c’est-à-dire structuré — tableur, fichier CSV, XML ou export de logiciel. Une photo ou un scan de cahier ne répond pas à cette exigence.'
			},
			{
				question: 'Dois-je acheter un logiciel pour être en règle ?',
				reponse:
					'Non. Aucun logiciel n’est imposé par l’État : un tableur correctement structuré, avec toutes les mentions de l’arrêté du 24 décembre 2025, est accepté. Un logiciel dédié fait simplement gagner du temps et sécurise les mentions obligatoires à la saisie.'
			},
			{
				question: 'Que se passe-t-il en contrôle si mon registre est encore sur papier ?',
				reponse:
					'Vous disposez de 10 jours ouvrables pour transmettre vos données au format électronique. Sans transmission, ou avec un registre incomplet, vous risquez une amende de l’ordre de 450 €, jusqu’à 1 500 € en sanction administrative, et une réduction de vos aides PAC.'
			}
		]
	},
	{
		slug: 'mentions-obligatoires-registre-phytosanitaire',
		titre: 'Les 8 mentions obligatoires du registre phytosanitaire (arrêté du 24 décembre 2025)',
		categorie: 'Obligation 2027',
		pilier: P1,
		extrait:
			'SIRET, n° AMM, dose, surface, culture, localisation, date, mention bio : le détail de chaque mention exigée, avec un exemple concret rempli.',
		image: '/images/blog-03-mentions-obligatoires.webp',
		lecture: 7,
		publie: false
	},
	{
		slug: 'exemple-registre-phytosanitaire-rempli-vigne',
		titre: 'Exemple de registre phytosanitaire rempli : une campagne complète en vigne',
		categorie: 'Viticulture',
		pilier: P4,
		extrait:
			'Une saison entière de traitements sur vigne charentaise, ligne par ligne : mildiou, oïdium, black-rot, du débourrement à la véraison.',
		image: '/images/blog-04-exemple-registre-vigne.webp',
		lecture: 9,
		publie: false
	},
	{
		slug: 'amende-registre-phytosanitaire-absent',
		titre: 'Quelle amende pour un registre phyto absent ou incomplet ? Montants réels',
		categorie: 'Contrôles et sanctions',
		pilier: P5,
		extrait:
			'De 450 € à 30 000 €, réduction des aides PAC, blocage de certification : les sanctions sourcées, sans catastrophisme mais sans détour.',
		image: '/images/blog-05-amende-sanctions.webp',
		lecture: 7,
		publie: false
	},
	{
		slug: 'application-registre-phyto-hors-ligne',
		titre: 'Application registre phyto sans réseau : traiter et saisir là où ça ne capte pas',
		categorie: 'Technique',
		pilier: P3,
		extrait:
			'Dans les vignes de Grande Champagne, le réseau est un luxe. Comment une appli hors ligne enregistre vos traitements et les envoie toute seule au retour du signal.',
		image: '/images/blog-06-application-hors-ligne.webp',
		lecture: 6,
		publie: false
	},
	{
		slug: 'periode-transitoire-registre-2027-2029',
		titre: 'Registre phyto numérique : la période transitoire 2027-2029 expliquée simplement',
		categorie: 'Obligation 2027',
		pilier: P1,
		extrait:
			'Saisie papier tolérée jusqu’à fin 2029, conversion avant le 31 janvier N+1, 10 jours en contrôle : le calendrier détaillé et ce qu’il faut anticiper.',
		image: '/images/blog-07-periode-transitoire.webp',
		lecture: 7,
		publie: false
	},
	{
		slug: 'controle-conditionnalite-pac-registre',
		titre: 'Contrôle conditionnalité PAC : ce que le contrôleur vérifie dans votre registre',
		categorie: 'Contrôles et sanctions',
		pilier: P5,
		extrait:
			'Trois cultures tirées au sort, cohérence produit/dose, conservation 5 ans : le déroulé réel d’un contrôle et comment s’y préparer.',
		image: '/images/blog-08-controle-pac.webp',
		lecture: 8,
		publie: false
	},
	{
		slug: 'mesparcelles-smag-excel-appli-registre',
		titre: 'MesParcelles, Smag, Excel ou appli dédiée : que choisir pour le seul registre ?',
		categorie: 'Technique',
		pilier: P3,
		extrait:
			'Payer 400 à 800 € pour une suite complète quand vous ne voulez qu’un registre ? Comparatif honnête par prix, simplicité et usage mobile.',
		image: '/images/blog-09-comparatif-outils.webp',
		lecture: 9,
		publie: false
	},
	{
		slug: 'certification-environnementale-cognac-registre',
		titre: 'Certification Environnementale Cognac : préparer l’audit côté registre de traitements',
		categorie: 'Viticulture',
		pilier: P4,
		extrait:
			'La CEC, portée par le BNIC, vise 100 % des exploitations certifiées en 2028. Le registre est un critère audité : voici comment l’aborder sereinement.',
		image: '/images/blog-10-cec-cognac.webp',
		lecture: 8,
		publie: false
	},
	{
		slug: 'delai-rentree-parcelle-6h-24h-48h',
		titre: 'Délai de rentrée (6 h, 24 h, 48 h) : règles et bonnes pratiques de traçabilité',
		categorie: 'Technique',
		pilier: P4,
		extrait:
			'6 h par défaut, 24 h ou 48 h selon les mentions de danger : d’où vient le délai de rentrée et comment le garder à portée de main à la saisie.',
		image: '/images/blog-11-delai-rentree.webp',
		lecture: 6,
		publie: false
	},
	{
		slug: 'delai-avant-recolte-dar',
		titre: 'DAR : comprendre le délai avant récolte et le retrouver en un clin d’œil',
		categorie: 'Technique',
		pilier: P4,
		extrait:
			'De 3 à 120 jours selon le produit, le DAR conditionne votre date de récolte. Où le lire dans E-Phy et pourquoi l’avoir sous les yeux dès la saisie.',
		image: '/images/blog-12-dar-delai-avant-recolte.webp',
		lecture: 6,
		publie: false
	},
	{
		slug: 'salarie-traite-qui-remplit-registre',
		titre: 'Mon salarié traite, qui remplit le registre ? Responsabilité et multi-utilisateur',
		categorie: 'Technique',
		pilier: P3,
		extrait:
			'Le salarié pulvérise, l’exploitant reste responsable du registre. Comment tracer qui a saisi quoi, sans ressaisie au bureau.',
		image: '/images/blog-13-salarie-registre.webp',
		lecture: 7,
		publie: false
	},
	{
		slug: 'cout-logiciel-registre-phyto-2027',
		titre: 'Combien coûte vraiment un logiciel de registre phyto en 2027 ? (grille de prix)',
		categorie: 'Technique',
		pilier: P3,
		extrait:
			'Des suites à 400-800 €/an aux micro-SaaS mensuels : la grille de prix réelle du marché, pour un besoin qui se résume au registre.',
		image: '/images/blog-14-prix-logiciel.webp',
		lecture: 7,
		publie: false
	},
	{
		slug: 'calcul-ift-indice-frequence-traitement',
		titre: 'Calculer son IFT : formule, doses de référence et pièges classiques',
		categorie: 'Technique',
		pilier: P1,
		extrait:
			'Dose appliquée × part traitée / dose homologuée : la formule de l’IFT expliquée pas à pas, avec les erreurs qui faussent le résultat.',
		image: '/images/blog-15-calcul-ift.webp',
		lecture: 9,
		publie: false
	},
	{
		slug: 'ephy-verifier-amm-produit',
		titre: 'E-Phy : vérifier l’AMM d’un produit en 2 minutes (tutoriel)',
		categorie: 'Technique',
		pilier: P1,
		extrait:
			'La base E-Phy de l’ANSES fait foi sur l’autorisation d’un produit. Le tutoriel pour vérifier une AMM, un usage et un DAR sans se tromper.',
		image: '/images/blog-16-ephy-verifier-amm.webp',
		lecture: 6,
		publie: false
	},
	{
		slug: 'registre-phytosanitaire-agriculture-biologique',
		titre: 'Registre phyto et agriculture biologique : ce que l’arrêté 2025 change pour les bios',
		categorie: 'Obligation 2027',
		pilier: P1,
		extrait:
			'Les exploitations bio sont concernées : l’arrêté impose désormais la mention du caractère biologique de la production. Ce qu’il faut noter.',
		image: '/images/blog-17-registre-bio.webp',
		lecture: 6,
		publie: false
	},
	{
		slug: 'registre-phyto-eta-prestataire',
		titre: 'ETA et traitements : récupérer des lignes de registre conformes de son prestataire',
		categorie: 'Technique',
		pilier: P3,
		extrait:
			'Quand une entreprise de travaux agricoles traite pour vous, le registre reste votre responsabilité. Comment obtenir des lignes propres et conformes.',
		image: '/images/blog-18-eta-prestataire.webp',
		lecture: 7,
		publie: false
	}
];

/** Articles réellement publiés, dans l'ordre de la liste (aucun pour l'instant). */
export const articlesPublies = articles.filter((a) => a.publie);
