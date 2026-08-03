/*
 * Les 101 départements français (métropole + outre-mer), dans l'ordre
 * d'affichage de la liste de l'onboarding (E-04). Chaque entrée porte les
 * coordonnées de son chef-lieu : elles servent uniquement à pré-sélectionner
 * le département le plus proche quand l'utilisateur touche
 * « Utiliser ma position » — jamais à le géolocaliser précisément.
 */

export interface Departement {
	code: string;
	nom: string;
	/** Latitude / longitude du chef-lieu (approximation suffisante). */
	lat: number;
	lon: number;
}

export const DEPARTEMENTS: Departement[] = [
	{ code: '01', nom: 'Ain', lat: 46.2, lon: 5.22 },
	{ code: '02', nom: 'Aisne', lat: 49.56, lon: 3.62 },
	{ code: '03', nom: 'Allier', lat: 46.57, lon: 3.33 },
	{ code: '04', nom: 'Alpes-de-Haute-Provence', lat: 44.09, lon: 6.24 },
	{ code: '05', nom: 'Hautes-Alpes', lat: 44.56, lon: 6.08 },
	{ code: '06', nom: 'Alpes-Maritimes', lat: 43.7, lon: 7.27 },
	{ code: '07', nom: 'Ardèche', lat: 44.74, lon: 4.6 },
	{ code: '08', nom: 'Ardennes', lat: 49.77, lon: 4.72 },
	{ code: '09', nom: 'Ariège', lat: 42.97, lon: 1.61 },
	{ code: '10', nom: 'Aube', lat: 48.3, lon: 4.07 },
	{ code: '11', nom: 'Aude', lat: 43.21, lon: 2.35 },
	{ code: '12', nom: 'Aveyron', lat: 44.35, lon: 2.57 },
	{ code: '13', nom: 'Bouches-du-Rhône', lat: 43.3, lon: 5.37 },
	{ code: '14', nom: 'Calvados', lat: 49.18, lon: -0.37 },
	{ code: '15', nom: 'Cantal', lat: 44.93, lon: 2.44 },
	{ code: '16', nom: 'Charente', lat: 45.65, lon: 0.16 },
	{ code: '17', nom: 'Charente-Maritime', lat: 46.16, lon: -1.15 },
	{ code: '18', nom: 'Cher', lat: 47.08, lon: 2.4 },
	{ code: '19', nom: 'Corrèze', lat: 45.27, lon: 1.77 },
	{ code: '2A', nom: 'Corse-du-Sud', lat: 41.92, lon: 8.74 },
	{ code: '2B', nom: 'Haute-Corse', lat: 42.7, lon: 9.45 },
	{ code: '21', nom: "Côte-d'Or", lat: 47.32, lon: 5.04 },
	{ code: '22', nom: "Côtes-d'Armor", lat: 48.51, lon: -2.77 },
	{ code: '23', nom: 'Creuse', lat: 46.17, lon: 1.87 },
	{ code: '24', nom: 'Dordogne', lat: 45.18, lon: 0.72 },
	{ code: '25', nom: 'Doubs', lat: 47.24, lon: 6.02 },
	{ code: '26', nom: 'Drôme', lat: 44.93, lon: 4.89 },
	{ code: '27', nom: 'Eure', lat: 49.02, lon: 1.15 },
	{ code: '28', nom: 'Eure-et-Loir', lat: 48.45, lon: 1.49 },
	{ code: '29', nom: 'Finistère', lat: 48.0, lon: -4.1 },
	{ code: '30', nom: 'Gard', lat: 43.84, lon: 4.36 },
	{ code: '31', nom: 'Haute-Garonne', lat: 43.6, lon: 1.44 },
	{ code: '32', nom: 'Gers', lat: 43.65, lon: 0.59 },
	{ code: '33', nom: 'Gironde', lat: 44.84, lon: -0.58 },
	{ code: '34', nom: 'Hérault', lat: 43.61, lon: 3.88 },
	{ code: '35', nom: 'Ille-et-Vilaine', lat: 48.11, lon: -1.68 },
	{ code: '36', nom: 'Indre', lat: 46.81, lon: 1.69 },
	{ code: '37', nom: 'Indre-et-Loire', lat: 47.39, lon: 0.69 },
	{ code: '38', nom: 'Isère', lat: 45.19, lon: 5.72 },
	{ code: '39', nom: 'Jura', lat: 46.67, lon: 5.55 },
	{ code: '40', nom: 'Landes', lat: 43.89, lon: -0.5 },
	{ code: '41', nom: 'Loir-et-Cher', lat: 47.59, lon: 1.33 },
	{ code: '42', nom: 'Loire', lat: 45.44, lon: 4.39 },
	{ code: '43', nom: 'Haute-Loire', lat: 45.04, lon: 3.88 },
	{ code: '44', nom: 'Loire-Atlantique', lat: 47.22, lon: -1.55 },
	{ code: '45', nom: 'Loiret', lat: 47.9, lon: 1.91 },
	{ code: '46', nom: 'Lot', lat: 44.45, lon: 1.44 },
	{ code: '47', nom: 'Lot-et-Garonne', lat: 44.2, lon: 0.62 },
	{ code: '48', nom: 'Lozère', lat: 44.52, lon: 3.5 },
	{ code: '49', nom: 'Maine-et-Loire', lat: 47.47, lon: -0.56 },
	{ code: '50', nom: 'Manche', lat: 49.12, lon: -1.09 },
	{ code: '51', nom: 'Marne', lat: 48.96, lon: 4.36 },
	{ code: '52', nom: 'Haute-Marne', lat: 48.11, lon: 5.14 },
	{ code: '53', nom: 'Mayenne', lat: 48.07, lon: -0.77 },
	{ code: '54', nom: 'Meurthe-et-Moselle', lat: 48.69, lon: 6.18 },
	{ code: '55', nom: 'Meuse', lat: 48.77, lon: 5.16 },
	{ code: '56', nom: 'Morbihan', lat: 47.66, lon: -2.76 },
	{ code: '57', nom: 'Moselle', lat: 49.12, lon: 6.18 },
	{ code: '58', nom: 'Nièvre', lat: 46.99, lon: 3.16 },
	{ code: '59', nom: 'Nord', lat: 50.63, lon: 3.07 },
	{ code: '60', nom: 'Oise', lat: 49.43, lon: 2.08 },
	{ code: '61', nom: 'Orne', lat: 48.43, lon: 0.09 },
	{ code: '62', nom: 'Pas-de-Calais', lat: 50.29, lon: 2.78 },
	{ code: '63', nom: 'Puy-de-Dôme', lat: 45.78, lon: 3.08 },
	{ code: '64', nom: 'Pyrénées-Atlantiques', lat: 43.3, lon: -0.37 },
	{ code: '65', nom: 'Hautes-Pyrénées', lat: 43.23, lon: 0.08 },
	{ code: '66', nom: 'Pyrénées-Orientales', lat: 42.7, lon: 2.89 },
	{ code: '67', nom: 'Bas-Rhin', lat: 48.58, lon: 7.75 },
	{ code: '68', nom: 'Haut-Rhin', lat: 48.08, lon: 7.36 },
	{ code: '69', nom: 'Rhône', lat: 45.76, lon: 4.83 },
	{ code: '70', nom: 'Haute-Saône', lat: 47.62, lon: 6.16 },
	{ code: '71', nom: 'Saône-et-Loire', lat: 46.31, lon: 4.83 },
	{ code: '72', nom: 'Sarthe', lat: 48.0, lon: 0.2 },
	{ code: '73', nom: 'Savoie', lat: 45.57, lon: 5.92 },
	{ code: '74', nom: 'Haute-Savoie', lat: 45.9, lon: 6.13 },
	{ code: '75', nom: 'Paris', lat: 48.86, lon: 2.35 },
	{ code: '76', nom: 'Seine-Maritime', lat: 49.44, lon: 1.1 },
	{ code: '77', nom: 'Seine-et-Marne', lat: 48.54, lon: 2.66 },
	{ code: '78', nom: 'Yvelines', lat: 48.8, lon: 2.13 },
	{ code: '79', nom: 'Deux-Sèvres', lat: 46.32, lon: -0.46 },
	{ code: '80', nom: 'Somme', lat: 49.89, lon: 2.3 },
	{ code: '81', nom: 'Tarn', lat: 43.93, lon: 2.15 },
	{ code: '82', nom: 'Tarn-et-Garonne', lat: 44.02, lon: 1.36 },
	{ code: '83', nom: 'Var', lat: 43.12, lon: 5.93 },
	{ code: '84', nom: 'Vaucluse', lat: 43.95, lon: 4.81 },
	{ code: '85', nom: 'Vendée', lat: 46.67, lon: -1.43 },
	{ code: '86', nom: 'Vienne', lat: 46.58, lon: 0.34 },
	{ code: '87', nom: 'Haute-Vienne', lat: 45.83, lon: 1.26 },
	{ code: '88', nom: 'Vosges', lat: 48.17, lon: 6.45 },
	{ code: '89', nom: 'Yonne', lat: 47.8, lon: 3.57 },
	{ code: '90', nom: 'Territoire de Belfort', lat: 47.64, lon: 6.85 },
	{ code: '91', nom: 'Essonne', lat: 48.63, lon: 2.44 },
	{ code: '92', nom: 'Hauts-de-Seine', lat: 48.89, lon: 2.21 },
	{ code: '93', nom: 'Seine-Saint-Denis', lat: 48.91, lon: 2.45 },
	{ code: '94', nom: 'Val-de-Marne', lat: 48.79, lon: 2.46 },
	{ code: '95', nom: "Val-d'Oise", lat: 49.05, lon: 2.1 },
	{ code: '971', nom: 'Guadeloupe', lat: 16.0, lon: -61.73 },
	{ code: '972', nom: 'Martinique', lat: 14.6, lon: -61.07 },
	{ code: '973', nom: 'Guyane', lat: 4.94, lon: -52.33 },
	{ code: '974', nom: 'La Réunion', lat: -20.88, lon: 55.45 },
	{ code: '976', nom: 'Mayotte', lat: -12.78, lon: 45.23 }
];

/** Minuscules sans accents, pour une recherche tolérante à la frappe. */
export function normaliser(texte: string): string {
	return texte
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '');
}

/** Département dont le chef-lieu est le plus proche (distance euclidienne corrigée de la latitude). */
export function departementLePlusProche(latitude: number, longitude: number): Departement {
	const cosLat = Math.cos((latitude * Math.PI) / 180);
	let meilleur = DEPARTEMENTS[0];
	let meilleureDistance = Infinity;
	for (const d of DEPARTEMENTS) {
		const dLat = d.lat - latitude;
		const dLon = (d.lon - longitude) * cosLat;
		const distance = dLat * dLat + dLon * dLon;
		if (distance < meilleureDistance) {
			meilleureDistance = distance;
			meilleur = d;
		}
	}
	return meilleur;
}
