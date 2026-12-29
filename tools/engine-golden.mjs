// Tâche 11 : cas de référence du moteur. Exécute suggest(), dailyChallenge() et dailyDiscovery() de src/life.js sur
// 50 situations variées (heure, lieu, énergie, temps libre, humeur, profil, moteur, historique) et écrit
// native/engine-golden.json (entrées complètes + sorties). Sert à vérifier le futur moteur Swift.
// usage : npx vite-node tools/engine-golden.mjs            (écrit le fichier)
//         npx vite-node tools/engine-golden.mjs --check    (recalcule et compare au fichier : 0 différence attendue)
// Tout est déterministe : horloge figée par cas, localStorage simulé, Math.random remplacé par un générateur à graine.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'native', 'engine-golden.json');
let store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }, key: (i) => Object.keys(store)[i], get length() { return Object.keys(store).length; }, clear: () => { store = {}; } };
// horloge figée
const RealDate = Date; let NOW = 0;
class FixedDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }
globalThis.Date = FixedDate;
// hasard à graine (le moteur a déjà ses propres graines ; ceci couvre les rares Math.random restants)
let rs = 1; Math.random = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >>> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };

const life = await import('../src/life.js');
const { MOODS } = await import('../src/engine2/index.js');
const { ACTIVITIES } = await import('../src/activities.js');

// générateur des situations (graine fixe : les 50 cas sont toujours les mêmes)
let gs = 20261229; const R = () => { gs ^= gs << 13; gs >>>= 0; gs ^= gs >>> 17; gs ^= gs << 5; gs >>>= 0; return gs / 4294967296; };
const pick = (l) => l[Math.floor(R() * l.length)];
const some = (l, max) => l.filter(() => R() < max / l.length);
const ids = (l) => l.map((x) => x[0]);
const HOURS = [6, 7, 8, 9, 11, 12, 13, 15, 17, 18, 19, 20, 21, 22, 23];
const PLACES = ids(life.PLACES), AVAIL = [5, 15, 30, 60, 120], ENG = ['v1', 'v2', 'v3', 'v4'];
const GOALS = ids(life.GOALS), LIKES = ids(life.LIKES), MAT = ids(life.MATERIAL), ZON = ids(life.ZONES), LANGS = ['sv', 'ru', 'it', 'es', 'en'];

function history(kind, now) {
  const ev = [], day = 864e5;
  if (kind === 'vide') return ev;
  const n = kind === 'peu' ? 6 : 40, acts = ACTIVITIES.slice(0, 60);
  for (let i = 0; i < n; i++) {
    const a = pick(acts), t = now - Math.floor(R() * 20 * day) - 3600e3, r = R();
    ev.push({ t, type: 'show', id: a.id, dom: a.dom });
    if (r < 0.45) ev.push({ t: t + 60e3, type: 'start', id: a.id, dom: a.dom }, { t: t + a.min * 60e3, type: 'do', id: a.id, dom: a.dom, min: a.min });
    else if (r < 0.75) ev.push({ t: t + 30e3, type: 'skip', id: a.id, dom: a.dom });
  }
  if (kind === 'beaucoup') { ev.push({ t: now - 2 * day, type: 'challenge-done', id: 'c-conseil', dom: 'social' }, { t: now - 3 * day, type: 'challenge-no', id: 'c-dormant', dom: 'social' }, { t: now - day, type: 'feeling', id: acts[0].id, feeling: 5 }); }
  return ev.sort((a, b) => a.t - b.t);
}

function situations() {
  const out = [];
  for (let i = 0; i < 50; i++) {
    const d = new RealDate(2027, 0, 4 + (i % 28), pick(HOURS), Math.floor(R() * 60));
    const profile = { ...life.DEFAULT_PROFILE, name: 'Test', done: true, wake: pick(['06:30', '07:00', '08:00']), sleep: pick(['22:30', '23:00', '00:00']),
      goals: some(GOALS, 2.5), likes: some(LIKES, 2), material: some(MAT, 1.5), zones: some(ZON, 1), langs: some(LANGS, 1.5),
      engine: ENG[i % 4], vibe: pick(['doux', 'ambitieux', 'audace']), age: pick(['18-24', '25-34', '35-49', '50+']), life: pick(['etudes', 'salarie', 'independant', 'autre']) };
    const hist = i < 10 ? 'vide' : i < 30 ? 'peu' : 'beaucoup';
    out.push({ id: `cas-${String(i + 1).padStart(2, '0')}`, now: d.getTime(), hour: d.getHours(), place: pick(PLACES), energy: 1 + Math.floor(R() * 3), avail: pick(AVAIL),
      mood: R() < 0.4 ? pick(ids(MOODS)) : null, profile, history: hist, events: history(hist, d.getTime()) });
  }
  return out;
}

function run(s) {
  store = {}; rs = 1; NOW = s.now;
  localStorage.setItem('lagom-device', 'golden0000000000');
  localStorage.setItem('lagom-profile', JSON.stringify(s.profile));
  localStorage.setItem('lagom-events', JSON.stringify(s.events));
  if (s.mood) localStorage.setItem('lagom-mood', JSON.stringify([{ t: s.now - 60e3, mood: s.mood }]));
  const input = { storage: Object.fromEntries(Object.keys(store).sort().map((k) => [k, store[k]])) };
  const sug = life.suggest({ profile: s.profile, place: s.place, energy: s.energy, avail: s.avail, hour: s.hour, mood: s.mood });
  const ch = life.dailyChallenge(s.profile), disc = life.dailyDiscovery(s.profile);
  return {
    id: s.id,
    input: { now: new RealDate(s.now).toISOString(), nowMs: s.now, hour: s.hour, place: s.place, energy: s.energy, avail: s.avail, mood: s.mood, engine: s.profile.engine, history: s.history, profile: s.profile, ...input },
    output: {
      suggest: sug.map((a) => ({ id: a.id, dom: a.dom, min: a.min, why: a.why || null })),
      challenge: ch ? { id: ch.id, dom: ch.dom, lv: ch.lv, text: ch.text } : null,
      discovery: disc ? { id: disc.id, tag: disc.tag, explore: disc.explore } : null,
    },
  };
}

const cases = situations().map(run);
const doc = { app: 'lagom', format: 'engine-golden-v1', note: 'Entrées : heure figée (nowMs, heure locale Europe/Zurich), contenu complet du localStorage (storage) et arguments de suggest(). Sorties : suggest() (3 propositions), dailyChallenge(), dailyDiscovery() de src/life.js.', tz: 'Europe/Zurich', cases };
if (process.argv.includes('--check')) {
  const old = JSON.parse(readFileSync(OUT, 'utf8'));
  const diff = old.cases.filter((c, i) => JSON.stringify(c.output) !== JSON.stringify(cases[i]?.output) || JSON.stringify(c.input) !== JSON.stringify(cases[i]?.input));
  console.log(`${cases.length} cas, ${diff.length} différence(s)${diff.length ? ' : ' + diff.map((c) => c.id).join(', ') : ''}`);
  process.exit(diff.length ? 1 : 0);
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(doc, null, 1) + '\n');
const engines = {}; for (const c of cases) engines[c.input.engine] = (engines[c.input.engine] || 0) + 1;
console.log(`native/engine-golden.json : ${cases.length} cas`, engines, 'sans proposition :', cases.filter((c) => !c.output.suggest.length).length);
