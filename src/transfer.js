// Tâche 5 : boucle « apprendre puis faire ». Après une session de savoir, on propose le micro-défi réel
// (champ `do` d'une carte concept vue pendant la session). Le lendemain, Maintenant demande « Tu l'as fait ? ».
// La réponse est un événement `transfer` écrit dans `lagom-events-fine` (journal local, jamais lu par
// src/telemetry.js) : rien de nouveau ne part sur un serveur.
import { today, makeEvent, loadFineEvents } from './life.js';

const KEY = 'lagom-do';
const ASK_DAYS = 3; // après 3 jours sans réponse, la question disparaît sans bruit
const rd = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const wr = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);

// le défi à proposer en fin de session : la première carte de la session qui en a un,
// en évitant un défi déjà accepté ou déjà fait
export function pickDo(mod, ids) {
  const st = rd(); const used = new Set((st.history || []).map((h) => h.card));
  if (st.pending) used.add(st.pending.card);
  const by = Object.fromEntries(mod.cards.map((c) => [c.id, c]));
  const cand = ids.map((id) => by[id]).filter((c) => c && c.type === 'concept' && c.do);
  return cand.find((c) => !used.has(c.id)) || null;
}

export function acceptDo(mod, c) {
  const st = rd();
  st.pending = { mod: mod.id, card: c.id, name: c.name, do: c.do, day: today() };
  wr(st);
  logTransfer('transfer_offer', st.pending, { accepted: true });
}

export const pendingDo = () => rd().pending || null;

// la question du lendemain : seulement à partir du jour suivant, et pas au-delà de ASK_DAYS
export function doToAsk(d = today()) {
  const st = rd(); const p = st.pending;
  if (!p) return null;
  const n = daysBetween(p.day, d);
  if (n < 1) return null;
  if (n > ASK_DAYS) { st.pending = null; wr(st); return null; }
  return p;
}

// done : true (oui), false (pas encore) ; dans les deux cas la question est close, sans relance
export function answerDo(done) {
  const st = rd(); const p = st.pending;
  if (!p) return;
  st.history = [...(st.history || []), { card: p.card, mod: p.mod, day: p.day, answered: today(), done }].slice(-200);
  st.pending = null; wr(st);
  logTransfer('transfer', p, { done });
}

function logTransfer(type, p, out) {
  try {
    const ev = loadFineEvents();
    ev.push(makeEvent(type, { id: 'do:' + p.mod + ':' + p.card, dom: 'savoir', kind: 'transfer', out: { ...out, lag: daysBetween(p.day, today()) } }));
    localStorage.setItem('lagom-events-fine', JSON.stringify(ev.slice(-4000)));
  } catch {}
}
