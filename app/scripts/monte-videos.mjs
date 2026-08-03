// Post-production des vidéos Pulvo : conversion webm→mp4, sous-titres incrustés,
// concaténation. Usage : node scripts/monte-videos.mjs
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, readdirSync, statSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BRUTES = fileURLToPath(new URL('./videos-brutes/', import.meta.url));
const SORTIE = fileURLToPath(new URL('../static/videos/', import.meta.url));
const TRAVAIL = fileURLToPath(new URL('./videos-travail/', import.meta.url));
const POLICE = 'C\\:/Windows/Fonts/segoeuib.ttf';

mkdirSync(SORTIE, { recursive: true });
mkdirSync(TRAVAIL, { recursive: true });

const duree = (f) =>
	parseFloat(
		execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])
			.toString()
			.trim()
	);

// Échappement drawtext : ’ typographique partout (aucune quote droite), \: pour ':'
const dt = (texte, t0, t1) =>
	`drawtext=fontfile='${POLICE}':text='${texte.replace(/'/g, '’').replace(/:/g, '\\:')}':fontsize=30:fontcolor=white:box=1:boxcolor=0x175E33D9:boxborderw=16:x=(w-text_w)/2:y=h-84:enable='between(t,${t0},${t1})'`;

const scenes = [
	{
		src: 's1-registre.webm',
		nom: 's1',
		decoupe: 1.2,
		legendes: [['Votre registre, toujours dans la poche.', 0.6, 4.6]]
	},
	{
		src: 's2-saisie.webm',
		nom: 's2',
		decoupe: 1.2,
		legendes: (d) => [
			['Un traitement saisi en 30 secondes.', 0.6, 4.4],
			['Produit, dose, parcelles : tout est pré-rempli.', 5.2, 8.6],
			['Enregistré.', d - 3.2, d - 0.5]
		]
	},
	{
		src: 's3-hors-ligne.webm',
		nom: 's3',
		decoupe: 1.2,
		legendes: (d) => [
			['Même sans réseau, tout est enregistré sur le téléphone.', 0.8, 6.2],
			['Le réseau revient ? L’envoi repart tout seul.', d - 9.5, d - 2.5]
		]
	},
	{
		src: 's4-filtres.webm',
		nom: 's4',
		decoupe: 1.2,
		legendes: [['Le jour du contrôle, filtrez en deux gestes.', 0.6, 5.6]]
	},
	{
		src: 's5-export.webm',
		nom: 's5',
		decoupe: 1.2,
		legendes: [['Le registre conforme, exporté en un clic.', 0.8, 6.5]]
	},
	{ src: 's6-landing.webm', nom: 's6', decoupe: 1.0, legendes: [] }
];

const encodages = [];
for (const s of scenes) {
	const brut = join(BRUTES, s.src);
	const d = duree(brut) - s.decoupe;
	const legendes = typeof s.legendes === 'function' ? s.legendes(d) : s.legendes;
	const chaine = ['scale=1280:720', 'fps=30', ...legendes.map(([t, a, b]) => dt(t, a, b))].join(',');
	const filtres = [
		`[0:v]${chaine}`,
		`fade=t=in:st=0:d=0.35,fade=t=out:st=${(d - 0.45).toFixed(2)}:d=0.4,format=yuv420p[v]`
	].join(',\n');
	const script = join(TRAVAIL, `${s.nom}.txt`);
	writeFileSync(script, filtres, 'utf8');
	const sortie = join(TRAVAIL, `${s.nom}.mp4`);
	encodages.push({ sortie, d });
	console.log(`→ montage ${s.nom} (${d.toFixed(1)} s, ${legendes.length} légendes)`);
	execFileSync('ffmpeg', [
		'-y', '-ss', String(s.decoupe), '-i', brut,
		'-/filter_complex', script, '-map', '[v]',
		'-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-movflags', '+faststart',
		'-an', sortie
	]);
}

// ── Vidéo landing : concat s1..s6 ──────────────────────────────
const liste = join(TRAVAIL, 'concat.txt');
writeFileSync(liste, scenes.map((s) => `file '${join(TRAVAIL, s.nom + '.mp4').replace(/\\/g, '/')}'`).join('\n'));
const demo = join(SORTIE, 'pulvo-demo.mp4');
console.log('→ concaténation → pulvo-demo.mp4');
execFileSync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', liste, '-c', 'copy', '-movflags', '+faststart', demo]);

// ── Clip onboarding : création de parcelle ─────────────────────
const brutP = join(BRUTES, 's7-parcelle.webm');
const dP = duree(brutP) - 1.2;
const filtresP = [
	`[0:v]scale=1280:720,fps=30,${dt('Créez vos parcelles en deux minutes.', 0.8, 5.4)},${dt('Nom, surface, culture. C’est tout.', 6.6, dP - 1.5)}`,
	`fade=t=in:st=0:d=0.35,fade=t=out:st=${(dP - 0.45).toFixed(2)}:d=0.4,format=yuv420p[v]`
].join(',\n');
writeFileSync(join(TRAVAIL, 'parcelle.txt'), filtresP, 'utf8');
console.log('→ onboarding-parcelle.mp4');
execFileSync('ffmpeg', ['-y', '-ss', '1.2', '-i', brutP, '-/filter_complex', join(TRAVAIL, 'parcelle.txt'), '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-movflags', '+faststart', '-an', join(SORTIE, 'onboarding-parcelle.mp4')]);

// ── Clip onboarding : saisie (même rushes que s2, autre légende) ─
const brutS = join(BRUTES, 's2-saisie.webm');
const dS = duree(brutS) - 1.2;
const filtresS = [
	`[0:v]scale=1280:720,fps=30,${dt('Votre premier traitement, saisi en 30 secondes.', 0.8, 6)},${dt('Produit, dose et parcelles sont pré-remplis.', 7, 13)}`,
	`fade=t=in:st=0:d=0.35,fade=t=out:st=${(dS - 0.45).toFixed(2)}:d=0.4,format=yuv420p[v]`
].join(',\n');
writeFileSync(join(TRAVAIL, 'saisie.txt'), filtresS, 'utf8');
console.log('→ onboarding-saisie.mp4');
execFileSync('ffmpeg', ['-y', '-ss', '1.2', '-i', brutS, '-/filter_complex', join(TRAVAIL, 'saisie.txt'), '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-movflags', '+faststart', '-an', join(SORTIE, 'onboarding-saisie.mp4')]);

// ── Sous-titres VTT de la vidéo landing ────────────────────────
let cumul = 0;
const bornes = encodages.map(({ d }) => { const t = [cumul, cumul + d]; cumul += d; return t; });
const hh = (t) => {
	const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`;
};
const cues = [
	[bornes[0][0] + 0.6, bornes[0][0] + 4.6, 'Votre registre, toujours dans la poche.'],
	[bornes[1][0] + 0.6, bornes[1][0] + 4.4, 'Un traitement saisi en 30 secondes.'],
	[bornes[1][0] + 5.2, bornes[1][0] + 8.6, 'Produit, dose, parcelles : tout est pré-rempli.'],
	[bornes[1][1] - 3.2, bornes[1][1] - 0.5, 'Enregistré.'],
	[bornes[2][0] + 0.8, bornes[2][0] + 6.2, 'Même sans réseau, tout est enregistré sur le téléphone.'],
	[bornes[2][1] - 9.5, bornes[2][1] - 2.5, 'Le réseau revient ? L’envoi repart tout seul.'],
	[bornes[3][0] + 0.6, bornes[3][0] + 5.6, 'Le jour du contrôle, filtrez en deux gestes.'],
	[bornes[4][0] + 0.8, bornes[4][0] + 6.5, 'Le registre conforme, exporté en un clic.']
];
writeFileSync(
	join(SORTIE, 'pulvo-demo.vtt'),
	'WEBVTT\n\n' + cues.map(([a, b, t], i) => `${i + 1}\n${hh(a)} --> ${hh(b)}\n${t}`).join('\n\n') + '\n',
	'utf8'
);

// ── Bilan ──────────────────────────────────────────────────────
for (const f of readdirSync(SORTIE)) {
	const p = join(SORTIE, f);
	console.log(`${f} — ${(statSync(p).size / 1e6).toFixed(2)} Mo${f.endsWith('.mp4') ? `, ${duree(p).toFixed(1)} s` : ''}`);
}
console.log('✓ vidéos livrées dans app/static/videos/');
rmSync(TRAVAIL, { recursive: true, force: true });
