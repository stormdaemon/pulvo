<script lang="ts">
	// Équipe (E-22 § Utilisateurs) : liste, invitation, retrait.
	import { onMount } from 'svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { session } from '$lib/client/session.svelte';
	import { afficherToast, etatSync } from '$lib/client/etat.svelte';

	interface Membre {
		utilisateurId?: string;
		invitationId?: string;
		nom: string | null;
		email: string;
		statut: 'actif' | 'invitation';
		role?: string;
	}

	let membres = $state<Membre[]>([]);
	let invitationOuverte = $state(false);
	let emailInvite = $state('');
	let erreur = $state<string | null>(null);
	let chargement = $state(false);
	let retraitEnCours = $state<Membre | null>(null);

	const gratuit = $derived(session.exploitation?.formule === 'gratuit');

	async function charger() {
		if (!session.exploitation) return;
		try {
			const reponse = await fetch(`/api/exploitations/${session.exploitation.id}/membres`);
			if (reponse.ok) {
				const donnees = await reponse.json();
				membres = [
					...(donnees.membres ?? []).map((m: Record<string, string>) => ({
						utilisateurId: m.utilisateurId ?? m.utilisateur_id,
						nom: m.nomAffiche ?? m.nom_affiche ?? null,
						email: m.email,
						role: m.role,
						statut: 'actif' as const
					})),
					...(donnees.invitations ?? []).map((i: Record<string, string>) => ({
						invitationId: i.id,
						nom: null,
						email: i.email,
						statut: 'invitation' as const
					}))
				];
			}
		} catch {
			/* hors ligne : liste indisponible */
		}
	}

	onMount(charger);

	async function inviter(e: SubmitEvent) {
		e.preventDefault();
		if (!session.exploitation) return;
		erreur = null;
		chargement = true;
		try {
			const reponse = await fetch(`/api/exploitations/${session.exploitation.id}/membres`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email: emailInvite })
			});
			if (!reponse.ok) {
				erreur = (await reponse.json()).message;
				return;
			}
			afficherToast(
				`${emailInvite} a été invité. Il pourra saisir des traitements dès qu'il aura accepté.`
			);
			invitationOuverte = false;
			emailInvite = '';
			await charger();
		} catch {
			erreur = "L'invitation nécessite une connexion internet. Réessayez en zone couverte.";
		} finally {
			chargement = false;
		}
	}

	async function retirer(membre: Membre) {
		if (!session.exploitation) return;
		try {
			if (membre.statut === 'invitation') {
				await fetch(`/api/invitations/${membre.invitationId}`, { method: 'DELETE' });
			} else {
				await fetch(`/api/membres/${membre.utilisateurId}`, {
					method: 'DELETE',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ exploitationId: session.exploitation.id })
				});
			}
			retraitEnCours = null;
			afficherToast('C’est fait.');
			await charger();
		} catch {
			erreur = 'Le retrait nécessite une connexion internet.';
		}
	}
</script>

<svelte:head><title>Utilisateurs — Pulvo</title></svelte:head>

<EnTeteApp titre="Utilisateurs" retour="/app/reglages" />

<main>
	{#if gratuit}
		<div class="encart-standard">
			<p>
				Inviter votre salarié ou votre associé nécessite Pulvo Standard (jusqu'à 5 utilisateurs).
			</p>
			<Bouton taille="M" href="/app/abonnement">Découvrir</Bouton>
		</div>
	{/if}

	{#if erreur}<p class="erreur-globale" role="alert">{erreur}</p>{/if}

	<ul>
		{#each membres as membre (membre.email)}
			<li>
				<span class="infos">
					<span class="nom">{membre.nom ?? membre.email.split('@')[0]}</span>
					<span class="email">{membre.email}</span>
				</span>
				{#if membre.statut === 'invitation'}
					<span class="pilule">Invitation envoyée</span>
				{/if}
				{#if membre.role !== 'proprietaire'}
					<button class="retirer" onclick={() => (retraitEnCours = membre)}>Retirer</button>
				{/if}
			</li>
		{/each}
	</ul>

	{#if !gratuit}
		{#if invitationOuverte}
			<form onsubmit={inviter} novalidate>
				<Champ id="email-invite" label="Adresse e-mail" type="email" inputmode="email" bind:valeur={emailInvite} />
				<Bouton type="submit" pleineLargeur {chargement} libelleChargement="Envoi…" desactive={etatSync.horsLigne}>
					Envoyer l'invitation
				</Bouton>
			</form>
		{:else}
			<Bouton pleineLargeur onclick={() => (invitationOuverte = true)}>Inviter un utilisateur</Bouton>
		{/if}
	{/if}
</main>

{#if retraitEnCours}
	<div class="voile" role="dialog" aria-label="Confirmer le retrait">
		<div class="feuille">
			<h2>Retirer {retraitEnCours.nom ?? retraitEnCours.email} ?</h2>
			<p>
				Il ne pourra plus saisir pour cette exploitation. Les traitements qu'il a saisis restent
				dans le registre, à son nom.
			</p>
			<Bouton variante="destructif" pleineLargeur onclick={() => retirer(retraitEnCours!)}>Retirer</Bouton>
			<Bouton variante="secondaire" pleineLargeur onclick={() => (retraitEnCours = null)}>Annuler</Bouton>
		</div>
	</div>
{/if}

<style>
	main {
		flex: 1;
		padding: var(--esp-4);
		max-width: 640px;
		width: 100%;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--esp-5);
	}
	.encart-standard {
		background: var(--couleur-primaire-teinte);
		border-radius: var(--rayon-l);
		padding: var(--esp-4);
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		font-size: 15px;
		line-height: 22px;
	}
	.erreur-globale {
		background: var(--erreur-fond);
		color: var(--erreur-texte);
		padding: var(--esp-3) var(--esp-4);
		border-radius: var(--rayon-m);
		font-size: 15px;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		overflow: hidden;
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--esp-3);
		min-height: 64px;
		padding: var(--esp-3) var(--esp-4);
	}
	li + li {
		border-top: 1px solid var(--bordure);
	}
	.infos {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.nom {
		font-size: 17px;
		font-weight: 600;
	}
	.email {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
	.pilule {
		background: var(--info-fond);
		color: var(--info-texte);
		font-size: 13px;
		padding: 4px 10px;
		border-radius: var(--rayon-plein);
	}
	.retirer {
		background: none;
		border: none;
		color: var(--erreur);
		font-size: 15px;
		min-height: 48px;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
	}
	.voile {
		position: fixed;
		inset: 0;
		background: rgba(28, 36, 32, 0.5);
		z-index: var(--z-bottom-sheet);
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}
	.feuille {
		background: var(--fond-surface);
		border-radius: var(--rayon-xl) var(--rayon-xl) 0 0;
		box-shadow: var(--ombre-3);
		padding: var(--esp-6) var(--esp-4);
		width: 100%;
		max-width: 640px;
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
	}
	.feuille h2 {
		font-size: 19px;
	}
	.feuille p {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
	}
</style>
