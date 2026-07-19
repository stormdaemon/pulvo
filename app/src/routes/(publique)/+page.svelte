<script lang="ts">
	// E-01 — Landing (doc 06 § 5.1). Un seul message par section, le bouton
	// primaire répété 3 fois avec le même libellé, aucun carrousel.
	import { WifiOff, FileText, Download, ChevronDown, Check } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	const faq = [
		{
			question: 'Et s’il n’y a pas de réseau dans mes vignes ?',
			reponse:
				'Pulvo fonctionne entièrement sans réseau : vos saisies sont enregistrées sur votre téléphone et envoyées automatiquement dès que vous repassez en zone couverte. Vous ne perdez jamais une saisie.'
		},
		{
			question: 'Et si vous fermez, je perds tout ?',
			reponse:
				'Non. Vos données vous appartiennent : l’export intégral (toutes vos parcelles, tous vos traitements, tout l’historique) est disponible à tout moment, dans un format ouvert et documenté — même en formule gratuite.'
		},
		{
			question: 'C’est compliqué à installer ?',
			reponse:
				'Il n’y a rien à installer : Pulvo fonctionne dans le navigateur de votre téléphone. En deux gestes, vous l’ajoutez à votre écran d’accueil comme une application. Aucune formation, aucun paramétrage.'
		},
		{
			question: 'Mon salarié peut-il saisir à ma place ?',
			reponse:
				'Oui. Invitez-le en deux clics : il saisit depuis son propre téléphone et chaque traitement porte le nom de celui qui l’a enregistré — vous restez responsable, votre registre reste traçable.'
		}
	];

	let faqOuverte = $state<number | null>(null);

	const schemaFaq = {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faq.map((q) => ({
			'@type': 'Question',
			name: q.question,
			acceptedAnswer: { '@type': 'Answer', text: q.reponse }
		}))
	};

	const schemaOrganisation = {
		'@context': 'https://schema.org',
		'@type': 'SoftwareApplication',
		name: 'Pulvo',
		applicationCategory: 'BusinessApplication',
		operatingSystem: 'Web',
		description:
			'Registre phytosanitaire numérique conforme au règlement (UE) 2023/564 et à l’arrêté du 24 décembre 2025.',
		offers: [
			{ '@type': 'Offer', price: '0', priceCurrency: 'EUR', name: 'Gratuit — 3 parcelles' },
			{ '@type': 'Offer', price: '139', priceCurrency: 'EUR', name: 'Standard — annuel' }
		]
	};
</script>

<Seo
	titre="Pulvo — Registre phytosanitaire simple, conforme 2027"
	description="Le registre phyto le plus simple de France. Saisie en 30 secondes depuis le tracteur, même sans réseau. Export conforme en 1 clic. Gratuit jusqu'à 3 parcelles."
	schema={[schemaOrganisation, schemaFaq]}
/>

<svelte:head>
	<!-- L'image héros est l'élément LCP de la landing : on la précharge en priorité,
	     en respectant le srcset pour que le mobile ne télécharge que la petite version. -->
	<link
		rel="preload"
		as="image"
		href="/images/hero-landing.webp"
		imagesrcset="/images/hero-landing-750.webp 750w, /images/hero-landing-1100.webp 1100w, /images/hero-landing.webp 1600w"
		imagesizes="(max-width: 1023px) 100vw, 42vw"
		fetchpriority="high"
	/>
</svelte:head>

<!-- 2. Héros -->
<section class="heros">
	<div class="heros-contenu">
		<div class="heros-texte">
			<h1>Le registre phyto le plus <span class="souligne">simple</span> de France.</h1>
			<p class="intro">
				Saisissez votre traitement en 30 secondes depuis le tracteur, exportez votre registre
				conforme en un clic. Obligatoire au 1<sup>er</sup> janvier 2027 — prêt en 5 minutes.
			</p>
			<div class="heros-cta">
				<Bouton href="/inscription" pleineLargeur>Essayer gratuitement — sans carte bancaire</Bouton>
				<p class="mention">Gratuit jusqu'à 3 parcelles, export conforme inclus.</p>
			</div>
		</div>
		<img
			class="heros-image"
			src="/images/hero-landing.webp"
			srcset="/images/hero-landing-750.webp 750w, /images/hero-landing-1100.webp 1100w, /images/hero-landing.webp 1600w"
			sizes="(max-width: 1023px) 100vw, 42vw"
			alt="Un viticulteur enregistre un traitement sur son téléphone, dans les vignes"
			width="720"
			height="480"
			fetchpriority="high"
		/>
	</div>
</section>

<!-- 4. Réassurance -->
<section class="reassurance">
	<div class="cartes">
		<article class="carte">
			<WifiOff size={32} aria-hidden="true" />
			<h2>Fonctionne sans réseau</h2>
			<p>Vos saisies sont enregistrées sur votre téléphone et envoyées automatiquement.</p>
		</article>
		<article class="carte">
			<FileText size={32} aria-hidden="true" />
			<h2>Export conforme inclus, même en gratuit</h2>
			<p>Le registre exigé par l'administration, en un clic — jamais pris en otage.</p>
		</article>
		<article class="carte">
			<Download size={32} aria-hidden="true" />
			<h2>Vos données vous appartiennent</h2>
			<p>Export complet à tout moment, dans un format ouvert et documenté.</p>
		</article>
	</div>
</section>

<!-- 5. Bloc réglementaire -->
<section class="reglementaire">
	<div class="bloc">
		<p>
			<strong>Le règlement (UE) 2023/564 impose le registre électronique au 1<sup>er</sup> janvier
			2027.</strong>
			Le cahier papier ne suffira plus.
		</p>
		<a href="/registre-phytosanitaire-obligatoire-2027">Comprendre l'obligation 2027 →</a>
	</div>
</section>

<!-- 6. Comment ça marche -->
<section class="etapes">
	<h2 class="titre-section">Comment ça marche</h2>
	<ol>
		<li>
			<span class="numero" aria-hidden="true">1</span>
			<h3>Créez vos parcelles</h3>
			<p>Un nom, une surface, une culture. Pas de carte, pas de dessin, pas de PACAGE.</p>
		</li>
		<li>
			<span class="numero" aria-hidden="true">2</span>
			<h3>Saisissez en 30 secondes</h3>
			<p>Produit, dose, parcelles : trois gestes depuis la cabine, avec ou sans réseau.</p>
		</li>
		<li>
			<span class="numero" aria-hidden="true">3</span>
			<h3>Exportez le jour du contrôle</h3>
			<p>Votre registre conforme à l'arrêté du 24/12/2025, en PDF ou CSV, en un clic.</p>
		</li>
	</ol>
</section>

<!-- 7. Prix -->
<section class="prix">
	<h2 class="titre-section">Un seul prix. Tout compris.</h2>
	<div class="cartes-prix">
		<article class="carte-prix">
			<h3>Gratuit</h3>
			<p class="montant">0 €</p>
			<ul>
				<li><Check size={20} aria-hidden="true" />3 parcelles</li>
				<li><Check size={20} aria-hidden="true" />Traitements illimités</li>
				<li><Check size={20} aria-hidden="true" /><strong>Export conforme inclus</strong></li>
				<li><Check size={20} aria-hidden="true" />Export intégral des données</li>
			</ul>
			<Bouton variante="secondaire" href="/inscription" pleineLargeur>Créer un compte gratuit</Bouton>
		</article>
		<article class="carte-prix recommande">
			<span class="badge">Recommandé</span>
			<h3>Standard</h3>
			<p class="montant grand">139 €/an TTC</p>
			<p class="sous-montant">soit moins de 12 € par mois — facturation annuelle</p>
			<ul>
				<li><Check size={20} aria-hidden="true" />Parcelles illimitées</li>
				<li><Check size={20} aria-hidden="true" />Jusqu'à 5 utilisateurs</li>
				<li><Check size={20} aria-hidden="true" />Historique de toutes les campagnes</li>
				<li><Check size={20} aria-hidden="true" />Support e-mail prioritaire</li>
			</ul>
			<Bouton href="/inscription" pleineLargeur>Essayer gratuitement — sans carte bancaire</Bouton>
		</article>
	</div>
	<p class="lien-tarifs"><a href="/tarifs">Voir le détail des tarifs</a></p>
</section>

<!-- 8. FAQ -->
<section class="faq">
	<h2 class="titre-section">Vos questions</h2>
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

<!-- 9. CTA final -->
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

	/* Héros */
	.heros {
		background: var(--fond-page);
	}
	.heros-contenu {
		max-width: 1160px;
		margin: 0 auto;
		display: grid;
		gap: var(--esp-8);
		align-items: center;
	}
	@media (min-width: 1024px) {
		.heros-contenu {
			grid-template-columns: 7fr 5fr;
		}
	}
	h1 {
		font-size: 34px;
		line-height: 40px;
		font-weight: 700;
	}
	@media (min-width: 1024px) {
		h1 {
			font-size: 52px;
			line-height: 58px;
		}
	}
	.souligne {
		box-shadow: inset 0 -6px 0 0 var(--couleur-accent);
	}
	.intro {
		font-size: 19px;
		line-height: 30px;
		color: var(--encre-secondaire);
		margin-top: var(--esp-5);
		max-width: 56ch;
	}
	.heros-cta {
		margin-top: var(--esp-8);
		max-width: 480px;
	}
	.mention {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
		margin-top: var(--esp-2);
		text-align: center;
	}
	.heros-image {
		border-radius: var(--rayon-l);
		border: 1px solid var(--bordure);
	}

	/* Réassurance */
	.cartes {
		max-width: 1160px;
		margin: 0 auto;
		display: grid;
		gap: var(--esp-4);
	}
	@media (min-width: 640px) {
		.cartes {
			grid-template-columns: repeat(3, 1fr);
		}
	}
	.carte {
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
		box-shadow: var(--ombre-1);
		padding: var(--esp-5);
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
		color: var(--encre);
	}
	.carte :global(svg) {
		color: var(--couleur-primaire);
	}
	.carte h2 {
		font-size: 19px;
		line-height: 26px;
	}
	.carte p {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
	}

	/* Bloc réglementaire */
	.reglementaire .bloc {
		max-width: 720px;
		margin: 0 auto;
		background: var(--fond-surface);
		border-left: 4px solid var(--couleur-primaire);
		border-radius: var(--rayon-s);
		padding: var(--esp-5);
		font-size: 17px;
		line-height: 28px;
	}
	.reglementaire a {
		display: inline-block;
		margin-top: var(--esp-3);
		font-weight: 500;
	}

	/* Étapes */
	.etapes ol {
		max-width: 1160px;
		margin: 0 auto;
		padding: 0;
		list-style: none;
		display: grid;
		gap: var(--esp-8);
	}
	@media (min-width: 1024px) {
		.etapes ol {
			grid-template-columns: repeat(3, 1fr);
		}
	}
	.numero {
		font-family: var(--police-titres);
		font-size: 28px;
		font-weight: 700;
		color: var(--couleur-accent);
	}
	.etapes h3 {
		font-size: 19px;
		margin: var(--esp-2) 0;
	}
	.etapes p {
		font-size: 15px;
		line-height: 22px;
		color: var(--encre-secondaire);
	}

	/* Prix */
	.prix {
		background: var(--fond-page);
	}
	.cartes-prix {
		max-width: 840px;
		margin: 0 auto;
		display: grid;
		gap: var(--esp-4);
	}
	@media (min-width: 640px) {
		.cartes-prix {
			grid-template-columns: repeat(2, minmax(0, 400px));
			justify-content: center;
		}
	}
	.carte-prix {
		position: relative;
		background: var(--fond-surface);
		border: 1px solid var(--bordure);
		border-radius: var(--rayon-l);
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
	.carte-prix h3 {
		font-size: 19px;
	}
	.montant {
		font-family: var(--police-titres);
		font-size: 28px;
		font-weight: 700;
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
		gap: var(--esp-2);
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
	.lien-tarifs {
		text-align: center;
		margin-top: var(--esp-6);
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
	}
</style>
