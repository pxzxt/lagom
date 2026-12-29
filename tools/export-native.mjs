// Tâche 10 : exporte le contenu de Lagom en JSON neutre pour la future app native, dans native/content/.
// usage : npx vite-node tools/export-native.mjs   (relançable ; écrase native/content/)
// Rien n'est lu dans les données de l'utilisateur : seulement le contenu livré avec l'app.
import { mkdirSync, writeFileSync, readFileSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const store = {}; globalThis.localStorage ??= { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), SRC = join(ROOT, 'src'), OUT = join(ROOT, 'native', 'content');
const { NOTES_BY } = await import('../src/grammar.js');
const T = await import('../src/training-data.js');
const C = await import('../src/challenges.js');
const D = await import('../src/discover.js');
const { ACTIVITIES } = await import('../src/activities.js');
const A = await import('../src/anecdotes.js');
const { LANG_FACTS } = await import('../src/langfacts.js');
const { COUNTRIES, COUNTRY_DATA } = await import('../src/country.js');
const { LANGS } = await import('../src/lang.js');

rmSync(OUT, { recursive: true, force: true });
const files = [];
const put = (rel, data) => { const p = join(OUT, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(data, null, 1) + '\n'); files.push(rel); };
const meta = { app: 'lagom', format: 'lagom-content-v1', exported: new Date().toISOString().slice(0, 10) };

put('grammar.json', { ...meta, byLang: NOTES_BY });
put('body/exercises.json', { ...meta, exercises: T.EX, targets: T.TARGET });
put('body/programs.json', { ...meta, programs: T.PROGRAMS, principles: T.PRINCIPLES, zones: T.ZONES });
copyFileSync(join(SRC, 'musclemap.json'), (mkdirSync(join(OUT, 'body'), { recursive: true }), join(OUT, 'body', 'musclemap.json'))); files.push('body/musclemap.json');
put('challenges.json', { ...meta, icons: C.CH_ICON, challenges: C.CHALLENGES, profileQuestions: C.PROFILE_QS, learnQuestions: C.LEARN_QS, ages: C.AGES, lives: C.LIVES, vibes: C.VIBES });
put('discover.json', { ...meta, items: D.DISCOVER, tagLabels: D.TAG_FR, likeToTag: D.LIKE_TAG, goalToTag: D.GOAL_TAG });
put('activities.json', { ...meta, activities: ACTIVITIES });
put('facts.json', { ...meta, muscleFacts: A.MUSCLE_FACTS, exerciseFacts: A.EX_FACTS, trainingFacts: A.TRAINING_FACTS, zoneMuscles: A.ZONE_MUSCLES, languageFacts: LANG_FACTS });
put('country.json', { ...meta, countries: COUNTRIES, ...COUNTRY_DATA });
// savoirs : copie telle quelle des modules (déjà en JSON)
for (const f of readdirSync(SRC).filter((x) => /^know-.*\.json$/.test(x)).sort()) { mkdirSync(join(OUT, 'knowledge'), { recursive: true }); copyFileSync(join(SRC, f), join(OUT, 'knowledge', f.replace(/^know-/, ''))); files.push('knowledge/' + f.replace(/^know-/, '')); }
// langues : métadonnées + contenu (src/content.json est le suédois)
put('languages/index.json', { ...meta, languages: Object.values(LANGS).map(({ code, fr, native, bcp, flag, band, from }) => ({ code, fr, native, bcp, flag, band: band || null, from: from || null, file: `languages/${code}.json` })) });
for (const l of Object.values(LANGS)) {
  const src = join(SRC, l.code === 'sv' ? 'content.json' : `content-${l.code}.json`);
  try { mkdirSync(join(OUT, 'languages'), { recursive: true }); copyFileSync(src, join(OUT, 'languages', `${l.code}.json`)); files.push(`languages/${l.code}.json`); } catch (e) { console.warn('langue absente :', l.code); }
}
copyFileSync(join(ROOT, 'tools', 'native-content-README.md'), join(OUT, 'README.md')); files.push('README.md');
put('manifest.json', { ...meta, files: files.slice().sort() });
console.log(`native/content : ${files.length + 1} fichiers`);
