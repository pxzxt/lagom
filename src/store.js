import { get, set } from 'idb-keyval';
import { emptyState } from './engine.js';

import { L } from './lang.js';

// each language keeps its own progress
const KEY = () => L.storeKey;
const BACKUP = () => `${L.storeKey}-mirror`;
const NAME = 'lagom-name';

export async function load() {
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  let s;
  try { s = await get(KEY()); } catch (e) {}
  if (!s) { try { const m = localStorage.getItem(BACKUP()); if (m) s = JSON.parse(m); } catch (e) {} }
  let shared = '';
  try { shared = localStorage.getItem(NAME) || ''; } catch (e) {}
  if (!s) { const e = emptyState(); e.settings.name = shared; return e; }
  const settings = { ...emptyState().settings, ...(s.settings || {}) };
  if (!settings.name) settings.name = shared;
  if (settings.newPerDay < 10) settings.newPerDay = 35; // older versions started at 6 a day
  return { ...emptyState(), ...s, settings };
}

export async function save(state) {
  try { await set(KEY(), state); } catch (e) {}
  try { localStorage.setItem(BACKUP(), JSON.stringify(state)); } catch (e) {}
  try { if (state.settings.name) localStorage.setItem(NAME, state.settings.name); } catch (e) {}
}

export async function exportFile(state) {
  const name = `lagom-${L.code}-progress-${new Date().toISOString().slice(0, 10)}.json`;
  const json = JSON.stringify({ app: 'lagom', lang: L.code, exported: new Date().toISOString(), state }, null, 1);
  // On iPad and iPhone the share sheet offers "Save to Files" (iCloud Drive)
  try {
    const file = new File([json], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Lagom progress' }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return false; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return true;
}

export async function importFile(file) {
  const data = JSON.parse(await file.text());
  if (!data || data.app !== 'lagom' || !data.state || !data.state.cards) throw new Error('This file is not a Lagom backup.');
  if (data.lang && data.lang !== L.code) throw new Error(`This copy is for another language (${data.lang}). Switch to that language first.`);
  return { ...emptyState(), ...data.state };
}

// how many words each language has, for the language picker (reads the light mirror copy)
export function progressByLang(langs) {
  const out = {};
  for (const l of langs) { try { const m = localStorage.getItem(`${l.storeKey}-mirror`); if (m) out[l.code] = (JSON.parse(m).introduced || []).length; } catch (e) {} }
  return out;
}
export function hasSwedishProgress() {
  try { return !!localStorage.getItem('lagom-progress-v1-mirror'); } catch (e) { return false; }
}

// Merge progress from another device: nothing is lost on either side.
// Each word keeps its most recent review; lists are joined; daily stats keep the larger numbers.
export function mergeStates(local, other) {
  const out = { ...local };
  const cards = { ...local.cards };
  for (const [id, c] of Object.entries(other.cards || {})) {
    const mine = cards[id];
    const t = (x) => (x && x.last_review ? new Date(x.last_review).getTime() : 0);
    if (!mine || t(c) > t(mine) || (t(c) === t(mine) && (c.reps || 0) > (mine.reps || 0))) cards[id] = c;
  }
  out.cards = cards;
  const union = (a, b) => [...new Set([...(a || []), ...(b || [])])];
  out.introduced = union(local.introduced, other.introduced);
  out.storiesRead = union(local.storiesRead, other.storiesRead);
  out.dialoguesDone = union(local.dialoguesDone, other.dialoguesDone);
  out.notesSeen = union(local.notesSeen, other.notesSeen);
  out.skipped = union(local.skipped, other.skipped);
  const maxMap = (a = {}, b = {}) => { const m = { ...a }; for (const [k, v] of Object.entries(b)) m[k] = Math.max(m[k] || 0, v || 0); return m; };
  out.misses = maxMap(local.misses, other.misses);
  out.toughFixed = maxMap(local.toughFixed, other.toughFixed);
  const conf = { ...(local.confused || {}) };
  for (const [k, row] of Object.entries(other.confused || {})) conf[k] = maxMap(conf[k], row);
  out.confused = conf;
  out.hooks = { ...(other.hooks || {}), ...(local.hooks || {}) };
  const days = { ...(local.days || {}) };
  for (const [k, d] of Object.entries(other.days || {})) {
    const m = days[k];
    days[k] = !m ? d : { ...m, right: Math.max(m.right || 0, d.right || 0), total: Math.max(m.total || 0, d.total || 0), ms: Math.max(m.ms || 0, d.ms || 0), newWords: union(m.newWords, d.newWords) };
  }
  out.days = days;
  if (other.alphabet) out.alphabet = { ...(other.alphabet || {}), ...(local.alphabet || {}) };
  return out;
}
