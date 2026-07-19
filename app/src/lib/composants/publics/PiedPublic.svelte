<script lang="ts">
	// Pied de page public (doc 06 § 3.9) : fond inversé, colonnes Produit /
	// Ressources (piliers SEO) / Légal.
	const annee = new Date().getFullYear();
</script>

<footer>
	<div class="contenu">
		<div class="colonne marque">
			<img src="/images/logo-pulvo-blanc.svg" alt="Pulvo" height="28" width="105" />
			<p>Le registre phyto le plus simple de France.</p>
		</div>
		<nav class="colonne" aria-label="Produit">
			<h2>Produit</h2>
			<a href="/fonctionnalites">Fonctionnalités</a>
			<a href="/tarifs">Tarifs</a>
			<a href="/inscription">Créer un compte gratuit</a>
			<a href="/connexion">Se connecter</a>
		</nav>
		<nav class="colonne" aria-label="Ressources">
			<h2>Ressources</h2>
			<a href="/registre-phytosanitaire-obligatoire-2027">Obligation 2027 : le guide</a>
			<a href="/modele-registre-phytosanitaire-excel">Modèle Excel gratuit</a>
			<a href="/logiciel-registre-phytosanitaire">Comparatif des logiciels</a>
			<a href="/registre-phytosanitaire-viticulture">Guide du viticulteur</a>
			<a href="/controle-phytosanitaire-sanctions">Contrôles et sanctions</a>
			<a href="/blog">Blog</a>
		</nav>
		<nav class="colonne" aria-label="Légal">
			<h2>Légal</h2>
			<a href="/mentions-legales">Mentions légales</a>
			<a href="/confidentialite">Confidentialité</a>
			<a href="/cgu">Conditions d'utilisation</a>
			<a href="mailto:contact@pulvo.fr">contact@pulvo.fr</a>
		</nav>
	</div>
	<p class="copyright">© {annee} Pulvo. Conforme au règlement (UE) 2023/564 et à l'arrêté du 24 décembre 2025.</p>
</footer>

<style>
	footer {
		background: var(--fond-inverse);
		color: var(--texte-inverse-attenue);
		padding: var(--esp-12) var(--esp-4) var(--esp-6);
		margin-top: var(--esp-16);
	}
	.contenu {
		max-width: 1160px;
		margin: 0 auto;
		display: grid;
		gap: var(--esp-8);
	}
	@media (min-width: 640px) {
		.contenu {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (min-width: 1024px) {
		.contenu {
			grid-template-columns: 1.5fr 1fr 1fr 1fr;
		}
	}
	.colonne {
		display: flex;
		flex-direction: column;
		gap: var(--esp-2);
	}
	.marque p {
		font-size: 15px;
	}
	h2 {
		font-size: 15px;
		font-weight: 600;
		color: #fff;
		margin-bottom: var(--esp-2);
	}
	a {
		color: #fff;
		text-decoration: none;
		font-size: 15px;
		line-height: 22px;
		min-height: 32px;
		display: inline-flex;
		align-items: center;
	}
	a:hover {
		text-decoration: underline;
	}
	.copyright {
		max-width: 1160px;
		margin: var(--esp-10) auto 0;
		font-size: 13px;
		border-top: 1px solid #3a453d;
		padding-top: var(--esp-4);
	}
</style>
