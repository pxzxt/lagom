// Tâche 15 : banque de répliques du guide (src/guide.js). usage : npx vite-node tools/tests/guide.mjs
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const G = await import('../../src/guide.js');
const errors = [];
const all = Object.values(G.LINES).flat();
if (all.length < 80) errors.push(`seulement ${all.length} répliques`);
if (new Set(all).size !== all.length) errors.push('répliques en double');
for (const s of ['propose', 'matin', 'soir', 'nouveau', 'fin']) if (!(G.LINES[s]?.length >= 8)) errors.push(`situation ${s} trop courte`);
// jamais culpabilisant : pas de reproche, de manque, de honte, de comparaison
const BAD = /\b(devrais|aurais dû|dommage|honte|nul|paresse|paresseux|déçu|décevant|rat[ée]|manqu[ée]|perdu ta|ta série|les autres font|tout le monde|dernier|abandonn)/i;
for (const l of all) if (BAD.test(l)) errors.push('culpabilisant ? ' + l);
for (const l of all) if (l.length > 130) errors.push('trop long : ' + l);
for (const l of all) if (/\bvous\b|\bvotre\b/i.test(l)) errors.push('vouvoiement : ' + l);
// jamais deux fois de suite la même, même avec un tirage qui retombe toujours au même endroit
for (const s of Object.keys(G.LINES)) {
  let prev = null;
  for (let i = 0; i < 300; i++) { const l = G.say(s, i % 3 ? Math.random : () => 0); if (l === prev) { errors.push(`répétition en ${s}`); break; } prev = l; }
}
if (G.proposeSit(7) !== 'matin' || G.proposeSit(15) !== 'propose' || G.proposeSit(22) !== 'soir' || G.proposeSit(2) !== 'soir') errors.push('proposeSit');
console.log('répliques', all.length, Object.fromEntries(Object.entries(G.LINES).map(([k, v]) => [k, v.length])));
console.log('errors', errors);
if (errors.length) process.exit(1);
