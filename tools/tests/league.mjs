// Tâche 7b : logique des ligues, avec des données de test (ici seulement, jamais dans l'app).
// usage : node tools/tests/league.mjs
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const L = await import('../../src/league.js');
const bad = []; const ok = (name, c) => { console.log(c ? 'ok ' : 'KO ', name); if (!c) bad.push(name); };
const rnd = (() => { let s = 42; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })();
ok('10 niveaux nommés', L.LEVELS.length === 10 && L.LEVELS[0] === 'Graine' && L.LEVELS[9] === 'Sommet');
ok('plafond 60 par jour', L.capWeek([200, 30, 0, 61, -5, 60, 10]) === 60 + 30 + 0 + 60 + 0 + 60 + 10);
ok('plafond semaine 420', L.capWeek([999, 999, 999, 999, 999, 999, 999, 999]) === 420);
// 95 joueurs niveau 2 + 12 niveau 9 + 3 niveau 0
const players = [...Array.from({ length: 95 }, (_, i) => ({ id: 'a' + i, pseudo: 'A' + i, level: 2, recent: Math.round(rnd() * 400) })),
  ...Array.from({ length: 12 }, (_, i) => ({ id: 's' + i, pseudo: 'S' + i, level: 9, recent: 100 })), ...Array.from({ length: 3 }, (_, i) => ({ id: 'g' + i, pseudo: 'G' + i, level: 0 }))];
const groups = L.makeGroups(players);
ok('groupes ≤ 30', groups.every((g) => g.members.length <= 30));
ok('95 → 4 groupes équilibrés (24/24/24/23)', groups.filter((g) => g.level === 2).map((g) => g.members.length).join() === '24,24,24,23');
ok('un seul niveau par groupe', groups.every((g) => g.members.every((m) => m.level === g.level)));
const g2 = groups.filter((g) => g.level === 2); const avg = (g) => g.members.reduce((a, m) => a + m.recent, 0) / g.members.length;
ok('niveau proche : groupes triés par moyenne récente', avg(g2[0]) >= avg(g2[1]) && avg(g2[1]) >= avg(g2[2]));
ok('tout le monde placé une fois', groups.reduce((a, g) => a + g.members.length, 0) === 110);
// groupe complet de 30
const g30 = { level: 3, members: Array.from({ length: 30 }, (_, i) => ({ id: 'p' + i, pseudo: 'P' + i, points: 300 - i * 10, at: i })) };
const r = L.rankGroup(g30);
ok('montée = 7 premiers', r.filter((x) => x.zone === 'up').map((x) => x.rank).join() === '1,2,3,4,5,6,7');
ok('descente = 5 derniers', r.filter((x) => x.zone === 'down').map((x) => x.rank).join() === '26,27,28,29,30');
ok('égalité : arrivé le premier devant', L.rankGroup({ level: 3, members: [{ id: 'b', points: 50, at: 2 }, { id: 'a', points: 50, at: 1 }] })[0].id === 'a');
ok('points envoyés trop hauts plafonnés', L.rankGroup({ level: 1, members: [{ id: 'x', points: 5000 }] })[0].points === 420);
ok('0 point ne monte pas', L.rankGroup({ level: 1, members: Array.from({ length: 30 }, (_, i) => ({ id: 'z' + i, points: 0 })) }).every((x) => x.zone !== 'up'));
ok('Sommet : pas de montée', L.rankGroup({ level: 9, members: g30.members }).every((x) => x.zone !== 'up'));
ok('Graine : pas de descente', L.rankGroup({ level: 0, members: g30.members }).every((x) => x.zone !== 'down'));
ok('petit groupe de 8 : zones réduites', JSON.stringify(L.zones(8, 4)) === JSON.stringify({ up: 2, down: 1 }));
const after = L.endOfWeek([g30]);
ok('fin de semaine : niveaux 4 / 3 / 2', after.find((x) => x.id === 'p0').level === 4 && after.find((x) => x.id === 'p10').level === 3 && after.find((x) => x.id === 'p29').level === 2 && after.every((x) => x.points === 0));
const vm = L.viewModel(g30, 'p27');
ok('vue : aucune menace de descente', vm.me.zone === 'down' && !/rétrograd|descen|attention|risque/i.test(vm.line));
ok('vue : montée annoncée', /Fleur/.test(L.viewModel(g30, 'p1').line));
ok('pas de notification de descente', L.NOTIFY_DEMOTION === false);
ok('pas de serveur dans l\'app', L.LEAGUE_SERVER === null);
L.leave(); ok('quitter en un clic', L.leagueState().out === true); L.rejoin(); ok('revenir', L.leagueState().out === false);
console.log('errors', bad);
