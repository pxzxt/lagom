// Tests du niveau supérieur (src/engine2/level2.js) : node tools/tests/engine3.mjs
import { hourModel, peaks, reminderAt, mrtDraw, mrtEffect, difficulty, learn2, adjust, typeOf } from '../../src/engine2/level2.js';
import { rng, rank } from '../../src/engine2/index.js';
const errors = []; const ok = (c, m) => { if (!c) errors.push(m); };
const T = (d, h, m = 0) => new Date(2027, 0, d, h, m).getTime(); // 4 janv. 2027 = lundi
const now = T(29, 23);

// 1. pics d'envie : ouvertures en semaine vers 8 h et 21 h
const ev = []; for (let d = 4; d <= 29; d++) if (new Date(2027, 0, d).getDay() % 6) { ev.push({ t: T(d, 8, 10), type: 'show' }, { t: T(d, 21, 5), type: 'show' }, { t: T(d, 14, 30), type: d % 3 ? 'x' : 'show' }); }
const pk = peaks(hourModel(ev, now));
ok(pk.length === 2 && pk.map((p) => p.h).sort((a, b) => a - b).join() === '8,21', 'pics 8 h et 21 h : ' + JSON.stringify(pk));
ok([8 * 60 - 10, 21 * 60 - 10].includes(reminderAt(pk)), 'rappel 10 min avant le pic : ' + reminderAt(pk));
ok(peaks(hourModel([{ t: now - 1000, type: 'show' }], now)).length === 0, 'pas de pic sans données');

// 2. micro-randomisation : ~10 % des moments, effet avec intervalle
const R = rng(3); let n = 0; for (let i = 0; i < 5000; i++) if (mrtDraw(R)) n++; ok(Math.abs(n / 5000 - 0.1) < 0.015, 'mrt 10 % : ' + n / 5000);
const eff = mrtEffect([...Array(40)].map((_, i) => ({ arm: i % 2 ? 'a' : 'b', y: i % 2 ? 1 : 0 })));
ok(eff.enough && eff.diff === 1, 'effet calculé');
ok(!mrtEffect([{ arm: 'a', y: 1 }]).enough, 'pas assez de données');

// 3. règle des 85 %
ok(difficulty(Array(20).fill(true)).level === 'plus-dur', '100 % -> plus dur');
ok(difficulty([...Array(14).fill(true), ...Array(6).fill(false)]).level === 'plus-facile', '70 % -> plus facile');
ok(difficulty([...Array(17).fill(true), ...Array(3).fill(false)]).level === 'normal', '85 % -> normal');

// 4. enchaînements, valeur à long terme, satiété
const e2 = [];
for (let d = 10; d <= 28; d++) {
  e2.push({ t: T(d, 18), type: 'start', id: 'c:sm10', dom: 'corps' }, { t: T(d, 18, 15), type: 'do', id: 'c:sm10', dom: 'corps' }, { t: T(d, 18, 30), type: 'start', id: 'v:lire', dom: 'vie' }, { t: T(d, 18, 50), type: 'do', id: 'v:lire', dom: 'vie' }, { t: T(d, 18, 51), type: 'feeling', id: 'v:lire', dom: 'vie', feeling: 5 });
}
const L = learn2(e2, now);
ok(L.chain['corps>vie'] > 5, 'enchaînement corps -> vie appris');
ok(L.lt['v:lire'].n >= 10 && L.lt['v:lire'].s === L.lt['v:lire'].n, 'retour le lendemain appris');
const ctx = { t: T(29, 18, 20), lastDone: { t: T(29, 18, 15), dom: 'corps' }, doneTodayDoms: { corps: 1 } };
const lire = adjust({ id: 'v:lire', dom: 'vie' }, L, ctx, {}), lang = adjust({ id: 'l:new:sv', dom: 'langue' }, L, ctx, {});
ok(lire.mul > lang.mul, 'après le sport : la lecture monte');
ok(/enchaînes/.test(lire.why || ''), 'raison enchaînement : ' + lire.why);
const sat = adjust({ id: 'c:x', dom: 'corps' }, L, { ...ctx, lastDone: null, doneTodayDoms: { corps: 3 } }, {});
ok(sat.mul < 0.8, 'satiété après 3 activités du même domaine : ' + sat.mul);

// 5. démarrage à froid
ok(typeOf({ goals: ['forme'] }) === 'sportif' && typeOf({ life: 'etudes' }) === 'etudiant' && typeOf({}) === 'equilibre', 'profils types');
const cold = adjust({ id: 'c:sm10', dom: 'corps' }, learn2([], now), { t: now }, { goals: ['forme'] });
ok(cold.mul > 1.4, 'sportif sans données : le corps d’abord');
const warm = adjust({ id: 'c:sm10', dom: 'corps' }, L, { t: now }, { goals: ['forme'] });
ok(Math.abs(warm.mul - 1) < 1e-9 || warm.mul !== cold.mul, 'a priori remplacé après 10 événements');

// 6. branché dans rank : l'enchaînement change le classement et l'explique
const C = [{ id: 'v:lire', title: 'Lire', min: 20, dom: 'vie', energy: 1, screen: false }, { id: 'l:new:sv', title: 'Mots', min: 8, dom: 'langue', energy: 1, screen: true }, { id: 'k:new:culture', title: 'Culture', min: 6, dom: 'savoir', energy: 1, screen: true }];
const r = rank(C, e2, { t: T(29, 18, 20), part: 'soir', place: 'maison', energy: 2, free_min: 30, goals: [] }, { random: rng(5), adjust: (a, c) => adjust(a, L, c, {}) });
ok(r[0].id === 'v:lire', 'lecture en tête après le sport : ' + r.map((a) => a.id));
console.log('errors', JSON.stringify(errors));
process.exit(errors.length ? 1 : 0);
