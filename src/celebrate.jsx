// Tâche 18 : sensations de réussite. Une petite animation (CSS, 560 ms, rien si « réduire les animations »)
// à la fin d'une activité, d'une mission ou d'un palier, et un son court optionnel.
// Les sons sont coupés par défaut : sur le web, le mode silencieux du téléphone n'est pas détectable, donc on ne
// prend pas le risque de sonner en réunion. On les active dans Moi → Mon profil → Sons de réussite.
// Jamais de son en dehors des réussites. Rien n'est envoyé.
import { useEffect } from 'preact/hooks';

const KEY = 'lagom-sounds';
export const soundsOn = () => { try { return localStorage.getItem(KEY) === 'on'; } catch (e) { return false; } };
export const setSounds = (on) => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {} };

let ctx = null;
// deux notes douces, synthétisées (pas de fichier), environ 0,35 s
export function playWin(kind = 'fin') {
  if (!soundsOn()) return false;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = ctx || new AC();
    const notes = kind === 'palier' ? [523.25, 659.25, 783.99] : [587.33, 880];
    const t0 = ctx.currentTime + 0.01;
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t = t0 + i * 0.11;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.32);
    });
    return true;
  } catch (e) { return false; }
}

// L'animation : un anneau et huit éclats, aux couleurs Lagom. Décorative (aria-hidden).
export function Cheer({ kind = 'fin' }) {
  useEffect(() => { playWin(kind); }, []);
  return (
    <span class={'ch-cheer ch-' + kind} aria-hidden="true">
      <i class="ch-ring" />
      {Array.from({ length: 8 }, (_, k) => <i class="ch-dot" style={`--a:${k * 45}deg`} />)}
    </span>
  );
}
