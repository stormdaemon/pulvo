<script lang="ts">
	// E-09/E-10/E-11 — Saisie d'un traitement. Le cas nominal (produit favori,
	// une parcelle) ne demande aucune frappe clavier. Enregistrement local
	// d'abord, TOUJOURS : succès en < 1 s, réseau ou pas.
	// Mode édition (E-35) : prop `traitement` — valeurs pré-remplies, bouton
	// « Enregistrer les modifications », opération « modification » tracée.
	import { Search, Check, TriangleAlert, X } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Champ from '$lib/composants/Champ.svelte';
	import { ouvrirBaseLocale, type EphyProduitLocal, type ParcelleLocale, type TraitementLocal } from '$lib/client/db';
	import {
		rechercherProduitLocal,
		produitsPopulaires,
		dateRepliqueEphy,
		repliquePerimee
	} from '$lib/client/recherche-produit';
	import { creerTraitementLocal, modifierTraitementLocal } from '$lib/client/registre-local';
	import { surfaceFr, jourMois, nombreFr, uniteLisible } from '$lib/client/dates';
	import { lancerSynchronisation } from '$lib/client/etat.svelte';

	let {
		parcelles,
		valeursInitiales = null,
		traitement = null,
		libelleBouton,
		onEnregistre
	}: {
		parcelles: ParcelleLocale[];
		valeursInitiales?: Partial<TraitementLocal> | null;
		/** Mode édition (E-35) : la ligne de registre à modifier. */
		traitement?: TraitementLocal | null;
		libelleBouton?: string;
		onEnregistre: (lignes: TraitementLocal[], dureeSecondes: number) => void;
	} = $props();

	const debut = Date.now();
	const db = ouvrirBaseLocale();
	// En édition, la ligne existante fait office de valeurs initiales.
	const init: Partial<TraitementLocal> | null = traitement ?? valeursInitiales;
	const libelleBoutonEffectif =
		libelleBouton ?? (traitement ? 'Enregistrer les modifications' : 'Enregistrer');

	/** Contrat de `GET /api/produits/recherche` (voir server/ephy/recherche.ts). */
	interface ResultatApiProduit {
		id: string;
		numeroAmm: string;
		nomCommercial: string;
		etatAutorisation: 'autorise' | 'retire';
		dateRetrait: string | null;
	}

	// --- Produit ---------------------------------------------------------------
	interface ProduitChoisi {
		nom: string;
		amm: string | null;
		ephyProduitId: string | null;
		retire?: boolean;
	}
	let produit = $state<ProduitChoisi | null>(
		init?.produit_nom
			? {
					nom: init.produit_nom,
					amm: init.numero_amm ?? null,
					ephyProduitId: init.ephy_produit_id ?? null
				}
			: null
	);
	let favoris = $state<{ nom: string; amm: string | null; ephyProduitId: string | null; derniereDose: string; derniereUnite: string }[]>([]);
	let rechercheOuverte = $state(false);
	let requete = $state('');
	let resultats = $state<EphyProduitLocal[]>([]);
	let populaires = $state<EphyProduitLocal[]>([]);
	let nbProduitsReplique = $state<number | null>(null);
	let dateReplique = $state<Date | null>(null);
	let repliqueEstPerimee = $state(false);
	let saisieManuelleOuverte = $state(false);
	let nomManuel = $state('');
	let ammManuel = $state('');

	$effect(() => {
		void (async () => {
			// Favoris : produits déjà utilisés, triés par récence, avec dernière dose.
			const traitements = await db.traitements.filter((t) => !t.supprime_le).toArray();
			traitements.sort((a, b) => (a.modifie_le_client < b.modifie_le_client ? 1 : -1));
			const vus = new Map<string, (typeof favoris)[number]>();
			for (const t of traitements) {
				if (!vus.has(t.produit_nom)) {
					vus.set(t.produit_nom, {
						nom: t.produit_nom,
						amm: t.numero_amm ?? null,
						ephyProduitId: t.ephy_produit_id ?? null,
						derniereDose: t.dose_valeur,
						derniereUnite: t.dose_unite
					});
				}
			}
			favoris = [...vus.values()].slice(0, 8);
			// En édition/duplication, la « dernière dose » sert de reprise sur l'erreur dose.
			if (produit && !derniereDoseProduit) {
				const favori = favoris.find((f) => f.nom === produit!.nom);
				if (favori) derniereDoseProduit = { dose: favori.derniereDose, unite: favori.derniereUnite };
			}
		})();
	});

	async function ouvrirRecherche() {
		rechercheOuverte = true;
		if (nbProduitsReplique !== null) return;
		// État de la réplique une seule fois : recherche locale en priorité (E-10),
		// bandeau de fraîcheur au-delà de 30 jours, section « Les plus utilisés ».
		nbProduitsReplique = await db.ephy_produits.count();
		dateReplique = await dateRepliqueEphy(db);
		repliqueEstPerimee = await repliquePerimee(db);
		populaires = await produitsPopulaires(db);
	}

	async function rechercher() {
		resultats = requete.trim().length >= 2 ? await rechercherProduitLocal(db, requete) : [];
		// La réplique locale fait foi. Repli serveur UNIQUEMENT si elle est vide
		// (premier usage en ligne, réplique pas encore téléchargée).
		if (resultats.length === 0 && nbProduitsReplique === 0 && requete.trim().length >= 3 && navigator.onLine) {
			try {
				const reponse = await fetch(`/api/produits/recherche?q=${encodeURIComponent(requete)}`);
				if (reponse.ok) {
					// L'API expose du camelCase, la base locale du snake_case : la
					// conversion est explicite et typée. (Une confusion ici vidait le
					// nom du produit, et la saisie partait sans produit.)
					const { produits } = (await reponse.json()) as { produits?: ResultatApiProduit[] };
					resultats = (produits ?? []).map((p) => ({
						id: p.id,
						numero_amm: p.numeroAmm,
						nom_commercial: p.nomCommercial,
						etat_autorisation: p.etatAutorisation,
						date_retrait: p.dateRetrait ?? null,
						noms_alternatifs: [],
						nom_normalise: '',
						noms_alternatifs_normalises: []
					}));
				}
			} catch {
				/* hors ligne : résultats locaux uniquement */
			}
		}
	}

	function choisirProduit(p: { nom: string; amm: string | null; ephyProduitId: string | null; retire?: boolean; derniereDose?: string; derniereUnite?: string }) {
		// Le nom du produit est une mention obligatoire du registre : on refuse de
		// retenir un produit sans nom plutôt que d'enregistrer une ligne inexploitable.
		if (!p.nom?.trim()) return;
		produit = { nom: p.nom.trim(), amm: p.amm, ephyProduitId: p.ephyProduitId, retire: p.retire };
		derniereDoseProduit = p.derniereDose ? { dose: p.derniereDose, unite: p.derniereUnite ?? doseUnite } : null;
		if (p.derniereDose) {
			dose = p.derniereDose.replace('.', ',');
			doseUnite = p.derniereUnite ?? doseUnite;
			dosePreRemplie = true;
		}
		rechercheOuverte = false;
		saisieManuelleOuverte = false;
	}

	// --- Dose ------------------------------------------------------------------
	let dose = $state(init?.dose_valeur?.replace('.', ',') ?? '');
	let doseUnite = $state(init?.dose_unite ?? 'kg_ha');
	let dosePreRemplie = $state(false);
	let erreurDose = $state<string | null>(null);
	/** Dernière dose connue pour le produit choisi — bouton de reprise (E-09). */
	let derniereDoseProduit = $state<{ dose: string; unite: string } | null>(null);
	const unites = [
		{ code: 'l_ha', libelle: 'L/ha' },
		{ code: 'kg_ha', libelle: 'kg/ha' },
		{ code: 'g_ha', libelle: 'g/ha' },
		{ code: 'l_hl', libelle: 'L/hL' },
		{ code: 'kg_hl', libelle: 'kg/hL' },
		{ code: 'g_hl', libelle: 'g/hL' }
	];

	function reprendreDerniereDose() {
		if (!derniereDoseProduit) return;
		dose = derniereDoseProduit.dose.replace('.', ',');
		doseUnite = derniereDoseProduit.unite;
		erreurDose = null;
		dosePreRemplie = true;
	}

	// --- Parcelles ---------------------------------------------------------------
	let selection = $state<Set<string>>(
		new Set(init?.parcelle_id ? [init.parcelle_id] : parcelles.length === 1 ? [parcelles[0].id] : [])
	);
	let toutesVisibles = $state(parcelles.length <= 4);
	let erreurParcelles = $state<string | null>(null);
	const parcellesActives = $derived(parcelles.filter((p) => !p.archivee_le && !p.verrouillee_le));
	const parcellesVisibles = $derived(toutesVisibles ? parcellesActives : parcellesActives.slice(0, 4));
	const surfaceSelection = $derived(
		[...selection].reduce((somme, id) => somme + Number(parcelles.find((p) => p.id === id)?.surface_ha ?? 0), 0)
	);

	function basculerParcelle(id: string) {
		if (traitement) {
			// Édition : une ligne = une parcelle, la case agit comme un choix unique.
			selection = new Set([id]);
		} else {
			const s = new Set(selection);
			if (s.has(id)) s.delete(id);
			else s.add(id);
			selection = s;
		}
		erreurParcelles = null;
		surfaceModifiee = false;
	}

	// --- Date, heure, surface, commentaire --------------------------------------
	const aujourdHui = new Date().toISOString().slice(0, 10);
	const hier = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
	let choixDate = $state<'aujourdhui' | 'hier' | 'autre'>(
		traitement?.date_traitement
			? traitement.date_traitement === aujourdHui
				? 'aujourdhui'
				: traitement.date_traitement === hier
					? 'hier'
					: 'autre'
			: 'aujourdhui'
	);
	let dateAutre = $state(init?.date_traitement ?? '');
	let heure = $state(init?.heure_traitement ?? new Date().toTimeString().slice(0, 5));
	// La surface est une vraie donnée du formulaire : pré-remplie avec la somme
	// des parcelles cochées, recalculée tant qu'elle n'a pas été retouchée (E-09 § 7).
	let surface = $state(init?.surface_traitee_ha?.replace('.', ',') ?? '');
	let surfaceModifiee = $state(!!init?.surface_traitee_ha);
	let commentaire = $state(init?.commentaire ?? '');
	let commentaireOuvert = $state(!!init?.commentaire);
	let chargement = $state(false);

	$effect(() => {
		// Recalcul en direct de la surface tant que l'utilisateur ne l'a pas corrigée.
		void surfaceSelection;
		if (!surfaceModifiee) {
			surface =
				surfaceSelection > 0
					? String(Math.round(surfaceSelection * 10000) / 10000).replace('.', ',')
					: '';
		}
	});

	const dateEffective = $derived(
		choixDate === 'aujourdhui' ? aujourdHui : choixDate === 'hier' ? hier : dateAutre
	);

	// --- Enregistrement ----------------------------------------------------------
	async function enregistrer() {
		erreurDose = null;
		erreurParcelles = null;
		if (!produit) {
			erreurParcelles = null;
			return;
		}
		const doseNum = Number(dose.replace(',', '.'));
		if (!dose || !(doseNum > 0)) {
			erreurDose = 'Indiquez la dose appliquée — elle figure sur votre registre.';
			return;
		}
		if (selection.size === 0) {
			erreurParcelles = 'Cochez au moins une parcelle.';
			return;
		}
		if (!dateEffective) return;

		chargement = true;
		// Surface corrigée à la main, somme des parcelles sinon ; une surface
		// effacée revient à la somme (jamais de 0 ha sur une ligne de registre).
		const surfaceTotale = Number(surface.replace(',', '.')) || surfaceSelection;

		if (traitement) {
			// E-35 — édition : UNE ligne, opération « modification » avec version_base ;
			// la version remplacée part en révision (historique des modifications).
			const parcelleId = [...selection][0];
			const parcelle = parcelles.find((p) => p.id === parcelleId)!;
			const modifie = await modifierTraitementLocal(db, traitement.id, {
				parcelle_id: parcelleId,
				produit_nom: produit.nom,
				numero_amm: produit.amm,
				ephy_produit_id: produit.ephyProduitId,
				produit_local: produit.ephyProduitId ? null : { nom_saisi: produit.nom, amm_saisi: produit.amm },
				dose_valeur: String(doseNum),
				dose_unite: doseUnite,
				culture: parcelle.culture,
				statut_bio: parcelle.statut_bio,
				date_traitement: dateEffective,
				heure_traitement: choixDate === 'autre' ? null : heure,
				surface_traitee_ha: String(Math.round(surfaceTotale * 10000) / 10000),
				commentaire: commentaire.trim() || null
			});
			void lancerSynchronisation();
			onEnregistre([modifie], Math.round((Date.now() - debut) / 1000));
			return;
		}

		const lignes = [...selection].map((parcelleId) => {
			const parcelle = parcelles.find((p) => p.id === parcelleId)!;
			// répartition au prorata si la surface totale a été corrigée (E-11)
			const part =
				surfaceSelection > 0 ? (Number(parcelle.surface_ha) / surfaceSelection) * surfaceTotale : surfaceTotale;
			return {
				parcelle_id: parcelleId,
				produit_nom: produit!.nom,
				numero_amm: produit!.amm,
				ephy_produit_id: produit!.ephyProduitId,
				produit_local: produit!.ephyProduitId ? null : { nom_saisi: produit!.nom, amm_saisi: produit!.amm },
				dose_valeur: String(doseNum),
				dose_unite: doseUnite,
				culture: parcelle.culture,
				statut_bio: parcelle.statut_bio,
				date_traitement: dateEffective,
				heure_traitement: choixDate === 'autre' ? null : heure,
				surface_traitee_ha: String(Math.round(part * 10000) / 10000),
				volume_traite_l: null,
				commentaire: commentaire.trim() || null,
				supprime_le: null
			};
		});
		const creees = await creerTraitementLocal(db, lignes as never);
		void lancerSynchronisation();
		onEnregistre(creees, Math.round((Date.now() - debut) / 1000));
	}
</script>

{#if rechercheOuverte}
	<!-- E-10 — Recherche produit plein écran, 100 % locale -->
	<div class="recherche-plein-ecran">
		<div class="barre">
			<button class="fermer" onclick={() => (rechercheOuverte = false)} aria-label="Retour">
				<X size={24} />
			</button>
			<div class="champ-recherche">
				<Search size={24} aria-hidden="true" />
				<!-- svelte-ignore a11y_autofocus -->
				<input
					type="search"
					placeholder="Nom du produit ou n° AMM"
					bind:value={requete}
					oninput={rechercher}
					autofocus
				/>
			</div>
		</div>
		{#if repliqueEstPerimee && dateReplique}
			<p class="bandeau-fraicheur">
				Votre liste de produits date du {jourMois(dateReplique.toISOString())}. Elle se mettra
				à jour au prochain passage en zone couverte.
			</p>
		{/if}
		<ul class="resultats">
			{#if requete.trim().length < 2 && populaires.length > 0}
				<li class="titre-section">Les plus utilisés</li>
				{#each populaires as r (r.id)}
					<li>
						<button
							onclick={() =>
								choisirProduit({
									nom: r.nom_commercial,
									amm: r.numero_amm,
									ephyProduitId: r.id
								})}
						>
							<span class="nom">{r.nom_commercial}</span>
							<span class="detail">AMM {r.numero_amm}</span>
						</button>
					</li>
				{/each}
			{:else}
				{#each resultats as r (r.id)}
					<li>
						<button
							class:retire={r.etat_autorisation === 'retire'}
							onclick={() =>
								choisirProduit({
									nom: r.nom_commercial,
									amm: r.numero_amm,
									ephyProduitId: r.id,
									retire: r.etat_autorisation === 'retire'
								})}
						>
							<span class="nom">{r.nom_commercial}</span>
							<span class="detail">
								AMM {r.numero_amm}
								{#if r.etat_autorisation === 'retire'}
									<span class="pilule-retire">N'est plus autorisé</span>
								{/if}
							</span>
						</button>
					</li>
				{/each}
				{#if requete.length >= 2 && resultats.length === 0}
					<li class="aucun">Aucun produit trouvé pour « {requete} ».</li>
				{/if}
			{/if}
		</ul>
		<div class="pied-recherche">
			<Bouton variante="secondaire" pleineLargeur onclick={() => (saisieManuelleOuverte = true)}>
				Produit introuvable ? Saisie manuelle
			</Bouton>
		</div>
	</div>
{/if}

{#if saisieManuelleOuverte}
	<div class="voile" role="dialog" aria-label="Saisie manuelle du produit">
		<div class="feuille">
			<p class="intro">
				Produit introuvable dans la base E-Phy. Vous pouvez l'enregistrer manuellement — votre
				registre reste valable, c'est la réalité du traitement qui compte.
			</p>
			<Champ id="nom-manuel" label="Nom commercial" bind:valeur={nomManuel} />
			<Champ
				id="amm-manuel"
				label="N° AMM"
				facultatif
				inputmode="numeric"
				aide="Sur l'étiquette du bidon, 7 chiffres — facultatif mais recommandé."
				bind:valeur={ammManuel}
			/>
			<p class="note">Nous rapprocherons automatiquement ce produit de la base E-Phy dès que possible.</p>
			<Bouton
				pleineLargeur
				desactive={!nomManuel.trim()}
				onclick={() => choisirProduit({ nom: nomManuel.trim(), amm: ammManuel.trim() || null, ephyProduitId: null })}
			>
				Utiliser ce produit
			</Bouton>
			<Bouton variante="tertiaire" pleineLargeur onclick={() => (saisieManuelleOuverte = false)}>
				Annuler
			</Bouton>
		</div>
	</div>
{/if}

<form class="formulaire" onsubmit={(e) => { e.preventDefault(); void enregistrer(); }}>
	<!-- Produit -->
	<fieldset>
		<legend>Produit</legend>
		{#if produit}
			<div class="carte-produit">
				<div>
					<p class="nom-produit">{produit.nom}</p>
					{#if produit.amm}<p class="amm">AMM {produit.amm}</p>{/if}
				</div>
				<Bouton variante="tertiaire" onclick={() => (produit = null)}>Changer</Bouton>
			</div>
			{#if produit.retire}
				<p class="avertissement-retire">
					<TriangleAlert size={20} aria-hidden="true" />
					Ce produit n'est plus autorisé selon la base E-Phy. Vous pouvez l'enregistrer : le
					registre reflète ce qui a été fait.
				</p>
			{/if}
		{:else}
			{#if favoris.length > 0}
				<div class="favoris">
					{#each favoris as f (f.nom)}
						<button type="button" class="favori" onclick={() => choisirProduit(f)}>
							{f.nom}
						</button>
					{/each}
				</div>
			{/if}
			<Bouton variante="secondaire" pleineLargeur onclick={ouvrirRecherche}>
				<Search size={20} aria-hidden="true" />
				Rechercher un {favoris.length > 0 ? 'autre ' : ''}produit
			</Bouton>
		{/if}
	</fieldset>

	<!-- Dose -->
	<fieldset>
		<legend class="visuellement-cache">Dose</legend>
		<div class="dose">
			<Champ
				id="dose"
				label="Dose"
				inputmode="decimal"
				bind:valeur={dose}
				bind:erreur={erreurDose}
			/>
			<label class="unite-select">
				<span class="visuellement-cache">Unité</span>
				<select bind:value={doseUnite}>
					{#each unites as u (u.code)}<option value={u.code}>{u.libelle}</option>{/each}
				</select>
			</label>
		</div>
		{#if erreurDose && derniereDoseProduit}
			<!-- Bouton de reprise sur l'erreur dose (E-09, texte exact du parcours) -->
			<button type="button" class="reprise-dose" onclick={reprendreDerniereDose}>
				Reprendre {nombreFr(derniereDoseProduit.dose)} {uniteLisible(derniereDoseProduit.unite)}
			</button>
		{:else if dosePreRemplie && dose}
			<p class="note">dernière dose utilisée pour ce produit</p>
		{/if}
	</fieldset>

	<!-- Parcelles -->
	<fieldset>
		<legend>Parcelle{parcellesActives.length > 1 ? 's' : ''}</legend>
		{#if erreurParcelles}<p class="erreur" role="alert">{erreurParcelles}</p>{/if}
		<ul class="parcelles">
			{#each parcellesVisibles as p (p.id)}
				<li>
					<label>
						<input
							type="checkbox"
							checked={selection.has(p.id)}
							onchange={() => basculerParcelle(p.id)}
						/>
						<span class="infos">
							<span class="nom-parcelle">{p.nom}</span>
							<span class="detail-parcelle">{surfaceFr(p.surface_ha)} ha · {p.culture}</span>
						</span>
						{#if selection.has(p.id)}<Check size={20} aria-hidden="true" />{/if}
					</label>
				</li>
			{/each}
		</ul>
		{#if !toutesVisibles}
			<Bouton variante="tertiaire" onclick={() => (toutesVisibles = true)}>
				Voir toutes les parcelles ({parcellesActives.length})
			</Bouton>
		{/if}
		{#if selection.size > 1}
			<p class="compteur">{selection.size} parcelles — {surfaceSelection.toFixed(2).replace('.', ',')} ha</p>
		{/if}
	</fieldset>

	<!-- Date et heure -->
	<fieldset>
		<legend>Date</legend>
		<div class="segmente" role="radiogroup" aria-label="Date du traitement">
			{#each [['aujourdhui', "Aujourd'hui"], ['hier', 'Hier'], ['autre', 'Autre date']] as [valeur, libelle] (valeur)}
				<button
					type="button"
					class:actif={choixDate === valeur}
					role="radio"
					aria-checked={choixDate === valeur}
					onclick={() => (choixDate = valeur as never)}
				>
					{libelle}
				</button>
			{/each}
		</div>
		{#if choixDate === 'autre'}
			<label class="champ-date">
				<span>Date du traitement</span>
				<input type="date" bind:value={dateAutre} max={aujourdHui} />
			</label>
		{:else}
			<label class="champ-date">
				<span>Heure</span>
				<input type="time" bind:value={heure} />
			</label>
		{/if}
	</fieldset>

	<!-- Surface traitée — réellement modifiable : toute frappe fige la valeur
	     (le recalcul automatique reprend si l'on change de parcelles). -->
	<fieldset>
		<legend class="visuellement-cache">Surface traitée</legend>
		<Champ
			id="surface"
			label="Surface traitée"
			inputmode="decimal"
			unite="ha"
			bind:valeur={surface}
			oninput={() => (surfaceModifiee = true)}
			aide={selection.size > 0 ? 'Pré-remplie avec la surface des parcelles cochées — modifiable si traitement partiel.' : undefined}
		/>
	</fieldset>

	<!-- Commentaire -->
	{#if commentaireOuvert}
		<label class="commentaire">
			<span>Commentaire — facultatif</span>
			<textarea rows="3" bind:value={commentaire}></textarea>
		</label>
	{:else}
		<Bouton variante="tertiaire" onclick={() => (commentaireOuvert = true)}>
			Commentaire — facultatif
		</Bouton>
	{/if}

	<!-- Barre d'enregistrement collée en bas : toujours atteignable sur ce long
	     formulaire (doc 06 E-09 « bouton fixe »), sans flotter par-dessus le reste. -->
	<div class="barre-enregistrer">
		{#if !produit}
			<p class="raison-desactive">Choisissez d'abord un produit pour enregistrer.</p>
		{/if}
		<Bouton
			type="submit"
			pleineLargeur
			{chargement}
			libelleChargement="Enregistrement…"
			desactive={!produit}
		>
			{libelleBoutonEffectif}
		</Bouton>
	</div>
</form>

<style>
	.formulaire {
		display: flex;
		flex-direction: column;
		gap: var(--esp-8);
	}
	.barre-enregistrer {
		position: sticky;
		bottom: 0;
		margin: 0 calc(-1 * var(--esp-4));
		padding: var(--esp-3) var(--esp-4) calc(var(--esp-4) + env(safe-area-inset-bottom));
		background: linear-gradient(to bottom, transparent, var(--fond-page) 24%);
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.raison-desactive {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
		text-align: center;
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
	.favoris {
		display: flex;
		flex-wrap: wrap;
		gap: var(--esp-2);
	}
	.favori {
		height: 56px;
		padding: 0 var(--esp-4);
		border-radius: var(--rayon-plein);
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		font-size: 17px;
		color: var(--encre);
	}
	.carte-produit {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--esp-3);
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-4);
	}
	.nom-produit {
		font-weight: 600;
		font-size: 17px;
	}
	.amm {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
	.avertissement-retire {
		display: flex;
		gap: var(--esp-2);
		background: var(--attente-fond);
		color: var(--attente-texte);
		font-size: 15px;
		line-height: 22px;
		padding: var(--esp-3) var(--esp-4);
		border-radius: var(--rayon-m);
	}
	.avertissement-retire :global(svg) {
		flex-shrink: 0;
		margin-top: 1px;
	}
	.dose {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: var(--esp-2);
		align-items: end;
	}
	.unite-select select {
		height: 56px;
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		background: var(--fond-surface);
		padding: 0 var(--esp-3);
		font-size: 17px;
	}
	.note {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
	.erreur {
		font-size: 15px;
		color: var(--erreur-texte);
	}
	.parcelles {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.parcelles label {
		display: flex;
		align-items: center;
		gap: var(--esp-3);
		min-height: 64px;
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		padding: var(--esp-3) var(--esp-4);
		cursor: pointer;
	}
	.parcelles label:has(input:checked) {
		background: var(--couleur-primaire-teinte);
		border: 2px solid var(--couleur-primaire);
	}
	.parcelles input {
		width: 28px;
		height: 28px;
		accent-color: var(--couleur-primaire);
	}
	.parcelles .infos {
		display: flex;
		flex-direction: column;
		flex: 1;
	}
	.nom-parcelle {
		font-size: 17px;
	}
	.detail-parcelle {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
	.compteur {
		font-size: 17px;
		font-weight: 600;
	}
	.segmente {
		display: flex;
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		overflow: hidden;
	}
	.segmente button {
		flex: 1;
		height: 48px;
		border: none;
		background: var(--fond-surface);
		font-size: 15px;
		color: var(--encre);
	}
	.segmente button + button {
		border-left: 1.5px solid var(--bordure-interactive);
	}
	.segmente button.actif {
		background: var(--couleur-primaire);
		color: #fff;
		font-weight: 600;
	}
	.champ-date {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 15px;
		font-weight: 500;
	}
	.champ-date input {
		height: 56px;
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		padding: 0 var(--esp-4);
		font-size: 17px;
		background: var(--fond-surface);
	}
	.commentaire {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 15px;
		font-weight: 500;
	}
	textarea {
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		padding: var(--esp-3) var(--esp-4);
		font-size: 17px;
		background: var(--fond-surface);
		resize: vertical;
	}

	/* Recherche plein écran */
	.recherche-plein-ecran {
		position: fixed;
		inset: 0;
		background: var(--fond-page);
		z-index: var(--z-modale);
		display: flex;
		flex-direction: column;
	}
	.barre {
		display: flex;
		align-items: center;
		gap: var(--esp-2);
		padding: var(--esp-2) var(--esp-4);
	}
	.fermer {
		width: 48px;
		height: 48px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		color: var(--encre);
	}
	.champ-recherche {
		flex: 1;
		display: flex;
		align-items: center;
		gap: var(--esp-2);
		height: 56px;
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		padding: 0 var(--esp-4);
		color: var(--encre-secondaire);
	}
	.champ-recherche input {
		flex: 1;
		border: none;
		background: none;
		font-size: 17px;
		height: 100%;
	}
	.champ-recherche input:focus {
		outline: none;
	}
	.resultats {
		flex: 1;
		overflow-y: auto;
		list-style: none;
		margin: 0;
		padding: 0 var(--esp-4);
	}
	.resultats button {
		width: 100%;
		min-height: 64px;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: 2px;
		background: none;
		border: none;
		border-bottom: 1px solid var(--bordure);
		text-align: left;
		padding: var(--esp-2) 0;
	}
	.resultats .nom {
		font-size: 17px;
		font-weight: 600;
		color: var(--encre);
	}
	.resultats .retire .nom {
		color: var(--encre-attenuee);
	}
	.resultats .detail {
		font-size: 13px;
		color: var(--encre-secondaire);
		display: flex;
		gap: var(--esp-2);
		align-items: center;
	}
	.pilule-retire {
		background: var(--attente-fond);
		color: var(--attente-texte);
		padding: 2px 8px;
		border-radius: var(--rayon-plein);
	}
	.aucun {
		padding: var(--esp-6) 0;
		color: var(--encre-secondaire);
		font-size: 15px;
	}
	.bandeau-fraicheur {
		background: var(--info-fond);
		color: var(--info-texte);
		font-size: 13px;
		line-height: 18px;
		padding: var(--esp-2) var(--esp-4);
		margin: 0 var(--esp-4) var(--esp-2);
		border-radius: var(--rayon-s);
	}
	.titre-section {
		padding: var(--esp-3) 0 var(--esp-1);
		font-size: 13px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--encre-secondaire);
	}
	.reprise-dose {
		align-self: flex-start;
		min-height: 48px;
		padding: 0 var(--esp-4);
		background: var(--fond-surface);
		border: 1.5px solid var(--couleur-primaire);
		border-radius: var(--rayon-plein);
		color: var(--couleur-primaire);
		font-size: 15px;
		font-weight: 600;
	}
	.pied-recherche {
		padding: var(--esp-4);
		border-top: 1px solid var(--bordure);
		background: var(--fond-page);
	}

	/* Bottom sheet saisie manuelle — au-dessus de la recherche plein écran */
	.voile {
		position: fixed;
		inset: 0;
		background: rgba(28, 36, 32, 0.5);
		z-index: calc(var(--z-modale) + 10);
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
	.intro {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
	}
</style>
