import { get, set } from 'idb-keyval';
import { emptyState } from './engine.js';

const KEY = 'lagom-progress-v1';
const BACKUP = 'lagom-progress-v1-mirror';

export async function load() {
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  let s;
  try { s = await get(KEY); } catch (e) {}
  if (!s) { try { const m = localStorage.getItem(BACKUP); if (m) s = JSON.parse(m); } catch (e) {} }
  if (!s) return emptyState();
  const settings = { ...emptyState().settings, ...(s.settings || {}) };
  if (settings.newPerDay < 10) settings.newPerDay = 35; // older versions started at 6 a day
  return { ...emptyState(), ...s, settings };
}

export async function save(state) {
  try { await set(KEY, state); } catch (e) {}
  try { localStorage.setItem(BACKUP, JSON.stringify(state)); } catch (e) {}
}

export function exportFile(state) {
  const blob = new Blob([JSON.stringify({ app: 'lagom', exported: new Date().toISOString(), state }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `lagom-progress-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export async function importFile(file) {
  const data = JSON.parse(await file.text());
  if (!data || data.app !== 'lagom' || !data.state || !data.state.cards) throw new Error('This file is not a Lagom backup.');
  return { ...emptyState(), ...data.state };
}
