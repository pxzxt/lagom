// Lists every text the app can read aloud in one language, with the file name each one gets.
// usage: node tools/audio-texts.mjs <sv|ru|fr>
import fs from 'node:fs';
import { NOTES_BY } from '../src/grammar.js';
import { audioTexts } from '../src/audiolist.js';
import { alphabetTexts } from '../src/alphabet-ru.js';
const lang = process.argv[2] || 'sv';
const file = lang === 'sv' ? 'content.json' : `content-${lang}.json`;
const c = JSON.parse(fs.readFileSync(new URL(`../src/${file}`, import.meta.url)));
const out = audioTexts(c, NOTES_BY[lang] || [], lang === 'ru' ? alphabetTexts() : []);
fs.mkdirSync('public/audio', { recursive: true });
fs.writeFileSync(`audio-texts-${lang}.json`, JSON.stringify(out));
console.log(`${lang}: ${out.length} texts to voice`);
