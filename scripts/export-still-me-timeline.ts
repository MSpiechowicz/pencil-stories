// Exports a "Still Me" cut's timeline for the music: when the story turns and the total length,
// to out/still-me/timeline-<variant>.json (seconds). VARIANT=shorts (default) or youtube.
// Run: npx esbuild scripts/export-still-me-timeline.ts --bundle --platform=node --loader:.json=json --outfile=/tmp/ntl.cjs && node /tmp/ntl.cjs
import {mkdirSync, writeFileSync} from 'node:fs';
import {STILL_ME_SHORT_LAURA, STILL_ME_YOUTUBE} from '../src/stories/still-me/film';

const variant = process.env.VARIANT ?? 'shorts';
const F = variant === 'youtube' ? STILL_ME_YOUTUBE : STILL_ME_SHORT_LAURA;
const sec = (f: number) => +(f / 30).toFixed(2);
const b = F.S.beats;
const marks: Record<string, number> = Object.fromEntries(
  ['came', 'nights', 'friend', 'mirror', 'back', 'said', 'ran', 'notquite', 'world'].filter((k) => b[k]).map((k) => [k, sec(b[k].start)]));
const out = {total: sec(F.total), outro: sec(F.S.end), marks};
mkdirSync('out/still-me', {recursive: true});
writeFileSync(`out/still-me/timeline-${variant}.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out));
