// Tâche 5d : marche d'émerveillement. Une fois par semaine, 15 minutes dehors à chercher quelque chose de vaste
// ou d'étonnant (le ciel, un grand arbre, un détail d'architecture), puis une photo de ce qu'on a vu.
// Source : Sturm et al., « Big smile, small self: Awe walks promote prosocial positive emotions in older adults »,
// Emotion 2020 : 8 semaines de marches de 15 minutes ont augmenté les émotions positives et réduit la détresse au quotidien.
// La photo reste sur l'appareil (IndexedDB, réduite à 1200 px) ; rien n'est envoyé. Événement local `wonder`.
import { useState, useEffect } from 'preact/hooks';
import { get, set } from 'idb-keyval';
import { today, makeEvent, loadFineEvents, loadCheckin } from './life.js';

const KEY = 'lagom-wonder';
const MIN = 15;
const rd = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const wr = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
// lundi de la semaine (AAAA-MM-JJ, heure locale)
export function weekOf(d = today()) {
  const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
// proposée du vendredi au dimanche, ou n'importe quel jour si la personne a dit être dehors ; une fois par semaine
export function wonderDue(d = today(), st = rd(), place = loadCheckin()?.place) {
  const w = weekOf(d);
  if (st.done?.includes(w) || st.skip === w) return false;
  const dow = new Date(d + 'T12:00:00').getDay();
  return dow === 5 || dow === 6 || dow === 0 || place === 'dehors';
}
function log(out) {
  try { const ev = loadFineEvents(); ev.push(makeEvent('wonder', { id: 'wonder', dom: 'dehors', kind: 'result', out })); localStorage.setItem('lagom-events-fine', JSON.stringify(ev.slice(-4000))); } catch {}
}
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file); const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.82));
  } catch { return file; }
}
export const wonderPhotos = async () => (await get('lagom-wonder-photos')) || [];

export function WonderNow() {
  const [st, setSt] = useState(rd);
  const [step, setStep] = useState(() => (rd().active ? 'walk' : 'offer'));
  const [now, setNow] = useState(Date.now());
  const [url, setUrl] = useState(null);
  useEffect(() => { if (step !== 'walk') return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [step]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const d = today();
  if (step === 'hidden' || (step === 'offer' && !wonderDue(d, st))) return null;
  const upd = (f) => { const v = rd(); f(v); wr(v); setSt(v); };
  const finish = (photo) => { upd((v) => { const w = weekOf(d); v.done = [...(v.done || []).filter((x) => x !== w), w].slice(-60); const min = v.active ? Math.min(MIN, Math.round((Date.now() - v.active) / 60000)) : MIN; v.active = null; log({ done: true, min, photo }); }); setStep('done'); };
  const onPhoto = async (e) => {
    const f = e.currentTarget.files?.[0]; if (!f) return;
    const blob = await shrink(f);
    try { const list = await wonderPhotos(); await set('lagom-wonder-photos', [...list, { day: d, blob }].slice(-52)); } catch {}
    setUrl(URL.createObjectURL(blob)); finish(true);
  };
  if (step === 'offer') return (
    <div class="paper sh-rhythm wd-card" role="region" aria-label="Marche d’émerveillement">
      <p class="sh-rh-k">Cette semaine · 15 min dehors</p>
      <h2 class="sh-rh-t">Marche d’émerveillement</h2>
      <p class="sh-rh-s">Marche en cherchant quelque chose de vaste ou d’étonnant : le ciel, un grand arbre, un détail sur une façade. Lève les yeux, ralentis quand quelque chose t’arrête.</p>
      <div class="sh-rh-b"><button class="btn btn-primary btn-small" onClick={() => { upd((v) => { v.active = Date.now(); }); setNow(Date.now()); setStep('walk'); }}>J’y vais</button>
        <button class="btn btn-ghost btn-small" onClick={() => upd((v) => { v.skip = weekOf(d); })}>Pas cette semaine</button></div>
    </div>
  );
  if (step === 'walk') {
    const ms = Math.max(0, (st.active || now) + MIN * 60000 - now); const s = Math.ceil(ms / 1000);
    return (
      <div class="paper sh-rhythm wd-card wd-on" role="timer" aria-live="off">
        <p class="sh-rh-k">Marche d’émerveillement</p>
        <p class="bd-clock num">{ms > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'C’est fait'}</p>
        <p class="sh-rh-s">{ms > 0 ? 'Range le téléphone. Cherche ce qui est plus grand que toi, ou plus surprenant que prévu.' : 'Qu’est-ce qui t’a arrêté ? Garde-le en photo, sur ton appareil seulement.'}</p>
        <div class="sh-rh-b">
          <label class="btn btn-primary btn-small wd-photo">Ajouter ma photo<input type="file" accept="image/*" capture="environment" style="display:none" onChange={onPhoto} /></label>
          <button class="btn btn-ghost btn-small" onClick={() => finish(false)}>Sans photo</button>
        </div>
      </div>
    );
  }
  return (
    <div class="paper sh-rhythm wd-card" role="status">
      <p class="sh-rh-k">Marche d’émerveillement</p>
      <h2 class="sh-rh-t">Belle marche. À la semaine prochaine.</h2>
      {url && <img class="wd-img" src={url} alt="Ce que tu as vu pendant ta marche" />}
      <p class="sh-rh-s">{url ? 'Ta photo reste sur ton appareil.' : 'Même sans photo, le souvenir compte.'}</p>
      <div class="sh-rh-b"><button class="btn btn-ghost btn-small" onClick={() => setStep('hidden')}>Fermer</button></div>
    </div>
  );
}
