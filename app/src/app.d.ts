// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { UtilisateurPublic } from '$lib/server/auth/service';

declare global {
	namespace App {
		interface Locals {
			utilisateur?: UtilisateurPublic;
			sessionId?: string;
			appareilId?: string | null;
		}
	}
}

export {};
