// Every story page's text and drawings inside the shared content area (src/book/contentArea.ts:
// x 120..880 on both pages, so a spread is symmetric about the spine and the red margins).
// Run: npx esbuild scripts/check-content-area.ts --bundle --platform=node --loader:.json=json --outfile=/tmp/cca.cjs && node /tmp/cca.cjs [story]
import {outsideContent} from '../src/book/contentArea';
import type {Step} from '../src/book/timeline';
import {STEPS as TWELVE} from '../src/stories/twelve-notes/story';
import {STEPS as NEVER} from '../src/stories/never-too-late/story';
import {STEPS as STILL} from '../src/stories/still-me/story';

const stories: Record<string, Step[]> = {'twelve-notes': TWELVE, 'never-too-late': NEVER, 'still-me': STILL};
const only = process.argv[2];
let bad = 0;
for (const [name, steps] of Object.entries(stories)) {
  if (only && only !== name) continue;
  for (const st of steps) for (const side of ['left', 'right'] as const) {
    for (const o of outsideContent(st[side] ?? [])) {
      bad++;
      const what = o.item.text !== undefined ? `text "${o.item.text}"` : `path ${String(o.item.d).slice(0, 40)}...`;
      console.log(`${name} ${st.id} ${side}: ${what} spans x ${o.from.toFixed(0)}..${o.to.toFixed(0)}`);
    }
  }
}
console.log(bad ? `${bad} item(s) outside x 120..880` : 'all inside x 120..880');
process.exit(bad ? 1 : 0);
