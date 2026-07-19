<script lang="ts">
	// Mentions légales — contenu sobre, placeholders balisés pour ce que seul
	// le fondateur connaît.
	import Seo from '$lib/composants/publics/Seo.svelte';
</script>

<Seo
	titre="Mentions légales — Pulvo"
	description="Mentions légales du site pulvo.fr : éditeur, hébergeur, propriété intellectuelle et contact."
/>

<article class="legale">
	<h1>Mentions légales</h1>
	<p class="maj">Dernière mise à jour : 17 juillet 2026.</p>

	<section>
		<h2>Éditeur du site</h2>
		<p>
			Le site pulvo.fr et l’application app.pulvo.fr sont édités par
			[À COMPLÉTER : raison sociale], [À COMPLÉTER : forme juridique],
			au capital de [À COMPLÉTER : capital social],
			immatriculée au RCS de [À COMPLÉTER : ville du RCS] sous le numéro
			[À COMPLÉTER : numéro SIREN], dont le siège social est situé
			[À COMPLÉTER : adresse du siège].
		</p>
		<p>
			Directeur de la publication : [À COMPLÉTER : nom du directeur de la publication].<br />
			Contact : <a href="mailto:contact@pulvo.fr">contact@pulvo.fr</a>.
		</p>
		<p>Numéro de TVA intracommunautaire : [À COMPLÉTER : numéro de TVA].</p>
	</section>

	<section>
		<h2>Hébergement</h2>
		<p>
			Le site et l’application sont hébergés par [À COMPLÉTER : raison sociale de l’hébergeur],
			[À COMPLÉTER : adresse de l’hébergeur], [À COMPLÉTER : téléphone ou site de l’hébergeur].
			Les données sont hébergées dans l’Union européenne.
		</p>
	</section>

	<section>
		<h2>Propriété intellectuelle</h2>
		<p>
			L’ensemble des contenus du site (textes, illustrations, logos, structure) est protégé par le
			droit de la propriété intellectuelle. Toute reproduction ou représentation, totale ou
			partielle, sans autorisation écrite préalable est interdite. La marque et le logo Pulvo sont
			la propriété de l’éditeur.
		</p>
		<p>
			Les données réglementaires citées (base E-Phy, textes officiels) proviennent de sources
			publiques ; leur reproduction est encadrée par les licences ouvertes correspondantes.
		</p>
	</section>

	<section>
		<h2>Données personnelles</h2>
		<p>
			Le traitement des données personnelles est décrit dans notre
			<a href="/confidentialite">politique de confidentialité</a>.
		</p>
	</section>
</article>

<style>
	.legale {
		max-width: 720px;
		margin: 0 auto;
		padding: var(--esp-12) var(--esp-4);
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
	.maj {
		font-size: 13px;
		color: var(--encre-secondaire);
		margin-top: var(--esp-2);
	}
	section {
		margin-top: var(--esp-8);
	}
	h2 {
		font-size: 24px;
		line-height: 32px;
		font-weight: 600;
		margin-bottom: var(--esp-4);
	}
	p {
		font-size: 17px;
		line-height: 28px;
		margin-bottom: var(--esp-4);
	}
	a {
		color: var(--couleur-primaire);
		text-decoration: underline;
	}
</style>
