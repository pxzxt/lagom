// Tâche 17 : le défi du jour devient une mission (étapes cochables, minuteur, photo-souvenir, récompense).
// La photo reste sur l'appareil (IndexedDB, réduite à 1200 px, 30 dernières) ; rien n'est envoyé.
import { useEffect, useRef, useState } from 'preact/hooks';
import { get, set } from 'idb-keyval';
import { today, LANG_FR } from './life.js';
import { missionOf, missionState, saveMissionState } from './missions.js';
import { Surprise } from './surprise.jsx';

const PHOTOS = 'lagom-mission-photos';
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file); const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.82));
  } catch (e) { return file; }
}
export const missionPhotos = async () => (await get(PHOTOS).catch(() => null)) || [];

function Timer({ min }) {
  const [left, setLeft] = useState(null);
  useEffect(() => { if (left == null || left <= 0) return; const id = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(id); }, [left]);
  if (left == null) return <button class="chip ms-timer" onClick={() => setLeft(min * 60)}>Minuteur {min} min</button>;
  if (left <= 0) return <p class="ms-timer-done" role="status">Temps écoulé. Bien tenu.</p>;
  return <p class="ms-timer-run num" role="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} <button class="link-btn" onClick={() => setLeft(null)}>Arrêter</button></p>;
}

export function MissionSteps({ c, profile }) {
  const day = today();
  const lang = (profile.langs || []).filter((x) => x !== 'fr')[0];
  const m = missionOf(c.id, LANG_FR[lang] || '');
  const [st, setSt] = useState(() => missionState(c.id, day));
  const [photo, setPhoto] = useState(null);
  const input = useRef(null);
  useEffect(() => { missionPhotos().then((l) => { const p = l.find((x) => x.id === c.id && x.day === day); if (p) setPhoto(URL.createObjectURL(p.blob)); }); }, [c.id]);
  const toggle = (i) => { const done = st.done.includes(i) ? st.done.filter((x) => x !== i) : [...st.done, i]; const n = { ...st, done }; setSt(n); saveMissionState(n); };
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    const blob = await shrink(f);
    try { const l = await missionPhotos(); await set(PHOTOS, [...l.filter((x) => !(x.id === c.id && x.day === day)), { id: c.id, day, blob }].slice(-30)); } catch (x) {}
    setPhoto(URL.createObjectURL(blob));
  };
  const n = st.done.length;
  return (
    <div class="ms">
      <p class="ms-k">Mission · {n} sur {m.steps.length}</p>
      <ol class="ms-steps">{m.steps.map((s, i) => <li><label class={st.done.includes(i) ? 'on' : ''}><input type="checkbox" checked={st.done.includes(i)} onChange={() => toggle(i)} /><span>{s}</span></label></li>)}</ol>
      <div class="ms-tools">
        {m.timer > 0 && <Timer min={m.timer} />}
        <button class="chip" onClick={() => input.current?.click()}>{photo ? 'Changer la photo' : 'Photo-souvenir'}</button>
        <input ref={input} type="file" accept="image/*" capture="environment" onChange={pick} style="display:none" aria-label="Photo-souvenir" />
      </div>
      {photo && <img class="ms-photo" src={photo} alt="Ta photo-souvenir" />}
      <p class="ms-note">Facultatif : la photo reste sur ton appareil.</p>
    </div>
  );
}

export function MissionReward({ c }) {
  return (
    <div class="ms-reward rise" role="status">
      <p class="ms-win"><strong>Mission accomplie.</strong> +10 points Lagom pour ta semaine (dans la limite du jour).</p>
      <Surprise dom="vie" mins={0} />
    </div>
  );
}
