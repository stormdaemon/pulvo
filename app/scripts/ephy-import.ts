/**
 * Script CLI d'import/refresh du miroir E-Phy.
 *
 * Lancement (depuis app/) :
 *   npx tsx scripts/ephy-import.ts <produits.csv> <usages.csv> [version]
 *   npx tsx scripts/ephy-import.ts --download [version]
 *
 * Le script est volontairement FIN : la logique (parsing, validation, upsert,
 * rapprochement) vit dans src/lib/server/ephy/* et est couverte par tests/ephy.test.ts.
 * Il se contente de fournir les CSV (fichiers locaux ou téléchargement data.gouv.fr),
 * puis d'appeler importerEphy et rapprocherProduitsLocaux.
 */
import { readFileSync } from 'node:fs';
import 'dotenv/config';
import { importerEphy } from '../src/lib/server/ephy/import';
import { rapprocherProduitsLocaux } from '../src/lib/server/ephy/rapprochement';
import { closeDb } from '../src/lib/server/db/client';

// Jeu open data ANSES E-Phy sur data.gouv.fr (ressources CSV décompressées).
// URLs surchargeables par variables d'environnement pour s'adapter aux évolutions du dataset.
const URL_PRODUITS =
	process.env.EPHY_URL_PRODUITS ??
	'https://www.data.gouv.fr/fr/datasets/r/produits.csv';
const URL_USAGES =
	process.env.EPHY_URL_USAGES ?? 'https://www.data.gouv.fr/fr/datasets/r/usages.csv';

async function telecharger(url: string): Promise<string> {
	const reponse = await fetch(url);
	if (!reponse.ok) throw new Error(`Téléchargement échoué (${reponse.status}) : ${url}`);
	return reponse.text();
}

async function main() {
	const args = process.argv.slice(2);

	let produitsCsv: string;
	let usagesCsv: string;
	let versionSource: string;

	if (args[0] === '--download') {
		versionSource = args[1] ?? new Date().toISOString().slice(0, 10);
		console.log('Téléchargement du jeu E-Phy depuis data.gouv.fr…');
		[produitsCsv, usagesCsv] = await Promise.all([
			telecharger(URL_PRODUITS),
			telecharger(URL_USAGES)
		]);
	} else if (args.length >= 2) {
		produitsCsv = readFileSync(args[0], 'utf8');
		usagesCsv = readFileSync(args[1], 'utf8');
		versionSource = args[2] ?? new Date().toISOString().slice(0, 10);
	} else {
		console.error(
			'Usage :\n' +
				'  npx tsx scripts/ephy-import.ts <produits.csv> <usages.csv> [version]\n' +
				'  npx tsx scripts/ephy-import.ts --download [version]'
		);
		process.exit(2);
		return;
	}

	const resultat = await importerEphy({ produitsCsv, usagesCsv, versionSource });
	console.log('Import :', JSON.stringify(resultat, null, 2));

	if (resultat.statut === 'succes' && !resultat.inchange) {
		const rapprochement = await rapprocherProduitsLocaux();
		console.log(`Rapprochement : ${rapprochement.nbRapproches} produit(s) local(aux) rapproché(s).`);
	}

	await closeDb();
	if (resultat.statut === 'rejetee' || resultat.statut === 'echec') process.exit(1);
}

main().catch(async (e) => {
	console.error('Erreur fatale :', e);
	await closeDb();
	process.exit(1);
});
