// 19 : avec un parcours suivi, le moteur (v1 et v2) remonte ses activités ; sans parcours, rien ne change.
// usage : npx vite-node tools/tests/parcours.mjs
let store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }, key: (i) => Object.keys(store)[i], get length() { return Object.keys(store).length; } };
const life = await import('../../src/life.js');
const pc = await import('../../src/parcours.js');
const errors = [];
const reset = () => { store = {}; localStorage.setItem('lagom-stats', '"no"'); };
for (const engine of ['v1', 'v2']) {
  reset();
  const profile = { ...life.DEFAULT_PROFILE, done: true, langs: ['sv', 'ru'], engine };
  const args = { profile, place: 'maison', energy: 2, avail: 30, count: 30, hour: 10 };
  const rankOf = (l, f) => { const i = l.findIndex(f); return i < 0 ? 99 : i; };
  const ru = (a) => a.dom === 'langue' && a.action?.code === 'ru';
  const before = life.suggest(args); const r0 = rankOf(before, ru);
  if (before.some((a) => a.parcours)) errors.push(engine + ': parcours marqué sans parcours suivi');
  pc.follow('ru-story');
  const after = life.suggest(args); const r1 = rankOf(after, ru);
  console.log(engine, 'rang du russe', r0, '→', r1);
  if (!(r1 <= r0)) errors.push(`${engine}: le russe ne monte pas (${r0} → ${r1})`);
  if (engine === 'v2' && !after.some((a) => a.parcours === 'ru-story')) errors.push('v2: activité non marquée ru-story');
  // au plus 2
  pc.follow('sv-conv'); const r = pc.follow('pompes');
  if (r.ok || pc.activeParcours().length !== 2) errors.push(engine + ': plus de 2 parcours suivis');
  // épaule suivie : la routine épaule entre au catalogue même sans zone sensible
  pc.unfollow('sv-conv'); pc.follow('epaule');
  if (!life.catalog(profile).some((a) => a.id === 'c:epaule')) errors.push(engine + ': routine épaule absente');
  if ((localStorage.getItem('lagom-events') || '').includes('parcours')) errors.push(engine + ': parcours dans lagom-events');
}
console.log('errors', errors);
if (errors.length) process.exit(1);
