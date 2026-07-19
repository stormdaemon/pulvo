import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
	resolve: {
		alias: {
			$lib: path.resolve(import.meta.dirname, 'src/lib')
		}
	},
	test: {
		include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
		environment: 'node',
		setupFiles: ['tests/setup.ts'],
		// La base de test est partagée : les fichiers s'exécutent en série
		// pour garder des tests d'intégration déterministes.
		fileParallelism: false,
		coverage: {
			provider: 'v8',
			reporter: ['text', 'html', 'json-summary'],
			include: ['src/lib/server/**', 'src/routes/api/**'],
			// schema.ts est consommé par drizzle-kit à la génération des migrations,
			// pas à l'exécution : il n'a pas de couverture runtime à mesurer.
			exclude: ['**/*.test.ts', 'src/lib/server/db/schema.ts']
		}
	}
});
