// Tests du Labo (src/labo.js) avec 14 jours simulés, sous Node : node tools/tests/labo.mjs
import { EXPS, newRun, condAt, weekOf, finished, measure, verdict, laboBias } from '../../src/labo.js';
const errors = [];
const ok = (c, m) => { if (!c) errors.push(m); };
const DAY = 864e5;
const exp = (id) => EXPS.find((e) => e.id === id);
// départ un lundi à 6 h (heure locale), pour placer les heures à la main
const start = new Date(2026, 0, 5, 6, 0, 0).getTime();
const at = (day, h, m = 0) => start + day * DAY + (h - 6) * 3600e3 + m * 60e3;

// ordre tiré au hasard, et alternance une semaine chacune
const r1 = newRun(exp('rev-time'), start, 0.1), r2 = newRun(exp('rev-time'), start, 0.9);
ok(r1.order.join() === 'matin,soir' && r2.order.join() === 'soir,matin', 'ordre au hasard ' + r1.order + ' / ' + r2.order);
ok(condAt(r1, at(0, 9)) === 'matin' && condAt(r1, at(6, 22)) === 'matin' && condAt(r1, at(7, 9)) === 'soir' && condAt(r1, at(13, 22)) === 'soir', 'alternance');
ok(condAt(r1, start - 1) === null && condAt(r1, at(14, 7)) === null && weekOf(r1, at(14, 7)) === null, 'hors expérience');
ok(!finished(r1, at(13, 23)) && finished(r1, at(14, 6)), 'fin à 14 jours');

// 1. réviser matin/soir : 14 jours, 6 réponses par jour à la bonne heure ; matin 5/6 justes, soir 3/6
const ev = [];
for (let d = 0; d < 14; d++) {
  const morning = d < 7;
  for (let i = 0; i < 6; i++) ev.push({ type: 'answer', t: morning ? at(d, 8, i) : at(d, 20, i), dom: 'langue', out: { ok: morning ? i < 5 : i < 3 } });
  // bruit : des réponses à la mauvaise heure ne comptent pas
  ev.push({ type: 'answer', t: morning ? at(d, 20) : at(d, 8), dom: 'langue', out: { ok: false } });
}
let v = verdict(exp('rev-time'), r1, ev, at(14, 7));
ok(v.state === 'win' && v.winner === 'matin', 'rev-time gagnant matin ' + JSON.stringify(v));
ok(v.m.matin.n === 42 && v.m.soir.n === 42 && v.m.matin.value === 83 && v.m.soir.value === 50, 'rev-time mesures ' + JSON.stringify(v.m));
// en cours : pas de verdict avant la fin
ok(verdict(exp('rev-time'), r1, ev, at(10, 12)).state === 'running', 'en cours au jour 10');
// pas assez : seulement 2 jours de données par semaine
const few = ev.filter((e) => { const d = Math.floor((e.t - start) / DAY); return d % 7 < 2; });
ok(verdict(exp('rev-time'), r1, few, at(14, 7)).state === 'few', 'pas assez de données');
// pas de différence nette : mêmes taux
const vs = verdict(exp('rev-time'), r1, ev.map((e, i) => ({ ...e, out: { ok: i % 7 < 4 } })), at(14, 7));
ok(vs.state === 'same' || vs.state === 'few', 'taux égaux : pas de gagnant ' + JSON.stringify(vs));

// 2. 5 cartes / série : semaine 1 = 3 activités finies par jour, semaine 2 = 1
const r3 = newRun(exp('feed-serie'), start, 0.1);
const ev2 = [];
for (let d = 0; d < 14; d++) for (let i = 0; i < (d < 7 ? 3 : 1); i++) ev2.push({ type: 'feed', kind: 'result', t: at(d, 12, i), out: { done: true } });
ev2.push({ type: 'skip', t: at(3, 12) }); // ne compte pas
v = verdict(exp('feed-serie'), r3, ev2, at(14, 7));
ok(v.state === 'win' && v.winner === 'feed' && v.m.feed.value === 3 && v.m.serie.value === 1 && v.m.feed.n === 7, 'feed-serie ' + JSON.stringify(v));
// au jour 9 : la 2e semaine compte 2 jours
const m9 = measure(exp('feed-serie'), r3, ev2, at(9, 6, 30));
ok(m9.feed.n === 7 && m9.serie.n === 2, 'jours écoulés ' + JSON.stringify(m9));

// 3. sport matin/soir sur le ressenti : 4 séances par semaine, matin 3/5, soir 4,5/5 ; ressentis d'autres domaines ignorés
const r4 = newRun(exp('sport-time'), start, 0.1);
const ev3 = [];
for (const d of [0, 2, 4, 6]) ev3.push({ type: 'feeling', t: at(d, 7), feeling: 3, act: { dom: 'corps' } });
for (const [d, f] of [[7, 4], [9, 5], [11, 4], [13, 5]]) ev3.push({ type: 'feeling', t: at(d, 19), feeling: f, act: { dom: 'corps' } });
ev3.push({ type: 'feeling', t: at(8, 19), feeling: 1, act: { dom: 'langue' } });
v = verdict(exp('sport-time'), r4, ev3, at(14, 7));
ok(v.state === 'win' && v.winner === 'soir' && v.m.matin.value === 3 && v.m.soir.value === 4.5 && v.m.soir.n === 4, 'sport-time ' + JSON.stringify(v));
// deux ressentis seulement par semaine : pas assez
ok(verdict(exp('sport-time'), r4, ev3.filter((e, i) => i % 2 === 0), at(14, 7)).state === 'few', 'sport-time pas assez');

// moteur : bonus pendant la semaine en cours, puis selon le gagnant
const labo = { 'rev-time': r1 };
ok(laboBias({ dom: 'langue' }, 'matin', at(2, 8), labo) > 0 && laboBias({ dom: 'langue' }, 'soir', at(2, 20), labo) === 0, 'bonus semaine matin');
ok(laboBias({ dom: 'savoir' }, 'soir', at(9, 20), labo) > 0, 'bonus semaine soir');
ok(laboBias({ dom: 'corps' }, 'matin', at(2, 8), labo) === 0, 'pas de bonus hors domaine');
ok(laboBias({ dom: 'langue' }, 'matin', at(30, 8), { 'rev-time': { ...r1, pref: 'matin' } }) > 0 && laboBias({ dom: 'langue' }, 'soir', at(30, 20), { 'rev-time': { ...r1, pref: 'matin' } }) === 0, 'bonus du gagnant');
ok(laboBias({ dom: 'langue' }, 'matin', at(30, 8), labo) === 0, 'rien après la fin sans gagnant');

console.log('errors', errors);
process.exit(errors.length ? 1 : 0);
