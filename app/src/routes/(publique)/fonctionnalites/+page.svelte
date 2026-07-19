<script lang="ts">
	// E-30 — Fonctionnalités (doc 06 § 5.3). Alternance image/texte, une capture
	// d'app par section, chaque bloc renvoyant à l'écran produit correspondant.
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	const sections = [
		{
			titre: 'Saisie en 30 secondes, depuis la cabine',
			image: '/images/feature-saisie-30s.webp',
			alt: 'Écran de saisie d’un traitement avec produits favoris et dose pré-remplie',
			paragraphe:
				'Le cas courant ne demande aucune frappe : vos produits déjà utilisés apparaissent en favoris, la dernière dose est proposée, la parcelle se coche dans une liste courte, la date et l’heure sont automatiques. Du déverrouillage du téléphone à l’enregistrement, il vous reste trente secondes chrono.',
			cta: 'Essayer la saisie rapide'
		},
		{
			titre: 'Ça marche sans réseau, vraiment',
			image: '/images/feature-offline.webp',
			alt: 'Bandeau hors ligne et badge « En attente d’envoi » sur une ligne de registre',
			paragraphe:
				'Pas de réseau dans les vignes de Grande Champagne ? Vos saisies sont enregistrées sur votre téléphone et un badge « En attente d’envoi » vous le dit clairement. Dès que vous repassez en zone couverte, tout part automatiquement vers nos serveurs. Aucune donnée perdue, jamais — et vous voyez toujours où en est chaque saisie.',
			cta: 'Comprendre le mode hors ligne'
		},
		{
			titre: 'La base E-Phy embarquée, AMM et DAR compris',
			image: '/images/feature-ephy.webp',
			alt: 'Recherche d’un produit dans la base E-Phy avec numéro d’AMM et délai avant récolte',
			paragraphe:
				'La base officielle des produits de l’ANSES est répliquée dans votre téléphone. Vous cherchez un produit par son nom ou son numéro d’AMM, même hors ligne, et le délai avant récolte (DAR) s’affiche à titre informatif au moment de la saisie. Un produit retiré est signalé sans bloquer : le registre reflète ce qui a été fait.',
			cta: 'Voir la recherche de produit'
		},
		{
			titre: 'Plusieurs parcelles en un seul geste',
			image: '/images/feature-multi-parcelles.webp',
			alt: 'Sélection de plusieurs parcelles cochées avec le total de surface calculé',
			paragraphe:
				'Le même traitement sur cinq parcelles ne se saisit qu’une fois. Vous cochez les parcelles concernées, la surface totale se calcule en direct, et Pulvo crée une ligne de registre par parcelle — la réalité exacte de votre passage, sans la corvée de la ressaisie.',
			cta: 'Voir la sélection multi-parcelles'
		},
		{
			titre: 'Export conforme, en un clic, PDF et CSV',
			image: '/images/feature-export-conforme.webp',
			alt: 'Écran d’export du registre au format PDF et CSV pour une période choisie',
			paragraphe:
				'Le jour du contrôle, filtrez par parcelle ou par période et exportez votre registre au format lisible par machine attendu par l’administration — conforme au règlement (UE) 2023/564 et à l’arrêté du 24 décembre 2025. Si le format officiel évolue, la mise à jour est notre problème, pas le vôtre. L’export est inclus, même en formule gratuite.',
			cta: 'Voir l’export conforme'
		},
		{
			titre: 'Plusieurs utilisateurs, une seule vérité',
			image: '/images/feature-multi-utilisateur.webp',
			alt: 'Traçabilité indiquant quel utilisateur a saisi chaque traitement',
			paragraphe:
				'Votre salarié pulvérise et saisit depuis son propre téléphone ; vous restez responsable du registre. Chaque traitement porte le nom de celui qui l’a enregistré. Jusqu’à cinq utilisateurs sur la formule Standard, sans supplément, sans gestion de droits compliquée.',
			cta: 'Voir la gestion des utilisateurs'
		},
		{
			titre: 'Vos données restent les vôtres',
			image: '/images/feature-export-donnees.webp',
			alt: 'Export intégral des données du compte au format JSON et CSV',
			paragraphe:
				'À tout moment, exportez l’intégralité de votre compte — toutes vos parcelles, tous vos traitements, tout l’historique — au format ouvert JSON et CSV. Si un jour Pulvo ne vous convient plus, vous partez avec vos données. C’est écrit dans nos conditions, et c’est non négociable.',
			cta: 'Voir l’export intégral'
		}
	];

	const schemaApp = {
		'@context': 'https://schema.org',
		'@type': 'SoftwareApplication',
		name: 'Pulvo',
		applicationCategory: 'BusinessApplication',
		operatingSystem: 'Web (PWA)',
		description:
			'Registre phytosanitaire numérique : saisie en 30 secondes, hors ligne, base E-Phy intégrée, export conforme au règlement (UE) 2023/564.',
		offers: [
			{ '@type': 'Offer', price: '0', priceCurrency: 'EUR', name: 'Gratuit — 3 parcelles' },
			{ '@type': 'Offer', price: '139', priceCurrency: 'EUR', name: 'Standard — annuel' }
		]
	};
</script>

<Seo
	titre="Fonctionnalités Pulvo : saisie 30 s, hors ligne, export conforme"
	description="Saisie hors ligne depuis la parcelle, base E-Phy intégrée (AMM, DAR), multi-utilisateur, export conforme au règlement 2023/564. Sans formation, sans paramétrage."
	schema={[schemaApp]}
/>

<section class="entete">
	<h1>Tout ce qu’il faut pour votre registre. Rien de plus.</h1>
	<p class="intro">
		Pulvo n’est pas un logiciel de gestion d’exploitation : c’est un registre. Chaque
		fonctionnalité sert un seul but — que la conformité vous prenne trente secondes, pas une
		formation.
	</p>
</section>

{#each sections as section, i (section.titre)}
	<section class="feature" class:inverse={i % 2 === 1}>
		<div class="feature-contenu">
			<div class="feature-texte">
				<h2>{section.titre}</h2>
				<p>{section.paragraphe}</p>
				<Bouton variante="tertiaire" href="/inscription">{section.cta} →</Bouton>
			</div>
			<img
				src={section.image}
				alt={section.alt}
				width="640"
				height="480"
				loading={i === 0 ? 'eager' : 'lazy'}
				fetchpriority={i === 0 ? 'high' : undefined}
			/>
		</div>
	</section>
{/each}

<section class="cta-final">
	<h2 class="titre-section">Prêt en cinq minutes, gratuit pour commencer</h2>
	<Bouton href="/inscription">Essayer gratuitement — sans carte bancaire</Bouton>
	<p class="mention">Gratuit jusqu’à 3 parcelles, export conforme inclus.</p>
	<p class="lien-tarifs"><a href="/tarifs">Voir le détail des tarifs</a></p>
</section>

<style>
	section {
		padding: var(--esp-12) var(--esp-4);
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
		max-width: 20ch;
		margin-inline: auto;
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
		margin-top: var(--esp-5);
		max-width: 60ch;
		margin-inline: auto;
	}

	/* Sections image/texte */
	.feature.inverse {
		background: var(--fond-page);
	}
	.feature-contenu {
		max-width: 1160px;
		margin: 0 auto;
		display: grid;
		gap: var(--esp-8);
		align-items: center;
	}
	.feature-texte h2 {
		font-size: 24px;
		line-height: 32px;
		font-weight: 600;
	}
	.feature-texte p {
		font-size: 17px;
		line-height: 28px;
		color: var(--encre-secondaire);
		margin: var(--esp-4) 0 var(--esp-5);
		max-width: 60ch;
	}
	.feature img {
		width: 100%;
		height: auto;
		border-radius: var(--rayon-l);
		border: 1px solid var(--bordure);
		box-shadow: var(--ombre-1);
	}
	@media (min-width: 1024px) {
		.feature-texte h2 {
			font-size: 30px;
			line-height: 38px;
		}
		.feature-contenu {
			grid-template-columns: 1fr 1fr;
		}
		.feature.inverse .feature-texte {
			order: 2;
		}
	}

	/* CTA final */
	.cta-final {
		text-align: center;
		background: var(--fond-page);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--esp-4);
	}
	.titre-section {
		font-size: 24px;
		line-height: 32px;
		margin-bottom: var(--esp-4);
	}
	@media (min-width: 1024px) {
		.titre-section {
			font-size: 30px;
			line-height: 38px;
		}
	}
	.mention {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
	}
	.lien-tarifs {
		margin-top: var(--esp-2);
	}
	.lien-tarifs a {
		color: var(--couleur-primaire);
	}
</style>
