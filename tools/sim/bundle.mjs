// Compile src/life.js (et ce qu'il importe) en un module Node, pour la simulation et les cas de référence.
import { rolldown } from 'rolldown';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
export async function bundleLife(out = '/tmp/lagom-sim/life.mjs') {
  const b = await rolldown({ input: root + 'src/life.js', platform: 'node', logLevel: 'silent' });
  await b.write({ file: out, format: 'esm' });
  return out;
}
