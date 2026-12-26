// One word-splitting rule for the whole app and the content builder.
// French elisions (l', j', c', qu'…) are their own word; hyphenated words stay together.
export const WORD = "(?:jusqu|lorsqu|puisqu|quest|quell|dell|dall|nell|sull|anch|dov|com|cos|all|un|qu|[cdjlmnst])['’](?=\\p{L})|\\p{L}+(?:['’-]\\p{L}+)*";
export const wordsOf = (s) => s.match(new RegExp(WORD, 'giu')) || [];
export const strip = (s) => s.toLowerCase().normalize('NFC').replace(/’/g, "'").replace(/[^\p{L}'-]/gu, '');
// forgiving version: å→a, é→e, ё→е… (accent slips count as "close", not wrong)
export const noMarks = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
