// Indice Lagom (tâche A7) : un repère de ce que tu sais vraiment dans Lagom, de 0 à 1000.
// Ce n'est PAS un QI et ça ne mesure pas l'intelligence : le QI est un test clinique étalonné.
// Calcul, tout sur l'appareil :
// - savoirs : chaque carte vaut 1 si elle est retenue durablement (stabilité FSRS ≥ 21 jours, comme « solide » dans engine.js),
//   0,6 si ≥ 7 jours, 0,3 si déjà revue ou fragile, 0,15 si seulement vue ; une réussite en jeu vaut au plus 0,5,
//   pondérée par la difficulté du format (vrai ou faux 0,5 ; plus ou moins 0,5 ; classique et série 0,8 ;
//   chronologie 1 ; qui suis-je ? points / 4). On garde la meilleure valeur. Indice = 1000 × somme / nombre de cartes du module.
// - langues : même valeur par mot ; 2000 mots « valeur pleine » = 1000 (repère Lagom, pas un niveau officiel).
// - univers : moyenne pondérée par le nombre de cartes ; langues = la meilleure langue.
// - global : moyenne des 3 meilleurs univers (commencer un nouvel univers ne fait jamais baisser l'indice).
import INDEX from './know-index.json';
import { LANGS } from './lang.js';
import { LANG_FR } from './life.js';

const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
export const LANG_WORDS = 2000;
export const UNIS = [
  { id: 'culture', t: 'Culture', mods: ['culture', 'art', 'vin'] },
  { id: 'sport', t: 'Sports à apprendre', mods: ['montagne', 'escalade', 'skirando', 'plongee', 'voile', 'parapente', 'surf', 'culturesport'] },
  { id: 'vie', t: 'Vie', mods: ['finances', 'quotidien', 'networking', 'pensee'] },
  { id: 'insolite', t: 'Insolite', mods: ['insolite'] },
];
const W_FMT = { vf: 0.5, pm: 0.5, classique: 0.8, serie: 0.8, chrono: 1 };

export function cardValue(c) {
  if (!c) return 0.15;
  if (c.state === 3 || (c.lapses > 0 && c.stability < 3)) return 0.3; // fragile (réapprentissage)
  if (c.stability >= 21) return 1;
  if (c.stability >= 7) return 0.6;
  if (c.reps > 0) return 0.3;
  return 0.15;
}
// meilleure réussite en jeu par module et par carte, d'après le journal local
function playValues() {
  const out = {};
  for (const e of read('lagom-events', [])) {
    if (e.type !== 'play' || !e.ok || !e.card || !e.mod || String(e.card).startsWith('myth-')) continue;
    const w = e.fmt === 'who' ? Math.min(1, (e.pts || 1) / 4) : W_FMT[e.fmt] ?? 0.8;
    const m = (out[e.mod] = out[e.mod] || {});
    for (const id of String(e.card).split('+')) m[id] = Math.max(m[id] || 0, 0.5 * w);
  }
  return out;
}

export function moduleIndex(m, pv = playValues()) {
  const st = read(`lagom-know-${m.id}-mirror`, null), total = m.count || 1;
  const vals = {};
  for (const id of st?.introduced || []) vals[id] = cardValue(st.cards?.[id]);
  for (const [id, v] of Object.entries(pv[m.id] || {})) if ((vals[id] || 0) < v) vals[id] = v;
  const sum = Object.values(vals).reduce((a, v) => a + v, 0);
  const solid = Object.values(vals).filter((v) => v >= 1).length;
  return { id: m.id, title: m.title, total, sum, solid, seen: (st?.introduced || []).length, index: Math.min(1000, Math.round((1000 * sum) / total)), pct: Math.min(100, Math.round((100 * sum) / total)), pctTxt: sum > 0 && (100 * sum) / total < 0.5 ? 'moins de 1 %' : `${Math.min(100, Math.round((100 * sum) / total))} %` };
}
export function langIndex(l) {
  const st = read(`${l.storeKey}-mirror`, null);
  const ids = st?.introduced || [];
  const sum = ids.reduce((a, id) => a + cardValue(st.cards?.[id]), 0);
  const solid = ids.filter((id) => cardValue(st.cards?.[id]) >= 1).length;
  return { id: l.code, title: LANG_FR[l.code], seen: ids.length, solid, sum, index: Math.min(1000, Math.round((1000 * sum) / LANG_WORDS)) };
}

export function computeIndex() {
  const pv = playValues();
  const mods = INDEX.map((m) => moduleIndex(m, pv));
  const langs = Object.values(LANGS).map(langIndex).filter((l) => l.seen);
  const unis = UNIS.map((u) => { const l = mods.filter((m) => u.mods.includes(m.id)); const tot = l.reduce((a, m) => a + m.total, 0); return { ...u, list: l, index: tot ? Math.round((1000 * l.reduce((a, m) => a + m.sum, 0)) / tot) : 0, seen: l.some((m) => m.seen) }; }).filter((u) => u.list.length);
  const bestLang = langs.sort((a, b) => b.index - a.index)[0];
  unis.unshift({ id: 'langues', t: 'Langues', list: langs, index: bestLang?.index || 0, seen: !!bestLang, best: bestLang });
  const top = unis.map((u) => u.index).sort((a, b) => b - a).slice(0, 3);
  const global = Math.round((top[0] || 0) / 3 + (top[1] || 0) / 3 + (top[2] || 0) / 3);
  return { global, unis, mods };
}

// historique local, un point par jour (90 jours), pour la progression
const HKEY = 'lagom-index-hist';
const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function snapIndex(ix = computeIndex()) {
  const h = read(HKEY, {}), k = dayKey();
  if (!h[k]) {
    h[k] = { g: ix.global, m: Object.fromEntries(ix.mods.filter((m) => m.index).map((m) => [m.id, m.index])), u: Object.fromEntries(ix.unis.map((u) => [u.id, u.index])) };
    const keys = Object.keys(h).sort(); for (const old of keys.slice(0, Math.max(0, keys.length - 90))) delete h[old];
    try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) {}
  }
  return ix;
}
// progression : par rapport au point le plus proche d'il y a 30 jours (ou le plus ancien)
// span (jours, 30 par défaut) : le bilan de la semaine (tâche 6) demande 7
export function progress(get, span = 30) {
  const h = read(HKEY, {}), keys = Object.keys(h).sort(), now = Date.now();
  if (!keys.length) return null;
  const target = dayKey(now - span * 864e5);
  const older = keys.filter((x) => x <= target);
  const k = older.length ? older[older.length - 1] : keys[0];
  if (k === dayKey()) return null;
  const v = get(h[k]); if (v == null) return null;
  const days = Math.round((now - new Date(k + 'T12:00').getTime()) / 864e5);
  return { from: v, days, label: days >= span - 2 ? `en ${span} jours` : `depuis ${days} jour${days > 1 ? 's' : ''}` };
}
// valeur au début d'aujourd'hui (pour « +4 aujourd'hui » à la fin d'une série)
export const todayStart = (get) => { const h = read(HKEY, {})[dayKey()]; return h ? get(h) : null; };
export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
