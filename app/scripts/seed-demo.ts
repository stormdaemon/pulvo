/**
 * Seed de démonstration Pulvo — un compte prêt à présenter (démo commerciale,
 * presse, recette) : exploitation charentaise en viticulture, campagne en cours
 * remplie de traitements réels. IDEMPOTENT : ré-exécuter ne crée aucun doublon
 * (comptes réutilisés, parcelles et traitements sautés s'ils existent déjà).
 *
 * Lancement (depuis app/) :
 *   npx tsx scripts/seed-demo.ts        (ou : npm run seed:demo)
 *
 * Comptes créés (mot de passe identique) :
 *   demo@pulvo.fr   / demo-pulvo-2026   — propriétaire, formule STANDARD
 *   kevin@pulvo.fr  / demo-pulvo-2026   — salarié (membre de l'exploitation)
 *
 * Les traitements visent des produits E-Phy réels du catalogue (bouillie
 * bordelaise, soufre…). Si le catalogue local est vide, le script tente un
 * téléchargement data.gouv.fr ; en cas d'échec il bascule en produits saisis
 * manuellement (la démo reste présentable hors ligne).
 */
import 'dotenv/config';
import { sqlClient, closeDb } from '../src/lib/server/db/client';
import { inscrire, connecter } from '../src/lib/server/auth/service';
import { creerExploitation, obtenirExploitationDe } from '../src/lib/server/registre/exploitations';
import { creerParcelle } from '../src/lib/server/registre/parcelles';
import { creerTraitements } from '../src/lib/server/registre/traitements';
import { rafraichirEphy } from '../src/lib/server/ephy/telechargement';

const MOT_DE_PASSE = 'demo-pulvo-2026';

function journal(message: string) {
	console.log(`[seed-demo] ${message}`);
}

/** Crée le compte s'il n'existe pas, sinon le réutilise. E-mail vérifié dans les deux cas. */
async function assurerUtilisateur(email: string, nomAffiche: string) {
	let utilisateur;
	try {
		({ utilisateur } = await inscrire({ email, motDePasse: MOT_DE_PASSE }));
		journal(`Compte créé : ${email}`);
	} catch (e: unknown) {
		if ((e as { code?: string }).code === 'email_deja_utilise') {
			({ utilisateur } = await connecter({ email, motDePasse: MOT_DE_PASSE }));
			journal(`Compte existant réutilisé : ${email}`);
		} else {
			throw e;
		}
	}
	await sqlClient()`
		UPDATE utilisateurs SET
			email_verifie_le = COALESCE(email_verifie_le, now()),
			nom_affiche = ${nomAffiche}
		WHERE id = ${utilisateur.id}`;
	return utilisateur;
}

// ---------------------------------------------------------------------------
// Parcelles — noms de lieux-dits crédibles de Charente (vignoble de Cognac)
// ---------------------------------------------------------------------------

const PARCELLES: { nom: string; surfaceHa: string; ilot: string }[] = [
	{ nom: 'Chez Bréaud', surfaceHa: '1.85', ilot: '16025001' },
	{ nom: 'Les Brandes', surfaceHa: '2.4', ilot: '16025002' },
	{ nom: 'La Font Balestier', surfaceHa: '1.2', ilot: '16025003' },
	{ nom: 'Le Peu Morin', surfaceHa: '0.95', ilot: '16025004' },
	{ nom: 'La Garenne', surfaceHa: '1.6', ilot: '16025005' },
	{ nom: 'Les Essarts', surfaceHa: '2.1', ilot: '16025006' },
	{ nom: 'La Chapelle', surfaceHa: '0.8', ilot: '16025007' },
	{ nom: 'Le Bois Rond', surfaceHa: '1.45', ilot: '16025008' },
	{ nom: 'Les Plantes', surfaceHa: '1.1', ilot: '16025009' },
	{ nom: 'La Borderie', surfaceHa: '1.75', ilot: '16025010' },
	{ nom: 'Chez Guillon', surfaceHa: '1.3', ilot: '16025011' },
	{ nom: 'La Motte', surfaceHa: '2.2', ilot: '16025012' }
];

// ---------------------------------------------------------------------------
// Plan de traitements de la campagne (avril–juillet 2026, vigne) — produits
// E-Phy réels vérifiés AUTORISE au catalogue du 28/07/2026.
// `auteur` : 'demo' ou 'kevin'.
// ---------------------------------------------------------------------------

interface TraitementPlan {
	date: string;
	amm: string;
	nomSecours: string;
	dose: string;
	unite: 'kg_ha' | 'l_ha';
	usage: string;
	parcelles: string[];
	auteur: 'demo' | 'kevin';
	heure?: string;
	commentaire?: string;
}

const PLAN: TraitementPlan[] = [
	{ date: '2026-04-08', amm: '9500452', nomSecours: 'BOUILLIE BORDELAISE RSR DISPERSS', dose: '2', unite: 'kg_ha', usage: 'Vigne — mildiou', parcelles: ['Chez Bréaud', 'Les Brandes', 'La Font Balestier'], auteur: 'demo', heure: '07:45', commentaire: 'Premier passage, stade 3-4 feuilles.' },
	{ date: '2026-04-09', amm: '9500452', nomSecours: 'BOUILLIE BORDELAISE RSR DISPERSS', dose: '2', unite: 'kg_ha', usage: 'Vigne — mildiou', parcelles: ['Le Peu Morin', 'La Garenne'], auteur: 'demo', heure: '08:10' },
	{ date: '2026-04-22', amm: '2000018', nomSecours: 'THIOVIT JET MICROBILLES', dose: '5', unite: 'kg_ha', usage: 'Vigne — oïdium', parcelles: ['Les Essarts', 'La Chapelle'], auteur: 'demo', heure: '07:30' },
	{ date: '2026-04-23', amm: '2000018', nomSecours: 'THIOVIT JET MICROBILLES', dose: '5', unite: 'kg_ha', usage: 'Vigne — oïdium', parcelles: ['Le Bois Rond', 'Les Plantes', 'La Borderie'], auteur: 'kevin', heure: '09:15' },
	{ date: '2026-05-05', amm: '9300143', nomSecours: 'FOLPAN 80 WDG', dose: '1.5', unite: 'kg_ha', usage: 'Vigne — mildiou', parcelles: ['Chez Bréaud', 'Les Brandes'], auteur: 'demo', heure: '06:50' },
	{ date: '2026-05-06', amm: '9300143', nomSecours: 'FOLPAN 80 WDG', dose: '1.5', unite: 'kg_ha', usage: 'Vigne — mildiou', parcelles: ['La Font Balestier', 'Le Peu Morin', 'La Garenne'], auteur: 'demo', heure: '07:20' },
	{ date: '2026-05-18', amm: '9200214', nomSecours: 'KUMULUS DF', dose: '7.5', unite: 'kg_ha', usage: 'Vigne — oïdium', parcelles: ['Chez Guillon', 'La Motte'], auteur: 'demo', heure: '08:00' },
	{ date: '2026-05-19', amm: '2080098', nomSecours: 'REVUS', dose: '0.4', unite: 'l_ha', usage: 'Vigne — mildiou', parcelles: ['Les Essarts', 'La Chapelle', 'Le Bois Rond'], auteur: 'kevin', heure: '10:05' },
	{ date: '2026-05-20', amm: '2080098', nomSecours: 'REVUS', dose: '0.4', unite: 'l_ha', usage: 'Vigne — mildiou', parcelles: ['Les Plantes', 'La Borderie'], auteur: 'kevin', heure: '08:40' },
	{ date: '2026-06-02', amm: '2250421', nomSecours: 'ZORVEC VINABEL', dose: '0.5', unite: 'l_ha', usage: 'Vigne — mildiou', parcelles: ['Chez Bréaud', 'Les Brandes', 'La Font Balestier'], auteur: 'demo', heure: '07:15', commentaire: 'Nouveau produit essayé cette année.' },
	{ date: '2026-06-03', amm: '2250421', nomSecours: 'ZORVEC VINABEL', dose: '0.5', unite: 'l_ha', usage: 'Vigne — mildiou', parcelles: ['Le Peu Morin', 'La Garenne', 'Les Essarts'], auteur: 'demo', heure: '07:55' },
	{ date: '2026-06-10', amm: '2060050', nomSecours: 'VIVANDO', dose: '0.3', unite: 'l_ha', usage: 'Vigne — oïdium', parcelles: ['La Chapelle', 'Le Bois Rond'], auteur: 'demo', heure: '09:00' },
	{ date: '2026-06-15', amm: '2010513', nomSecours: 'DIPEL DF', dose: '1', unite: 'kg_ha', usage: 'Vigne — vers de la grappe (eudémis)', parcelles: ['Chez Guillon', 'La Motte'], auteur: 'kevin', heure: '18:30', commentaire: 'Passage en soirée, papillons en vol.' },
	{ date: '2026-06-16', amm: '2090136', nomSecours: 'INFINITO', dose: '1.6', unite: 'l_ha', usage: 'Vigne — mildiou', parcelles: ['Les Plantes', 'La Borderie'], auteur: 'demo', heure: '07:10' },
	{ date: '2026-06-25', amm: '9800244', nomSecours: 'TELDOR', dose: '1.5', unite: 'kg_ha', usage: 'Vigne — botrytis', parcelles: ['Chez Bréaud', 'Les Brandes'], auteur: 'demo', heure: '08:25' },
	{ date: '2026-06-26', amm: '2100059', nomSecours: 'PERTINAN', dose: '2.5', unite: 'l_ha', usage: 'Vigne — mildiou', parcelles: ['La Font Balestier', 'Le Peu Morin'], auteur: 'demo', heure: '07:40' },
	{ date: '2026-07-06', amm: '2000018', nomSecours: 'THIOVIT JET MICROBILLES', dose: '5', unite: 'kg_ha', usage: 'Vigne — oïdium', parcelles: ['La Garenne', 'Les Essarts', 'La Chapelle'], auteur: 'kevin', heure: '06:45' },
	{ date: '2026-07-08', amm: '9600025', nomSecours: 'ALIETTE FLASH', dose: '2.5', unite: 'kg_ha', usage: 'Vigne — mildiou', parcelles: ['Le Bois Rond', 'Les Plantes'], auteur: 'demo', heure: '07:05' },
	{ date: '2026-07-15', amm: '2010513', nomSecours: 'DIPEL DF', dose: '1', unite: 'kg_ha', usage: 'Vigne — vers de la grappe (2e génération)', parcelles: ['Chez Guillon', 'La Motte', 'La Borderie'], auteur: 'kevin', heure: '18:50' },
	{ date: '2026-07-20', amm: '9200214', nomSecours: 'KUMULUS DF', dose: '7.5', unite: 'kg_ha', usage: 'Vigne — oïdium', parcelles: ['Chez Bréaud', 'Les Brandes'], auteur: 'demo', heure: '07:30', commentaire: 'Dernier passage avant véraison.' }
];

async function main() {
	const sql = sqlClient();

	// 1. Comptes.
	const demo = await assurerUtilisateur('demo@pulvo.fr', 'Jean-Marc');
	const kevin = await assurerUtilisateur('kevin@pulvo.fr', 'Kevin');

	// 2. Exploitation (créée si absente) + formule STANDARD pour tout montrer.
	let exploitation = await obtenirExploitationDe(demo.id);
	if (!exploitation) {
		exploitation = await creerExploitation(demo.id, {
			nom: 'Domaine des Brandes',
			departement: '16',
			productionPrincipale: 'viticulture'
		});
		journal('Exploitation créée : Domaine des Brandes (16, viticulture)');
	} else {
		journal(`Exploitation existante réutilisée : ${exploitation.nom}`);
	}
	await sql`
		UPDATE exploitations SET
			formule = 'standard',
			formule_expire_le = now() + interval '1 year',
			siret = COALESCE(siret, '82938475600127'),
			modifie_le = now()
		WHERE id = ${exploitation.id}`;
	journal('Formule STANDARD activée (démo, sans Stripe).');

	// 3. Salarié membre de l'exploitation.
	await sql`
		INSERT INTO membres_exploitation (exploitation_id, utilisateur_id, role)
		VALUES (${exploitation.id}, ${kevin.id}, 'membre')
		ON CONFLICT (exploitation_id, utilisateur_id) DO UPDATE SET retire_le = NULL`;
	journal('Kevin rattaché comme salarié (membre).');

	// 4. Parcelles (sautées si déjà présentes).
	const idParParcelle = new Map<string, { id: string; surfaceHa: string }>();
	const existantes = await sql`
		SELECT id, nom, surface_ha FROM parcelles
		WHERE exploitation_id = ${exploitation.id} AND supprime_le IS NULL`;
	if (existantes.length === 0) {
		for (const p of PARCELLES) {
			const cree = await creerParcelle(demo.id, exploitation.id, {
				nom: p.nom,
				surfaceHa: p.surfaceHa,
				culture: 'Vigne',
				referenceIlotPac: p.ilot,
				statutBio: 'conventionnel'
			});
			idParParcelle.set(p.nom, { id: cree.id, surfaceHa: cree.surfaceHa });
		}
		journal(`${PARCELLES.length} parcelles créées.`);
	} else {
		for (const p of existantes) {
			idParParcelle.set(p.nom as string, { id: p.id as string, surfaceHa: String(p.surface_ha) });
		}
		journal(`${existantes.length} parcelles existantes réutilisées.`);
	}

	// 5. Traitements (sautés si la campagne est déjà remplie).
	const [{ nb }] = await sql`
		SELECT count(*)::int AS nb FROM traitements
		WHERE exploitation_id = ${exploitation.id} AND supprime_le IS NULL`;
	if (nb > 0) {
		journal(`${nb} traitements déjà présents — aucune création.`);
	} else {
		// Catalogue E-Phy : recherche des produits du plan par n° AMM.
		const amms = [...new Set(PLAN.map((t) => t.amm))];
		let produits = await sql`
			SELECT id, numero_amm, nom_commercial FROM ephy_produits
			WHERE numero_amm = ANY(${amms})`;
		if (produits.length === 0) {
			journal('Catalogue E-Phy vide — tentative de téléchargement data.gouv.fr…');
			try {
				const r = await rafraichirEphy();
				journal(`Import E-Phy : statut=${r.statut}, ${r.nbProduits ?? '?'} produits.`);
				produits = await sql`
					SELECT id, numero_amm, nom_commercial FROM ephy_produits
					WHERE numero_amm = ANY(${amms})`;
			} catch (e) {
				journal(`Téléchargement E-Phy impossible (${(e as Error).message}) — produits locaux de secours.`);
			}
		}
		const produitParAmm = new Map(produits.map((p) => [p.numero_amm as string, p]));
		const lies = amms.filter((a) => produitParAmm.has(a)).length;
		journal(`Catalogue E-Phy : ${lies}/${amms.length} produits du plan rattachés.`);

		let nbCrees = 0;
		for (const t of PLAN) {
			const catalogue = produitParAmm.get(t.amm);
			const auteurId = t.auteur === 'kevin' ? kevin.id : demo.id;
			const lignes = t.parcelles.map((nom) => {
				const parcelle = idParParcelle.get(nom);
				if (!parcelle) throw new Error(`Parcelle du plan absente : ${nom}`);
				return { parcelleId: parcelle.id, surfaceTraiteeHa: parcelle.surfaceHa };
			});
			const crees = await creerTraitements(auteurId, exploitation.id, {
				lignes,
				produit: catalogue
					? { ephyProduitId: catalogue.id as string }
					: { nomSaisi: t.nomSecours, ammSaisi: t.amm },
				doseValeur: t.dose,
				doseUnite: t.unite,
				usageLibelle: t.usage,
				dateTraitement: t.date,
				heureTraitement: t.heure,
				commentaire: t.commentaire
			});
			nbCrees += crees.length;
		}
		journal(`${PLAN.length} passages enregistrés (${nbCrees} lignes de traitement, avril–juillet 2026).`);
	}

	journal('Terminé. Connexion : demo@pulvo.fr / demo-pulvo-2026 (ou kevin@pulvo.fr, même mot de passe).');
}

main()
	.catch((e) => {
		console.error('[seed-demo] ÉCHEC :', e);
		process.exitCode = 1;
	})
	.finally(() => closeDb());
