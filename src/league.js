// Tâche 7b : ligues hebdomadaires façon Duolingo, prêtes pour un futur serveur (voir night/LIGUES-SERVEUR.md).
// Logique pure, sans réseau : groupes de 30 de niveau proche, classement, montée (7 premiers), descente (5 derniers),
// 10 niveaux. Dans l'app, il n'y a AUCUN concurrent tant qu'il n'y a pas de serveur : l'écran le dit. Les données de
// test vivent seulement dans tools/tests/league.mjs.
// Règles de bien-être codées ici :
// - points plafonnés à DAY_CAP (60) par jour, quoi qu'envoie le client (le serveur appliquera la même règle) ;
// - jamais de notification « tu vas être rétrogradé » (NOTIFY_DEMOTION = false, rien ne programme de rappel) ;
// - un clic pour quitter les ligues (leave()), sans confirmation culpabilisante ; on peut revenir quand on veut.
export const LEVELS = ['Graine', 'Pousse', 'Tige', 'Feuille', 'Fleur', 'Fruit', 'Arbre', 'Forêt', 'Montagne', 'Sommet'];
export const GROUP = 30, UP = 7, DOWN = 5, DAY_CAP = 60, WEEK_CAP = 7 * DAY_CAP;
export const NOTIFY_DEMOTION = false;
export const LEAGUE_SERVER = null; // pas de serveur : les ligues ouvrent avec l'app iPhone

const clampLevel = (l) => Math.max(0, Math.min(LEVELS.length - 1, Math.round(+l || 0)));
// points de la semaine à partir des points par jour : chaque jour plafonné, total plafonné
export const capWeek = (perDay = []) => Math.min(WEEK_CAP, perDay.slice(0, 7).reduce((a, p) => a + Math.max(0, Math.min(DAY_CAP, Math.round(+p || 0))), 0));

// zones selon la taille du groupe (un petit groupe ne fait pas monter ou descendre la moitié des gens)
export function zones(n, level) {
  const up = level >= LEVELS.length - 1 ? 0 : Math.min(UP, Math.floor(n / 4));
  const down = level <= 0 ? 0 : Math.min(DOWN, Math.floor(n / 6));
  return { up, down };
}

// groupes de niveau proche : même niveau, puis triés par moyenne récente (`recent`), découpés en groupes égaux de ≤ 30
export function makeGroups(players, size = GROUP) {
  const byLevel = new Map();
  for (const p of players) { const l = clampLevel(p.level); if (!byLevel.has(l)) byLevel.set(l, []); byLevel.get(l).push({ ...p, level: l }); }
  const groups = [];
  for (const [level, list] of [...byLevel.entries()].sort((a, b) => a[0] - b[0])) {
    list.sort((a, b) => (b.recent || 0) - (a.recent || 0) || String(a.id).localeCompare(String(b.id)));
    const n = Math.ceil(list.length / size), base = Math.floor(list.length / n), extra = list.length % n;
    let i = 0;
    for (let g = 0; g < n; g++) { const k = base + (g < extra ? 1 : 0); groups.push({ level, members: list.slice(i, i + k) }); i += k; }
  }
  return groups;
}

// classement d'un groupe : points (plafonnés) décroissants, à égalité celui qui y est arrivé le premier (`at`), puis l'id
export function rankGroup(group) {
  const rows = group.members.map((m) => ({ ...m, points: Math.min(WEEK_CAP, Math.max(0, Math.round(+m.points || 0))) }));
  rows.sort((a, b) => b.points - a.points || (a.at ?? Infinity) - (b.at ?? Infinity) || String(a.id).localeCompare(String(b.id)));
  const { up, down } = zones(rows.length, group.level);
  return rows.map((r, i) => {
    const rank = i + 1;
    // 0 point : on ne monte pas ; la descente ne touche que les 5 derniers
    const zone = rank <= up && r.points > 0 ? 'up' : rank > rows.length - down ? 'down' : 'stay';
    return { ...r, rank, zone };
  });
}
export const nextLevel = (level, zone) => clampLevel(level + (zone === 'up' ? 1 : zone === 'down' ? -1 : 0));

// fin de semaine : nouveaux niveaux pour tout le monde, points remis à zéro
export function endOfWeek(groups) {
  return groups.flatMap((g) => rankGroup(g).map((r) => ({ id: r.id, pseudo: r.pseudo, level: nextLevel(g.level, r.zone), recent: r.points, points: 0 })));
}

// ce que l'écran affiche pour moi
export function viewModel(group, meId) {
  const rows = rankGroup(group), me = rows.find((r) => r.id === meId) || null;
  const { up, down } = zones(rows.length, group.level);
  return { level: group.level, name: LEVELS[group.level], next: LEVELS[group.level + 1] || null, rows, me, up, down,
    // une phrase neutre, jamais de menace de descente
    line: me ? (me.zone === 'up' ? `Tu es dans les ${up} premiers : la semaine prochaine, ${LEVELS[nextLevel(group.level, 'up')]}.` : `${me.points} points cette semaine. Chaque minute compte, jusqu’à ${DAY_CAP} par jour.`) : '' };
}

// préférences locales : quitter / revenir en un clic
const KEY = 'lagom-league';
export const leagueState = () => { try { return { out: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { out: false }; } };
export const leave = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...leagueState(), out: true })); } catch {} };
export const rejoin = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...leagueState(), out: false })); } catch {} };
