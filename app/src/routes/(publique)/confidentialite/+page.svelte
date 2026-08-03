<script lang="ts">
	// Politique de confidentialité (RGPD) — données, finalités, durées, droits,
	// sous-traitants. Placeholders balisés pour les informations du fondateur.
	import Seo from '$lib/composants/publics/Seo.svelte';
</script>

<Seo
	titre="Politique de confidentialité — Pulvo"
	description="Comment Pulvo collecte, utilise et protège vos données personnelles : finalités, durées de conservation, droits RGPD et sous-traitants."
/>

<article class="legale">
	<h1>Politique de confidentialité</h1>
	<p class="maj">Dernière mise à jour : 17 juillet 2026.</p>

	<section>
		<h2>Qui est responsable du traitement ?</h2>
		<p>
			Le responsable du traitement est [À COMPLÉTER : raison sociale], éditeur de Pulvo
			(voir les <a href="/mentions-legales">mentions légales</a>). Pour toute question relative à
			vos données : <a href="mailto:contact@pulvo.fr">contact@pulvo.fr</a>.
		</p>
	</section>

	<section>
		<h2>Quelles données collectons-nous, et pourquoi ?</h2>
		<ul>
			<li>
				<strong>Données de compte</strong> (adresse e-mail, mot de passe chiffré) — pour créer et
				sécuriser votre compte. Base légale : exécution du contrat.
			</li>
			<li>
				<strong>Données d’exploitation et de registre</strong> (nom de l’exploitation, département,
				parcelles, traitements saisis) — pour fournir le service de registre phytosanitaire. Base
				légale : exécution du contrat.
			</li>
			<li>
				<strong>Données de facturation</strong> (historique d’abonnement, factures) — pour la
				gestion de l’abonnement et nos obligations comptables. Base légale : exécution du contrat
				et obligation légale. Les données de carte bancaire sont traitées exclusivement par Stripe
				et ne transitent jamais par nos serveurs.
			</li>
			<li>
				<strong>Adresse e-mail du lead magnet</strong> (téléchargement du modèle Excel) — pour vous
				envoyer le fichier et, si vous ne vous y opposez pas, quelques e-mails de conseil.
				Base légale : consentement ; désinscription en un clic dans chaque e-mail.
			</li>
			<li>
				<strong>Newsletter hebdomadaire</strong> (conseils d’usage du produit) — la création d’un
				compte Pulvo emporte abonnement à cette lettre ; désabonnement en un clic dans chaque
				e-mail (lien de désabonnement), effet immédiat et réversible. Base légale : intérêt
				légitime.
			</li>
			<li>
				<strong>Journaux techniques</strong> (adresse IP, horodatage des requêtes) — pour la
				sécurité et le diagnostic des incidents. Base légale : intérêt légitime.
			</li>
		</ul>
		<p>
			Nous ne collectons aucune donnée de géolocalisation continue, nous ne revendons aucune
			donnée, et nous n’affichons aucune publicité.
		</p>
	</section>

	<section>
		<h2>Combien de temps conservons-nous vos données ?</h2>
		<ul>
			<li>
				<strong>Données de compte et de registre</strong> : pendant toute la durée de vie du compte,
				puis suppression dans un délai de 30 jours après la suppression du compte. Attention : le
				registre phytosanitaire doit légalement être conservé 5 ans — exportez vos données avant de
				supprimer votre compte.
			</li>
			<li><strong>Factures</strong> : 10 ans (obligation comptable).</li>
			<li>
				<strong>E-mails du lead magnet</strong> : jusqu’à votre désinscription, et au plus 3 ans
				après le dernier contact.
			</li>
			<li><strong>Journaux techniques</strong> : 12 mois au maximum.</li>
		</ul>
	</section>

	<section>
		<h2>Qui a accès à vos données ?</h2>
		<p>
			Vos données sont accessibles aux seules personnes habilitées de l’éditeur, et à nos
			sous-traitants strictement nécessaires au service :
		</p>
		<ul>
			<li>
				<strong>Stripe</strong> (Stripe Payments Europe, Ltd.) — traitement des paiements et
				facturation.
			</li>
			<li>
				<strong>[À COMPLÉTER : nom de l’hébergeur du VPS]</strong> — hébergement des serveurs et des
				sauvegardes, dans l’Union européenne.
			</li>
			<li>
				<strong>[À COMPLÉTER : prestataire d’e-mails transactionnels]</strong> — envoi des e-mails
				de service (vérification d’adresse, réinitialisation de mot de passe).
			</li>
		</ul>
		<p>Aucune donnée n’est transférée hors de l’Union européenne à des fins de traitement principal.</p>
	</section>

	<section>
		<h2>Vos droits</h2>
		<p>
			Conformément au RGPD, vous disposez d’un droit d’accès, de rectification, d’effacement, de
			limitation, d’opposition et de portabilité sur vos données. Le droit de portabilité est même
			intégré au produit : l’export intégral de vos données (JSON + CSV) est disponible à tout
			moment depuis votre compte, y compris en formule gratuite.
		</p>
		<p>
			Pour exercer vos droits : <a href="mailto:contact@pulvo.fr">contact@pulvo.fr</a>. Nous
			répondons sous 30 jours. Vous pouvez également adresser une réclamation à la CNIL
			(<a href="https://www.cnil.fr" rel="noopener noreferrer">cnil.fr</a>).
		</p>
	</section>

	<section>
		<h2>Cookies</h2>
		<p>
			Le site public n’utilise aucun cookie publicitaire ni traceur tiers. L’application utilise
			uniquement les cookies et le stockage local strictement nécessaires au fonctionnement du
			service (session, données hors ligne) — exemptés de consentement.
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
	ul {
		margin: 0 0 var(--esp-4);
		padding-left: var(--esp-6);
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
	}
	li {
		font-size: 17px;
		line-height: 28px;
	}
	a {
		color: var(--couleur-primaire);
		text-decoration: underline;
	}
</style>
