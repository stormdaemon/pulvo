/**
 * Jobs quotidiens Pulvo — à programmer via cron (une fois par jour).
 *
 * Lancement (depuis app/) :
 *   npx tsx scripts/jobs-quotidiens.ts
 *
 * Enchaîne les briques déjà couvertes par leurs propres tests unitaires ; ce
 * script se contente de les orchestrer avec une gestion d'erreur propre :
 *   1. échéances d'abonnement (expirations + downgrades) ;
 *   2. rafraîchissement du miroir E-Phy depuis data.gouv.fr ;
 *   3. rapprochement des produits locaux avec le miroir mis à jour.
 *
 * Chaque étape est isolée : l'échec de l'une n'empêche pas les suivantes, et le
 * script sort en code 1 si au moins une étape a échoué (visible par le cron).
 */
import 'dotenv/config';
import { executerJobEcheance } from '../src/lib/server/stripe/service';
import { importerEphy } from '../src/lib/server/ephy/import';
import { rapprocherProduitsLocaux } from '../src/lib/server/ephy/rapprochement';
import { closeDb } from '../src/lib/server/db/client';

const URL_PRODUITS =
	process.env.EPHY_URL_PRODUITS ?? 'https://www.data.gouv.fr/fr/datasets/r/produits.csv';
const URL_USAGES =
	process.env.EPHY_URL_USAGES ?? 'https://www.data.gouv.fr/fr/datasets/r/usages.csv';

function journal(etape: string, message: string) {
	console.log(`[${new Date().toISOString()}] ${etape} — ${message}`);
}

async function etape(nom: string, fn: () => Promise<void>): Promise<boolean> {
	try {
		await fn();
		return true;
	} catch (e) {
		console.error(`[${new Date().toISOString()}] ${nom} — ÉCHEC :`, e);
		return false;
	}
}

async function telecharger(url: string): Promise<string> {
	const reponse = await fetch(url);
	if (!reponse.ok) throw new Error(`Téléchargement échoué (${reponse.status}) : ${url}`);
	return reponse.text();
}

async function main() {
	let succesGlobal = true;

	// 1. Échéances d'abonnement.
	succesGlobal =
		(await etape('echeances', async () => {
			const { nbExpirations } = await executerJobEcheance();
			journal('echeances', `${nbExpirations} abonnement(s) expiré(s) et rétrogradé(s).`);
		})) && succesGlobal;

	// 2. Rafraîchissement E-Phy (+ 3. rapprochement si la base a changé).
	succesGlobal =
		(await etape('ephy', async () => {
			const versionSource = new Date().toISOString().slice(0, 10);
			journal('ephy', 'Téléchargement du jeu E-Phy depuis data.gouv.fr…');
			const [produitsCsv, usagesCsv] = await Promise.all([
				telecharger(URL_PRODUITS),
				telecharger(URL_USAGES)
			]);
			const resultat = await importerEphy({ produitsCsv, usagesCsv, versionSource });
			journal('ephy', `Import : statut=${resultat.statut}${resultat.inchange ? ' (inchangé)' : ''}.`);

			if (resultat.statut === 'succes' && !resultat.inchange) {
				const { nbRapproches } = await rapprocherProduitsLocaux();
				journal('rapprochement', `${nbRapproches} produit(s) local(aux) rapproché(s).`);
			}
		})) && succesGlobal;

	await closeDb();
	if (!succesGlobal) {
		console.error('Au moins une étape a échoué — voir les logs ci-dessus.');
		process.exit(1);
	}
	journal('fin', 'Jobs quotidiens terminés avec succès.');
}

main().catch(async (e) => {
	console.error('Erreur fatale des jobs quotidiens :', e);
	await closeDb();
	process.exit(1);
});
