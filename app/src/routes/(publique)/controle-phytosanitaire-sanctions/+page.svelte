<script lang="ts">
	// Pilier P5 — Contrôle et sanctions (docs/02-seo.md § 4.2, § 6, § 7).
	// Gabarit E-32. Ton factuel : montants sourcés, sans catastrophisme.
	import { ChevronDown } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	const sommaire = [
		{ id: 'deroule', titre: 'Le déroulé réel d’un contrôle' },
		{ id: 'verifications', titre: 'Ce que vérifie le contrôleur' },
		{ id: 'sanctions', titre: 'Les sanctions, montants réels' },
		{ id: 'checklist', titre: 'La checklist pour être prêt' }
	];

	const checklist = [
		'Le registre existe et couvre toute la campagne, sans trou de plusieurs semaines.',
		'Chaque ligne porte le produit, son numéro d’AMM, la dose, la surface, la date, la culture et la localisation.',
		'Les produits utilisés sont autorisés pour l’usage concerné (vérification E-Phy).',
		'Les doses appliquées sont cohérentes avec les doses homologuées.',
		'Le SIRET de l’exploitation figure dans le registre.',
		'Les registres des 5 dernières années sont conservés et accessibles.',
		'Le caractère « agriculture biologique » de la production est mentionné le cas échéant.',
		'Vous savez produire le registre au format électronique sous 10 jours ouvrables.'
	];

	const faq = [
		{
			question: 'Combien coûte un registre absent ou incomplet ?',
			reponse:
				'L’amende de référence est d’environ 450 €, et peut atteindre 1 500 € en sanction administrative. S’y ajoutent des conséquences souvent plus lourdes que l’amende : réduction ou perte d’aides PAC et blocage de certification. L’usage d’un produit sans autorisation (AMM) est d’un tout autre ordre : jusqu’à 30 000 €.'
		},
		{
			question: 'Le contrôleur peut-il exiger un format électronique dès 2027 ?',
			reponse:
				'Oui. En cas de contrôle, vous disposez de 10 jours ouvrables pour transmettre les données de votre registre au format électronique. Pendant la période transitoire 2027-2029, la saisie papier reste tolérée au quotidien, mais la conversion électronique doit suivre — avant le 31 janvier de l’année suivante en régime normal.'
		},
		{
			question: 'Un registre numérique protège-t-il mieux qu’un cahier ?',
			reponse:
				'Le fond compte plus que la forme : un registre est bon s’il est complet, cohérent et saisi au fil de l’eau. Mais un outil numérique élimine les causes classiques de non-conformité — lignes reconstituées de mémoire, AMM approximatifs, cahier introuvable — et permet de produire l’export demandé en un clic au lieu de dix jours de stress.'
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
				name: 'Contrôle phytosanitaire : déroulé et sanctions',
				item: 'https://pulvo.fr/controle-phytosanitaire-sanctions'
			}
		]
	};
	const schemaArticle = {
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: 'Contrôle phytosanitaire : déroulé, sanctions et checklist',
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
	titre="Contrôle phytosanitaire : déroulé, sanctions et checklist"
	description="Ce que vérifie le contrôleur dans votre registre, les amendes réelles (450 € à 30 000 €), l'impact sur les aides PAC — et la checklist pour être prêt."
	ogImage="/images/og-pilier-controle.png"
	schema={[schemaFil, schemaArticle, schemaFaq]}
/>

<article class="pilier">
	<nav class="fil" aria-label="Fil d’Ariane">
		<a href="/">Accueil</a>
		<span aria-hidden="true">›</span>
		<a href="/blog">Blog</a>
		<span aria-hidden="true">›</span>
		<span aria-current="page">Contrôles et sanctions</span>
	</nav>

	<span class="categorie">Guide de référence · Contrôles et sanctions</span>
	<h1>Contrôle phytosanitaire : déroulé, sanctions et checklist</h1>

	<p class="verification">
		Dernière vérification réglementaire : 17 juillet 2026 — montants et procédures sourcés (DRAAF,
		conditionnalité PAC, arrêté du 24 décembre 2025).
	</p>

	<img
		class="illustration"
		src="/images/pilier-controle-sanctions.webp"
		alt="Un contrôleur examine un registre de traitements dans la cour d’une exploitation"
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
				Le contrôle phytosanitaire n’est ni une loterie ni une embuscade : ce qui est vérifié est
				connu, les sanctions sont publiées, et un registre bien tenu transforme l’exercice en
				formalité. Voici le déroulé réel, les montants exacts et la checklist pour être prêt.
			</p>

			<section id="deroule">
				<h2>Le déroulé réel d’un contrôle</h2>
				<p>
					Dans le cadre de la conditionnalité PAC, le contrôleur procède généralement par sondage :
					il tire <strong>trois cultures au sort</strong> et examine les traitements correspondants
					dans votre registre. Il ne lit pas chaque ligne de chaque campagne : il vérifie que ce
					qu’il sonde est exhaustif, cohérent et saisi « sans tarder » — pas reconstitué de mémoire
					la veille.
				</p>
				<p>
					Depuis le 1ᵉʳ janvier 2027, une exigence s’ajoute : en cas de contrôle, vous disposez de
					<strong>10 jours ouvrables</strong> pour transmettre les données de votre registre au
					format électronique lisible par machine. Le détail du calendrier et des formats acceptés
					est dans notre <a href="/registre-phytosanitaire-obligatoire-2027">guide de l’obligation
					2027</a>.
				</p>
			</section>

			<section id="verifications">
				<h2>Ce que vérifie le contrôleur</h2>
				<p>
					Quatre points concentrent l’essentiel des observations : l’<strong>exhaustivité</strong>
					du registre (chaque passage a sa ligne, chaque parcelle traitée est localisée), la
					<strong>cohérence produit/culture/dose</strong> (le produit est autorisé pour l’usage,
					la dose est plausible face à la dose homologuée dans E-Phy), la
					<strong>conservation sur 5 ans</strong> des registres passés, et la présence des
					<strong>mentions obligatoires</strong> de l’arrêté du 24 décembre 2025 — SIRET, numéro
					d’AMM, surface traitée, mention bio le cas échéant.
				</p>
			</section>

			<div class="cta-encart">
				<p>
					<strong>Essayez Pulvo gratuitement</strong> — 3 parcelles, export conforme inclus. Le jour
					du contrôle, votre registre filtré et exporté tient en trois touches.
				</p>
				<Bouton href="/inscription">Créer mon compte</Bouton>
			</div>

			<section id="sanctions">
				<h2>Les sanctions, montants réels</h2>
				<p>
					Un registre absent ou incomplet expose à une amende d’environ <strong>450 €</strong>,
					pouvant être portée à <strong>1 500 €</strong> en sanction administrative. La conséquence
					la plus coûteuse est souvent ailleurs : une <strong>réduction, voire une perte, d’aides
					PAC</strong>, et le blocage d’une certification (HVE, certifications de filière) dont
					dépendent parfois vos débouchés — un point sensible en viticulture, détaillé dans notre
					<a href="/registre-phytosanitaire-viticulture">guide du registre en vigne</a>.
				</p>
				<p>
					Un cran au-dessus, l’<strong>usage d’un produit non autorisé</strong> (sans AMM pour
					l’usage) relève d’une autre échelle : jusqu’à <strong>30 000 €</strong> d’amende. La
					vérification systématique de l’AMM à la saisie n’est pas un luxe administratif — c’est la
					protection contre le risque le plus cher du contrôle.
				</p>
			</section>

			<section id="checklist">
				<h2>La checklist pour être prêt</h2>
				<ul class="checklist">
					{#each checklist as point (point)}
						<li>{point}</li>
					{/each}
				</ul>
				<p>
					Si vous tenez votre registre au tableur, notre
					<a href="/modele-registre-phytosanitaire-excel">modèle Excel conforme</a> intègre déjà
					ces points sous forme de colonnes et d’aide-mémoire.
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
	.checklist {
		margin: 0 0 var(--esp-4);
		padding: 0;
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
	}
	.checklist li {
		font-size: 17px;
		line-height: 26px;
		padding: var(--esp-3) var(--esp-4);
		background: var(--fond-page);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-m);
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
