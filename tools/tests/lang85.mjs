// Règle des 85 % dans une vraie série de suédois (src/engine.js, buildRound) : node tools/tests/lang85.mjs
// 30 mots déjà appris et dus ; on compare les types de révision selon la réussite récente (lagom-events-fine).
import { rolldown } from 'rolldown';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] };
globalThis.window = globalThis;
const b = await rolldown({ input: root + 'src/engine.js', platform: 'node', logLevel: 'silent' });
const out = '/tmp/lagom-sim/eng/engine.mjs'; await b.write({ dir: '/tmp/lagom-sim/eng', entryFileNames: 'engine.mjs', format: 'esm' });
const E = await import(out);
await E.loadContent('sv');
const errors = []; const ok = (c, m) => { if (!c) errors.push(m); };
const ids = Object.keys(E.words).slice(0, 30);
function state() {
  const s = E.emptyState(); s.settings.name = 'T';
  ids.forEach((id, i) => { s.introduced.push(id); s.cards[id] = { due: new Date(Date.now() - 864e5), stability: 3 + (i % 5), difficulty: 5, reps: 1 + (i % 6), lapses: 0, state: 2, elapsed_days: 3, scheduled_days: 3, last_review: new Date(Date.now() - 4 * 864e5) }; });
  return s;
}
const seed = (okv) => { store['lagom-events-fine'] = JSON.stringify([...Array(20)].map((_, i) => ({ t: i, type: 'answer', act: { id: 'lang:sv:w' + i }, out: { ok: okv } }))); };
const types = (lvl) => {
  if (lvl === 'normal') delete store['lagom-events-fine']; else seed(lvl === 'plus-dur');
  ok(E.langLevel() === lvl, 'niveau ' + lvl + ' lu : ' + E.langLevel());
  const c = {}; for (let r = 0; r < 4; r++) for (const it of E.buildRound(state(), { extra: 0 }).items) if (ids.includes(it.w) && it.type !== 'intro') c[it.type] = (c[it.type] || 0) + 1;
  return c;
};
const N = types('normal'), D = types('plus-dur'), F = types('plus-facile');
console.log('normal', N, '\nplus-dur', D, '\nplus-facile', F);
const rec = (c) => (c.meaning || 0) + (c.picture || 0);
ok(rec(N) > 0, 'en normal, il y a des révisions de reconnaissance');
ok(rec(D) < rec(N) && (D.write || 0) > (N.write || 0), 'plus dur : moins de choix multiples, plus de rappels écrits');
ok((F.write || 0) + (F.translate || 0) + (F.order || 0) < (N.write || 0) + (N.translate || 0) + (N.order || 0) && rec(F) > rec(N), 'plus facile : plus de choix multiples');
console.log('errors', errors);
if (errors.length) process.exit(1);
