import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { derniersEmails, viderBoiteEmails } from '$lib/server/email/mailer';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation } from '$lib/server/registre/exploitations';
import {
	inviterMembre,
	accepterInvitation,
	revoquerInvitation,
	retirerMembre,
	listerMembresEtInvitations
} from '$lib/server/registre/membres';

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

/** Propriétaire d'une exploitation Standard (le tier gratuit n'autorise qu'un utilisateur). */
async function contexteProprietaire(formule: 'gratuit' | 'standard' = 'standard') {
	const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	const exploitation = await creerExploitation(utilisateur.id, {
		nom: 'Domaine des Brandes',
		departement: '16'
	});
	await sql()`UPDATE exploitations SET formule = ${formule}`;
	return { proprietaire: utilisateur, exploitation };
}

describe('membres — invitation (E-22)', () => {
	it('un propriétaire Standard invite par e-mail : jeton haché 7 jours + e-mail envoyé', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();

		const invitation = await inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr');
		expect(invitation.jeton).toBeTruthy();

		// Le jeton en clair n'est jamais stocké : seule sa version hachée est en base.
		const [ligne] = await sql()`SELECT jeton_hash, statut, expire_le, email FROM invitations`;
		expect(ligne.jeton_hash).not.toBe(invitation.jeton);
		expect(ligne.statut).toBe('envoyee');
		expect(ligne.email).toBe('kevin@example.fr');
		const joursValidite = Math.round(
			(new Date(ligne.expire_le).getTime() - Date.now()) / 86_400_000
		);
		expect(joursValidite).toBe(7);

		// Un e-mail part avec le lien d'invitation.
		const emails = derniersEmails();
		expect(emails).toHaveLength(1);
		expect(emails[0].destinataire).toBe('kevin@example.fr');
		expect(emails[0].corps).toContain(`invitation?jeton=${invitation.jeton}`);
	});

	it('seul le propriétaire peut inviter (un membre simple est refusé)', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();
		const { utilisateur: membre } = await inscrire({
			email: 'kevin@example.fr',
			motDePasse: 'tracteur2026!'
		});
		const inv = await inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr');
		await accepterInvitation(membre.id, inv.jeton, 'Kevin');

		await expect(
			inviterMembre(membre.id, exploitation.id, 'autre@example.fr')
		).rejects.toMatchObject({ code: 'acces_refuse' });
	});

	it('double invitation vers la même adresse : erreur métier claire', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();
		await inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr');
		await expect(
			inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr')
		).rejects.toMatchObject({ code: 'invitation_deja_envoyee' });
	});

	it('tier gratuit : la limite d’un seul utilisateur bloque toute invitation', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire('gratuit');
		await expect(
			inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr')
		).rejects.toMatchObject({ code: 'limite_utilisateurs' });
	});

	it('Standard : la limite de 5 utilisateurs (membres + invitations en attente) est respectée', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();
		// Propriétaire = 1. On peut donc ajouter 4 invitations, la 5e dépasse.
		for (let i = 0; i < 4; i++) {
			await inviterMembre(proprietaire.id, exploitation.id, `membre${i}@example.fr`);
		}
		await expect(
			inviterMembre(proprietaire.id, exploitation.id, 'detrop@example.fr')
		).rejects.toMatchObject({ code: 'limite_utilisateurs' });
	});
});

describe('membres — acceptation', () => {
	it('lie le compte connecté à l’exploitation et fixe le nom affiché', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();
		const { utilisateur: kevin } = await inscrire({
			email: 'kevin@example.fr',
			motDePasse: 'tracteur2026!'
		});
		const inv = await inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr');

		await accepterInvitation(kevin.id, inv.jeton, 'Kevin Tracteur');

		const [membre] = await sql()`
			SELECT role, retire_le FROM membres_exploitation
			WHERE exploitation_id = ${exploitation.id} AND utilisateur_id = ${kevin.id}`;
		expect(membre.role).toBe('membre');
		expect(membre.retire_le).toBeNull();
		const [u] = await sql()`SELECT nom_affiche FROM utilisateurs WHERE id = ${kevin.id}`;
		expect(u.nom_affiche).toBe('Kevin Tracteur');
		const [i] = await sql()`SELECT statut FROM invitations WHERE id = ${inv.invitationId}`;
		expect(i.statut).toBe('acceptee');
	});

	it('refuse un jeton inconnu ou expiré', async () => {
		const { utilisateur: kevin } = await inscrire({
			email: 'kevin@example.fr',
			motDePasse: 'tracteur2026!'
		});
		await expect(accepterInvitation(kevin.id, 'jeton-bidon', 'Kevin')).rejects.toMatchObject({
			code: 'invitation_invalide'
		});
	});

	it('refuse l’acceptation par un compte dont l’e-mail ne correspond pas', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();
		const inv = await inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr');
		const { utilisateur: autre } = await inscrire({
			email: 'autre@example.fr',
			motDePasse: 'motdepasse1!'
		});
		await expect(accepterInvitation(autre.id, inv.jeton, 'Autre')).rejects.toMatchObject({
			code: 'invitation_invalide'
		});
	});
});

describe('membres — révocation et retrait', () => {
	it('révoque une invitation en attente', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();
		const inv = await inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr');
		await revoquerInvitation(proprietaire.id, inv.invitationId);
		const [i] = await sql()`SELECT statut FROM invitations WHERE id = ${inv.invitationId}`;
		expect(i.statut).toBe('revoquee');
		// Après révocation, on peut ré-inviter la même adresse.
		await expect(
			inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr')
		).resolves.toBeTruthy();
	});

	it('retire un membre sans DELETE : ses traitements restent (E-22)', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();
		const { utilisateur: kevin } = await inscrire({
			email: 'kevin@example.fr',
			motDePasse: 'tracteur2026!'
		});
		const inv = await inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr');
		await accepterInvitation(kevin.id, inv.jeton, 'Kevin');

		await retirerMembre(proprietaire.id, exploitation.id, kevin.id);

		const [membre] = await sql()`
			SELECT retire_le FROM membres_exploitation
			WHERE exploitation_id = ${exploitation.id} AND utilisateur_id = ${kevin.id}`;
		expect(membre.retire_le).not.toBeNull();
		// La ligne n'est jamais supprimée physiquement.
		const [{ n }] = await sql()`
			SELECT count(*)::int AS n FROM membres_exploitation
			WHERE exploitation_id = ${exploitation.id} AND utilisateur_id = ${kevin.id}`;
		expect(n).toBe(1);
	});

	it('interdit de retirer le propriétaire', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();
		await expect(
			retirerMembre(proprietaire.id, exploitation.id, proprietaire.id)
		).rejects.toMatchObject({ code: 'acces_refuse' });
	});
});

describe('membres — listing', () => {
	it('liste les membres actifs et les invitations en attente', async () => {
		const { proprietaire, exploitation } = await contexteProprietaire();
		await inviterMembre(proprietaire.id, exploitation.id, 'kevin@example.fr');
		const vue = await listerMembresEtInvitations(proprietaire.id, exploitation.id);
		expect(vue.membres).toHaveLength(1);
		expect(vue.membres[0].role).toBe('proprietaire');
		expect(vue.invitations).toHaveLength(1);
		expect(vue.invitations[0].email).toBe('kevin@example.fr');
	});
});
