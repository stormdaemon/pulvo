/**
 * Complément de couverture : endpoints non exercés par les suites principales
 * (invitations, membres, conflits, suppression RGPD, lead magnet) — happy et
 * sad paths. Les services sous-jacents sont testés ailleurs ; on vérifie ici le
 * câblage HTTP (statuts, corps, gardes d'authentification).
 */
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { derniersEmails, viderBoiteEmails } from '$lib/server/email/mailer';
import { demanderSuppression } from '$lib/server/rgpd/suppression';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import { POST as exploitationsPost } from '../src/routes/api/exploitations/+server';
import {
	GET as membresGet,
	POST as membresPost
} from '../src/routes/api/exploitations/[id]/membres/+server';
import { POST as accepterPost } from '../src/routes/api/invitations/accepter/+server';
import { DELETE as invitationDelete } from '../src/routes/api/invitations/[id]/+server';
import { DELETE as membreDelete } from '../src/routes/api/membres/[utilisateurId]/+server';
import { POST as consulterPost } from '../src/routes/api/conflits/[id]/consulter/+server';
import { POST as suppressionDemanderPost } from '../src/routes/api/compte/suppression/demander/+server';
import { POST as suppressionConfirmerPost } from '../src/routes/api/compte/suppression/confirmer/+server';
import { POST as leadMagnetPost } from '../src/routes/api/lead-magnet/+server';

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

/** Inscrit un utilisateur et renvoie ses cookies de session + son id. */
async function inscrireUtilisateur(email: string) {
	const inscription = fabriquerEvent({ body: { email, motDePasse: 'vigne2026!' } });
	const reponse = await inscriptionPost(inscription as never);
	const { utilisateur } = await corps(reponse);
	return { cookies: { pulvo_session: inscription.jar.get('pulvo_session')! }, utilisateur };
}

/** Propriétaire connecté d'une exploitation Standard. */
async function contexteProprietaire() {
	const { cookies, utilisateur } = await inscrireUtilisateur('jm@example.fr');
	const { exploitation } = await corps(
		await exploitationsPost(fabriquerEvent({ cookies, body: { nom: 'Domaine' } }) as never)
	);
	await sql()`UPDATE exploitations SET formule = 'standard' WHERE id = ${exploitation.id}`;
	return { cookies, utilisateur, exploitation };
}

describe('endpoints membres — invitation et listing', () => {
	it('POST : invite un membre (201) et envoie l’e-mail', async () => {
		const { cookies, exploitation } = await contexteProprietaire();
		const reponse = await membresPost(
			fabriquerEvent({
				cookies,
				params: { id: exploitation.id },
				body: { email: 'kevin@example.fr' }
			}) as never
		);
		expect(reponse.status).toBe(201);
		expect((await corps(reponse)).invite).toBe(true);
		expect(derniersEmails()).toHaveLength(1);
		expect(derniersEmails()[0].destinataire).toBe('kevin@example.fr');
	});

	it('POST : 400 payload_invalide si l’e-mail manque', async () => {
		const { cookies, exploitation } = await contexteProprietaire();
		const reponse = await membresPost(
			fabriquerEvent({ cookies, params: { id: exploitation.id }, body: {} }) as never
		);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('payload_invalide');
	});

	it('POST : 401 si non authentifié', async () => {
		const { exploitation } = await contexteProprietaire();
		const reponse = await membresPost(
			fabriquerEvent({ params: { id: exploitation.id }, body: { email: 'x@example.fr' } }) as never
		);
		expect(reponse.status).toBe(401);
	});

	it('GET : liste membres actifs et invitations en attente', async () => {
		const { cookies, exploitation } = await contexteProprietaire();
		await membresPost(
			fabriquerEvent({
				cookies,
				params: { id: exploitation.id },
				body: { email: 'kevin@example.fr' }
			}) as never
		);
		const reponse = await membresGet(
			fabriquerEvent({ method: 'GET', cookies, params: { id: exploitation.id } }) as never
		);
		expect(reponse.status).toBe(200);
		const vue = await corps(reponse);
		expect(vue.membres).toHaveLength(1);
		expect(vue.invitations).toHaveLength(1);
		expect(vue.invitations[0].email).toBe('kevin@example.fr');
	});
});

describe('endpoints invitations — acceptation et révocation', () => {
	it('POST accepter : lie le compte connecté (accepte + exploitationId)', async () => {
		const { cookies: cookiesProprio, exploitation } = await contexteProprietaire();
		await membresPost(
			fabriquerEvent({
				cookies: cookiesProprio,
				params: { id: exploitation.id },
				body: { email: 'kevin@example.fr' }
			}) as never
		);
		const jeton = derniersEmails()[0].corps.match(/invitation\?jeton=([^\s]+)/)![1];

		const { cookies: cookiesKevin } = await inscrireUtilisateur('kevin@example.fr');
		const reponse = await accepterPost(
			fabriquerEvent({
				cookies: cookiesKevin,
				body: { jeton, nomAffiche: 'Kevin' }
			}) as never
		);
		expect(reponse.status).toBe(200);
		const resultat = await corps(reponse);
		expect(resultat.accepte).toBe(true);
		expect(resultat.exploitationId).toBe(exploitation.id);
	});

	it('POST accepter : 400 payload_invalide si le jeton manque', async () => {
		const { cookies } = await inscrireUtilisateur('kevin@example.fr');
		const reponse = await accepterPost(
			fabriquerEvent({ cookies, body: { nomAffiche: 'Kevin' } }) as never
		);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('payload_invalide');
	});

	it('DELETE : révoque une invitation en attente', async () => {
		const { cookies, exploitation } = await contexteProprietaire();
		await membresPost(
			fabriquerEvent({
				cookies,
				params: { id: exploitation.id },
				body: { email: 'kevin@example.fr' }
			}) as never
		);
		const [inv] = await sql()`SELECT id FROM invitations`;
		const reponse = await invitationDelete(
			fabriquerEvent({ method: 'DELETE', cookies, params: { id: inv.id } }) as never
		);
		expect(reponse.status).toBe(200);
		expect((await corps(reponse)).revoquee).toBe(true);
		const [ligne] = await sql()`SELECT statut FROM invitations WHERE id = ${inv.id}`;
		expect(ligne.statut).toBe('revoquee');
	});
});

describe('endpoints membres — retrait', () => {
	it('DELETE : retire un membre (soft delete)', async () => {
		const { cookies: cookiesProprio, exploitation } = await contexteProprietaire();
		await membresPost(
			fabriquerEvent({
				cookies: cookiesProprio,
				params: { id: exploitation.id },
				body: { email: 'kevin@example.fr' }
			}) as never
		);
		const jeton = derniersEmails()[0].corps.match(/invitation\?jeton=([^\s]+)/)![1];
		const { cookies: cookiesKevin, utilisateur: kevin } =
			await inscrireUtilisateur('kevin@example.fr');
		await accepterPost(
			fabriquerEvent({ cookies: cookiesKevin, body: { jeton, nomAffiche: 'Kevin' } }) as never
		);

		const reponse = await membreDelete(
			fabriquerEvent({
				method: 'DELETE',
				cookies: cookiesProprio,
				params: { utilisateurId: kevin.id },
				body: { exploitationId: exploitation.id }
			}) as never
		);
		expect(reponse.status).toBe(200);
		expect((await corps(reponse)).retire).toBe(true);
		const [membre] = await sql()`
			SELECT retire_le FROM membres_exploitation
			WHERE exploitation_id = ${exploitation.id} AND utilisateur_id = ${kevin.id}`;
		expect(membre.retire_le).not.toBeNull();
	});

	it('DELETE : 400 payload_invalide si l’exploitation cible manque', async () => {
		const { cookies, utilisateur } = await contexteProprietaire();
		const reponse = await membreDelete(
			fabriquerEvent({
				method: 'DELETE',
				cookies,
				params: { utilisateurId: utilisateur.id },
				body: {}
			}) as never
		);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('payload_invalide');
	});
});

describe('endpoints conflits — consulter (E-14)', () => {
	/** Insère une révision puis un conflit rattaché à l'exploitation. */
	async function conflitDe(exploitationId: string) {
		const [revision] = await sql()`
			INSERT INTO revisions (exploitation_id, entite_type, entite_id, version, donnees,
				origine, modifie_le_client)
			VALUES (${exploitationId}, 'traitement', gen_random_uuid(), 1, '{}'::jsonb,
				'modification', now())
			RETURNING id, entite_id`;
		const [conflit] = await sql()`
			INSERT INTO conflits_sync (exploitation_id, entite_type, entite_id,
				revision_perdante_id)
			VALUES (${exploitationId}, 'traitement', ${revision.entite_id}, ${revision.id})
			RETURNING id`;
		return conflit.id as string;
	}

	it('POST : marque le conflit consulté (idempotent)', async () => {
		const { cookies, exploitation } = await contexteProprietaire();
		const conflitId = await conflitDe(exploitation.id);

		const reponse = await consulterPost(
			fabriquerEvent({ cookies, params: { id: conflitId } }) as never
		);
		expect(reponse.status).toBe(200);
		expect((await corps(reponse)).consulte).toBe(true);
		const [avant] = await sql()`SELECT consulte_le FROM conflits_sync WHERE id = ${conflitId}`;
		expect(avant.consulte_le).not.toBeNull();

		// Second appel : le horodatage ne bouge pas (COALESCE).
		await consulterPost(fabriquerEvent({ cookies, params: { id: conflitId } }) as never);
		const [apres] = await sql()`SELECT consulte_le FROM conflits_sync WHERE id = ${conflitId}`;
		expect(new Date(apres.consulte_le).getTime()).toBe(new Date(avant.consulte_le).getTime());
	});

	it('POST : 403 pour un utilisateur sans exploitation', async () => {
		const { exploitation } = await contexteProprietaire();
		const conflitId = await conflitDe(exploitation.id);
		const { cookies } = await inscrireUtilisateur('etranger@example.fr');
		const reponse = await consulterPost(
			fabriquerEvent({ cookies, params: { id: conflitId } }) as never
		);
		expect(reponse.status).toBe(403);
		expect((await corps(reponse)).code).toBe('acces_refuse');
	});

	it('POST : 401 si non authentifié', async () => {
		const reponse = await consulterPost(
			fabriquerEvent({ params: { id: crypto.randomUUID() } }) as never
		);
		expect(reponse.status).toBe(401);
	});
});

describe('endpoints suppression RGPD (E-26)', () => {
	it('POST demander : 202 et e-mail de confirmation, sans jamais renvoyer le jeton', async () => {
		const { cookies } = await inscrireUtilisateur('jm@example.fr');
		const reponse = await suppressionDemanderPost(fabriquerEvent({ cookies }) as never);
		expect(reponse.status).toBe(202);
		const resultat = await corps(reponse);
		expect(resultat.envoye).toBe(true);
		expect(resultat).not.toHaveProperty('jeton');
		expect(derniersEmails()).toHaveLength(1);
		expect(derniersEmails()[0].sujet).toContain('suppression');
	});

	it('POST demander : 401 si non authentifié', async () => {
		const reponse = await suppressionDemanderPost(fabriquerEvent({}) as never);
		expect(reponse.status).toBe(401);
	});

	it('POST confirmer : 400 payload_invalide si le jeton manque', async () => {
		const reponse = await suppressionConfirmerPost(fabriquerEvent({ body: {} }) as never);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('payload_invalide');
	});

	it('POST confirmer : 400 jeton_invalide pour un jeton inconnu', async () => {
		const reponse = await suppressionConfirmerPost(
			fabriquerEvent({ body: { jeton: 'jeton-inexistant' } }) as never
		);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('jeton_invalide');
	});

	it('POST confirmer : purge le compte avec un jeton valide (non authentifié par session)', async () => {
		const { utilisateur } = await inscrireUtilisateur('jm@example.fr');
		// Le jeton ne transite que par e-mail : on l'obtient via le service métier.
		const jeton = await demanderSuppression(utilisateur.id);

		const reponse = await suppressionConfirmerPost(
			fabriquerEvent({ body: { jeton } }) as never
		);
		expect(reponse.status).toBe(200);
		expect((await corps(reponse)).supprime).toBe(true);
		const [u] = await sql()`SELECT id FROM utilisateurs WHERE id = ${utilisateur.id}`;
		expect(u).toBeUndefined();
	});
});

describe('endpoint lead-magnet', () => {
	it('POST : accepte une adresse valide', async () => {
		const reponse = await leadMagnetPost(
			fabriquerEvent({ body: { email: 'Jean.Marc@Example.FR', profil: 'viticulteur' } }) as never
		);
		expect(reponse.status).toBe(200);
		expect((await corps(reponse)).recu).toBe(true);
	});

	it('POST : 400 pour une adresse invalide', async () => {
		const reponse = await leadMagnetPost(
			fabriquerEvent({ body: { email: 'pas-un-email' } }) as never
		);
		expect(reponse.status).toBe(400);
		const resultat = await corps(reponse);
		expect(resultat.recu).toBe(false);
		expect(resultat.message).toContain('invalide');
	});

	it('POST : 400 si l’e-mail est absent', async () => {
		const reponse = await leadMagnetPost(fabriquerEvent({ body: {} }) as never);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).recu).toBe(false);
	});
});
