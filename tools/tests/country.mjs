import { localizeModule } from '../../src/country.js';
import fs from 'fs';
for (const n of ['quotidien','montagne','finances']) {
  const m = JSON.parse(fs.readFileSync(new URL(`../../src/know-${n}.json`, import.meta.url)));
  for (const cc of ['FR','CH','BE','CA','LU','autre',null]) {
    const o = localizeModule(m, cc); const s = JSON.stringify(o);
    const left = (s.match(/\{(urgence|pompiers|samu|antipoison|site)\}/g)||[]).length;
    const fire = o.cards.find(c=>c.id==='urgences-a436f542'); const pl=o.cards.find(c=>c.id==='plantes-c70ab3f3');
    console.log(n, cc, o.cards.length, 'tokens left', left, n==='quotidien'? fire.steps[2] : n==='montagne'? pl.a : o.cards[0].ex.slice(0,30), o.cards.filter(c=>c.cc||c.notcc).map(c=>c.id).join(','));
  }
}
