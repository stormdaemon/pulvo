// Métadonnées des 5 pages piliers (docs/02-seo.md § 4.2), partagées entre le
// sitemap, le maillage « Pour aller plus loin » des articles et la grille /blog.

export interface Pilier {
	/** Segment d'URL racine de la page pilier. */
	slug: string;
	/** Titre affiché dans les cartes de maillage. */
	titre: string;
}

export const PILIERS: Record<string, Pilier> = {
	'registre-phytosanitaire-obligatoire-2027': {
		slug: 'registre-phytosanitaire-obligatoire-2027',
		titre: 'Registre phyto obligatoire 2027 : le guide complet'
	},
	'modele-registre-phytosanitaire-excel': {
		slug: 'modele-registre-phytosanitaire-excel',
		titre: 'Modèle Excel de registre phytosanitaire (gratuit)'
	},
	'logiciel-registre-phytosanitaire': {
		slug: 'logiciel-registre-phytosanitaire',
		titre: 'Logiciel de registre phytosanitaire : comparatif 2027'
	},
	'registre-phytosanitaire-viticulture': {
		slug: 'registre-phytosanitaire-viticulture',
		titre: 'Le registre phyto en viticulture'
	},
	'controle-phytosanitaire-sanctions': {
		slug: 'controle-phytosanitaire-sanctions',
		titre: 'Contrôle phyto : déroulé, sanctions, checklist'
	}
};
