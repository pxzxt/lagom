// Progrès offert + objectif proche (tâche 3), sur Maintenant.
// 1. Jauge de la semaine déjà entamée : avoir répondu au profil vaut 2 pas sur 10, dès le lundi.
//    Source : Nunes, J. C. et Drèze, X. (2006). The Endowed Progress Effect: How Artificial Advancement Increases Effort.
//    Journal of Consumer Research, 32(4), 504–512 (vérifié le 29/12/2026 sur IDEAS/RePEc et OUP) : une carte de fidélité
//    de 10 tampons avec 2 offerts est plus souvent remplie qu'une carte de 8 sans tampon offert.
// 2. Toujours un objectif à moins de 10 actions, calculé sur les vraies données de l'appareil
//    (mots d'une langue, cartes d'un savoir, séances de corps, défis relevés, ou la jauge elle-même).
import { loadEvents, langStatus, knowStatus, today, addDays, parseDay } from './life.js';
import { useState } from 'preact/hooks';
import { Cheer } from './celebrate.jsx';

export const WEEK_GOAL = 10, GIFT = 2;
const MILESTONES = [10, 25, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000];
const SMALL = [1, 3, 5, 10, 15, 20, 30, 40, 50, 75, 100];
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const next = (n, list) => list.find((m) => m > n);

// lundi de la semaine en cours (AAAA-MM-JJ)
export function weekStart(day = today()) { const d = parseDay(day).getDay(); return addDays(day, -((d + 6) % 7)); }
const dayOf = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// activités finies cette semaine : activités, défis, séries et sessions finies, tâches cochées, séances de corps
export function weekDone(events = loadEvents(), training = read('lagom-training-mirror', { log: [] }), day = today()) {
  const from = weekStart(day);
  const n = events.filter((e) => e && dayOf(e.t) >= from && dayOf(e.t) <= day && (e.type === 'do' || e.type === 'challenge-done' || e.type === 'task-done' || (e.type === 'session-end' && e.out?.done))).length;
  const t = (training.log || []).filter((x) => x.date >= from && x.date <= day).length;
  return n + t;
}
export function weekGauge(profile, events, training, day) {
  const gift = profile?.done ? GIFT : 0;
  const done = weekDone(events, training, day);
  return { gift, done, value: Math.min(WEEK_GOAL, gift + done), goal: WEEK_GOAL };
}

// l'objectif le plus proche (moins de 10 actions), ou null
export function nearGoal(profile, { events = loadEvents(), training = read('lagom-training-mirror', { log: [] }), langs = langStatus(), knows = knowStatus(), day = today() } = {}) {
  const c = [];
  const want = new Set((profile?.langs || []).filter((x) => x !== 'fr'));
  for (const l of langs) {
    if (!l.known && !want.has(l.code)) continue;
    const m = next(l.known, MILESTONES);
    if (m) c.push({ left: m - l.known, text: (k) => `Plus que ${k} mot${k > 1 ? 's' : ''} pour connaître ${m} mots en ${l.name.toLowerCase()}`, kind: 'lang', id: l.code });
  }
  for (const k of knows) {
    if (!k.seen) continue;
    const m = next(k.seen, MILESTONES);
    if (m) c.push({ left: m - k.seen, text: (n) => `Plus que ${n} carte${n > 1 ? 's' : ''} pour en connaître ${m} en « ${k.title} »`, kind: 'know', id: k.id });
  }
  const sessions = (training.log || []).length;
  if (sessions) { const m = next(sessions, SMALL); if (m) c.push({ left: m - sessions, text: (n) => `Plus que ${n} séance${n > 1 ? 's' : ''} de corps pour arriver à ${m}`, kind: 'corps' }); }
  const ch = events.filter((e) => e.type === 'challenge-done').length;
  if (ch) { const m = next(ch, SMALL); if (m) c.push({ left: m - ch, text: (n) => `Plus que ${n} défi${n > 1 ? 's' : ''} relevé${n > 1 ? 's' : ''} pour arriver à ${m}`, kind: 'defi' }); }
  const g = weekGauge(profile, events, training, day);
  if (g.value < g.goal) c.push({ left: g.goal - g.value, text: (n) => `Plus que ${n} activité${n > 1 ? 's' : ''} pour remplir ta semaine`, kind: 'week' });
  const ok = c.filter((x) => x.left > 0 && x.left < 10).sort((a, b) => a.left - b.left);
  if (!ok.length) return null;
  return { ...ok[0], label: ok[0].text(ok[0].left) };
}

// palier (tâche 18) : une seule fois par semaine, quand la semaine vient d'être remplie
function firstFull(full) {
  if (!full) return false;
  const w = weekStart();
  try { if (localStorage.getItem('lagom-cheer-week') === w) return false; localStorage.setItem('lagom-cheer-week', w); } catch (e) { return false; }
  return true;
}
export function WeekGoal({ profile }) {
  const g = weekGauge(profile);
  const near = nearGoal(profile);
  const full = g.value >= g.goal;
  const [cheer] = useState(() => firstFull(full));
  return (
    <section class="paper sh-box wk" aria-label="Ta semaine">
      {cheer && <Cheer kind="palier" />}
      <div class="wk-head"><p class="sh-kicker">Ta semaine</p><p class="wk-n num">{g.value} / {g.goal}</p></div>
      <div class="wk-bar" role="progressbar" aria-valuemin="0" aria-valuemax={g.goal} aria-valuenow={g.value}>
        {Array.from({ length: g.goal }, (_, i) => <i class={i < g.gift ? 'gift' : i < g.value ? 'on' : ''} />)}
      </div>
      <p class="sh-note wk-note">{full ? 'Semaine remplie. Tout ce que tu fais en plus, c’est du bonus.' : g.gift && g.done === 0 ? 'Tu as déjà deux pas d’avance : ton profil compte. La suite, c’est une activité à la fois.' : `${g.done} activité${g.done > 1 ? 's' : ''} finie${g.done > 1 ? 's' : ''} cette semaine${g.gift ? ', plus tes deux pas d’avance' : ''}.`}</p>
      {near && <p class="wk-near" data-kind={near.kind}>{near.label}.</p>}
    </section>
  );
}
