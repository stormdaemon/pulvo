import { sqlClient } from '$lib/server/db/client';
import { Erreurs } from '$lib/server/erreurs';

export interface ResultatRecherche {
	id: string;
	numeroAmm: string;
	nomCommercial: string;
	etatAutorisation: 'autorise' | 'retire';
	dateRetrait: string | null;
	score: number;
}

const MIN_CARACTERES = 2;
const LIMITE = 20;
const SEUIL_SIMILARITE = 0.25;

/**
 * Recherche produit tolérante (E-10, doc 04 § 2.4-2.5) :
 * - insensible à la casse et aux accents via `f_sans_accent(lower(...))` ;
 * - tolérante à la faute de frappe via `similarity()` (pg_trgm) et préfixe ILIKE ;
 * - couvre `nom_commercial`, les noms alternatifs et le `numero_amm` exact ;
 * - produits retirés inclus mais rejetés EN FIN de liste ;
 * - limitée à 20 résultats.
 *
 * `q` doit faire au moins 2 caractères, sinon `payload_invalide` (400).
 */
export async function rechercherProduits(q: string): Promise<ResultatRecherche[]> {
	const terme = q.trim();
	if (terme.length < MIN_CARACTERES) {
		throw Erreurs.payloadInvalide('Saisissez au moins 2 caractères pour rechercher un produit.');
	}

	const sql = sqlClient();
	// Motif de préfixe pour le ILIKE (caractères spéciaux LIKE échappés).
	const prefixe = terme.replace(/[\\%_]/g, '\\$&') + '%';

	const lignes = await sql`
		SELECT p.id, p.numero_amm, p.nom_commercial, p.etat_autorisation, p.date_retrait,
			GREATEST(
				similarity(f_sans_accent(lower(p.nom_commercial)), f_sans_accent(lower(${terme}))),
				COALESCE((
					SELECT max(similarity(f_sans_accent(lower(na.nom)), f_sans_accent(lower(${terme}))))
					FROM ephy_noms_alternatifs na WHERE na.produit_id = p.id
				), 0),
				CASE WHEN p.numero_amm = ${terme} THEN 1 ELSE 0 END
			) AS score
		FROM ephy_produits p
		WHERE
			p.numero_amm = ${terme}
			OR similarity(f_sans_accent(lower(p.nom_commercial)), f_sans_accent(lower(${terme}))) >= ${SEUIL_SIMILARITE}
			OR f_sans_accent(lower(p.nom_commercial)) LIKE f_sans_accent(lower(${prefixe}))
			OR EXISTS (
				SELECT 1 FROM ephy_noms_alternatifs na
				WHERE na.produit_id = p.id
					AND (
						similarity(f_sans_accent(lower(na.nom)), f_sans_accent(lower(${terme}))) >= ${SEUIL_SIMILARITE}
						OR f_sans_accent(lower(na.nom)) LIKE f_sans_accent(lower(${prefixe}))
					)
			)
		ORDER BY (p.etat_autorisation = 'retire') ASC, score DESC, p.nom_commercial ASC
		LIMIT ${LIMITE}`;

	return lignes.map((l) => ({
		id: l.id as string,
		numeroAmm: l.numero_amm as string,
		nomCommercial: l.nom_commercial as string,
		etatAutorisation: l.etat_autorisation as 'autorise' | 'retire',
		dateRetrait: (l.date_retrait as string | null) ?? null,
		score: Number(l.score)
	}));
}
