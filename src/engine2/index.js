// Moteur de propositions v2 (spécification : night/MOTEUR-V2.md).
// Fonctions pures, sans stockage : on lui donne les candidats déjà filtrés (filtres durs de suggest()),
// les événements de l'appareil et le contexte ; il apprend, explore et explique.
// Rien ne sort de l'appareil ; l'humeur n'est jamais agrégée ailleurs.

export const MOODS = [['calme', 'Calme'], ['stresse', 'Stressé'], ['joyeux', 'Joyeux'], ['ennuye', 'Ennuyé'], ['triste', 'Triste'], ['motive', 'Motivé']];
export const partOf = (h) => (h < 5 ? 'nuit' : h < 11 ? 'matin' : h < 14 ? 'midi' : h < 18 ? 'aprem' : h < 21 ? 'soir' : 'nuit');

// réglages (ceux de la spécification ; la simulation peut les faire varier, voir tools/sim/simulate.mjs)
// valeurs de la spécification : alpha 4, rep 0.8, fill 0.3, humeur 0.8 ; retenues après la grille du 29.12.2026 (night/MOTEUR-V2-RESULTATS.md)
export const TUNE = { alpha: 4, rep: 0.2, fatigue: 0.6, fill: 0, domExplore: 2.5, thirdDom: 0, w: { but: 1.0, du: 1.2, transfert: 0.6, seance: 1.0, humeur: 1.6 } };
const HALF_LIFE = 21; // jours
export const W0 = { but: 1.0, du: 1.2, transfert: 0.6, seance: 1.0, humeur: 0.8 };

// ---------- lecture des événements (anciens « show/start/skip/do/stop » et schéma v1 de la tâche 1) ----------
// sortie : { t, k: shown|do|skip|done|stop|feeling|transfer, id, dom, part, place, energy, mood, val }
export function normalize(e) {
  if (!e || !e.t) return null;
  const c = e.ctx || {};
  const id = e.act?.id || e.id, dom = e.act?.dom || e.dom;
  const base = { t: e.t, id, dom, part: c.part || e.part || partOf(new Date(e.t).getHours()), place: c.place || e.place, energy: c.energy || e.energy, mood: c.mood || e.mood || null };
  switch (e.type) {
    case 'show': case 'shown': return { ...base, k: 'shown' };
    case 'start': return { ...base, k: 'do' };
    case 'skip': return { ...base, k: 'skip' };
    case 'choice': return { ...base, k: e.out?.choice === 'skip' || e.out?.choice === 'pass' ? 'skip' : 'do' };
    case 'do': return { ...base, k: 'done' };
    case 'stop': return { ...base, k: 'stop' };
    case 'result': return { ...base, k: e.out?.done === false ? 'stop' : 'done' };
    case 'feeling': { const f = typeof e.feeling === 'number' ? e.feeling : e.out?.score; return f ? { ...base, k: 'feeling', val: (Math.max(1, Math.min(5, f)) - 1) / 4 } : null; }
    case 'transfer': return { ...base, k: 'transfer', val: e.out?.done ?? e.done ? 1 : 0 };
    default: return null;
  }
}

const inc = (m, k, w, s) => { const x = m[k] || (m[k] = { n: 0, s: 0 }); x.n += w; x.s += s; };
// p_enfant = (succès + α·p_parent) / (essais + α)
export const smooth = (c, parent, a = TUNE.alpha) => ((c?.s || 0) + a * parent) / ((c?.n || 0) + a);

// ---------- ce que le moteur apprend ----------
export function learn(events, now = Date.now()) {
  const ev = [];
  for (const e of events || []) { const n = normalize(e); if (n && n.t <= now) ev.push(n); }
  const w = (t) => Math.pow(0.5, (now - t) / 864e5 / HALF_LIFE);
  const M = { faire: { g: { n: 0, s: 0 }, dom: {}, act: {}, ctx: {} }, finir: { g: { n: 0, s: 0 }, dom: {}, act: {} }, content: { g: { n: 0, s: 0 }, dom: {}, act: {}, mood: {}, domMood: {} }, transfert: { g: { n: 0, s: 0 }, act: {} }, shows: {}, dos: {}, skips: {}, firstShown: {}, recent: [], minutesByDay: {}, lastMood: {} };
  // un « essai » de P(faire) = une proposition montrée (au plus une par heure et par activité) ; succès = choisie
  const seenHour = {};
  for (const e of ev) {
    const wt = w(e.t);
    if (e.id && M.firstShown[e.id] == null && (e.k === 'shown' || e.k === 'do')) M.firstShown[e.id] = e.t;
    if (e.k === 'shown' || e.k === 'do' || e.k === 'skip') {
      const hk = e.id + '|' + Math.floor(e.t / 36e5);
      const sh = seenHour[hk] || (seenHour[hk] = { counted: false, did: false });
      if (!sh.counted) { sh.counted = true; M.shows[e.id] = (M.shows[e.id] || 0) + 1; addFaire(M, e, wt, 0); }
      if (e.k === 'do' && !sh.did) { sh.did = true; M.dos[e.id] = (M.dos[e.id] || 0) + 1; addFaire(M, e, 0, wt); M.recent.push({ t: e.t, id: e.id, dom: e.dom }); M.lastMood[e.id] = e.mood; }
      if (e.k === 'skip') M.skips[e.id] = (M.skips[e.id] || 0) + 1;
    } else if (e.k === 'done' || e.k === 'stop') {
      const ok = e.k === 'done' ? 1 : 0;
      inc(M.finir.act, e.id, wt, ok * wt); inc(M.finir.dom, e.dom, wt, ok * wt); M.finir.g.n += wt; M.finir.g.s += ok * wt;
    } else if (e.k === 'feeling') {
      const mood = e.mood || M.lastMood[e.id] || null;
      inc(M.content.act, e.id, wt, e.val * wt); inc(M.content.dom, e.dom, wt, e.val * wt); M.content.g.n += wt; M.content.g.s += e.val * wt;
      if (mood) { inc(M.content.mood, e.id + '|' + mood, wt, e.val * wt); inc(M.content.domMood, e.dom + '|' + mood, wt, e.val * wt); }
    } else if (e.k === 'transfer') {
      inc(M.transfert.act, e.id, wt, e.val * wt); M.transfert.g.n += wt; M.transfert.g.s += e.val * wt;
    }
  }
  return M;
}
function addFaire(M, e, n, s) {
  const F = M.faire;
  F.g.n += n; F.g.s += s;
  inc(F.dom, e.dom, n, s); inc(F.act, e.id, n, s);
  for (const [f, v] of [['part', e.part], ['place', e.place], ['energy', e.energy], ['mood', e.mood]]) if (v != null) inc(F.ctx, `${e.dom}|${f}|${v}`, n, s);
}

// ---------- probabilités ----------
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function pFaire(M, a, ctx) {
  const F = M.faire, pg = smooth(F.g, 0.3, 2);
  const pd = smooth(F.dom[a.dom], pg), pa = smooth(F.act[a.id], pd);
  let r = 1; const parts = {};
  for (const [f, v] of [['part', ctx.part], ['place', ctx.place], ['energy', ctx.energy], ['mood', ctx.mood]]) {
    if (v == null) continue;
    const c = F.ctx[`${a.dom}|${f}|${v}`]; if (!c || c.n < 1) continue;
    const x = clamp(smooth(c, pd) / pd, 0.5, 2); parts[f] = x; r *= x;
  }
  return { p: clamp(pa * r, 0.01, 0.99), ratio: parts };
}
export function pFinir(M, a) { const F = M.finir, pg = smooth(F.g, 0.8, 2); return smooth(F.act[a.id], smooth(F.dom[a.dom], pg)); }
export function pContent(M, a, mood) {
  const C = M.content, pg = smooth(C.g, 0.7, 2), pd = smooth(C.dom[a.dom], pg), pa = smooth(C.act[a.id], pd);
  if (!mood) return { p: pa, n: C.act[a.id]?.n || 0 };
  const pdm = smooth(C.domMood[a.dom + '|' + mood], pd); const c = C.mood[a.id + '|' + mood];
  // à l'échelle de l'activité pour cette humeur, en s'appuyant sur l'activité et le domaine dans cette humeur
  return { p: smooth(c, (pa + pdm) / 2), n: (c?.n || 0) + 0.5 * (C.domMood[a.dom + '|' + mood]?.n || 0) };
}
export function pTransfert(M, a) { return smooth(M.transfert.act[a.id], smooth(M.transfert.g, 0.3, 2)); }

// ---------- a priori par humeur (remplacé progressivement par ce qui est appris) ----------
const KIND = (a) => {
  const k = new Set(); const id = a.id || '';
  if (/respire|c:soir|c:nuque|c:souplesse|v:marche|v:air|v:musique/.test(id)) k.add('apaise');
  if (/v:appel|v:message|social|gens/.test(id + ' ' + (a.goal || '') + ' ' + (a.like || ''))) k.add('social');
  if (!a.screen && /v:marche|v:air|dehors/.test(id + ' ' + (a.like || ''))) k.add('sortir');
  if (/^k:new|^l:new|découvrir|^d-/i.test(id + ' ' + (a.title || ''))) k.add('nouveau');
  if (a.dom === 'corps' && a.energy >= 2) k.add('seance');
  if (/^l:new|^l:q5/.test(id)) k.add('mots');
  if (/^k:|^l:story|v:lire/.test(id)) k.add('profond');
  if (/v:journal|v:cuisine|v:musique|ecrire|creat/.test(id + ' ' + (a.like || '') + ' ' + (a.tag || ''))) k.add('creatif');
  if (a.min <= 5 || a.energy === 1) k.add('leger');
  if (a.min >= 20 && a.energy >= 2) k.add('exigeant');
  return k;
};
const MOOD_PRIOR = {
  stresse: { apaise: 0.9, sortir: 0.75, leger: 0.6, exigeant: 0.25 },
  triste: { social: 0.9, sortir: 0.8, leger: 0.6, exigeant: 0.15 },
  ennuye: { nouveau: 0.9, creatif: 0.7, seance: 0.6 },
  motive: { seance: 0.9, mots: 0.8, exigeant: 0.75, nouveau: 0.6 },
  calme: { profond: 0.85, mots: 0.6, creatif: 0.6 },
  joyeux: { social: 0.85, creatif: 0.8, sortir: 0.65 },
};
export function priorHumeur(a, mood) {
  if (!mood || !MOOD_PRIOR[mood]) return 0.5;
  if (Array.isArray(a.moods) && a.moods.length) return a.moods.includes(mood) ? 0.75 : 0.4; // humeurs déclarées par le catalogue
  const k = KIND(a), t = MOOD_PRIOR[mood]; let best = null, worst = null;
  for (const [kind, v] of Object.entries(t)) if (k.has(kind)) { if (v >= 0.5) best = Math.max(best ?? 0, v); else worst = Math.min(worst ?? 1, v); }
  return best != null ? best : worst != null ? worst : 0.45;
}

// ---------- le score ----------
const GOAL_DOM = { culture: 'savoir', forme: 'corps', langues: 'langue', social: 'vie', orga: 'vie', skills: 'savoir', calme: 'vie' };
export function scoreOne(M, a, ctx, w = W0) {
  const goals = new Set(ctx.goals || []);
  const fa = pFaire(M, a, ctx), fi = pFinir(M, a), co = pContent(M, a, ctx.mood), tr = pTransfert(M, a);
  const ph = priorHumeur(a, ctx.mood);
  const learnt = co.n / (co.n + 3); // poids de ce qui est appris face à l'a priori
  const hum = ctx.mood ? (1 - learnt) * ph + learnt * co.p : ph;
  const but = (a.goal && goals.has(a.goal)) || [...goals].some((g) => GOAL_DOM[g] === a.dom) || (ctx.parcours || []).includes(a.parcours) ? 1 : 0;
  const du = a.dueN ? Math.min(1, a.dueN / 20) : a.due ? 0.5 : 0;
  const seance = a.started || a.planned ? 1 : 0;
  const parts = { but: w.but * but, du: w.du * du, transfert: w.transfert * tr * (a.do ? 1 : 0.3), seance: w.seance * seance, humeur: w.humeur * hum };
  const V = 0.4 + parts.but + parts.du + parts.transfert + parts.seance + parts.humeur;
  const fatigue = a.screen ? (ctx.minutes_today || 0) / 60 : 0;
  let rep = 0; for (const r of ctx.recent || []) { const dh = (ctx.t - r.t) / 36e5; if (r.dom === a.dom && dh >= 0 && dh < 3) rep += Math.exp(-dh / 1.5); }
  const fill = TUNE.fill * Math.min(1, a.min / Math.max(5, ctx.free_min || 30));
  const score = fa.p * fi * V * (0.5 + (ctx.mood ? hum : co.p)) - TUNE.fatigue * fatigue - TUNE.rep * rep + fill;
  return { score, fa, fi, co, hum, parts, rep };
}

// ---------- l'explication : la raison du plus gros facteur ----------
const PART_FR = { matin: 'le matin', midi: 'à midi', aprem: 'l’après-midi', soir: 'le soir', nuit: 'tard le soir' };
const MOOD_FR = { calme: 'calme', stresse: 'stressé', joyeux: 'de bonne humeur', ennuye: 'en train de t’ennuyer', triste: 'triste', motive: 'motivé' };
export function explain(a, s, ctx) {
  const cand = [];
  if (a.dueN) cand.push([s.parts.du + 0.01, `${a.dueN} ${a.dom === 'langue' ? 'mot' : 'carte'}${a.dueN > 1 ? 's' : ''} à revoir`]);
  if (a.started) cand.push([s.parts.seance + 0.5, 'Tu l’as commencé : finis-le']);
  if (ctx.mood && s.co.n >= 1 && s.co.p >= 0.7) cand.push([s.parts.humeur + 0.2, `Ça t’a fait du bien la dernière fois que tu étais ${MOOD_FR[ctx.mood]}`]);
  else if (ctx.mood && s.hum >= 0.75) cand.push([s.parts.humeur, `Bon choix quand on est ${MOOD_FR[ctx.mood]}`]);
  if (s.fa.ratio.part >= 1.3) cand.push([s.fa.ratio.part - 0.5, `Tu le fais souvent ${PART_FR[ctx.part]}`]);
  if (s.parts.but >= 1) cand.push([0.6, 'Ça sert ton objectif']);
  if (s.why2) cand.push([0.9, s.why2]);
  cand.sort((x, y) => y[0] - x[0]);
  return cand[0]?.[1] || null;
}

// ---------- générateur pseudo-aléatoire reproductible ----------
export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function gamma(k, r) { // Marsaglia-Tsang, k ≥ 1 suffit ici (Beta(1+x, 1+y))
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) { let x, v; do { const u1 = r() || 1e-12, u2 = r(); x = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r() || 1e-12; if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v; }
}
export const beta = (a, b, r) => { const x = gamma(a, r), y = gamma(b, r); return x / (x + y); };

const tagsOf = (a) => [a.tag, a.like, a.goal].filter(Boolean);

// ---------- sélection des propositions ----------
// cands : activités qui passent les filtres durs ; ctx : { t, part, place, energy, mood, free_min, minutes_today, goals } ;
// renvoie les activités choisies avec { score, reason, slot: best|other|explore, isNew }
export function rank(cands, events, ctx, { count = 3, random = Math.random, weights = TUNE.w || W0, model, adjust } = {}) {
  const M = model || learn(events, ctx.t);
  const c = { ...ctx, recent: M.recent };
  // niveau supérieur (level2.js) : multiplicateur et bonus optionnels, donnés par l'appelant
  if (adjust) { const d0 = new Date(ctx.t); d0.setHours(0, 0, 0, 0); c.doneTodayDoms = {}; for (const r of M.recent) if (r.t >= +d0) c.doneTodayDoms[r.dom] = (c.doneTodayDoms[r.dom] || 0) + 1; c.lastDone = M.recent[M.recent.length - 1] || null; }
  const scored = cands.map((a) => { const s = scoreOne(M, a, c, weights); let score = s.score; if (adjust) { const j = adjust(a, c); score = score * j.mul + j.add; s.why2 = j.why; } return { ...a, score, _s: s }; }).sort((x, y) => y.score - x.score);
  if (!scored.length) return [];
  const pick = [];
  const take = (a, slot) => { const r = explain(a, a._s, c); pick.push({ ...a, slot, reason: r || undefined }); };
  take(scored[0], 'best');
  if (count >= 2) {
    const first = scored[0];
    // la meilleure d'un autre domaine (s'il y en a un), pénalité de 25 % pour un tag commun
    const pen = (a) => a.score * (tagsOf(a).some((t) => tagsOf(first).includes(t)) ? 0.75 : 1);
    const pool2 = scored.slice(1).filter((a) => a.dom !== first.dom);
    const other = (pool2.length ? pool2 : scored.slice(1).map((a) => ({ ...a, score: a.score * 0.5 }))).sort((x, y) => pen(y) - pen(x))[0];
    if (other) take(other, 'other');
  }
  if (count >= 3) {
    // exploration de Thompson : activités peu essayées ; au plus une vraie nouveauté mise en avant par jour
    const dayStart = new Date(ctx.t); dayStart.setHours(0, 0, 0, 0);
    const firsts = Object.values(M.firstShown);
    const novelToday = firsts.some((t) => t < +dayStart) && firsts.some((t) => t >= +dayStart);
    const adoptedTags = new Set(); for (const [id, n] of Object.entries(M.dos)) if (n >= 2) { const a = cands.find((x) => x.id === id); if (a) tagsOf(a).forEach((t) => adoptedTags.add(t)); }
    const used = new Set(pick.map((p) => p.id));
    const usedDom = new Set(pick.map((p) => p.dom));
    // un domaine pas pratiqué depuis 7 jours est exploré en priorité (diversité réelle, pas seulement à l'écran)
    const recentDom = new Set(M.recent.filter((r) => ctx.t - r.t < 7 * 864e5).map((r) => r.dom));
    const rest = scored.filter((a) => !used.has(a.id));
    let pool = rest.filter((a) => (M.shows[a.id] || 0) < 3);
    if (novelToday) pool = pool.filter((a) => M.shows[a.id]);
    if (!pool.length) pool = rest; // tout a déjà été essayé : Thompson sur l'ensemble
    if (TUNE.thirdDom) { const p3 = pool.filter((a) => !usedDom.has(a.dom)); if (p3.length) pool = p3; else { const r3 = rest.filter((a) => !usedDom.has(a.dom)); if (r3.length && TUNE.thirdDom > 1) pool = r3; } }
    let best = null, bv = -1;
    for (const a of pool) {
      const dos = M.dos[a.id] || 0, fails = Math.max(M.skips[a.id] || 0, (M.shows[a.id] || 0) - dos);
      const th = beta(1 + dos, 1 + fails, random) * (usedDom.has(a.dom) ? 0.7 : 1) * (recentDom.has(a.dom) ? 1 : TUNE.domExplore);
      const sim = 1 + 0.3 * tagsOf(a).filter((t) => adoptedTags.has(t)).length;
      const v = th * (0.5 + priorHumeur(a, ctx.mood)) * sim;
      if (v > bv) { bv = v; best = a; }
    }
    if (!best) best = scored.find((a) => !used.has(a.id));
    if (best) {
      const isNew = !M.shows[best.id];
      take(best, 'explore');
      const p = pick[pick.length - 1];
      if (isNew) { p.isNew = true; p.reason = 'Proche de ce que tu aimes'; }
    }
  }
  for (const a of scored) { if (pick.length >= count) break; if (!pick.some((p) => p.id === a.id)) take(a, 'more'); }
  // au moins une proposition hors écran quand il en existe une compatible
  if (count >= 3 && pick.length >= 3 && pick.every((p) => p.screen)) {
    const off = scored.find((a) => !a.screen && !pick.some((p) => p.id === a.id));
    if (off) { const i = pick.findIndex((p) => p.slot === 'other') >= 0 ? pick.findIndex((p) => p.slot === 'other') : pick.length - 1; pick[i] = { ...off, slot: pick[i].slot, reason: explain(off, off._s, c) || undefined }; }
  }
  return pick.slice(0, count).map(({ _s, ...a }) => a);
}

// ---------- « Ce que Lagom a compris de toi » ----------
export function understood(cands, events, now = Date.now()) {
  const M = learn(events, now);
  const top = cands.filter((a) => (M.shows[a.id] || 0) >= 2).map((a) => ({ a, p: pFaire(M, a, {}).p })).sort((x, y) => y.p - x.p).slice(0, 3).map((x) => x.a.title);
  const byPart = {}; for (const r of M.recent) { const p = partOf(new Date(r.t).getHours()); byPart[p] = (byPart[p] || 0) + 1; }
  const parts = Object.entries(byPart).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([p]) => PART_FR[p]);
  const moods = [];
  for (const [m] of MOODS) {
    let best = null; for (const a of cands) { const c = M.content.mood[a.id + '|' + m]; if (c && c.n >= 1) { const p = smooth(c, 0.6); if (p >= 0.7 && (!best || p > best.p)) best = { p, title: a.title }; } }
    if (best) moods.push({ mood: MOOD_FR[m], title: best.title });
  }
  return { top, parts, moods };
}
