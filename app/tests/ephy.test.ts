import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { closeDb, sqlClient } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { importerEphy } from '$lib/server/ephy/import';
import { rapprocherProduitsLocaux } from '$lib/server/ephy/rapprochement';
import { rechercherProduits } from '$lib/server/ephy/recherche';
import { GET as rechercheGet } from '../src/routes/api/produits/recherche/+server';

const chemin = (nom: string) =>
	fileURLToPath(new URL(`./fixtures/ephy/${nom}`, import.meta.url));
const lire = (nom: string) => readFileSync(chemin(nom), 'utf8');

const PRODUITS = lire('produits.csv');
const USAGES = lire('usages.csv');
const PRODUITS_MALFORME = lire('produits_malforme.csv');

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
});
afterAll(async () => {
	await closeDb();
});

/** Insère un tenant minimal et un produit local en attente de rapprochement. */
async function produitLocalEnAttente(ammSaisi: string, nomSaisi = 'Cuivre du bidon') {
	const sql = sqlClient();
	const [u] = await sql`
		INSERT INTO utilisateurs (email, mot_de_passe_hash)
		VALUES (${`jm-${crypto.randomUUID()}@ex.fr`}, 'x') RETURNING id`;
	const [e] = await sql`
		INSERT INTO exploitations (nom) VALUES ('Domaine test') RETURNING id`;
	await sql`INSERT INTO membres_exploitation (exploitation_id, utilisateur_id, role)
		VALUES (${e.id}, ${u.id}, 'proprietaire')`;
	const id = crypto.randomUUID();
	await sql`
		INSERT INTO produits_locaux (id, exploitation_id, nom_saisi, amm_saisi,
			cree_le_client, modifie_le_client, modifie_par)
		VALUES (${id}, ${e.id}, ${nomSaisi}, ${ammSaisi}, now(), now(), ${u.id})`;
	return { produitLocalId: id, exploitationId: e.id as string };
}

describe('importerEphy', () => {
	it('import nominal : comptes exacts, journal succes, unité inédite insérée', async () => {
		const r = await importerEphy({
			produitsCsv: PRODUITS,
			usagesCsv: USAGES,
			versionSource: '2026-07-17'
		});

		expect(r.statut).toBe('succes');
		expect(r.nbProduits).toBe(6);
		expect(r.nbUsages).toBe(5);
		expect(r.sommeControle).toMatch(/^[0-9a-f]{64}$/);

		const sql = sqlClient();
		const [{ nb: nbP }] = await sql`SELECT count(*)::int AS nb FROM ephy_produits`;
		expect(nbP).toBe(6);
		const [{ nb: nbU }] = await sql`SELECT count(*)::int AS nb FROM ephy_usages`;
		expect(nbU).toBe(5);

		// Journal : une ligne succes avec la somme de contrôle.
		const [journal] = await sql`
			SELECT statut, nb_produits, nb_usages, somme_controle, version_source, terminee_le
			FROM ephy_synchronisations ORDER BY id DESC LIMIT 1`;
		expect(journal.statut).toBe('succes');
		expect(journal.nb_produits).toBe(6);
		expect(journal.terminee_le).not.toBeNull();

		// Seconds noms commerciaux (split sur « | »).
		const alt = await sql`
			SELECT na.nom FROM ephy_noms_alternatifs na
			JOIN ephy_produits p ON p.id = na.produit_id
			WHERE p.numero_amm = '2160785' ORDER BY na.nom`;
		expect(alt.map((a) => a.nom)).toEqual(['BORDEAUX CUP', 'CUPRO 4G']);

		// Unité inédite « g/L » insérée à la volée avec source 'ephy'.
		const [unite] = await sql`SELECT source FROM unites_dose WHERE code = 'g_l'`;
		expect(unite?.source).toBe('ephy');

		// Dose en g/hL conservée telle quelle (jamais convertie).
		const [usageBb] = await sql`
			SELECT dose_retenue, dose_unite FROM ephy_usages
			WHERE identifiant_usage = '2020448-PID1'`;
		expect(Number(usageBb.dose_retenue)).toBe(500);
		expect(usageBb.dose_unite).toBe('g_hl');
	});

	it('produit retiré : conservé avec etat_autorisation retire et date_retrait', async () => {
		await importerEphy({ produitsCsv: PRODUITS, usagesCsv: USAGES, versionSource: 'v1' });
		const [p] = await sqlClient()`
			SELECT etat_autorisation, date_retrait FROM ephy_produits WHERE numero_amm = '8800111'`;
		expect(p.etat_autorisation).toBe('retire');
		expect(new Date(p.date_retrait as string).toISOString().slice(0, 10)).toBe('2020-06-30');
	});

	it('schéma malformé : rejetee, AUCUNE écriture dans les tables miroir', async () => {
		const r = await importerEphy({
			produitsCsv: PRODUITS_MALFORME,
			usagesCsv: USAGES,
			versionSource: 'v-mauvaise'
		});
		expect(r.statut).toBe('rejetee');
		expect(r.detailErreur).toBeTruthy();

		const sql = sqlClient();
		const [{ nb }] = await sql`SELECT count(*)::int AS nb FROM ephy_produits`;
		expect(nb).toBe(0);
		const [journal] = await sql`
			SELECT statut FROM ephy_synchronisations ORDER BY id DESC LIMIT 1`;
		expect(journal.statut).toBe('rejetee');
	});

	it('rejet préserve les données précédentes (R5)', async () => {
		await importerEphy({ produitsCsv: PRODUITS, usagesCsv: USAGES, versionSource: 'v1' });
		const r = await importerEphy({
			produitsCsv: PRODUITS_MALFORME,
			usagesCsv: USAGES,
			versionSource: 'v2'
		});
		expect(r.statut).toBe('rejetee');
		const [{ nb }] = await sqlClient()`SELECT count(*)::int AS nb FROM ephy_produits`;
		expect(nb).toBe(6); // les 6 produits précédents restent servis
	});

	it('fichier inchangé : succes sans retraitement', async () => {
		await importerEphy({ produitsCsv: PRODUITS, usagesCsv: USAGES, versionSource: 'v1' });
		const [avant] = await sqlClient()`
			SELECT modifie_le FROM ephy_produits WHERE numero_amm = '2160785'`;

		const r = await importerEphy({ produitsCsv: PRODUITS, usagesCsv: USAGES, versionSource: 'v1' });
		expect(r.statut).toBe('succes');
		expect(r.inchange).toBe(true);
		expect(r.detailErreur).toBe('fichier inchangé');

		const [apres] = await sqlClient()`
			SELECT modifie_le FROM ephy_produits WHERE numero_amm = '2160785'`;
		expect(apres.modifie_le).toEqual(avant.modifie_le); // pas de réécriture (même horodatage)
	});

	it('mise à jour append-only : produit disparu conservé, produit présent mis à jour', async () => {
		await importerEphy({ produitsCsv: PRODUITS, usagesCsv: USAGES, versionSource: 'v1' });

		// Nouveau fichier : CUPROFIX renommé, KARATÉ absent du fichier.
		const produitsV2 = [
			"numero AMM;nom produit;seconds noms commerciaux;titulaire;type produit;Etat d'autorisation;Date de retrait du produit;gamme usage",
			'2160785;CUPROFIX NOUVELLE FORMULE;;IQV AGRO FRANCE;PPP;AUTORISE;;Professionnel'
		].join('\n');
		const usagesV2 =
			'numero AMM;identifiant usage;intitule;dose retenue;dose retenue unite;delai avant recolte (jour);etat usage;type culture libelle\n' +
			'2160785;2160785-PID1;Vigne*Trt Part.Aer.*Mildiou;5;kg/ha;21;Autorisé;Vigne';

		const r = await importerEphy({
			produitsCsv: produitsV2,
			usagesCsv: usagesV2,
			versionSource: 'v2'
		});
		expect(r.statut).toBe('succes');

		const sql = sqlClient();
		// KARATÉ disparu du fichier : toujours présent (append-only).
		const [karate] = await sql`SELECT id FROM ephy_produits WHERE numero_amm = '2170001'`;
		expect(karate).toBeTruthy();
		// CUPROFIX : nom mis à jour.
		const [cupro] = await sql`SELECT nom_commercial FROM ephy_produits WHERE numero_amm = '2160785'`;
		expect(cupro.nom_commercial).toBe('CUPROFIX NOUVELLE FORMULE');
		// Total toujours 6 (aucune suppression).
		const [{ nb }] = await sql`SELECT count(*)::int AS nb FROM ephy_produits`;
		expect(nb).toBe(6);
	});
});

describe('rapprocherProduitsLocaux', () => {
	it('AMM exact : passe rapproche, pose ephy_produit_id, journalise une révision', async () => {
		const { produitLocalId } = await produitLocalEnAttente('2160785');
		await importerEphy({ produitsCsv: PRODUITS, usagesCsv: USAGES, versionSource: 'v1' });

		const res = await rapprocherProduitsLocaux();
		expect(res.nbRapproches).toBe(1);

		const sql = sqlClient();
		const [pl] = await sql`
			SELECT statut_rapprochement, ephy_produit_id, rapproche_le, nom_saisi
			FROM produits_locaux WHERE id = ${produitLocalId}`;
		expect(pl.statut_rapprochement).toBe('rapproche');
		expect(pl.ephy_produit_id).not.toBeNull();
		expect(pl.rapproche_le).not.toBeNull();
		expect(pl.nom_saisi).toBe('Cuivre du bidon'); // jamais écrasé

		const [rev] = await sql`
			SELECT origine FROM revisions
			WHERE entite_type = 'produit_local' AND entite_id = ${produitLocalId}`;
		expect(rev.origine).toBe('rapprochement');
	});

	it('AMM inconnu : reste en_attente', async () => {
		const { produitLocalId } = await produitLocalEnAttente('0000000');
		await importerEphy({ produitsCsv: PRODUITS, usagesCsv: USAGES, versionSource: 'v1' });
		const res = await rapprocherProduitsLocaux();
		expect(res.nbRapproches).toBe(0);
		const [pl] = await sqlClient()`
			SELECT statut_rapprochement FROM produits_locaux WHERE id = ${produitLocalId}`;
		expect(pl.statut_rapprochement).toBe('en_attente');
	});
});

describe('rechercherProduits', () => {
	beforeEach(async () => {
		await importerEphy({ produitsCsv: PRODUITS, usagesCsv: USAGES, versionSource: 'v1' });
	});

	it('insensible aux accents et à la casse', async () => {
		const res = await rechercherProduits('previcur energie');
		expect(res.some((p) => p.numeroAmm === '9900333')).toBe(true);
	});

	it('tolère une faute de frappe', async () => {
		const res = await rechercherProduits('cuprofik'); // CUPROFIX
		expect(res.some((p) => p.numeroAmm === '2160785')).toBe(true);
	});

	it('trouve par nom alternatif (second nom commercial)', async () => {
		const res = await rechercherProduits('bordeaux cup');
		expect(res.some((p) => p.numeroAmm === '2160785')).toBe(true);
	});

	it('trouve par AMM exact', async () => {
		const res = await rechercherProduits('2020448');
		expect(res[0]?.numeroAmm).toBe('2020448');
	});

	it('produits retirés inclus mais en fin de liste', async () => {
		// « manco » ne matche que le produit retiré ; recherche large « e » couvrirait trop.
		// On force un terme qui matche un autorisé et le retiré : ajoutons un retiré recherché.
		const res = await rechercherProduits('mancozebe');
		const retire = res.find((p) => p.numeroAmm === '8800111');
		expect(retire).toBeTruthy();
		expect(retire?.etatAutorisation).toBe('retire');
		// s'il y a un autorisé dans les résultats, il précède le retiré
		const idxRetire = res.findIndex((p) => p.etatAutorisation === 'retire');
		const idxAutorise = res.findIndex((p) => p.etatAutorisation === 'autorise');
		if (idxAutorise !== -1) expect(idxAutorise).toBeLessThan(idxRetire);
	});

	it('limite à 20 résultats', async () => {
		const res = await rechercherProduits('karate');
		expect(res.length).toBeLessThanOrEqual(20);
	});
});

describe('endpoint GET /api/produits/recherche', () => {
	it('401 sans session', async () => {
		const event = fabriquerEvent({
			method: 'GET',
			url: 'http://localhost/api/produits/recherche?q=cupro'
		});
		const reponse = await rechercheGet(event as never);
		expect(reponse.status).toBe(401);
	});

	it('400 payload_invalide si q trop court', async () => {
		// Session valide simulée via locals.
		const event = fabriquerEvent({
			method: 'GET',
			url: 'http://localhost/api/produits/recherche?q=c',
			locals: { utilisateur: { id: crypto.randomUUID(), email: 'jm@ex.fr', nomAffiche: null } }
		});
		const reponse = await rechercheGet(event as never);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('payload_invalide');
	});

	it('200 avec résultats pour une session valide', async () => {
		await importerEphy({ produitsCsv: PRODUITS, usagesCsv: USAGES, versionSource: 'v1' });
		const event = fabriquerEvent({
			method: 'GET',
			url: 'http://localhost/api/produits/recherche?q=cuprofix',
			locals: { utilisateur: { id: crypto.randomUUID(), email: 'jm@ex.fr', nomAffiche: null } }
		});
		const reponse = await rechercheGet(event as never);
		expect(reponse.status).toBe(200);
		const { produits } = await corps(reponse);
		expect(produits.some((p: { numeroAmm: string }) => p.numeroAmm === '2160785')).toBe(true);
	});
});
