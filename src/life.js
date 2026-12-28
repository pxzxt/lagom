// Lagom « vie » : profil, agenda, liste perso, mesure, et le moteur qui propose quoi faire maintenant.
// Tout reste sur l'appareil (localStorage, petites données).
import { LANGS } from './lang.js';
import INDEX from './know-index.json';
import { PROGRAMS } from './training-data.js';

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
export const loadEvents = () => read('lagom-events', []);
export function track(type, a = {}) {
  const ev = loadEvents();
  ev.push({ t: Date.now(), type, ...a });
  write('lagom-events', ev.slice(-3000));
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
    if (l.due) out.push({ id: `l:rev:${l.code}`, title: `Réviser ${theLang(l.name)}`, why: `${l.due} mot${l.due > 1 ? 's' : ''} à revoir`, min: Math.min(15, Math.max(4, Math.ceil(l.due / 4))), dom: 'langue', energy: 1, places: ['maison', 'transports', 'bureau', 'dehors'], screen: true, due: 2, action: { kind: 'lang', code: l.code, start: 'round' } });
    out.push({ id: `l:new:${l.code}`, title: l.known ? `Nouveaux mots en ${l.name}` : `Commencer ${theLang(l.name)}`, why: l.known ? `${l.known} mots appris` : 'Les mots les plus utiles d’abord', min: 8, dom: 'langue', energy: 2, places: ['maison', 'transports', 'bureau'], screen: true, action: { kind: 'lang', code: l.code, start: 'round' } });
    if (l.known >= 30) out.push({ id: `l:story:${l.code}`, title: `Lire une histoire en ${l.name}`, why: 'Avec les mots que tu connais', min: 10, dom: 'langue', energy: 1, places: ['maison', 'transports'], screen: true, action: { kind: 'lang', code: l.code, start: 'stories' } });
  }
  // savoirs
  for (const m of knowStatus()) {
    if (m.due) out.push({ id: `k:rev:${m.id}`, title: `Réviser : ${m.title}`, why: `${m.due} carte${m.due > 1 ? 's' : ''} à revoir`, min: Math.min(12, Math.max(3, Math.ceil(m.due / 3))), dom: 'savoir', energy: 1, places: ALL, screen: true, due: 2, action: { kind: 'know', id: m.id } });
    out.push({ id: `k:new:${m.id}`, title: m.seen ? `6 nouvelles cartes : ${m.title}` : `Découvrir : ${m.title}`, why: m.seen ? `${m.seen} cartes vues` : 'Un nouveau domaine', min: 6, dom: 'savoir', energy: 1, places: ALL, screen: true, action: { kind: 'know', id: m.id }, like: m.id === 'montagne' ? 'montagne' : undefined });
  }
  // corps
  const tr = trainingState();
  const trainedToday = tr.log.some((e) => e.date === today());
  const zones = new Set(profile.zones || []);
  out.push({ id: 'c:nuque', title: 'Routine nuque et haut du dos', why: zones.has('nuque') ? 'Ta zone sensible' : 'Relâcher puis renforcer', min: progMin('nuque'), dom: 'corps', energy: 1, places: ['maison', 'bureau', 'salle'], screen: true, action: { kind: 'prog', id: 'nuque' }, zone: 'nuque' });
  out.push({ id: 'c:souplesse', title: 'Souplesse : tout le corps', why: 'Douze étirements doux', min: progMin('souplesse'), dom: 'corps', energy: 1, places: ['maison', 'salle'], screen: true, action: { kind: 'prog', id: 'souplesse' }, evening: true });
  if (zones.has('epaule')) out.push({ id: 'c:epaule', title: 'Routine épaule', why: 'Stabilité et mobilité', min: progMin('epaule'), dom: 'corps', energy: 1, places: ['maison', 'salle'], screen: true, action: { kind: 'prog', id: 'epaule' }, zone: 'epaule' });
  if (!trainedToday) {
    if (mat.has('salle')) { const last = [...tr.log].reverse().find((e) => /^salle/.test(e.prog || '')); const pid = last?.prog || 'salle3'; out.push({ id: `c:${pid}`, title: 'Ta séance de salle', why: 'Prochaine séance du programme', min: progMin(pid), dom: 'corps', energy: 3, places: ['salle'], screen: true, action: { kind: 'prog', id: pid } }); }
    if (mat.has('halteres') || mat.has('elastiques')) out.push({ id: 'c:maison', title: 'Séance à la maison', why: 'Haltères et élastiques', min: progMin('maison'), dom: 'corps', energy: 2, places: ['maison'], screen: true, action: { kind: 'prog', id: 'maison' } });
  }
  // hors écran
  for (const a of LIFE) out.push({ ...a, action: a.action || { kind: 'timer' } });
  // liste perso
  for (const p of loadPerso()) out.push({ id: `p:${p.id}`, title: p.title, why: 'De ta liste', min: p.min || 15, dom: 'perso', energy: p.energy || 1, places: p.places?.length ? p.places : ALL, screen: false, action: { kind: 'timer' }, mine: true });
  return out;
}

// ---------- le moteur ----------
const GOAL_DOM = { culture: 'savoir', forme: 'corps', langues: 'langue', social: 'vie', orga: 'vie', skills: 'savoir', calme: 'vie' };
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; }

export function suggest({ profile, place = 'maison', energy = 2, avail = 30, exclude = [], count = 3, hour = new Date().getHours() }) {
  const goals = new Set(profile.goals || []), likes = new Set(profile.likes || []);
  const wantDom = new Set([...goals].map((g) => GOAL_DOM[g]));
  const ev = loadEvents().filter((e) => Date.now() - e.t < 14 * 864e5);
  const doneToday = new Set(ev.filter((e) => e.type === 'do' && new Date(e.t).toDateString() === new Date().toDateString()).map((e) => e.id));
  const part = hour < 11 ? 'matin' : hour < 14 ? 'midi' : hour < 18 ? 'aprem' : hour < 21 ? 'soir' : 'nuit';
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
    if (a.due) s += a.due;
    if (a.zone && (profile.zones || []).includes(a.zone)) s += 0.8;
    // le moment de la journée
    if (part === 'matin' && (a.dom === 'langue' || a.dom === 'savoir')) s += 0.7;
    if ((part === 'aprem' || part === 'soir') && a.dom === 'corps' && a.energy >= 2) s += 0.9;
    if (part === 'nuit') { if (a.evening || a.id === 'v:lire' || a.id === 'v:respire' || a.id === 'v:journal') s += 1; if (a.energy >= 2) s -= 1.5; if (a.screen) s -= 0.4; }
    if (part === 'soir' && a.evening) s += 0.6;
    if (energy === 1 && a.energy === 1) s += 0.3;
    if (energy === 3 && a.energy === 3) s += 0.8;
    // fill the time well: an activity close to the available time is better
    s += 0.6 * Math.min(1, a.min / Math.max(5, avail));
    // ce que tu passes souvent descend, ce que tu fais monte
    const skips = ev.filter((e) => e.type === 'skip' && e.id === a.id).length, dos = ev.filter((e) => e.type === 'do' && e.id === a.id).length;
    s += -0.45 * skips + 0.15 * Math.min(dos, 4);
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
export function streak() {
  const days = new Set(loadEvents().filter((e) => e.type === 'do').map((e) => ymd(new Date(e.t))));
  let n = 0, d = today();
  if (!days.has(d)) d = addDays(d, -1);
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
export const DOM_FR = { langue: 'Langues', savoir: 'Savoir', corps: 'Corps', vie: 'Quotidien', perso: 'Ma liste' };
