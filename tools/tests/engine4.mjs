// Tests du bandit contextuel bayésien (src/engine2/bandit.js) : node tools/tests/engine4.mjs
import { posterior, sampleTheta, rows, learnBandit, domainMultipliers, features, DIM, cholesky, solveChol } from '../../src/engine2/bandit.js';
import { rng } from '../../src/engine2/index.js';
const errors = []; const ok = (c, m) => { if (!c) errors.push(m); };
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

// 1. cas calculé à la main : a priori N(0, I), σ² = 1, lignes f=[1,0] r=1 et f=[1,1] r=2
//    P = [[3,1],[1,2]], b = [3,2], μ = P⁻¹ b = [0,8 ; 0,6], Σ = P⁻¹ = [[0,4 ; −0,2], [−0,2 ; 0,6]]
const p = posterior([{ f: [1, 0], r: 1, w: 1 }, { f: [1, 1], r: 2, w: 1 }], { mu: [0, 0], prec: [1, 1] }, 1);
ok(near(p.mu[0], 0.8) && near(p.mu[1], 0.6), 'moyenne a posteriori : ' + p.mu);
const R = rng(7); const S = [[0, 0], [0, 0]]; const N = 40000; const m = [0, 0];
const draws = [...Array(N)].map(() => sampleTheta(p, R, 1));
for (const t of draws) { m[0] += t[0] / N; m[1] += t[1] / N; }
for (const t of draws) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) S[i][j] += (t[i] - m[i]) * (t[j] - m[j]) / N;
ok(near(m[0], 0.8, 0.02) && near(m[1], 0.6, 0.02), 'moyenne des tirages : ' + m);
ok(near(S[0][0], 0.4, 0.02) && near(S[1][1], 0.6, 0.02) && near(S[0][1], -0.2, 0.02), 'covariance des tirages : ' + JSON.stringify(S));
// poids d'oubli : une ligne de poids 0,5 compte pour une demi-ligne
const pw = posterior([{ f: [1], r: 2, w: 0.5 }], { mu: [0], prec: [1] }, 1);
ok(near(pw.mu[0], 1 / 1.5), 'ligne pondérée : ' + pw.mu);
// Cholesky sur une matrice 16 × 16
const A = [...Array(DIM)].map((_, i) => [...Array(DIM)].map((_, j) => (i === j ? DIM + 1 : 1 / (1 + Math.abs(i - j)))));
const x = solveChol(cholesky(A), A.map((r) => r.reduce((s, v) => s + v, 0)));
ok(x.every((v) => near(v, 1, 1e-8)), 'résolution 16 × 16');
ok(features({ t: Date.now() }).length === DIM && DIM <= 16, '16 caractéristiques au plus');

// 2. récompense depuis les événements
const T = (d, h, mi = 0) => new Date(2027, 0, d, h, mi).getTime();
const ev = [
  { t: T(4, 8), type: 'show', id: 'c:sm10', dom: 'corps', place: 'bureau', energy: 2 },
  { t: T(4, 8), type: 'show', id: 'l:new', dom: 'langue', place: 'bureau', energy: 2 },
  { t: T(4, 8, 1), type: 'start', id: 'c:sm10', dom: 'corps' },
  { t: T(4, 8, 15), type: 'do', id: 'c:sm10', dom: 'corps', min: 10 },
  { t: T(4, 8, 16), type: 'feeling', id: 'c:sm10', dom: 'corps', feeling: 5 },
  { t: T(5, 9), type: 'start', id: 'v:lire', dom: 'vie' },
];
const rw = rows(ev, T(7, 12));
ok(rw.corps?.length === 1 && near(rw.corps[0].r, 1.3), 'récompense complète 1,3 : ' + JSON.stringify(rw.corps?.map((r) => r.r)));
ok(rw.langue?.length === 1 && rw.langue[0].r === 0, 'montré non choisi : 0');
ok(rw.corps[0].f[4] === 1, 'lieu bureau lu');
ok(!JSON.stringify(rw).includes('zone'), 'aucune zone du corps');

// 3. il apprend le contexte : sport le matin au bureau, langue le soir à la maison
const E = []; const R2 = rng(11);
for (let d = 4; d < 32; d++) for (const [h, place] of [[8, 'bureau'], [20, 'maison']]) {
  const t = T(d, h); E.push({ t, type: 'show', id: 'c:sm10', dom: 'corps', place, energy: 2 }, { t, type: 'show', id: 'l:new', dom: 'langue', place, energy: 2 });
  const dom = (h === 8) === (R2() < 0.9) ? 'corps' : 'langue';
  E.push({ t: t + 6e4, type: 'start', id: dom === 'corps' ? 'c:sm10' : 'l:new', dom }, { t: t + 6e5, type: 'do', id: 'x', dom, min: 10 });
}
const B = learnBandit(E, T(32, 7));
const mAm = domainMultipliers(B, ['corps', 'langue'], { t: T(32, 8), place: 'bureau', energy: 2 }, rng(1));
const mPm = domainMultipliers(B, ['corps', 'langue'], { t: T(32, 20), place: 'maison', energy: 2 }, rng(1));
ok(mAm.mean.corps > mAm.mean.langue, 'le matin au bureau : sport devant ' + JSON.stringify(mAm.mean));
ok(mPm.mean.langue > mPm.mean.corps, 'le soir à la maison : langue devant ' + JSON.stringify(mPm.mean));
let wins = 0; const R3 = rng(5); for (let i = 0; i < 200; i++) { const q = domainMultipliers(B, ['corps', 'langue'], { t: T(32, 8), place: 'bureau', energy: 2 }, R3); if (q.mul.corps > q.mul.langue) wins++; }
ok(wins > 150, 'Thompson suit surtout le meilleur, explore parfois : ' + wins + '/200');
// sans données : a priori seulement, rien ne casse
const B0 = learnBandit([], T(4, 8)); const q0 = domainMultipliers(B0, ['corps', 'vie'], { t: T(4, 8) }, rng(2));
ok(Number.isFinite(q0.mul.corps) && Number.isFinite(q0.mul.vie), 'démarrage à froid');

console.log('errors', JSON.stringify(errors));
process.exit(errors.length ? 1 : 0);
