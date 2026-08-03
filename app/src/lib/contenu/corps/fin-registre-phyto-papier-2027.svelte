<script lang="ts">
	// Corps de l'article « fin-registre-phyto-papier-2027 » (doc 02 § 4.3, n° 2 —
	// pilier parent P1). Chaque fait réglementaire est sourcé dans doc 02 § 1.
	import CtaEncart from '$lib/contenu/CtaEncart.svelte';
</script>

<div class="corps-article">
	<p class="chapo">
		Au 1ᵉʳ janvier 2027, le registre des traitements phytosanitaires devient obligatoire au
		format électronique. Le cahier manuscrit rangé dans la cabine du tracteur et le PDF scanné en
		fin de saison ne suffiront plus. Voici ce qui change exactement, date par date, et comment vous
		préparer sans y passer vos soirées.
	</p>

	<section>
		<h2>Ce qui se termine au 1ᵉʳ janvier 2027</h2>
		<p>
			Le règlement d’exécution (UE) 2023/564 du 10 mars 2023 impose un registre des traitements «
			lisible par machine ». Après un premier report, l’application en France est fixée au
			<strong>1ᵉʳ janvier 2027</strong>. L’arrêté du 24 décembre 2025 précise les modalités
			françaises : ce texte fait foi, et c’est celui que nous suivons dans cet article.
		</p>
		<p>Concrètement, deux habitudes s’arrêtent :</p>
		<ul>
			<li>
				<strong>Le cahier papier comme seul registre.</strong> Il peut encore servir de brouillon
				pendant la période transitoire (voir plus bas), mais il ne fait plus office de registre à
				lui tout seul.
			</li>
			<li>
				<strong>Le scan de ce cahier en PDF.</strong> Il est explicitement refusé : un document
				figé n’est pas « lisible par machine ». Sont acceptés les fichiers structurés — tableur,
				CSV, XML ou export d’un logiciel.
			</li>
		</ul>
		<p>
			« Lisible par machine » veut dire simple : un contrôleur doit pouvoir ouvrir votre fichier,
			filtrer par parcelle ou par produit et vérifier les mentions sans déchiffrer une écriture. Le
			détail complet de l’obligation est dans notre guide du
			<a href="/registre-phytosanitaire-obligatoire-2027"
				>registre phytosanitaire numérique obligatoire en 2027</a
			>.
		</p>
	</section>

	<section>
		<h2>Le calendrier réel, sans rumeur</h2>
		<p>
			Le report de 2026 à 2027 a laissé beaucoup d’articles contradictoires en ligne. Si vous lisez
			encore que « le registre numérique est obligatoire en 2026 », c’est un reste de la première
			version du calendrier, jamais corrigée. Voici les trois dates qui comptent, toutes issues des
			textes officiels.
		</p>
		<h3>1ᵉʳ janvier 2027 : l’obligation démarre</h3>
		<p>
			Pour chaque traitement réalisé à partir de cette date, votre registre doit exister au format
			électronique, avec toutes les mentions de l’arrêté : SIRET de l’exploitation, nom commercial
			et numéro d’AMM du produit, date d’utilisation, dose appliquée, surface traitée, culture et
			localisation, et le caractère biologique de la production le cas échéant.
		</p>
		<h3>2027-2029 : la période transitoire</h3>
		<p>
			Pendant trois ans, la saisie sur papier reste tolérée <strong>à condition de convertir ces
			données au format électronique avant le 31 janvier de l’année suivante</strong>. Vos
			traitements de 2027 devront donc être saisis en numérique au plus tard le 31 janvier 2028.
			C’est une tolérance, pas une dispense : le papier devient un brouillon, jamais le registre.
		</p>
		<h3>1ᵉʳ janvier 2030 : la fin de la tolérance</h3>
		<p>
			Le délai de conversion tombe à <strong>30 jours</strong> après chaque traitement. Et dès 2027,
			en cas de contrôle, vous disposez de <strong>10 jours ouvrables</strong> pour transmettre vos
			données au format électronique. Autant dire que tenir le registre au fil de l’eau est la seule
			méthode confortable.
		</p>
	</section>

	<CtaEncart />

	<section>
		<h2>Ce qui ne change pas</h2>
		<p>
			<strong>Aucun logiciel n’est imposé.</strong> L’État ne désigne ni n’impose d’outil : un
			tableur bien construit est conforme. Il n’existe d’ailleurs pas encore de fichier officiel
			unique du ministère — certaines chambres d’agriculture diffusent leur propre modèle en
			attendant. Si le tableur vous convient, notre
			<a href="/modele-registre-phytosanitaire-excel">modèle Excel gratuit et conforme</a>
			reprend exactement les colonnes de l’arrêté.
		</p>
		<p>
			<strong>La conservation reste de 5 ans.</strong> Cette obligation existe depuis 2009 et ne
			dépend pas du passage au numérique : vos anciens registres papier restent à garder, et vos
			fichiers électroniques devront être conservés tout autant.
		</p>
		<p>
			<strong>Les exploitations bio sont concernées.</strong> Dès qu’un produit phytopharmaceutique
			est utilisé, même autorisé en agriculture biologique, il doit être consigné — avec la mention
			du caractère biologique de la production.
		</p>
	</section>

	<section>
		<h2>Ce que ça change concrètement sur votre exploitation</h2>
		<p>
			Prenons une vigne charentaise : entre mildiou, oïdium et black-rot, comptez
			<strong>12 à 16 passages</strong> dans la saison. Avec le cahier, chaque passage signifiait
			une ligne griffonnée le soir, au mieux. Avec l’obligation 2027, chacune de ces lignes doit
			finir en données structurées : produit, AMM, dose, surface, parcelle.
		</p>
		<p>
			Faites le calcul sur une exploitation de 20 hectares : une cinquantaine de lignes à convertir
			chaque année, à retrouver, recopier, vérifier. C’est exactement le genre de corvée que les
			viticulteurs redoutent — et que la période transitoire repousse sans la supprimer, puisque la
			conversion reste obligatoire au 31 janvier.
		</p>
		<p>
			L’autre changement, c’est le contrôle. Le contrôleur ne se contente plus de feuilleter un
			cahier : il demande un fichier. Registre absent ou incomplet, et vous vous exposez à une
			amende de l’ordre de <strong>450 €</strong>, jusqu’à <strong>1 500 €</strong> en sanction
			administrative, sans compter l’impact possible sur vos aides PAC. Pour choisir votre outil,
			notre
			<a href="/logiciel-registre-phytosanitaire">comparatif des logiciels de registre</a>
			met en regard Excel, suites de gestion et applications dédiées.
		</p>
	</section>

	<section>
		<h2>Passer au numérique sans y passer vos soirées</h2>
		<p>Trois étapes suffisent, et elles tiennent sur une semaine creuse :</p>
		<ol>
			<li>
				<strong>Choisissez votre outil avant l’automne.</strong> Tableur structuré ou application
				dédiée, peu importe lequel du moment qu’il capture toutes les mentions de l’arrêté et
				exporte un fichier lisible par machine.
			</li>
			<li>
				<strong>Saisissez chaque traitement le jour même.</strong> Sur le téléphone, à la fin du
				passage, c’est une minute — contre une soirée de reconstitution en décembre.
			</li>
			<li>
				<strong>Exportez et rangez.</strong> Un export par campagne, conservé 5 ans, et vous êtes
				prêt à répondre à un contrôle en moins de 10 jours.
			</li>
		</ol>
		<p>
			Pulvo a été conçu pour cette troisième voie : la saisie prend 30 secondes depuis la parcelle,
			même sans réseau, et l’export conforme est inclus — gratuitement jusqu’à 3 parcelles.
		</p>
	</section>

	<section>
		<h2>En résumé</h2>
		<p>
			Au 1ᵉʳ janvier 2027, le registre phytosanitaire devient électronique et structuré. Le papier
			survit trois ans comme brouillon, jamais comme registre. Le PDF scanné, lui, meurt tout de
			suite. Le plus simple reste de prendre l’habitude dès maintenant, tranquillement, avant que
			l’échéance ne le fasse pour vous.
		</p>
		<p>
			Pour aller plus loin : le
			<a href="/registre-phytosanitaire-obligatoire-2027">guide complet de l’obligation 2027</a>
			détaille qui est concerné, chaque mention exigée et les formats acceptés.
		</p>
	</section>

	<CtaEncart />
</div>
