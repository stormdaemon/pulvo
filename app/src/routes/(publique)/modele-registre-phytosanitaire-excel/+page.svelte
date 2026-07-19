<script lang="ts">
	// Pilier P2 — Modèle Excel (docs/02-seo.md § 4.2, § 5, § 6, § 7).
	// Gabarit E-32 avec l'encart lead magnet (doc 06 § 5.5).
	import { ChevronDown } from '@lucide/svelte';
	import Bouton from '$lib/composants/Bouton.svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';

	const sommaire = [
		{ id: 'contenu', titre: 'Ce que contient le modèle' },
		{ id: 'telecharger', titre: 'Télécharger le modèle' },
		{ id: 'mode-emploi', titre: 'Le remplir en 5 étapes' },
		{ id: 'limites', titre: 'Les limites honnêtes du tableur' }
	];

	// Formulaire lead magnet (POST /api/lead-magnet).
	let email = $state('');
	let profil = $state('viticulteur');
	let envoi = $state(false);
	let recu = $state(false);
	let erreur = $state<string | null>(null);

	async function envoyer(e: SubmitEvent) {
		e.preventDefault();
		erreur = null;
		envoi = true;
		try {
			const reponse = await fetch('/api/lead-magnet', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, profil })
			});
			const data = await reponse.json();
			if (reponse.ok && data.recu) {
				recu = true;
			} else {
				erreur = data.message ?? 'L’envoi a échoué. Vérifiez votre adresse et réessayez.';
			}
		} catch {
			erreur = 'Impossible de joindre le serveur. Réessayez dans un instant.';
		} finally {
			envoi = false;
		}
	}

	const faq = [
		{
			question: 'Ce modèle Excel est-il vraiment conforme à l’obligation 2027 ?',
			reponse:
				'Oui : il reprend les mentions imposées par l’arrêté du 24 décembre 2025 et s’exporte dans un format structuré, accepté par l’administration. Un tableur bien tenu est conforme — c’est le PDF scanné d’un cahier manuscrit qui ne l’est pas.'
		},
		{
			question: 'Le fichier est-il gratuit et sans engagement ?',
			reponse:
				'Entièrement. Vous laissez votre adresse e-mail, nous vous envoyons le fichier et son mode d’emploi. Un e-mail, le fichier, rien d’autre — et une désinscription en un clic.'
		},
		{
			question: 'Que se passe-t-il si la réglementation évolue ?',
			reponse:
				'Nous mettons le modèle à jour à chaque évolution réglementaire et vous prévenons. C’est justement la difficulté d’un fichier tenu seul : il faut le maintenir à jour soi-même.'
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
				name: 'Modèle Excel de registre phytosanitaire',
				item: 'https://pulvo.fr/modele-registre-phytosanitaire-excel'
			}
		]
	};
	const schemaHowTo = {
		'@context': 'https://schema.org',
		'@type': 'HowTo',
		name: 'Remplir son registre phytosanitaire dans le modèle Excel',
		step: [
			{ '@type': 'HowToStep', name: 'Renseigner l’exploitation', text: 'Indiquez le SIRET et le nom de l’exploitation dans l’onglet d’en-tête.' },
			{ '@type': 'HowToStep', name: 'Créer ses parcelles', text: 'Listez vos parcelles avec leur surface, leur culture et l’îlot PAC éventuel.' },
			{ '@type': 'HowToStep', name: 'Saisir le produit', text: 'Reportez le nom commercial et le numéro d’AMM vérifié dans E-Phy.' },
			{ '@type': 'HowToStep', name: 'Noter dose, surface et date', text: 'Indiquez la dose appliquée, la surface traitée, la date et l’heure du passage.' },
			{ '@type': 'HowToStep', name: 'Conserver et exporter', text: 'Enregistrez le fichier, conservez-le 5 ans et exportez-le au format structuré en cas de contrôle.' }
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
	titre="Modèle Excel registre phytosanitaire gratuit (conforme 2027)"
	description="Téléchargez gratuitement notre modèle Excel de registre phyto : les 8 mentions de l'arrêté 2025, exemple rempli en vigne, mis à jour à chaque évolution."
	ogImage="/images/og-pilier-modele-excel.png"
	schema={[schemaFil, schemaHowTo, schemaFaq]}
/>

<article class="pilier">
	<nav class="fil" aria-label="Fil d’Ariane">
		<a href="/">Accueil</a>
		<span aria-hidden="true">›</span>
		<a href="/blog">Blog</a>
		<span aria-hidden="true">›</span>
		<span aria-current="page">Modèle Excel</span>
	</nav>

	<span class="categorie">Guide de référence · Modèles et outils</span>
	<h1>Modèle Excel de registre phytosanitaire (gratuit, conforme 2027)</h1>

	<p class="verification">
		Dernière vérification réglementaire : 17 juillet 2026 — modèle aligné sur l’arrêté du
		24 décembre 2025.
	</p>

	<img
		class="illustration"
		src="/images/pilier-modele-excel.webp"
		alt="Aperçu d’un modèle Excel de registre phytosanitaire rempli"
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
				Oui, un tableur bien structuré est conforme à l’obligation 2027 — à condition de contenir
				les bonnes mentions et de s’exporter dans un format lisible par machine. Voici notre modèle
				Excel gratuit, aligné sur l’arrêté du 24 décembre 2025, et ses limites assumées.
			</p>

			<section id="contenu">
				<h2>Ce que contient le modèle</h2>
				<p>
					Le fichier reprend les <strong>mentions obligatoires</strong> du registre sous forme de
					colonnes prêtes à remplir : SIRET, nom commercial et numéro d’AMM du produit, date, dose
					appliquée, surface traitée, culture et localisation, mention du caractère biologique. Il
					comprend un onglet <strong>« exemple rempli en vigne »</strong> et un onglet
					<strong>aide-mémoire</strong> des mentions, pour ne rien oublier au moment de la saisie.
				</p>
				<p>
					Pour comprendre l’origine de chaque colonne et le calendrier complet, reportez-vous à
					notre guide sur l’
					<a href="/registre-phytosanitaire-obligatoire-2027">obligation de registre 2027</a>.
				</p>
			</section>

			<section id="telecharger" class="section-lead">
				<h2>Télécharger le modèle</h2>
				<div class="lead-encart">
					{#if recu}
						<p class="lead-succes">
							C’est envoyé. Vérifiez votre boîte de réception (et vos indésirables) : vous y
							trouverez le modèle et son mode d’emploi.
						</p>
					{:else}
						<form onsubmit={envoyer}>
							<label for="lead-email">Votre adresse e-mail</label>
							<input
								id="lead-email"
								type="email"
								inputmode="email"
								autocomplete="email"
								placeholder="jean-marc@exemple.fr"
								bind:value={email}
								required
							/>
							<fieldset class="profil">
								<legend>Vous êtes…</legend>
								<label><input type="radio" name="profil" value="viticulteur" bind:group={profil} /> Viticulteur</label>
								<label><input type="radio" name="profil" value="cerealier" bind:group={profil} /> Céréalier</label>
								<label><input type="radio" name="profil" value="autre" bind:group={profil} /> Autre</label>
							</fieldset>
							{#if erreur}<p class="lead-erreur" role="alert">{erreur}</p>{/if}
							<Bouton type="submit" chargement={envoi} libelleChargement="Envoi…" pleineLargeur>
								Recevoir le modèle
							</Bouton>
							<p class="lead-mention">Un e-mail, le fichier, rien d’autre. Désinscription en un clic.</p>
						</form>
					{/if}
				</div>
			</section>

			<section id="mode-emploi">
				<h2>Le remplir en 5 étapes</h2>
				<ol class="etapes">
					<li>Renseignez le <strong>SIRET</strong> et le nom de l’exploitation dans l’en-tête.</li>
					<li>Listez vos <strong>parcelles</strong> : nom, surface, culture, îlot PAC éventuel.</li>
					<li>Pour chaque traitement, reportez le <strong>produit et son numéro d’AMM</strong>, vérifié dans E-Phy.</li>
					<li>Notez la <strong>dose appliquée</strong>, la <strong>surface traitée</strong>, la <strong>date et l’heure</strong>.</li>
					<li>Enregistrez, <strong>conservez le fichier 5 ans</strong> et exportez-le au format structuré en cas de contrôle.</li>
				</ol>
			</section>

			<section id="limites">
				<h2>Les limites honnêtes du tableur</h2>
				<p>
					Le modèle est à vous, et il est conforme. Mais après l’avoir rempli quinze fois depuis un
					tracteur, vous en verrez les limites : pas de saisie hors ligne fiable sur un téléphone,
					aucune vérification automatique de l’AMM, un risque d’erreur à chaque copier-coller, et
					une mise à jour réglementaire à faire soi-même. Le tableur ne calcule pas votre surface,
					ne signale pas un produit retiré et ne trace pas qui a saisi quoi.
				</p>
				<p>
					Si cette corvée vous pèse, comparez sereinement les solutions dans notre
					<a href="/logiciel-registre-phytosanitaire">comparatif des logiciels de registre</a> — Excel
					compris.
				</p>
			</section>

			<div class="cta-encart">
				<p>
					<strong>Essayez Pulvo gratuitement</strong> — 3 parcelles, export conforme inclus. La même
					conformité que le tableur, en trente secondes par traitement et sans ressaisie.
				</p>
				<Bouton href="/inscription">Créer mon compte</Bouton>
			</div>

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
		max-width: 20ch;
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
	.etapes {
		margin: 0 0 var(--esp-4);
		padding-left: var(--esp-6);
		display: flex;
		flex-direction: column;
		gap: var(--esp-3);
	}
	.etapes li {
		font-size: 17px;
		line-height: 26px;
	}

	/* Lead magnet */
	.lead-encart {
		background: var(--fond-surface);
		border: 2px solid var(--couleur-accent);
		border-radius: var(--rayon-l);
		padding: var(--esp-6);
	}
	.lead-encart form {
		display: flex;
		flex-direction: column;
		gap: var(--esp-4);
	}
	.lead-encart label {
		font-size: 15px;
		font-weight: 500;
		color: var(--encre);
	}
	.lead-encart input[type='email'] {
		height: 56px;
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		padding: 0 var(--esp-4);
		font-size: 17px;
		font-family: var(--police-texte);
		color: var(--encre);
		background: var(--fond-surface);
	}
	.lead-encart input[type='email']:focus-visible {
		outline: none;
		border-color: var(--couleur-primaire);
		border-width: 2px;
	}
	.profil {
		border: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--esp-4);
	}
	.profil legend {
		font-size: 15px;
		font-weight: 500;
		margin-bottom: var(--esp-2);
	}
	.profil label {
		display: inline-flex;
		align-items: center;
		gap: var(--esp-2);
		font-weight: 400;
		min-height: 48px;
	}
	.lead-mention {
		font-size: 13px !important;
		line-height: 18px !important;
		color: var(--encre-secondaire) !important;
		margin: 0 !important;
	}
	.lead-erreur {
		font-size: 15px !important;
		color: var(--erreur-texte) !important;
		margin: 0 !important;
	}
	.lead-succes {
		font-size: 17px;
		line-height: 26px;
		color: var(--succes-texte);
		margin: 0;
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
