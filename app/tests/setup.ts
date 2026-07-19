import 'dotenv/config';

// Tous les tests tournent sur la base dédiée pulvo_test : on rebranche
// DATABASE_URL avant que le moindre module serveur ne soit importé.
const urlTest = process.env.DATABASE_URL_TEST;
if (!urlTest) throw new Error('DATABASE_URL_TEST manquante (voir .env.example)');
if (!/_test\b/.test(urlTest)) {
	throw new Error(`Sécurité : DATABASE_URL_TEST ne pointe pas vers une base *_test : ${urlTest}`);
}
process.env.DATABASE_URL = urlTest;
