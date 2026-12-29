// Tâche 13 : jeu d'icônes au trait, même épaisseur (1,8 sur une grille de 24), couleur du texte (currentColor),
// pour remplacer les émojis des cartes, tuiles, programmes, défis et découvertes. Dessins originaux et simples.
const P = {
  palette: <><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.6-1.8-.3-1.4.6-2.4 2-2.4H18a2.5 2.5 0 0 0 2.5-2.5C20.5 8.3 16.7 3.5 12 3.5z" /><circle cx="8" cy="11" r="1" /><circle cx="11" cy="7.5" r="1" /><circle cx="15.5" cy="8.5" r="1" /></>,
  wine: <><path d="M8 3h8l-.5 5a3.5 3.5 0 0 1-7 0z" /><path d="M12 11.5V20M8.5 20h7" /></>,
  columns: <><path d="M3.5 9 12 4l8.5 5zM4.5 20h15M5 17h14" /><path d="M6.5 10v7M10 10v7M14 10v7M17.5 10v7" /></>,
  coin: <><circle cx="12" cy="12" r="8" /><path d="M14.5 9a2.8 2.8 0 0 0-2.5-1.2c-1.5 0-2.6.8-2.6 2s1.2 1.7 2.6 2 2.7.9 2.7 2.1-1.2 2-2.7 2a3 3 0 0 1-2.6-1.3M12 6.5v1.3M12 16.2v1.3" /></>,
  mountain: <><path d="M2.5 19.5 9 8l3.5 6 2.5-4 6.5 9.5z" /><path d="m7.3 11 1.7 1.3L10.5 11" /></>,
  medal: <><circle cx="12" cy="15" r="5" /><path d="M8.5 11.4 6 3.5h4l2 5 2-5h4l-2.5 7.9" /><path d="m12 13 .8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z" /></>,
  climb: <><path d="M5 21 9.5 3M19 21 14.5 3" /><circle cx="8.5" cy="8" r="1.2" /><circle cx="15.5" cy="11" r="1.2" /><circle cx="7" cy="14" r="1.2" /><circle cx="16.5" cy="17" r="1.2" /></>,
  ski: <><path d="M3 18.5 21 13M5 21.5l16-5" /><circle cx="15" cy="4.5" r="1.6" /><path d="m9 13.5 3-5 3.5 3.5-2 3" /></>,
  sail: <><path d="M12 3v14M12 4c3 3 5.5 7 6 12h-6M11 6c-2.5 2.5-4.5 6-5 10h5" /><path d="M3 19c3 1.5 6 1.5 9 0s6-1.5 9 0" /></>,
  paraglide: <><path d="M3 9c2-3.5 5.5-5 9-5s7 1.5 9 5c-3-1-6-1.5-9-1.5S6 8 3 9z" /><path d="M5 8.6 12 17l7-8.4M9 7.7l3 9.3 3-9.3" /><circle cx="12" cy="19" r="1.4" /></>,
  wave: <><path d="M2.5 15c2.5 0 3-3 5.5-3s3 3 5.5 3 3-3 5.5-3 2 1 2.5 1.5" /><path d="M2.5 19.5c2.5 0 3-2 5.5-2s3 2 5.5 2 3-2 5.5-2" /><path d="M6 10c0-3 2.5-5.5 6-5.5" /></>,
  dive: <><rect x="4" y="7" width="16" height="7" rx="3.5" /><path d="M12 7.5v6M7 14l-1 3M17 14l1 3" /><circle cx="18.5" cy="3.5" r="1" /><circle cx="15.5" cy="2.5" r=".6" /></>,
  people: <><circle cx="8.5" cy="8" r="3" /><circle cx="16.5" cy="9.5" r="2.5" /><path d="M3 19.5c.5-3.5 2.8-5.5 5.5-5.5s5 2 5.5 5.5M14.5 14.3c.6-.2 1.3-.3 2-.3 2.4 0 4.2 1.8 4.5 4.8" /></>,
  bulb: <><path d="M9 17.5h6M10 20.5h4M8.5 14.5C7 13.3 6 11.5 6 9.5a6 6 0 0 1 12 0c0 2-1 3.8-2.5 5" /><path d="M10 14.5h4" /></>,
  house: <><path d="M3.5 11 12 4l8.5 7" /><path d="M5.5 9.5V20h13V9.5M10 20v-5.5h4V20" /></>,
  dumbbell: <><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" /></>,
  sunrise: <><path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4.5v3M5.2 9.2l2 1.6M18.8 9.2l-2 1.6M3 21h18" /></>,
  moon: <><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" /></>,
  laptop: <><rect x="5" y="5" width="14" height="10" rx="1.5" /><path d="M2.5 19h19l-1.5-4H4z" /></>,
  stretch: <><circle cx="12" cy="4.5" r="1.8" /><path d="M5 9.5h14M12 9.5v5M12 14.5l-4 6M12 14.5l4 6" /></>,
  book: <><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13" /></>,
  walk: <><circle cx="13" cy="4.5" r="1.8" /><path d="m10.5 21 2-6-2.5-3 1-4.5 3 3 3 1M10.5 7.5 7.5 10v3M12.5 15l3 6" /></>,
  pan: <><circle cx="10" cy="13" r="6" /><path d="M16 13h6M8 10.5c1-1 3-1 4 0" /></>,
  phone: <><path d="M5 4.5h3l1.5 4-2 1.3a10 10 0 0 0 6.7 6.7l1.3-2 4 1.5v3A1.5 1.5 0 0 1 18 20.5 15 15 0 0 1 3.5 6 1.5 1.5 0 0 1 5 4.5z" /></>,
  pencil: <><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5zM13.5 7l3 3" /></>,
  headphones: <><path d="M4 15v-3a8 8 0 0 1 16 0v3" /><rect x="3.5" y="14" width="4" height="6" rx="1.5" /><rect x="16.5" y="14" width="4" height="6" rx="1.5" /></>,
  broom: <><path d="M19.5 3.5 12 11M8.5 10.5l5 5L11 21c-3-1-6-4-7.5-7.5z" /><path d="M7 16l-2 2M9.5 18.5 8 20" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" /></>,
  notebook: <><rect x="5" y="3.5" width="14" height="17" rx="1.5" /><path d="M9 3.5v17M12 8h4M12 11.5h4" /></>,
  sparkle: <><path d="M12 3.5 13.8 10 20.5 12l-6.7 2L12 20.5 10.2 14 3.5 12l6.7-2z" /></>,
  scissors: <><circle cx="6.5" cy="17" r="2.5" /><circle cx="17.5" cy="17" r="2.5" /><path d="M8.3 15.3 18 4M15.7 15.3 6 4" /></>,
  telescope: <><path d="m3.5 13 13-6.5 2 4-13 6.5zM14 7.7l-1-2 3.5-1.7 1 2M10.5 15.5 8 21M11.5 15l3 6" /></>,
  dice: <><rect x="4" y="4" width="16" height="16" rx="3" /><circle cx="9" cy="9" r="1" /><circle cx="15" cy="15" r="1" /><circle cx="15" cy="9" r="1" /><circle cx="9" cy="15" r="1" /></>,
  leaf: <><path d="M5 19c0-8 5-14 15-14 0 9-5 14-12 14H5zM5 19l8-8" /></>,
  note: <><path d="M9 17.5V5.5l10-2v12" /><circle cx="6.5" cy="17.5" r="2.5" /><circle cx="16.5" cy="15.5" r="2.5" /></>,
  speech: <><path d="M4 5h16v10H10l-4.5 4v-4H4z" /><path d="M8 9.5h8M8 12h5" /></>,
  folder: <><path d="M3.5 7V18.5h17V8.5h-8L10.5 6h-7z" /></>,
  run: <><circle cx="14.5" cy="4.5" r="1.8" /><path d="m6 20 3.5-4.5 3 1.5 1-5 3.5 2.5h3M9.5 10.5l3-2.5 2 3.5M12.5 17l1.5 4" /></>,
  tools: <><path d="M14.5 5.5a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3z" /><path d="M4 4l5 5M3.5 6.5l3-3" /></>,
  briefcase: <><rect x="3.5" y="7" width="17" height="12" rx="1.5" /><path d="M9 7V5h6v2M3.5 12h17" /></>,
  cap: <><path d="M2.5 9 12 4.5 21.5 9 12 13.5z" /><path d="M6.5 11v4.5c1.5 1.5 3.5 2 5.5 2s4-.5 5.5-2V11M21.5 9v5" /></>,
  calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  feed: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M7.5 9h9M7.5 12.5h9M7.5 16h5" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r=".8" /></>,
  bolt: <><path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z" /></>,
  heart: <><path d="M12 19.5s-7.5-4.4-7.5-10A4 4 0 0 1 12 7a4 4 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z" /></>,
};
export const ICON_NAMES = Object.keys(P);
export function Icon({ name, size = 24, label }) {
  const p = P[name] || P.sparkle;
  return <svg class="ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>{p}</svg>;
}
// pastille de langue : les deux lettres du code dans un cadre au trait (remplace les drapeaux)
export function LangBadge({ code, size = 24 }) {
  return <svg class="ic ic-lang" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.8" /><text x="12" y="15.6" text-anchor="middle" font-size="8.6" font-weight="700" font-family="'Schibsted Grotesk', system-ui, sans-serif" fill="currentColor" letter-spacing=".3">{String(code || '').toUpperCase().slice(0, 2)}</text></svg>;
}

export const KNOW_IC = { art: 'palette', vin: 'wine', culture: 'columns', finances: 'coin', montagne: 'mountain', culturesport: 'medal', escalade: 'climb', skirando: 'ski', voile: 'sail', parapente: 'paraglide', surf: 'wave', plongee: 'dive', networking: 'people', pensee: 'bulb', quotidien: 'house', insolite: 'sparkle' };
export const DISC_IC = { mains: 'scissors', corps: 'stretch', creatif: 'palette', science: 'telescope', jeux: 'dice', calme: 'leaf', cuisine: 'pan', nature: 'leaf', musique: 'note', culture: 'columns', social: 'people', langues: 'speech' };
export const CH_IC = { social: 'people', orga: 'folder', forme: 'run', culture: 'book', langues: 'speech', calme: 'leaf', skills: 'tools', argent: 'coin', travail: 'briefcase', etudes: 'cap' };
export const PROG_IC = (id) => ({ matin: 'sunrise', soir: 'moon', pause: 'laptop' }[id] || (/nuque|soupl|etir|mobil/i.test(id) ? 'stretch' : 'dumbbell'));
const LIFE_IC = [[/livre|lire|lecture/i, 'book'], [/march|promen|dehors/i, 'walk'], [/cuisin|recette|repas/i, 'pan'], [/appel|écri(s|re) à|message/i, 'phone'], [/dessin|croquis/i, 'pencil'], [/musique|album|écoute/i, 'headphones'], [/rang|tri|ménage/i, 'broom'], [/médit|respir|calme/i, 'leaf'], [/podcast/i, 'mic'], [/journal|note/i, 'notebook']];
export const lifeIc = (title) => (LIFE_IC.find(([r]) => r.test(title || '')) || [null, 'sparkle'])[1];
export const UNI_IC = { culture: 'columns', sport: 'mountain', mer: 'wave', vie: 'leaf', insolite: 'sparkle', histoire: 'book', geo: 'globe', sciences: 'telescope', lettres: 'book' };
export const TRAIN_IC = { matin: 'sunrise', soir: 'moon', pause: 'laptop', epaule: 'target', nuque: 'stretch', souplesse: 'stretch', sm5: 'bolt', sm10: 'run', sm20: 'run', salle3: 'dumbbell', salle4: 'dumbbell', maison: 'house' };
