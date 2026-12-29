// Export / import complet des progrès Lagom : un fichier JSON versionné avec toutes les clés locales « lagom… ».
// Servira aussi à migrer vers l'app native. Rien n'est envoyé : le fichier reste chez la personne.
export const BACKUP_FORMAT = 'lagom-backup';
export const BACKUP_VERSION = 1;
const SKIP = new Set(['lagom-account', 'lagom-device', 'lagom-stats-sent', 'lagom-stats-snap']);

export function collectAll() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('lagom') && !SKIP.has(k)) data[k] = localStorage.getItem(k);
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, created: new Date().toISOString(), app: location.origin + location.pathname, keys: Object.keys(data).length, data };
}

export function exportFile() {
  const b = collectAll();
  const blob = new Blob([JSON.stringify(b)], { type: 'application/json' });
  const name = `lagom-sauvegarde-${b.created.slice(0, 10)}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file], title: 'Sauvegarde Lagom' }).then(() => b.keys).catch(() => download(blob, name, b.keys));
  return Promise.resolve(download(blob, name, b.keys));
}
function download(blob, name, n) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return n;
}

export function parseBackup(text) {
  let b; try { b = JSON.parse(text); } catch { throw new Error('Ce fichier n’est pas une sauvegarde Lagom.'); }
  if (!b || b.format !== BACKUP_FORMAT || typeof b.data !== 'object') throw new Error('Ce fichier n’est pas une sauvegarde Lagom.');
  if (b.version > BACKUP_VERSION) throw new Error('Sauvegarde faite avec une version plus récente de Lagom : mets l’app à jour.');
  return b;
}

// remplace les données locales par celles de la sauvegarde ; garde une copie de sécurité de l'état actuel
export function restore(b) {
  const before = collectAll();
  try { sessionStorage.setItem('lagom-before-import', JSON.stringify(before)); } catch {}
  for (const k of Object.keys(before.data)) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(b.data)) if (k.startsWith('lagom') && typeof v === 'string' && !SKIP.has(k)) localStorage.setItem(k, v);
  return Object.keys(b.data).length;
}
