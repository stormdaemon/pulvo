<script lang="ts">
	// E-29 — Tarifs (doc 06 § 5.2). Un prix unique et net, aucune mention barrée,
	// aucune promo. Le 139 € est l'élément le plus grand après le titre.
	import { Check, ChevronDown } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	// Grille comparative (docs/01-concept.md § 4.1).
	const comparatif = [
		{ critere: 'Prix', gratuit: '0 €', standard: '139 €/an TTC' },
		{ critere: 'Parcelles', gratuit: '3 maximum', standard: 'Illimitées' },
		{
			critere: 'Traitements',
			gratuit: 'Illimités sur les 3 parcelles',
			standard: 'Illimités'
		},
		{ critere: 'Utilisateurs', gratuit: '1', standard: "Jusqu'à 5" },
		{
			critere: 'Historique consultable',
			gratuit: 'Campagne en cours',
			standard: 'Toutes les campagnes',
			note: 'La loi impose de conserver le registre 5 ans. Votre historique n’est jamais supprimé : sur la formule gratuite, il redevient consultable dès le passage au Standard, et reste dans l’export de données.'
		},
		{
			critere: 'Export du registre conforme',
			gratuit: 'Oui (CSV + PDF)',
			standard: 'Oui (CSV + PDF)'
		},
		{ critere: 'Export intégral des données', gratuit: 'Oui', standard: 'Oui' },
		{
			critere: 'Support',
			gratuit: 'FAQ et e-mail, sans engagement',
			standard: 'E-mail prioritaire (< 48 h)'
		}
	];

	const faq = [
		{
			question: 'Pourquoi la facturation est-elle annuelle ?',
			reponse:
				'Vos traitements se concentrent d’avril à août : un abonnement mensuel n’aurait pas de sens pour un usage saisonnier. La facturation annuelle vous évite douze prélèvements, et un seul renouvellement à gérer. C’est aussi ce qui nous permet de tenir un prix de 139 € au lieu des 400 à 800 € des suites de gestion.'
		},
		{
			question: 'Que se passe-t-il si je résilie ?',
			reponse:
				'Vous résiliez en ligne, en deux clics, quand vous voulez. Votre abonnement reste actif jusqu’à la fin de l’année déjà réglée — aucun prélèvement supplémentaire. Vos données restent exportables intégralement, avant comme après la résiliation.'
		},
		{
			question: 'L’export conforme est-il vraiment gratuit ?',
			reponse:
				'Oui, y compris sur la formule gratuite. Verrouiller l’export ferait de Pulvo un piège, et ce n’est pas notre façon de travailler. La limite du gratuit est structurelle — 3 parcelles — pas fonctionnelle : vous exportez un registre conforme même sans payer.'
		},
		{
			question: 'Le compte de mon salarié coûte-t-il plus cher ?',
			reponse:
				'Non. La formule Standard inclut jusqu’à 5 utilisateurs sans supplément. Votre salarié saisit depuis son propre téléphone, chaque traitement porte le nom de celui qui l’a enregistré, et vous restez responsable du registre.'
		}
	];

	let faqOuverte = $state<number | null>(null);

	const schemaProduit = {
		'@context': 'https://schema.org',
		'@type': 'Product',
		name: 'Pulvo — Registre phytosanitaire',
		description:
			'Registre phytosanitaire numérique conforme au règlement (UE) 2023/564 et à l’arrêté du 24 décembre 2025.',
		brand: { '@type': 'Brand', name: 'Pulvo' },
		offers: [
			{
				'@type': 'Offer',
				name: 'Gratuit',
				price: '0',
				priceCurrency: 'EUR',
				availability: 'https://schema.org/InStock',
				url: 'https://pulvo.fr/inscription'
			},
			{
				'@type': 'Offer',
				name: 'Standard',
				price: '139',
				priceCurrency: 'EUR',
				availability: 'https://schema.org/InStock',
				url: 'https://pulvo.fr/inscription',
				priceSpecification: {
					'@type': 'UnitPriceSpecification',
					price: '139',
					priceCurrency: 'EUR',
					billingDuration: 'P1Y',
					unitCode: 'ANN'
				}
			}
		]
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
	titre="Tarifs Pulvo : registre phyto à 139 €/an, essai gratuit"
	description="Un seul prix : 139 €/an tout compris, jusqu'à 5 utilisateurs. Ou gratuit jusqu'à 3 parcelles, export conforme inclus. Sans engagement, résiliable en ligne."
	ogImage="/images/og-tarifs.png"
	schema={[schemaProduit, schemaFaq]}
/>

<section class="entete">
	<h1>Un seul prix. Tout compris.</h1>
	<p class="intro">
		Essayez gratuitement, passez au Standard quand vos parcelles le demandent.
	</p>
</section>

<!-- Deux cartes de prix -->
<section class="prix">
	<div class="cartes-prix">
		<article class="carte-prix recommande">
			<span class="badge">Recommandé</span>
			<h2>Standard</h2>
			<p class="montant grand">139 €/an TTC</p>
			<p class="sous-montant">soit moins de 12 € par mois — facturation annuelle</p>
			<ul>
				<li><Check size={20} aria-hidden="true" />Parcelles illimitées</li>
				<li><Check size={20} aria-hidden="true" />Jusqu'à 5 utilisateurs</li>
				<li><Check size={20} aria-hidden="true" />Historique de toutes les campagnes</li>
				<li><Check size={20} aria-hidden="true" />Export conforme et intégral</li>
				<li><Check size={20} aria-hidden="true" />Support e-mail prioritaire (&lt; 48 h)</li>
			</ul>
			<Bouton href="/inscription" pleineLargeur>Essayer gratuitement — sans carte bancaire</Bouton>
		</article>
		<article class="carte-prix">
			<h2>Gratuit</h2>
			<p class="montant">0 €</p>
			<p class="sous-montant">pour essayer grandeur nature</p>
			<ul>
				<li><Check size={20} aria-hidden="true" />3 parcelles</li>
				<li><Check size={20} aria-hidden="true" />1 utilisateur</li>
				<li><Check size={20} aria-hidden="true" />Traitements illimités</li>
				<li><Check size={20} aria-hidden="true" />Campagne en cours</li>
				<li><Check size={20} aria-hidden="true" /><strong>Export conforme inclus</strong></li>
				<li><Check size={20} aria-hidden="true" />Export intégral des données</li>
			</ul>
			<Bouton variante="secondaire" href="/inscription" pleineLargeur>
				Créer un compte gratuit
			</Bouton>
		</article>
	</div>

	<p class="honnetete">
		Sans engagement au-delà de l’année. Résiliable en deux clics. Vos données restent exportables à
		tout moment, même en gratuit.
	</p>
</section>

<!-- Tableau comparatif détaillé -->
<section class="comparatif">
	<h2 class="titre-section">Le détail, ligne par ligne</h2>

	<!-- Desktop : tableau -->
	<div class="tableau-conteneur">
		<table>
			<thead>
				<tr>
					<th scope="col">Ce que vous obtenez</th>
					<th scope="col">Gratuit</th>
					<th scope="col" class="col-standard">Standard</th>
				</tr>
			</thead>
			<tbody>
				{#each comparatif as ligne (ligne.critere)}
					<tr>
						<th scope="row">
							{ligne.critere}
							{#if ligne.note}<span class="note">{ligne.note}</span>{/if}
						</th>
						<td>{ligne.gratuit}</td>
						<td class="col-standard">{ligne.standard}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<!-- Mobile : deux listes empilées (jamais de tableau compressé) -->
	<div class="listes-mobile">
		<article class="liste-offre">
			<h3>Gratuit</h3>
			<dl>
				{#each comparatif as ligne (ligne.critere)}
					<div>
						<dt>{ligne.critere}</dt>
						<dd>{ligne.gratuit}</dd>
					</div>
				{/each}
			</dl>
		</article>
		<article class="liste-offre standard">
			<h3>Standard</h3>
			<dl>
				{#each comparatif as ligne (ligne.critere)}
					<div>
						<dt>{ligne.critere}</dt>
						<dd>
							{ligne.standard}
							{#if ligne.note}<span class="note">{ligne.note}</span>{/if}
						</dd>
					</div>
				{/each}
			</dl>
		</article>
	</div>
</section>

<!-- FAQ tarifaire -->
<section class="faq">
	<h2 class="titre-section">Vos questions sur le tarif</h2>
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

<!-- CTA final -->
<section class="cta-final">
	<Bouton href="/inscription">Essayer gratuitement — sans carte bancaire</Bouton>
	<a class="lien-connexion" href="/connexion">Se connecter</a>
</section>

<style>
	section {
		padding: var(--esp-12) var(--esp-4);
	}
	.titre-section {
		font-size: 24px;
		line-height: 32px;
		text-align: center;
		margin-bottom: var(--esp-8);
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
		padding-bottom: var(--esp-8);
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
		max-width: 56ch;
		margin-inline: auto;
	}

	/* Cartes de prix */
	.prix {
		background: var(--fond-page);
		padding-top: 0;
	}
	.cartes-prix {
		max-width: 840px;
		margin: 0 auto;
		display: grid;
		gap: var(--esp-6);
	}
	@media (min-width: 640px) {
		.cartes-prix {
			grid-template-columns: repeat(2, minmax(0, 400px));
			justify-content: center;
			align-items: start;
		}
	}
	.carte-prix {
		position: relative;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		box-shadow: var(--ombre-1);
		padding: var(--esp-6);
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
	}
	.carte-prix.recommande {
		border: 2px solid var(--couleur-primaire);
	}
	.badge {
		position: absolute;
		top: calc(-1 * var(--esp-3));
		left: var(--esp-6);
		background: var(--couleur-primaire-teinte);
		color: var(--couleur-primaire);
		font-size: 13px;
		font-weight: 600;
		padding: 4px 12px;
		border-radius: var(--rayon-plein);
	}
	.carte-prix h2 {
		font-size: 19px;
	}
	.montant {
		font-family: var(--police-titres);
		font-size: 28px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.montant.grand {
		font-size: 34px;
	}
	.sous-montant {
		font-size: 15px;
		color: var(--encre-secondaire);
		margin-top: calc(-1 * var(--esp-3));
	}
	.carte-prix ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
		flex: 1;
	}
	.carte-prix li {
		display: flex;
		align-items: flex-start;
		gap: var(--esp-2);
		font-size: 15px;
		line-height: 22px;
	}
	.carte-prix li :global(svg) {
		color: var(--couleur-primaire);
		flex-shrink: 0;
		margin-top: 1px;
	}
	.honnetete {
		max-width: 640px;
		margin: var(--esp-8) auto 0;
		text-align: center;
		font-size: 15px;
		line-height: 24px;
		color: var(--encre-secondaire);
	}

	/* Tableau comparatif */
	.tableau-conteneur {
		display: none;
	}
	table {
		width: 100%;
		max-width: 960px;
		margin: 0 auto;
		border-collapse: collapse;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		overflow: hidden;
	}
	thead th {
		font-size: 15px;
		font-weight: 600;
		color: var(--encre-secondaire);
		background: var(--fond-page);
		text-align: left;
		padding: var(--esp-4);
	}
	tbody th {
		font-size: 15px;
		font-weight: 600;
		color: var(--encre);
		text-align: left;
		padding: var(--esp-4);
		vertical-align: top;
	}
	tbody td {
		font-size: 15px;
		color: var(--encre);
		padding: var(--esp-4);
		vertical-align: top;
	}
	tbody tr {
		border-top: 1px solid var(--bordure);
	}
	.col-standard {
		background: var(--couleur-primaire-teinte);
		color: var(--couleur-primaire);
	}
	thead .col-standard {
		color: var(--couleur-primaire);
		font-weight: 700;
	}
	.note {
		display: block;
		font-size: 13px;
		font-weight: 400;
		line-height: 18px;
		color: var(--encre-secondaire);
		margin-top: var(--esp-1);
	}

	/* Listes mobile */
	.listes-mobile {
		display: grid;
		gap: var(--esp-6);
		max-width: 640px;
		margin: 0 auto;
	}
	.liste-offre {
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		box-shadow: var(--ombre-1);
		padding: var(--esp-5);
	}
	.liste-offre.standard {
		border: 2px solid var(--couleur-primaire);
	}
	.liste-offre h3 {
		font-size: 19px;
		margin-bottom: var(--esp-4);
	}
	.liste-offre dl {
		margin: 0;
	}
	.liste-offre dl > div {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: var(--esp-3) 0;
		border-top: 1px solid var(--bordure);
	}
	.liste-offre dl > div:first-child {
		border-top: none;
		padding-top: 0;
	}
	.liste-offre dt {
		font-size: 13px;
		color: var(--encre-secondaire);
	}
	.liste-offre dd {
		margin: 0;
		font-size: 17px;
		color: var(--encre);
	}

	@media (min-width: 1024px) {
		.tableau-conteneur {
			display: block;
		}
		.listes-mobile {
			display: none;
		}
	}

	/* FAQ */
	.faq {
		max-width: 720px;
		margin: 0 auto;
	}
	.accordeon {
		border-bottom: 1px solid var(--bordure);
	}
	.accordeon button {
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
	.accordeon button :global(svg) {
		flex-shrink: 0;
		transition: transform var(--transition);
	}
	.accordeon.ouvert button :global(svg) {
		transform: rotate(180deg);
	}
	.accordeon p {
		padding: 0 0 var(--esp-4);
		font-size: 17px;
		line-height: 28px;
		color: var(--encre-secondaire);
	}

	/* CTA final */
	.cta-final {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--esp-4);
	}
	.lien-connexion {
		min-height: 48px;
		display: inline-flex;
		align-items: center;
		color: var(--couleur-primaire);
	}
</style>
