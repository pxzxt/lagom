// Parses words.txt + stories.txt, checks comprehensible input (every word known except the
// target and pale ^words), adds real frequency data, writes src/content.json.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const NAMES = new Set(['anna', 'erik', 'sara', 'lars', 'maja', 'johan', 'stockholm', 'sverige', 'göteborg']);
const freqFile = process.argv[2];

const freq = new Map();
let freqTotal = 0;
for (const line of fs.readFileSync(freqFile, 'utf8').split('\n')) {
  const [w, c] = line.trim().split(' ');
  if (!w) continue;
  freq.set(w, Number(c));
  freqTotal += Number(c);
}

const TOKEN = /(\^?\*?[A-Za-zÅÄÖåäöÉé]+\*?(?:\{[^}]*\})?)/;

function segment(text) {
  // returns [{t, kind:'word'|'sep', target, pale, gloss}]
  const out = [];
  for (const part of text.split(TOKEN)) {
    if (!part) continue;
    const m = part.match(/^(\^?)(\*?)([A-Za-zÅÄÖåäöÉé]+)\*?(?:\{([^}]*)\})?$/);
    if (m) out.push({ t: m[3], kind: 'word', pale: m[1] === '^', target: m[2] === '*', gloss: m[4] });
    else out.push({ t: part, kind: 'sep' });
  }
  return out;
}

// ---- words
const words = [];
const units = [];
const formOwner = new Map(); // form -> word index (first claimer)
let unit = -1;
for (const raw of fs.readFileSync(path.join(dir, 'words.txt'), 'utf8').split('\n')) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  if (line.startsWith('@unit')) { units.push({ title: line.slice(6).trim(), words: [] }); unit++; continue; }
  const [lemma, en, kind, forms, exs] = line.split('|').map((s) => s.trim());
  const w = {
    id: words.length, lemma, en, kind, unit,
    forms: forms.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
    ex: exs.split(' ; ').map((e) => { const [sv, tr] = e.split(' = '); return { sv: sv.trim(), en: (tr || '').trim() }; }),
  };
  for (const f of w.forms) if (!formOwner.has(f)) formOwner.set(f, w.id);
  units[unit].words.push(w.id);
  words.push(w);
}

const lemmaIndex = new Map(words.map((w) => [w.lemma.toLowerCase(), w.id]));
const errors = [];

function resolve(seg, knownMax, where, self) {
  // knownMax: words with id < knownMax are known
  const lw = seg.t.toLowerCase();
  if (NAMES.has(lw)) return { ...seg, name: true };
  const owner = seg.target && self !== undefined ? self : formOwner.get(lw);
  if (seg.pale) {
    if (owner === undefined && !seg.gloss) errors.push(`${where}: pale word "${seg.t}" has no gloss`);
    return { ...seg, w: owner, gloss: seg.gloss || (owner !== undefined ? words[owner].en : undefined) };
  }
  if (owner === undefined) { errors.push(`${where}: unknown word "${seg.t}"`); return seg; }
  if (!seg.target && owner >= knownMax) errors.push(`${where}: "${seg.t}" (${words[owner].lemma}) is not known yet`);
  return { ...seg, w: owner };
}

for (const w of words) {
  w.ex = w.ex.map((e, i) => {
    const segs = segment(e.sv).map((s) => (s.kind === 'word' ? resolve(s, w.id, `${w.lemma} ex${i + 1}`, w.id) : s));
    const tgt = segs.find((s) => s.target);
    if (!tgt) errors.push(`${w.lemma} ex${i + 1}: no *target*`);
    else if (!w.forms.includes(tgt.t.toLowerCase())) errors.push(`${w.lemma} ex${i + 1}: target "${tgt.t}" not in forms`);
    return { segs, en: e.en, answer: tgt ? tgt.t.toLowerCase() : '' };
  });
  w.count = w.forms.filter((f) => formOwner.get(f) === w.id).reduce((a, f) => a + (freq.get(f) || 0), 0);
}

// ---- stories
const stories = [];
let cur = null;
for (const raw of fs.readFileSync(path.join(dir, 'stories.txt'), 'utf8').split('\n')) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  if (line.startsWith('@story')) {
    const [id, title, after, q, right, w1, w2] = line.slice(7).split('|').map((s) => s.trim());
    cur = { id, title, after: Number(after), question: { q, options: [right, w1, w2], answer: 0 }, paras: [] };
    stories.push(cur);
    continue;
  }
  const [sv, en] = line.split(' = ');
  const knownMax = units.slice(0, cur.after).reduce((a, u) => a + u.words.length, 0);
  const segs = segment(sv.trim()).map((s) => (s.kind === 'word' ? resolve(s, knownMax, `story ${cur.id}`) : s));
  cur.paras.push({ segs, en: (en || '').trim() });
}
for (const s of stories) {
  const ws = s.paras.flatMap((p) => p.segs.filter((x) => x.kind === 'word'));
  s.wordCount = ws.length;
  s.paleCount = ws.filter((x) => x.pale).length;
}

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const out = { words, units: units.map((u) => ({ title: u.title, words: u.words })), stories, freqTotal };
fs.writeFileSync(path.join(dir, '../src/content.json'), JSON.stringify(out));
const cover = words.reduce((a, w) => a + w.count, 0) / freqTotal;
console.log(`OK: ${words.length} words, ${units.length} units, ${stories.length} stories. All known = ${(cover * 100).toFixed(1)} % of everyday words.`);
for (const s of stories) console.log(`  story ${s.id}: ${s.wordCount} words, ${s.paleCount} new (${((1 - s.paleCount / s.wordCount) * 100).toFixed(1)} % known)`);
