// Muscle illustration: a detailed anatomical body on a dark tile, zoomed on the muscles an exercise works,
// coloured in red (main muscles) and lighter red (helpers), like the anatomy views of fitness apps.
// Body art and muscle masks: js-rich-body-highlighter (MIT licence).
import { useEffect, useRef, useState } from 'preact/hooks';
import { MuscleMap as RichMap } from 'js-rich-body-highlighter';
import { TARGET, EX, ZONES } from './training-data.js';
import { zoneFact } from './anecdotes.js';

const BODY = { front: `${import.meta.env.BASE_URL}body/male-front-dark.webp`, back: `${import.meta.env.BASE_URL}body/male-back-dark.webp` };
const GROUPS = {
  chest: ['chest'], 'upper-back': ['lats', 'upper_back'], trapezius: ['upper_back'], 'lower-back': ['lower_back'],
  'front-deltoids': ['shoulders'], 'back-deltoids': ['shoulders'], biceps: ['biceps'], triceps: ['triceps'], forearm: ['forearms'],
  abs: ['abs'], obliques: ['obliques'], quadriceps: ['quads'], hamstring: ['hamstrings'], gluteal: ['glutes'],
  calves: ['calves'], 'left-soleus': ['calves'], 'right-soleus': ['calves'],
};
const NAMES = { chest: 'pectoraux', obliques: 'obliques', abs: 'abdominaux', biceps: 'biceps', triceps: 'triceps', 'front-deltoids': 'épaules', 'back-deltoids': 'arrière des épaules', adductor: 'adducteurs', quadriceps: 'quadriceps', calves: 'mollets', 'left-soleus': 'mollets', 'right-soleus': 'mollets', forearm: 'avant-bras', trapezius: 'trapèzes', 'upper-back': 'dos (grand dorsal, rhomboïdes)', 'lower-back': 'bas du dos', gluteal: 'fessiers', hamstring: 'ischio-jambiers' };
// which side shows each group
const SIDE = { chest: 'front', abs: 'front', obliques: 'front', quads: 'front', biceps: 'front', forearms: 'front', lats: 'back', upper_back: 'back', lower_back: 'back', triceps: 'back', hamstrings: 'back', glutes: 'back', calves: 'back', shoulders: 'both' };
const RED = '#E2482A';

const groupsOf = (list) => [...new Set(list.flatMap((m) => GROUPS[m] || []))];

export function Tile({ view, prim, sec = [], label }) {
  const host = useRef(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let map;
    try {
      map = new RichMap(el, {
        view, gender: 'male', theme: 'dark', bodySrc: BODY, width: '100%', hoverHighlight: false, color: RED,
        highlights: [...sec.map((g) => ({ group: g, intensity: 45 })), ...prim.map((g) => ({ group: g, intensity: 92 }))],
      });
    } catch (e) { return; }
    // zoom on the worked muscles once the drawing has a size
    const svg = map.element;
    const zoom = () => {
      const vb = svg.viewBox.baseVal; const r = svg.getBoundingClientRect();
      if (!r.width) return;
      const sx = vb.width / r.width, sy = vb.height / r.height;
      let box = null;
      for (const [, path] of map.paths || []) {
        const op = Number(path.getAttribute('fill-opacity') || path.style.fillOpacity || path.getAttribute('opacity') || path.style.opacity || 0);
        if (!(op > 0)) continue;
        const b = path.getBoundingClientRect(); if (!b.width) continue;
        const x0 = (b.left - r.left) * sx, y0 = (b.top - r.top) * sy, x1 = (b.right - r.left) * sx, y1 = (b.bottom - r.top) * sy;
        box = box ? [Math.min(box[0], x0), Math.min(box[1], y0), Math.max(box[2], x1), Math.max(box[3], y1)] : [x0, y0, x1, y1];
      }
      if (!box) return;
      const pad = vb.width * 0.09;
      let w = Math.max(box[2] - box[0], box[3] - box[1]) + pad * 2;
      w = Math.min(Math.max(w, vb.width * 0.5), vb.height);
      const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
      const x = Math.max(0, Math.min(vb.width - w, cx - w / 2)), y = Math.max(0, Math.min(vb.height - w, cy - w / 2));
      svg.setAttribute('viewBox', `${x} ${y} ${w} ${w}`);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      svg.style.height = 'auto'; svg.style.aspectRatio = '1';
    };
    requestAnimationFrame(() => requestAnimationFrame(zoom));
    return () => map.destroy();
  }, [view, prim.join(), sec.join()]);
  return <figure class="mm-tile"><div ref={host} class="mm-host" /><figcaption>{label}</figcaption></figure>;
}

export function MuscleMap({ id, compact }) {
  const t = TARGET[id];
  if (!t) return null;
  const prim = groupsOf(t.p), sec = groupsOf(t.s).filter((g) => !prim.includes(g));
  const on = (side, list) => list.some((g) => SIDE[g] === side || SIDE[g] === 'both');
  const sides = [];
  if (on('front', prim) || (!on('back', prim) && on('front', sec))) sides.push('front');
  if (on('back', prim) || (!compact && on('back', sec) && sides.length)) sides.push('back');
  if (!sides.length) sides.push('front');
  if (compact) sides.length = 1;
  const label = (list) => [...new Set(list.map((m) => NAMES[m]).filter(Boolean))].join(', ');
  return (
    <div class={'mm' + (compact ? ' compact' : '')}>
      <div class="mm-pair">{sides.map((s) => <Tile key={s + id} view={s} prim={prim} sec={sec} label={s === 'front' ? 'Face' : 'Dos'} />)}</div>
      {!compact && <div class="mm-legend">
        {t.p.length > 0 && <p><span class="sw p" />Muscles principaux : <strong>{label(t.p)}</strong></p>}
        {t.s.length > 0 && <p><span class="sw s" />Ils aident : {label(t.s)}</p>}
      </div>}
    </div>
  );
}

// browse by muscle group, like anatomy apps
export const MUSCLE_GROUPS = [
  ['Pectoraux', 'front', ['chest']], ['Biceps', 'front', ['biceps']], ['Triceps', 'back', ['triceps']],
  ['Dos', 'back', ['lats', 'upper_back']], ['Épaules', 'front', ['shoulders']], ['Abdos', 'front', ['abs', 'obliques']],
  ['Quadriceps', 'front', ['quads']], ['Ischio-jambiers', 'back', ['hamstrings']], ['Fessiers', 'back', ['glutes']],
  ['Mollets', 'back', ['calves']], ['Avant-bras', 'front', ['forearms']], ['Bas du dos', 'back', ['lower_back']],
];
export function exercisesFor(groups, noStretch) {
  const score = (id) => { if (noStretch && EX[id]?.stretch) return 0; const t = TARGET[id]; const p = groupsOf(t.p), s = groupsOf(t.s); return groups.some((g) => p.includes(g)) ? 2 : groups.some((g) => s.includes(g)) ? 1 : 0; };
  return Object.keys(TARGET).map((id) => [id, score(id)]).filter(([, k]) => k).sort((a, b) => b[1] - a[1]);
}

// Whole body you can turn round and tap: front and back faces of a card that flips in 3D.
function Face({ view, sel, color, onPick }) {
  const host = useRef(null);
  const mapRef = useRef(null);
  useEffect(() => {
    try {
      mapRef.current = new RichMap(host.current, {
        view, gender: 'male', theme: 'dark', bodySrc: BODY, width: '100%', color, hoverHighlight: true, hoverIntensity: 30,
        highlights: sel && ZONES[sel] ? [{ id: sel, intensity: 90 }] : [], onMuscleClick: (m) => onPick(m.id),
      });
    } catch (e) {}
    return () => mapRef.current && mapRef.current.destroy();
  }, [view]);
  useEffect(() => { mapRef.current && mapRef.current.update({ color, highlights: sel && ZONES[sel] ? [{ id: sel, intensity: 90 }] : [] }); }, [sel, color]);
  return <div ref={host} class={'bx-face ' + view} />;
}

// kept between visits so "back" returns to the same zone
const keep = { mode: 'train', back: false, sel: null };
export function BodyExplorer({ onOpen, onProg }) {
  const [mode, setMode0] = useState(keep.mode);
  const [back, setBack0] = useState(keep.back);
  const [sel, setSel0] = useState(keep.sel);
  const setMode = (v) => { keep.mode = v; setMode0(v); };
  const setSel = (v) => { keep.sel = v; setSel0(v); };
  const setBack = (f) => setBack0((b) => (keep.back = typeof f === 'function' ? f(b) : f));
  const touch = useRef(null);
  const color = mode === 'train' ? RED : '#E8913A';
  const z = sel && ZONES[sel];
  const list = !z ? [] : mode === 'train' ? exercisesFor(z.groups, true).map(([id, k]) => [id, k === 2 ? 'Muscle principal' : 'En renfort'])
    : z.relief.map((id) => [id, EX[id].stretch ? 'Étirement · mobilité' : 'Renforcement']);
  const prog = z && mode === 'pain' && z.prog;
  return (
    <div class="bx">
      <div class="bx-mode" role="tablist">
        <button class={mode === 'train' ? 'on' : ''} onClick={() => setMode('train')}>Je veux muscler</button>
        <button class={mode === 'pain' ? 'on pain' : ''} onClick={() => setMode('pain')}>J’ai mal ou c’est raide</button>
      </div>
      <p class="bx-hint">{sel ? '' : 'Touche la zone sur le corps. Fais glisser ou appuie sur « Tourner » pour voir le dos.'}</p>
      <div class="bx-wrap">
        <div class="bx-stage" onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - (touch.current ?? e.changedTouches[0].clientX); if (Math.abs(d) > 40) setBack((b) => !b); touch.current = null; }}>
          <div class={'bx-card' + (back ? ' back' : '')}>
            <Face view="front" sel={sel} color={color} onPick={setSel} />
            <Face view="back" sel={sel} color={color} onPick={setSel} />
          </div>
        </div>
        <button class="bx-turn" onClick={() => setBack((b) => !b)}>↻ Tourner · {back ? 'dos' : 'face'}</button>
      </div>
      {z && <div class="bx-out rise">
        <h2 class="tr-h2">{z.name}</h2>
        {zoneFact(sel) && <aside class="tr-fact" style="margin:0 0 14px"><strong>Le savais-tu ?</strong> {zoneFact(sel)}</aside>}
        {mode === 'pain' && <p class="tr-blurb">D’abord relâcher en douceur, puis renforcer : c’est le renforcement qui empêche la douleur de revenir. Une tension agréable, jamais une douleur vive.</p>}
        {prog && <button class="btn btn-primary bx-prog" onClick={() => onProg(prog)}>Lancer la routine complète →</button>}
        <div class="tr-grid">{list.map(([id, tag]) => <button class="paper tr-ex" onClick={() => onOpen(id)}><MuscleMap id={id} compact /><strong>{EX[id].name}</strong><span>{tag} · {EX[id].place === 'both' ? 'salle ou maison' : EX[id].place}</span></button>)}</div>
        {mode === 'pain' && <p class="tr-note">Douleur qui descend dans un bras ou une jambe, fourmillements, perte de force, fièvre, ou douleur après une chute : consulte un médecin avant de faire ces exercices.</p>}
      </div>}
    </div>
  );
}
