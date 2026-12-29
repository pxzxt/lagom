// Pays de la personne : le contenu est le même pour tous, seuls les numéros d'urgence,
// les règles administratives et la monnaie s'adaptent. Sans pays choisi, on reste général.
// Sources : ch.ch (urgences), police.be (urgences), service-public.fr.
export const COUNTRIES = [['FR', 'France'], ['CH', 'Suisse'], ['BE', 'Belgique'], ['LU', 'Luxembourg'], ['CA', 'Canada'], ['autre', 'Ailleurs']];

const ANY = {
  urgence: 'le numéro d’urgence de ton pays (112 en Europe, 911 en Amérique du Nord)',
  pompiers: 'le numéro d’urgence de ton pays (112 en Europe, 911 en Amérique du Nord)',
  samu: 'le numéro d’urgence de ton pays (112 en Europe, 911 en Amérique du Nord)',
  antipoison: 'un centre antipoison',
  site: 'le site officiel de ton pays',
};
const T = {
  FR: { urgence: 'le 112', pompiers: 'le 18 ou le 112', samu: 'le 15 ou le 112', antipoison: 'un centre antipoison', site: 'service-public.fr' },
  CH: { urgence: 'le 112', pompiers: 'le 118 ou le 112', samu: 'le 144 ou le 112', antipoison: 'Tox Info Suisse (145)', site: 'ch.ch' },
  BE: { urgence: 'le 112', pompiers: 'le 112', samu: 'le 112', antipoison: 'le Centre Antipoisons (070 245 245)', site: 'belgium.be' },
  LU: { urgence: 'le 112', pompiers: 'le 112', samu: 'le 112', antipoison: 'un centre antipoison', site: 'guichet.lu' },
  CA: { urgence: 'le 911', pompiers: 'le 911', samu: 'le 911', antipoison: 'le centre antipoison de ta province', site: 'canada.ca' },
};
const CUR = { CH: 'CHF', CA: '$' };
const MONEY = new Set(['finances', 'pensee', 'quotidien']);

const fill = (s, t, cur) => {
  let o = s.replace(/\{(urgence|pompiers|samu|antipoison|site)\}/g, (_, k) => t[k]);
  if (cur) o = o.replace(/€/g, cur);
  return o;
};
const deep = (v, f) => (typeof v === 'string' ? f(v) : Array.isArray(v) ? v.map((x) => deep(x, f)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'id' || k === 'deck' || k === 'img' || k === 'svg' ? x : deep(x, f)])) : v);

// Garde les cartes générales et celles du pays ; remplace les jetons et la monnaie.
export function localizeModule(mod, cc) {
  const t = T[cc] || ANY; const cur = MONEY.has(mod.id) ? CUR[cc] : null;
  const cards = mod.cards
    .filter((c) => !c.cc || c.cc.includes(cc))
    .filter((c) => !c.notcc || !c.notcc.includes(cc || 'autre'))
    .map((c) => deep(c, (s) => fill(s, t, cur)));
  return { ...mod, cards };
}
// pour l'export vers l'app native (tâche 10, tools/export-native.mjs)
export const COUNTRY_DATA = { any: ANY, byCountry: T, currency: CUR, moneyModules: [...MONEY] };
