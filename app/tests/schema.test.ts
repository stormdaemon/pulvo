import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase, connexionApp } from './helpers/db';

const sql = () => sqlClient();

beforeAll(async () => {
	await appliquerMigrations();
});

beforeEach(async () => {
	await viderBase();
});

afterAll(async () => {
	await closeDb();
});

// ---------------------------------------------------------------------------
// Utilitaires de fixtures minimales
// ---------------------------------------------------------------------------

async function creerUtilisateur(email = 'jean-marc@example.fr') {
	const [u] = await sql()`
		INSERT INTO utilisateurs (email, mot_de_passe_hash)
		VALUES (${email}, 'hash-factice') RETURNING id`;
	return u.id as string;
}

async function creerExploitation(nom = 'Domaine des Fosses') {
	const [e] = await sql()`
		INSERT INTO exploitations (nom) VALUES (${nom}) RETURNING id`;
	return e.id as string;
}

async function creerParcelle(exploitationId: string, nom = 'Les Fosses') {
	const [p] = await sql()`
		INSERT INTO parcelles (id, exploitation_id, nom, surface_ha, culture,
			cree_le_client, modifie_le_client)
		VALUES (gen_random_uuid(), ${exploitationId}, ${nom}, 1.85, 'Vigne', now(), now())
		RETURNING id`;
	return p.id as string;
}

async function creerProduitLocal(exploitationId: string) {
	const [pl] = await sql()`
		INSERT INTO produits_locaux (id, exploitation_id, nom_saisi,
			cree_le_client, modifie_le_client)
		VALUES (gen_random_uuid(), ${exploitationId}, 'CUIVROL', now(), now())
		RETURNING id`;
	return pl.id as string;
}

function insererTraitement(
	exploitationId: string,
	parcelleId: string,
	produitLocalId: string,
	surcharges: Record<string, unknown> = {}
) {
	const valeurs = {
		date_traitement: '2026-10-12',
		surface_traitee_ha: '1.85',
		volume_traite_l: null as string | null,
		...surcharges
	};
	return sql()`
		INSERT INTO traitements (id, exploitation_id, parcelle_id, produit_nom,
			produit_local_id, dose_valeur, dose_unite, culture, date_traitement,
			surface_traitee_ha, volume_traite_l, auteur_nom,
			cree_le_client, modifie_le_client)
		VALUES (gen_random_uuid(), ${exploitationId}, ${parcelleId}, 'CUIVROL',
			${produitLocalId}, 2.5, 'kg_ha', 'Vigne', ${valeurs.date_traitement},
			${valeurs.surface_traitee_ha}, ${valeurs.volume_traite_l}, 'Jean-Marc',
			now(), now())
		RETURNING id, campagne_id`;
}

// ---------------------------------------------------------------------------
// Structure
// ---------------------------------------------------------------------------

describe('schéma — structure', () => {
	it('contient les 26 tables du document 04', async () => {
		const attendues = [
			'campagnes', 'cultures_reference', 'unites_dose',
			'ephy_produits', 'ephy_noms_alternatifs', 'ephy_usages', 'ephy_synchronisations',
			'formats_export',
			'utilisateurs', 'exploitations', 'membres_exploitation', 'invitations',
			'sessions', 'jetons_action', 'appareils',
			'parcelles', 'produits_locaux', 'traitements', 'revisions', 'conflits_sync',
			'sync_lots', 'sync_operations',
			'abonnements', 'stripe_evenements',
			'exports_generes',
			'suppressions_rgpd'
		];
		const lignes = await sql()`
			SELECT table_name FROM information_schema.tables
			WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`;
		const presentes = lignes.map((l) => l.table_name);
		for (const t of attendues) expect(presentes, `table manquante : ${t}`).toContain(t);
	});

	it('a activé citext, pg_trgm, unaccent et la fonction f_sans_accent', async () => {
		const ext = await sql()`SELECT extname FROM pg_extension`;
		const noms = ext.map((e) => e.extname);
		expect(noms).toContain('citext');
		expect(noms).toContain('pg_trgm');
		expect(noms).toContain('unaccent');
		const [r] = await sql()`SELECT f_sans_accent('Éléphant à l''œuvre') AS s`;
		expect(r.s).toBe("Elephant a l'oeuvre");
	});

	it('a seedé les référentiels : campagnes, unités de dose, formats d’export', async () => {
		const campagnes = await sql()`SELECT id, code FROM campagnes ORDER BY id`;
		expect(campagnes.length).toBeGreaterThanOrEqual(3);
		expect(campagnes.map((c) => c.id)).toContain(2026);

		const unites = await sql()`SELECT code FROM unites_dose`;
		const codes = unites.map((u) => u.code);
		for (const c of ['l_ha', 'kg_ha', 'g_hl', 'l_hl']) expect(codes).toContain(c);

		const formats = await sql()`SELECT code, version FROM formats_export`;
		expect(formats.map((f) => `${f.code}@${f.version}`)).toEqual(
			expect.arrayContaining(['registre_csv@1', 'registre_pdf@1', 'integral_json@1', 'integral_csv@1'])
		);
	});
});

// ---------------------------------------------------------------------------
// Contraintes métier portées par le schéma
// ---------------------------------------------------------------------------

describe('schéma — contraintes', () => {
	it('e-mail utilisateur unique insensible à la casse (citext)', async () => {
		await creerUtilisateur('Jean.Dupont@Gmail.com');
		await expect(creerUtilisateur('jean.dupont@gmail.com')).rejects.toThrow(/duplicate|dupliqu/i);
	});

	it('refuse un SIRET qui ne fait pas 14 chiffres', async () => {
		await expect(sql()`
			INSERT INTO exploitations (nom, siret) VALUES ('X', '123')`).rejects.toThrow();
		await sql()`INSERT INTO exploitations (nom, siret) VALUES ('X', '12345678901234')`;
	});

	it('traitement : exige surface OU volume', async () => {
		const exploitation = await creerExploitation();
		const parcelle = await creerParcelle(exploitation);
		const produit = await creerProduitLocal(exploitation);
		await expect(
			insererTraitement(exploitation, parcelle, produit, {
				surface_traitee_ha: null,
				volume_traite_l: null
			})
		).rejects.toThrow();
		// volume seul : accepté
		await insererTraitement(exploitation, parcelle, produit, {
			surface_traitee_ha: null,
			volume_traite_l: '600'
		});
	});

	it('traitement : exige un rattachement produit (E-Phy ou local)', async () => {
		const exploitation = await creerExploitation();
		const parcelle = await creerParcelle(exploitation);
		await expect(sql()`
			INSERT INTO traitements (id, exploitation_id, parcelle_id, produit_nom,
				dose_valeur, dose_unite, culture, date_traitement, surface_traitee_ha,
				auteur_nom, cree_le_client, modifie_le_client)
			VALUES (gen_random_uuid(), ${exploitation}, ${parcelle}, 'X', 1, 'l_ha',
				'Vigne', '2026-10-12', 1, 'JM', now(), now())`).rejects.toThrow();
	});

	it('trigger : campagne_id est dérivé de la date du traitement', async () => {
		const exploitation = await creerExploitation();
		const parcelle = await creerParcelle(exploitation);
		const produit = await creerProduitLocal(exploitation);
		const [t1] = await insererTraitement(exploitation, parcelle, produit, {
			date_traitement: '2026-10-12' // campagne 2026-2027
		});
		expect(t1.campagne_id).toBe(2026);
		const [t2] = await insererTraitement(exploitation, parcelle, produit, {
			date_traitement: '2026-05-12' // campagne 2025-2026
		});
		expect(t2.campagne_id).toBe(2025);
	});

	it('trigger : une date hors de toute campagne fait échouer l’insertion', async () => {
		const exploitation = await creerExploitation();
		const parcelle = await creerParcelle(exploitation);
		const produit = await creerProduitLocal(exploitation);
		await expect(
			insererTraitement(exploitation, parcelle, produit, { date_traitement: '1999-01-01' })
		).rejects.toThrow();
	});

	it('invitations : une seule invitation active par (exploitation, email)', async () => {
		const exploitation = await creerExploitation();
		const inviter = (jeton: string) => sql()`
			INSERT INTO invitations (exploitation_id, email, jeton_hash, expire_le)
			VALUES (${exploitation}, 'kevin@example.fr', ${jeton}, now() + interval '7 days')`;
		await inviter('h1');
		await expect(inviter('h2')).rejects.toThrow(/duplicate|dupliqu/i);
		// après révocation, une nouvelle invitation redevient possible
		await sql()`UPDATE invitations SET statut = 'revoquee' WHERE jeton_hash = 'h1'`;
		await inviter('h3');
	});

	it('abonnements : un seul abonnement vivant par exploitation', async () => {
		const exploitation = await creerExploitation();
		const inserer = (statut: string, sub: string) => sql()`
			INSERT INTO abonnements (exploitation_id, stripe_customer_id,
				stripe_subscription_id, statut, periode_debut, periode_fin)
			VALUES (${exploitation}, 'cus_x', ${sub}, ${statut}, now(), now() + interval '1 year')`;
		await inserer('actif', 'sub_1');
		await expect(inserer('en_grace', 'sub_2')).rejects.toThrow(/duplicate|dupliqu/i);
		await inserer('expire', 'sub_3'); // un historique expiré ne compte pas
	});

	it('revisions : deux archivages de la même version sont impossibles', async () => {
		const exploitation = await creerExploitation();
		const entite = crypto.randomUUID();
		const archiver = () => sql()`
			INSERT INTO revisions (exploitation_id, entite_type, entite_id, version,
				donnees, origine, modifie_le_client)
			VALUES (${exploitation}, 'traitement', ${entite}, 1, '{}', 'modification', now())`;
		await archiver();
		await expect(archiver()).rejects.toThrow(/duplicate|dupliqu/i);
	});
});

// ---------------------------------------------------------------------------
// Isolation multi-tenant (RLS) et privilèges
// ---------------------------------------------------------------------------

describe('schéma — RLS et rôle applicatif', () => {
	it('pulvo_app ne voit que le tenant posé par SET LOCAL app.exploitation_id', async () => {
		const tenantA = await creerExploitation('Domaine A');
		const tenantB = await creerExploitation('Domaine B');
		await creerParcelle(tenantA, 'Parcelle A');
		await creerParcelle(tenantB, 'Parcelle B');

		const app = connexionApp();
		try {
			// Sans tenant posé : aucune ligne (résultat vide, pas d'erreur)
			const sansTenant = await app`SELECT * FROM parcelles`;
			expect(sansTenant.length).toBe(0);

			// Tenant A posé : uniquement la parcelle A
			const lignesA = await app.begin(async (tx) => {
				await tx`SELECT set_config('app.exploitation_id', ${tenantA}, true)`;
				return tx`SELECT nom FROM parcelles`;
			});
			expect(lignesA.map((l) => l.nom)).toEqual(['Parcelle A']);
		} finally {
			await app.end();
		}
	});

	it('pulvo_app n’a pas le privilège DELETE sur les tables de registre', async () => {
		const tenantA = await creerExploitation('Domaine A');
		await creerParcelle(tenantA);
		const app = connexionApp();
		try {
			await expect(
				app.begin(async (tx) => {
					await tx`SELECT set_config('app.exploitation_id', ${tenantA}, true)`;
					return tx`DELETE FROM parcelles`;
				})
			).rejects.toThrow(/permission|droit/i);
		} finally {
			await app.end();
		}
	});

	it('la purge RGPD en cascade supprime tout le tenant en une instruction', async () => {
		const exploitation = await creerExploitation();
		const parcelle = await creerParcelle(exploitation);
		const produit = await creerProduitLocal(exploitation);
		await insererTraitement(exploitation, parcelle, produit);
		await sql()`DELETE FROM exploitations WHERE id = ${exploitation}`;
		const restants = await sql()`SELECT id FROM traitements`;
		expect(restants.length).toBe(0);
	});
});
