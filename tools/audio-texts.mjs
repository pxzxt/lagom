// Lists every Swedish text the app can read aloud, with the file name each one gets.
import fs from 'node:fs';
import { audioKey, sayText } from '../src/audiokey.js';
import { NOTES } from '../src/grammar.js';
const c = JSON.parse(fs.readFileSync(new URL('../src/content.json', import.meta.url)));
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
for (const n of NOTES) n.ex.forEach(([sv]) => texts.add(sv.replace(/\*/g, '').replace(/→/g, ',')));
const list = [...texts].map((t) => sayText(t)).filter(Boolean);
const out = [...new Map(list.map((t) => [audioKey(t), t])).entries()].map(([k, t]) => ({ k, t }));
fs.mkdirSync('public/audio', { recursive: true });
fs.writeFileSync('audio-texts.json', JSON.stringify(out));
console.log(`${out.length} texts to voice`);
