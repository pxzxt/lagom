// Parses words.txt + stories.txt, checks comprehensible input (every word known except the
// target and pale ^words), adds real frequency data, writes src/content.json.
import fs from 'node:fs';
import path from 'node:path';

import { WORD as WORD_APP } from '../src/tokens.js';
// in the source files a target can be marked inside an elision: *C'*est
const WORD = WORD_APP.replace('(?=\\p{L})', '(?=\\*?\\^?\\p{L})');
import { PICTURE_WORDS } from '../src/pictures.js';

// usage: node content/build-content.mjs <sv|ru|fr>
const here = path.dirname(new URL(import.meta.url).pathname);
const lang = process.argv[2] || 'sv';
const dir = path.join(here, lang);
const NAMES_BY = {
  sv: ['anna', 'erik', 'sara', 'lars', 'maja', 'johan', 'stockholm', 'sverige', 'göteborg', 'lina', 'oskar', 'malmö', 'uppsala', 'norge', 'leo', 'ella', 'jonas', 'saras', 'rom', 'amerika', 'nyström', 'tom', 'england', 'elins', 'elin', 'ahmed', 'maria', 'oskars', 'toms', 'linas', 'sveriges', 'afrika', 'europa', 'emma', 'johan', 'karin', 'alva'],
  ru: ['анна', 'анны', 'анне', 'анну', 'анной', 'иван', 'ивана', 'ивану', 'иваном', 'иване', 'маша', 'маши', 'маше', 'машу', 'машей', 'саша', 'саши', 'саше', 'сашу', 'сашей', 'олег', 'олега', 'олегу', 'олегом', 'олеге', 'катя', 'кати', 'кате', 'катю', 'катей', 'москва', 'москвы', 'москве', 'москву', 'москвой', 'петербург', 'петербурга', 'петербурге', 'петербургу', 'россия', 'россии', 'россию'],
  fr: ['anna', 'paul', 'marie', 'léa', 'thomas', 'julie', 'paris', 'lyon', 'france', 'marseille'],
  it: ['anna', 'marco', 'giulia', 'luca', 'sofia', 'paolo', 'roma', 'milano', 'italia', 'napoli', 'firenze', 'parigi', 'america', 'rossi', 'africa', 'francia', 'sardegna'],
  zh: ['安娜', '王明', '李华', '小明', '大卫', '北京', '上海', '中国', '王', '李'],
  en: ['anna', 'tom', 'sarah', 'james', 'emma', 'david', 'london', 'england', 'britain', 'america', 'europe', 'france', 'paris', 'new', 'york', 'sophie', 'ben', 'lucy', 'oliver', 'mark', 'kate', 'jack', 'chen', 'priya', 'raj', 'india', 'china', 'scotland', 'manchester', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'january', 'february', 'march', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'english', 'french', 'british', 'american', 'european', 'christmas', 'internet', 'covid'],
  es: ['anna', 'carlos', 'lucía', 'pablo', 'elena', 'javier', 'madrid', 'españa', 'barcelona', 'sevilla', 'méxico'],
};
const NAMES = new Set(NAMES_BY[lang]);
const freqFile = path.join(here, '..', 'data', `${lang}_50k.txt`);
// Russian: stressed vowel of every form (OpenRussian dictionary, CC BY-SA 4.0) + our own overrides
const stressMap = new Map();
if (lang === 'ru') {
  const zlib = await import('node:zlib');
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(here, '..', 'data', 'ru_stress.tsv.gz'))).toString('utf8');
  for (const line of raw.split('\n')) { const t = line.indexOf('\t'); if (t > 0) stressMap.set(line.slice(0, t), Number(line.slice(t + 1))); }
  const ov = path.join(dir, 'stress.txt');
  if (fs.existsSync(ov)) for (const line of fs.readFileSync(ov, 'utf8').split('\n')) {
    const m = line.match(/^\s*([^#=\s]+)\s*=\s*(\S+)/); if (!m) continue;
    const i = m[2].indexOf("'"); if (i > 0) stressMap.set(m[1].toLowerCase(), i - 1);
  }
}
const OUT = path.join(here, '..', 'src', lang === 'sv' ? 'content.json' : `content-${lang}.json`);
// pictures: Swedish words name the drawings; other languages find them through the English meaning
const PICS = new Set(PICTURE_WORDS);
// glosses are now in French: the word → drawing links were frozen in pics.json when they were still in English
const FROZEN_PICS = fs.existsSync(path.join(here, lang, 'pics.json')) ? JSON.parse(fs.readFileSync(path.join(here, lang, 'pics.json'), 'utf8')) : null;
const picByEn = new Map();
if (lang !== 'sv') {
  const sv = JSON.parse(fs.readFileSync(path.join(here, '..', 'src', 'content.json'), 'utf8'));
  for (const w of sv.words) if (PICS.has(w.lemma)) picByEn.set(w.en.split(/[;,(]/)[0].trim().toLowerCase(), w.lemma);
}

const freq = new Map();
let freqTotal = 0;
// English is taught from B2: the most frequent forms are assumed known ("base") and never taught
const BASE = new Set();
const BASE_N = 8000;
let rank = 0;
for (const line of fs.readFileSync(freqFile, 'utf8').split('\n')) {
  const [w, c] = line.trim().split(' ');
  if (!w) continue;
  freq.set(w, Number(c));
  freqTotal += Number(c);
  if (lang === 'en' && ++rank <= BASE_N) BASE.add(w);
}
if (lang === 'en') {
  const extra = path.join(dir, 'base.txt');
  if (fs.existsSync(extra)) for (const w of fs.readFileSync(extra, 'utf8').split(/\s+/)) if (w && !w.startsWith('#')) BASE.add(w.toLowerCase());
  for (const w of [...BASE]) { BASE.add(w + "'s"); BASE.add(w + "s'"); }
}

const TOKEN = new RegExp(`(\\^?\\*[\\p{L}'’-]+(?: [\\p{L}'’-]+)+\\*(?:\\{[^}]*\\})?|\\^?\\*(?:${WORD})\\*(?:\\{[^}]*\\})?|\\^?(?:${WORD})(?:\\{[^}]*\\})?)`, 'iu');
const WORD_ONE = WORD_APP.replace('(?=\\p{L})', '');
const ONE = new RegExp(`^(\\^?)(\\*?)(${WORD_ONE})\\*?(?:\\{([^}]*)\\})?$`, 'iu');

function segment(text) {
  // returns [{t, kind:'word'|'sep', target, pale, gloss}]
  const out = [];
  for (const part of text.split(TOKEN)) {
    if (!part) continue;
    const mw = part.match(/^(\^?)\*([^*]+ [^*]+)\*(?:\{([^}]*)\})?$/u); // multi-word target: *come up with*
    if (mw) { out.push({ t: mw[2], kind: 'word', pale: mw[1] === '^', target: true, gloss: mw[3] }); continue; }
    const m = part.match(ONE);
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
    forms: forms.split(',').map((s) => s.trim().toLowerCase().replace(/’/g, "'")).filter(Boolean),
    ex: exs.split(' ; ').map((e) => { const [sv, tr] = e.split(' = '); return { sv: sv.trim(), en: (tr || '').trim() }; }),
  };
  for (const f of w.forms) if (!formOwner.has(f)) formOwner.set(f, w.id);
  w.pic = FROZEN_PICS ? FROZEN_PICS[lemma] : lang === 'sv' ? (PICS.has(lemma) ? lemma : undefined) : lang === 'en' ? picByEn.get(lemma.toLowerCase()) : picByEn.get(en.split(/[;,(]/)[0].trim().toLowerCase());
  units[unit].words.push(w.id);
  words.push(w);
}

// multi-word forms (come up with, in a nutshell…) found in running text become one tappable word
const MULTI = [...formOwner.keys()].filter((f) => f.includes(' ')).sort((a, b) => b.split(' ').length - a.split(' ').length);
function mergeMulti(segs) {
  if (!MULTI.length) return segs;
  const out = [];
  for (let i = 0; i < segs.length; i++) {
    let done = false;
    if (segs[i].kind === 'word' && !segs[i].target && !segs[i].pale) {
      for (const f of MULTI) {
        const parts = f.split(' ');
        let k = i, ok = true;
        const texts = [];
        for (let p = 0; p < parts.length; p++) {
          const sg = segs[k];
          if (!sg || sg.kind !== 'word' || sg.target || sg.pale || sg.t.toLowerCase().replace(/’/g, "'") !== parts[p]) { ok = false; break; }
          texts.push(sg.t);
          if (p < parts.length - 1) { if (!segs[k + 1] || segs[k + 1].t !== ' ') { ok = false; break; } k += 2; } else k += 1;
        }
        if (ok) { out.push({ t: texts.join(' '), kind: 'word' }); i = k - 1; done = true; break; }
      }
    }
    if (!done) out.push(segs[i]);
  }
  return out;
}

const lemmaIndex = new Map(words.map((w) => [w.lemma.toLowerCase(), w.id]));
const errors = [];

function resolve(seg, knownMax, where, self) {
  // knownMax: words with id < knownMax are known
  const lw = seg.t.toLowerCase().replace(/’/g, "'");
  if (NAMES.has(lw)) return { ...seg, name: true };
  const owner = seg.target && self !== undefined ? self : formOwner.get(lw);
  if (seg.pale) {
    if (owner === undefined && !seg.gloss) errors.push(`${where}: pale word "${seg.t}" has no gloss`);
    return { ...seg, w: owner, gloss: seg.gloss || (owner !== undefined ? words[owner].en : undefined) };
  }
  if (BASE.has(lw) && !seg.target && owner === undefined) return { ...seg, name: true, base: true };
  if (owner === undefined) { errors.push(`${where}: unknown word "${seg.t}"`); return seg; }
  if (!seg.target && owner >= knownMax && owner !== self) errors.push(`${where}: "${seg.t}" (${words[owner].lemma}) is not known yet`);
  return { ...seg, w: owner };
}

for (const w of words) {
  w.ex = w.ex.map((e, i) => {
    const segs = mergeMulti(segment(e.sv)).map((s) => (s.kind === 'word' ? resolve(s, w.id, `${w.lemma} ex${i + 1}`, w.id) : s));
    const tgt = segs.find((s) => s.target);
    if (!tgt) errors.push(`${w.lemma} ex${i + 1}: no *target*`);
    else if (!w.forms.includes(tgt.t.toLowerCase().replace(/’/g, "'"))) errors.push(`${w.lemma} ex${i + 1}: target "${tgt.t}" not in forms`);
    return { segs, en: e.en, answer: tgt ? tgt.t.toLowerCase().replace(/’/g, "'") : '' };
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
  const segs = mergeMulti(segment(sv.trim())).map((s) => (s.kind === 'word' ? resolve(s, knownMax, `story ${cur.id}`) : s));
  cur.paras.push({ segs, en: (en || '').trim() });
}
// ---- dialogues: you take part. "A:" lines are the other person; "> right = en || wrong = en || wrong = en" is your turn.
const dialogues = [];
const dFile = path.join(dir, 'dialogues.txt');
if (fs.existsSync(dFile)) {
  let d = null;
  const seg = (t, where) => mergeMulti(segment(t.trim())).map((s) => (s.kind === 'word' ? resolve(s, words.length, where) : s));
  for (const raw of fs.readFileSync(dFile, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('@dialogue')) {
      const [id, title, setting, partner] = line.slice(10).split('|').map((x) => x.trim());
      d = { id, title, setting, partner: partner || '', lines: [] };
      dialogues.push(d);
      continue;
    }
    const where = `dialogue ${d.id}`;
    if (line.startsWith('>')) {
      const opts = line.slice(1).split(' || ').map((o) => { const [t, en] = o.split(' = '); return { segs: seg(t, where), en: (en || '').trim() }; });
      if (opts.length < 2) errors.push(`${where}: your turn needs a right answer and at least one wrong one`);
      d.lines.push({ who: 'you', segs: opts[0].segs, en: opts[0].en, options: opts });
    } else {
      const m = line.match(/^([^:]{1,24}):\s*(.*)$/);
      if (!m) { errors.push(`${where}: line must start with "Name:" or ">"`); continue; }
      const [t, en] = m[2].split(' = ');
      d.lines.push({ who: 'them', name: m[1].trim(), segs: seg(t, where), en: (en || '').trim() });
    }
  }
  // which unit makes every (non-pale) word of the dialogue known
  const unitOf = new Map(); units.forEach((u, i) => u.words.forEach((w) => unitOf.set(w, i + 1)));
  for (const dd of dialogues) {
    const ws = dd.lines.flatMap((l) => (l.options ? l.options.flatMap((o) => o.segs) : l.segs)).filter((x) => x.kind === 'word' && !x.pale && !x.name && x.w !== undefined);
    dd.after = ws.reduce((a, x) => Math.max(a, unitOf.get(x.w) || 0), 0);
  }
}

for (const s of stories) {
  const ws = s.paras.flatMap((p) => p.segs.filter((x) => x.kind === 'word'));
  s.wordCount = ws.length;
  s.paleCount = ws.filter((x) => x.pale).length;
}

// French: "s'" is "se" before a verb (s'appelle) and "si" only before il/ils (s'il)
if (lang === 'fr' && lemmaIndex.has('se')) {
  const se = lemmaIndex.get('se');
  const fix = (segs) => segs.forEach((x, k) => {
    if (x.kind !== 'word' || x.target || x.name || !/^s['’]$/i.test(x.t)) return;
    const nx = segs.slice(k + 1).find((y) => y.kind === 'word');
    if (nx && !/^ils?$/i.test(nx.t)) { x.w = se; if (!x.pale) delete x.gloss; }
  });
  words.forEach((w) => w.ex.forEach((e) => fix(e.segs)));
  stories.forEach((st) => st.paras.forEach((p) => fix(p.segs)));
}

// Russian: verbs that come as an aspect pair (ongoing / finished) point at each other
const pairFile = path.join(dir, 'pairs.txt');
if (fs.existsSync(pairFile)) {
  for (const raw of fs.readFileSync(pairFile, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [a, b] = line.split('/').map((x) => x.trim());
    const ia = lemmaIndex.get(a), ib = lemmaIndex.get(b);
    if (ia === undefined || ib === undefined) { errors.push(`pairs: "${line}" — both verbs must be in the word list`); continue; }
    Object.assign(words[ia], { pair: ib, aspect: 'impf' });
    Object.assign(words[ib], { pair: ia, aspect: 'pf' });
  }
}

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const out = { words, units: units.map((u) => ({ title: u.title, words: u.words })), stories, dialogues, freqTotal };
if (lang === 'en') {
  // base forms count as known for coverage; a taught word owns its forms, so they are not counted twice
  out.baseCount = [...BASE].filter((f) => !formOwner.has(f)).reduce((a, f) => a + (freq.get(f) || 0), 0);
  out.levels = [{ name: 'B2', words: 600 }, { name: 'C1', words: 1500 }, { name: 'C1+', words: 2500 }];
}
if (lang === 'ru') {
  // which vowel is stressed in each form shown to the learner (one-vowel words and ё need no mark)
  const VOW = /[аеёиоуыэюя]/g;
  const stress = {}, missing = new Set();
  const note = (t) => {
    const f = t.toLowerCase();
    if (stress[f] !== undefined || f.includes('ё') || (f.match(VOW) || []).length < 2) return;
    if (stressMap.has(f)) stress[f] = stressMap.get(f); else missing.add(f);
  };
  for (const w of out.words) { note(w.lemma); w.forms.forEach(note); w.ex.forEach((e) => e.segs.forEach((x) => x.kind === 'word' && note(x.t))); }
  for (const st of out.stories) st.paras.forEach((p) => p.segs.forEach((x) => x.kind === 'word' && note(x.t)));
  for (const d of out.dialogues) d.lines.forEach((l) => (l.options || [l]).forEach((o) => o.segs.forEach((x) => x.kind === 'word' && note(x.t))));
  out.stress = stress;
  if (missing.size) console.log(`stress missing for ${missing.size} forms: ${[...missing].join(' ')}`);
}
if (lang === 'zh') {
  // Chinese is written without spaces: the source separates words with spaces, the app shows none.
  const squeeze = (segs) => segs.forEach((x) => { if (x.kind !== 'word') x.t = x.t.replace(/\s+/g, ''); });
  for (const w of out.words) w.ex.forEach((e) => squeeze(e.segs));
  for (const st of out.stories) { st.paras.forEach((p) => squeeze(p.segs)); st.title = st.title.replace(/\s+/g, ''); }
  for (const d of out.dialogues) { d.title = d.title.replace(/\s+/g, ''); d.lines.forEach((l) => (l.options || [l]).forEach((o) => squeeze(o.segs))); }
  // pinyin for every word shown (data/zh_pinyin.tsv from tools/make-zh-pinyin.py, fixes in content/zh/pinyin.txt)
  const pyMap = new Map();
  const pyFile = path.join(here, '..', 'data', 'zh_pinyin.tsv');
  if (fs.existsSync(pyFile)) for (const line of fs.readFileSync(pyFile, 'utf8').split('\n')) { const t = line.indexOf('\t'); if (t > 0) pyMap.set(line.slice(0, t), line.slice(t + 1)); }
  const fixFile = path.join(dir, 'pinyin.txt');
  if (fs.existsSync(fixFile)) for (const line of fs.readFileSync(fixFile, 'utf8').split('\n')) { const m = line.match(/^(\S+)\s*=\s*(.+)$/); if (m) pyMap.set(m[1], m[2].trim()); }
  const pinyin = {}, missing = new Set();
  const note = (t) => { if (!/\p{Script=Han}/u.test(t) || pinyin[t]) return; if (pyMap.has(t)) pinyin[t] = pyMap.get(t); else missing.add(t); };
  for (const w of out.words) { note(w.lemma); w.forms.forEach(note); w.ex.forEach((e) => e.segs.forEach((x) => x.kind === 'word' && note(x.t))); }
  for (const st of out.stories) { note(st.title); st.paras.forEach((p) => p.segs.forEach((x) => x.kind === 'word' && note(x.t))); }
  for (const d of out.dialogues) { note(d.title); d.lines.forEach((l) => (l.options || [l]).forEach((o) => o.segs.forEach((x) => x.kind === 'word' && note(x.t)))); }
  out.pinyin = pinyin;
  if (missing.size) console.log(`pinyin missing for ${missing.size} words (run tools/make-zh-pinyin.py): ${[...missing].slice(0, 30).join(' ')}`);
}
fs.writeFileSync(OUT, JSON.stringify(out));
const cover = words.reduce((a, w) => a + w.count, 0) / freqTotal;
console.log(`OK [${lang}]: ${words.length} words, ${units.length} units, ${stories.length} stories, ${dialogues.length} dialogues. All known = ${(cover * 100).toFixed(1)} % of everyday words.`);
for (const s of stories) console.log(`  story ${s.id}: ${s.wordCount} words, ${s.paleCount} new (${((1 - s.paleCount / s.wordCount) * 100).toFixed(1)} % known)`);
