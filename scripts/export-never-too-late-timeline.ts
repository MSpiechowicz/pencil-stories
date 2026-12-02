// Exports a "Never Too Late" cut's timeline for the music: when the story turns and the total length,
// to out/never-too-late/timeline-<variant>.json (seconds). VARIANT=shorts (default) or youtube.
// Run: npx esbuild scripts/export-never-too-late-timeline.ts --bundle --platform=node --loader:.json=json --outfile=/tmp/ntl.cjs && node /tmp/ntl.cjs
import {mkdirSync, writeFileSync} from 'node:fs';
import {NEVER_TOO_LATE_SHORT_SPUDS, NEVER_TOO_LATE_YOUTUBE} from '../src/stories/never-too-late/film';

const variant = process.env.VARIANT ?? 'shorts';
const F = variant === 'youtube' ? NEVER_TOO_LATE_YOUTUBE : NEVER_TOO_LATE_SHORT_SPUDS;
const sec = (f: number) => +(f / 30).toFixed(2);
const b = F.S.beats;
const marks: Record<string, number> = Object.fromEntries(
  ['house', 'visit', 'cup', 'fridge', 'voice', 'dust', 'found', 'plan', 'steady', 'sunday', 'birthday', 'reveal', 'close'].filter((k) => b[k]).map((k) => [k, sec(b[k].start)]));
const out = {total: sec(F.total), outro: sec(F.S.end), marks};
mkdirSync('out/never-too-late', {recursive: true});
writeFileSync(`out/never-too-late/timeline-${variant}.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out));
