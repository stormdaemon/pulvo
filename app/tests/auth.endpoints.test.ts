import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent, corps } from './helpers/http';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import { POST as connexionPost } from '../src/routes/api/auth/connexion/+server';
import { POST as deconnexionPost } from '../src/routes/api/auth/deconnexion/+server';
import { GET as moiGet } from '../src/routes/api/auth/moi/+server';
import { POST as verifDemanderPost } from '../src/routes/api/auth/verification/demander/+server';
import { POST as verifConfirmerPost } from '../src/routes/api/auth/verification/confirmer/+server';
import { POST as mdpDemanderPost } from '../src/routes/api/auth/mdp/demander/+server';
import { POST as mdpReinitialiserPost } from '../src/routes/api/auth/mdp/reinitialiser/+server';
import { handle } from '../src/hooks.server';
import { derniersEmails, viderBoiteEmails } from '$lib/server/email/mailer';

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

async function inscrireViaEndpoint(email = 'jm@example.fr', motDePasse = 'vigne2026!') {
	const event = fabriquerEvent({ body: { email, motDePasse } });
	const reponse = await inscriptionPost(event as never);
	return { event, reponse, json: await corps(reponse) };
}

describe('endpoints auth — inscription / connexion', () => {
	it('POST inscription : 201, cookie de session posé, utilisateur renvoyé', async () => {
		const { event, reponse, json } = await inscrireViaEndpoint();
		expect(reponse.status).toBe(201);
		expect(json.utilisateur.email).toBe('jm@example.fr');
		expect(json.utilisateur.motDePasseHash).toBeUndefined();
		expect(event.jar.get('pulvo_session')).toBeTruthy();
	});

	it('POST inscription : 1 e-mail de bienvenue avec un jeton de vérification valide (48 h)', async () => {
		await inscrireViaEndpoint();

		const emails = derniersEmails();
		expect(emails).toHaveLength(1);
		expect(emails[0].destinataire).toBe('jm@example.fr');
		expect(emails[0].sujet).toBe('Bienvenue sur Pulvo — confirmez votre e-mail');
		expect(emails[0].corps).toContain('3 parcelles gratuites');
		expect(emails[0].corps).toContain('valable 48 h');

		// Le jeton du lien confirme réellement l'adresse.
		const jeton = emails[0].corps.match(/verification\?jeton=([A-Za-z0-9_-]+)/)?.[1];
		expect(jeton).toBeTruthy();
		const confirme = fabriquerEvent({ body: { jeton } });
		expect((await verifConfirmerPost(confirme as never)).status).toBe(200);
		const [u] = await sql()`SELECT email_verifie_le FROM utilisateurs`;
		expect(u.email_verifie_le).not.toBeNull();
	});

	it('POST inscription : 409 code email_deja_utilise en doublon', async () => {
		await inscrireViaEndpoint();
		const { reponse, json } = await inscrireViaEndpoint();
		expect(reponse.status).toBe(409);
		expect(json.code).toBe('email_deja_utilise');
		expect(json.message).toMatch(/existe déjà/);
	});

	it('POST inscription : 400 sur payload malformé (pas de JSON)', async () => {
		const event = fabriquerEvent({ body: undefined });
		const reponse = await inscriptionPost(event as never);
		expect(reponse.status).toBe(400);
		expect((await corps(reponse)).code).toBe('payload_invalide');
	});

	it('POST connexion : 200 et cookie ; 401 identifiants_invalides sinon', async () => {
		await inscrireViaEndpoint();
		const ok = fabriquerEvent({ body: { email: 'jm@example.fr', motDePasse: 'vigne2026!' } });
		expect((await connexionPost(ok as never)).status).toBe(200);
		expect(ok.jar.get('pulvo_session')).toBeTruthy();

		const ko = fabriquerEvent({ body: { email: 'jm@example.fr', motDePasse: 'mauvais!!' } });
		const reponse = await connexionPost(ko as never);
		expect(reponse.status).toBe(401);
		expect((await corps(reponse)).code).toBe('identifiants_invalides');
	});
});

describe('endpoints auth — session (hook + moi + déconnexion)', () => {
	it('le hook peuple locals depuis le cookie ; GET moi renvoie l’utilisateur', async () => {
		const { event: inscription } = await inscrireViaEndpoint();
		const jeton = inscription.jar.get('pulvo_session')!;

		const event = fabriquerEvent({ method: 'GET', cookies: { pulvo_session: jeton } });
		await handle({
			event: event as never,
			resolve: async () => new Response('ok')
		} as never);
		expect((event.locals.utilisateur as { email: string }).email).toBe('jm@example.fr');

		const reponse = await moiGet(event as never);
		expect(reponse.status).toBe(200);
		expect((await corps(reponse)).utilisateur.email).toBe('jm@example.fr');
	});

	it('GET moi sans session : 401 non_authentifie', async () => {
		const event = fabriquerEvent({ method: 'GET' });
		const reponse = await moiGet(event as never);
		expect(reponse.status).toBe(401);
		expect((await corps(reponse)).code).toBe('non_authentifie');
	});

	it('POST déconnexion : révoque la session et efface le cookie', async () => {
		const { event: inscription } = await inscrireViaEndpoint();
		const jeton = inscription.jar.get('pulvo_session')!;

		const event = fabriquerEvent({ cookies: { pulvo_session: jeton } });
		const reponse = await deconnexionPost(event as never);
		expect(reponse.status).toBe(204);
		expect(event.jar.get('pulvo_session')).toBeUndefined();

		const [s] = await sql()`SELECT revoquee_le FROM sessions`;
		expect(s.revoquee_le).not.toBeNull();
	});
});

describe('endpoints auth — vérification e-mail et mot de passe oublié', () => {
	it('demander la vérification envoie un e-mail contenant le lien ; confirmer marque vérifié', async () => {
		const { event: inscription, json } = await inscrireViaEndpoint();
		const jeton = inscription.jar.get('pulvo_session')!;

		const demande = fabriquerEvent({
			cookies: { pulvo_session: jeton },
			locals: { utilisateur: json.utilisateur }
		});
		const reponseDemande = await verifDemanderPost(demande as never);
		expect(reponseDemande.status).toBe(202);

		// 1 e-mail de bienvenue à l'inscription + 1 e-mail de vérification ici.
		const emails = derniersEmails();
		expect(emails.length).toBe(2);
		const emailVerif = emails.at(-1)!;
		expect(emailVerif.destinataire).toBe('jm@example.fr');
		expect(emailVerif.sujet).toContain('Confirmez votre adresse e-mail');
		const jetonVerif = emailVerif.corps.match(/jeton=([A-Za-z0-9_-]+)/)?.[1];
		expect(jetonVerif).toBeTruthy();

		const confirme = fabriquerEvent({ body: { jeton: jetonVerif } });
		expect((await verifConfirmerPost(confirme as never)).status).toBe(200);
		const [u] = await sql()`SELECT email_verifie_le FROM utilisateurs`;
		expect(u.email_verifie_le).not.toBeNull();
	});

	it('mdp/demander répond 202 même pour un e-mail inconnu, sans envoyer d’e-mail', async () => {
		await inscrireViaEndpoint();
		// Seul l'e-mail de bienvenue (inscription) est parti pour l'instant.
		expect(derniersEmails().length).toBe(1);

		const inconnu = fabriquerEvent({ body: { email: 'inconnu@example.fr' } });
		expect((await mdpDemanderPost(inconnu as never)).status).toBe(202);
		expect(derniersEmails().length).toBe(1);

		const connu = fabriquerEvent({ body: { email: 'jm@example.fr' } });
		expect((await mdpDemanderPost(connu as never)).status).toBe(202);
		expect(derniersEmails().length).toBe(2);
	});

	it('mdp/reinitialiser change le mot de passe via le jeton reçu par e-mail', async () => {
		await inscrireViaEndpoint();
		await mdpDemanderPost(fabriquerEvent({ body: { email: 'jm@example.fr' } }) as never);
		const jetonMdp = derniersEmails().at(-1)?.corps.match(/jeton=([A-Za-z0-9_-]+)/)?.[1];

		const reinit = fabriquerEvent({ body: { jeton: jetonMdp, motDePasse: 'nouveauMdp1!' } });
		expect((await mdpReinitialiserPost(reinit as never)).status).toBe(200);

		const connexion = fabriquerEvent({
			body: { email: 'jm@example.fr', motDePasse: 'nouveauMdp1!' }
		});
		expect((await connexionPost(connexion as never)).status).toBe(200);
	});
});
