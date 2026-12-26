// Every text the app can read aloud for one language (shared by the build and the app).
import { sayText, audioKey } from './audiokey.js';
export function audioTexts(c, notes = [], extra = []) {
  const texts = new Set();
  const join = (segs) => segs.map((s) => s.t).join('');
  for (const w of c.words) {
    texts.add(w.lemma);
    if (w.forms.length > 1) texts.add(w.forms.join(', '));
    w.forms.forEach((f) => texts.add(f));
    w.ex.forEach((e) => texts.add(join(e.segs)));
  }
  for (const s of c.stories) s.paras.forEach((p) => {
    texts.add(join(p.segs));
    p.segs.filter((x) => x.kind === 'word').forEach((x) => texts.add(x.t));
  });
  for (const d of c.dialogues || []) d.lines.forEach((l) => (l.options || [l]).forEach((o) => {
    texts.add(join(o.segs));
    o.segs.filter((x) => x.kind === 'word').forEach((x) => texts.add(x.t));
  }));
  for (const n of notes) n.ex.forEach(([sv]) => texts.add(sv.replace(/\*/g, '').replace(/→/g, ',')));
  extra.forEach((t) => texts.add(t));
  const list = [...texts].map((t) => sayText(t)).filter(Boolean);
  return [...new Map(list.map((t) => [audioKey(t), t])).entries()].map(([k, t]) => ({ k, t }));
}
export const audioUrl = (code, key) => `./audio/${code === 'sv' ? '' : code + '/'}${key}.mp3`;
