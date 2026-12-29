// Tâche 6 : bilan hebdomadaire partageable. Une carte verticale 1080×1920 dessinée en canvas, style Lagom :
// minutes reprises, activités finies, mots appris, séances, série, Indice Lagom et sa progression sur 7 jours.
// Tout est calculé sur l'appareil. Aucune donnée de corps (zones, douleurs), aucun montant, aucune humeur sur la carte.
// Partage : Web Share API avec un fichier PNG si l'appareil le permet, sinon téléchargement. Rien n'est envoyé par Lagom
// et aucun événement n'est écrit (le partage est un geste de la personne, pas une statistique).
import { useEffect, useMemo, useState } from 'preact/hooks';
import { loadEvents, streakInfo, today, ymd, addDays, parseDay, DAYS, fmtDur } from './life.js';
import { weekStats } from './engine.js';
import { LANGS } from './lang.js';
import { computeIndex, progress, signed } from './lindex.js';

const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const SEEN = 'lagom-weekcard';
export const W = 1080, H = 1920;

// lundi de la semaine en cours (AAAA-MM-JJ)
export function mondayOf(d = today()) { const dow = (parseDay(d).getDay() + 6) % 7; return addDays(d, -dow); }

export function weekSummary(d = today()) {
  const mon = mondayOf(d), days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const start = parseDay(mon).getTime(), end = parseDay(addDays(mon, 7)).getTime();
  const ev = loadEvents().filter((e) => e.t >= start && e.t < end);
  const dos = ev.filter((e) => e.type === 'do');
  const perDay = days.map((k) => dos.filter((e) => ymd(new Date(e.t)) === k).reduce((a, e) => a + (e.min || 0), 0));
  const active = days.filter((k) => ev.some((e) => (e.type === 'do' || e.type === 'session-end') && ymd(new Date(e.t)) === k)).length;
  const sessions = ev.filter((e) => e.type === 'session-end' && (e.out?.done ?? e.done)).length;
  let words = 0;
  for (const l of Object.values(LANGS)) { const s = rd(`${l.storeKey}-mirror`, null); if (s?.days) words += weekStats(s).words; }
  const ix = computeIndex(), pr = progress((h) => h.g, 7);
  return {
    mon, days, perDay, active, minutes: perDay.reduce((a, b) => a + b, 0), done: dos.length, sessions, words,
    challenges: ev.filter((e) => e.type === 'challenge-done').length, streak: streakInfo().n,
    index: ix.global, delta: pr ? ix.global - pr.from : null, deltaLabel: pr?.label || null,
  };
}

const MON_S = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const short = (k) => { const x = parseDay(k); return `${x.getDate()} ${MON_S[x.getMonth()]}`; };
export const rangeLabel = (s) => `Semaine du ${short(s.mon)} au ${short(s.days[6])}`;
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

const C = { wall: '#E8EAE3', paper: '#F8F7F2', paper2: '#EEF0EA', ink: '#1D2320', ink2: '#3E4541', muted: '#5A615C', line: '#D4D8CF', falu: '#8A2F23', sage: '#4F7266', sageSoft: '#E3ECE7', saffron: '#C98A1B' };
const SANS = "'Schibsted Grotesk', 'PT Sans', system-ui, sans-serif", SERIF = "'Newsreader', 'PT Serif', Georgia, serif";
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

export async function drawCard(s, canvas = document.createElement('canvas')) {
  try { await document.fonts?.ready; } catch {}
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
  // papier
  g.save(); g.shadowColor = 'rgba(29,35,32,0.18)'; g.shadowBlur = 40; g.shadowOffsetY = 16;
  rrect(g, 64, 64, W - 128, H - 128, 36); g.fillStyle = C.paper; g.fill(); g.restore();
  const X = 140; let y = 200;
  g.textBaseline = 'alphabetic';
  g.fillStyle = C.falu; g.font = `700 34px ${SANS}`; g.fillText('LAGOM', X, y);
  g.fillStyle = C.muted; g.font = `500 34px ${SANS}`; g.textAlign = 'right'; g.fillText(rangeLabel(s).replace('Semaine du ', ''), W - X, y); g.textAlign = 'left';
  y += 120; g.fillStyle = C.ink; g.font = `500 112px ${SERIF}`; g.fillText('Ma semaine', X, y);
  // minutes reprises
  y += 170; g.fillStyle = C.falu; g.font = `700 180px ${SANS}`; const big = s.minutes ? fmtDur(s.minutes) : '0 min'; g.fillText(big, X - 6, y);
  y += 62; g.fillStyle = C.ink2; g.font = `500 44px ${SANS}`; g.fillText('reprises au scroll', X, y);
  // barres par jour
  y += 60; const bw = (W - 2 * X) / 7, bh = 200, max = Math.max(30, ...s.perDay);
  s.days.forEach((k, i) => {
    const h = s.perDay[i] ? Math.max(14, Math.round((s.perDay[i] / max) * bh)) : 6, bx = X + i * bw + bw * 0.18;
    rrect(g, bx, y + bh - h, bw * 0.64, h, s.perDay[i] ? 10 : 3); g.fillStyle = s.perDay[i] ? C.sage : C.line; g.fill();
    g.fillStyle = C.muted; g.font = `500 30px ${SANS}`; g.textAlign = 'center'; g.fillText(DAYS[parseDay(k).getDay()].replace('.', ''), bx + bw * 0.32, y + bh + 50); g.textAlign = 'left';
  });
  // quatre chiffres
  y += bh + 90;
  const tiles = [[s.done, s.done > 1 ? 'activités finies' : 'activité finie'], [s.words, s.words > 1 ? 'mots appris' : 'mot appris'], [s.sessions, s.sessions > 1 ? 'séances' : 'séance'], s.streak > 0 ? [s.streak, s.streak > 1 ? 'jours de suite' : 'jour de suite'] : [s.active, s.active > 1 ? 'jours actifs' : 'jour actif']];
  const tw = (W - 2 * X - 32) / 2, th = 210;
  tiles.forEach(([n, t], i) => {
    const tx = X + (i % 2) * (tw + 32), ty = y + Math.floor(i / 2) * (th + 32);
    rrect(g, tx, ty, tw, th, 24); g.fillStyle = C.paper2; g.fill();
    g.fillStyle = C.ink; g.font = `700 110px ${SANS}`; g.fillText(String(n), tx + 40, ty + 120);
    g.fillStyle = C.ink2; g.font = `500 38px ${SANS}`; g.fillText(t, tx + 40, ty + 176);
  });
  // Indice Lagom
  y += 2 * th + 32 + 56;
  rrect(g, X, y, W - 2 * X, 236, 24); g.fillStyle = C.sageSoft; g.fill();
  g.fillStyle = C.sage; g.font = `700 34px ${SANS}`; g.fillText('INDICE LAGOM', X + 40, y + 70);
  g.fillStyle = C.ink; g.font = `700 110px ${SANS}`; g.fillText(String(s.index), X + 40, y + 190);
  const iw = g.measureText(String(s.index)).width; g.fillStyle = C.muted; g.font = `500 44px ${SANS}`; g.fillText(' / 1000', X + 40 + iw, y + 190);
  if (s.delta != null) { g.textAlign = 'right'; g.fillStyle = s.delta > 0 ? C.sage : C.muted; g.font = `700 52px ${SANS}`; g.fillText(signed(s.delta), W - X - 40, y + 150); g.font = `500 32px ${SANS}`; g.fillStyle = C.muted; g.fillText(s.deltaLabel, W - X - 40, y + 190); g.textAlign = 'left'; }
  // pied
  g.fillStyle = C.ink2; g.font = `italic 400 46px ${SERIF}`; g.fillText(s.minutes ? 'Du temps rendu à ce qui compte.' : 'La semaine prochaine, quelques minutes suffisent.', X, H - 200);
  g.fillStyle = C.muted; g.font = `500 32px ${SANS}`; g.fillText('pxzxt.github.io/lagom', X, H - 136);
  return canvas;
}

const toBlob = (cv) => new Promise((r) => cv.toBlob(r, 'image/png'));
export async function shareCard(s) {
  const cv = await drawCard(s), blob = await toBlob(cv);
  const name = `lagom-bilan-${s.mon}.png`;
  try {
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Ma semaine Lagom' }); return 'shared'; }
  } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}

export function WeekCardBox({ open: open0 = false }) {
  const s = useMemo(() => weekSummary(), []);
  const [open, setOpen] = useState(open0), [img, setImg] = useState(null), [msg, setMsg] = useState('');
  useEffect(() => { if (open && !img) drawCard(s).then((cv) => setImg(cv.toDataURL('image/png'))); }, [open]);
  const go = async () => { const r = await shareCard(s); setMsg(r === 'shared' ? 'Bilan partagé.' : r === 'downloaded' ? 'Image enregistrée dans tes téléchargements.' : ''); };
  return (
    <section class="paper sh-box wk">
      <h2 class="sh-h2">Mon bilan de la semaine</h2>
      <p class="sh-note">{rangeLabel(s)} : {fmtDur(s.minutes)} reprises, {plural(s.done, 'activité finie', 'activités finies')}, {plural(s.words, 'mot appris', 'mots appris')}, {plural(s.sessions, 'séance', 'séances')}.</p>
      {!open && <button class="btn btn-ghost btn-small" onClick={() => setOpen(true)}>Voir la carte à partager</button>}
      {open && <>
        <div class="wk-prev">{img ? <img src={img} alt={`Carte du bilan : ${fmtDur(s.minutes)} reprises au scroll, Indice Lagom ${s.index}`} width="270" height="480" /> : <div class="wk-wait" />}</div>
        <div class="wk-acts">
          <button class="btn btn-dark btn-small" onClick={go}>Partager l’image</button>
          <button class="btn btn-ghost btn-small" onClick={() => setOpen(false)}>Fermer</button>
        </div>
        <p class="sh-note" style="margin-top:8px">{msg || 'Rien sur ton corps ni sur ton humeur : seulement tes minutes, tes activités et tes mots. L’image ne part que si tu la partages.'}</p>
      </>}
    </section>
  );
}

// le dimanche à partir de 18 h, sur Maintenant, une fois par semaine (refermable)
export const weekCardDue = (d = new Date()) => d.getDay() === 0 && d.getHours() >= 18 && rd(SEEN, null) !== mondayOf(ymd(d));
export function WeekCardNow() {
  const [show, setShow] = useState(() => weekCardDue());
  if (!show) return null;
  const close = () => { try { localStorage.setItem(SEEN, JSON.stringify(mondayOf())); } catch {} setShow(false); };
  return (
    <div class="wk-now">
      <WeekCardBox open />
      <button class="link-btn wk-close" onClick={close}>Plus tard</button>
    </div>
  );
}
