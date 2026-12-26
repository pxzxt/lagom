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
  const json = JSON.stringify({ app: 'lagom', exported: new Date().toISOString(), state }, null, 1);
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
