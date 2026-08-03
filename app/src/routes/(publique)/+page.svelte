<script lang="ts">
	// E-01 — Landing premium (doc 06 § 5.1), portage de la landing statique
	// validée (pulvo-landing/). Styles dans $lib/styles/landing.css (scopés
	// sous .landing). Interactions portées de script.js dans onMount, sans
	// aucune dépendance : révélations IntersectionObserver, compteurs,
	// compte à rebours 2027, parallaxe, tilt 3D et boutons magnétiques
	// (pointer:fine uniquement), fermeture animée de la FAQ, ancres douces.
	import { onMount } from 'svelte';
	import {
		ShieldCheck,
		ArrowRight,
		Timer,
		WifiOff,
		FileCheck,
		FileText,
		Download,
		ChevronDown
	} from '@lucide/svelte';
	import Seo from '$lib/composants/publics/Seo.svelte';
	import VideoDemo from '$lib/composants/publics/VideoDemo.svelte';
	import '$lib/styles/landing.css';

	// Préchargement de la graisse 900 du titre héros (importée dans
	// +layout.svelte) : le titre est le texte du LCP, on évite le FOUT.
	import archivo900 from '@fontsource/archivo/files/archivo-latin-900-normal.woff2?url';

	// Les 4 questions du parcours E-01 — le visible et le JSON-LD FAQPage
	// sont générés depuis la même source pour rester cohérents (doc 02 § 7).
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

	// Galerie défilante : chaque rangée est rendue deux fois (la seconde
	// copie est aria-hidden) pour une boucle translateX(-50 %) sans couture.
	const galerieHaut = [
		{ src: '/images/hero-landing.webp', alt: "Saisie d'un traitement en cabine de tracteur" },
		{ src: '/images/blog-13-salarie-registre.webp', alt: "Un salarié montre l'application à son employeur" },
		{ src: '/images/pilier-viticulture.webp', alt: 'Rangs de vigne en Charente' },
		{ src: '/images/blog-10-cec-cognac.webp', alt: 'Vignoble de Cognac' },
		{ src: '/images/blog-04-exemple-registre-vigne.webp', alt: 'Registre de traitement sur vigne' },
		{ src: '/images/pilier-controle-sanctions.webp', alt: 'Contrôle phytosanitaire' },
		{ src: '/images/blog-18-eta-prestataire.webp', alt: 'Prestataire de travaux agricoles' }
	];
	const galerieBas = [
		{ src: '/images/blog-06-application-hors-ligne.webp', alt: 'Application utilisée sans réseau dans les vignes' },
		{ src: '/images/pilier-obligation-2027.webp', alt: 'Brume matinale sur le vignoble' },
		{ src: '/images/blog-08-controle-pac.webp', alt: 'Visite de contrôle dans une parcelle' },
		{ src: '/images/blog-15-calcul-ift.webp', alt: "Calcul de l'IFT" },
		{ src: '/images/blog-17-registre-bio.webp', alt: 'Registre en agriculture biologique' },
		{ src: '/images/pilier-modele-excel.webp', alt: 'Modèle de registre sous Excel' },
		{ src: '/images/pilier-logiciel-comparatif.webp', alt: 'Comparatif des logiciels de registre' }
	];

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

	const schemaFaq = {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faq.map((q) => ({
			'@type': 'Question',
			name: q.question,
			acceptedAnswer: { '@type': 'Answer', text: q.reponse }
		}))
	};

	// VideoObject (doc 02 § 7) — le fichier mp4 sera produit plus tard ;
	// le balisage est déjà en place avec les URL finales. La transcription
	// (reprise de la piste VTT) rend le contenu lisible par Google et les LLM.
	const transcriptionVideo =
		'Votre registre, toujours dans la poche. Un traitement saisi en 30 secondes : ' +
		'produit, dose, parcelles, tout est pré-rempli. Même sans réseau, tout est ' +
		'enregistré sur le téléphone — et quand le réseau revient, l’envoi repart ' +
		'tout seul. Le jour du contrôle, filtrez en deux gestes. Le registre conforme, ' +
		'exporté en un clic.';
	const schemaVideo = {
		'@context': 'https://schema.org',
		'@type': 'VideoObject',
		name: 'Pulvo — démonstration du registre en 1 minute',
		description:
			'Découvrez Pulvo en 1 minute : créez une parcelle, saisissez un traitement en 30 secondes même sans réseau, et exportez votre registre conforme au règlement (UE) 2023/564.',
		thumbnailUrl: 'https://pulvo.fr/images/hero-landing.webp',
		contentUrl: 'https://pulvo.fr/videos/pulvo-demo.mp4',
		uploadDate: '2026-08-02',
		duration: 'PT57S',
		transcript: transcriptionVideo
	};

	let racine: HTMLElement;

	onMount(() => {
		const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const pointeurFin = window.matchMedia('(pointer: fine)').matches;

		// Équivalent du « body.pret » de la landing statique (sans préloader) :
		// déclenche la montée ligne à ligne du titre et le tracé du soulignement.
		const pret = requestAnimationFrame(() => racine.classList.add('pret'));

		/* ── Révélations au scroll ─────────────────────────────── */
		const observateurReveils = new IntersectionObserver(
			(entrees) => {
				for (const entree of entrees) {
					if (!entree.isIntersecting) continue;
					const el = entree.target as HTMLElement;
					const delai = el.getAttribute('data-delay');
					if (delai) el.style.transitionDelay = `${delai}ms`;
					el.classList.add('visible');
					observateurReveils.unobserve(el);
				}
			},
			{ threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
		);
		racine.querySelectorAll('[data-reveal]').forEach((el) => observateurReveils.observe(el));

		/* ── Compteurs animés ──────────────────────────────────── */
		function animerCompteur(el: HTMLElement) {
			const cible = parseInt(el.getAttribute('data-cible') ?? '0', 10);
			if (reduit) {
				el.textContent = String(cible);
				return;
			}
			const duree = 1600;
			const debut = performance.now();
			const etape = (maintenant: number) => {
				const t = Math.min((maintenant - debut) / duree, 1);
				const easing = 1 - Math.pow(1 - t, 3);
				el.textContent = String(Math.round(cible * easing));
				if (t < 1) requestAnimationFrame(etape);
			};
			requestAnimationFrame(etape);
		}
		const observateurCompteurs = new IntersectionObserver(
			(entrees) => {
				for (const entree of entrees) {
					if (!entree.isIntersecting) continue;
					animerCompteur(entree.target as HTMLElement);
					observateurCompteurs.unobserve(entree.target);
				}
			},
			{ threshold: 0.6 }
		);
		racine.querySelectorAll('.compteur').forEach((el) => observateurCompteurs.observe(el));

		/* ── Compte à rebours vers le 1er janvier 2027 ─────────── */
		const cible2027 = new Date('2027-01-01T00:00:00+01:00').getTime();
		const cases = {
			jours: racine.querySelector<HTMLElement>('#car-jours'),
			heures: racine.querySelector<HTMLElement>('#car-heures'),
			minutes: racine.querySelector<HTMLElement>('#car-minutes'),
			secondes: racine.querySelector<HTMLElement>('#car-secondes')
		};
		function poserValeur(el: HTMLElement | null, texte: string) {
			if (!el || el.textContent === texte) return;
			el.textContent = texte;
			if (!reduit) {
				el.classList.remove('tic');
				void el.offsetWidth; // reflow : relance l'animation
				el.classList.add('tic');
			}
		}
		function majCompteARebours() {
			const reste = cible2027 - Date.now();
			if (reste <= 0) {
				// Bascule post-échéance : le chrono disparaît, le message devient
				// « il est encore temps » (la deuxième vague, janvier-mars 2027).
				clearInterval(minuteur);
				const chrono = racine.querySelector<HTMLElement>('#compte-a-rebours');
				const apres = racine.querySelector<HTMLElement>('#echeance-apres');
				const titre = racine.querySelector<HTMLElement>('#echeance-titre');
				const texte = racine.querySelector<HTMLElement>('#echeance-texte');
				if (chrono) chrono.hidden = true;
				if (apres) apres.hidden = false;
				if (titre) titre.innerHTML = 'Depuis le 1<sup>er</sup> janvier 2027,<br />le cahier papier ne suffit plus.';
				if (texte)
					texte.textContent =
						'Le registre des traitements doit désormais être tenu au format électronique lisible par machine. En cas de contrôle, c\'est le premier document demandé.';
				return;
			}
			poserValeur(cases.jours, String(Math.floor(reste / 86400000)));
			poserValeur(cases.heures, String(Math.floor((reste % 86400000) / 3600000)).padStart(2, '0'));
			poserValeur(cases.minutes, String(Math.floor((reste % 3600000) / 60000)).padStart(2, '0'));
			poserValeur(cases.secondes, String(Math.floor((reste % 60000) / 1000)).padStart(2, '0'));
		}
		majCompteARebours();
		const minuteur = setInterval(majCompteARebours, 1000);

		/* ── Parallaxe (photos d'étapes et fonds de sections) ──── */
		const imgsParallax = racine.querySelectorAll<HTMLImageElement>('[data-parallax-img] img');
		const fondsParallax = racine.querySelectorAll<HTMLElement>('[data-parallax-fond]');
		function majParallax() {
			if (reduit) return;
			const vh = window.innerHeight;
			imgsParallax.forEach((img) => {
				const r = (img.parentElement as HTMLElement).getBoundingClientRect();
				if (r.bottom < -80 || r.top > vh + 80) return;
				const p = (r.top + r.height / 2 - vh / 2) / (vh / 2); // -1 … 1
				img.style.transform = `scale(1.14) translateY(${(p * -4).toFixed(2)}%)`;
			});
			fondsParallax.forEach((fond) => {
				const r = (fond.parentElement as HTMLElement).getBoundingClientRect();
				if (r.bottom < -80 || r.top > vh + 80) return;
				fond.style.transform = `translateY(${(r.top * -0.12).toFixed(1)}px)`;
			});
		}
		let tick = false;
		function surScroll() {
			if (tick) return;
			tick = true;
			requestAnimationFrame(() => {
				majParallax();
				tick = false;
			});
		}
		window.addEventListener('scroll', surScroll, { passive: true });
		majParallax();

		/* ── Tilt 3D et boutons magnétiques (pointeur fin) ─────── */
		if (pointeurFin && !reduit) {
			racine.querySelectorAll<HTMLElement>('.tilt').forEach((carte) => {
				let raf: number | null = null;
				carte.addEventListener('mousemove', (e) => {
					if (raf !== null) return;
					raf = requestAnimationFrame(() => {
						const r = carte.getBoundingClientRect();
						const x = (e.clientX - r.left) / r.width - 0.5;
						const y = (e.clientY - r.top) / r.height - 0.5;
						carte.style.transition =
							'transform 0.12s ease-out, box-shadow 0.5s cubic-bezier(0.16,1,0.3,1)';
						carte.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg) translateY(-4px)`;
						raf = null;
					});
				});
				carte.addEventListener('mouseleave', () => {
					carte.style.transition =
						'transform 0.7s cubic-bezier(0.16,1,0.3,1), box-shadow 0.5s cubic-bezier(0.16,1,0.3,1)';
					carte.style.transform = '';
				});
			});
			racine.querySelectorAll<HTMLElement>('.magnetic').forEach((btn) => {
				btn.addEventListener('mousemove', (e) => {
					const r = btn.getBoundingClientRect();
					const x = e.clientX - r.left - r.width / 2;
					const y = e.clientY - r.top - r.height / 2;
					btn.style.transition = 'transform 0.15s ease-out';
					btn.style.transform = `translate(${(x * 0.18).toFixed(1)}px, ${(y * 0.28).toFixed(1)}px)`;
				});
				btn.addEventListener('mouseleave', () => {
					btn.style.transition = 'transform 0.6s cubic-bezier(0.16,1,0.3,1)';
					btn.style.transform = '';
				});
			});
		}

		/* ── FAQ : fermeture animée (l'ouverture est gérée par le CSS) ── */
		racine.querySelectorAll<HTMLElement>('.faq-item summary').forEach((summary) => {
			summary.addEventListener('click', (e) => {
				const item = summary.parentElement as HTMLDetailsElement;
				if (!item.open) return;
				e.preventDefault();
				const reponse = item.querySelector<HTMLElement>('.faq-reponse');
				const paragraphe = reponse?.querySelector<HTMLElement>('p');
				if (!reponse || !paragraphe) return;
				reponse.style.gridTemplateRows = '0fr';
				paragraphe.style.padding = '0 26px';
				setTimeout(() => {
					item.open = false;
					reponse.style.gridTemplateRows = '';
					paragraphe.style.padding = '';
				}, reduit ? 0 : 420);
			});
		});

		/* ── Défilement doux des ancres internes ───────────────── */
		racine.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((lien) => {
			lien.addEventListener('click', (e) => {
				const id = lien.getAttribute('href');
				if (!id || id === '#') return;
				const cible = racine.querySelector(id);
				if (!cible) return;
				e.preventDefault();
				cible.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth' });
			});
		});

		return () => {
			cancelAnimationFrame(pret);
			observateurReveils.disconnect();
			observateurCompteurs.disconnect();
			clearInterval(minuteur);
			window.removeEventListener('scroll', surScroll);
		};
	});
</script>

<Seo
	titre="Pulvo — Registre phytosanitaire simple, conforme 2027"
	description="Le registre phyto le plus simple de France. Saisie en 30 secondes depuis le tracteur, même sans réseau. Export conforme en 1 clic. Gratuit jusqu'à 3 parcelles."
	schema={[schemaOrganisation, schemaFaq, schemaVideo]}
/>

<svelte:head>
	<!-- L'image héros est l'élément LCP de la landing : on la précharge en priorité,
	     en respectant le srcset pour que le mobile ne télécharge que la petite version. -->
	<link
		rel="preload"
		as="image"
		href="/images/hero-landing.webp"
		imagesrcset="/images/hero-landing-750.webp 750w, /images/hero-landing-1100.webp 1100w, /images/hero-landing.webp 1600w"
		imagesizes="100vw"
		fetchpriority="high"
	/>
	<link rel="preload" href={archivo900} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<div class="landing" bind:this={racine}>
	<!-- ═══════════ HÉROS ═══════════ -->
	<section class="hero" id="hero">
		<div class="hero-fond" data-parallax-fond>
			<img
				src="/images/hero-landing.webp"
				srcset="/images/hero-landing-750.webp 750w, /images/hero-landing-1100.webp 1100w, /images/hero-landing.webp 1600w"
				sizes="100vw"
				alt=""
				class="hero-img"
				width="1600"
				height="900"
				fetchpriority="high"
			/>
			<div class="hero-voile"></div>
		</div>

		<div class="hero-contenu">
			<p class="hero-badge" data-reveal>
				<ShieldCheck size={17} aria-hidden="true" />
				Conforme au règlement (UE) 2023/564
			</p>

			<h1 class="hero-titre" aria-label="Le registre phyto le plus simple de France.">
				<span class="ligne"><span>Le registre phyto</span></span>
				<span class="ligne"
					><span
						>le plus
						<span class="mot-simple"
							>simple<svg class="soulignement" viewBox="0 0 220 24" fill="none" aria-hidden="true"
								><path
									d="M4 16 C 60 8, 160 8, 216 14"
									stroke="currentColor"
									stroke-width="7"
									stroke-linecap="round"
								/></svg
							></span
						>
					</span></span
				>
				<span class="ligne"><span>de France.</span></span>
			</h1>

			<p class="hero-intro" data-reveal data-delay="350">
				Saisissez votre traitement en 30 secondes depuis le tracteur, exportez votre registre
				conforme en un clic. Obligatoire au 1<sup>er</sup> janvier 2027 — prêt en 5 minutes.
			</p>

			<div class="hero-cta" data-reveal data-delay="500">
				<a href="/inscription" class="btn btn-primaire btn-grand magnetic">
					<span>Essayer gratuitement — sans carte bancaire</span>
					<ArrowRight size={20} aria-hidden="true" />
				</a>
				<a href="#fonctionnalites" class="btn btn-fantome btn-grand magnetic"
					><span>Découvrir Pulvo</span></a
				>
			</div>
			<p class="hero-mention" data-reveal data-delay="620">
				Gratuit jusqu'à 3 parcelles · Export conforme inclus
			</p>
		</div>

		<!-- Cartes flottantes -->
		<div class="hero-flottants" aria-hidden="true">
			<div class="chip chip-1" data-reveal data-delay="800">
				<Timer size={30} aria-hidden="true" />
				<div><strong>30 s</strong><span>chrono par saisie</span></div>
			</div>
			<div class="chip chip-2" data-reveal data-delay="950">
				<WifiOff size={30} aria-hidden="true" />
				<div><strong>100 %</strong><span>hors ligne</span></div>
			</div>
			<div class="chip chip-3" data-reveal data-delay="1100">
				<FileCheck size={30} aria-hidden="true" />
				<div><strong>1 clic</strong><span>export conforme</span></div>
			</div>
		</div>

		<a href="#defilement" class="hero-scroll" aria-label="Faire défiler">
			<span class="hero-scroll-piste"><span class="hero-scroll-point"></span></span>
		</a>
	</section>

	<!-- ═══════════ BANDE DÉFILANTE ═══════════ -->
	<div class="bande" id="defilement" aria-hidden="true">
		<div class="bande-piste">
			<div class="bande-groupe">
				<span>Saisie en 30 secondes</span><i>✦</i>
				<span>100 % hors ligne</span><i>✦</i>
				<span>Export conforme en 1 clic</span><i>✦</i>
				<span>Base E-Phy de l'ANSES</span><i>✦</i>
				<span>Multi-parcelles</span><i>✦</i>
				<span>Vos données vous appartiennent</span><i>✦</i>
			</div>
			<div class="bande-groupe" aria-hidden="true">
				<span>Saisie en 30 secondes</span><i>✦</i>
				<span>100 % hors ligne</span><i>✦</i>
				<span>Export conforme en 1 clic</span><i>✦</i>
				<span>Base E-Phy de l'ANSES</span><i>✦</i>
				<span>Multi-parcelles</span><i>✦</i>
				<span>Vos données vous appartiennent</span><i>✦</i>
			</div>
		</div>
	</div>

	<!-- ═══════════ VIDÉO (E-01 § 5.1.3) ═══════════ -->
	<VideoDemo />
	<div class="conteneur transcription-conteneur">
		<details class="transcription">
			<summary>Lire la transcription de la vidéo</summary>
			<p>{transcriptionVideo}</p>
		</details>
	</div>

	<!-- ═══════════ CHIFFRES ═══════════ -->
	<section class="stats section">
		<div class="conteneur">
			<div class="stats-grille">
				<div class="stat" data-reveal>
					<span class="stat-valeur"><span class="compteur" data-cible="30">0</span><em>s</em></span>
					<span class="stat-label">pour saisir un traitement, produit et dose compris</span>
				</div>
				<div class="stat" data-reveal data-delay="100">
					<span class="stat-valeur"><span class="compteur" data-cible="100">0</span><em>%</em></span>
					<span class="stat-label">des saisies possibles sans aucun réseau</span>
				</div>
				<div class="stat" data-reveal data-delay="200">
					<span class="stat-valeur"><span class="compteur" data-cible="5">0</span><em>min</em></span>
					<span class="stat-label">de l'inscription au premier traitement enregistré</span>
				</div>
				<div class="stat" data-reveal data-delay="300">
					<span class="stat-valeur"><span class="compteur" data-cible="1">0</span><em>clic</em></span>
					<span class="stat-label">pour exporter votre registre le jour du contrôle</span>
				</div>
			</div>
		</div>
	</section>

	<!-- ═══════════ RÉASSURANCE ═══════════ -->
	<section class="reassurance section">
		<div class="conteneur">
			<div class="section-tete" data-reveal>
				<p class="surtitre">Pourquoi Pulvo</p>
				<h2>Un registre. Rien de plus, rien de moins.</h2>
				<p class="section-intro">
					Pulvo n'est pas un logiciel de gestion d'exploitation. C'est le registre obligatoire, tenu
					sans effort.
				</p>
			</div>
			<div class="reassurance-grille">
				<article class="carte-r tilt" data-reveal>
					<div class="carte-r-icone">
						<WifiOff size={30} aria-hidden="true" />
					</div>
					<h3>Fonctionne sans réseau</h3>
					<p>
						Vos saisies sont enregistrées sur votre téléphone et envoyées automatiquement dès que le
						réseau revient. Aucune donnée perdue, jamais.
					</p>
				</article>
				<article class="carte-r tilt" data-reveal data-delay="120">
					<div class="carte-r-icone">
						<FileText size={30} aria-hidden="true" />
					</div>
					<h3>Export conforme inclus, même en gratuit</h3>
					<p>
						Le registre exigé par l'administration, en un clic — jamais pris en otage, quelle que
						soit votre formule.
					</p>
				</article>
				<article class="carte-r tilt" data-reveal data-delay="240">
					<div class="carte-r-icone">
						<Download size={30} aria-hidden="true" />
					</div>
					<h3>Vos données vous appartiennent</h3>
					<p>
						Export complet à tout moment, dans un format ouvert et documenté. Même si nous fermions,
						vous garderiez tout.
					</p>
				</article>
			</div>
		</div>
	</section>

	<!-- ═══════════ COMPTE À REBOURS 2027 ═══════════ -->
	<section class="echeance" id="echeance">
		<div class="echeance-fond" data-parallax-fond>
			<img src="/images/pilier-obligation-2027.webp" alt="" loading="lazy" />
			<div class="echeance-voile"></div>
		</div>
		<div class="conteneur echeance-contenu">
			<p class="surtitre surtitre-clair" data-reveal>Le règlement (UE) 2023/564</p>
			<h2 data-reveal data-delay="100" id="echeance-titre">
				Le 1<sup>er</sup> janvier 2027,<br />le cahier papier ne suffira plus.
			</h2>
			<p class="echeance-texte" data-reveal data-delay="200" id="echeance-texte">
				Le registre des traitements phytosanitaires devra être tenu au format électronique lisible
				par machine. Pulvo est déjà prêt. Et vous ?
			</p>
			<p data-reveal data-delay="250">
				<a class="echeance-lien" href="/registre-phytosanitaire-obligatoire-2027"
					>Comprendre l'obligation 2027 →</a
				>
			</p>
			<div
				class="compte-a-rebours"
				data-reveal
				data-delay="300"
				role="timer"
				aria-label="Compte à rebours avant le 1er janvier 2027"
				id="compte-a-rebours"
			>
				<div class="car-case"><span class="car-valeur" id="car-jours">—</span><span class="car-label">jours</span></div>
				<span class="car-sep">:</span>
				<div class="car-case"><span class="car-valeur" id="car-heures">—</span><span class="car-label">heures</span></div>
				<span class="car-sep">:</span>
				<div class="car-case"><span class="car-valeur" id="car-minutes">—</span><span class="car-label">minutes</span></div>
				<span class="car-sep">:</span>
				<div class="car-case"><span class="car-valeur" id="car-secondes">—</span><span class="car-label">secondes</span></div>
			</div>
			<!-- Bascule post-échéance (claude R3 § compte à rebours) : après le 1er
			     janvier 2027, on n'affiche jamais « 00:00:00 » — la deuxième vague,
			     ceux qui n'ont rien fait, doit lire « il est encore temps ». -->
			<div class="echeance-apres" id="echeance-apres" hidden data-reveal data-delay="300">
				<p class="apres-accroche">L'obligation est en vigueur.</p>
				<p class="apres-texte">
					Pas encore de registre numérique ? Il n'est pas trop tard : Pulvo vous met en règle
					en 5 minutes, et votre saison entière tient en moins de 10 minutes de saisie.
				</p>
			</div>
		</div>
	</section>

	<!-- ═══════════ COMMENT ÇA MARCHE ═══════════ -->
	<section class="etapes section" id="comment-ca-marche">
		<div class="conteneur">
			<div class="section-tete" data-reveal>
				<p class="surtitre">Comment ça marche</p>
				<h2>Trois gestes, et c'est tenu.</h2>
			</div>

			<div class="etape" data-reveal>
				<div class="etape-texte">
					<span class="etape-num">01</span>
					<h3>Créez vos parcelles</h3>
					<p>
						Nom, surface, culture, référence îlot PAC. Trois champs, deux minutes — aucune
						cartographie compliquée, aucun paramétrage interminable.
					</p>
				</div>
				<figure class="etape-photo" data-parallax-img>
					<img
						src="/images/pilier-viticulture.webp"
						alt="Un viticulteur marche entre ses rangs de vigne au soleil couchant"
						loading="lazy"
					/>
				</figure>
			</div>

			<div class="etape etape-inverse" data-reveal>
				<div class="etape-texte">
					<span class="etape-num">02</span>
					<h3>Saisissez en 30 secondes</h3>
					<p>
						Produit pré-mémorisé, dose habituelle proposée, date et heure automatiques. Même sans
						réseau, au fond de la dernière parcelle.
					</p>
				</div>
				<figure class="etape-photo" data-parallax-img>
					<img
						src="/images/blog-06-application-hors-ligne.webp"
						alt="Une main tient un téléphone au milieu des vignes, sans réseau"
						loading="lazy"
					/>
				</figure>
			</div>

			<div class="etape" data-reveal>
				<div class="etape-texte">
					<span class="etape-num">03</span>
					<h3>Exportez le jour du contrôle</h3>
					<p>
						Registre filtré par parcelle, produit ou campagne. PDF de présentation et CSV structuré,
						conformes, en un clic.
					</p>
				</div>
				<figure class="etape-photo" data-parallax-img>
					<img
						src="/images/blog-08-controle-pac.webp"
						alt="Un exploitant et un contrôleur marchent entre les rangs de vigne"
						loading="lazy"
					/>
				</figure>
			</div>
		</div>
	</section>

	<!-- ═══════════ FONCTIONNALITÉS (BENTO) ═══════════ -->
	<section class="features section" id="fonctionnalites">
		<div class="conteneur">
			<div class="section-tete" data-reveal>
				<p class="surtitre">Fonctionnalités</p>
				<h2>Pensé pour la cabine, pas pour le bureau.</h2>
				<p class="section-intro">
					Chaque fonctionnalité tient en une phrase — parce que chaque écran tient en un geste.
				</p>
			</div>

			<div class="bento">
				<article class="bento-carte bento-large tilt" data-reveal>
					<img src="/images/feature-saisie-30s.webp" alt="" class="bento-img" loading="lazy" />
					<div class="bento-corps">
						<h3>30 secondes chrono</h3>
						<p>
							Produits favoris, doses pré-remplies, parcelle en deux touchés. Du déverrouillage du
							téléphone à l'enregistrement : 30 secondes.
						</p>
					</div>
				</article>
				<article class="bento-carte tilt" data-reveal data-delay="100">
					<img src="/images/feature-offline.webp" alt="" class="bento-img" loading="lazy" />
					<div class="bento-corps">
						<h3>Hors ligne d'abord</h3>
						<p>
							Conçu pour les vignes de Grande Champagne : zéro réseau requis, la synchro se fait
							toute seule.
						</p>
					</div>
				</article>
				<article class="bento-carte tilt" data-reveal data-delay="200">
					<img src="/images/feature-ephy.webp" alt="" class="bento-img" loading="lazy" />
					<div class="bento-corps">
						<h3>La base E-Phy embarquée</h3>
						<p>N° AMM vérifié, usages autorisés, DAR affiché. La référence ANSES dans votre poche.</p>
					</div>
				</article>
				<article class="bento-carte tilt" data-reveal>
					<img src="/images/feature-multi-parcelles.webp" alt="" class="bento-img" loading="lazy" />
					<div class="bento-corps">
						<h3>Multi-parcelles en un geste</h3>
						<p>Le même traitement sur 8 parcelles ? Une saisie, huit lignes de registre.</p>
					</div>
				</article>
				<article class="bento-carte tilt" data-reveal data-delay="100">
					<img src="/images/feature-export-conforme.webp" alt="" class="bento-img" loading="lazy" />
					<div class="bento-corps">
						<h3>Export conforme</h3>
						<p>
							PDF de présentation + CSV structuré, dans le format attendu par l'administration. S'il
							change, c'est notre problème.
						</p>
					</div>
				</article>
				<article class="bento-carte tilt" data-reveal data-delay="200">
					<img src="/images/feature-multi-utilisateur.webp" alt="" class="bento-img" loading="lazy" />
					<div class="bento-corps">
						<h3>Toute l'équipe saisit</h3>
						<p>Salarié, associé, conjoint : jusqu'à 5 utilisateurs, chacun signe ses saisies.</p>
					</div>
				</article>
				<article class="bento-carte bento-large tilt" data-reveal data-delay="300">
					<img src="/images/feature-export-donnees.webp" alt="" class="bento-img" loading="lazy" />
					<div class="bento-corps">
						<h3>Anti-lock-in, par principe</h3>
						<p>
							Export intégral JSON + CSV de tout votre compte, à tout moment, même en formule
							gratuite. Vous restez parce que c'est bon, pas parce que vous êtes coincé.
						</p>
					</div>
				</article>
			</div>
		</div>
	</section>

	<!-- ═══════════ GALERIE DÉFILANTE ═══════════ -->
	<section class="galerie" aria-label="Pulvo sur le terrain, en images">
		<div class="galerie-rangee">
			<div class="galerie-piste">
				{#each [0, 1] as copie (copie)}
					{#each galerieHaut as image (`haut-${copie}-${image.src}`)}
						<img
							src={image.src}
							alt={copie === 0 ? image.alt : ''}
							aria-hidden={copie === 1 ? 'true' : undefined}
							loading="lazy"
						/>
					{/each}
				{/each}
			</div>
		</div>
		<div class="galerie-rangee galerie-inverse">
			<div class="galerie-piste">
				{#each [0, 1] as copie (copie)}
					{#each galerieBas as image (`bas-${copie}-${image.src}`)}
						<img
							src={image.src}
							alt={copie === 0 ? image.alt : ''}
							aria-hidden={copie === 1 ? 'true' : undefined}
							loading="lazy"
						/>
					{/each}
				{/each}
			</div>
		</div>
	</section>

	<!-- ═══════════ COMPARAISON ═══════════ -->
	<section class="comparaison section">
		<div class="conteneur">
			<div class="section-tete" data-reveal>
				<p class="surtitre">Le choix est simple</p>
				<h2>Le vrai concurrent de Pulvo, c'est le cahier papier.</h2>
				<p class="section-intro">
					Et le cahier papier meurt réglementairement le 1<sup>er</sup> janvier 2027.
				</p>
			</div>
			<div class="tableau-wrap" data-reveal>
				<table class="tableau">
					<thead>
						<tr>
							<th scope="col"><span class="visuellement-cache">Critère</span></th>
							<th scope="col">Le cahier papier</th>
							<th scope="col">Les suites de gestion</th>
							<th scope="col" class="col-pulvo"
								><img src="/images/logo-pulvo-blanc.svg" alt="Pulvo" width="96" height="36" /></th
							>
						</tr>
					</thead>
					<tbody>
						<tr>
							<th scope="row">Conforme au 1<sup>er</sup> janvier 2027</th>
							<td><span class="non">Non</span></td>
							<td><span class="oui">Oui</span></td>
							<td class="col-pulvo"><span class="oui">Oui</span></td>
						</tr>
						<tr>
							<th scope="row">Saisie depuis le tracteur</th>
							<td>Le soir, de mémoire</td>
							<td>Souvent secondaire</td>
							<td class="col-pulvo"><strong>30 s chrono</strong></td>
						</tr>
						<tr>
							<th scope="row">Sans réseau</th>
							<td><span class="oui">Oui</span></td>
							<td>Variable</td>
							<td class="col-pulvo"><span class="oui">100 %</span></td>
						</tr>
						<tr>
							<th scope="row">Prise en main</th>
							<td>—</td>
							<td>Formation, paramétrage</td>
							<td class="col-pulvo"><strong>5 minutes</strong></td>
						</tr>
						<tr>
							<th scope="row">Prix</th>
							<td>0 €, mais non conforme</td>
							<td>400–800 €/an</td>
							<td class="col-pulvo"><strong>139 €/an, tout compris</strong></td>
						</tr>
					</tbody>
				</table>
			</div>
		</div>
	</section>

	<!-- ═══════════ TARIFS ═══════════ -->
	<section class="tarifs section" id="tarifs">
		<div class="conteneur">
			<div class="section-tete" data-reveal>
				<p class="surtitre">Tarifs</p>
				<h2>Un seul prix. Tout compris.</h2>
				<p class="section-intro">
					Essayez gratuitement, passez au Standard quand vos parcelles le demandent.
				</p>
			</div>

			<div class="tarifs-grille">
				<article class="carte-prix" data-reveal>
					<h3>Gratuit</h3>
					<p class="prix"><span class="prix-valeur">0&nbsp;€</span></p>
					<p class="prix-note">pour essayer, grandeur nature</p>
					<ul class="prix-liste">
						<li>3 parcelles</li>
						<li>1 utilisateur</li>
						<li>Traitements illimités</li>
						<li>Campagne en cours</li>
						<li><strong>Export conforme inclus</strong></li>
						<li>Export intégral des données</li>
					</ul>
					<a href="/inscription" class="btn btn-secondaire btn-plein magnetic"
						><span>Créer un compte gratuit</span></a
					>
				</article>

				<article class="carte-prix carte-prix-star" data-reveal data-delay="150">
					<p class="badge-reco">Recommandé</p>
					<h3>Standard</h3>
					<p class="prix"><span class="prix-valeur">139&nbsp;€</span><span class="prix-unite">/an TTC</span></p>
					<p class="prix-note">soit moins de 12 € par mois — facturation annuelle</p>
					<ul class="prix-liste">
						<li>Parcelles <strong>illimitées</strong></li>
						<li>Jusqu'à <strong>5 utilisateurs</strong></li>
						<li>Historique de toutes les campagnes</li>
						<li>Export conforme et intégral</li>
						<li>Support e-mail prioritaire (&lt; 48 h)</li>
					</ul>
					<a href="/inscription" class="btn btn-primaire btn-plein magnetic"
						><span>Essayer gratuitement — sans carte bancaire</span></a
					>
				</article>
			</div>
			<p class="tarifs-honnete" data-reveal>
				Sans engagement au-delà de l'année. Résiliable en deux clics. Vos données restent
				exportables à tout moment, même en gratuit.
			</p>
			<p class="tarifs-lien" data-reveal>
				<a href="/tarifs">Voir le détail des tarifs</a>
			</p>
		</div>
	</section>

	<!-- ═══════════ FAQ ═══════════ -->
	<section class="faq section" id="faq">
		<div class="conteneur conteneur-etroit">
			<div class="section-tete" data-reveal>
				<p class="surtitre">Questions fréquentes</p>
				<h2>Celles qu'on nous pose au salon.</h2>
			</div>

			<div class="faq-liste">
				{#each faq as item, i (item.question)}
					<details class="faq-item" data-reveal data-delay={i === 0 ? undefined : String(i * 80)}>
						<summary>
							<span>{item.question}</span>
							<ChevronDown size={22} aria-hidden="true" />
						</summary>
						<div class="faq-reponse"><p>{item.reponse}</p></div>
					</details>
				{/each}
			</div>
		</div>
	</section>

	<!-- ═══════════ CTA FINAL ═══════════ -->
	<section class="cta-final">
		<div class="cta-fond" data-parallax-fond>
			<img src="/images/blog-04-exemple-registre-vigne.webp" alt="" loading="lazy" />
			<div class="cta-voile"></div>
		</div>
		<div class="conteneur cta-contenu">
			<h2 data-reveal>Votre registre, prêt<br />avant le 1<sup>er</sup> janvier.</h2>
			<p data-reveal data-delay="120">
				Essayez Pulvo gratuitement — 3 parcelles, export conforme inclus.
			</p>
			<div data-reveal data-delay="240">
				<a href="/inscription" class="btn btn-clair btn-grand magnetic">
					<span>Essayer gratuitement — sans carte bancaire</span>
					<ArrowRight size={20} aria-hidden="true" />
				</a>
			</div>
		</div>
	</section>
</div>
