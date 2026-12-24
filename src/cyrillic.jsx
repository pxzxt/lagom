// A built-in Russian keyboard (ЙЦУКЕН, the standard layout), so writing works without
// adding a Russian keyboard to the iPad. Physical keyboards still work too.
import { letterHint } from './translit.js';
const ROWS = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'];
export function CyrKeys({ onKey }) {
  const press = (c) => (e) => { e.preventDefault(); onKey(c); };
  return (
    <div class="cyr" role="group" aria-label="Russian keyboard">
      {ROWS.map((row, i) => (
        <div class="cyr-row">
          {[...row].map((c) => <button type="button" class="cyr-key" aria-label={c} onMouseDown={(e) => e.preventDefault()} onClick={press(c)}>{c}{letterHint(c) && <small class="cyr-hint">{letterHint(c)}</small>}</button>)}
          {i === 2 && <button type="button" class="cyr-key cyr-wide" aria-label="Delete" onMouseDown={(e) => e.preventDefault()} onClick={press('⌫')}>⌫</button>}
        </div>
      ))}
      <div class="cyr-row">
        <button type="button" class="cyr-key cyr-space" aria-label="Space" onMouseDown={(e) => e.preventDefault()} onClick={press(' ')}>space</button>
        <button type="button" class="cyr-key" aria-label="Comma" onMouseDown={(e) => e.preventDefault()} onClick={press(',')}>,</button>
        <button type="button" class="cyr-key" aria-label="Full stop" onMouseDown={(e) => e.preventDefault()} onClick={press('.')}>.</button>
        <button type="button" class="cyr-key" aria-label="Question mark" onMouseDown={(e) => e.preventDefault()} onClick={press('?')}>?</button>
      </div>
    </div>
  );
}
