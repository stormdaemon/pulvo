<script lang="ts">
	// Pilier P4 — Viticulture (docs/02-seo.md § 4.2, § 6, § 7). Tête de pont
	// filière Charente/Cognac : CEC, HVE, rythme fongicide. Gabarit E-32.
	import { ChevronDown } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	const sommaire = [
		{ id: 'specificites', titre: 'Pourquoi la vigne est un cas à part' },
		{ id: 'mentions', titre: 'Ce que le registre doit contenir' },
		{ id: 'cec-hve', titre: 'CEC, HVE et audits des négociants' },
		{ id: 'dar-dre', titre: 'DAR, délai de rentrée, IFT' }
	];

	const faq = [
		{
			question: 'Le registre est-il exigé pour la Certification Environnementale Cognac ?',
			reponse:
				'Oui : la traçabilité des traitements est un critère audité de la CEC, portée par le BNIC, qui intègre la certification HVE. La filière vise 100 % des exploitations certifiées en 2028 — chaque audit passe par votre registre. Un registre tenu au fil de l’eau, complet et exportable est la meilleure préparation.'
		},
		{
			question: 'Je note mes passages le soir sur un cahier : est-ce encore possible en 2027 ?',
			reponse:
				'Pendant la période transitoire 2027-2029, oui — à condition de convertir vos notes au format électronique avant le 31 janvier de l’année suivante. À partir de 2030, la conversion devra se faire sous 30 jours. En contrôle, vous aurez 10 jours ouvrables pour transmettre le format électronique. Autant saisir directement en numérique.'
		},
		{
			question: 'Mon salarié pulvérise : qui doit remplir le registre ?',
			reponse:
				'La responsabilité du registre reste chez l’exploitant, même quand un salarié ou un prestataire réalise le traitement. L’important est de tracer qui a fait quoi : avec un outil multi-utilisateur, le salarié saisit depuis le tracteur et chaque ligne porte son nom — sans ressaisie au bureau.'
		},
		{
			question: 'Que note-t-on pour un traitement fractionné sur plusieurs parcelles ?',
			reponse:
				'Chaque parcelle traitée doit avoir sa ligne de registre : produit, n° AMM, dose, surface, date, culture et localisation. Un même passage sur cinq parcelles donne donc cinq lignes — c’est précisément la ressaisie qu’un bon outil élimine en créant les lignes automatiquement depuis une seule saisie.'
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
				name: 'Registre phytosanitaire en viticulture',
				item: 'https://pulvo.fr/registre-phytosanitaire-viticulture'
			}
		]
	};
	const schemaArticle = {
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: 'Le registre phytosanitaire en viticulture : le guide du vigneron',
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
	titre="Registre phytosanitaire en viticulture : le guide du vigneron"
	description="Registre phyto en vigne : mentions obligatoires, CEC et HVE, exemple de campagne complète. Le guide pratique du viticulteur pour l'échéance 2027."
	ogImage="/images/og-pilier-viticulture.png"
	schema={[schemaFil, schemaArticle, schemaFaq]}
/>

<article class="pilier">
	<nav class="fil" aria-label="Fil d’Ariane">
		<a href="/">Accueil</a>
		<span aria-hidden="true">›</span>
		<a href="/blog">Blog</a>
		<span aria-hidden="true">›</span>
		<span aria-current="page">Viticulture</span>
	</nav>

	<span class="categorie">Guide de référence · Viticulture</span>
	<h1>Le registre phytosanitaire en viticulture : le guide du vigneron</h1>

	<p class="verification">
		Dernière vérification réglementaire : 17 juillet 2026 — règlement (UE) 2023/564, arrêté du
		24 décembre 2025, référentiel CEC du BNIC.
	</p>

	<img
		class="illustration"
		src="/images/pilier-viticulture.webp"
		alt="Pulvérisation dans un vignoble charentais au lever du jour"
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
				La vigne est l’une des cultures les plus traitées de France : douze à seize passages
				fongicides par saison contre le mildiou, l’oïdium et le black-rot. Autant de lignes de
				registre à tenir — et, dès le 1ᵉʳ janvier 2027, à tenir au format électronique. Voici le
				guide pratique du viticulteur.
			</p>

			<section id="specificites">
				<h2>Pourquoi la vigne est un cas à part</h2>
				<p>
					La pression fongique impose un rythme soutenu de fin avril à début août, souvent décidé
					la veille pour le lendemain. Résultat : le registre viticole compte plus de lignes que
					celui de bien des grandes cultures, sur des parcelles plus nombreuses et plus petites.
					Chaque passage sur chaque parcelle est une ligne : un traitement appliqué à cinq parcelles
					en une matinée en génère cinq.
				</p>
				<p>
					S’ajoute une particularité du terrain : dans une bonne partie des vignobles — Grande
					Champagne comprise — il n’y a simplement <strong>pas de réseau</strong>. Un outil de
					saisie qui exige une connexion au moment du traitement est inutilisable au moment
					précis où l’information est fraîche.
				</p>
			</section>

			<section id="mentions">
				<h2>Ce que le registre doit contenir</h2>
				<p>
					Les exigences sont celles de l’arrêté du 24 décembre 2025, communes à toutes les
					cultures : SIRET de l’exploitation, nom commercial et <strong>numéro d’AMM</strong> du
					produit (vérifiable dans la base E-Phy de l’ANSES), date d’utilisation, dose appliquée,
					surface traitée, culture et localisation de la parcelle, et mention du caractère
					biologique le cas échéant. Le détail complet — calendrier, période transitoire
					2027-2029, formats acceptés — est dans notre
					<a href="/registre-phytosanitaire-obligatoire-2027">guide de l’obligation 2027</a>.
				</p>
				<p>
					Si vous préférez commencer au tableur, notre
					<a href="/modele-registre-phytosanitaire-excel">modèle Excel gratuit</a> comprend un onglet
					« exemple rempli en vigne » sur une campagne complète.
				</p>
			</section>

			<div class="cta-encart">
				<p>
					<strong>Essayez Pulvo gratuitement</strong> — 3 parcelles, export conforme inclus. Pensé
					d’abord pour la vigne : favoris de produits, multi-parcelles en un geste, saisie sans
					réseau.
				</p>
				<Bouton href="/inscription">Créer mon compte</Bouton>
			</div>

			<section id="cec-hve">
				<h2>CEC, HVE et audits des négociants</h2>
				<p>
					En Charente, le registre n’est pas qu’une affaire de contrôle administratif. La
					<strong>Certification Environnementale Cognac (CEC)</strong>, portée par le BNIC et qui
					intègre la certification HVE, fait de la traçabilité des traitements un critère audité.
					La filière s’est fixé un objectif de <strong>100 % des exploitations certifiées en
					2028</strong> — et les maisons de négoce le répercutent sur leurs livreurs.
				</p>
				<p>
					Concrètement, chaque audit CEC ou HVE est un moment de vérité pour votre registre :
					exhaustivité des passages, cohérence produit/culture/dose, capacité à présenter les
					données proprement. Un registre tenu au fil de l’eau, exportable en un clic, transforme
					l’audit en formalité. Un cahier reconstitué de mémoire en fin de semaine, beaucoup moins.
				</p>
			</section>

			<section id="dar-dre">
				<h2>DAR, délai de rentrée, IFT : les données qui entourent le registre</h2>
				<p>
					Trois notions accompagnent la tenue du registre en vigne. Le <strong>DAR</strong> (délai
					avant récolte) — de 3 jours minimum à 120 jours selon le produit — conditionne la date
					de vendange ; il figure dans E-Phy et sur l’étiquette. Le <strong>délai de rentrée</strong>
					dans la parcelle (arrêté du 4 mai 2017) est de 6 heures par défaut, porté à 24 h ou 48 h
					selon les mentions de danger du produit. Enfin l’<strong>IFT</strong> (indice de fréquence
					de traitement) — dose appliquée × part de parcelle traitée / dose homologuée — est
					calculé à partir de votre registre pour les MAEC, la HVE et les BCAE : un registre précis
					est la condition d’un IFT juste.
				</p>
				<p>
					En cas de contrôle conditionnalité PAC, le contrôleur vérifie l’exhaustivité et la
					cohérence de ces données — le déroulé complet est décrit dans notre guide
					<a href="/controle-phytosanitaire-sanctions">contrôle phyto : déroulé et sanctions</a>.
				</p>
			</section>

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
		max-width: 24ch;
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
