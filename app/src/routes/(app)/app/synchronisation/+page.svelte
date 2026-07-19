<script lang="ts">
	// E-13 — « Envoi et synchronisation » : le seul écran où le mot
	// « synchronisation » est autorisé. Factuel et apaisant, lisible à voix haute.
	import { onMount } from 'svelte';
	import { Check } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import BadgeSync from '$lib/composants/BadgeSync.svelte';
	import { ouvrirBaseLocale, type OperationLocale, type TraitementLocal, type ConflitLocal } from '$lib/client/db';
	import { dateFr } from '$lib/client/dates';
	import { etatSync, lancerSynchronisation, rafraichirCompteurs } from '$lib/client/etat.svelte';

	const db = ouvrirBaseLocale();
	let operations = $state<OperationLocale[]>([]);
	let aVerifier = $state<TraitementLocal[]>([]);
	let conflits = $state<ConflitLocal[]>([]);
	let versionEphy = $state<string | null>(null);
	let envoiEnCours = $state(false);

	async function charger() {
		operations = await db.operations.orderBy('ordre').toArray();
		aVerifier = await db.traitements.filter((t) => t._statut === 'a_verifier').toArray();
		conflits = await db.conflits.toArray();
		versionEphy = (await db.meta.get('version_ephy'))?.valeur ?? null;
	}

	onMount(charger);

	async function envoyerMaintenant() {
		envoiEnCours = true;
		try {
			await lancerSynchronisation();
			await charger();
			await rafraichirCompteurs();
		} finally {
			envoiEnCours = false;
		}
	}

	function decrire(op: OperationLocale): string {
		const type = op.entiteType === 'traitement' ? 'Traitement' : op.entiteType === 'parcelle' ? 'Parcelle' : 'Produit';
		const nom = (op.chargeUtile.produit_nom ?? op.chargeUtile.nom ?? op.chargeUtile.nom_saisi ?? '') as string;
		const action = { creation: '', modification: ' (modification)', suppression: ' (suppression)', restauration: ' (restauration)' }[op.action];
		return `${type} ${nom}${action}`;
	}
</script>

<svelte:head><title>Envoi et synchronisation — Pulvo</title></svelte:head>

<EnTeteApp titre="Envoi et synchronisation" retour="/app/reglages" />

<main>
	<section>
		<h2>En attente</h2>
		{#if operations.length === 0}
			<p class="tout-envoye"><Check size={20} aria-hidden="true" /> Tout est envoyé.</p>
			<p class="sous-texte">Vos saisies sont à l'abri sur nos serveurs.</p>
		{:else}
			<ul>
				{#each operations as op (op.id)}
					<li>
						<span>{decrire(op)}</span>
						<BadgeSync etat="en_attente" />
					</li>
				{/each}
			</ul>
			<Bouton
				variante="secondaire"
				taille="M"
				chargement={envoiEnCours}
				libelleChargement="Envoi…"
				desactive={etatSync.horsLigne}
				onclick={envoyerMaintenant}
			>
				Envoyer maintenant
			</Bouton>
			{#if etatSync.horsLigne}
				<p class="sous-texte">Hors ligne — l'envoi repartira automatiquement en zone couverte.</p>
			{/if}
		{/if}
	</section>

	{#if aVerifier.length > 0}
		<section>
			<h2>À vérifier</h2>
			<ul>
				{#each aVerifier as t (t.id)}
					<li>
						<a href="/app/traitements/{t.id}">{t.produit_nom} — {dateFr(t.date_traitement)}</a>
						<BadgeSync etat="a_verifier" />
					</li>
				{/each}
			</ul>
			<p class="sous-texte">
				Ces saisies n'ont pas été acceptées par nos serveurs (par exemple après un changement de
				formule). Elles restent en sécurité sur ce téléphone — ouvrez-les pour décider.
			</p>
		</section>
	{/if}

	{#if conflits.length > 0}
		<section>
			<h2>Journal</h2>
			<ul>
				{#each conflits as c (c.id)}
					<li>
						<a href="/app/traitements/{c.entite_id}">
							Conflit résolu — modifié depuis 2 appareils
						</a>
						{#if !c.consulte_le}<BadgeSync etat="conflit" />{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<p class="pied">
		{versionEphy
			? `Base de produits E-Phy mise à jour le ${versionEphy}.`
			: 'Base de produits E-Phy : téléchargée au premier passage en zone couverte.'}
	</p>
</main>

<style>
	main {
		flex: 1;
		padding: var(--esp-4);
		max-width: 640px;
		width: 100%;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--esp-8);
	}
	h2 {
		font-size: 19px;
		margin-bottom: var(--esp-3);
	}
	ul {
		list-style: none;
		margin: 0 0 var(--esp-3);
		padding: 0;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		overflow: hidden;
	}
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--esp-3);
		min-height: 64px;
		padding: var(--esp-3) var(--esp-4);
		font-size: 15px;
	}
	li + li {
		border-top: 1px solid var(--bordure);
	}
	li a {
		color: var(--encre);
		text-decoration: none;
		flex: 1;
	}
	.tout-envoye {
		display: flex;
		align-items: center;
		gap: var(--esp-2);
		color: var(--succes-texte);
		font-size: 15px;
		font-weight: 500;
	}
	.sous-texte {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
		margin-top: var(--esp-2);
	}
	.pied {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
</style>
