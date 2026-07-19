<script lang="ts">
	// Pilier P3 — Comparatif logiciels (docs/02-seo.md § 4.2, § 6, § 7).
	// Gabarit E-32 ; schema Article + ItemList ; méthodologie affichée.
	import { ChevronDown } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	const sommaire = [
		{ id: 'methodologie', titre: 'Notre méthodologie' },
		{ id: 'comparatif', titre: 'Le comparatif' },
		{ id: 'excel', titre: 'Le cas Excel' },
		{ id: 'choisir', titre: 'Comment choisir' }
	];

	// Comparatif honnête : Pulvo, tableur, suites de gestion, micro-SaaS.
	const solutions = [
		{
			nom: 'Tableur (Excel, LibreOffice)',
			prix: '0 €',
			profil: 'Petites exploitations très rigoureuses',
			points: 'Gratuit, conforme si bien structuré, aucune dépendance.',
			limites:
				'Saisie pénible sur téléphone, pas de hors ligne fiable, aucune vérification d’AMM, mise à jour réglementaire à votre charge.'
		},
		{
			nom: 'Pulvo',
			prix: '0 € (3 parcelles) ou 139 €/an TTC',
			profil: 'Exploitations qui ne veulent qu’un registre, simple et mobile',
			points:
				'Saisie en 30 secondes depuis le tracteur, 100 % hors ligne, base E-Phy embarquée, export conforme inclus même en gratuit, jusqu’à 5 utilisateurs.',
			limites: 'Ne fait que le registre : pas de cartographie, pas de gestion de marges, pas de plan de fumure — c’est un choix assumé.'
		},
		{
			nom: 'Suites de gestion (MesParcelles, Smag, Isagri)',
			prix: 'de l’ordre de 400 à 800 €/an',
			profil: 'Grandes structures qui veulent piloter toute l’exploitation',
			points:
				'Couverture fonctionnelle large : cartographie, marges, PAC, fumure — le registre y est un module parmi d’autres.',
			limites:
				'Prix élevé pour un besoin de registre seul, prise en main qui demande formation et paramétrage, mobile souvent secondaire.'
		},
		{
			nom: 'Autres micro-SaaS registre',
			prix: 'souvent 8 à 12 €/mois',
			profil: 'Exploitations cherchant un outil dédié',
			points: 'Centrés registre, prix contenus, prise en main rapide.',
			limites:
				'Offres jeunes et variables : vérifiez le vrai fonctionnement hors ligne, les limites du gratuit et surtout si l’export conforme est inclus sans payer.'
		}
	];

	const faq = [
		{
			question: 'Faut-il obligatoirement un logiciel pour être conforme en 2027 ?',
			reponse:
				'Non. L’État n’impose aucun logiciel : un tableur bien structuré, contenant les mentions de l’arrêté du 24 décembre 2025, est conforme. Le logiciel n’est pas une obligation, c’est un confort — celui de ne pas ressaisir, de ne pas se tromper d’AMM et de ne pas maintenir un fichier soi-même.'
		},
		{
			question: 'Pourquoi les suites de gestion coûtent-elles 400 à 800 € par an ?',
			reponse:
				'Parce qu’elles font beaucoup plus que le registre : cartographie, marges, déclarations PAC, plans de fumure. Si vous utilisez tout cela, le prix se défend. Si vous ne cherchez qu’un registre conforme, vous payez surtout des fonctions que vous n’utiliserez pas.'
		},
		{
			question: 'Un logiciel gratuit peut-il suffire ?',
			reponse:
				'Oui, selon la taille de votre parcellaire. La formule gratuite de Pulvo couvre 3 parcelles avec traitements illimités et export conforme inclus. Attention en revanche aux gratuits qui verrouillent l’export ou limitent les saisies : un registre que vous ne pouvez pas sortir le jour du contrôle ne sert à rien.'
		},
		{
			question: 'Ce comparatif est-il vraiment honnête, venant d’un éditeur ?',
			reponse:
				'Nous affichons la méthodologie et les limites de Pulvo au même titre que celles des autres : pas de cartographie, pas de gestion d’exploitation. Si vous avez besoin d’une suite complète, une suite complète vous servira mieux. Notre conviction se limite à un cas : si vous ne voulez qu’un registre, vous ne devriez payer que pour un registre.'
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
				name: 'Logiciel de registre phytosanitaire',
				item: 'https://pulvo.fr/logiciel-registre-phytosanitaire'
			}
		]
	};
	const schemaArticle = {
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: 'Logiciel de registre phytosanitaire : comparatif 2027',
		datePublished: '2026-07-17',
		dateModified: '2026-07-17',
		author: { '@type': 'Organization', name: 'Pulvo' },
		publisher: { '@type': 'Organization', name: 'Pulvo' }
	};
	const schemaListe = {
		'@context': 'https://schema.org',
		'@type': 'ItemList',
		itemListElement: solutions.map((s, i) => ({
			'@type': 'ListItem',
			position: i + 1,
			name: s.nom
		}))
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
	titre="Logiciel registre phytosanitaire : comparatif 2027 et prix"
	description="Excel, MesParcelles, Smag ou appli dédiée ? Comparatif honnête des solutions de registre phyto par prix, simplicité et conformité 2027."
	ogImage="/images/og-pilier-logiciel.png"
	schema={[schemaFil, schemaArticle, schemaListe, schemaFaq]}
/>

<article class="pilier">
	<nav class="fil" aria-label="Fil d’Ariane">
		<a href="/">Accueil</a>
		<span aria-hidden="true">›</span>
		<a href="/blog">Blog</a>
		<span aria-hidden="true">›</span>
		<span aria-current="page">Comparatif des logiciels</span>
	</nav>

	<span class="categorie">Guide de référence · Choisir son outil</span>
	<h1>Logiciel de registre phytosanitaire : le comparatif 2027</h1>

	<p class="verification">
		Dernière vérification réglementaire : 17 juillet 2026 — prix et offres relevés en juillet 2026,
		mis à jour à chaque évolution notable.
	</p>

	<img
		class="illustration"
		src="/images/pilier-logiciel-comparatif.webp"
		alt="Comparaison de solutions logicielles de registre phytosanitaire sur un bureau"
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
				Faut-il payer 400 à 800 € par an pour tenir un registre obligatoire ? Pas forcément. Voici
				un comparatif des solutions disponibles — tableur compris — par prix, simplicité et
				conformité à l’échéance du 1ᵉʳ janvier 2027. Pulvo édite l’une d’elles : la méthodologie et
				les limites de chacune, y compris les nôtres, sont affichées.
			</p>

			<section id="methodologie">
				<h2>Notre méthodologie</h2>
				<p>
					Nous comparons quatre familles de solutions sur les critères qui comptent pour la seule
					tenue du registre : le <strong>prix annuel réel</strong>, la
					<strong>simplicité de prise en main</strong> (peut-on saisir dès la première minute ?), la
					<strong>saisie mobile et hors ligne</strong> (le traitement se décide au champ, pas au
					bureau) et la <strong>conformité</strong> au règlement (UE) 2023/564 et à l’arrêté du
					24 décembre 2025 — dont les exigences sont détaillées dans notre
					<a href="/registre-phytosanitaire-obligatoire-2027">guide de l’obligation 2027</a>.
				</p>
			</section>

			<section id="comparatif">
				<h2>Le comparatif</h2>
				<div class="cartes-solutions">
					{#each solutions as solution (solution.nom)}
						<div class="carte-solution" class:pulvo={solution.nom === 'Pulvo'}>
							<h3>{solution.nom}</h3>
							<p class="prix-solution">{solution.prix}</p>
							<p class="profil-solution">{solution.profil}</p>
							<p><strong>Points forts.</strong> {solution.points}</p>
							<p><strong>Limites.</strong> {solution.limites}</p>
						</div>
					{/each}
				</div>
			</section>

			<div class="cta-encart">
				<p>
					<strong>Essayez Pulvo gratuitement</strong> — 3 parcelles, export conforme inclus. Vous
					jugerez sur pièce, pas sur une plaquette.
				</p>
				<Bouton href="/inscription">Créer mon compte</Bouton>
			</div>

			<section id="excel">
				<h2>Le cas Excel : gratuit, conforme… et exigeant</h2>
				<p>
					Un tableur bien structuré reste une réponse valable : aucun logiciel n’est imposé par
					l’État, et les fichiers structurés sont acceptés là où le manuscrit scanné en PDF est
					refusé. Nous mettons d’ailleurs à disposition un
					<a href="/modele-registre-phytosanitaire-excel">modèle Excel gratuit et conforme</a>. La
					vraie question n’est pas la conformité du tableur, mais sa tenue : ressaisie le soir de
					mémoire, colonnes AMM à vérifier soi-même dans E-Phy, fichier à maintenir à jour à chaque
					évolution réglementaire. Sur une saison de douze à seize passages, la corvée s’additionne.
				</p>
			</section>

			<section id="choisir">
				<h2>Comment choisir, en trois questions</h2>
				<p>
					<strong>1. Utiliserez-vous plus que le registre ?</strong> Si vous voulez cartographie,
					marges et déclarations PAC dans le même outil, une suite de gestion se justifie. Sinon,
					vous paierez chaque année des fonctions inutilisées.
				</p>
				<p>
					<strong>2. Où saisirez-vous ?</strong> Si la réponse est « au champ, souvent sans
					réseau », exigez une démonstration du mode hors ligne réel — c’est là que la plupart des
					outils déçoivent. En viticulture, où les passages s’enchaînent d’avril à août, ce point
					est décisif : voyez notre <a href="/registre-phytosanitaire-viticulture">guide du registre
					en viticulture</a>.
				</p>
				<p>
					<strong>3. Que se passe-t-il le jour du contrôle ?</strong> Vérifiez que l’export conforme
					est inclus dans votre formule — y compris gratuite — et que vos données restent
					exportables intégralement. Un registre pris en otage par son éditeur est un piège, pas un
					outil. Sur le déroulé d’un contrôle, voyez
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

	/* Cartes du comparatif */
	.cartes-solutions {
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
	}
	.carte-solution {
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		box-shadow: var(--ombre-1);
		padding: var(--esp-5);
	}
	.carte-solution.pulvo {
		border: 2px solid var(--couleur-primaire);
	}
	.carte-solution h3 {
		font-size: 19px;
		line-height: 26px;
		font-weight: 600;
	}
	.prix-solution {
		font-family: var(--police-titres);
		font-weight: 700;
		font-size: 19px;
		color: var(--couleur-accent);
		margin: var(--esp-1) 0 !important;
	}
	.profil-solution {
		font-size: 15px !important;
		line-height: 22px !important;
		color: var(--encre-secondaire) !important;
	}
	.carte-solution p {
		font-size: 15px;
		line-height: 24px;
		margin-bottom: var(--esp-2);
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
