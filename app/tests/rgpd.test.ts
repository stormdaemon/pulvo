import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { derniersEmails, viderBoiteEmails } from '$lib/server/email/mailer';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation } from '$lib/server/registre/exploitations';
import { creerParcelle } from '$lib/server/registre/parcelles';
import { creerTraitements } from '$lib/server/registre/traitements';
import { inviterMembre, accepterInvitation } from '$lib/server/registre/membres';
import {
	demanderSuppression,
	confirmerSuppression,
	hacherEmailRgpd
} from '$lib/server/rgpd/suppression';

const sql = () => sqlClient();

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
	viderBoiteEmails();
});
afterAll(async () => {
	await closeDb();
});

async function proprietaireVerifie(email: string) {
	const { utilisateur } = await inscrire({ email, motDePasse: 'vigne2026!' });
	await sql()`UPDATE utilisateurs SET email_verifie_le = now() WHERE id = ${utilisateur.id}`;
	const exploitation = await creerExploitation(utilisateur.id, {
		nom: 'Domaine des Fosses',
		departement: '16'
	});
	await sql()`UPDATE exploitations SET siret = '12345678901234' WHERE id = ${exploitation.id}`;
	const parcelle = await creerParcelle(utilisateur.id, exploitation.id, {
		nom: 'Les Fosses',
		surfaceHa: '1.85',
		culture: 'Vigne',
		statutBio: 'conventionnel'
	});
	return { utilisateur, exploitation, parcelle };
}

async function traitement(utilisateurId: string, exploitationId: string, parcelleId: string) {
	return creerTraitements(utilisateurId, exploitationId, {
		lignes: [{ parcelleId, surfaceTraiteeHa: '1.85' }],
		produit: { nomSaisi: 'CUPROFIX 30 DISPERSS', ammSaisi: '2100170' },
		doseValeur: '2.5',
		doseUnite: 'kg_ha',
		dateTraitement: '2026-06-12',
		heureTraitement: '06:41'
	});
}

describe('RGPD — demande de suppression (E-26)', () => {
	it('émet un jeton suppression_compte 24 h et envoie l’e-mail de confirmation finale', async () => {
		const { utilisateur } = await proprietaireVerifie('jm@example.fr');
		const jeton = await demanderSuppression(utilisateur.id);
		expect(jeton).toBeTruthy();

		const [j] = await sql()`
			SELECT type, jeton_hash, expire_le FROM jetons_action
			WHERE utilisateur_id = ${utilisateur.id} AND type = 'suppression_compte'`;
		expect(j).toBeTruthy();
		expect(j.jeton_hash).not.toBe(jeton);
		const heures = Math.round((new Date(j.expire_le).getTime() - Date.now()) / 3_600_000);
		expect(heures).toBe(24);

		const emails = derniersEmails();
		expect(emails).toHaveLength(1);
		expect(emails[0].destinataire).toBe('jm@example.fr');
	});
});

describe('RGPD — confirmation, propriétaire (purge cascade)', () => {
	it('vide TOUTES les tables du tenant et journalise la preuve sans donnée personnelle', async () => {
		const { utilisateur, exploitation, parcelle } = await proprietaireVerifie('jm@example.fr');
		await traitement(utilisateur.id, exploitation.id, parcelle.id);

		const jeton = await demanderSuppression(utilisateur.id);
		const resultat = await confirmerSuppression(jeton);
		expect(resultat.proprietaire).toBe(true);
		expect(resultat.exploitationsSupprimees).toBe(1);

		// Cascade totale : plus rien du tenant ni de l'utilisateur.
		const [{ n: nExpl }] = await sql()`SELECT count(*)::int AS n FROM exploitations`;
		const [{ n: nTr }] = await sql()`SELECT count(*)::int AS n FROM traitements`;
		const [{ n: nPar }] = await sql()`SELECT count(*)::int AS n FROM parcelles`;
		const [{ n: nMem }] = await sql()`SELECT count(*)::int AS n FROM membres_exploitation`;
		const [{ n: nSess }] = await sql()`SELECT count(*)::int AS n FROM sessions`;
		const [{ n: nUser }] = await sql()`SELECT count(*)::int AS n FROM utilisateurs`;
		expect([nExpl, nTr, nPar, nMem, nSess, nUser]).toEqual([0, 0, 0, 0, 0, 0]);

		// Preuve RGPD : hash salé, dates, rendez-vous de purge des sauvegardes à +90 j.
		const [preuve] = await sql()`SELECT * FROM suppressions_rgpd`;
		expect(preuve.email_hash).toBe(hacherEmailRgpd('jm@example.fr'));
		expect(preuve.confirmee_le).not.toBeNull();
		expect(preuve.purgee_le).not.toBeNull();
		// purge_sauvegardes_prevue_le est un `date` (précision jour) : selon l'heure
		// de la demande, l'écart calculé vaut 89,x ou 90 — on tolère la troncature.
		const jours =
			(new Date(preuve.purge_sauvegardes_prevue_le).getTime() -
				new Date(preuve.demandee_le).getTime()) /
			86_400_000;
		expect(jours).toBeGreaterThanOrEqual(89);
		expect(jours).toBeLessThanOrEqual(90.5);
	});

	it('marque un abonnement vivant remboursee_rgpd avant la purge (remboursement Stripe = TODO opérationnel)', async () => {
		const { utilisateur, exploitation } = await proprietaireVerifie('jm@example.fr');
		await sql()`
			INSERT INTO abonnements (exploitation_id, stripe_customer_id, stripe_subscription_id,
				statut, periode_debut, periode_fin)
			VALUES (${exploitation.id}, 'cus_test', 'sub_test', 'actif',
				now(), now() + interval '300 days')`;

		const jeton = await demanderSuppression(utilisateur.id);
		const resultat = await confirmerSuppression(jeton);
		// TODO opérationnel documenté : aucun appel Stripe ici ; le remboursement
		// prorata réel est déclenché hors ligne à partir de ce marquage.
		expect(resultat.abonnementsRembourses).toBe(1);
		// La cascade a ensuite supprimé l'abonnement avec l'exploitation.
		const [{ n }] = await sql()`SELECT count(*)::int AS n FROM abonnements`;
		expect(n).toBe(0);
	});
});

describe('RGPD — confirmation, membre simple', () => {
	it('supprime le compte du membre sans toucher au registre d’autrui (auteur_nom subsiste, auteur_id → NULL)', async () => {
		const { utilisateur: proprio, exploitation, parcelle } = await proprietaireVerifie('jm@example.fr');
		await sql()`UPDATE exploitations SET formule = 'standard' WHERE id = ${exploitation.id}`;
		const { utilisateur: kevin } = await inscrire({
			email: 'kevin@example.fr',
			motDePasse: 'tracteur2026!'
		});
		const inv = await inviterMembre(proprio.id, exploitation.id, 'kevin@example.fr');
		await accepterInvitation(kevin.id, inv.jeton, 'Kevin Tracteur');

		// Kevin saisit un traitement dans l'exploitation d'autrui.
		await traitement(kevin.id, exploitation.id, parcelle.id);
		const [avant] = await sql()`
			SELECT auteur_id, auteur_nom FROM traitements WHERE auteur_id = ${kevin.id}`;
		expect(avant.auteur_nom).toBe('Kevin Tracteur');

		const jeton = await demanderSuppression(kevin.id);
		const resultat = await confirmerSuppression(jeton);
		expect(resultat.proprietaire).toBe(false);
		expect(resultat.exploitationsSupprimees).toBe(0);

		// L'exploitation d'autrui et son registre sont intacts.
		const [{ n: nExpl }] = await sql()`SELECT count(*)::int AS n FROM exploitations`;
		expect(nExpl).toBe(1);
		const [tr] = await sql()`
			SELECT auteur_id, auteur_nom FROM traitements WHERE auteur_nom = 'Kevin Tracteur'`;
		expect(tr.auteur_id).toBeNull();
		expect(tr.auteur_nom).toBe('Kevin Tracteur');
		// Le compte de Kevin, lui, a bien disparu.
		const [{ n: nUser }] = await sql()`
			SELECT count(*)::int AS n FROM utilisateurs WHERE id = ${kevin.id}`;
		expect(nUser).toBe(0);
	});
});

describe('RGPD — jeton', () => {
	it('refuse un jeton inconnu ou expiré', async () => {
		await expect(confirmerSuppression('jeton-bidon')).rejects.toMatchObject({
			code: 'jeton_invalide'
		});
	});
});
