<script lang="ts">
	// Conditions générales d'utilisation — sobres, alignées sur le concept
	// (anti-lock-in, résiliation en ligne, conservation du registre).
	import Seo from '$lib/composants/publics/Seo.svelte';
</script>

<Seo
	titre="Conditions générales d’utilisation — Pulvo"
	description="Les conditions d'utilisation du service Pulvo : formules, paiement, résiliation, données et responsabilités."
/>

<article class="legale">
	<h1>Conditions générales d’utilisation</h1>
	<p class="maj">Dernière mise à jour : 17 juillet 2026.</p>

	<section>
		<h2>1. Objet</h2>
		<p>
			Les présentes conditions régissent l’utilisation du service Pulvo, édité par
			[À COMPLÉTER : raison sociale] (voir les <a href="/mentions-legales">mentions légales</a>).
			Pulvo est un service de tenue de registre des traitements phytosanitaires : saisie,
			consultation et export d’un registre conforme au règlement d’exécution (UE) 2023/564 et à
			l’arrêté du 24 décembre 2025.
		</p>
	</section>

	<section>
		<h2>2. Compte et accès au service</h2>
		<p>
			La création d’un compte requiert une adresse e-mail valide. Vous êtes responsable de la
			confidentialité de vos identifiants et des saisies effectuées depuis votre compte. Le service
			est accessible depuis un navigateur web et fonctionne hors ligne après installation sur
			l’écran d’accueil (PWA).
		</p>
	</section>

	<section>
		<h2>3. Formules et paiement</h2>
		<p>
			La formule <strong>Gratuit</strong> comprend 3 parcelles, 1 utilisateur, les traitements
			illimités, la campagne en cours et les exports (registre conforme et export intégral). La
			formule <strong>Standard</strong>, à 139 € TTC par an, comprend les parcelles illimitées,
			jusqu’à 5 utilisateurs, l’historique de toutes les campagnes et le support prioritaire.
		</p>
		<p>
			L’abonnement Standard est facturé annuellement, par l’intermédiaire de Stripe. Il est
			<strong>sans engagement au-delà de l’année réglée</strong> et résiliable en ligne à tout
			moment : la résiliation prend effet à la fin de la période payée, sans prélèvement
			supplémentaire.
		</p>
	</section>

	<section>
		<h2>4. Vos données vous appartiennent</h2>
		<p>
			Les données saisies dans Pulvo (exploitation, parcelles, traitements) restent votre
			propriété. L’<strong>export intégral</strong> de vos données, dans un format ouvert et
			documenté (JSON et CSV), est disponible à tout moment, y compris en formule gratuite et après
			résiliation de l’abonnement. En cas d’arrêt définitif du service, un préavis raisonnable vous
			sera donné pour exporter vos données.
		</p>
		<p>
			Le registre n’est jamais supprimé silencieusement : les lignes supprimées par un utilisateur
			sont masquées et tracées, à la manière d’un registre papier rayé proprement.
		</p>
	</section>

	<section>
		<h2>5. Vos responsabilités</h2>
		<p>
			Pulvo est un outil de tenue de registre, pas un service de conseil phytosanitaire. Les
			informations affichées à titre indicatif (base E-Phy, doses homologuées, délais avant
			récolte) proviennent de sources publiques et ne dispensent pas de la lecture de l’étiquette
			du produit. L’exactitude des saisies et la conformité réglementaire de l’exploitation
			relèvent de la responsabilité de l’exploitant, qui reste responsable de son registre.
		</p>
	</section>

	<section>
		<h2>6. Nos engagements et limites</h2>
		<p>
			Nous mettons en œuvre des moyens raisonnables pour assurer la disponibilité du service, la
			sauvegarde des données et la mise à jour du format d’export en cas d’évolution
			réglementaire — cette mise à jour est incluse dans l’abonnement. Le service est fourni « en
			l’état » ; notre responsabilité ne saurait excéder le montant de l’abonnement de l’année en
			cours. La saisie hors ligne repose sur le stockage local de votre appareil : ne supprimez pas
			les données de navigation de l’application avant leur synchronisation.
		</p>
	</section>

	<section>
		<h2>7. Modification des conditions</h2>
		<p>
			Nous pouvons faire évoluer les présentes conditions. Toute modification substantielle vous
			sera notifiée par e-mail au moins 30 jours avant son entrée en vigueur. La poursuite de
			l’utilisation du service vaut acceptation ; à défaut, vous pouvez résilier et exporter vos
			données.
		</p>
	</section>

	<section>
		<h2>8. Droit applicable</h2>
		<p>
			Les présentes conditions sont soumises au droit français. En cas de litige, une solution
			amiable sera recherchée avant toute action judiciaire ; à défaut, les tribunaux compétents
			seront ceux de [À COMPLÉTER : ville de la juridiction compétente].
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
