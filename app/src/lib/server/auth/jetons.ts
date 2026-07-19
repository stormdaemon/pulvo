import { createHash, randomBytes } from 'node:crypto';

/** Jeton opaque transmis à l'utilisateur (cookie, lien e-mail). 256 bits. */
export function genererJeton(): string {
	return randomBytes(32).toString('base64url');
}

/** Seul le hash est stocké en base : un dump de la base ne vole aucune session. */
export function hacherJeton(jeton: string): string {
	return createHash('sha256').update(jeton).digest('hex');
}
