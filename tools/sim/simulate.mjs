// Simulation obligatoire avant de brancher le moteur v2 (night/MOTEUR-V2.md, étape 8).
// 200 utilisateurs synthétiques × 30 jours, préférences cachées ; on compare le vrai suggest() v1 et la v2.
// Usage : node tools/sim/simulate.mjs [utilisateurs=200] [jours=30] [--write]
import { bundleLife } from './bundle.mjs';
import { writeFileSync } from 'node:fs';

const N_USERS = +process.argv[2] || 200, DAYS = +process.argv[3] || 30, WRITE = process.argv.includes('--write');
// seuil d'envie : calibré pour qu'environ un tiers des ouvertures mènent à une activité (une app qu'on ouvre souvent sans rien faire)
const BAR = +(process.env.SIM_BAR || 2.5);
// --v4 : les propositions montrées portent leur contexte, comme dans l'app (shell.jsx : place, energy, free_min ; humeur jointe sur l'appareil)
const SHOWCTX = process.argv.includes('--v4');

// ---------- horloge et stockage simulés ----------
const RealDate = Date; let NOW = new RealDate(2027, 0, 4, 8, 0).getTime();
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } };
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
const L = await import(await bundleLife());

// ---------- aléatoire reproductible ----------
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const normal = (r) => Math.sqrt(-2 * Math.log(r() || 1e-12)) * Math.cos(2 * Math.PI * r());
const pickW = (r, items) => { const tot = items.reduce((a, [, w]) => a + w, 0); let x = r() * tot; for (const [v, w] of items) { if ((x -= w) <= 0) return v; } return items[items.length - 1][0]; };
const sig = (x) => 1 / (1 + Math.exp(-x));
const PARTS = ['matin', 'midi', 'aprem', 'soir', 'nuit'], MOODS = ['calme', 'stresse', 'joyeux', 'ennuye', 'triste', 'motive'];
const partOf = (h) => (h < 11 ? 'matin' : h < 14 ? 'midi' : h < 18 ? 'aprem' : h < 21 ? 'soir' : 'nuit');
const DOMS = ['langue', 'savoir', 'corps', 'vie', 'perso'];
// ce que « tout le monde croit » sur l'humeur ; chaque utilisateur n'y adhère qu'en partie (sensibilité cachée)
const COMMON = { stresse: /respire|c:soir|c:nuque|c:souplesse|v:marche|v:air/, triste: /v:appel|v:message|v:marche|v:air/, ennuye: /^k:new|^l:new/, motive: /^c:sm|^c:salle|^c:maison|^l:new/, calme: /^k:|v:lire|^l:story/, joyeux: /v:appel|v:cuisine|v:journal|v:musique/ };

function makeUser(u) {
  const r = rng(1000 + u * 7919);
  const aff = Object.fromEntries(DOMS.map((d) => [d, normal(r)]));
  const partAff = Object.fromEntries(DOMS.map((d) => [d, Object.fromEntries(PARTS.map((p) => [p, 0.6 * normal(r)]))]));
  const moodDom = Object.fromEntries(MOODS.map((m) => [m, Object.fromEntries(DOMS.map((d) => [d, 0.5 * normal(r)]))]));
  const moodSens = r();
  const act = {}; const actAff = (id) => (act[id] ??= 0.8 * normal(rng(u * 31 + [...id].reduce((h, c) => h * 33 + c.charCodeAt(0), 5381))));
  const goalsBy = [['culture', aff.savoir], ['forme', aff.corps], ['langues', aff.langue], ['social', aff.vie], ['orga', aff.vie], ['skills', aff.savoir], ['calme', aff.vie]].sort((a, b) => b[1] - a[1]);
  const goals = goalsBy.slice(0, 2).map((g) => g[0]);
  const profile = { ...L.DEFAULT_PROFILE, name: 'Sim', done: true, goals, langs: r() < 0.6 ? ['sv'] : [], material: r() < 0.3 ? ['salle'] : [], likes: r() < 0.5 ? ['lecture', 'dehors'] : ['musique'], zones: [] };
  const fatigueK = 0.5 + r();
  const peak = PARTS[Math.floor(r() * PARTS.length)];
  // envies à heures fixes cachées (2 pics) et lassitude cachée par domaine (tâche 1b2)
  const peakH = [8 + Math.floor(r() * 5), 17 + Math.floor(r() * 6)];
  const lassK = 0.2 + 0.8 * r();
  // contextes, identiques pour les deux moteurs
  const days = [];
  for (let d = 0; d < DAYS; d++) {
    const n = 3 + Math.floor(r() * 6), opens = [];
    for (let i = 0; i < n; i++) {
      let h = 7 + Math.floor(r() * 16); let atPeak = false; if (r() < 0.35) { h = peakH[Math.floor(r() * 2)]; atPeak = true; }
      opens.push({ atPeak, h, m: Math.floor(r() * 60), place: pickW(r, [['maison', 5], ['bureau', 2], ['transports', 1.5], ['dehors', 1], ['salle', profile.material.includes('salle') ? 1 : 0.01]]), energy: 1 + Math.floor(r() * 3), mood: MOODS[Math.floor(r() * 6)], avail: [5, 10, 15, 30, 60][Math.floor(r() * 5)], u: [r(), r(), r(), r(), r(), r()] });
    }
    opens.sort((a, b) => a.h * 60 + a.m - (b.h * 60 + b.m));
    days.push(opens);
  }
  const util = (a, o, minutesToday, domToday = {}) => (o.atPeak ? 0.4 : 0) - lassK * Math.max(0, (domToday[a.dom] || 0) - 1) + aff[a.dom] + actAff(a.id) + partAff[a.dom][partOf(o.h)] + moodDom[o.mood][a.dom] + (COMMON[o.mood]?.test(a.id) ? 0.9 * moodSens : 0) - (a.screen && minutesToday > 30 ? fatigueK : 0);
  return { profile, days, util };
}

function feasible(profile, o, doneToday) {
  return L.catalog(profile).filter((a) => !doneToday.has(a.id) && a.min <= o.avail && a.places.includes(o.place) && a.energy <= o.energy);
}

function run(engine) {
  const tot = { opens: 0, acc: 0, feel: 0, nFeel: 0, regret: 0, ids: 0, doms: 0, accLate: 0, opensLate: 0, opensPeak: 0, accPeak: 0, feelLate: 0, nFeelLate: 0 };
  for (let u = 0; u < N_USERS; u++) {
    store.clear();
    const U = makeUser(u); const profile = { ...U.profile, engine };
    localStorage.setItem('lagom-profile', JSON.stringify(profile));
    const ids = new Set(), doms = new Set();
    const ev = [];
    const push = (e) => { ev.push(e); localStorage.setItem('lagom-events', JSON.stringify(ev.slice(-3000))); };
    for (let d = 0; d < DAYS; d++) {
      let minutesToday = 0; const doneToday = new Set(); const domToday = {};
      for (const o of U.days[d]) {
        NOW = new RealDate(2027, 0, 4 + d, o.h, o.m).getTime();
        const list = L.suggest({ profile, place: o.place, energy: o.energy, avail: o.avail, hour: o.h, mood: o.mood });
        tot.opens++; if (d >= DAYS - 7) tot.opensLate++; if (o.atPeak) tot.opensPeak++;
        const all = feasible(profile, o, doneToday);
        const p = (a) => sig(U.util(a, o, minutesToday, domToday) - BAR);
        const best = Math.max(0, ...all.map(p));
        const ps = list.map((a, i) => p(a) * [1, 0.85, 0.7][i]);
        tot.regret += best - Math.max(0, ...list.map(p));
        for (const a of list) push(SHOWCTX ? { t: NOW, type: 'show', id: a.id, dom: a.dom, place: o.place, energy: o.energy, free_min: o.avail, mood: o.mood } : { t: NOW, type: 'show', id: a.id, dom: a.dom });
        const pNone = ps.reduce((x, q) => x * (1 - q), 1);
        if (o.u[0] < 1 - pNone) {
          let x = o.u[1] * ps.reduce((s, q) => s + q, 0), i = 0; while (i < ps.length - 1 && (x -= ps[i]) > 0) i++;
          const a = list[i]; tot.acc++; if (d >= DAYS - 7) tot.accLate++; if (o.atPeak) tot.accPeak++;
          const ctx = { place: o.place, energy: o.energy, mood: o.mood };
          push({ t: NOW, type: 'start', id: a.id, dom: a.dom, min: a.min, ...ctx });
          NOW += a.min * 6e4;
          if (o.u[2] < 0.85) {
            push({ t: NOW, type: 'do', id: a.id, dom: a.dom, min: a.min, ...ctx }); doneToday.add(a.id); ids.add(a.id); doms.add(a.dom);
            if (a.screen) minutesToday += a.min;
            domToday[a.dom] = (domToday[a.dom] || 0) + 1;
            const f = Math.max(1, Math.min(5, Math.round(3 + 1.5 * Math.tanh(0.8 * U.util(a, o, minutesToday, domToday)) + 0.7 * normal(rng(Math.floor(o.u[3] * 1e9))))));
            tot.feel += f; tot.nFeel++; if (d >= DAYS - 7) { tot.feelLate += f; tot.nFeelLate++; }
            if (o.u[4] < 0.6) push({ t: NOW, type: 'feeling', id: a.id, dom: a.dom, feeling: f, mood: o.mood });
          } else push({ t: NOW, type: 'stop', id: a.id, dom: a.dom });
          const others = list.filter((b) => b !== a); if (others.length && o.u[5] < 0.25) push({ t: NOW, type: 'skip', id: others[0].id, dom: others[0].dom, place: o.place, energy: o.energy });
        } else if (list.length && o.u[5] < 0.25) push({ t: NOW, type: 'skip', id: list[0].id, dom: list[0].dom, place: o.place, energy: o.energy });
      }
    }
    tot.ids += ids.size; tot.doms += doms.size;
  }
  return { acceptation: tot.acc / tot.opens, acceptation_7_derniers_jours: tot.accLate / tot.opensLate, ressenti: tot.feel / tot.nFeel, ressenti_7_derniers_jours: tot.feelLate / tot.nFeelLate, acceptation_aux_pics: tot.accPeak / tot.opensPeak, activites_differentes: tot.ids / N_USERS, domaines_differents: tot.doms / N_USERS, regret: tot.regret / tot.opens };
}

const t0 = RealDate.now();
if (process.env.SIM_TUNE) Object.assign(L.ENGINE2_TUNE, JSON.parse(process.env.SIM_TUNE));
if (process.argv.includes('--grid')) {
  // recherche simple sur grille des réglages de la v2 (étape 8 : « sinon, ajuster les poids »)
  const v1 = run(undefined); console.log('v1', JSON.stringify(v1));
  const base = { ...L.ENGINE2_TUNE };
  for (const alpha of [2, 4]) for (const rep of [0.2, 0.8]) for (const fill of [0, 0.3]) for (const humeur of [0.8, 1.6]) {
    Object.assign(L.ENGINE2_TUNE, base, { alpha, rep, fill, w: { but: 1.0, du: 1.2, transfert: 0.6, seance: 1.0, humeur } });
    const v2 = run('v2'); console.log(JSON.stringify({ alpha, rep, fill, humeur, gain: +(v2.acceptation / v1.acceptation - 1).toFixed(3), ressenti: +v2.ressenti.toFixed(3), domaines: v2.domaines_differents, regret: +v2.regret.toFixed(3) }));
  }
  process.exit(0);
}
if (process.argv.includes('--v3')) {
  // tâche 1b2 : le niveau supérieur doit battre la v2 à l'acceptation aux pics et au ressenti à 30 jours
  if (process.env.SIM_TUNE3) Object.assign(L.ENGINE3_TUNE, JSON.parse(process.env.SIM_TUNE3));
  const v2 = run('v2'), v3 = run('v3');
  const ok3 = v3.acceptation_aux_pics > v2.acceptation_aux_pics && v3.ressenti_7_derniers_jours >= v2.ressenti_7_derniers_jours;
  const res3 = { utilisateurs: N_USERS, jours: DAYS, v2, v3, v3_bat_v2: ok3, secondes: (RealDate.now() - t0) / 1000 };
  console.log(JSON.stringify(res3, null, 2));
  if (WRITE) writeFileSync(new URL('./last-result-v3.json', import.meta.url), JSON.stringify(res3, null, 2) + '\n');
  process.exit(0);
}
if (process.argv.includes('--v4')) {
  // tâche 1b3 : le bandit contextuel bayésien contre la v2 et le niveau supérieur (v3), mêmes utilisateurs
  if (process.env.SIM_TUNE4) Object.assign(L.ENGINE4_TUNE, JSON.parse(process.env.SIM_TUNE4));
  const only = process.env.SIM_ONLY4; // réglage rapide : ne lancer que la v4
  const v2 = only ? null : run('v2'), v3 = only ? null : run('v3'), v4 = run('v4');
  const keys = ['acceptation', 'acceptation_7_derniers_jours', 'ressenti_7_derniers_jours', 'acceptation_aux_pics'];
  const ok4 = !only && keys.every((k) => v4[k] >= Math.max(v2[k], v3[k])) && v4.domaines_differents >= Math.min(v2.domaines_differents, v3.domaines_differents);
  const res4 = { utilisateurs: N_USERS, jours: DAYS, reglages_v4: L.ENGINE4_TUNE, v2, v3, v4, v4_bat_v2_et_v3: ok4, secondes: (RealDate.now() - t0) / 1000 };
  console.log(JSON.stringify(res4, null, 2));
  if (WRITE) writeFileSync(new URL('./last-result-v4.json', import.meta.url), JSON.stringify(res4, null, 2) + '\n');
  process.exit(0);
}
const v1 = run(undefined), v2 = run('v2');
const ok = v2.acceptation >= v1.acceptation * 1.2 && v2.ressenti >= v1.ressenti && v2.domaines_differents >= v1.domaines_differents;
const res = { utilisateurs: N_USERS, jours: DAYS, v1, v2, gain_acceptation: v2.acceptation / v1.acceptation - 1, brancher_v2: ok, secondes: (RealDate.now() - t0) / 1000 };
console.log(JSON.stringify(res, null, 2));
if (WRITE) writeFileSync(new URL('./last-result.json', import.meta.url), JSON.stringify(res, null, 2) + '\n');
