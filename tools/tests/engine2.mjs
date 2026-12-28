// Tests du moteur v2 (src/engine2/index.js), sous Node : node tools/tests/engine2.mjs
import { smooth, normalize, learn, rank, pFaire, pContent, priorHumeur, rng, beta } from '../../src/engine2/index.js';
const errors = [];
const ok = (c, m) => { if (!c) errors.push(m); };
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

// 1. lissage hiérarchique calculé à la main : (3 + 4·0.5) / (5 + 4) = 5/9
ok(near(smooth({ n: 5, s: 3 }, 0.5), 5 / 9), 'smooth 5/9');
ok(near(smooth(undefined, 0.42), 0.42), 'smooth sans données = parent');

// 2. lecture des anciens événements et du schéma v1
ok(normalize({ t: 1, type: 'start', id: 'a', dom: 'vie' }).k === 'do', 'start -> do');
ok(normalize({ t: 1, type: 'choice', act: { id: 'a', dom: 'vie' }, out: { choice: 'skip' } }).k === 'skip', 'choice skip');
ok(near(normalize({ t: 1, type: 'feeling', act: { id: 'a' }, feeling: 5 }).val, 1), 'feeling 5 -> 1');
ok(normalize({ t: 1, type: 'result', act: { id: 'a' }, out: { done: false } }).k === 'stop', 'result non fini');

// 3. oubli : un événement de 21 jours compte moitié
const now = new Date(2027, 0, 30, 10).getTime();
const M0 = learn([{ t: now - 21 * 864e5, type: 'show', id: 'x', dom: 'vie' }], now);
ok(near(M0.faire.act.x.n, 0.5, 1e-6), 'demi-vie 21 j : ' + M0.faire.act.x.n);

// 4. catalogue d'essai
const C = [
  { id: 'v:respire', title: 'Respirer', min: 3, dom: 'vie', energy: 1, screen: false },
  { id: 'v:appel', title: 'Appeler un proche', min: 10, dom: 'vie', energy: 1, screen: false, goal: 'social' },
  { id: 'k:new:culture', title: 'Découvrir : Culture', min: 6, dom: 'savoir', energy: 1, screen: true },
  { id: 'k:new:pensee', title: 'Découvrir : Pensée', min: 6, dom: 'savoir', energy: 1, screen: true },
  { id: 'l:rev:sv', title: 'Réviser le suédois', min: 5, dom: 'langue', energy: 1, screen: true, due: 2, dueN: 12 },
  { id: 'c:sm10', title: 'Circuit', min: 10, dom: 'corps', energy: 2, screen: true },
  { id: 'c:soir', title: 'Soir', min: 8, dom: 'corps', energy: 1, screen: true, evening: true },
];
const ctx = { t: now, part: 'matin', place: 'maison', energy: 2, mood: null, free_min: 30, minutes_today: 0, goals: [] };
const r0 = rank(C, [], ctx, { random: rng(1) });
ok(r0.length === 3, '3 propositions');
ok(new Set(r0.map((a) => a.id)).size === 3, 'pas de doublon');
ok(r0.some((a) => !a.screen), 'au moins une hors écran');
ok(r0[0].dom !== r0[1].dom, 'place 2 dans un autre domaine');
ok(r0[0].id === 'l:rev:sv' && /12 mots à revoir/.test(r0[0].reason || ''), 'révisions dues en tête avec raison : ' + r0[0].id + ' ' + r0[0].reason);

// 5. il apprend ce qui fait du bien selon l'humeur
const ev = [];
for (let d = 1; d <= 10; d++) {
  const t = now - d * 864e5;
  for (const a of C) ev.push({ t, type: 'show', id: a.id, dom: a.dom });
  ev.push({ t: t + 1, type: 'start', id: 'c:soir', dom: 'corps', mood: 'stresse' }, { t: t + 2, type: 'do', id: 'c:soir', dom: 'corps' }, { t: t + 3, type: 'feeling', id: 'c:soir', dom: 'corps', feeling: 5, mood: 'stresse' });
  ev.push({ t: t + 4, type: 'start', id: 'v:appel', dom: 'vie', mood: 'stresse' }, { t: t + 5, type: 'do', id: 'v:appel', dom: 'vie' }, { t: t + 6, type: 'feeling', id: 'v:appel', dom: 'vie', feeling: 1, mood: 'stresse' });
}
const M = learn(ev, now);
ok(pContent(M, C[6], 'stresse').p > 0.85, 'content appris (soir, stressé) : ' + pContent(M, C[6], 'stresse').p);
ok(pContent(M, C[1], 'stresse').p < 0.3, 'pas content appris (appel, stressé) : ' + pContent(M, C[1], 'stresse').p);
ok(pFaire(M, C[6], ctx).p > pFaire(M, C[3], ctx).p, 'P(faire) apprise');
const r1 = rank(C, ev, { ...ctx, mood: 'stresse', part: 'soir' }, { random: rng(2) });
ok(r1.some((a) => a.id === 'c:soir'), 'stressé : la routine du soir proposée');
ok(r1.find((a) => a.id === 'c:soir')?.reason?.includes('fait du bien'), 'raison humeur : ' + r1.find((a) => a.id === 'c:soir')?.reason);

// 6. a priori d'humeur
ok(priorHumeur(C[0], 'stresse') > priorHumeur(C[5], 'stresse'), 'stressé : respirer avant un circuit');
ok(priorHumeur(C[0], null) === 0.5, 'sans humeur : neutre');

// 7. une seule vraie nouveauté mise en avant par jour
const today0 = new Date(now); today0.setHours(0, 0, 0, 0);
const evNew = [{ t: now - 3 * 864e5, type: 'show', id: 'v:respire', dom: 'vie' }, { t: +today0 + 3600e3, type: 'show', id: 'k:new:culture', dom: 'savoir' }];
for (let i = 0; i < 20; i++) { const r = rank(C, evNew, ctx, { random: rng(10 + i) }); ok(!r.some((a) => a.isNew), 'deuxième nouveauté le même jour'); }

// 8. Beta : moyenne de Beta(3, 1) ≈ 0.75
const R = rng(7); let s = 0; for (let i = 0; i < 4000; i++) s += beta(3, 1, R); ok(Math.abs(s / 4000 - 0.75) < 0.03, 'beta moyenne ' + s / 4000);

console.log('errors', JSON.stringify(errors));
process.exit(errors.length ? 1 : 0);
