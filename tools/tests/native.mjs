// Tâche 10 : vérifie native/content/ (après `npx vite-node tools/export-native.mjs`) : tous les fichiers du manifeste
// existent et se lisent, les comptes correspondent aux sources de src/, le README décrit chaque fichier.
// usage : node tools/tests/native.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
const bad = []; const ok = (n, c) => { console.log(c ? 'ok ' : 'KO ', n); if (!c) bad.push(n); };
const J = (p) => JSON.parse(readFileSync(p, 'utf8'));
const man = J('native/content/manifest.json');
ok('manifeste', man.format === 'lagom-content-v1' && man.files.length >= 30);
ok('tous les fichiers lisibles', man.files.every((f) => { try { if (f.endsWith('.json')) J('native/content/' + f); return existsSync('native/content/' + f); } catch { return false; } }));
const knows = readdirSync('src').filter((f) => /^know-.*\.json$/.test(f));
ok('un fichier par module de savoir', knows.every((f) => man.files.includes('knowledge/' + f.replace('know-', ''))));
ok('cartes identiques (quotidien)', J('native/content/knowledge/quotidien.json').cards.length === J('src/know-quotidien.json').cards.length);
ok('suédois = content.json', J('native/content/languages/sv.json').words.length === J('src/content.json').words.length);
const L = J('native/content/languages/index.json').languages; ok('7 langues', L.length === 7 && L.every((l) => man.files.includes(l.file)));
ok('défis', J('native/content/challenges.json').challenges.length > 40);
ok('activités', J('native/content/activities.json').activities.every((a) => a.id && a.title && a.min > 0));
ok('programmes', J('native/content/body/programs.json').programs.every((p) => p.days.every((d) => d.items.every((i) => J('native/content/body/exercises.json').exercises[i.ex]))));
ok('pays', J('native/content/country.json').byCountry.CH.antipoison.includes('145'));
ok('grammaire 7 langues', Object.keys(J('native/content/grammar.json').byLang).length === 7);
const readme = readFileSync('native/content/README.md', 'utf8');
ok('README décrit chaque fichier', ['languages/', 'grammar.json', 'knowledge/', 'exercises.json', 'programs.json', 'musclemap.json', 'challenges.json', 'discover.json', 'activities.json', 'facts.json', 'country.json'].every((x) => readme.includes(x)));
console.log('errors', bad);
