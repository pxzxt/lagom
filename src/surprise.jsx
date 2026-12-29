// Fin en beauté (tâche 2) : bloc commun des écrans de fin (série de langue, session de savoir, séance de corps).
// Réussite (affichée par chaque écran), minutes reprises sur le scroll, et une récompense imprévue tirée au hasard
// au moment de la fin : un « Le savais-tu ? » (src/langfacts.js ou src/anecdotes.js), une découverte, ou un mot rare.
// Récompense variable APRÈS l'effort seulement : jamais avant l'action, jamais en fil (une seule, à ouvrir d'un geste).
// Événement : `surprise` (sorte tirée, ouverte ou non), dom de l'activité. Rien d'autre.
import { useEffect, useState } from 'preact/hooks';
import { LANGS } from './lang.js';
import { langFact } from './langfacts.js';
import { trainingFact } from './anecdotes.js';
import { track, loadProfile, dailyDiscovery } from './life.js';
import { GuideSays } from './guide.jsx';
import { Cheer } from './celebrate.jsx';

const langFiles = { sv: () => import('./content.json'), ru: () => import('./content-ru.json'), fr: () => import('./content-fr.json'), it: () => import('./content-it.json'), es: () => import('./content-es.json'), zh: () => import('./content-zh.json'), en: () => import('./content-en.json') };

// tirage : vraiment au hasard à chaque fin (c'est l'imprévu qui fait la surprise)
export async function drawSurprise({ dom, lang, noFact, rnd = Math.random }) {
  const profile = loadProfile();
  const code = lang || (profile.langs || []).find((c) => c !== 'fr' && LANGS[c]) || null;
  const kinds = [...(noFact ? [] : ['fact']), 'discovery', ...(code ? ['rare'] : [])];
  const kind = kinds[Math.floor(rnd() * kinds.length)];
  if (kind === 'rare') {
    try {
      const words = (await langFiles[code]()).default.words;
      // un mot rare : dans la moitié la moins fréquente de la liste
      const half = Math.floor(words.length / 2);
      const w = words[half + Math.floor(rnd() * (words.length - half))];
      if (w && w.lemma && w.en) return { kind, code, lemma: w.lemma, meaning: w.en, langFr: LANGS[code].fr };
    } catch (e) {}
  }
  if (kind === 'discovery') {
    const d = dailyDiscovery(profile, Math.floor(rnd() * 4));
    if (d) return { kind, title: d.title, hook: d.hook, step: d.step, min: d.min };
  }
  const salt = String(Math.floor(rnd() * 1e6));
  const text = (code && rnd() < 0.5 && langFact(code, salt)) || trainingFact(salt);
  return { kind: 'fact', text };
}

export function Surprise({ dom, mins, lang, noFact }) {
  const [s, setS] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { drawSurprise({ dom, lang, noFact }).then(setS); }, []);
  const reveal = () => { setOpen(true); track('surprise', { dom, out: { kind: s.kind, opened: true } }); };
  return (
    <section class="sp" aria-live="polite">
      <Cheer kind="fin" />
      <GuideSays sit="fin" />
      {mins > 0 && <p class="sp-min"><strong class="num">{mins} min</strong> reprises au scroll. C’est à toi.</p>}
      {s && !open && <button class="sp-gift" onClick={reveal}><span class="sp-gift-i" aria-hidden="true">✦</span><span><strong>Une surprise pour toi</strong><em>Touche pour l’ouvrir</em></span></button>}
      {s && open && <div class="sp-open rise" data-kind={s.kind}>
        {s.kind === 'fact' && <><p class="sp-k">Le savais-tu ?</p><p class="sp-t">{s.text}</p></>}
        {s.kind === 'rare' && <><p class="sp-k">Un mot rare · {s.langFr}</p><p class="sp-big" lang={s.code}>{s.lemma}</p><p class="sp-t">{s.meaning}</p></>}
        {s.kind === 'discovery' && <><p class="sp-k">Une idée à essayer un jour</p><p class="sp-t"><strong>{s.title}</strong> · {s.hook}</p>{s.step && <p class="sp-n">Le premier pas, {s.min} min : {s.step}</p>}</>}
      </div>}
    </section>
  );
}
