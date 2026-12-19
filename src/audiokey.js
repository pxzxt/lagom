// Shared by the app and the build: the same text always gets the same audio file name.
export function sayText(t) {
  return String(t).replace(/[–—]/g, '').replace(/\s+/g, ' ').trim().toLowerCase().normalize('NFC');
}
export function audioKey(t) {
  const bytes = new TextEncoder().encode(sayText(t));
  let h = 0x811c9dc5;
  for (const b of bytes) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
