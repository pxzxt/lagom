// Muscle illustration in the style of anatomy apps: a shaded, fibred body on a dark tile, zoomed on the muscles
// an exercise works, the main ones in red and the helpers in orange.
// Muscle outlines from react-body-highlighter (© 2020 GV79, MIT licence), smoothed and shaded here.
import MAP from './musclemap.json';
import { TARGET } from './training-data.js';

const NAMES = { chest: 'pectoraux', obliques: 'obliques', abs: 'abdominaux', biceps: 'biceps', triceps: 'triceps', 'front-deltoids': 'épaules', 'back-deltoids': 'arrière des épaules', abductors: 'abducteurs', adductor: 'adducteurs', quadriceps: 'quadriceps', calves: 'mollets', 'left-soleus': 'mollets', 'right-soleus': 'mollets', forearm: 'avant-bras', trapezius: 'trapèzes', 'upper-back': 'dos (grand dorsal, rhomboïdes)', 'lower-back': 'bas du dos', gluteal: 'fessiers', hamstring: 'ischio-jambiers' };
// fibre direction of each muscle, in degrees, for the hatching
const FIBRE = { chest: 160, obliques: 60, abs: 0, biceps: 90, triceps: 90, 'front-deltoids': 100, 'back-deltoids': 80, abductors: 80, adductor: 70, quadriceps: 85, calves: 90, 'left-soleus': 90, 'right-soleus': 90, forearm: 80, trapezius: 135, 'upper-back': 60, 'lower-back': 90, gluteal: 30, hamstring: 92, head: 0, neck: 90, knees: 0 };

const pts = (s) => s.trim().split(/\s+/).map(Number).reduce((a, v, i) => (i % 2 ? (a[a.length - 1].push(v), a) : (a.push([v]), a)), []);
// closed Catmull-Rom spline through the outline points: soft, organic shapes
function smooth(p) {
  const n = p.length;
  if (n < 3) return '';
  let d = `M${p[0][0].toFixed(2)} ${p[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    const t = 0.18;
    d += ` C${(p1[0] + (p2[0] - p0[0]) * t).toFixed(2)} ${(p1[1] + (p2[1] - p0[1]) * t).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) * t).toFixed(2)} ${(p2[1] - (p3[1] - p1[1]) * t).toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + 'Z';
}
const CACHE = {};
function shapes(side) {
  if (CACHE[side]) return CACHE[side];
  return (CACHE[side] = MAP[side].map((g) => ({ m: g.m, parts: g.p.map((s) => { const p = pts(s); const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return { d: smooth(p), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; }) })));
}

let uid = 0;
function Tile({ side, t, label }) {
  const id = `mm${++uid}`;
  const sh = shapes(side);
  const level = (m) => (t.p.includes(m) ? 2 : t.s.includes(m) ? 1 : 0);
  // zoom on the worked muscles of this side
  let box = null;
  for (const g of sh) if (level(g.m)) for (const pr of g.parts) box = box ? [Math.min(box[0], pr.box[0]), Math.min(box[1], pr.box[1]), Math.max(box[2], pr.box[2]), Math.max(box[3], pr.box[3])] : [...pr.box];
  if (!box) box = [0, 0, 100, 200];
  const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
  let h = Math.max(box[3] - box[1] + 26, (box[2] - box[0] + 26) * 1.0, 62);
  h = Math.min(h, 200);
  const w = h; // square tile
  const vx = Math.max(-10, Math.min(110 - w, cx - w / 2)), vy = Math.max(-4, Math.min(204 - h, cy - h / 2));
  return (
    <figure class="mm-tile">
      <svg viewBox={`${vx.toFixed(1)} ${vy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}n`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FAFAF8" /><stop offset="0.55" stop-color="#D9DAD6" /><stop offset="1" stop-color="#8E908B" /></linearGradient>
          <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F08A62" /><stop offset="0.5" stop-color="#D2552F" /><stop offset="1" stop-color="#8E2A16" /></linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7C4A4" /><stop offset="0.55" stop-color="#E79A72" /><stop offset="1" stop-color="#B2643F" /></linearGradient>
          <radialGradient id={`${id}l`} cx="0.35" cy="0.25" r="0.9"><stop offset="0" stop-color="#fff" stop-opacity="0.55" /><stop offset="0.6" stop-color="#fff" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity="0.25" /></radialGradient>
          {Object.entries(FIBRE).map(([m, a]) => <pattern id={`${id}f${m}`} width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform={`rotate(${a})`}><line x1="0" y1="0" x2="0" y2="1.6" stroke="#000" stroke-opacity="0.16" stroke-width="0.35" /></pattern>)}
        </defs>
        <rect x={vx - 5} y={vy - 5} width={w + 10} height={h + 10} fill="#111311" />
        {/* the body underneath fills the gaps: they read as the dark lines between muscles */}
        <g fill="#6E716C" stroke="#6E716C" stroke-width="2.6" stroke-linejoin="round">{sh.map((g) => g.parts.map((pr) => <path d={pr.d} />))}</g>
        {sh.map((g) => { const lv = level(g.m); const fillId = lv === 2 ? 'p' : lv === 1 ? 's' : 'n'; return g.parts.map((pr) => (
          <g>
            <path d={pr.d} fill={`url(#${id}${fillId})`} stroke="#3B3D3A" stroke-width="0.35" />
            {g.m !== 'head' && <path d={pr.d} fill={`url(#${id}f${g.m})`} />}
            <path d={pr.d} fill={`url(#${id}l)`} />
          </g>
        )); })}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export function MuscleMap({ id, compact }) {
  const t = TARGET[id];
  if (!t) return null;
  const all = [...t.p, ...t.s];
  const front = MAP.front.some((g) => all.includes(g.m)), back = MAP.back.some((g) => all.includes(g.m));
  const prim = (side) => MAP[side].some((g) => t.p.includes(g.m));
  // the side with the main muscles comes first; the other side only if it has worked muscles too
  const sides = [];
  if (prim('front') || (!prim('back') && front)) sides.push('front');
  if (back && (prim('back') || !compact)) sides.push('back');
  if (!sides.length) sides.push('front');
  if (compact && sides.length > 1) sides.length = 1;
  const label = (list) => [...new Set(list.map((m) => NAMES[m]).filter(Boolean))].join(', ');
  return (
    <div class={'mm' + (compact ? ' compact' : '')}>
      <div class="mm-pair">{sides.map((s) => <Tile side={s} t={t} label={s === 'front' ? 'Face' : 'Dos'} />)}</div>
      {!compact && <div class="mm-legend">
        {t.p.length > 0 && <p><span class="sw p" />Muscles principaux : <strong>{label(t.p)}</strong></p>}
        {t.s.length > 0 && <p><span class="sw s" />Ils aident : {label(t.s)}</p>}
      </div>}
    </div>
  );
}
