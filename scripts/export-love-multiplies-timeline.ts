// Exports a "Love Multiplies" cut's timeline for the music: when the story turns and the total length,
// to out/love-multiplies/timeline-<variant>.json (seconds). VARIANT=shorts (default) or youtube.
// Run: npx esbuild scripts/export-love-multiplies-timeline.ts --bundle --platform=node --loader:.json=json --outfile=/tmp/ntl.cjs && node /tmp/ntl.cjs
import {mkdirSync, writeFileSync} from 'node:fs';
import {LOVE_MULTIPLIES_SHORT_KEVIN, LOVE_MULTIPLIES_YOUTUBE} from '../src/stories/love-multiplies/film';

const variant = process.env.VARIANT ?? 'shorts';
const F = variant === 'youtube' ? LOVE_MULTIPLIES_YOUTUBE : LOVE_MULTIPLIES_SHORT_KEVIN;
const sec = (f: number) => +(f / 30).toFixed(2);
const b = F.S.beats;
const marks: Record<string, number> = Object.fromEntries(
  ['home', 'shh', 'evening', 'found', 'crying', 'sang', 'smile', 'away', 'again2', 'six', 'nobody2'].filter((k) => b[k]).map((k) => [k, sec(b[k].start)]));
const out = {total: sec(F.total), outro: sec(F.S.end), marks};
mkdirSync('out/love-multiplies', {recursive: true});
writeFileSync(`out/love-multiplies/timeline-${variant}.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out));
