// Builds the knowledge modules (general knowledge, critical thinking…) from content/knowledge/*.txt
// into src/know-<id>.json. Card ids come from their text, so reordering cards keeps progress.
// usage: node tools/build-knowledge.mjs [--force]   (without --force, existing JSON files are kept)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const here = path.dirname(new URL(import.meta.url).pathname);
const dir = path.join(here, '..', 'content', 'knowledge');
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);
let failed = false;
const index = [];
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).sort()) {
  const mod = { id: '', title: '', blurb: '', decks: [], cards: [] };
  let deck = null;
  const errors = [];
  fs.readFileSync(path.join(dir, file), 'utf8').split('\n').forEach((raw, n) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    let p = line.split('|').map((x) => x.trim());
    const field = (k) => { const f = p.find((x) => x.startsWith(k + '=')); return f ? f.slice(k.length + 1) : undefined; };
    const imgField = field('img'), svgField = field('svg'), creditField = field('credit');
    p = p.filter((x) => !/^(img|svg|credit)=/.test(x));
    const where = `${file}:${n + 1}`;
    if (p[0].startsWith('@module')) { mod.id = p[0].slice(8).trim(); mod.title = p[1]; mod.blurb = p[2] || ''; if (p[3]) mod.tipLabel = p[3]; return; }
    if (p[0].startsWith('@deck')) { const id = p[0].slice(6).trim(); deck = mod.decks.find((d) => d.id === id); if (!deck) { deck = { id, title: p[1] }; mod.decks.push(deck); } return; }
    if (!deck) { errors.push(`${where}: card before any @deck`); return; }
    const t = p[0];
    let c;
    if (t === 'date') { const year = Number(p[1]); if (!Number.isFinite(year) || !p[2]) errors.push(`${where}: date needs year | event`); c = { type: 'date', year, event: p[2], note: p[3] || '' }; }
    else if (t === 'fact') { if (p.length < 6) errors.push(`${where}: fact needs question | answer | 3 wrong answers`); c = { type: 'fact', q: p[1], a: p[2], wrong: p.slice(3, 6), note: p[6] || '' }; }
    else if (t === 'concept') { c = { type: 'concept', name: p[1], def: p[2], ex: p[3] || '', tip: p[4] || '' }; if (!p[2]) errors.push(`${where}: concept needs a definition`); }
    else if (t === 'steps') { const steps = (p[2] || '').split(' ; ').map((x) => x.trim()).filter(Boolean); if (steps.length < 3 || steps.length > 8) errors.push(`${where}: steps needs 3 to 8 steps separated by " ; "`); c = { type: 'steps', name: p[1], steps, note: p[3] || '' }; }
    else if (t === 'case') { c = { type: 'case', text: p[1], answer: p[2], note: p[3] || '' }; }
    else { errors.push(`${where}: unknown line type "${t}"`); return; }
    c.deck = deck.id;
    if (imgField) c.img = imgField;
    if (svgField) { c.svg = svgField; if (!fs.existsSync(path.join(here, '..', 'public/know', svgField + '.svg'))) errors.push(`${where}: missing public/know/${svgField}.svg`); }
    if (creditField) c.credit = creditField;
    // a picture only changes a card's identity for picture questions (several share the same question)
    c.id = `${deck.id}-${hash((c.event || c.q || c.name || c.text) + (c.type === 'fact' ? c.img || '' : ''))}`;
    mod.cards.push(c);
  });
  const names = new Set(mod.cards.filter((c) => c.type === 'concept').map((c) => c.name));
  mod.cards.filter((c) => c.type === 'case').forEach((c) => { if (!names.has(c.answer)) errors.push(`${file}: case answer "${c.answer}" is not a concept name`); });
  const ids = new Set(); mod.cards.forEach((c) => { if (ids.has(c.id)) errors.push(`${file}: duplicate card ${c.id}`); ids.add(c.id); });
  if (errors.length) { console.error(errors.join('\n')); failed = true; continue; }
  // The committed JSON is the source of truth: sessions add cards and fix fields (country
  // placeholders, `do` challenges) straight in it. Never overwrite it unless asked (--force).
  const out = path.join(here, '..', 'src', `know-${mod.id}.json`);
  if (fs.existsSync(out) && !process.argv.includes('--force')) {
    const prev = JSON.parse(fs.readFileSync(out, 'utf8'));
    console.log(`KEEP [${mod.id}]: src/know-${mod.id}.json exists (${prev.cards.length} cards), not overwritten (use --force)`);
    index.push({ id: prev.id, title: prev.title, blurb: prev.blurb, count: prev.cards.length });
    continue;
  }
  fs.writeFileSync(out, JSON.stringify(mod));
  index.push({ id: mod.id, title: mod.title, blurb: mod.blurb, count: mod.cards.length });
  console.log(`OK [${mod.id}]: ${mod.cards.length} cards in ${mod.decks.length} decks`);
}
// keep, in their order, the modules that exist only as JSON (art, vin, insolite…)
const idxFile = path.join(here, '..', 'src', 'know-index.json');
const prevIndex = fs.existsSync(idxFile) ? JSON.parse(fs.readFileSync(idxFile, 'utf8')) : [];
const merged = prevIndex.map((e) => index.find((x) => x.id === e.id) || e);
index.forEach((e) => { if (!merged.find((x) => x.id === e.id)) merged.push(e); });
fs.writeFileSync(idxFile, JSON.stringify(merged));
if (failed) process.exit(1);
