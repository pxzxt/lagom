// Animated movement demo: a simple figure that loops through an exercise's keyframes (lift faster, lower slower),
// with numbered points that show what to watch. Pure SVG, works offline.
import { useEffect, useRef, useState } from 'preact/hooks';
import { POSES } from './demo-poses.js';

const INK = '#1D2320', NEAR = '#2F4A41', FAR = '#9DB8AD', RED = '#8A2F23', LINE = '#D4D8CF', SAF = '#C98A1B', PROP = '#B9BDB4';
const S = 1.22;
const L = { torso: 50 * S, neck: 15 * S, ua: 28 * S, fa: 26 * S, th: 36 * S, sh: 36 * S, foot: 11 * S };
const rad = (d) => (d * Math.PI) / 180;
const down = (a, len) => [Math.sin(rad(a)) * len, Math.cos(rad(a)) * len];   // angle from "pointing down"
const up = (a, len) => [Math.sin(rad(a)) * len, -Math.cos(rad(a)) * len];    // angle from "pointing up"
const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
export const lerp = (a, b, k) => (typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], k)) : a);
export const mix = (f, g, k) => { const o = {}; for (const key of Object.keys(f)) o[key] = g[key] === undefined ? f[key] : lerp(f[key], g[key], k); return o; };
export const ease = (k) => 0.5 - Math.cos(Math.PI * k) / 2;

export function sideJoints(p) {
  const leg = p.l, leg2 = p.l2 || p.l;
  let hip = p.hip;
  if (p.foot) hip = add(add(p.foot, down(leg[1], -L.sh)), down(leg[0], -L.th));
  const shoulder = add(hip, up(p.t, L.torso));
  const head = add(shoulder, up(p.t * 0.85, L.neck));
  const arm = (a) => { const e = add(shoulder, down(a[0], L.ua)); return [e, add(e, down(a[1], L.fa))]; };
  const legj = (l) => { const k = add(hip, down(l[0], L.th)); const an = add(k, down(l[1], L.sh)); return [k, an]; };
  const [elbow, hand] = arm(p.a), [elbow2, hand2] = arm(p.a2 || p.arm2 || p.a);
  const [knee, ankle] = legj(leg), [knee2, ankle2] = legj(leg2);
  const toeA = p.toe === undefined ? 90 : p.toe;
  const toe = add(ankle, down(toeA, L.foot)), toe2 = add(ankle2, down(toeA, L.foot));
  const back = add(hip, up(p.t, L.torso * 0.5));
  return { hip, shoulder, head, elbow, hand, elbow2, hand2, knee, ankle, knee2, ankle2, toe, toe2, back, heel: ankle, foot: ankle };
}

const seg = (a, b, w, c, extra = {}) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} stroke-width={w} stroke-linecap="round" {...extra} />;

function Side({ p, props }) {
  const j = sideJoints(p);
  const has = (x) => props.includes(x);
  const out = [];
  // props behind the figure
  if (has('floor') || has('step')) out.push(<line x1="10" y1="186" x2="230" y2="186" stroke={LINE} stroke-width="3" />);
  if (has('step')) out.push(<rect x="104" y="176" width="40" height="10" rx="2" fill={PROP} />);
  if (has('seat')) out.push(<rect x={j.hip[0] - 22} y={j.hip[1] + 6} width="44" height="8" rx="3" fill={PROP} />, <line x1={j.hip[0]} y1={j.hip[1] + 14} x2={j.hip[0]} y2="186" stroke={PROP} stroke-width="5" />);
  if (has('back')) { const b1 = add(j.hip, up(p.t, -6)), b2 = add(j.hip, up(p.t, L.torso + 4)); const off = down(p.t - 90, 9); out.push(seg(add(b1, off), add(b2, off), 7, PROP)); }
  if (has('bench') || has('benchlow')) out.push(<rect x="40" y={j.hip[1] + 7} width="140" height="9" rx="3" fill={PROP} />, <line x1="60" y1={j.hip[1] + 16} x2="60" y2="186" stroke={PROP} stroke-width="5" />, <line x1="160" y1={j.hip[1] + 16} x2="160" y2="186" stroke={PROP} stroke-width="5" />, <line x1="10" y1="186" x2="230" y2="186" stroke={LINE} stroke-width="3" />);
  if (has('bench30')) { const b1 = add(j.hip, up(p.t, -10)), b2 = add(j.hip, up(p.t, L.torso + 8)); const off = down(p.t - 90, 9); out.push(seg(add(b1, off), add(b2, off), 8, PROP), <rect x={j.hip[0] - 4} y={j.hip[1] + 6} width="40" height="8" rx="3" fill={PROP} />, <line x1={j.hip[0] + 10} y1={j.hip[1] + 14} x2={j.hip[0] + 10} y2="186" stroke={PROP} stroke-width="5" />, <line x1="10" y1="186" x2="230" y2="186" stroke={LINE} stroke-width="3" />); }
  if (has('bench2')) out.push(<rect x="30" y="140" width="46" height="8" rx="3" fill={PROP} />, <line x1="53" y1="148" x2="53" y2="186" stroke={PROP} stroke-width="5" />);
  if (has('benchhigh')) out.push(<rect x="150" y="150" width="80" height="8" rx="3" fill={PROP} />, <line x1="160" y1="158" x2="160" y2="186" stroke={PROP} stroke-width="5" />, <line x1="220" y1="158" x2="220" y2="186" stroke={PROP} stroke-width="5" />);
  if (has('pullbar')) out.push(<line x1="90" y1="22" x2="200" y2="22" stroke={PROP} stroke-width="5" />);
  if (has('door')) out.push(<rect x="80" y="20" width="10" height="166" fill={PROP} />);
  const anchor = has('cablehigh') ? [150, 20] : has('cabletop') ? [j.hand[0] + 4, -12] : has('cablelow') ? [215, j.hand[1] + 4] : has('cableface') ? [220, j.head[1]] : has('band') ? [220, j.shoulder[1] + 12] : null;
  if (anchor) out.push(<circle cx={anchor[0]} cy={anchor[1]} r="5" fill={PROP} />, seg(anchor, j.hand, 2, has('band') ? SAF : PROP, has('band') ? { 'stroke-dasharray': '5 3' } : {}));
  if (has('plate')) { const n = down(p.l[1] + 90, 18); out.push(seg(add(j.toe, n), add(j.toe, [-n[0], -n[1]]), 7, PROP)); }
  if (has('handles')) out.push(<circle cx={j.hand[0]} cy={j.hand[1]} r="4" fill={PROP} />);
  // far limbs (lighter), torso and head, near limbs (darker)
  out.push(seg(j.hip, j.knee2, 9, FAR), seg(j.knee2, j.ankle2, 8, FAR), seg(j.ankle2, j.toe2, 6, FAR));
  out.push(seg(j.shoulder, j.elbow2, 8, FAR), seg(j.elbow2, j.hand2, 7, FAR));
  out.push(seg(j.hip, j.shoulder, 14, INK), <circle cx={j.head[0]} cy={j.head[1]} r="12" fill={INK} />);
  out.push(seg(j.hip, j.knee, 10, NEAR), seg(j.knee, j.ankle, 9, NEAR), seg(j.ankle, j.toe, 6, NEAR));
  out.push(seg(j.shoulder, j.elbow, 9, NEAR), seg(j.elbow, j.hand, 8, NEAR));
  if (has('pad')) out.push(<circle cx={j.ankle[0]} cy={j.ankle[1]} r="7" fill="none" stroke={PROP} stroke-width="4" />);
  if (has('db')) out.push(<circle cx={j.hand[0]} cy={j.hand[1]} r="6.5" fill={INK} stroke="#F8F7F2" stroke-width="1.5" />);
  return { out, j };
}

export function frontJoints(p) {
  const hip = [120, 118], shoulderY = 66, sw = 18;
  const head = [120, 46];
  const sL = [120 - sw, shoulderY], sR = [120 + sw, shoulderY];
  const a = p.a || [5, 5];
  // left arm goes to screen-left (negative x), right arm to the right
  const eR = add(sR, [Math.sin(rad(a[0])) * L.ua, Math.cos(rad(a[0])) * L.ua]);
  const hR = add(eR, [Math.sin(rad(a[1])) * L.fa, Math.cos(rad(a[1])) * L.fa]);
  const eL = [240 - eR[0], eR[1]], hL = [240 - hR[0], hR[1]];
  return { hip, head, sL, sR, eL, eR, hL, hR, shoulder: sR, elbow: eR, hand: hR, back: [120, 92] };
}
function Front({ p, props }) {
  const j = frontJoints(p);
  const has = (x) => props.includes(x);
  const out = [];
  if (has('wallf')) out.push(<rect x="30" y="10" width="180" height="176" fill="#EEF0EA" />);
  if (has('floorf') || has('seatf') || has('db') || has('wallf')) out.push(<line x1="10" y1="186" x2="230" y2="186" stroke={LINE} stroke-width="3" />);
  if (has('seatf')) out.push(<rect x="88" y="124" width="64" height="9" rx="3" fill={PROP} />, <line x1="120" y1="133" x2="120" y2="186" stroke={PROP} stroke-width="5" />);
  if (has('prone')) out.push(<rect x="70" y="10" width="100" height="176" rx="8" fill="#EEF0EA" />);
  const legs = has('seatf') ? [[[108, 128], [96, 150], [96, 184]], [[132, 128], [144, 150], [144, 184]]] : [[[110, 118], [106, 152], [104, 184]], [[130, 118], [134, 152], [136, 184]]];
  if (!has('prone')) legs.forEach(([h, k, f]) => out.push(seg(h, k, 10, NEAR), seg(k, f, 9, NEAR)));
  if (has('prone')) legs.forEach(([h, k, f]) => out.push(seg(h, k, 10, FAR), seg(k, f, 9, FAR)));
  out.push(<path d={`M${j.sL[0]} ${j.sL[1]} L${j.sR[0]} ${j.sR[1]} L${j.hip[0] + 10} ${j.hip[1]} L${j.hip[0] - 10} ${j.hip[1]} Z`} fill={INK} stroke={INK} stroke-width="8" stroke-linejoin="round" />);
  out.push(<circle cx={j.head[0]} cy={j.head[1]} r="11" fill={INK} />);
  if (p.cross) {
    out.push(seg(j.sR, [96, 74], 9, NEAR), seg([96, 74], [74, 72], 8, NEAR), seg(j.sL, [92, 90], 8, NEAR), seg([92, 90], [104, 74], 7, NEAR));
  } else {
    out.push(seg(j.sR, j.eR, 9, NEAR), seg(j.eR, j.hR, 8, NEAR), seg(j.sL, j.eL, 9, NEAR), seg(j.eL, j.hL, 8, NEAR));
    if (has('db')) out.push(<rect x={j.hR[0] - 3} y={j.hR[1] - 9} width="6" height="18" rx="2" fill={INK} />, <rect x={j.hL[0] - 3} y={j.hL[1] - 9} width="6" height="18" rx="2" fill={INK} />);
  }
  return { out, j };
}

export function topJoints(p) {
  const c = [120, 100];
  const sR = [150, 100], elbow = [154, 128];
  const fa = p.fa === undefined ? 90 : p.fa;
  // forearm from the elbow: 0 = across the belly (towards -x), 90 = straight ahead (down the screen), 150 = turned out
  const a = rad(fa);
  const hand = add(elbow, [-Math.cos(a) * 34, Math.sin(a) * 34]);
  return { c, sR, elbow, hand, body: c };
}
function Top({ p, props }) {
  const has = (x) => props.includes(x);
  const out = [];
  if (p.press !== undefined) {
    const k = p.press;
    const c = [120, 90];
    const hand = [120, 120 + k * 40];
    out.push(<circle cx="215" cy="100" r="5" fill={PROP} />, seg([215, 100], hand, 2, SAF, { 'stroke-dasharray': '5 3' }));
    out.push(<ellipse cx={c[0]} cy={c[1]} rx="36" ry="14" fill={INK} />, <circle cx={c[0]} cy={c[1]} r="11" fill={NEAR} />);
    out.push(seg([90, 92], hand, 8, NEAR), seg([150, 92], hand, 8, NEAR));
    out.push(<text x="120" y="190" font-size="11" fill="#5A615C" text-anchor="middle">vu de dessus</text>);
    return { out, j: { body: c, hand } };
  }
  const j = topJoints(p);
  if (has('bandin')) out.push(<circle cx="40" cy="160" r="5" fill={PROP} />, seg([40, 160], j.hand, 2, SAF, { 'stroke-dasharray': '5 3' }));
  if (has('bandout')) out.push(<circle cx="215" cy="160" r="5" fill={PROP} />, seg([215, 160], j.hand, 2, SAF, { 'stroke-dasharray': '5 3' }));
  out.push(<ellipse cx={j.c[0]} cy={j.c[1]} rx="38" ry="15" fill={INK} />, <circle cx={j.c[0]} cy={j.c[1]} r="12" fill={NEAR} />);
  out.push(<rect x="146" y="104" width="10" height="16" rx="4" fill={SAF} opacity="0.7" />);
  out.push(seg(j.sR, j.elbow, 9, NEAR), seg(j.elbow, j.hand, 8, NEAR));
  out.push(seg([90, 100], [86, 126], 9, FAR));
  if (has('lying')) out.push(<circle cx={j.hand[0]} cy={j.hand[1]} r="6" fill={INK} />);
  out.push(<text x="120" y="190" font-size="11" fill="#5A615C" text-anchor="middle">{has('lying') ? 'couché sur le côté, vu de dessus' : 'vu de dessus'}</text>);
  return { out, j };
}

function draw(view, p, props) { return view === 'front' ? Front({ p, props }) : view === 'top' ? Top({ p, props }) : Side({ p, props }); }

const boxes = {};
function fitBox(D) {
  const key = D.frames.length + JSON.stringify(D.frames[0]) + D.view;
  if (boxes[key]) return boxes[key];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const n = Math.max(1, D.frames.length - 1);
  for (let k = 0; k <= 8; k++) {
    const pos = (k / 8) * n; const f = Math.min(n - 1, Math.floor(pos));
    const p = D.frames.length > 1 ? mix(D.frames[f], D.frames[f + 1], pos - f) : D.frames[0];
    const { j } = draw(D.view, p, D.props);
    for (const v of Object.values(j)) if (Array.isArray(v) && typeof v[0] === 'number') { x0 = Math.min(x0, v[0]); y0 = Math.min(y0, v[1]); x1 = Math.max(x1, v[0]); y1 = Math.max(y1, v[1]); }
  }
  // room for the head, the props and the numbered marks
  x0 -= 30; x1 += 34; y0 -= 32; y1 = Math.max(y1 + 14, Math.min(196, y1 + 30));
  if (D.view !== 'side') { x0 = Math.min(x0, 20); x1 = Math.max(x1, 220); y1 = Math.max(y1, 192); }
  let w = x1 - x0, h = y1 - y0;
  // keep a pleasant 4:3 frame
  if (w / h < 4 / 3) { const nw = (h * 4) / 3; x0 -= (nw - w) / 2; w = nw; } else { const nh = (w * 3) / 4; y0 -= (nh - h) / 2; h = nh; }
  return (boxes[key] = [x0, y0, w, h].map((v) => Math.round(v)));
}

export function hasDemo(id) { return !!POSES[id]; }

// at: a fixed position 0..1 (for previews and tests); otherwise it loops
export function Demo({ id, at, small }) {
  const D = POSES[id];
  const [k, setK] = useState(at === undefined ? 0 : at);
  const [play, setPlay] = useState(at === undefined);
  const t0 = useRef(performance.now());
  useEffect(() => {
    if (!D || !play || D.frames.length < 2) return;
    let raf;
    const [upS, downS] = D.tempo;
    const hold = 0.5, top = 0.35;
    const n = D.frames.length - 1;
    const cycle = n > 1 ? n * 1.4 + hold * 2 : hold + upS + top + downS;
    const tick = (now) => {
      const s = ((now - t0.current) / 1000) % cycle;
      let v;
      if (n > 1) { v = Math.min(1, Math.max(0, (s - hold) / (cycle - hold * 2))); }
      else if (s < hold) v = 0; else if (s < hold + upS) v = ease((s - hold) / upS); else if (s < hold + upS + top) v = 1; else v = 1 - ease((s - hold - upS - top) / downS);
      setK(v);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [id, play]);
  if (!D) return null;
  const n = D.frames.length - 1;
  const pos = n ? k * n : 0;
  const f = Math.min(n - 1, Math.floor(pos));
  const p = n ? mix(D.frames[Math.max(0, f)], D.frames[Math.max(0, f) + 1], ease(pos - Math.max(0, f))) : D.frames[0];
  const { out, j } = draw(D.view, p, D.props);
  const box = fitBox(D);
  const marks = D.marks.map((m, i) => { const pt = j[m.at]; return pt ? <g><circle cx={pt[0] + 13} cy={pt[1] - 11} r="8" fill={RED} /><text x={pt[0] + 13} y={pt[1] - 7.5} font-size="10" font-weight="700" fill="#fff" text-anchor="middle">{i + 1}</text></g> : null; });
  return (
    <figure class={'demo' + (small ? ' small' : '')}>
      <svg viewBox={box.join(' ')} role="img" aria-label="Démonstration du mouvement">
        <rect x={box[0]} y={box[1]} width={box[2]} height={box[3]} fill="#F8F7F2" />
        {out}{marks}
      </svg>
      {!small && <figcaption>
        <ol class="demo-marks">{D.marks.map((m) => <li>{m.text}</li>)}</ol>
        <div class="demo-foot">
          {!D.hold && D.frames.length > 1 && <span>{D.frames.length > 2 ? 'Enchaîne les positions lentement' : `Effort en ${D.tempo[0]} s · retour en ${String(D.tempo[1]).replace('.', ',')} s`}</span>}
          {D.hold && <span>Position à tenir</span>}
          {at === undefined && D.frames.length > 1 && <button class="link-btn" onClick={() => { setPlay(!play); t0.current = performance.now(); }}>{play ? 'Pause' : 'Rejouer'}</button>}
        </div>
      </figcaption>}
    </figure>
  );
}
