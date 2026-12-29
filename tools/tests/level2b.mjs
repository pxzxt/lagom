// Tests de la fin de la tâche 1b2 : micro-randomisation branchée, règle des 85 % par langue ou module.
// node tools/tests/level2b.mjs
import { mrtRows, mrtWeight, mrtEffect, levelFor, learn2, adjust, MRT_KEY } from '../../src/engine2/level2.js';
const errors = []; const ok = (c, m) => { if (!c) errors.push(m); };
const H = 3600e3, t0 = new Date(2027, 0, 10, 9).getTime();

// 1. lignes de l'expérience : y = 1 si l'activité montrée est commencée dans les 3 heures
const ev = [];
for (let i = 0; i < 12; i++) {
  const t = t0 + i * 24 * H, arm = i % 2 ? 'a' : 'b', id = 'x' + i;
  ev.push({ t, type: 'show', act: { id, mrt: MRT_KEY + ':' + arm } });
  if (arm === 'a') ev.push({ t: t + 10 * 6e4, type: 'start', act: { id } }); // court : toujours commencé
  else if (i % 4 === 0) ev.push({ t: t + 5 * H, type: 'start', act: { id } }); // trop tard : ne compte pas
}
ev.push({ t: t0, type: 'show', act: { id: 'z' } }); // sans variante : ignoré
const rows = mrtRows(ev);
ok(rows.length === 12, 'lignes : ' + rows.length);
ok(rows.filter((r) => r.arm === 'a').every((r) => r.y === 1) && rows.filter((r) => r.arm === 'b').every((r) => r.y === 0), 'résultats des bras');
const eff = mrtEffect(rows);
ok(eff.enough && eff.diff === 1, 'effet net : ' + JSON.stringify(eff));
ok(mrtWeight(eff) === 0.25, 'poids borné à 0,25 : ' + mrtWeight(eff));
ok(mrtWeight({ enough: true, diff: 0.1, lo: -0.05, hi: 0.25 }) === 0, 'pas de poids si l’intervalle contient 0');
ok(mrtWeight({ enough: false }) === 0, 'pas de poids sans données');

// 2. le poids appris et la variante du moment changent bien le score
const L = learn2(ev, t0 + 20 * 24 * H);
ok(L.mrtW === 0.25, 'learn2 garde le poids : ' + L.mrtW);
const prof = { goals: ['calme'] };
const ctx = { t: t0 + 20 * 24 * H, doneTodayDoms: {}, lastDone: null };
const short = { id: 's', dom: 'vie', min: 5 }, long = { id: 'l', dom: 'vie', min: 20 };
ok(adjust(short, L, ctx, prof).mul > adjust(long, L, ctx, prof).mul, 'le court passe devant pour cette personne');
const L0 = learn2([], ctx.t);
ok(adjust(long, L0, { ...ctx, mrtArm: 'b' }, prof).mul > adjust(long, L0, ctx, prof).mul, 'bras b : le long mis en avant');
ok(adjust(short, L0, { ...ctx, mrtArm: 'a' }, prof).mul > adjust(short, L0, ctx, prof).mul, 'bras a : le court mis en avant');
ok(adjust(short, L0, { ...ctx, mrtArm: 'b' }, prof).mul === adjust(short, L0, ctx, prof).mul, 'bras b ne touche pas le court');

// 3. règle des 85 % : par langue ou par module, sans les reprises
const ans = (id, ok_, retry) => ({ t: 1, type: 'answer', act: { id }, out: { ok: ok_, retry } });
const sv = [...Array(20)].map((_, i) => ans('lang:sv:ord' + i, true));
const ru = [...Array(20)].map((_, i) => ans('lang:ru:slovo' + i, i % 2 === 0));
ok(levelFor([...sv, ...ru], 'lang:sv:').level === 'plus-dur', 'suédois 100 % : plus dur');
ok(levelFor([...sv, ...ru], 'lang:ru:').level === 'plus-facile', 'russe 50 % : plus facile');
ok(levelFor([...sv.slice(0, 5)], 'lang:sv:').level === 'normal', 'moins de 8 réponses : normal');
const mix = [...Array(20)].map((_, i) => ans('know:pensee:c' + i, i % 7 !== 0));
ok(levelFor(mix, 'know:pensee:').level === 'normal', '85 % : normal (' + levelFor(mix, 'know:pensee:').rate + ')');
ok(levelFor([...Array(20)].map(() => ans('know:pensee:c', false, true)), 'know:pensee:').rate === null, 'reprises ignorées');

console.log('errors', errors);
if (errors.length) process.exit(1);
