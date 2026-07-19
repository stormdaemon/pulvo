<script lang="ts">
	// Pilier P1 (docs/02-seo.md § 4.2, § 6, § 7). Gabarit E-32 (doc 06 § 5.5).
	// Page la plus mise à jour du site : date de vérification affichée.
	import { ChevronDown } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	const sommaire = [
		{ id: 'concernes', titre: 'Qui est concerné' },
		{ id: 'calendrier', titre: 'Le calendrier exact : 2027, 2029, 2030' },
		{ id: 'mentions', titre: 'Les mentions obligatoires' },
		{ id: 'formats', titre: 'Formats acceptés et refusés' },
		{ id: 'sanctions', titre: 'Ce que vous risquez' }
	];

	const faq = [
		{
			question: 'Le registre papier est-il vraiment interdit en 2027 ?',
			reponse:
				'Le cahier manuscrit n’est pas « interdit » au sens strict, mais il ne suffit plus : à compter du 1ᵉʳ janvier 2027, le registre doit exister au format électronique lisible par machine. Pendant la période transitoire, vous pouvez encore noter sur papier à condition de convertir ces données au format électronique avant le 31 janvier de l’année suivante.'
		},
		{
			question: 'Un simple tableur Excel est-il conforme ?',
			reponse:
				'Oui, à condition qu’il contienne toutes les mentions de l’arrêté du 24 décembre 2025 et qu’il soit exporté dans un format structuré (tableur, CSV, XML). Un PDF scanné d’un cahier manuscrit, lui, est refusé. Nous détaillons les colonnes exactes et les limites d’Excel dans notre guide dédié.'
		},
		{
			question: 'Les exploitations en agriculture biologique sont-elles concernées ?',
			reponse:
				'Oui. L’obligation s’applique à toute exploitation utilisant des produits phytopharmaceutiques, y compris ceux autorisés en bio. L’arrêté impose d’ailleurs de préciser le caractère biologique de la production dans le registre.'
		},
		{
			question: 'Combien de temps dois-je conserver mon registre ?',
			reponse:
				'Au minimum 5 ans, conformément à l’arrêté du 16 juin 2009. Cette obligation de conservation est indépendante du passage au format numérique : vos anciens registres restent à conserver.'
		}
	];

	let faqOuverte = $state<number | null>(null);

	const schemaFil = {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: [
			{ '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://pulvo.fr/' },
			{
				'@type': 'ListItem',
				position: 2,
				name: 'Registre phytosanitaire obligatoire 2027',
				item: 'https://pulvo.fr/registre-phytosanitaire-obligatoire-2027'
			}
		]
	};
	const schemaArticle = {
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: 'Registre phytosanitaire obligatoire 2027 : le guide complet',
		datePublished: '2026-07-17',
		dateModified: '2026-07-17',
		author: { '@type': 'Organization', name: 'Pulvo' },
		publisher: { '@type': 'Organization', name: 'Pulvo' }
	};
	const schemaFaq = {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faq.map((q) => ({
			'@type': 'Question',
			name: q.question,
			acceptedAnswer: { '@type': 'Answer', text: q.reponse }
		}))
	};
</script>

<Seo
	titre="Registre phytosanitaire obligatoire 2027 : le guide complet"
	description="Qui est concerné, quelles mentions, quels formats acceptés : tout sur l'obligation de registre phyto numérique au 1er janvier 2027 (arrêté du 24/12/2025)."
	ogImage="/images/og-pilier-obligation-2027.png"
	schema={[schemaFil, schemaArticle, schemaFaq]}
/>

<article class="pilier">
	<nav class="fil" aria-label="Fil d’Ariane">
		<a href="/">Accueil</a>
		<span aria-hidden="true">›</span>
		<a href="/blog">Blog</a>
		<span aria-hidden="true">›</span>
		<span aria-current="page">Obligation 2027</span>
	</nav>

	<span class="categorie">Guide de référence · Obligation 2027</span>
	<h1>Registre phytosanitaire obligatoire en 2027 : le guide complet</h1>

	<p class="verification">
		Dernière vérification réglementaire : 17 juillet 2026 — sources primaires : règlement (UE)
		2023/564, arrêté du 24 décembre 2025.
	</p>

	<img
		class="illustration"
		src="/images/pilier-obligation-2027.webp"
		alt="Un exploitant consulte le calendrier réglementaire du registre phytosanitaire"
		width="960"
		height="480"
		fetchpriority="high"
	/>

	<div class="corps-mise-en-page">
		<nav class="sommaire" aria-label="Dans ce guide">
			<h2>Dans ce guide</h2>
			<ol>
				{#each sommaire as item (item.id)}
					<li><a href="#{item.id}">{item.titre}</a></li>
				{/each}
			</ol>
		</nav>

		<div class="corps">
			<p class="chapo">
				Au 1ᵉʳ janvier 2027, le registre des traitements phytosanitaires devient obligatoire au
				format électronique lisible par machine. Le cahier papier de fin de journée et le PDF scanné
				ne suffiront plus. Voici, sources à l’appui, ce que l’obligation change concrètement pour
				votre exploitation.
			</p>

			<section id="concernes">
				<h2>Qui est concerné</h2>
				<p>
					L’obligation vise <strong>toutes les exploitations utilisant des produits
					phytopharmaceutiques</strong>, quelle que soit leur taille ou leur production :
					viticulture, grandes cultures, maraîchage, arboriculture. Les exploitations en agriculture
					biologique ne sont pas exemptées — dès lors qu’un produit phytopharmaceutique est utilisé,
					même autorisé en bio, il doit être consigné.
				</p>
				<p>
					La responsabilité du registre incombe à l’exploitant. Lorsqu’un salarié ou une entreprise
					de travaux agricoles réalise le traitement, c’est toujours à l’exploitant que revient la
					tenue du registre : il doit récupérer les informations et les consigner sans tarder.
				</p>
			</section>

			<section id="calendrier">
				<h2>Le calendrier exact : 2027, 2029, 2030</h2>
				<p>
					Le règlement d’exécution <strong>(UE) 2023/564</strong> du 10 mars 2023 impose un registre
					des traitements au format électronique. Après un premier report de 2026, l’application en
					France est fixée au <strong>1ᵉʳ janvier 2027</strong>. L’arrêté du 24 décembre 2025 en
					précise les modalités françaises.
				</p>
				<p>
					Une <strong>période transitoire</strong> est prévue de 2027 à 2029 : la saisie sur papier
					reste tolérée, à condition de convertir les données au format électronique
					<strong>avant le 31 janvier de l’année suivante</strong>. À partir du 1ᵉʳ janvier 2030, ce
					délai de conversion tombe à 30 jours. En cas de contrôle, vous disposez de
					<strong>10 jours ouvrables</strong> pour transmettre vos données au format électronique.
				</p>
			</section>

			<div class="cta-encart">
				<p>
					<strong>Essayez Pulvo gratuitement</strong> — 3 parcelles, export conforme inclus. La
					saisie prend trente secondes, même sans réseau.
				</p>
				<Bouton href="/inscription">Créer mon compte</Bouton>
			</div>

			<section id="mentions">
				<h2>Les mentions obligatoires</h2>
				<p>
					L’arrêté du 24 décembre 2025 fixe les informations à consigner pour chaque traitement.
					Elles doivent toutes figurer dans votre registre :
				</p>
				<ul>
					<li>le <strong>SIRET</strong> de l’exploitation ;</li>
					<li>le <strong>nom commercial et le numéro d’AMM</strong> du produit utilisé ;</li>
					<li>la <strong>date</strong> d’utilisation ;</li>
					<li>la <strong>dose appliquée</strong> ;</li>
					<li>la <strong>surface</strong> ou le volume traité ;</li>
					<li>la <strong>culture</strong> et la <strong>localisation</strong> (parcelle ou îlot PAC) ;</li>
					<li>le caractère <strong>« agriculture biologique »</strong> de la production le cas échéant.</li>
				</ul>
				<p>
					Le numéro d’AMM se vérifie dans la base <strong>E-Phy</strong> de l’ANSES, qui fait
					référence sur l’autorisation d’un produit et ses usages. Pour comprendre le détail de
					chaque mention, consultez notre article sur les
					<a href="/blog/mentions-obligatoires-registre-phytosanitaire">huit mentions obligatoires</a>.
				</p>
			</section>

			<section id="formats">
				<h2>Formats acceptés et refusés</h2>
				<p>
					Le format doit être <strong>structuré et lisible par machine</strong> : tableurs, fichiers
					CSV, XML ou exports de logiciels sont acceptés. À l’inverse, le
					<strong>manuscrit scanné en PDF est refusé</strong> — c’est le principal changement pour
					qui tient un cahier. Aucun logiciel n’est imposé par l’État, et il n’existe pas encore de
					fichier officiel unique du ministère.
				</p>
				<p>
					Un tableur bien construit peut donc suffire : nous proposons un
					<a href="/modele-registre-phytosanitaire-excel">modèle Excel gratuit et conforme</a>. Reste
					qu’à le remplir à la main, saison après saison, un tableur montre vite ses limites — c’est
					ce que nous détaillons dans notre
					<a href="/logiciel-registre-phytosanitaire">comparatif des logiciels de registre</a>.
				</p>
			</section>

			<section id="sanctions">
				<h2>Ce que vous risquez</h2>
				<p>
					Un registre absent ou incomplet expose à une amende de l’ordre de <strong>450 €</strong>,
					pouvant atteindre <strong>1 500 €</strong> en sanction administrative, ainsi qu’à une
					<strong>réduction ou une perte d’aides PAC</strong> et au blocage d’une certification. Pour
					un produit utilisé sans autorisation (AMM), la sanction peut grimper jusqu’à
					<strong>30 000 €</strong>. Le déroulé complet d’un contrôle est expliqué dans notre guide
					<a href="/controle-phytosanitaire-sanctions">contrôle phyto : déroulé et sanctions</a>.
				</p>
			</section>

			<div class="cta-encart">
				<p>
					<strong>Passez au registre numérique en 5 minutes.</strong> Pulvo capture toutes les
					mentions de l’arrêté à la saisie et exporte un registre conforme en un clic — gratuitement
					jusqu’à 3 parcelles.
				</p>
				<Bouton href="/inscription">Créer mon compte</Bouton>
			</div>

			<section class="faq">
				<h2>Questions fréquentes</h2>
				{#each faq as item, i (item.question)}
					<div class="accordeon" class:ouvert={faqOuverte === i}>
						<button
							aria-expanded={faqOuverte === i}
							onclick={() => (faqOuverte = faqOuverte === i ? null : i)}
						>
							{item.question}
							<ChevronDown size={24} aria-hidden="true" />
						</button>
						{#if faqOuverte === i}
							<p>{item.reponse}</p>
						{/if}
					</div>
				{/each}
			</section>
		</div>
	</div>
</article>

<style>
	.pilier {
		max-width: 1160px;
		margin: 0 auto;
		padding: var(--esp-8) var(--esp-4) var(--esp-12);
	}
	.fil {
		font-size: 13px;
		color: var(--encre-secondaire);
		display: flex;
		flex-wrap: wrap;
		gap: var(--esp-2);
		align-items: center;
	}
	.fil a {
		color: var(--encre-secondaire);
	}
	.fil a:hover {
		color: var(--couleur-primaire);
	}
	.categorie {
		display: block;
		margin-top: var(--esp-6);
		font-size: 13px;
		font-weight: 500;
		color: var(--couleur-primaire);
	}
	h1 {
		font-size: 30px;
		line-height: 38px;
		font-weight: 700;
		margin-top: var(--esp-2);
		max-width: 20ch;
	}
	@media (min-width: 1024px) {
		h1 {
			font-size: 40px;
			line-height: 48px;
		}
	}
	.verification {
		margin-top: var(--esp-4);
		background: var(--info-fond);
		color: var(--info-texte);
		border-left: 4px solid var(--info);
		border-radius: var(--rayon-s);
		padding: var(--esp-3) var(--esp-4);
		font-size: 15px;
		line-height: 22px;
	}
	.illustration {
		width: 100%;
		height: auto;
		border-radius: var(--rayon-l);
		border: 1px solid var(--bordure);
		margin-top: var(--esp-6);
	}

	.corps-mise-en-page {
		margin-top: var(--esp-8);
		display: grid;
		gap: var(--esp-8);
	}
	@media (min-width: 1024px) {
		.corps-mise-en-page {
			grid-template-columns: 8fr 3fr;
		}
		.sommaire {
			order: 2;
			position: sticky;
			top: var(--esp-6);
			align-self: start;
		}
	}

	.sommaire {
		background: var(--fond-page);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		padding: var(--esp-5);
	}
	.sommaire h2 {
		font-size: 15px;
		font-weight: 600;
		color: var(--encre-secondaire);
		margin-bottom: var(--esp-3);
	}
	.sommaire ol {
		margin: 0;
		padding-left: var(--esp-5);
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.sommaire a {
		font-size: 15px;
		color: var(--encre);
	}
	.sommaire a:hover {
		color: var(--couleur-primaire);
	}

	.corps {
		max-width: 68ch;
	}
	.chapo {
		font-size: 19px;
		line-height: 30px;
		color: var(--encre-secondaire);
		margin-bottom: var(--esp-8);
	}
	.corps section {
		margin-bottom: var(--esp-8);
		scroll-margin-top: var(--esp-8);
	}
	.corps h2 {
		font-size: 24px;
		line-height: 32px;
		font-weight: 600;
		margin-bottom: var(--esp-4);
	}
	.corps p {
		font-size: 17px;
		line-height: 28px;
		color: var(--encre);
		margin-bottom: var(--esp-4);
	}
	.corps ul {
		margin: 0 0 var(--esp-4);
		padding-left: var(--esp-6);
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.corps li {
		font-size: 17px;
		line-height: 26px;
	}
	.corps a {
		color: var(--couleur-primaire);
		text-decoration: underline;
	}

	.cta-encart {
		background: var(--couleur-primaire-teinte);
		border-left: 4px solid var(--couleur-primaire);
		border-radius: var(--rayon-l);
		padding: var(--esp-5);
		margin: var(--esp-8) 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
		align-items: flex-start;
	}
	.cta-encart p {
		font-size: 17px;
		line-height: 26px;
		color: var(--encre);
		margin: 0;
	}

	/* FAQ */
	.faq .accordeon {
		border-bottom: 1px solid var(--bordure);
	}
	.faq button {
		width: 100%;
		min-height: 56px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--esp-4);
		background: none;
		border: none;
		text-align: left;
		font-size: 17px;
		font-weight: 600;
		color: var(--encre);
		padding: var(--esp-4) 0;
	}
	.faq button :global(svg) {
		flex-shrink: 0;
		transition: transform var(--transition);
	}
	.faq .accordeon.ouvert button :global(svg) {
		transform: rotate(180deg);
	}
	.faq .accordeon p {
		padding: 0 0 var(--esp-4);
		font-size: 17px;
		line-height: 28px;
		color: var(--encre-secondaire);
	}
</style>
