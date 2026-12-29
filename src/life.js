// Lagom « vie » : profil, agenda, liste perso, mesure, et le moteur qui propose quoi faire maintenant.
// Tout reste sur l'appareil (localStorage, petites données).
import { laboBias } from './labo.js';
import { LANGS } from './lang.js';
import INDEX from './know-index.json';
import { PROGRAMS } from './training-data.js';
import { CHALLENGES, CH_ICON } from './challenges.js';
import { DISCOVER, TAG_FR, LIKE_TAG, GOAL_TAG } from './discover.js';
import { ACTIVITIES } from './activities.js';
import { activeParcours, parcoursFor } from './parcours.js';
import { learn2, adjust as adjustL2, hourModel, peaks, reminderAt, mrtDraw, MRT_KEY, levelFor } from './engine2/level2.js';
import { rank as rankV2, rng as rngV2, partOf as partOfV2, understood as understoodV2, MOODS } from './engine2/index.js';
export { MOODS };
export { TUNE as ENGINE2_TUNE } from './engine2/index.js';
export { TUNE2 as ENGINE3_TUNE } from './engine2/level2.js';
export { TUNE4 as ENGINE4_TUNE } from './engine2/bandit.js';
import { learnBandit, domainMultipliers, whyText as banditWhy } from './engine2/bandit.js';
// pics d'envie et heure du seul rappel du jour (minutes depuis minuit), appris sur l'appareil
// le seul rappel du jour (option) : un événement de calendrier quotidien à l'heure du pic, avec l'alarme 10 min avant
// (exportIcs met toujours l'alarme à -10 min) et la proposition déjà prête dans le titre
export function peakReminder(profile, at = new Date()) {
  const { peaks: pk, reminder } = cravingPeaks([0, 6].includes(at.getDay()));
  if (reminder == null) return null;
  const h = pk[0].h; const top = suggest({ profile, hour: h, count: 1, avail: 15 })[0];
  const d = new Date(at); if (d.getHours() * 60 + d.getMinutes() >= reminder) d.setDate(d.getDate() + 1);
  return { id: 'lagom-peak-' + h, date: ymd(d), time: pad(h) + ':00', dur: 15, repeat: 'daily', remind: fromMin(reminder), title: top ? `Lagom : ${top.title}` : 'Lagom : 10 minutes pour toi' };
}
// règle des 85 % pour un module de savoir : 'plus-dur' | 'normal' | 'plus-facile' (night/MOTEUR-V2.md §10.3)
export const knowLevel = (modId) => levelFor(loadFineEvents(), 'know:' + modId + ':').level;
export function mrtSummary() { const L = learn2(loadEvents()); return { ...L.mrt, weight: L.mrtW }; }
export function cravingPeaks(weekend = [0, 6].includes(new Date().getDay())) { const pk = peaks(hourModel(loadEvents()), weekend); return { peaks: pk, reminder: reminderAt(pk) }; }

// ---------- stockage ----------
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

export const DEFAULT_PROFILE = { name: '', wake: '07:00', sleep: '23:00', goals: [], material: [], langs: [], zones: [], likes: [], done: false };
export const loadProfile = () => ({ ...DEFAULT_PROFILE, ...read('lagom-profile', {}) });
export const saveProfile = (p) => write('lagom-profile', p);
export const loadTasks = () => read('lagom-tasks', []);
export const saveTasks = (t) => write('lagom-tasks', t);
export const loadPerso = () => read('lagom-perso', []);
export const savePerso = (t) => write('lagom-perso', t);
export const loadCheckin = () => { const c = read('lagom-checkin', null); return c && Date.now() - c.t < 3 * 3600e3 ? c : null; };
export const saveCheckin = (c) => write('lagom-checkin', { ...c, t: Date.now() });

// mesure : chaque action importante est comptée sur l'appareil (plan de mesure du master prompt)
// Journal d'événements v1 (tâche 1). Chaque événement :
//   { v: 1, device, t, type, kind, ctx: { part, place, energy, free_min }, act: { id, dom, rank, reason },
//     out: { choice, done, min, score, … }, feeling }
// `kind` est le type v1 : urge | shown | choice | result | transfer | feeling | session_end.
// `type` garde le nom historique (show, start, do, skip…) et les champs à plat (id, dom, min, place, energy) restent :
// tout ce qui lisait `lagom-events` continue de marcher, et les anciens événements restent lisibles tels quels.
// Jamais de zone du corps ici ; rien ne quitte l'appareil.
// Les réponses exercice par exercice (temps de réponse, type d'erreur, confiance) vont dans `lagom-events-fine`,
// pour ne pas pousser hors du journal l'historique dont le moteur a besoin.
export const loadEvents = () => read('lagom-events', []);
export const loadFineEvents = () => read('lagom-events-fine', []);
const BODY_KEYS = ['zone', 'zones', 'area', 'areas', 'muscle', 'muscles', 'body'];
const NESTED = ['ctx', 'act', 'out', 'feeling', 'kind'];
const KIND = { show: 'shown', do: 'result', stop: 'result', 'challenge-done': 'result', 'task-done': 'result', answer: 'result', feeling: 'feeling', 'session-end': 'session_end', transfer: 'transfer', urge: 'urge' };
const OUT = {
  start: (a) => ({ choice: 'do' }), open: () => ({ choice: 'open' }), skip: () => ({ choice: 'skip' }), plan: () => ({ choice: 'plan' }),
  'challenge-no': () => ({ choice: 'no' }), 'challenge-swap': () => ({ choice: 'swap' }),
  do: (a) => ({ done: true, min: a.min ?? null }), stop: () => ({ done: false }), 'challenge-done': () => ({ done: true }), 'task-done': () => ({ done: true }),
};
const randHex = () => { try { return [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join(''); } catch (e) { return (Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2)).slice(0, 16); } };
// identifiant aléatoire de l'appareil : ne dit rien de la personne, sert seulement à distinguer deux appareils dans un export
// stocké brut (sans JSON), le même que lit src/telemetry.js
export function deviceId() {
  try { let d = localStorage.getItem('lagom-device'); if (d && d[0] === '"') { d = JSON.parse(d); localStorage.setItem('lagom-device', d); } if (!d) { d = randHex(); localStorage.setItem('lagom-device', d); } return d; } catch (e) { return 'local'; }
}
export function makeEvent(type, a = {}) {
  const flat = {};
  for (const [k, v] of Object.entries(a)) if (!BODY_KEYS.includes(k) && !NESTED.includes(k)) flat[k] = v;
  const ck = loadCheckin() || {};
  const ctx = { part: partOf(new Date().getHours()), place: a.place ?? ck.place ?? null, energy: a.energy ?? ck.energy ?? null, free_min: a.free_min ?? a.avail ?? null, ...(a.ctx || {}) };
  const ev = { ...flat, v: 1, device: deviceId(), t: Date.now(), type, kind: a.kind || KIND[type] || 'choice', ctx };
  if (a.id != null || a.dom != null || a.act) ev.act = { id: a.id ?? null, dom: a.dom ?? null, rank: a.rank ?? null, reason: a.reason ?? null, ...(a.act || {}) };
  const out = { ...(OUT[type] ? OUT[type](a) : {}), ...(a.out || {}) };
  if (Object.keys(out).length) ev.out = out;
  if (a.feeling != null) ev.feeling = a.feeling;
  for (const k of ['act', 'out', 'ctx']) if (ev[k]) for (const b of BODY_KEYS) delete ev[k][b];
  return ev;
}
export function track(type, a = {}) {
  const ev = loadEvents();
  ev.push(makeEvent(type, a));
  write('lagom-events', ev.slice(-3000));
}
// une réponse à un exercice : temps de réponse (ms), juste ou non, type d'erreur, confiance déclarée
export function trackAnswer(a = {}) {
  const ev = loadFineEvents();
  ev.push(makeEvent('answer', a));
  write('lagom-events-fine', ev.slice(-4000));
}
export const allEvents = () => [...loadEvents(), ...loadFineEvents()].sort((x, y) => x.t - y.t);
// efface le journal (et seulement lui) : langues, savoirs, profil et agenda ne bougent pas
export function clearEvents() { try { localStorage.removeItem('lagom-events'); localStorage.removeItem('lagom-events-fine'); } catch (e) {} }
export function exportEvents() {
  const data = { app: 'lagom', format: 'events-v1', exported: new Date().toISOString(), device: deviceId(), events: allEvents() };
  try {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `lagom-donnees-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (e) {}
  return data;
}
// une fois sur N : compteur gardé sur l'appareil, pour ne pas lasser (la 1re fois compte)
export function onceEvery(key, n) { const c = (read('lagom-every-' + key, 0) || 0) + 1; write('lagom-every-' + key, c); return c % n === 1 || n === 1; }
// ressenti : une fois par jour, après une activité finie
export function feelingDue() {
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const ev = loadEvents().filter((e) => e.t >= +t0);
  return ev.some((e) => e.type === 'do' || e.type === 'challenge-done') && !ev.some((e) => e.type === 'feeling' || e.type === 'feeling-later');
}

// a name already given in a language (older installs)
export function knownName() {
  for (const l of Object.values(LANGS)) { const s = read(`${l.storeKey}-mirror`, null); if (s?.settings?.name) return s.settings.name; }
  return '';
}

// ---------- dates ----------
export const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());
export const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return ymd(d); };
export const toMin = (hhmm) => { const [h, m] = (hhmm || '0:0').split(':').map(Number); return h * 60 + m; };
export const fromMin = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export const DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
export const DAYS_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const longDate = (s) => { const d = parseDay(s); return `${DAYS_LONG[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
export const fmtDur = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + pad(m % 60) : ''}`);

// ---------- agenda ----------
export const REPEATS = [['none', 'Une fois'], ['daily', 'Chaque jour'], ['weekdays', 'En semaine'], ['weekly', 'Chaque semaine'], ['monthly', 'Chaque mois']];
export const CATS = [['perso', 'Perso'], ['travail', 'Travail'], ['maison', 'Maison'], ['sport', 'Sport'], ['sante', 'Santé'], ['apprendre', 'Apprendre'], ['social', 'Social']];

export function occurs(t, day) {
  if (day < t.date || (t.skip && t.skip[day])) return false;
  if (t.until && day > t.until) return false;
  const d = parseDay(day), s = parseDay(t.date);
  switch (t.repeat) {
    case 'daily': return true;
    case 'weekdays': return d.getDay() >= 1 && d.getDay() <= 5;
    case 'weekly': return d.getDay() === s.getDay();
    case 'monthly': return d.getDate() === s.getDate();
    default: return day === t.date;
  }
}
export const tasksOn = (tasks, day) => tasks.filter((t) => occurs(t, day)).sort((a, b) => (a.time ? toMin(a.time) : 9999) - (b.time ? toMin(b.time) : 9999));

// free slots of at least `min` minutes between wake and sleep, around timed tasks; from now on for today
export function freeSlots(tasks, day, profile, min = 10) {
  const wake = toMin(profile.wake), sleep = toMin(profile.sleep) || 24 * 60;
  let start = wake;
  if (day === today()) start = Math.max(wake, Math.ceil(nowMin() / 5) * 5);
  const busy = tasksOn(tasks, day).filter((t) => t.time).map((t) => [toMin(t.time), toMin(t.time) + (t.dur || 30)]).sort((a, b) => a[0] - b[0]);
  const out = [];
  let cur = start;
  for (const [a, b] of busy) {
    if (a - cur >= min) out.push([cur, a]);
    cur = Math.max(cur, b);
  }
  if (sleep - cur >= min) out.push([cur, sleep]);
  return out;
}
// the slot we are in right now (or the next one), for Maintenant
export function currentSlot(tasks, profile) {
  const s = freeSlots(tasks, today(), profile, 5);
  const n = nowMin();
  const inNow = s.find(([a, b]) => a <= n + 5 && b > n);
  return inNow ? { from: Math.max(n, inNow[0]), to: inNow[1], now: true } : s[0] ? { from: s[0][0], to: s[0][1], now: false } : null;
}

// a calendar file the iPad's Calendar opens, with an alarm 10 minutes before
export function exportIcs(list, name = 'lagom') {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const rr = { daily: 'RRULE:FREQ=DAILY', weekdays: 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: 'RRULE:FREQ=WEEKLY', monthly: 'RRULE:FREQ=MONTHLY' };
  const esc = (s) => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lagom//FR'];
  for (const t of list) {
    const d = t.date.replace(/-/g, '');
    lines.push('BEGIN:VEVENT', `UID:${t.id}@lagom`, `DTSTAMP:${stamp}`, `SUMMARY:${esc(t.title)}`);
    if (t.time) {
      const s = toMin(t.time), e = s + (t.dur || 30);
      lines.push(`DTSTART:${d}T${t.time.replace(':', '')}00`, `DTEND:${d}T${fromMin(Math.min(e, 23 * 60 + 59)).replace(':', '')}00`);
      lines.push('BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t.title)}`, 'END:VALARM');
    } else lines.push(`DTSTART;VALUE=DATE:${d}`);
    if (rr[t.repeat]) lines.push(rr[t.repeat]);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  const href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  const a = document.createElement('a'); a.href = href; a.download = `${name}.ics`;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(href); a.remove(); }, 4000);
}

// ---------- profil : choix proposés ----------
export const GOALS = [['culture', 'Plus cultivé'], ['forme', 'En forme'], ['langues', 'Les langues'], ['social', 'À l’aise avec les gens'], ['orga', 'Mieux organisé'], ['skills', 'Des skills utiles'], ['calme', 'Plus calme']];
export const MATERIAL = [['rien', 'Rien'], ['elastiques', 'Élastiques'], ['halteres', 'Haltères'], ['salle', 'Salle de sport']];
export const ZONES = [['epaule', 'Épaule'], ['nuque', 'Nuque'], ['dos', 'Bas du dos'], ['genou', 'Genou'], ['poignet', 'Poignet']];
export const LIKES = [['lecture', 'Lire'], ['dehors', 'Être dehors'], ['musique', 'Musique'], ['cuisine', 'Cuisiner'], ['montagne', 'Montagne'], ['ecrire', 'Écrire'], ['gens', 'Voir du monde']];
export const PLACES = [['maison', 'Maison'], ['salle', 'Salle'], ['dehors', 'Dehors'], ['transports', 'Transports'], ['bureau', 'Bureau']];
export const ENERGY = [[1, 'Fatigué'], [2, 'Normal'], [3, 'En forme']];
export const theLang = (n) => (/^[aeiouy]/.test(n) ? `l’${n}` : `le ${n}`);
export const LANG_FR = { sv: 'suédois', ru: 'russe', fr: 'français', it: 'italien', es: 'espagnol', zh: 'chinois', en: 'anglais' };

// ---------- ce qui est dû, lu dans chaque module ----------
function dueOf(s) { const now = Date.now(); return (s?.introduced || []).filter((id) => s.cards?.[id] && s.cards[id].due <= now).length; }
export function langStatus() {
  return Object.values(LANGS).map((l) => { const s = read(`${l.storeKey}-mirror`, null); return { code: l.code, name: LANG_FR[l.code], native: l.native, known: s?.introduced?.length || 0, due: dueOf(s) }; });
}
export function knowStatus() {
  return INDEX.map((m) => { const s = read(`lagom-know-${m.id}-mirror`, null); return { id: m.id, title: m.title, seen: s?.introduced?.length || 0, due: dueOf(s) }; });
}
function trainingState() { return read('lagom-training-mirror', { log: [], next: {} }); }
const progMin = (id) => { const p = PROGRAMS.find((x) => x.id === id); const m = p && /(\d+) min/.exec(p.place); return m ? +m[1] : 30; };

const KNOW_GOAL = { networking: 'social', quotidien: 'orga', finances: 'skills', montagne: 'skills', culturesport: 'culture', escalade: 'skills', skirando: 'skills', voile: 'skills', parapente: 'skills', surf: 'skills', plongee: 'skills', culture: 'culture', pensee: 'culture', art: 'culture', vin: 'culture' };

// ---------- défis du jour : une action concrète, hors de l'écran ----------
// Défi du jour : choisi selon le profil (âge, situation, niveau voulu), les objectifs,
// et ce que la personne a relevé ou refusé. Le niveau monte quand elle enchaîne.
const CH_GOAL = { social: 'social', orga: 'orga', argent: 'orga', travail: 'orga', etudes: 'culture', forme: 'forme', culture: 'culture', langues: 'langues', calme: 'calme', skills: 'skills' };
const VIBE_LEVEL = { doux: 1, ambitieux: 2, audace: 3 };
export function challengeLevel(profile) {
  const base = VIBE_LEVEL[profile.vibe] || 2;
  const ev = loadEvents().filter((e) => e.type === 'challenge-done' && Date.now() - e.t < 30 * 864e5);
  const atOrAbove = ev.filter((e) => (e.lv || 1) >= base).length;
  return Math.min(3, base + (atOrAbove >= 4 ? 1 : 0));
}
export function challengeTaste() {
  const sc = {};
  for (const e of loadEvents()) {
    if (Date.now() - e.t > 60 * 864e5 || !e.dom) continue;
    if (e.type === 'challenge-done') sc[e.dom] = (sc[e.dom] || 0) + 1;
    if (e.type === 'challenge-no') sc[e.dom] = (sc[e.dom] || 0) - 1.5;
  }
  return sc;
}
export function dailyChallenge(profile, shift = 0) {
  const goals = new Set(profile.goals || []);
  const ev = loadEvents();
  const recent = new Set(ev.filter((e) => e.type === 'challenge-done' && Date.now() - e.t < 30 * 864e5).map((e) => e.id));
  const refused = new Set(ev.filter((e) => e.type === 'challenge-no').map((e) => e.id));
  const lv = challengeLevel(profile), taste = challengeTaste();
  const lang = (profile.langs || []).filter((c) => c !== 'fr')[0];
  const pool = CHALLENGES.filter((c) => !refused.has(c.id) && !recent.has(c.id)
    && (!c.life || (profile.life && c.life.includes(profile.life)))
    && (!c.age || (profile.age && c.age.includes(profile.age)))
    && (!c.lang || lang)).map((c) => {
    let w = 1;
    if (goals.has(CH_GOAL[c.d])) w += 1.5;
    if (c.life || c.age) w += 1.2; // fait pour sa situation
    if (c.d === 'social' && profile.social) w += { seul: -0.8, duo: 0.3, groupe: 0.8 }[profile.social] || 0;
    if (c.d === 'calme' && profile.frein === 'stress') w += 0.8;
    w += Math.max(-2, Math.min(3, (taste[c.d] || 0) * 0.6));
    const gap = Math.abs(c.l - lv); w += gap === 0 ? 1.5 : gap === 1 ? 0.2 : -2;
    return { c, w: Math.max(0.05, w) };
  });
  if (!pool.length) return null;
  pool.sort((x, y) => (y.w + hash(x.c.id + today())) - (x.w + hash(y.c.id + today())));
  const top = pool.slice(0, 6);
  const { c } = top[(Math.floor(hash('défi' + today()) * 3) + shift) % top.length];
  return { id: c.id, dom: c.d, lv: c.l, icon: CH_ICON[c.d], why: c.why, text: c.t.replace('{lang}', LANG_FR[lang] || '') };
}
export function challengeDone(id) { return loadEvents().some((e) => e.type === 'challenge-done' && e.id === id && ymd(new Date(e.t)) === today()); }

// ---------- catalogue des activités ----------
// dom: langue | savoir | corps | vie | perso ; energy: énergie minimale ; places: où c'est possible ; screen: sur l'écran ou non
const ALL = ['maison', 'salle', 'dehors', 'transports', 'bureau'];
const LIFE = [
  { id: 'v:marche', title: 'Marcher dehors, sans écouteurs', why: 'Le meilleur reset pour la tête', min: 20, dom: 'vie', energy: 1, places: ['maison', 'bureau', 'dehors'], screen: false, like: 'dehors' },
  { id: 'v:air', title: 'Sortir prendre l’air', why: 'Cinq minutes loin de l’écran', min: 5, dom: 'vie', energy: 1, places: ['maison', 'bureau', 'salle'], screen: false },
  { id: 'v:respire', title: 'Respirer lentement', why: '4 secondes inspirer, 6 expirer', min: 3, dom: 'vie', energy: 1, places: ALL, screen: false, goal: 'calme' },
  { id: 'v:lire', title: 'Lire un livre', why: 'Vingt pages au lieu de vingt vidéos', min: 20, dom: 'vie', energy: 1, places: ['maison', 'transports', 'dehors'], screen: false, like: 'lecture', goal: 'culture' },
  { id: 'v:ranger', title: 'Ranger une seule zone', why: 'Un tiroir, une étagère, un bureau', min: 10, dom: 'vie', energy: 2, places: ['maison', 'bureau'], screen: false, goal: 'orga' },
  { id: 'v:appel', title: 'Appeler un proche', why: 'Quelqu’un à qui tu penses sans le dire', min: 10, dom: 'vie', energy: 1, places: ['maison', 'dehors', 'transports'], screen: false, goal: 'social', like: 'gens' },
  { id: 'v:message', title: 'Écrire à quelqu’un de perdu de vue', why: 'Un message sincère, deux phrases', min: 3, dom: 'vie', energy: 1, places: ALL, screen: true, goal: 'social' },
  { id: 'v:demain', title: 'Préparer demain', why: 'Trois priorités dans ta journée de demain', min: 5, dom: 'vie', energy: 1, places: ALL, screen: true, goal: 'orga', action: { kind: 'tab', tab: 'day', tomorrow: true } },
  { id: 'v:journal', title: 'Noter trois choses de ta journée', why: 'Ce qui s’est bien passé, ce que tu as appris', min: 5, dom: 'vie', energy: 1, places: ['maison', 'transports'], screen: false, like: 'ecrire' },
  { id: 'v:cuisine', title: 'Cuisiner un vrai repas', why: 'Mieux qu’une livraison, et ça se partage', min: 30, dom: 'vie', energy: 2, places: ['maison'], screen: false, like: 'cuisine' },
  { id: 'v:eau', title: 'Un verre d’eau et se lever', why: 'Le corps n’aime pas rester assis', min: 2, dom: 'vie', energy: 1, places: ['bureau', 'maison'], screen: false },
  { id: 'v:musique', title: 'Écouter un album en entier', why: 'Sans rien faire d’autre', min: 40, dom: 'vie', energy: 1, places: ['maison', 'transports'], screen: false, like: 'musique' },
];

// what can be done now, with a reason each
export function catalog(profile) {
  const out = [];
  const mat = new Set(profile.material || []);
  // langues : celles commencées et celles choisies au profil
  for (const l of langStatus()) {
    const wanted = (profile.langs || []).includes(l.code);
    if (!l.known && !wanted) continue;
    if (l.due) out.push({ id: `l:rev:${l.code}`, title: `Réviser ${theLang(l.name)}`, why: `${l.due} mot${l.due > 1 ? 's' : ''} à revoir`, min: Math.min(15, Math.max(4, Math.ceil(l.due / 4))), dom: 'langue', energy: 1, places: ['maison', 'transports', 'bureau', 'dehors'], screen: true, due: 2, dueN: l.due, action: { kind: 'lang', code: l.code, start: 'round' } });
    out.push({ id: `l:new:${l.code}`, title: l.known ? `Nouveaux mots en ${l.name}` : `Commencer ${theLang(l.name)}`, why: l.known ? `${l.known} mots appris` : 'Les mots les plus utiles d’abord', min: 8, dom: 'langue', energy: 2, places: ['maison', 'transports', 'bureau'], screen: true, action: { kind: 'lang', code: l.code, start: 'round' } });
    if (l.due) out.push({ id: `l:q3:${l.code}`, title: `3 minutes de ${l.name}`, why: 'Révisions express, juste ce qui est dû', min: 3, dom: 'langue', energy: 1, places: ['maison', 'transports', 'bureau', 'dehors'], screen: true, action: { kind: 'lang', code: l.code, start: 'quick3' } });
    if (l.known) out.push({ id: `l:q5:${l.code}`, title: `5 minutes de ${l.name}`, why: '3 mots nouveaux et quelques révisions', min: 5, dom: 'langue', energy: 1, places: ['maison', 'transports', 'bureau'], screen: true, action: { kind: 'lang', code: l.code, start: 'quick5' } });
    if (l.known >= 30) out.push({ id: `l:story:${l.code}`, title: `Lire une histoire en ${l.name}`, why: 'Avec les mots que tu connais', min: 10, dom: 'langue', energy: 1, places: ['maison', 'transports'], screen: true, action: { kind: 'lang', code: l.code, start: 'stories' } });
  }
  // savoirs
  for (const m of knowStatus()) {
    if (m.due) out.push({ id: `k:rev:${m.id}`, title: `Réviser : ${m.title}`, why: `${m.due} carte${m.due > 1 ? 's' : ''} à revoir`, goal: KNOW_GOAL[m.id], min: Math.min(12, Math.max(3, Math.ceil(m.due / 3))), dom: 'savoir', energy: 1, places: ALL, screen: true, due: 2, dueN: m.due, action: { kind: 'know', id: m.id } });
    out.push({ id: `k:new:${m.id}`, title: m.seen ? `6 nouvelles cartes : ${m.title}` : `Découvrir : ${m.title}`, why: m.seen ? `${m.seen} cartes vues` : 'Un nouveau domaine', min: 6, dom: 'savoir', energy: 1, places: ALL, screen: true, action: { kind: 'know', id: m.id }, like: m.id === 'montagne' ? 'montagne' : undefined, goal: KNOW_GOAL[m.id] });
  }
  // corps
  const tr = trainingState();
  const trainedToday = tr.log.some((e) => e.date === today());
  const zones = new Set(profile.zones || []);
  out.push({ id: 'c:matin', title: 'Matin : réveiller les épaules', why: 'L’ange dos au mur et 5 mouvements', min: progMin('matin'), dom: 'corps', energy: 1, places: ['maison', 'salle', 'bureau'], screen: true, action: { kind: 'prog', id: 'matin' }, morning: true });
  out.push({ id: 'c:soir', title: 'Soir : relâcher les épaules', why: 'Nuque et omoplates, puis respiration lente', min: progMin('soir'), dom: 'corps', energy: 1, places: ['maison'], screen: true, action: { kind: 'prog', id: 'soir' }, evening: true });
  out.push({ id: 'c:pause', title: 'Pause bureau : 2 minutes', why: 'La nuque déteste l’immobilité', min: 2, dom: 'corps', energy: 1, places: ['bureau', 'maison', 'transports'], screen: true, action: { kind: 'prog', id: 'pause' }, daytime: true });
  out.push({ id: 'c:nuque', title: 'Routine nuque et haut du dos', why: zones.has('nuque') ? 'Ta zone sensible' : 'Relâcher puis renforcer', min: progMin('nuque'), dom: 'corps', energy: 1, places: ['maison', 'bureau', 'salle'], screen: true, action: { kind: 'prog', id: 'nuque' }, zone: 'nuque' });
  out.push({ id: 'c:souplesse', title: 'Souplesse : tout le corps', why: 'Douze étirements doux', min: progMin('souplesse'), dom: 'corps', energy: 1, places: ['maison', 'salle'], screen: true, action: { kind: 'prog', id: 'souplesse' }, evening: true });
  if (zones.has('epaule') || activeParcours().includes('epaule')) out.push({ id: 'c:epaule', title: 'Routine épaule', why: 'Stabilité et mobilité', min: progMin('epaule'), dom: 'corps', energy: 1, places: ['maison', 'salle'], screen: true, action: { kind: 'prog', id: 'epaule' }, zone: 'epaule' });
  out.push({ id: 'c:sm5', title: 'Réveil express, sans matériel', why: 'Cinq minutes pour tout le corps', min: 5, dom: 'corps', energy: 1, places: ['maison', 'dehors', 'salle'], screen: true, action: { kind: 'prog', id: 'sm5' } });
  if (!trainedToday) {
    out.push({ id: 'c:sm10', title: 'Circuit sans matériel', why: 'Jambes, poussée, dos, gainage', min: 10, dom: 'corps', energy: 2, places: ['maison', 'dehors', 'salle'], screen: true, action: { kind: 'prog', id: 'sm10' } });
    out.push({ id: 'c:sm20', title: 'Séance au poids du corps', why: 'Une vraie séance, sans salle', min: 20, dom: 'corps', energy: 2, places: ['maison', 'dehors'], screen: true, action: { kind: 'prog', id: 'sm20' } });
    if (mat.has('salle')) { const last = [...tr.log].reverse().find((e) => /^salle/.test(e.prog || '')); const pid = last?.prog || 'salle3'; out.push({ id: `c:${pid}`, title: 'Ta séance de salle', why: 'Prochaine séance du programme', min: progMin(pid), dom: 'corps', energy: 3, places: ['salle'], screen: true, action: { kind: 'prog', id: pid } }); }
    if (mat.has('halteres') || mat.has('elastiques')) out.push({ id: 'c:maison', title: 'Séance à la maison', why: 'Haltères et élastiques', min: progMin('maison'), dom: 'corps', energy: 2, places: ['maison'], screen: true, action: { kind: 'prog', id: 'maison' } });
  }
  // hors écran
  for (const a of LIFE) out.push({ ...a, action: a.action || { kind: 'timer' } });
  // le grand catalogue hors écran (src/activities.js) ; le matériel de sport est filtré selon le profil
  for (const a of ACTIVITIES) if (!a.gear.some((g) => (g === 'elastiques' || g === 'halteres' || g === 'salle') && !mat.has(g)) && !a.avoid.some((z) => zones.has(z))) out.push({ ...a, action: { kind: 'timer' } });
  // liste perso
  for (const p of loadPerso()) out.push({ id: `p:${p.id}`, title: p.title, why: 'De ta liste', min: p.min || 15, dom: 'perso', energy: p.energy || 1, places: p.places?.length ? p.places : ALL, screen: false, action: { kind: 'timer' }, mine: true, tag: p.tag });
  return out;
}

// ---------- avancement réel : une activité ne disparaît que quand elle est faite ----------
const dayStart = () => new Date().setHours(0, 0, 0, 0);
const reviewedToday = (st) => Object.values(st?.cards || {}).filter((c) => (c.last_review || 0) >= dayStart()).length;
export function startedToday() { const t0 = dayStart(); return new Set(loadEvents().filter((e) => e.type === 'start' && e.t >= t0).map((e) => e.id)); }
const stateKey = (act) => (act.kind === 'know' ? `lagom-know-${act.id}-mirror` : act.kind === 'lang' ? `${LANGS[act.code]?.storeKey}-mirror` : null);
// what the module looked like when « Faire » was touched, to measure what was done since
export function baseOf(a) { const k = stateKey(a.action || {}); if (!k) return {}; const st = read(k, null); return { intro: st?.introduced?.length || 0, rev: reviewedToday(st) }; }
function lastStart(id) { const t0 = dayStart(); return loadEvents().filter((e) => e.type === 'start' && e.id === id && e.t >= t0).pop(); }
export function progressOf(a) {
  const act = a.action || {};
  if (act.kind === 'know' || act.kind === 'lang') {
    const st = read(stateKey(act), null); const b = lastStart(a.id)?.base || { intro: 0, rev: 0 };
    const n = Math.max(0, (st?.introduced?.length || 0) - (b.intro || 0)) + Math.max(0, reviewedToday(st) - (b.rev || 0));
    if (/:rev:/.test(a.id)) { const due = dueOf(st); return { n, total: Math.max(1, n + due), complete: due === 0 }; }
    if (/:story:/.test(a.id)) return null;
    const total = act.kind === 'know' ? 6 : 10;
    return { n: Math.min(n, total), total, complete: n >= total };
  }
  if (act.kind === 'prog') { const ok = trainingState().log.some((e) => e.date === today() && e.prog === act.id); return { n: ok ? 1 : 0, total: 1, complete: ok }; }
  return null;
}
// when a started activity is actually finished, it counts in the day's review
function syncCompletions(profile) {
  const started = startedToday(); if (!started.size) return;
  const t0 = dayStart(); const doneIds = new Set(loadEvents().filter((e) => e.type === 'do' && e.t >= t0).map((e) => e.id));
  for (const a of catalog(profile)) if (started.has(a.id) && !doneIds.has(a.id)) { const p = progressOf(a); if (p?.complete) track('do', { id: a.id, dom: a.dom, min: a.min }); }
}

// ---------- le moteur ----------
const GOAL_DOM = { culture: 'savoir', forme: 'corps', langues: 'langue', social: 'vie', orga: 'vie', skills: 'savoir', calme: 'vie' };
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; }

// moteur v2 (night/MOTEUR-V2.md) : mêmes filtres durs, puis apprentissage, exploration et explication
export const engineOf = (profile) => profile.engine || ENGINE_DEFAULT;
export const ENGINE_DEFAULT = 'v2';   // décision de Tyvan le 29.12 (simulation : +21 % d'acceptation)
function suggestV2({ profile, place, energy, avail, exclude, count, hour, mood }) {
  const started = startedToday();
  const all = loadEvents();
  const t0 = dayStart();
  const doneToday = new Set(all.filter((e) => e.type === 'do' && e.t >= t0).map((e) => e.id));
  const refused = new Set(all.filter((e) => e.type === 'challenge-no' || e.type === 'not-for-me').map((e) => e.id));
  const minutesToday = all.filter((e) => e.type === 'do' && e.t >= t0).reduce((m, e) => m + (e.min || 0), 0);
  const cands = [];
  for (const a of catalog(profile)) {
    if (exclude.includes(a.id) || doneToday.has(a.id) || refused.has(a.id)) continue;
    if (a.min > avail || !a.places.includes(place) || a.energy > energy) continue;
    if (minutesToday >= 30 && a.screen && !a.evening) continue; // après 30 min : hors écran ou clôture
    if (started.has(a.id)) { a.progress = progressOf(a); a.started = true; }
    cands.push(a);
  }
  const now = Date.now();
  const ctx = { t: now, part: partOfV2(hour), place, energy, mood: mood || null, free_min: avail, minutes_today: minutesToday, goals: profile.goals || [] };
  // parcours suivis (tâche 19) : le moteur privilégie les activités qui les font avancer (part « but » du score v2)
  const pcs = activeParcours(); if (pcs.length) { ctx.parcours = pcs; for (const a of cands) { const pc = parcoursFor(a, pcs); if (pc) a.parcours = pc; } }
  const seed = Math.floor(hash(today() + hour + place + energy + (mood || '') + exclude.join()) * 4294967296);
  const evs = withMood(all.filter((e) => now - e.t < 120 * 864e5));
  // v3 = v2 + niveau supérieur (enchaînements, satiété, valeur à long terme, démarrage à froid) : night/MOTEUR-V2.md §10
  const opts = { count, random: rngV2(seed) };
  let arm = null;
  const eng = engineOf(profile);
  if (eng === 'v3' || eng === 'v4') {
    const L2 = learn2(evs, now);
    // micro-randomisation : à 10 % des moments de décision, une variante tirée au hasard (night/MOTEUR-V2.md §10.2)
    arm = mrtDraw(rngV2(seed ^ 0x5bd1e995), Number(read('lagom-mrt-p', 0.1)));
    opts.adjust = (a, c) => adjustL2(a, L2, { ...c, mrtArm: arm }, profile);
  }
  // v4 = v3 + bandit contextuel bayésien (night/MOTEUR-V2.md §11) : un tirage de Thompson par domaine
  if (eng === 'v4' && cands.length) {
    const B = learnBandit(evs, now, profile);
    const D = domainMultipliers(B, [...new Set(cands.map((a) => a.dom))], ctx, rngV2(seed ^ 0x2545f491));
    const base = opts.adjust;
    opts.adjust = (a, c) => { const j = base(a, c); return { mul: j.mul * (D.mul[a.dom] ?? 1), add: j.add, why: j.why || (D.why === a.dom ? banditWhy(a.dom) : null) }; };
  }
  const out = rankV2(cands, evs, ctx, opts);
  return arm ? out.map((a) => ({ ...a, mrt: MRT_KEY + ':' + arm })) : out;
}
export function understood(profile) { return understoodV2(catalog(profile), withMood(loadEvents())); }
// l'humeur : jamais dans lagom-events (règle de night/MOTEUR-V2.md §9 : elle ne quitte jamais l'appareil).
// Elle a sa propre clé locale ; le moteur la relie aux événements ici, sur l'appareil.
const MOOD_KEY = 'lagom-mood';
export function saveMood(mood) { const l = read(MOOD_KEY, []); l.push({ t: Date.now(), mood: mood || null }); write(MOOD_KEY, l.slice(-500)); }
export function currentMood() { const l = read(MOOD_KEY, []); const x = l[l.length - 1]; return x && Date.now() - x.t < 3 * 3600e3 ? x.mood : null; }
function withMood(ev) {
  const l = read(MOOD_KEY, []); if (!l.length) return ev;
  let i = -1;
  return ev.map((e) => { while (i < l.length - 1 && l[i + 1].t <= e.t) i++; const m = l[i]; return m && m.mood && e.t - m.t < 3 * 3600e3 && !e.mood ? { ...e, mood: m.mood } : e; });
}

export function suggest({ profile, place = 'maison', energy = 2, avail = 30, exclude = [], count = 3, hour = new Date().getHours(), mood = null }) {
  syncCompletions(profile);
  if (['v2', 'v3', 'v4'].includes(engineOf(profile))) return suggestV2({ profile, place, energy, avail, exclude, count, hour, mood });
  const started = startedToday();
  const goals = new Set(profile.goals || []), likes = new Set(profile.likes || []);
  const wantDom = new Set([...goals].map((g) => GOAL_DOM[g]));
  const ev = loadEvents().filter((e) => Date.now() - e.t < 14 * 864e5);
  const doneToday = new Set(ev.filter((e) => e.type === 'do' && new Date(e.t).toDateString() === new Date().toDateString()).map((e) => e.id));
  const part = hour < 11 ? 'matin' : hour < 14 ? 'midi' : hour < 18 ? 'aprem' : hour < 21 ? 'soir' : 'nuit';
  const learned = habits(), tags = tagScores(profile);
  const pcs = activeParcours();
  const scored = [];
  for (const a of catalog(profile)) {
    if (exclude.includes(a.id) || doneToday.has(a.id)) continue;
    if (a.min > avail) continue;
    if (!a.places.includes(place)) continue;
    if (a.energy > energy) continue;
    let s = 1;
    if (wantDom.has(a.dom)) s += 1.2;
    if (a.goal && goals.has(a.goal)) s += 0.8;
    if (a.like && likes.has(a.like)) s += 0.8;
    if (a.mine) s += 1;
    if (pcs.length && parcoursFor(a, pcs)) s += 1.2; // parcours suivi (tâche 19)
    if (mood && a.moods?.includes(mood)) s += 0.5; // humeurs adaptées (métadonnée du catalogue)
    if (started.has(a.id)) { a.progress = progressOf(a); s += 2.5; }
    if (a.due) s += a.due;
    if (a.zone && (profile.zones || []).includes(a.zone)) s += 0.8;
    // le moment de la journée
    const fresh = profile.moment ? (profile.moment === 'midi' ? part === 'midi' || part === 'aprem' : part === profile.moment) : part === 'matin';
    if (fresh && (a.dom === 'langue' || a.dom === 'savoir')) s += profile.moment ? 0.9 : 0.7;
    s += laboBias(a, part); // Labo (1e) : condition de la semaine en cours, ou moment gagnant d'une expérience finie
    // ce qui pousse à scroller, et la forme du temps libre
    if (profile.frein === 'fatigue' && a.energy === 1) s += 0.4;
    if (profile.frein === 'stress' && (a.evening || /respire|c:soir|c:nuque|c:souplesse/.test(a.id))) s += 0.6;
    if ((profile.frein === 'ennui' || profile.frein === 'idees') && /^k:new|^l:new|^d-|découvrir/i.test(a.id + ' ' + a.title)) s += 0.5;
    if (profile.duree === 'miettes' && a.min <= 10) s += 0.5;
    if ((part === 'aprem' || part === 'soir') && a.dom === 'corps' && a.energy >= 2) s += 0.9;
    if (part === 'nuit') { if (a.evening || a.id === 'v:lire' || a.id === 'v:respire' || a.id === 'v:journal') s += 1; if (a.energy >= 2) s -= 1.5; if (a.screen) s -= 0.4; }
    if (part === 'soir' && a.evening) s += 0.6;
    if (a.morning) s += part === 'matin' ? 1.6 : -1.5;
    if (a.id === 'c:soir') s += part === 'soir' || part === 'nuit' ? 2 : -1.5;
    if (a.daytime) s += (part === 'midi' || part === 'aprem') && (place === 'bureau' || (profile.zones || []).includes('nuque')) ? 1 : part === 'matin' || part === 'nuit' ? -1 : 0;
    if (energy === 1 && a.energy === 1) s += 0.3;
    if (energy === 3 && a.energy === 3) s += 0.8;
    // fill the time well: an activity close to the available time is better
    s += 0.6 * Math.min(1, a.min / Math.max(5, avail));
    // ce que tu passes souvent descend, ce que tu fais monte
    const skips = ev.filter((e) => e.type === 'skip' && e.id === a.id).length, dos = ev.filter((e) => e.type === 'do' && e.id === a.id).length;
    s += -0.45 * skips + 0.15 * Math.min(dos, 4);
    const hb = learned[a.dom + '|' + part]; if (hb && hb.do + hb.skip >= 3) s += ((hb.do + 1) / (hb.do + hb.skip + 2) - 0.5) * 2;
    if (a.tag && tags[a.tag]) s += Math.max(-1, Math.min(1.5, tags[a.tag] * 0.3));
    // profil : situation et envie de nouveauté
    const LIFE_BOOST = { etudes: { pensee: 0.6, culture: 0.4 }, salarie: { networking: 0.6, finances: 0.4 }, independant: { networking: 0.8, finances: 0.6 }, autre: {} };
    const kid = a.action?.kind === 'know' ? a.action.id : null;
    if (kid && LIFE_BOOST[profile.life]?.[kid]) s += LIFE_BOOST[profile.life][kid];
    if (profile.vibe === 'audace' && /^k:new|^l:new|découvrir/i.test(a.id + ' ' + a.title)) s += 0.5;
    if (profile.vibe === 'doux' && a.min > 30) s -= 0.4;
    if (profile.age === '50+' && a.dom === 'corps' && a.energy >= 3) s -= 0.4;
    s += 0.5 * hash(a.id + today() + hour); // variété d'un jour à l'autre
    scored.push({ ...a, score: s });
  }
  scored.sort((x, y) => y.score - x.score);
  // mélange : pas trois fois le même domaine, au moins une chose hors écran quand c'est possible
  const pick = [];
  for (const a of scored) {
    if (pick.length >= count) break;
    if (pick.filter((p) => p.dom === a.dom).length >= (count > 3 ? 2 : 1) && scored.some((b) => !pick.includes(b) && b.dom !== a.dom && !pick.some((p) => p.dom === b.dom))) continue;
    pick.push(a);
  }
  for (const a of scored) { if (pick.length >= count) break; if (!pick.includes(a)) pick.push(a); }
  if (count >= 3 && pick.length && pick.every((p) => p.screen)) {
    const off = scored.find((a) => !a.screen && !pick.includes(a));
    if (off) pick[pick.length - 1] = off;
  }
  return pick;
}

// ---------- bilan ----------
export function dayStats(day = today()) {
  const ev = loadEvents().filter((e) => ymd(new Date(e.t)) === day);
  const dos = ev.filter((e) => e.type === 'do');
  return { done: dos.length, skipped: ev.filter((e) => e.type === 'skip').length, minutes: dos.reduce((a, e) => a + (e.min || 0), 0), byDom: dos.reduce((m, e) => ({ ...m, [e.dom]: (m[e.dom] || 0) + 1 }), {}) };
}
// Série bienveillante (tâche 4) : un jour manqué par semaine (lundi → dimanche) est pardonné automatiquement ;
// la série se met en pause au lieu de tomber à zéro. Aujourd'hui pas encore fait ne casse rien.
const weekKey = (d) => { const x = new Date(d + 'T12:00:00'); const dow = (x.getDay() + 6) % 7; return addDays(d, -dow); };
export function streakInfo() {
  const days = new Set(loadEvents().filter((e) => e.type === 'do').map((e) => ymd(new Date(e.t))));
  let n = 0, d = today(); const graced = new Set(); let usedThisWeek = false, paused = false;
  if (!days.has(d)) d = addDays(d, -1);
  for (let guard = 0; guard < 3660; guard++) {
    if (days.has(d)) { n++; d = addDays(d, -1); continue; }
    const wk = weekKey(d);
    if (!graced.has(wk) && days.has(addDays(d, -1))) { graced.add(wk); if (wk === weekKey(today())) usedThisWeek = true; d = addDays(d, -1); continue; }
    break;
  }
  if (!days.has(today()) && !days.has(addDays(today(), -1)) && n > 0) paused = true;
  return { n, usedThisWeek, paused };
}
export function streak() { return streakInfo().n; }
export const DOM_FR = { langue: 'Langues', savoir: 'Savoir', corps: 'Corps', vie: 'Quotidien', perso: 'Ma liste' };

// ---------- en cours / récent : ce qu'on a ouvert ces 14 derniers jours ----------
export function recentItems(max = 6) {
  const seen = new Map();
  const add = (key, t) => { if (!seen.has(key) || seen.get(key) < t) seen.set(key, t); };
  for (const e of loadEvents()) {
    if (Date.now() - e.t > 14 * 864e5 || !e.id || !['open', 'do', 'start'].includes(e.type)) continue;
    let m;
    if ((m = /^lang:(\w+)$/.exec(e.id)) || (m = /^l:\w+:(\w+)$/.exec(e.id))) add('lang:' + m[1], e.t);
    else if ((m = /^know:(\w+)$/.exec(e.id)) || (m = /^k:\w+:(\w+)$/.exec(e.id))) add('know:' + m[1], e.t);
    else if ((m = /^prog:(\w+)$/.exec(e.id)) || (m = /^c:(\w+)$/.exec(e.id))) add('prog:' + m[1], e.t);
  }
  for (const e of trainingState().log) if (e.prog) add('prog:' + e.prog, new Date(e.date + 'T12:00:00').getTime());
  return [...seen.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([key, t]) => {
    const [kind, id] = key.split(':');
    if (kind === 'lang') { const l = langStatus().find((x) => x.code === id); return l && { key, kind, id, t, title: l.native, sub: l.due ? `${l.due} mot${l.due > 1 ? 's' : ''} à revoir` : `${l.known} mots appris`, dom: 'langue' }; }
    if (kind === 'know') { const k = knowStatus().find((x) => x.id === id); return k && { key, kind, id, t, title: k.title, sub: k.due ? `${k.due} carte${k.due > 1 ? 's' : ''} à revoir` : `${k.seen} cartes vues`, dom: 'savoir' }; }
    const p = PROGRAMS.find((x) => x.id === id); return p && { key, kind, id, t, title: p.title.split(' · ')[0], sub: p.place.split(' · ').slice(0, 2).join(' · '), dom: 'corps' };
  }).filter(Boolean);
}

// ---------- ce que Lagom apprend sur la personne ----------
export { TAG_FR };
export const loadTaste = () => read('lagom-taste', { tags: {}, seen: {}, no: [] });
const saveTaste = (t) => write('lagom-taste', t);
export function tagScores(profile) {
  const t = loadTaste(), sc = { ...t.tags };
  for (const l of profile.likes || []) if (LIKE_TAG[l]) sc[LIKE_TAG[l]] = (sc[LIKE_TAG[l]] || 0) + 1;
  for (const g of profile.goals || []) if (GOAL_TAG[g]) sc[GOAL_TAG[g]] = (sc[GOAL_TAG[g]] || 0) + 0.5;
  if (profile.curio) sc[profile.curio] = (sc[profile.curio] || 0) + 1.5;
  if (profile.social) sc.social = (sc.social || 0) + ({ seul: -1, duo: 0.5, groupe: 1.2 }[profile.social] || 0);
  return sc;
}
// one discovery a day: mostly what fits the person, sometimes something new to widen the circle
export function dailyDiscovery(profile, shift = 0) {
  const t = loadTaste(), sc = tagScores(profile);
  const pool = DISCOVER.filter((d) => !t.no.includes(d.id) && !t.seen[d.id]);
  if (!pool.length) return null;
  const explore = hash('explore' + today()) < ({ doux: 0.15, ambitieux: 0.3, audace: 0.5 }[profile.vibe] || 0.3); // un domaine jamais essayé, plus souvent si la personne aime sortir de sa zone
  const ranked = pool.map((d) => ({ d, s: (explore ? -(sc[d.tag] || 0) * 0.5 : (sc[d.tag] || 0)) + hash(d.id + today()) * 1.5 })).sort((a, b) => b.s - a.s);
  return { ...ranked[Math.min(shift, ranked.length - 1)].d, explore };
}
export function reactDiscovery(d, how) {
  const t = loadTaste();
  t.tags[d.tag] = (t.tags[d.tag] || 0) + (how === 'yes' ? 2 : how === 'no' ? -2 : 0);
  t.seen[d.id] = how;
  if (how === 'no') t.no.push(d.id);
  saveTaste(t);
  if (how === 'yes') { const p = loadPerso(); if (!p.some((x) => x.id === 'd-' + d.id)) savePerso([...p, { id: 'd-' + d.id, title: `${d.title} : ${d.step}`, min: d.min, tag: d.tag }]); }
  track('discover-' + how, { id: d.id, dom: d.tag });
}
export const discoveryReacted = (d) => !!loadTaste().seen[d.id];

// patterns learnt from what the person does and passes, by domain and moment of the day
const partOf = (h) => (h < 11 ? 'matin' : h < 14 ? 'midi' : h < 18 ? 'aprem' : h < 21 ? 'soir' : 'nuit');
export function habits() {
  const ev = loadEvents().filter((e) => Date.now() - e.t < 30 * 864e5 && (e.type === 'do' || e.type === 'skip') && e.dom);
  const m = {};
  for (const e of ev) { const k = e.dom + '|' + partOf(new Date(e.t).getHours()); m[k] = m[k] || { do: 0, skip: 0 }; m[k][e.type]++; }
  return m;
}
export function learnt(profile) {
  const h = habits(), out = [];
  const dom = {}; for (const [k, v] of Object.entries(h)) { const d = k.split('|')[0]; dom[d] = dom[d] || { do: 0, skip: 0 }; dom[d].do += v.do; dom[d].skip += v.skip; }
  const fav = Object.entries(dom).filter(([, v]) => v.do >= 2).sort((a, b) => b[1].do - a[1].do)[0];
  if (fav) out.push(`Ce que tu fais le plus : ${DOM_FR[fav[0]] || fav[0]}.`);
  const best = Object.entries(h).filter(([, v]) => v.do >= 2).sort((a, b) => (b[1].do / (b[1].do + b[1].skip)) - (a[1].do / (a[1].do + a[1].skip)))[0];
  const PART = { matin: 'le matin', midi: 'le midi', aprem: 'l’après-midi', soir: 'le soir', nuit: 'tard le soir' };
  if (best) out.push(`Tu acceptes surtout ${DOM_FR[best[0].split('|')[0]]?.toLowerCase() || ''} ${PART[best[0].split('|')[1]]}.`);
  const sc = Object.entries(loadTaste().tags).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => TAG_FR[t]);
  if (sc.length) out.push(`Tu t’intéresses à ${sc.join(', ')}.`);
  const FR = { fatigue: 'la fatigue te pousse à scroller : je te propose des choses douces', ennui: 'l’ennui te pousse à scroller : je te propose de la nouveauté', idees: 'tu scrolles quand tu manques d’idées : je te propose plus de découvertes', stress: 'le stress te pousse à scroller : je te propose de quoi relâcher' };
  if (FR[profile.frein]) out.push(FR[profile.frein][0].toUpperCase() + FR[profile.frein].slice(1) + '.');
  const MO = { matin: 'le matin', midi: 'en journée', soir: 'le soir' };
  if (MO[profile.moment]) out.push(`Tu apprends mieux ${MO[profile.moment]} : les langues et le savoir passent devant à ce moment-là.`);
  if (profile.duree === 'miettes') out.push('Ton temps libre arrive par petits morceaux : je privilégie les formats courts.');
  return out;
}

// une question de plus par jour, une fois les premières posées
export function nextLearnQ(profile, core, more) {
  if (core.some((x) => !profile[x.k])) return null;
  if (profile.askedOn === today() || profile.laterOn === today()) return null;
  return more.find((x) => !profile[x.k]) || null;
}
