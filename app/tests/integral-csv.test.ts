/**
 * Export intégral CSV (E-25, anti-lock-in) : ZIP d'un CSV par table du tenant,
 * branché dans genererExport via le format `integral_csv` v1 (seedé en 0002).
 */
import { unzipSync, strFromU8 } from 'fflate';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { sqlClient, closeDb } from '$lib/server/db/client';
import { appliquerMigrations, viderBase } from './helpers/db';
import { fabriquerEvent } from './helpers/http';
import { inscrire } from '$lib/server/auth/service';
import { creerExploitation } from '$lib/server/registre/exploitations';
import { creerParcelle } from '$lib/server/registre/parcelles';
import { creerTraitements } from '$lib/server/registre/traitements';
import { genererExport } from '$lib/server/exports/service';
import { POST as inscriptionPost } from '../src/routes/api/auth/inscription/+server';
import { POST as exploitationsPost } from '../src/routes/api/exploitations/+server';
import { POST as exportsPost } from '../src/routes/api/exploitations/[id]/exports/+server';

beforeAll(async () => {
	await appliquerMigrations();
});
beforeEach(async () => {
	await viderBase();
});
afterAll(async () => {
	await closeDb();
});

async function contexte() {
	const { utilisateur } = await inscrire({ email: 'jm@example.fr', motDePasse: 'vigne2026!' });
	await sqlClient()`UPDATE utilisateurs SET email_verifie_le = now()`;
	const exploitation = await creerExploitation(utilisateur.id, { nom: 'Domaine des Brandes' });
	await sqlClient()`UPDATE exploitations SET siret = '82938475600127'`;
	const parcelle = await creerParcelle(utilisateur.id, exploitation.id, {
		nom: 'Chez Bréaud',
		surfaceHa: '1.85',
		culture: 'Vigne',
		referenceIlotPac: '16025001'
	});
	await creerTraitements(utilisateur.id, exploitation.id, {
		lignes: [{ parcelleId: parcelle.id, surfaceTraiteeHa: '1.85' }],
		produit: { nomSaisi: 'BOUILLIE BORDELAISE RSR DISPERSS', ammSaisi: '9500452' },
		doseValeur: '2',
		doseUnite: 'kg_ha',
		usageLibelle: 'Vigne — mildiou',
		dateTraitement: '2026-06-12'
	});
	return { utilisateur, exploitation };
}

describe('genererExport — integral_csv v1', () => {
	it('produit un ZIP avec un CSV par table, contenu fidèle', async () => {
		const { utilisateur, exploitation } = await contexte();
		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'integral',
			formatCode: 'integral_csv',
			formatVersion: 1
		});

		expect(resultat.nomFichier).toBe('pulvo-integral-csv-v1.zip');
		expect(resultat.typeMime).toBe('application/zip');
		expect(resultat.sommeControle).toMatch(/^[a-f0-9]{64}$/);
		expect(resultat.contenu).toBeInstanceOf(Uint8Array);

		const fichiers = unzipSync(resultat.contenu as unknown as Uint8Array);
		expect(Object.keys(fichiers).sort()).toEqual([
			'exploitation.csv',
			'exports_generes.csv',
			'membres.csv',
			'parcelles.csv',
			'produits_locaux.csv',
			'revisions.csv',
			'traitements.csv'
		]);

		const exploitationCsv = strFromU8(fichiers['exploitation.csv']);
		expect(exploitationCsv).toContain('82938475600127');
		expect(exploitationCsv).toContain('Domaine des Brandes');

		const traitementsCsv = strFromU8(fichiers['traitements.csv']);
		const lignes = traitementsCsv.trim().split('\n');
		expect(lignes[0]).toContain('produit_nom');
		expect(lignes).toHaveLength(2); // en-tête + 1 traitement
		expect(lignes[1]).toContain('BOUILLIE BORDELAISE RSR DISPERSS');
		expect(lignes[1]).toContain('9500452');

		// L'export est journalisé avec le bon format.
		const [journal] = await sqlClient()`
			SELECT format_code, format_version, type, nb_traitements FROM exports_generes`;
		expect(journal.format_code).toBe('integral_csv');
		expect(journal.type).toBe('integral');
		expect(journal.nb_traitements).toBe(1);
	});

	it('tables vides : en-têtes de secours présents quand même', async () => {
		const { utilisateur } = await inscrire({ email: 'vide@example.fr', motDePasse: 'vigne2026!' });
		await sqlClient()`UPDATE utilisateurs SET email_verifie_le = now()`;
		const exploitation = await creerExploitation(utilisateur.id, { nom: 'Vide' });
		const resultat = await genererExport(utilisateur.id, exploitation.id, {
			type: 'integral',
			formatCode: 'integral_csv',
			formatVersion: 1
		});
		const fichiers = unzipSync(resultat.contenu as unknown as Uint8Array);
		expect(strFromU8(fichiers['traitements.csv'])).toContain('produit_nom');
		expect(strFromU8(fichiers['parcelles.csv'])).toContain('surface_ha');
	});

	it('rejette un format de registre demandé en type integral (400)', async () => {
		const { utilisateur, exploitation } = await contexte();
		await expect(
			genererExport(utilisateur.id, exploitation.id, {
				type: 'integral',
				formatCode: 'registre_csv',
				formatVersion: 1
			})
		).rejects.toMatchObject({ code: 'payload_invalide' });
	});

	it('l’endpoint sert le ZIP en téléchargement', async () => {
		const inscription = fabriquerEvent({ body: { email: 'jm@example.fr', motDePasse: 'vigne2026!' } });
		await inscriptionPost(inscription as never);
		const cookies = { pulvo_session: inscription.jar.get('pulvo_session')! };
		const { exploitation } = await (await exploitationsPost(
			fabriquerEvent({ cookies, body: { nom: 'Domaine' } }) as never
		)).json();
		await sqlClient()`UPDATE utilisateurs SET email_verifie_le = now()`;

		const reponse = await exportsPost(
			fabriquerEvent({
				cookies,
				params: { id: exploitation.id },
				body: { type: 'integral', formatCode: 'integral_csv', formatVersion: 1 }
			}) as never
		);
		expect(reponse.status).toBe(200);
		expect(reponse.headers.get('content-type')).toBe('application/zip');
		expect(reponse.headers.get('content-disposition')).toContain('pulvo-integral-csv-v1.zip');
		const zip = unzipSync(new Uint8Array(await reponse.arrayBuffer()));
		expect(Object.keys(zip)).toContain('exploitation.csv');
	});
});
