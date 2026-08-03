<script lang="ts">
	// E-31 — Blog, liste (doc 06 § 5.4). Les 5 pages piliers sont épinglées en
	// tête ; la grille n'affiche que les articles publiés (aucun pour l'instant).
	import Seo from '$lib/composants/publics/Seo.svelte';
	import { articlesPublies, CATEGORIES, type Categorie } from '$lib/contenu/articles';

	const piliers = [
		{
			slug: 'registre-phytosanitaire-obligatoire-2027',
			titre: 'Registre phyto obligatoire 2027 : le guide complet',
			extrait:
				'Qui est concerné, le calendrier exact, les mentions de l’arrêté du 24 décembre 2025 et les formats acceptés.',
			image: '/images/pilier-obligation-2027.webp'
		},
		{
			slug: 'modele-registre-phytosanitaire-excel',
			titre: 'Modèle Excel de registre phytosanitaire (gratuit)',
			extrait:
				'Le modèle conforme à télécharger, son mode d’emploi et les limites honnêtes du tableur au quotidien.',
			image: '/images/pilier-modele-excel.webp'
		},
		{
			slug: 'logiciel-registre-phytosanitaire',
			titre: 'Logiciel de registre phytosanitaire : comparatif 2027',
			extrait:
				'Excel, MesParcelles, Smag ou appli dédiée ? Un comparatif honnête par prix, simplicité et conformité.',
			image: '/images/pilier-logiciel-comparatif.webp'
		},
		{
			slug: 'registre-phytosanitaire-viticulture',
			titre: 'Le registre phyto en viticulture',
			extrait:
				'Spécificités de la vigne, CEC et HVE, audits des négociants, exemple d’une campagne complète.',
			image: '/images/pilier-viticulture.webp'
		},
		{
			slug: 'controle-phytosanitaire-sanctions',
			titre: 'Contrôle phyto : déroulé, sanctions, checklist',
			extrait:
				'Le déroulé réel d’un contrôle, les amendes de 450 € à 30 000 €, l’impact sur les aides PAC.',
			image: '/images/pilier-controle-sanctions.webp'
		}
	];

	let filtre = $state<Categorie | 'Tous'>('Tous');
	const articlesFiltres = $derived(
		filtre === 'Tous' ? articlesPublies : articlesPublies.filter((a) => a.categorie === filtre)
	);

	const formatDate = (iso: string) =>
		new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
			new Date(`${iso}T12:00:00`)
		);
</script>

<Seo
	titre="Blog Pulvo — registre phyto, réglementation 2027, conformité"
	description="Guides pratiques sur le registre phytosanitaire numérique : obligation 2027, contrôles, IFT, DAR, viticulture. Écrit pour les exploitants, pas pour les juristes."
/>

<section class="entete">
	<h1>Le blog Pulvo</h1>
	<p class="intro">Écrit pour les exploitants, pas pour les juristes.</p>
</section>

<!-- Les 5 guides de référence (piliers épinglés) -->
<section class="guides">
	<h2 class="titre-section">Les guides de référence</h2>
	<div class="grille-guides">
		{#each piliers as pilier (pilier.slug)}
			<a class="carte-guide" href="/{pilier.slug}">
				<img src={pilier.image} alt="" width="400" height="225" loading="lazy" />
				<div class="carte-guide-texte">
					<span class="categorie">Guide de référence</span>
					<h3>{pilier.titre}</h3>
					<p>{pilier.extrait}</p>
				</div>
			</a>
		{/each}
	</div>
</section>

<!-- Filtres + grille d'articles -->
<section class="articles">
	<h2 class="titre-section">Les guides pratiques</h2>

	<div class="filtres" role="group" aria-label="Filtrer par thème">
		<button class="pilule" class:active={filtre === 'Tous'} onclick={() => (filtre = 'Tous')}>
			Tous
		</button>
		{#each CATEGORIES as cat (cat)}
			<button class="pilule" class:active={filtre === cat} onclick={() => (filtre = cat)}>
				{cat}
			</button>
		{/each}
	</div>

	{#if articlesFiltres.length > 0}
		<div class="grille-articles">
			{#each articlesFiltres as article (article.slug)}
				<a class="carte-article" href="/blog/{article.slug}">
					{#if article.image}
						<img src={article.image} alt="" width="400" height="225" loading="lazy" />
					{/if}
					<div class="carte-article-texte">
						<span class="categorie">{article.categorie}</span>
						<h3>{article.titre}</h3>
						<p>{article.extrait}</p>
						<span class="lecture">
							{#if article.misAJourLe ?? article.publieLe}
								Mis à jour le {formatDate((article.misAJourLe ?? article.publieLe)!)} ·
							{/if}
							{article.lecture} min de lecture
						</span>
					</div>
				</a>
			{/each}
		</div>
	{:else}
		<div class="a-venir">
			<p>De nouveaux guides arrivent chaque mois.</p>
			<p class="a-venir-sous">
				En attendant, les guides de référence ci-dessus couvrent l’essentiel de vos obligations.
			</p>
		</div>
	{/if}
</section>

<style>
	section {
		padding: var(--esp-12) var(--esp-4);
	}
	.titre-section {
		font-size: 24px;
		line-height: 32px;
		margin-bottom: var(--esp-8);
		max-width: 1160px;
		margin-inline: auto;
	}
	@media (min-width: 1024px) {
		.titre-section {
			font-size: 30px;
			line-height: 38px;
		}
	}

	/* En-tête */
	.entete {
		text-align: center;
		background: var(--fond-page);
	}
	h1 {
		font-size: 30px;
		line-height: 38px;
		font-weight: 700;
	}
	@media (min-width: 1024px) {
		h1 {
			font-size: 40px;
			line-height: 48px;
		}
	}
	.intro {
		font-size: 19px;
		line-height: 30px;
		color: var(--encre-secondaire);
		margin-top: var(--esp-4);
	}

	/* Guides de référence */
	.grille-guides,
	.grille-articles {
		max-width: 1160px;
		margin: 0 auto;
		display: grid;
		gap: var(--esp-5);
	}
	@media (min-width: 640px) {
		.grille-guides,
		.grille-articles {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (min-width: 1024px) {
		.grille-guides,
		.grille-articles {
			grid-template-columns: repeat(3, 1fr);
		}
	}
	.carte-guide {
		display: flex;
		flex-direction: column;
		background: var(--couleur-primaire-teinte);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		overflow: hidden;
		text-decoration: none;
		color: var(--encre);
		transition: border-color var(--transition);
	}
	.carte-guide:hover {
		border-color: var(--couleur-primaire);
	}
	.carte-guide img,
	.carte-article img {
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 9;
		object-fit: cover;
	}
	.carte-guide-texte,
	.carte-article-texte {
		padding: var(--esp-5);
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
		flex: 1;
	}
	.carte-guide h3,
	.carte-article h3 {
		font-size: 19px;
		line-height: 26px;
		font-weight: 600;
	}
	.carte-guide p,
	.carte-article p {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
	}
	.categorie {
		font-size: 13px;
		font-weight: 500;
		color: var(--couleur-primaire);
	}

	/* Filtres */
	.filtres {
		max-width: 1160px;
		margin: 0 auto var(--esp-8);
		display: flex;
		flex-wrap: wrap;
		gap: var(--esp-2);
	}
	.pilule {
		min-height: 48px;
		padding: 0 var(--esp-5);
		border-radius: var(--rayon-plein);
		border: 1.5px solid var(--bordure-interactive);
		background: var(--fond-surface);
		color: var(--encre);
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
		transition: background-color var(--transition), border-color var(--transition);
	}
	.pilule:hover {
		background: var(--fond-page);
	}
	.pilule.active {
		background: var(--couleur-primaire-teinte);
		border-color: var(--couleur-primaire);
		color: var(--couleur-primaire);
	}

	/* Cartes d'article */
	.carte-article {
		display: flex;
		flex-direction: column;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		box-shadow: var(--ombre-1);
		overflow: hidden;
		text-decoration: none;
		color: var(--encre);
		transition: border-color var(--transition);
	}
	.carte-article:hover {
		border-color: var(--couleur-primaire);
	}
	.lecture {
		font-size: 13px;
		color: var(--encre-secondaire);
		margin-top: auto;
		padding-top: var(--esp-2);
	}

	/* État à venir */
	.a-venir {
		max-width: 640px;
		margin: 0 auto;
		text-align: center;
		background: var(--fond-page);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-10) var(--esp-6);
	}
	.a-venir p {
		font-size: 19px;
		font-weight: 600;
		color: var(--encre);
	}
	.a-venir-sous {
		font-size: 15px !important;
		font-weight: 400 !important;
		color: var(--encre-secondaire) !important;
		margin-top: var(--esp-3);
	}
</style>
