// Tâche 5b : la question avant la réponse. Pour une nouvelle carte « fait », on montre d'abord la question
// et on laisse deviner, puis on révèle. Raison : la curiosité améliore la mémoire de la réponse
// (Gruber, Gelman et Ranganath, Neuron 2014, « States of curiosity modulate hippocampus-dependent learning
// via the dopaminergic circuit »).
// Micro-randomisation (esprit de la tâche 1b2) : chaque carte tire une fois pour toutes, de façon stable
// (identifiant d'appareil + carte), « deviner d'abord » ou « réponse directe », une chance sur deux.
// La rétention à J7 compare les deux. Tout reste dans `lagom-events-fine` (local, jamais lu par telemetry.js).
import { deviceId, makeEvent, loadFineEvents } from './life.js';

const DAY = 86400000;
export const J7 = 6 * DAY; // première réponse au moins 6 jours après la découverte : « à J7 »

// FNV-1a : même entrée, même tirage, sans rien stocker
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const curioCond = (key, dev = deviceId()) => (hash(dev + '|' + key) % 2 === 0 ? 'guess' : 'plain');

export function logCurio(key, cond, extra = {}) {
  try {
    const ev = loadFineEvents();
    if (ev.some((e) => e.type === 'curio' && e.act?.id === key)) return; // une seule découverte par carte
    ev.push(makeEvent('curio', { id: key, dom: 'savoir', kind: 'curio', out: { cond, ...extra } }));
    localStorage.setItem('lagom-events-fine', JSON.stringify(ev.slice(-4000)));
  } catch {}
}

// rétention à J7 par condition : pour chaque carte découverte, la première réponse donnée ≥ 6 jours après
export function curioRetention(events = loadFineEvents()) {
  const res = { guess: { n: 0, ok: 0 }, plain: { n: 0, ok: 0 } };
  const intro = new Map();
  for (const e of events) if (e.type === 'curio' && e.act?.id && !intro.has(e.act.id)) intro.set(e.act.id, e);
  const done = new Set();
  for (const e of [...events].sort((a, b) => a.t - b.t)) {
    if (e.type !== 'answer') continue;
    const id = e.act?.id; const i = id && intro.get(id);
    if (!i || done.has(id) || e.t - i.t < J7) continue;
    done.add(id);
    const r = res[i.out?.cond]; if (!r) continue;
    r.n++; if (e.out?.ok) r.ok++;
  }
  for (const k of ['guess', 'plain']) res[k].rate = res[k].n ? res[k].ok / res[k].n : null;
  return res;
}
