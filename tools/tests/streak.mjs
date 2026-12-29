// test pur de la série : on simule loadEvents via localStorage factice
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }, key: (i) => Object.keys(store)[i], get length() { return Object.keys(store).length; } };
const L = await import('../../src/life.js');
const day = (n) => L.addDays(L.today(), -n);
const set = (offs) => store['lagom-events'] = JSON.stringify(offs.map((o) => ({ t: new Date(day(o) + 'T12:00:00').getTime(), type: 'do', dom: 'savoir' })));
const cases = [
  ['5 jours de suite dont aujourd\'hui', [0,1,2,3,4], 5],
  ['aujourd\'hui pas encore fait', [1,2,3], 3],
  ['un trou pardonné', [0,1,3,4], 4],
  ['deux trous consécutifs', [0,3,4], 1],
  ['hier manqué, pause', [2,3,4], 3],
  ['rien', [], 0],
];
let bad = 0;
for (const [name, offs, want] of cases) { set(offs); const got = L.streakInfo(); const ok = got.n === want; if (!ok) bad++; console.log(ok ? 'ok ' : 'KO ', name, '→', got.n, want, got.paused ? '(pause)' : ''); }
console.log('errors', bad ? [`${bad} cas faux`] : []);
