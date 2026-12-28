// Tâche 1f : Atlas. Les mêmes indicateurs que « Ton empreinte d'apprentissage », sous forme d'agrégats
// anonymisables : des cases (tranches) au lieu de valeurs exactes, aucun identifiant, aucune donnée de corps
// ni d'humeur, aucun texte libre, aucun mot appris ni confondu. Format décrit dans night/ATLAS-SCHEMA.md.
// RIEN N'EST ENVOYÉ : ce module calcule seulement un objet ; un futur serveur ne publiera une case
// qu'à partir de 50 personnes (k-anonymat), voir le schéma.
import { footprint } from './footprint.js';

export const ATLAS_VERSION = 1;
export const ATLAS_K = 50; // seuil de personnes par case avant toute publication
const DOMS = ['langue', 'savoir']; // jamais 'corps'
const tranche = (x, step) => (x == null ? null : Math.min(100, Math.floor(x / step) * step));
const repsBand = (r) => (r == null ? null : r < 3 ? '<3' : r < 5 ? '3-4' : r < 8 ? '5-7' : '8+');
const daysBand = (d) => (d < 2 ? '<2' : d < 7 ? '2-6' : d < 30 ? '7-29' : '30+');
const PARTS = ['matin', 'midi', 'aprem', 'soir', 'nuit'];
const WHY = ['long', 'envie', 'moment', 'dur', 'fait'];

// semaine ISO, pour regrouper sans dater précisément
export function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-W${String(Math.ceil(((t - y0) / 864e5 + 1) / 7)).padStart(2, '0')}`;
}

export function atlasRecord(input, now = new Date()) {
  const f = footprint(input);
  const speed = {};
  for (const d of DOMS) { const xs = f.speed.filter((s) => s.dom === d && s.ok); if (xs.length) speed[d] = repsBand(xs.reduce((a, s) => a + s.reps, 0) / xs.length); }
  const hours = {};
  for (const p of f.hours.parts) if (PARTS.includes(p.part)) hours[p.part] = tranche(p.rate, 10);
  const conf = {};
  for (const l of f.confidence.levels) if (l.n >= 5) conf[l.k] = tranche(l.rate, 10);
  const brakes = {};
  for (const w of f.brakes.why) if (WHY.includes(w.k)) brakes[w.k] = true; // présence seulement, pas de compte
  const interests = f.interests.doms.map((x) => x.k).filter((k) => DOMS.includes(k) || k === 'vie' || k === 'perso');
  return {
    v: ATLAS_VERSION, week: isoWeek(now),
    answers: f.answers < 20 ? '<20' : f.answers < 100 ? '20-99' : f.answers < 500 ? '100-499' : '500+',
    speed, memory: f.forget.ok ? { days: daysBand(f.forget.days), lapses: tranche(f.forget.lapses, 10) } : null,
    hours, confidence: conf, brakes,
    quit_at: f.brakes.quitOk && f.brakes.quits ? tranche(f.brakes.quitAt, 20) : null,
    confusions: f.confusions.ok ? (f.confusions.n < 5 ? '1-4' : f.confusions.n < 20 ? '5-19' : '20+') : null,
    interests,
  };
}
