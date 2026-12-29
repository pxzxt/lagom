// Moteur v4 : bandit contextuel bayésien (tâche 1b3, night/MOTEUR-V2.md §11).
// Échantillonnage de Thompson contextuel linéaire, comme HeartSteps V2 :
// Liao, Greenewald, Klasnja, Murphy, « Personalized HeartSteps: A Reinforcement Learning Algorithm
// for Optimizing Physical Activity », Proc. ACM IMWUT 4(1), 2020 ;
// Tomkins, Liao, Klasnja, Murphy, « IntelligentPooling », Machine Learning 110, 2021.
// Pour chaque domaine d : r ~ N(θ_dᵀ f(s), σ²), a priori θ_d ~ N(μ₀, Σ₀) donné par le profil type ;
// mise à jour exacte (régression bayésienne), oubli 0,98 par jour ; à chaque décision on tire θ̃_d
// et on multiplie le score interne de l'activité par exp(κ · (θ̃_dᵀ f(s) − moyenne)).
// Tout est calculé sur l'appareil, à partir de lagom-events ; rien n'est envoyé.
import { TYPES, typeOf } from './level2.js';

const DAY = 864e5;
// κ 0,5 et exploration 0,3 retenus après la grille du 29.12.2026 (night/MOTEUR-V2-RESULTATS.md, section 1b3)
export const TUNE4 = { kappa: 0.5, sigma2: 0.25, tau0: 0.5, tau: 0.3, forget: 0.98, explore: 0.3, prior: 0.3 };

// ---------- caractéristiques du contexte f(s) : 16 au plus ----------
export const FEATURES = ['biais', 'heure_sin', 'heure_cos', 'week-end', 'bureau', 'transports', 'dehors', 'énergie', 'stressé', 'triste', 'joyeux/motivé', 'ennuyé', 'temps_libre', 'minutes_du_jour', 'depuis_ce_domaine', 'jours_d_usage'];
export const DIM = FEATURES.length;
export function features(c) {
  const d = new Date(c.t), h = d.getHours() + d.getMinutes() / 60, wd = d.getDay();
  const pl = c.place, m = c.mood;
  return [
    1,
    Math.sin((2 * Math.PI * h) / 24), Math.cos((2 * Math.PI * h) / 24),
    wd === 0 || wd === 6 ? 1 : 0,
    pl === 'bureau' ? 1 : 0, pl === 'transports' ? 1 : 0, pl === 'dehors' || pl === 'salle' ? 1 : 0,
    ((c.energy || 2) - 2) / 1,
    m === 'stresse' ? 1 : 0, m === 'triste' ? 1 : 0, m === 'joyeux' || m === 'motive' ? 1 : 0, m === 'ennuye' ? 1 : 0,
    Math.log((c.free_min || 30) / 30),
    Math.min(c.minutes_today || 0, 90) / 30,
    Math.min(c.sinceDomH ?? 72, 72) / 24 - 1,
    Math.min(c.daysUsed || 0, 60) / 30,
  ];
}

// ---------- algèbre (matrices DIM × DIM au plus) ----------
export function cholesky(A) { // A symétrique définie positive → L triangulaire inférieure, A = L Lᵀ
  const n = A.length, L = A.map(() => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j];
  }
  return L;
}
const fwd = (L, b) => { const n = b.length, x = new Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * x[k]; x[i] = s / L[i][i]; } return x; }; // L x = b
const bwd = (L, b) => { const n = b.length, x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; } return x; }; // Lᵀ x = b
export const solveChol = (L, b) => bwd(L, fwd(L, b));
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const gauss = (r) => Math.sqrt(-2 * Math.log(r() || 1e-12)) * Math.cos(2 * Math.PI * r());

// ---------- loi a posteriori d'un domaine ----------
// rows : [{ f, r, w }] ; prior : { mu, prec } (diagonale) ; renvoie { mu, L } avec précision P = L Lᵀ
export function posterior(rows, prior, sigma2 = TUNE4.sigma2) {
  const n = prior.mu.length;
  const P = [...Array(n)].map((_, i) => { const r = new Array(n).fill(0); r[i] = prior.prec[i]; return r; });
  const b = prior.mu.map((m, i) => m * prior.prec[i]);
  for (const { f, r, w } of rows) {
    const k = w / sigma2;
    for (let i = 0; i < n; i++) { const fi = f[i] * k; if (!fi) continue; b[i] += fi * r; for (let j = 0; j <= i; j++) P[i][j] += fi * f[j]; }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) P[j][i] = P[i][j];
  const L = cholesky(P);
  return { mu: solveChol(L, b), L, n: rows.length };
}
// θ̃ ~ N(μ, P⁻¹) : θ̃ = μ + L⁻ᵀ z
export function sampleTheta(post, random, scale = TUNE4.explore) {
  const z = post.mu.map(() => gauss(random) * scale);
  const x = bwd(post.L, z);
  return post.mu.map((m, i) => m + x[i]);
}

// ---------- récompense, à partir des événements ----------
// r = 0,5 × fait + 0,3 × fini + 0,2 × (ressenti − 3)/2 + 0,3 × retour le lendemain (attribué après coup)
const kindOf = (e) => {
  switch (e.type) {
    case 'show': case 'shown': return 'shown';
    case 'start': return 'do';
    case 'choice': return e.out?.choice === 'skip' || e.out?.choice === 'pass' ? null : 'do';
    case 'do': return 'done';
    case 'result': return e.out?.done === false ? null : 'done';
    case 'feeling': return 'feeling';
    default: return null;
  }
};
const dayOf = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };

export function rows(events, now = Date.now()) {
  const ev = [];
  for (const e of events || []) { if (!e || !e.t || e.t > now || now - e.t > 120 * DAY) continue; const k = kindOf(e); if (!k) continue; ev.push({ t: e.t, k, id: e.act?.id || e.id, dom: e.act?.dom || e.dom, ctx: e.ctx || {}, e }); }
  ev.sort((a, b) => a.t - b.t);
  if (!ev.length) return {};
  const first = ev[0].t;
  const startDays = new Set(ev.filter((x) => x.k === 'do').map((x) => dayOf(x.t)));
  // une décision = les propositions montrées dans la même minute ; une ligne par domaine montré
  const out = {}; const seen = new Set();
  const lastDom = {}; let dayMin = 0, dayKey = 0;
  for (let i = 0; i < ev.length; i++) {
    const x = ev[i];
    if (dayOf(x.t) !== dayKey) { dayKey = dayOf(x.t); dayMin = 0; }
    if (x.k === 'done') dayMin += x.e.min || x.e.out?.min || 0;
    if (x.k === 'do') lastDom[x.dom] = x.t;
    if (x.k !== 'shown' || !x.dom) continue;
    const key = Math.floor(x.t / 6e4) + '|' + x.dom; if (seen.has(key)) continue; seen.add(key);
    let fait = 0, fini = 0, feel = null, tDo = 0;
    for (let j = i + 1; j < ev.length && ev[j].t - x.t < 3 * 36e5; j++) {
      const y = ev[j]; if (y.dom !== x.dom) continue;
      if (y.k === 'do' && !fait && y.t - x.t < 30 * 6e4) { fait = 1; tDo = y.t; }
      else if (y.k === 'done' && fait && !fini) fini = 1;
      else if (y.k === 'feeling' && fait && feel == null) feel = typeof y.e.feeling === 'number' ? y.e.feeling : y.e.out?.score;
    }
    let r = 0.5 * fait + 0.3 * fini + (feel ? 0.2 * (Math.max(1, Math.min(5, feel)) - 3) / 2 : 0);
    if (fait) { const next = dayOf(tDo) + DAY; if (startDays.has(next)) r += 0.3; else if (now < next + DAY) r += 0.3 * 0.5; } // lendemain pas encore fini : valeur attendue
    const c = { t: x.t, place: x.ctx.place || x.e.place, energy: x.ctx.energy || x.e.energy, mood: x.ctx.mood || x.e.mood || null, free_min: x.ctx.free_min || x.e.free_min, minutes_today: dayMin, sinceDomH: lastDom[x.dom] ? (x.t - lastDom[x.dom]) / 36e5 : 72, daysUsed: (x.t - first) / DAY };
    (out[x.dom] ||= []).push({ f: features(c), r, w: Math.pow(TUNE4.forget, (now - x.t) / DAY) });
  }
  return out;
}

// ---------- le modèle de chaque domaine ----------
export function priorFor(dom, profile) {
  const ty = TYPES[typeOf(profile || {})] || {};
  const mu = new Array(DIM).fill(0); mu[0] = 0.2 + TUNE4.prior * ((ty[dom] || 1) - 1);
  const prec = new Array(DIM).fill(1 / (TUNE4.tau * TUNE4.tau)); prec[0] = 1 / (TUNE4.tau0 * TUNE4.tau0);
  return { mu, prec };
}
export function learnBandit(events, now = Date.now(), profile = {}) {
  const R = rows(events, now); const ev = (events || []).filter((e) => e && e.t <= now);
  const first = ev.length ? Math.min(...ev.map((e) => e.t)) : now;
  const lastDom = {}; for (const e of ev) if (e.type === 'start' || e.type === 'choice') { const d = e.act?.dom || e.dom; if (d) lastDom[d] = Math.max(lastDom[d] || 0, e.t); }
  const cache = {};
  const post = (dom) => (cache[dom] ||= posterior(R[dom] || [], priorFor(dom, profile)));
  return { post, rows: R, first, lastDom };
}

// multiplicateurs par domaine pour une décision : un tirage de θ̃_d par domaine présent parmi les candidats
export function domainMultipliers(B, doms, ctx, random) {
  const pred = {}, mean = {};
  for (const d of doms) {
    const f = features({ ...ctx, sinceDomH: B.lastDom[d] ? (ctx.t - B.lastDom[d]) / 36e5 : 72, daysUsed: (ctx.t - B.first) / DAY });
    const p = B.post(d);
    pred[d] = dot(sampleTheta(p, random), f); mean[d] = dot(p.mu, f);
  }
  const vals = Object.values(pred); const avg = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
  const mul = {}; for (const d of doms) mul[d] = Math.exp(TUNE4.kappa * (pred[d] - avg));
  // explication seulement quand le domaine sort nettement en tête avec assez de données
  const top = doms.slice().sort((a, b) => mean[b] - mean[a])[0];
  const why = top && (B.rows[top] || []).length >= 15 && mean[top] - avg > 0.1 ? top : null;
  return { mul, pred, mean, why };
}
const DOM_WHY = { corps: 'bouger', langue: 'ta langue', savoir: 'apprendre', vie: 'ce genre de choses', perso: 'ta liste' };
export const whyText = (dom) => `Dans ce genre de moment, ${DOM_WHY[dom] || 'ça'} te réussit bien`;
