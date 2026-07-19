/**
 * Fabrique d'événements SvelteKit minimaux pour tester les handlers +server.ts
 * sans démarrer de serveur HTTP. Seuls request/cookies/locals/params sont utilisés
 * par nos handlers, qui restent volontairement minces.
 */
export interface EventTest {
	request: Request;
	cookies: {
		get(nom: string): string | undefined;
		set(nom: string, valeur: string, opts?: unknown): void;
		delete(nom: string, opts?: unknown): void;
	};
	locals: Record<string, unknown>;
	params: Record<string, string>;
	url: URL;
	jar: Map<string, string>;
}

export function fabriquerEvent(options: {
	method?: string;
	url?: string;
	body?: unknown;
	cookies?: Record<string, string>;
	locals?: Record<string, unknown>;
	params?: Record<string, string>;
}): EventTest {
	const jar = new Map(Object.entries(options.cookies ?? {}));
	const url = new URL(options.url ?? 'http://localhost/api');
	return {
		request: new Request(url, {
			method: options.method ?? 'POST',
			headers: { 'content-type': 'application/json' },
			body: options.body === undefined ? undefined : JSON.stringify(options.body)
		}),
		cookies: {
			get: (nom) => jar.get(nom),
			set: (nom, valeur) => jar.set(nom, valeur),
			delete: (nom) => jar.delete(nom)
		},
		locals: options.locals ?? {},
		params: options.params ?? {},
		url,
		jar
	};
}

export async function corps(reponse: Response) {
	return reponse.json();
}
