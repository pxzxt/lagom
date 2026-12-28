// Tâche 1f : « Ton empreinte d'apprentissage ». Tout est calculé sur l'appareil, à partir du journal
// (lagom-events, lagom-events-fine) et des cartes de mémoire (copies légères *-mirror des langues et des savoirs).
// Fonctions pures : `footprint(input)` reçoit les données et rend des indicateurs, chacun avec `n` (taille de
// l'échantillon) et `ok` (assez de données ou non), pour ne jamais afficher une conclusion sur trois réponses.
import { LANGS } from './lang.js';
import INDEX from './know-index.json';

const MIN = { answers: 20, part: 8, conf: 5, skips: 3, sessions: 3, cards: 5 };
const PART_FR = { matin: 'le matin', midi: 'le midi', aprem: 'l’après-midi', soir: 'le soir', nuit: 'la nuit' };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const count = (arr) => arr.reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {});
const top = (m, n = 3) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n);
const median = (xs) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

// lit ce qu'il faut sur l'appareil (navigateur seulement)
export function readFootprintInput() {
  const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const decks = [];
  for (const l of Object.values(LANGS)) { const s = rd(`${l.storeKey}-mirror`, null); if (s?.cards) decks.push({ dom: 'langue', id: l.code, name: l.fr ? l.fr[0].toUpperCase() + l.fr.slice(1) : l.code, cards: s.cards }); }
  for (const m of INDEX) { const s = rd(`lagom-know-${m.id}-mirror`, null); if (s?.cards) decks.push({ dom: 'savoir', id: m.id, name: m.title || m.id, cards: s.cards }); }
  return { events: rd('lagom-events', []), fine: rd('lagom-events-fine', []), decks };
}

export function footprint({ events = [], fine = [], decks = [] }) {
  const out = {};
  const ans = fine.filter((e) => e.type === 'answer' && e.out);

  // vitesse d'apprentissage : répétitions avant qu'une carte tienne une semaine, par domaine
  out.speed = decks.map((d) => {
    const cs = Object.values(d.cards || {}).filter((c) => c && typeof c.stability === 'number');
    const stable = cs.filter((c) => c.stability >= 7);
    return { id: d.id, name: d.name, dom: d.dom, n: cs.length, stable: stable.length, reps: stable.length ? +(stable.reduce((a, c) => a + (c.reps || 0), 0) / stable.length).toFixed(1) : null, ok: stable.length >= MIN.cards };
  }).filter((x) => x.n > 0);

  // courbe d'oubli : stabilité médiane (jours avant que la probabilité de rappel tombe à 90 % dans FSRS) et taux d'oubli
  const all = decks.flatMap((d) => Object.values(d.cards || {})).filter((c) => c && typeof c.stability === 'number' && c.reps > 0);
  out.forget = { n: all.length, days: +median(all.map((c) => c.stability)).toFixed(1), lapses: pct(all.filter((c) => (c.lapses || 0) > 0).length, all.length), ok: all.length >= MIN.cards * 2 };

  // meilleures heures : réussite par moment de la journée
  const byPart = {};
  for (const e of ans) { const p = e.ctx?.part; if (!p) continue; (byPart[p] = byPart[p] || { n: 0, ok: 0 }).n++; if (e.out.ok) byPart[p].ok++; }
  const parts = Object.entries(byPart).filter(([, v]) => v.n >= MIN.part).map(([p, v]) => ({ part: p, label: PART_FR[p] || p, n: v.n, rate: pct(v.ok, v.n) })).sort((a, b) => b.rate - a.rate);
  out.hours = { n: ans.length, parts, best: parts[0] || null, ok: parts.length >= 2 };

  // confusions les plus fréquentes
  const conf = ans.filter((e) => e.out.err === 'confusion' && e.out.with).map((e) => `${String(e.act?.id || '').split(':').pop()} ↔ ${e.out.with}`);
  const bias = ans.filter((e) => e.out.err === 'biais' && e.out.picked).map((e) => `${e.out.expected} pris pour ${e.out.picked}`);
  out.confusions = { n: conf.length + bias.length, list: top(count([...conf, ...bias]), 4).map(([k, v]) => ({ k, v })), ok: conf.length + bias.length >= 2 };

  // confiance et réussite : quand tu te dis sûr, as-tu raison ?
  const levels = ['sur', 'hesite', 'hasard'].map((k) => { const xs = ans.filter((e) => e.out.conf === k); return { k, n: xs.length, rate: pct(xs.filter((e) => e.out.ok).length, xs.length) }; });
  const sure = levels[0];
  out.confidence = { levels, n: levels.reduce((a, l) => a + l.n, 0), ok: sure.n >= MIN.conf, overconfident: sure.n >= MIN.conf && sure.rate < 75 };

  // freins : raisons de passer et moments d'abandon
  const why = events.filter((e) => e.type === 'skip-why' && e.out?.why).map((e) => e.out.why);
  const ends = events.filter((e) => e.type === 'session-end' && e.out);
  const quits = ends.filter((e) => e.out.done === false && e.out.of);
  out.brakes = { n: why.length, why: top(count(why), 3).map(([k, v]) => ({ k, v })), ok: why.length >= MIN.skips,
    sessions: ends.length, quits: quits.length, quitAt: quits.length ? pct(median(quits.map((e) => e.out.pos / e.out.of)), 1) : null, quitOk: ends.length >= MIN.sessions };

  // sujets qui t'attirent : « en savoir plus » et activités finies
  const more = events.filter((e) => e.type === 'more' && e.out?.choice === 'more').map((e) => String(e.act?.id || e.id || '').split(':').slice(0, 2).join(':'));
  const dos = events.filter((e) => e.type === 'do' && (e.act?.dom || e.dom)).map((e) => e.act?.dom || e.dom);
  const TITLE = Object.fromEntries([...INDEX.map((m) => ['know:' + m.id, m.title]), ...Object.values(LANGS).map((l) => ['fact:' + l.code, l.frLe || l.code]), ...Object.values(LANGS).map((l) => ['lang:' + l.code, l.frLe || l.code])]);
  out.interests = { more: top(count(more), 3).map(([k, v]) => ({ k, v, label: TITLE[k] || k.split(':').pop() })), doms: top(count(dos), 3).map(([k, v]) => ({ k, v })), n: more.length + dos.length, ok: more.length + dos.length >= 3 };

  out.answers = ans.length;
  out.enough = ans.length >= MIN.answers;
  return out;
}
export const WHY_LABEL = { long: 'trop long', envie: 'pas envie', moment: 'pas le moment', dur: 'trop dur', fait: 'déjà fait' };
