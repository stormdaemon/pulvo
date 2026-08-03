<script lang="ts">
	// E-16/E-17 — Export du registre : période, formats, génération, téléchargement.
	// En ligne : PDF + CSV serveur (tracés). Hors ligne : CSV généré localement.
	// En venant de E-15, les filtres actifs (?parcelle=, ?produit=) s'appliquent
	// à l'export — la carte « sélection filtrée » les rappelle.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { Check, CheckCircle2, Share2, X } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import EnTeteApp from '$lib/composants/EnTeteApp.svelte';
	import { ouvrirBaseLocale } from '$lib/client/db';
	import { genererCsvLocal, compterNonSynchronises, telechargerFichier, type FiltresExportLocal } from '$lib/client/export-local';
	import { campagneDe } from '$lib/client/campagnes';
	import { session, rafraichirExploitation } from '$lib/client/session.svelte';
	import { etatSync } from '$lib/client/etat.svelte';

	let periode = $state<'campagne' | 'precedente' | 'annee' | 'personnalisee'>('campagne');
	let debut = $state('');
	let fin = $state('');
	let formatPdf = $state(true);
	let formatCsv = $state(true);
	let chargement = $state(false);
	let erreur = $state<{ code: string; message: string } | null>(null);
	let siret = $state('');
	let resultat = $state<{ nb: number; nonSync: number; fichiers: { nom: string; blob: Blob; mime: string }[] } | null>(null);

	// Filtres actifs transmis par E-15 (?parcelle=, ?produit=).
	let filtreParcelle = $state<string | null>(null);
	let filtreProduit = $state<string | null>(null);
	let nomParcelleFiltre = $state<string | null>(null);

	onMount(async () => {
		filtreParcelle = page.url.searchParams.get('parcelle');
		filtreProduit = page.url.searchParams.get('produit');
		if (filtreParcelle) {
			const parcelle = await ouvrirBaseLocale().parcelles.get(filtreParcelle);
			nomParcelleFiltre = parcelle?.nom ?? null;
		}
	});

	const filtresActifs = $derived<FiltresExportLocal>({
		parcelleId: filtreParcelle,
		produitNom: filtreProduit
	});

	const bornes = $derived.by((): { debut?: string; fin?: string } => {
		const annee = new Date().getFullYear();
		// campagne courante : 1er sept → 31 août (doc 04 § 2.1)
		const courante = campagneDe();
		switch (periode) {
			case 'campagne':
				return { debut: courante.debut };
			case 'precedente': {
				const precedente = campagneDe(new Date(courante.id - 1, 9, 1));
				return { debut: precedente.debut, fin: precedente.fin };
			}
			case 'annee':
				return { debut: `${annee}-01-01` };
			case 'personnalisee':
				return { debut: debut || undefined, fin: fin || undefined };
		}
	});

	async function renseignerSiret() {
		if (!session.exploitation) return;
		const reponse = await fetch(`/api/exploitations/${session.exploitation.id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ siret })
		});
		if (reponse.ok) {
			erreur = null;
			await rafraichirExploitation();
			await generer();
		} else {
			erreur = { code: 'payload_invalide', message: (await reponse.json()).message };
		}
	}

	async function generer() {
		if (!session.exploitation) return;
		erreur = null;
		resultat = null;
		chargement = true;
		try {
			const fichiers: { nom: string; blob: Blob; mime: string }[] = [];
			let nb = 0;
			// « Saisies non envoyées » : comptées localement, en ligne comme hors
			// ligne — la carte de l'écran de succès reste exacte pour cet appareil.
			const nonSync = await compterNonSynchronises(ouvrirBaseLocale(), filtresActifs);

			if (etatSync.horsLigne) {
				// Génération locale (E-17 hors ligne) — CSV conforme v1.
				const local = await genererCsvLocal(
					ouvrirBaseLocale(),
					{
						exploitationNom: session.exploitation.nom,
						siret: session.exploitation.siret
					},
					filtresActifs
				);
				nb = local.nbTraitements;
				fichiers.push({
					nom: 'pulvo-registre-registre-csv-v1.csv',
					blob: new Blob([local.contenu], { type: 'text/csv; charset=utf-8' }),
					mime: 'text/csv'
				});
			} else {
				const formats = [
					...(formatPdf ? [{ code: 'registre_pdf', ext: 'pdf' }] : []),
					...(formatCsv ? [{ code: 'registre_csv', ext: 'csv' }] : [])
				];
				for (const format of formats) {
					const reponse = await fetch(`/api/exploitations/${session.exploitation.id}/exports`, {
						method: 'POST',
						headers: { 'content-type': 'application/json' },
						body: JSON.stringify({
							type: 'registre',
							formatCode: format.code,
							formatVersion: 1,
							periodeDebut: bornes.debut,
							periodeFin: bornes.fin,
							// Filtres E-15 actifs : la demande serveur les porte aussi.
							...(filtreParcelle || filtreProduit
								? { filtres: { parcelleId: filtreParcelle, produitNom: filtreProduit } }
								: {})
						})
					});
					if (!reponse.ok) {
						erreur = await reponse.json();
						return;
					}
					nb = Number(reponse.headers.get('x-pulvo-nb-traitements') ?? 0);
					fichiers.push({
						nom: `pulvo-registre-${format.code.replace(/_/g, '-')}-v1.${format.ext}`,
						blob: await reponse.blob(),
						mime: reponse.headers.get('content-type') ?? 'application/octet-stream'
					});
				}
			}
			resultat = { nb, nonSync, fichiers };
		} catch {
			erreur = {
				code: 'reseau',
				message: 'Vos données sont intactes. La génération a échoué — réessayez.'
			};
		} finally {
			chargement = false;
		}
	}

	const periodes: [typeof periode, string][] = [
		['campagne', 'Campagne en cours'],
		['precedente', 'Campagne précédente'],
		['annee', 'Année civile'],
		['personnalisee', 'Personnalisée']
	];
</script>

<svelte:head><title>Exporter le registre — Pulvo</title></svelte:head>

<EnTeteApp titre="Exporter le registre" retour="/app/registre" />

<main>
	{#if resultat}
		<!-- E-17 — succès -->
		<div class="succes">
			<span class="pastille"><CheckCircle2 size={48} aria-hidden="true" /></span>
			<h2>Registre généré — {resultat.nb} traitement{resultat.nb > 1 ? 's' : ''}.</h2>
			{#if resultat.nonSync > 0}
				<p class="mention-nonsync">
					Cet export inclut {resultat.nonSync} traitement{resultat.nonSync > 1 ? 's' : ''} pas
					encore envoyé{resultat.nonSync > 1 ? 's' : ''} à nos serveurs. Ils sont bien dans le
					document.
				</p>
			{/if}
			{#each resultat.fichiers as fichier (fichier.nom)}
				<Bouton pleineLargeur onclick={() => telechargerFichier(fichier.blob, fichier.nom, fichier.mime)}>
					Télécharger le {fichier.nom.endsWith('.pdf') ? 'PDF' : 'CSV'}
				</Bouton>
			{/each}
			{#if typeof navigator !== 'undefined' && 'share' in navigator}
				<Bouton
					variante="secondaire"
					pleineLargeur
					onclick={async () => {
						const fichiers = resultat!.fichiers.map(
							(f) => new File([f.blob], f.nom, { type: f.mime.split(';')[0] })
						);
						try {
							await navigator.share({ files: fichiers, title: 'Registre Pulvo' });
						} catch {
							/* partage annulé */
						}
					}}
				>
					<Share2 size={20} aria-hidden="true" />
					Partager
				</Bouton>
			{/if}
			<p class="pied">Chaque ligne porte son auteur et son historique de modifications.</p>
		</div>
	{:else}
		{#if erreur?.code === 'email_non_verifie'}
			<div class="encart-bloquant">
				Confirmez d'abord votre adresse e-mail : c'est elle qui garantit l'accès à vos exports.
				<button
					onclick={async () => {
						await fetch('/api/auth/verification/demander', { method: 'POST' });
					}}
				>
					Renvoyer l'e-mail
				</button>
			</div>
		{:else if erreur?.code === 'siret_manquant'}
			<div class="encart-siret">
				<p>{erreur.message}</p>
				<Champ
					id="siret"
					label="SIRET de l'exploitation"
					inputmode="numeric"
					placeholder="14 chiffres"
					aide="Sur vos documents MSA ou votre relevé PAC."
					bind:valeur={siret}
				/>
				<Bouton taille="M" onclick={renseignerSiret} desactive={siret.length !== 14}>
					Enregistrer et générer
				</Bouton>
			</div>
		{:else if erreur}
			<p class="erreur-globale" role="alert">{erreur.message}</p>
		{/if}

		{#if filtreParcelle || filtreProduit}
			<!-- E-16 — « Ma sélection filtrée » : les filtres E-15 actifs s'appliquent. -->
			<div class="carte-filtres">
				<p class="titre-filtres">Export filtré</p>
				<p class="detail-filtres">
					{#if nomParcelleFiltre}Parcelle « {nomParcelleFiltre} »{/if}
					{#if nomParcelleFiltre && filtreProduit} · {/if}
					{#if filtreProduit}Produit « {filtreProduit} »{/if}
				</p>
				<button class="effacer-filtres" onclick={() => { filtreParcelle = null; filtreProduit = null; nomParcelleFiltre = null; goto('/app/export'); }}>
					<X size={16} aria-hidden="true" />
					Tout le registre
				</button>
			</div>
		{/if}

		<fieldset>
			<legend>Période</legend>
			<div class="radio-cartes">
				{#each periodes as [valeur, libelle] (valeur)}
					<button
						type="button"
						class="radio-carte"
						class:choisie={periode === valeur}
						onclick={() => (periode = valeur)}
					>
						{libelle}
						{#if periode === valeur}<Check size={20} aria-hidden="true" />{/if}
					</button>
				{/each}
			</div>
			{#if periode === 'personnalisee'}
				<div class="dates">
					<label><span>Du</span><input type="date" bind:value={debut} /></label>
					<label><span>Au</span><input type="date" bind:value={fin} /></label>
				</div>
			{/if}
		</fieldset>

		<fieldset>
			<legend>Format</legend>
			{#if etatSync.horsLigne}
				<p class="note-offline">Hors ligne : le CSV conforme est généré sur ce téléphone. Le PDF sera disponible en zone couverte.</p>
			{:else}
				<label class="format" class:choisie={formatPdf}>
					<input type="checkbox" bind:checked={formatPdf} />
					<span class="titre-format">PDF</span>
					<span class="detail-format">Document de présentation, lisible par tous. Recommandé pour un contrôle sur place.</span>
				</label>
				<label class="format" class:choisie={formatCsv}>
					<input type="checkbox" bind:checked={formatCsv} />
					<span class="titre-format">CSV</span>
					<span class="detail-format">Format structuré lisible par machine, conforme au règlement (UE) 2023/564. Recommandé pour transmettre à l'administration.</span>
				</label>
			{/if}
			<p class="micro">
				L'export inclut toutes les mentions obligatoires : produit, n° AMM, dose, culture et
				usage, parcelle et îlot PAC, date et heure, surface traitée. Quand l'administration
				précisera son format officiel, il sera ajouté ici, sans surcoût.
			</p>
		</fieldset>

		<Bouton
			pleineLargeur
			{chargement}
			libelleChargement="Génération…"
			desactive={!etatSync.horsLigne && !formatPdf && !formatCsv}
			onclick={generer}
		>
			Générer mon registre
		</Bouton>
	{/if}
</main>

<style>
	main {
		flex: 1;
		padding: var(--esp-4);
		max-width: 440px;
		width: 100%;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--esp-6);
	}
	fieldset {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
	}
	legend {
		font-size: 15px;
		font-weight: 500;
		margin-bottom: var(--esp-2);
		padding: 0;
	}
	.radio-cartes {
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.radio-carte {
		min-height: 56px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 var(--esp-4);
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		font-size: 17px;
		color: var(--encre);
	}
	.radio-carte.choisie {
		background: var(--couleur-primaire-teinte);
		border: 2px solid var(--couleur-primaire);
	}
	.radio-carte :global(svg) {
		color: var(--couleur-primaire);
	}
	.dates {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--esp-3);
	}
	.dates label {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 15px;
		font-weight: 500;
	}
	.dates input {
		height: 56px;
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		padding: 0 var(--esp-3);
		font-size: 17px;
		background: var(--fond-surface);
	}
	.format {
		display: grid;
		grid-template-columns: 28px 1fr;
		gap: var(--esp-1) var(--esp-3);
		padding: var(--esp-4);
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		cursor: pointer;
	}
	.format.choisie {
		background: var(--couleur-primaire-teinte);
		border: 2px solid var(--couleur-primaire);
	}
	.format input {
		width: 28px;
		height: 28px;
		accent-color: var(--couleur-primaire);
		grid-row: span 2;
		align-self: start;
	}
	.titre-format {
		font-size: 17px;
		font-weight: 600;
	}
	.detail-format {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
	}
	.micro,
	.pied {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
	}
	.note-offline {
		font-size: 15px;
		color: var(--attente-texte);
		background: var(--attente-fond);
		border-radius: var(--rayon-m);
		padding: var(--esp-3) var(--esp-4);
	}
	.carte-filtres {
		background: var(--couleur-primaire-teinte);
		border: 1.5px solid var(--couleur-primaire);
		border-radius: var(--rayon-m);
		padding: var(--esp-3) var(--esp-4);
		display: flex;
		flex-direction: column;
		gap: var(--esp-1);
	}
	.titre-filtres {
		font-size: 15px;
		font-weight: 600;
	}
	.detail-filtres {
		font-size: 15px;
		color: var(--encre-secondaire);
	}
	.effacer-filtres {
		display: inline-flex;
		align-items: center;
		gap: var(--esp-1);
		align-self: flex-start;
		background: none;
		border: none;
		color: var(--couleur-primaire);
		font-size: 15px;
		font-weight: 600;
		min-height: 48px;
		padding: 0;
	}
	.encart-bloquant {
		background: var(--attente-fond);
		color: var(--attente-texte);
		padding: var(--esp-4);
		border-radius: var(--rayon-m);
		font-size: 15px;
		line-height: 22px;
	}
	.encart-bloquant button {
		background: none;
		border: none;
		color: var(--attente-texte);
		font-weight: 600;
		text-decoration: underline;
		min-height: 48px;
		padding: 0;
	}
	.encart-siret {
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-4);
	}
	.encart-siret > p {
		font-size: 15px;
		line-height: 22px;
	}
	.succes {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: var(--esp-4);
		padding-top: var(--esp-8);
	}
	.pastille {
		width: 80px;
		height: 80px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--rayon-plein);
		background: var(--succes-fond);
		color: var(--succes);
	}
	.succes h2 {
		font-size: 19px;
	}
	.mention-nonsync {
		font-size: 15px;
		color: var(--attente-texte);
	}
</style>
