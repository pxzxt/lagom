// Catalogue énorme (tâche 1c0) : node tools/tests/catalog.mjs
// - au moins 300 choses à faire au total (activités du moteur + découvertes + défis)
// - chaque nouvelle activité a ses métadonnées, un premier pas et une astuce
// - les moteurs v1, v2 et v3 les lisent (humeur, matériel, zones sensibles)
import { bundleLife } from '../sim/bundle.mjs';
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
globalThis.window = globalThis;
const L = await import(await bundleLife('/tmp/lagom-sim/life-catalog.mjs'));
const { ACTIVITIES } = await import('../../src/activities.js');
const { DISCOVER } = await import('../../src/discover.js');
const { CHALLENGES } = await import('../../src/challenges.js');
const errors = []; const ok = (c, m) => { if (!c) errors.push(m); };

const full = { name: 'T', done: true, goals: ['calme', 'social'], langs: ['sv', 'ru'], material: ['elastiques', 'halteres', 'salle'], zones: [], likes: ['dehors'] };
const cat = L.catalog(full);
const ids = new Set(cat.map((a) => a.id));
const total = ids.size + DISCOVER.length + CHALLENGES.length;
console.log('catalogue du moteur', ids.size, '· découvertes', DISCOVER.length, '· défis', CHALLENGES.length, '· total', total, '· nouvelles activités', ACTIVITIES.length);
ok(total >= 300, 'au moins 300 au total : ' + total);
ok(ACTIVITIES.every((a) => ids.has(a.id)), 'toutes les nouvelles activités sont dans le catalogue (profil complet)');

// métadonnées
const PLACES = new Set(['maison', 'salle', 'dehors', 'transports', 'bureau']), MOODS = new Set(['calme', 'stresse', 'joyeux', 'ennuye', 'triste', 'motive']);
for (const a of ACTIVITIES) {
  const m = (c, w) => ok(c, a.id + ' : ' + w);
  m(a.why && a.why.length > 25, 'premier pas précis'); m(a.tip && a.tip.length > 25, 'astuce');
  m(a.min >= 2 && a.min <= 120, 'durée'); m([1, 2, 3].includes(a.energy), 'énergie');
  m(a.places.length && a.places.every((p) => PLACES.has(p)), 'lieux'); m(a.moods.length && a.moods.every((x) => MOODS.has(x)), 'humeurs');
  m(['solo', 'deux', 'groupe'].includes(a.social), 'solo ou à plusieurs'); m(Array.isArray(a.gear), 'matériel'); m(a.screen === false, 'hors écran');
  m(!/[0-9]+ ?%/.test(a.why + a.tip), 'pas de pourcentage sans source');
  m(!/'/.test(a.title + a.why + a.tip), 'apostrophe typographique');
}
ok(new Set(ACTIVITIES.map((a) => a.title)).size === ACTIVITIES.length, 'titres uniques');
const micro = ACTIVITIES.filter((a) => a.min <= 5).length, deux = ACTIVITIES.filter((a) => a.social !== 'solo').length;
console.log('micro-pratiques ≤ 5 min', micro, '· à deux ou plus', deux, '· tags', [...new Set(ACTIVITIES.map((a) => a.tag))].join(' '));
ok(micro >= 30 && deux >= 25, 'assez de micro-pratiques et d’activités à plusieurs');

// filtres : matériel et zones sensibles
const bare = L.catalog({ ...full, material: [] }).map((a) => a.id);
ok(!bare.includes('v:b-elastique') && !bare.includes('v:b-haltere'), 'sans matériel : pas d’élastique ni d’haltère');
const epaule = L.catalog({ ...full, zones: ['epaule'] }).map((a) => a.id);
ok(!epaule.includes('v:b-elastique') && !epaule.includes('v:b-haltere'), 'épaule sensible : exercices d’épaule retirés');

// les moteurs lisent le catalogue
const SEEN = { v1: new Set(), v2: new Set(), v3: new Set() };
for (const engine of ['v1', 'v2', 'v3']) {
  for (const place of ['maison', 'dehors', 'transports', 'bureau']) for (const mood of [null, 'stresse', 'triste', 'joyeux', 'ennuye']) for (const hour of [8, 13, 19]) for (const avail of [5, 15, 60]) {
    const list = L.suggest({ profile: { ...full, engine }, place, energy: 2, avail, mood, hour, count: 3 });
    for (const a of list) if (a.id.startsWith('v:') && ACTIVITIES.some((x) => x.id === a.id)) SEEN[engine].add(a.id);
  }
}
console.log('nouvelles activités proposées au moins une fois : v1', SEEN.v1.size, '· v2', SEEN.v2.size, '· v3', SEEN.v3.size);
for (const e of ['v1', 'v2', 'v3']) ok(SEEN[e].size >= 20, e + ' propose des nouvelles activités : ' + SEEN[e].size);
// l'humeur déclarée compte : « stressé » fait remonter des activités prévues pour le stress
const share = (mood) => { let n = 0, k = 0; for (const engine of ['v1', 'v2']) for (const hour of [9, 14, 20]) for (const place of ['maison', 'bureau']) { const list = L.suggest({ profile: { ...full, engine }, place, energy: 2, avail: 15, mood, hour, count: 3 }); for (const a of list) { k++; if (a.moods?.includes('stresse')) n++; } } return n / k; };
const sNone = share(null), sStress = share('stresse');
console.log('part d’activités « anti-stress » proposées : sans humeur', sNone.toFixed(2), '· stressé', sStress.toFixed(2));
ok(sStress > sNone, 'l’humeur « stressé » fait remonter les activités adaptées');

console.log('errors', errors.slice(0, 20));
if (errors.length) process.exit(1);
