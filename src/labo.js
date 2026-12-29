// Le Labo Lagom (tâche 1e) : expériences sur soi, 2 semaines, deux conditions alternées (une semaine chacune,
// ordre tiré au hasard), mesurées avec les événements de l'appareil. Tout reste ici (clé `lagom-labo`).
// Ce fichier est pur (aucun import de life.js) : life.js le lit pour ajuster le moteur, les tests le lisent sous Node.
// Honnêteté : on affiche toujours la taille de l'échantillon, et « pas assez de données » sous les seuils.
// Aucune statistique de santé : on compare tes propres chiffres d'une semaine à l'autre, rien de plus.

export const KEY = 'lagom-labo';
const WEEK = 7 * 864e5;

// metric : comment mesurer ; min : échantillon minimal par condition ; gap : écart à partir duquel on parle de différence
export const EXPS = [
  { id: 'rev-time', title: 'Réviser le matin ou le soir ?', a: 'matin', b: 'soir', la: 'le matin (avant midi)', lb: 'le soir (après 17 h)',
    how: 'Une semaine tu révises le matin, une semaine le soir. On compare ton taux de bonnes réponses.', metric: 'answers', min: 30, gap: 5, unit: '% de bonnes réponses', doms: ['langue', 'savoir'] },
  { id: 'feed-serie', title: '5 cartes ou une série complète ?', a: 'feed', b: 'serie', la: '5 cartes par jour', lb: 'une série complète par jour',
    how: 'Une semaine tu fais les 5 cartes, une semaine une série complète. On compare combien d’activités tu finis par jour.', metric: 'done', min: 5, gap: 0.5, unit: 'activités finies par jour' },
  { id: 'sport-time', title: 'Bouger le matin ou le soir : sur mon ressenti ?', a: 'matin', b: 'soir', la: 'le matin (avant midi)', lb: 'le soir (après 17 h)',
    how: 'Une semaine tes séances de corps le matin, une semaine le soir. On compare ton ressenti après la séance (de 1 à 5).', metric: 'feeling', min: 3, gap: 0.5, unit: 'de ressenti moyen (sur 5)', doms: ['corps'] },
];

export const readLabo = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
export const writeLabo = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };

// une nouvelle expérience : ordre des deux semaines au hasard
export function newRun(exp, now = Date.now(), rnd = Math.random()) {
  return { start: now, order: rnd < 0.5 ? [exp.a, exp.b] : [exp.b, exp.a] };
}
// semaine 0 ou 1 (null avant le début ou après la fin)
export function weekOf(run, t) { const w = Math.floor((t - run.start) / WEEK); return w === 0 || w === 1 ? w : null; }
export const condAt = (run, t) => { const w = weekOf(run, t); return w == null ? null : run.order[w]; };
export const finished = (run, now = Date.now()) => now - run.start >= 2 * WEEK;
const inPart = (cond, t) => { const h = new Date(t).getHours(); return cond === 'matin' ? h >= 5 && h < 12 : cond === 'soir' ? h >= 17 : true; };
const isDone = (e) => (e.kind === 'result' && e.out && e.out.done === true) || e.type === 'do' || e.type === 'challenge-done' || e.type === 'task-done';
const actDom = (e) => e.dom ?? e.act?.dom;

// mesure des deux conditions : { [cond]: { n, value } } ; value null si n est nul
export function measure(exp, run, events, now = Date.now()) {
  const res = {};
  for (const cond of run.order) res[cond] = { n: 0, sum: 0 };
  const end = Math.min(now, run.start + 2 * WEEK);
  for (const e of events) {
    if (!e || typeof e.t !== 'number' || e.t < run.start || e.t >= end) continue;
    const c = condAt(run, e.t); if (!c) continue;
    if (exp.metric === 'answers') {
      if (e.type !== 'answer' || !e.out || typeof e.out.ok !== 'boolean' || !inPart(c, e.t)) continue;
      res[c].n++; res[c].sum += e.out.ok ? 1 : 0;
    } else if (exp.metric === 'feeling') {
      if (e.type !== 'feeling' || typeof e.feeling !== 'number' || (exp.doms && !exp.doms.includes(actDom(e))) || !inPart(c, e.t)) continue;
      res[c].n++; res[c].sum += e.feeling;
    } else if (exp.metric === 'done') {
      if (isDone(e)) res[c].sum++;
    }
  }
  for (const cond of run.order) {
    const r = res[cond];
    if (exp.metric === 'done') {
      // n = jours écoulés de la semaine de cette condition
      const w = run.order.indexOf(cond), s = run.start + w * WEEK;
      r.n = Math.max(0, Math.min(7, Math.floor((Math.min(now, s + WEEK) - s) / 864e5)));
      r.value = r.n ? Math.round((r.sum / r.n) * 10) / 10 : null;
    } else if (exp.metric === 'answers') r.value = r.n ? Math.round((r.sum / r.n) * 100) : null;
    else r.value = r.n ? Math.round((r.sum / r.n) * 10) / 10 : null;
    delete r.sum;
  }
  return res;
}

// verdict honnête : 'running' | 'few' (pas assez de données) | 'same' (pas de différence nette) | 'win'
export function verdict(exp, run, events, now = Date.now()) {
  const m = measure(exp, run, events, now);
  if (!finished(run, now)) return { state: 'running', m };
  const [x, y] = run.order;
  if (m[x].n < exp.min || m[y].n < exp.min) return { state: 'few', m };
  const d = m[x].value - m[y].value;
  if (Math.abs(d) < exp.gap) return { state: 'same', m };
  return { state: 'win', m, winner: d > 0 ? x : y, diff: Math.round(Math.abs(d) * 10) / 10 };
}

// pour le moteur : bonus selon l'expérience en cours (condition de la semaine) ou le résultat gagné
// a = activité proposée ({ dom }), part = 'matin' | 'midi' | 'aprem' | 'soir' | 'nuit'
export function laboBias(a, part, now = Date.now(), labo = readLabo()) {
  let s = 0;
  for (const exp of EXPS) {
    if (!exp.doms || !exp.doms.includes(a.dom)) continue;
    const run = labo[exp.id]; if (!run) continue;
    const c = run.pref || condAt(run, now);
    if (!c) continue;
    const match = (c === 'matin' && part === 'matin') || (c === 'soir' && (part === 'soir' || part === 'nuit'));
    if (match) s += run.pref ? 0.6 : 0.8;
  }
  return s;
}
