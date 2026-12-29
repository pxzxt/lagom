// Moteur « niveau supérieur » (night/MOTEUR-V2.md §10, tâche 1b2) : ce qui s'ajoute à la v2.
// Fonctions pures, tout sur l'appareil. Cadre JITAI (interventions adaptatives « juste à temps ») :
// moments de décision, contexte, options, règles, résultat immédiat et à long terme.
import { normalize, partOf } from './index.js';

const DAY = 864e5, HALF = 21;
const decay = (now, t) => Math.pow(0.5, (now - t) / DAY / HALF);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const dayKey = (t) => { const d = new Date(t); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };

// 1. moment de l'envie : ouvertures par heure × (semaine | week-end), noyau gaussien de 1 h, oubli de 21 jours
export function hourModel(events, now = Date.now()) {
  const m = { wk: new Array(24).fill(0), we: new Array(24).fill(0) };
  let last = 0;
  for (const e of [...(events || [])].sort((x, y) => (x?.t || 0) - (y?.t || 0))) { // dans l'ordre du temps, même si l'export a été trié autrement
    if (!e?.t || e.t > now || !/^(show|shown|open|start|urge)$/.test(e.type)) continue;
    if (e.t - last < 10 * 6e4) continue; // une ouverture = des événements à moins de 10 min d'écart
    last = e.t;
    const d = new Date(e.t), h = d.getHours() + d.getMinutes() / 60, row = d.getDay() % 6 === 0 ? m.we : m.wk, w = decay(now, e.t);
    for (let k = 0; k < 24; k++) { const dh = Math.min(Math.abs(k + 0.5 - h), 24 - Math.abs(k + 0.5 - h)); row[k] += w * Math.exp(-(dh * dh) / 2); }
  }
  return m;
}
// les 2 pics de la journée (au moins 3 h d'écart) ; null s'il n'y a pas assez d'ouvertures
export function peaks(model, weekend = false) {
  const row = weekend ? model.we : model.wk; const tot = row.reduce((a, b) => a + b, 0);
  if (tot < 5) return [];
  const idx = row.map((v, h) => [h, v]).sort((a, b) => b[1] - a[1]);
  const out = [];
  for (const [h, v] of idx) { if (out.length >= 2) break; if (out.every((p) => Math.min(Math.abs(p.h - h), 24 - Math.abs(p.h - h)) >= 3)) out.push({ h, share: v / tot }); }
  return out;
}
// le seul rappel du jour : 10 minutes avant le premier pic (en minutes depuis minuit)
export const reminderAt = (pk) => (pk.length ? ((pk[0].h * 60 - 10) + 1440) % 1440 : null);

// 2. micro-randomisation sur soi : à 10 % des moments, une variante tirée au hasard ; effet = différence de moyennes ± IC 95 %
export function mrtDraw(random, p = 0.1) { if (random() >= p) return null; return random() < 0.5 ? 'a' : 'b'; }
export function mrtEffect(rows) { // rows : [{ arm: 'a'|'b', y: 0..1 }]
  const g = { a: [], b: [] }; for (const r of rows || []) if (g[r.arm]) g[r.arm].push(r.y);
  const st = (x) => { const n = x.length, m = n ? x.reduce((s, v) => s + v, 0) / n : 0; const v = n > 1 ? x.reduce((s, y) => s + (y - m) ** 2, 0) / (n - 1) : 0.25; return { n, m, v }; };
  const A = st(g.a), B = st(g.b);
  if (A.n < 5 || B.n < 5) return { enough: false, nA: A.n, nB: B.n };
  const d = A.m - B.m, se = Math.sqrt(A.v / A.n + B.v / B.n);
  return { enough: true, nA: A.n, nB: B.n, diff: d, lo: d - 1.96 * se, hi: d + 1.96 * se };
}

// expérience en continu (tâche 1b2) : « court ou long ? ». Bras a = activités courtes (≤ 10 min) mises en avant,
// bras b = activités plus longues (≥ 15 min). Le bras est noté dans l'événement « show » (act.mrt = 'court:a' | 'court:b').
// Résultat y = l'activité montrée a été commencée dans les 3 heures (1) ou non (0).
export const MRT_KEY = 'court';
export function mrtRows(events, key = MRT_KEY) {
  const starts = []; for (const e of events || []) if (e && e.type === 'start') starts.push(e);
  const rows = [];
  for (const e of events || []) {
    const m = e?.act?.mrt; if (e?.type !== 'show' || typeof m !== 'string' || !m.startsWith(key + ':')) continue;
    const id = e.act.id ?? e.id; const arm = m.slice(key.length + 1);
    rows.push({ arm, y: starts.some((s) => (s.act?.id ?? s.id) === id && s.t >= e.t && s.t - e.t < 3 * 3600e3) ? 1 : 0 });
  }
  return rows;
}
const isShort = (a) => (a.min || 0) <= 10, isLong = (a) => (a.min || 0) >= 15;
// poids pour cette personne : seulement si l'intervalle à 95 % exclut zéro ; bonus borné (±25 %)
export function mrtWeight(eff) {
  if (!eff?.enough || (eff.lo <= 0 && eff.hi >= 0)) return 0;
  return clamp(eff.diff, -0.25, 0.25);
}

// 3. règle des 85 % : format plus dur au-dessus de 92 % de réussite sur les 20 derniers, plus facile sous 75 %
export function difficulty(results) { // results : booléens, du plus ancien au plus récent
  const r = (results || []).slice(-20); if (r.length < 8) return { level: 'normal', rate: null };
  const rate = r.filter(Boolean).length / r.length;
  return { level: rate > 0.92 ? 'plus-dur' : rate < 0.75 ? 'plus-facile' : 'normal', rate };
}

// niveau pour une langue ou un module : réponses de lagom-events-fine dont act.id commence par `prefix`
// (ex. « lang:sv: », « know:networking: ») ; les reprises après une erreur ne comptent pas
export function levelFor(fine, prefix) {
  const r = []; for (const e of fine || []) { const id = e?.act?.id ?? e?.id; if (typeof id === 'string' && id.startsWith(prefix) && typeof e?.out?.ok === 'boolean' && !e.out.retry) r.push(e.out.ok); }
  return difficulty(r);
}

// le reste lit les événements normalisés
export function learn2(events, now = Date.now()) {
  const ev = []; for (const e of events || []) { const n = normalize(e); if (n && n.t <= now) ev.push(n); }
  const L = { chain: {}, chainFrom: {}, sat: { early: { n: 0, s: 0 }, late: { n: 0, s: 0 } }, lt: {}, n: 0 };
  L.mrt = mrtEffect(mrtRows(events)); L.mrtW = mrtWeight(L.mrt);
  // enchaînements : « fini » puis « commencé » dans les 90 minutes
  let lastDone = null; const perDay = {}; const doneDays = {}; const feelByDay = {};
  for (const e of ev) {
    if (e.k === 'do' || e.k === 'done' || e.k === 'skip') L.n++;
    if (e.k === 'do' && lastDone && e.t - lastDone.t < 90 * 6e4 && e.t > lastDone.t) {
      const w = decay(now, e.t); const k = lastDone.dom + '>' + e.dom;
      L.chain[k] = (L.chain[k] || 0) + w; L.chainFrom[lastDone.dom] = (L.chainFrom[lastDone.dom] || 0) + w;
    }
    if (e.k === 'done') {
      lastDone = e; const dk = dayKey(e.t);
      const pd = (perDay[dk + '|' + e.dom] = (perDay[dk + '|' + e.dom] || 0) + 1);
      (doneDays[e.id] = doneDays[e.id] || new Set()).add(dk);
      e._rank = pd;
      L._lastRankById = L._lastRankById || {}; L._lastRankById[e.id + '|' + dk] = pd;
    }
    if (e.k === 'feeling') {
      const dk = dayKey(e.t); const r = L._lastRankById?.[e.id + '|' + dk] || 1;
      (r <= 2 ? L.sat.early : L.sat.late).n++; (r <= 2 ? L.sat.early : L.sat.late).s += e.val;
      (feelByDay[dk] = feelByDay[dk] || []).push(e.val);
    }
  }
  // 5. valeur à long terme : après l'avoir fait, revient-on le lendemain avec plaisir (ressenti ≥ 4, ou une activité finie sans ressenti noté) ?
  const activeDays = new Set(); for (const e of ev) if (e.k === 'done') activeDays.add(dayKey(e.t));
  const today = dayKey(now);
  for (const [id, days] of Object.entries(doneDays)) {
    let n = 0, s = 0;
    for (const d of days) {
      const next = d + 1; if (next >= today) continue; // le lendemain n'est pas encore connu
      n++; const f = feelByDay[next];
      if (activeDays.has(next) && (!f || f.some((v) => v >= 0.75))) s++;
    }
    L.lt[id] = { n, s };
  }
  // 7. satiété : baisse relative du ressenti à partir de la 3e activité du même domaine dans la journée (a priori 0,35)
  const e1 = L.sat.early, e3 = L.sat.late;
  const drop = e1.n >= 3 && e3.n >= 3 ? clamp((e1.s / e1.n - e3.s / e3.n) / Math.max(0.2, e1.s / e1.n), 0, 0.8) : null;
  L.satiety = drop == null ? 0.35 : (0.35 * 3 + drop * e3.n) / (3 + e3.n);
  delete L._lastRankById;
  return L;
}

// 6. démarrage à froid : 8 profils types tirés des réponses du profil ; valeurs de départ par domaine
export const TYPES = {
  apprenant: { langue: 1.4, savoir: 1.4, corps: 0.8, vie: 0.9 },
  sportif: { langue: 0.8, savoir: 0.8, corps: 1.6, vie: 1.0 },
  social: { langue: 1.0, savoir: 0.9, corps: 0.9, vie: 1.4 },
  zen: { langue: 0.9, savoir: 0.9, corps: 1.1, vie: 1.4 },
  organise: { langue: 0.9, savoir: 1.2, corps: 0.9, vie: 1.3 },
  curieux: { langue: 1.1, savoir: 1.5, corps: 0.8, vie: 1.0 },
  etudiant: { langue: 1.3, savoir: 1.3, corps: 0.9, vie: 0.9 },
  equilibre: { langue: 1.0, savoir: 1.0, corps: 1.0, vie: 1.0 },
};
export function typeOf(p = {}) {
  const g = new Set(p.goals || []);
  if (p.life === 'etudes') return 'etudiant';
  if (g.has('forme') && !g.has('langues') && !g.has('culture')) return 'sportif';
  if (g.has('langues') || (p.langs || []).length) return g.has('forme') ? 'equilibre' : 'apprenant';
  if (g.has('social')) return 'social';
  if (g.has('calme') || p.frein === 'stress') return 'zen';
  if (g.has('orga')) return 'organise';
  if (g.has('culture') || g.has('skills') || p.vibe === 'audace') return 'curieux';
  return 'equilibre';
}

// réglages (la simulation peut les faire varier)
// lt 1.2 retenu après la grille du 29.12.2026 (night/MOTEUR-V2-RESULTATS.md)
export const TUNE2 = { chain: 0.6, lt: 1.2, cold: 1, sat: 1 };

// multiplicateur et bonus appliqués au score v2 d'une activité
export function adjust(a, L, ctx, profile) {
  let mul = 1, add = 0; const why = [];
  // démarrage à froid : remplacé par les données réelles à partir de 10 événements
  const ty = TYPES[typeOf(profile)]; const cw = TUNE2.cold * Math.max(0, 1 - L.n / 10);
  if (ty && ty[a.dom]) mul *= 1 + cw * (ty[a.dom] - 1);
  // satiété : rendement décroissant après 2 activités du même domaine aujourd'hui
  const nDom = (ctx.doneTodayDoms || {})[a.dom] || 0;
  if (nDom >= 2) mul *= 1 / (1 + TUNE2.sat * L.satiety * (nDom - 1));
  // enchaînement appris depuis la dernière activité finie (moins de 90 min)
  const last = ctx.lastDone;
  if (last && ctx.t - last.t < 90 * 6e4) {
    const from = L.chainFrom[last.dom] || 0, k = L.chain[last.dom + '>' + a.dom] || 0;
    if (from >= 2) { const p = (k + 0.25) / (from + 1); mul *= 1 + TUNE2.chain * (p - 0.25); if (p >= 0.5 && k >= 2) why.push(`Après ${DOM_AFTER[last.dom] || 'ça'}, tu enchaînes souvent avec ça`); }
  }
  // valeur à long terme : ce qui fait revenir avec plaisir
  const lt = L.lt[a.id]; if (lt && lt.n >= 2) { const p = (lt.s + 1) / (lt.n + 2); add += TUNE2.lt * (p - 0.5); if (p >= 0.75 && lt.n >= 3) why.push('Ça te fait revenir avec plaisir le lendemain'); }
  // micro-randomisation : la variante tirée pour ce moment, puis le poids appris pour cette personne
  if (ctx.mrtArm === 'a' && isShort(a)) mul *= 1.3;
  if (ctx.mrtArm === 'b' && isLong(a)) mul *= 1.3;
  if (L.mrtW) { if (isShort(a)) mul *= 1 + L.mrtW; else if (isLong(a)) mul *= 1 - L.mrtW; }
  return { mul, add, why: why[0] || null };
}
const DOM_AFTER = { corps: 'le sport', langue: 'les langues', savoir: 'le savoir', vie: 'ça', perso: 'ta liste' };
export { partOf };
