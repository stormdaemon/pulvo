/**
 * Validation et normalisation des adresses e-mail, partagées par l'auth,
 * la gestion des membres et le lead magnet (une seule source de vérité).
 */

/** Une arobase, un point, et un TLD d'au moins 2 caractères. */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Forme canonique : sans espaces de bordure et en minuscules. */
export function normaliserEmail(email: string): string {
	return email.trim().toLowerCase();
}

/** `true` si l'adresse (brute) a une forme plausible. */
export function emailValide(email: string): boolean {
	return EMAIL_REGEX.test(email);
}
