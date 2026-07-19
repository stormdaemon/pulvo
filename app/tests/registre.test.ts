import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { inscrire } from '$lib/server/auth/service';
import {
	creerExploitation,
	obtenirExploitationDe,
	modifierExploitation
} from '$lib/server/registre/exploitations';
import {
	creerParcelle,
	listerParcelles,
	modifierParcelle,
	supprimerParcelle
} from '$lib/server/registre/parcelles';
import {
	creerTraitements,
	listerTraitements,
	modifierTraitement,
	supprimerTraitement
} from '$lib/server/registre/traitements';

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

/** Fixture : un utilisateur inscrit avec son exploitation. */
async function contexte(formule: 'gratuit' | 'standard' = 'gratuit') {
	const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	const exploitation = await creerExploitation(utilisateur.id, {
		nom: 'Domaine des Fosses',
		departement: '16',
		productionPrincipale: 'viticulture'
	});
	if (formule === 'standard') {
		await sql()`UPDATE exploitations SET formule = 'standard' WHERE id = ${exploitation.id}`;
	}
	return { utilisateur, exploitation };
}

const parcelleValide = { nom: 'Les Fosses', surfaceHa: '1.85', culture: 'Vigne' };

function traitementValide(parcelleId: string, surcharges: Record<string, unknown> = {}) {
	return {
		lignes: [{ parcelleId, surfaceTraiteeHa: '1.85', ...surcharges }],
		produit: { nomSaisi: 'CUIVROL', ammSaisi: null },
		doseValeur: '2.5',
		doseUnite: 'kg_ha',
		dateTraitement: '2026-06-12',
		heureTraitement: '06:41',
		...surcharges
	};
}

// ---------------------------------------------------------------------------
// Exploitations
// ---------------------------------------------------------------------------

describe('registre — exploitations', () => {
	it("crée l'exploitation à l'onboarding et son créateur devient propriétaire", async () => {
		const { utilisateur, exploitation } = await contexte();
		expect(exploitation.nom).toBe('Domaine des Fosses');
		expect(exploitation.formule).toBe('gratuit');

		const trouvee = await obtenirExploitationDe(utilisateur.id);
		expect(trouvee?.id).toBe(exploitation.id);
		expect(trouvee?.role).toBe('proprietaire');
	});

	it('refuse une seconde exploitation pour le même compte (V1)', async () => {
		const { utilisateur } = await contexte();
		await expect(
			creerExploitation(utilisateur.id, { nom: 'Deuxième domaine' })
		).rejects.toMatchObject({ code: 'acces_refuse' });
	});

	it('modifie le SIRET (14 chiffres exigés) et le nom', async () => {
		const { utilisateur, exploitation } = await contexte();
		await modifierExploitation(utilisateur.id, exploitation.id, {
			siret: '12345678901234',
			nom: 'Domaine renommé'
		});
		const [e] = await sql()`SELECT siret, nom FROM exploitations`;
		expect(e.siret).toBe('12345678901234');
		expect(e.nom).toBe('Domaine renommé');

		await expect(
			modifierExploitation(utilisateur.id, exploitation.id, { siret: '123' })
		).rejects.toMatchObject({ code: 'payload_invalide' });
	});

	it("refuse la modification par un non-membre", async () => {
		const { exploitation } = await contexte();
		const { utilisateur: intrus } = await inscrire({
			email: 'intrus@example.fr',
			motDePasse: 'intrus2026!'
		});
		await expect(
			modifierExploitation(intrus.id, exploitation.id, { nom: 'Piraté' })
		).rejects.toMatchObject({ code: 'acces_refuse' });
	});
});

// ---------------------------------------------------------------------------
// Parcelles et quota free tier
// ---------------------------------------------------------------------------

describe('registre — parcelles', () => {
	it('crée une parcelle et la liste', async () => {
		const { utilisateur, exploitation } = await contexte();
		const parcelle = await creerParcelle(utilisateur.id, exploitation.id, parcelleValide);
		expect(parcelle.nom).toBe('Les Fosses');

		const liste = await listerParcelles(utilisateur.id, exploitation.id);
		expect(liste.map((p) => p.nom)).toEqual(['Les Fosses']);
	});

	it('valide le payload : surface positive requise, nom requis', async () => {
		const { utilisateur, exploitation } = await contexte();
		await expect(
			creerParcelle(utilisateur.id, exploitation.id, { ...parcelleValide, surfaceHa: '-2' })
		).rejects.toMatchObject({ code: 'payload_invalide' });
		await expect(
			creerParcelle(utilisateur.id, exploitation.id, { ...parcelleValide, nom: '  ' })
		).rejects.toMatchObject({ code: 'payload_invalide' });
	});

	it('gratuit : la 4e parcelle active est refusée (quota_parcelles) ; standard : illimité', async () => {
		const { utilisateur, exploitation } = await contexte();
		for (const nom of ['P1', 'P2', 'P3']) {
			await creerParcelle(utilisateur.id, exploitation.id, { ...parcelleValide, nom });
		}
		await expect(
			creerParcelle(utilisateur.id, exploitation.id, { ...parcelleValide, nom: 'P4' })
		).rejects.toMatchObject({ code: 'quota_parcelles' });

		// une parcelle supprimée libère sa place
		const liste = await listerParcelles(utilisateur.id, exploitation.id);
		await supprimerParcelle(utilisateur.id, liste[0].id);
		await creerParcelle(utilisateur.id, exploitation.id, { ...parcelleValide, nom: 'P4' });

		// en standard, pas de quota
		await sql()`UPDATE exploitations SET formule = 'standard'`;
		for (const nom of ['P5', 'P6']) {
			await creerParcelle(utilisateur.id, exploitation.id, { ...parcelleValide, nom });
		}
	});

	it('modification : version incrémentée et ancienne version archivée dans revisions', async () => {
		const { utilisateur, exploitation } = await contexte();
		const parcelle = await creerParcelle(utilisateur.id, exploitation.id, parcelleValide);
		await modifierParcelle(utilisateur.id, parcelle.id, { statutBio: 'conversion' });

		const [p] = await sql()`SELECT version, statut_bio FROM parcelles WHERE id = ${parcelle.id}`;
		expect(p.version).toBe(2);
		expect(p.statut_bio).toBe('conversion');

		const [r] = await sql()`SELECT origine, version, donnees FROM revisions`;
		expect(r.origine).toBe('modification');
		expect(r.version).toBe(1);
		expect(r.donnees.statut_bio).toBe('conventionnel');
	});

	it('suppression douce : la parcelle disparaît des listes mais reste en base', async () => {
		const { utilisateur, exploitation } = await contexte();
		const parcelle = await creerParcelle(utilisateur.id, exploitation.id, parcelleValide);
		await supprimerParcelle(utilisateur.id, parcelle.id);

		expect(await listerParcelles(utilisateur.id, exploitation.id)).toEqual([]);
		const [p] = await sql()`SELECT supprime_le FROM parcelles WHERE id = ${parcelle.id}`;
		expect(p.supprime_le).not.toBeNull();
	});

	it("refuse l'accès aux parcelles d'une autre exploitation", async () => {
		const { exploitation } = await contexte();
		const { utilisateur: intrus } = await inscrire({
			email: 'intrus@example.fr',
			motDePasse: 'intrus2026!'
		});
		await expect(
			creerParcelle(intrus.id, exploitation.id, parcelleValide)
		).rejects.toMatchObject({ code: 'acces_refuse' });
		await expect(listerParcelles(intrus.id, exploitation.id)).rejects.toMatchObject({
			code: 'acces_refuse'
		});
	});
});

// ---------------------------------------------------------------------------
// Traitements
// ---------------------------------------------------------------------------

describe('registre — traitements', () => {
	it('crée un traitement avec instantanés : produit local, statut bio de la parcelle, auteur', async () => {
		const { utilisateur, exploitation } = await contexte();
		const parcelle = await creerParcelle(utilisateur.id, exploitation.id, {
			...parcelleValide,
			statutBio: 'bio'
		});

		const lignes = await creerTraitements(
			utilisateur.id,
			exploitation.id,
			traitementValide(parcelle.id)
		);
		expect(lignes).toHaveLength(1);

		const [t] = await sql()`SELECT * FROM traitements`;
		expect(t.produit_nom).toBe('CUIVROL');
		expect(t.produit_local_id).not.toBeNull();
		expect(t.statut_bio).toBe('bio'); // copié de la parcelle AU MOMENT du traitement
		expect(t.culture).toBe('Vigne');
		expect(t.auteur_nom).toBe('jm'); // repli : partie locale de l'e-mail
		expect(t.campagne_id).toBe(2025); // juin 2026 → campagne 2025-2026
	});

	it('réutilise le produit local existant au lieu d’en créer un doublon', async () => {
		const { utilisateur, exploitation } = await contexte();
		const parcelle = await creerParcelle(utilisateur.id, exploitation.id, parcelleValide);
		await creerTraitements(utilisateur.id, exploitation.id, traitementValide(parcelle.id));
		await creerTraitements(utilisateur.id, exploitation.id, traitementValide(parcelle.id));
		const produits = await sql()`SELECT id FROM produits_locaux`;
		expect(produits).toHaveLength(1);
	});

	it('saisie multi-parcelles : une ligne par parcelle, même groupe_saisie_id', async () => {
		const { utilisateur, exploitation } = await contexte();
		const p1 = await creerParcelle(utilisateur.id, exploitation.id, { ...parcelleValide, nom: 'P1' });
		const p2 = await creerParcelle(utilisateur.id, exploitation.id, {
			...parcelleValide,
			nom: 'P2',
			surfaceHa: '0.9'
		});

		const lignes = await creerTraitements(utilisateur.id, exploitation.id, {
			...traitementValide(p1.id),
			lignes: [
				{ parcelleId: p1.id, surfaceTraiteeHa: '1.85' },
				{ parcelleId: p2.id, surfaceTraiteeHa: '0.9' }
			]
		});
		expect(lignes).toHaveLength(2);
		const groupes = await sql()`SELECT DISTINCT groupe_saisie_id FROM traitements`;
		expect(groupes).toHaveLength(1);
		expect(groupes[0].groupe_saisie_id).not.toBeNull();
	});

	it('valide : dose positive, surface ou volume requis, parcelle appartenant au tenant', async () => {
		const { utilisateur, exploitation } = await contexte();
		const parcelle = await creerParcelle(utilisateur.id, exploitation.id, parcelleValide);

		await expect(
			creerTraitements(utilisateur.id, exploitation.id, {
				...traitementValide(parcelle.id),
				doseValeur: '0'
			})
		).rejects.toMatchObject({ code: 'payload_invalide' });

		await expect(
			creerTraitements(utilisateur.id, exploitation.id, {
				...traitementValide(parcelle.id),
				lignes: [{ parcelleId: parcelle.id }] // ni surface ni volume
			})
		).rejects.toMatchObject({ code: 'payload_invalide' });

		// parcelle d'un autre tenant
		const { utilisateur: autre } = await inscrire({
			email: 'autre@example.fr',
			motDePasse: 'autre2026!'
		});
		const autreExploitation = await creerExploitation(autre.id, { nom: 'Autre domaine' });
		await expect(
			creerTraitements(autre.id, autreExploitation.id, traitementValide(parcelle.id))
		).rejects.toMatchObject({ code: 'acces_refuse' });
	});

	it('refuse un traitement sur une parcelle verrouillée par downgrade', async () => {
		const { utilisateur, exploitation } = await contexte();
		const parcelle = await creerParcelle(utilisateur.id, exploitation.id, parcelleValide);
		await sql()`UPDATE parcelles SET verrouillee_le = now() WHERE id = ${parcelle.id}`;
		await expect(
			creerTraitements(utilisateur.id, exploitation.id, traitementValide(parcelle.id))
		).rejects.toMatchObject({ code: 'parcelle_verrouillee' });
	});

	it('gratuit : lecture limitée à la campagne courante ; standard : tout l’historique', async () => {
		const { utilisateur, exploitation } = await contexte();
		const parcelle = await creerParcelle(utilisateur.id, exploitation.id, parcelleValide);
		// un traitement campagne 2025-2026 (passée) et un campagne 2026-2027 (courante au 16/07/2026 ? non)
		// Au 16/07/2026 la campagne courante est 2025-2026 (01/09/2025 → 31/08/2026).
		await creerTraitements(utilisateur.id, exploitation.id, traitementValide(parcelle.id, {
			dateTraitement: '2026-06-12'
		}));
		await creerTraitements(utilisateur.id, exploitation.id, traitementValide(parcelle.id, {
			dateTraitement: '2025-06-12' // campagne 2024-2025
		}));

		const enGratuit = await listerTraitements(utilisateur.id, exploitation.id, {});
		expect(enGratuit).toHaveLength(1);

		await sql()`UPDATE exploitations SET formule = 'standard'`;
		const enStandard = await listerTraitements(utilisateur.id, exploitation.id, {});
		expect(enStandard).toHaveLength(2);
	});

	it('modification et suppression douce, tracées dans revisions', async () => {
		const { utilisateur, exploitation } = await contexte();
		const parcelle = await creerParcelle(utilisateur.id, exploitation.id, parcelleValide);
		const [ligne] = await creerTraitements(
			utilisateur.id,
			exploitation.id,
			traitementValide(parcelle.id)
		);

		await modifierTraitement(utilisateur.id, ligne.id, { doseValeur: '3.1' });
		const [t] = await sql()`SELECT dose_valeur, version FROM traitements WHERE id = ${ligne.id}`;
		expect(Number(t.dose_valeur)).toBeCloseTo(3.1);
		expect(t.version).toBe(2);

		await supprimerTraitement(utilisateur.id, ligne.id);
		const restants = await listerTraitements(utilisateur.id, exploitation.id, {});
		expect(restants).toHaveLength(0);

		const revisions = await sql()`SELECT origine FROM revisions ORDER BY recu_le`;
		expect(revisions.map((r) => r.origine)).toEqual(['modification', 'suppression']);
	});
});
