// Tâche 5b : tirage stable et équilibré, une seule découverte par carte, rétention à J7 par condition.
// usage : npx vite-node tools/tests/curiosity.mjs
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }, key: (i) => Object.keys(store)[i], get length() { return Object.keys(store).length; } };
const C = await import('../../src/curiosity.js');
const errors = [];
const check = (name, ok) => { console.log(name, ok); if (!ok) errors.push(name); };
// tirage
let g = 0; for (let i = 0; i < 2000; i++) if (C.curioCond('know:culture:c' + i, 'dev1') === 'guess') g++;
check('équilibré (40-60 %)', g > 800 && g < 1200);
check('stable', C.curioCond('know:x:1', 'dev1') === C.curioCond('know:x:1', 'dev1'));
// une seule découverte
C.logCurio('know:m:a', 'guess'); C.logCurio('know:m:a', 'guess');
check('une découverte par carte', JSON.parse(store['lagom-events-fine']).filter((e) => e.type === 'curio').length === 1);
// rétention
const D = 86400000, t0 = Date.now() - 20 * D;
const ev = [
  { type: 'curio', t: t0, act: { id: 'a' }, out: { cond: 'guess' } },
  { type: 'curio', t: t0, act: { id: 'b' }, out: { cond: 'guess' } },
  { type: 'curio', t: t0, act: { id: 'c' }, out: { cond: 'plain' } },
  { type: 'curio', t: t0, act: { id: 'd' }, out: { cond: 'plain' } },
  { type: 'answer', t: t0 + 60000, act: { id: 'a' }, out: { ok: false } }, // même jour : ne compte pas
  { type: 'answer', t: t0 + 7 * D, act: { id: 'a' }, out: { ok: true } },
  { type: 'answer', t: t0 + 8 * D, act: { id: 'a' }, out: { ok: false } }, // seconde réponse après J7 : ignorée
  { type: 'answer', t: t0 + 7 * D, act: { id: 'b' }, out: { ok: true } },
  { type: 'answer', t: t0 + 9 * D, act: { id: 'c' }, out: { ok: false } },
  { type: 'answer', t: t0 + 2 * D, act: { id: 'd' }, out: { ok: true } }, // trop tôt
];
const r = C.curioRetention(ev);
console.log(JSON.stringify(r));
check('deviner : 2 sur 2', r.guess.n === 2 && r.guess.ok === 2 && r.guess.rate === 1);
check('direct : 0 sur 1', r.plain.n === 1 && r.plain.ok === 0);
check('vide', C.curioRetention([]).guess.rate === null);
console.log('errors', errors);
if (errors.length) process.exit(1);
