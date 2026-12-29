// Parcours avec destination (tâche 19) : le contenu existant regroupé en chemins avec une ligne d'arrivée.
// Tout est calculé à partir des progrès déjà gardés sur l'appareil (langues, savoirs, journal des séances).
// Seule nouvelle clé : `lagom-parcours` (les parcours suivis). Rien n'est envoyé, rien n'entre dans lagom-events.
import { LANGS } from './lang.js';
import INDEX from './know-index.json';
import { PROGRAMS } from './training-data.js';

const KEY = 'lagom-parcours';
export const MAX_ACTIVE = 2;
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

// ---------- ce qu'on lit des progrès existants ----------
const langState = (code) => read(`${LANGS[code]?.storeKey}-mirror`, null);
const words = (code) => langState(code)?.introduced?.length || 0;
const stories = (code) => langState(code)?.storiesRead?.length || 0;
const cards = (id) => read(`lagom-know-${id}-mirror`, null)?.introduced?.length || 0;
const trLog = () => read('lagom-training-mirror', { log: [] })?.log || [];
const sessionsOf = (ids) => trLog().filter((e) => ids.includes(e.prog)).length;
const bestReps = (ex) => { let b = 0; for (const e of trLog()) for (const x of e.ex || []) if (x.id === ex) for (const s of x.sets || []) b = Math.max(b, s.reps || 0); return b; };
// les programmes qui contiennent des pompes (lus dans les données, pour suivre les ajouts futurs)
const PUSH_PROGS = PROGRAMS.filter((p) => p.days.some((d) => d.items.some((it) => it.ex === 'pompes'))).map((p) => p.id);
const MONT_N = INDEX.find((m) => m.id === 'montagne')?.count || 200;

// ---------- les parcours ----------
// step : { t: texte, v: () => valeur actuelle, n: valeur visée }. La dernière étape est la ligne d'arrivée.
// serves(a) : cette activité du catalogue fait avancer le parcours (le moteur la privilégie quand il est suivi).
export const PARCOURS = [
  { id: 'sv-conv', space: 'learn', icon: 'speech', lang: 'sv',
    t: 'Tenir une conversation simple en suédois', s: 'Les mots les plus utiles, puis des histoires à lire',
    finish: 'Tu connais 500 mots courants et tu as lu 3 histoires',
    steps: [{ t: '50 premiers mots', v: () => words('sv'), n: 50 }, { t: '150 mots', v: () => words('sv'), n: 150 }, { t: 'Une première histoire lue', v: () => stories('sv'), n: 1 }, { t: '300 mots', v: () => words('sv'), n: 300 }, { t: '500 mots et 3 histoires', v: () => Math.min(words('sv') / 500, stories('sv') / 3) * 500, n: 500 }],
    serves: (a) => a.dom === 'langue' && a.action?.code === 'sv' },
  { id: 'ru-story', space: 'learn', icon: 'book', lang: 'ru',
    t: 'Lire une histoire en russe', s: 'L’alphabet en chemin, puis tes premiers mots',
    finish: 'Tu lis une histoire entière en russe',
    steps: [{ t: '10 premiers mots', v: () => words('ru'), n: 10 }, { t: '30 mots : les histoires s’ouvrent', v: () => words('ru'), n: 30 }, { t: '60 mots', v: () => words('ru'), n: 60 }, { t: 'Une histoire lue en entier', v: () => stories('ru'), n: 1 }],
    serves: (a) => a.dom === 'langue' && a.action?.code === 'ru' },
  { id: 'pompes', space: 'body', icon: 'dumbbell',
    t: '10 pompes propres', s: 'Corps gainé, descente contrôlée, sur les genoux d’abord si besoin',
    finish: 'Une série de 10 pompes notée dans une séance',
    steps: [{ t: 'Une première séance avec des pompes', v: () => sessionsOf(PUSH_PROGS), n: 1 }, { t: 'Une série de 5', v: () => bestReps('pompes'), n: 5 }, { t: 'Une série de 8', v: () => bestReps('pompes'), n: 8 }, { t: 'Une série de 10', v: () => bestReps('pompes'), n: 10 }],
    serves: (a) => a.dom === 'corps' && PUSH_PROGS.includes(a.action?.id) },
  { id: 'epaule', space: 'body', icon: 'target',
    t: 'Épaule stable', s: 'Le programme épaule et le réveil des épaules, régulièrement',
    finish: '12 séances épaule ou réveil des épaules',
    steps: [{ t: '3 séances', v: () => sessionsOf(['epaule', 'matin']), n: 3 }, { t: '6 séances', v: () => sessionsOf(['epaule', 'matin']), n: 6 }, { t: '12 séances', v: () => sessionsOf(['epaule', 'matin']), n: 12 }],
    serves: (a) => a.id === 'c:epaule' || a.id === 'c:matin' },
  { id: 'montagne', space: 'both', icon: 'mountain',
    t: 'Prêt pour la haute montagne', s: 'Le savoir de l’alpinisme et un corps qui suit',
    finish: 'Toutes les cartes Alpinisme vues et 10 séances de corps',
    note: 'Ne remplace pas une formation avec un guide.',
    steps: [{ t: '40 cartes Alpinisme', v: () => cards('montagne'), n: 40 }, { t: '5 séances de corps', v: () => trLog().length, n: 5 }, { t: '120 cartes Alpinisme', v: () => cards('montagne'), n: 120 }, { t: '10 séances de corps', v: () => trLog().length, n: 10 }, { t: `Les ${MONT_N} cartes Alpinisme`, v: () => cards('montagne'), n: MONT_N }],
    serves: (a) => (a.dom === 'savoir' && a.action?.id === 'montagne') || (a.dom === 'corps' && /^(sm10|sm20|salle)/.test(a.action?.id || '')) },
];
const byId = (id) => PARCOURS.find((p) => p.id === id);

// ---------- avancement ----------
export function progressOf(p) {
  const steps = p.steps.map((s) => { const v = Math.max(0, s.v() || 0); return { t: s.t, v, n: s.n, done: v >= s.n }; });
  const frac = steps.reduce((a, s) => a + Math.min(1, s.v / s.n), 0) / steps.length;
  const next = steps.find((s) => !s.done) || null;
  return { steps, frac, pct: Math.round(frac * 100), next, done: !next };
}

// ---------- parcours suivis (au plus 2) ----------
export function loadParcours() { const s = read(KEY, null); return { active: Array.isArray(s?.active) ? s.active.filter(byId) : [], since: s?.since || {} }; }
export function activeParcours() { return loadParcours().active; }
export function follow(id) {
  const s = loadParcours();
  if (s.active.includes(id) || !byId(id)) return { ok: true, active: s.active };
  if (s.active.length >= MAX_ACTIVE) return { ok: false, active: s.active };
  const next = { active: [...s.active, id], since: { ...s.since, [id]: Date.now() } };
  write(KEY, next); return { ok: true, active: next.active };
}
export function unfollow(id) { const s = loadParcours(); const next = { ...s, active: s.active.filter((x) => x !== id) }; write(KEY, next); return next.active; }

// le parcours suivi que sert une activité du catalogue (pour le moteur), ou null
export function parcoursFor(a, active = activeParcours()) {
  for (const id of active) { const p = byId(id); if (p && p.serves(a)) return id; }
  return null;
}

// déverrouillage progressif, sans rien verrouiller : d'abord les parcours qui collent au profil et à ce qui est commencé ;
// les autres restent à un geste (« Voir les autres parcours »)
export function relevant(p, profile = {}) {
  if (activeParcours().includes(p.id)) return true;
  const langs = profile.langs || [], goals = profile.goals || [], zones = profile.zones || [], likes = profile.likes || [];
  if (p.lang) return langs.includes(p.lang) || words(p.lang) > 0 || goals.includes('langues') && p.lang === 'sv';
  if (p.id === 'pompes') return goals.includes('forme') || sessionsOf(PUSH_PROGS) > 0;
  if (p.id === 'epaule') return zones.includes('epaule') || sessionsOf(['epaule']) > 0;
  if (p.id === 'montagne') return likes.includes('montagne') || cards('montagne') > 0;
  return false;
}
export function inSpace(space) { return PARCOURS.filter((p) => p.space === space || p.space === 'both'); }
