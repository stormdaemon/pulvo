<script lang="ts">
	// E-35 — Traitement, détail / édition. L'encart de conflit (E-14) vit en tête
	// de cet écran ; la consultation éteint la pastille bleue.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Info } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import BadgeSync from '$lib/composants/BadgeSync.svelte';
	import { ouvrirBaseLocale, type ConflitLocal, type ParcelleLocale, type TraitementLocal } from '$lib/client/db';
	import { modifierTraitementLocal, supprimerTraitementLocal } from '$lib/client/registre-local';
	import { dateFr, heureFr, uniteLisible, nombreFr } from '$lib/client/dates';
	import { afficherToast, lancerSynchronisation, rafraichirCompteurs } from '$lib/client/etat.svelte';

	const db = ouvrirBaseLocale();
	let traitement = $state<TraitementLocal | null>(null);
	let parcelle = $state<ParcelleLocale | null>(null);
	let conflit = $state<ConflitLocal | null>(null);
	let confirmationSuppression = $state(false);

	onMount(async () => {
		traitement = (await db.traitements.get(page.params.id!)) ?? null;
		if (!traitement) return;
		parcelle = (await db.parcelles.get(traitement.parcelle_id)) ?? null;
		conflit =
			(await db.conflits.where('entite_id').equals(traitement.id).reverse().sortBy('detecte_le'))[0] ?? null;
		// La consultation éteint la pastille (E-14 § 4).
		if (conflit && !conflit.consulte_le) {
			await db.conflits.update(conflit.id, { consulte_le: new Date().toISOString() });
			void rafraichirCompteurs();
			// côté serveur aussi, silencieusement
			void fetch(`/api/conflits/${conflit.id}/consulter`, { method: 'POST' }).catch(() => {});
		}
	});

	const dateLisible = $derived(traitement ? dateFr(traitement.date_traitement) : '');

	/** Champs différant entre la ligne courante et la version perdante du conflit. */
	const differencesConflit = $derived.by(() => {
		if (!conflit || !traitement) return [];
		const libelles: Record<string, string> = {
			dose_valeur: 'dose', produit_nom: 'produit', date_traitement: 'date',
			surface_traitee_ha: 'surface', commentaire: 'commentaire', culture: 'culture'
		};
		const diff: { champ: string; conservee: string; perdante: string }[] = [];
		for (const [cle, libelle] of Object.entries(libelles)) {
			const perdante = conflit.version_perdante[cle];
			const conservee = (traitement as never as Record<string, unknown>)[cle];
			if (perdante !== undefined && String(perdante ?? '') !== String(conservee ?? '')) {
				diff.push({ champ: libelle, conservee: String(conservee ?? '—'), perdante: String(perdante ?? '—') });
			}
		}
		return diff;
	});

	async function retablirVersionPerdante() {
		if (!conflit || !traitement) return;
		const v = conflit.version_perdante;
		await modifierTraitementLocal(db, traitement.id, {
			dose_valeur: (v.dose_valeur as string) ?? traitement.dose_valeur,
			produit_nom: (v.produit_nom as string) ?? traitement.produit_nom,
			date_traitement: (v.date_traitement as string) ?? traitement.date_traitement,
			surface_traitee_ha: (v.surface_traitee_ha as string) ?? traitement.surface_traitee_ha,
			commentaire: (v.commentaire as string | null) ?? traitement.commentaire
		});
		void lancerSynchronisation();
		afficherToast('Version rétablie — modification tracée.');
		traitement = (await db.traitements.get(traitement.id)) ?? null;
		conflit = null;
	}

	async function supprimer() {
		if (!traitement) return;
		const id = traitement.id;
		await supprimerTraitementLocal(db, id);
		void lancerSynchronisation();
		confirmationSuppression = false;
		afficherToast('Traitement supprimé.', 'succes', {
			libelle: 'Annuler',
			fn: () => {
				void db.traitements.update(id, { supprime_le: null }).then(() => goto(`/app/traitements/${id}`));
			}
		});
		void goto('/app');
	}
</script>

<svelte:head><title>Traitement du {dateLisible} — Pulvo</title></svelte:head>

<EnTeteApp titre="Traitement du {dateLisible}" retour="/app" />

<main>
	{#if traitement}
		{#if conflit}
			<aside class="encart-conflit">
				<p class="titre-conflit">
					<Info size={24} aria-hidden="true" />
					{conflit.type === 'modification_sur_supprime'
						? 'Ce traitement avait été supprimé depuis un autre appareil, puis modifié ici. Il a été conservé.'
						: 'Ce traitement a été modifié depuis deux appareils.'}
				</p>
				{#if conflit.type !== 'modification_sur_supprime'}
					<p class="corps-conflit">
						La version la plus récente a été conservée. L'autre version reste consultable
						ci-dessous — vous pouvez la rétablir si c'est la bonne.
					</p>
					{#each differencesConflit as d (d.champ)}
						<p class="conservee">Version conservée : {d.champ} {d.conservee.replace('.', ',')}</p>
						<p class="perdante">
							Version précédente : {d.champ} {d.perdante.replace('.', ',')}
							{#if conflit.auteur_nom}({conflit.auteur_nom}){/if}
						</p>
					{/each}
					<Bouton variante="secondaire" taille="M" onclick={retablirVersionPerdante}>
						Rétablir cette version
					</Bouton>
				{/if}
			</aside>
		{/if}

		{#if traitement._statut === 'en_attente'}
			<div class="etat-sync"><BadgeSync etat="en_attente" /></div>
		{:else if traitement._statut === 'a_verifier'}
			<div class="etat-sync">
				<BadgeSync etat="a_verifier" />
				<p class="explication-rejet">
					{traitement._code_rejet === 'quota_parcelles'
						? 'Cette saisie dépasse la limite de 3 parcelles de la formule gratuite. Elle reste sur ce téléphone — passez au Standard ou ajustez-la.'
						: traitement._code_rejet === 'parcelle_verrouillee'
							? 'La parcelle de cette saisie est verrouillée depuis le passage en formule gratuite.'
							: 'Cette saisie n’a pas été acceptée par nos serveurs. Elle reste sur ce téléphone.'}
				</p>
			</div>
		{/if}

		<dl>
			<div><dt>Produit</dt><dd>{traitement.produit_nom}{traitement.numero_amm ? ` — AMM ${traitement.numero_amm}` : ''}</dd></div>
			<div><dt>Dose</dt><dd>{nombreFr(traitement.dose_valeur)} {uniteLisible(traitement.dose_unite)}</dd></div>
			<div><dt>Parcelle</dt><dd>{parcelle?.nom ?? '—'}</dd></div>
			<div><dt>Culture</dt><dd>{traitement.culture}{traitement.usage_libelle ? ` — ${traitement.usage_libelle}` : ''}</dd></div>
			<div><dt>Date et heure</dt><dd>{dateLisible}{heureFr(traitement.heure_traitement) ? ` à ${heureFr(traitement.heure_traitement)}` : ''}</dd></div>
			{#if traitement.surface_traitee_ha}
				<div><dt>Surface traitée</dt><dd>{nombreFr(traitement.surface_traitee_ha)} ha</dd></div>
			{/if}
			{#if traitement.volume_traite_l}
				<div><dt>Volume traité</dt><dd>{nombreFr(traitement.volume_traite_l)} L</dd></div>
			{/if}
			<div><dt>Production</dt><dd>{traitement.statut_bio === 'bio' ? 'Agriculture biologique' : traitement.statut_bio === 'conversion' ? 'En conversion' : 'Conventionnelle'}</dd></div>
			{#if traitement.commentaire}
				<div><dt>Commentaire</dt><dd>{traitement.commentaire}</dd></div>
			{/if}
		</dl>

		{#if traitement.auteur_nom}
			<p class="tracabilite">Saisi par {traitement.auteur_nom}.</p>
		{/if}

		<div class="actions">
			<Bouton variante="secondaire" taille="M" href="/app/traitements/nouveau">Dupliquer ce traitement</Bouton>
			<button class="supprimer" onclick={() => (confirmationSuppression = true)}>Supprimer</button>
		</div>
	{:else}
		<p class="introuvable">Ce traitement n'existe pas sur cet appareil.</p>
	{/if}
</main>

{#if confirmationSuppression}
	<div class="voile" role="dialog" aria-label="Confirmer la suppression">
		<div class="feuille">
			<h2>Supprimer ce traitement du registre ?</h2>
			<p>
				Il sera masqué, pas effacé : l'opération est tracée, comme sur un registre papier rayé
				proprement.
			</p>
			<Bouton variante="destructif" pleineLargeur onclick={supprimer}>Supprimer</Bouton>
			<Bouton variante="secondaire" pleineLargeur onclick={() => (confirmationSuppression = false)}>Annuler</Bouton>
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
	.encart-conflit {
		background: var(--info-fond);
		border-left: 4px solid var(--info);
		border-radius: var(--rayon-s);
		padding: var(--esp-4);
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.titre-conflit {
		display: flex;
		gap: var(--esp-2);
		font-size: 17px;
		font-weight: 600;
	}
	.titre-conflit :global(svg) {
		color: var(--info-texte);
		flex-shrink: 0;
	}
	.corps-conflit,
	.perdante {
		font-size: 15px;
		line-height: 22px;
		color: var(--info-texte);
	}
	.conservee {
		font-size: 17px;
		font-weight: 600;
	}
	.etat-sync {
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
		align-items: flex-start;
	}
	.explication-rejet {
		font-size: 15px;
		line-height: 22px;
		color: var(--attente-texte);
	}
	dl {
		margin: 0;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		overflow: hidden;
	}
	dl > div {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: var(--esp-3) var(--esp-4);
	}
	dl > div + div {
		border-top: 1px solid var(--bordure);
	}
	dt {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
	dd {
		margin: 0;
		font-size: 17px;
	}
	.tracabilite {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--esp-3);
		align-items: center;
	}
	.supprimer {
		background: none;
		border: none;
		color: var(--erreur);
		font-size: 15px;
		font-weight: 500;
		min-height: 48px;
		padding: 0 var(--esp-2);
	}
	.introuvable {
		color: var(--encre-secondaire);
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
