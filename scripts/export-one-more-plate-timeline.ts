// Exports a "One More Plate" cut's timeline for the music: when the story turns and the total length,
// to out/one-more-plate/timeline-<variant>.json (seconds). VARIANT=shorts (default) or youtube.
// Run: npx esbuild scripts/export-one-more-plate-timeline.ts --bundle --platform=node --format=cjs --loader:.json=json --outfile=.omp-tl.cjs && node .omp-tl.cjs
import {mkdirSync, writeFileSync} from 'node:fs';
import {ONE_MORE_PLATE_SHORT_BRIAN, ONE_MORE_PLATE_YOUTUBE} from '../src/stories/one-more-plate/film';

const variant = process.env.VARIANT ?? 'shorts';
const F = variant === 'youtube' ? ONE_MORE_PLATE_YOUTUBE : ONE_MORE_PLATE_SHORT_BRIAN;
const sec = (f: number) => +(f / 30).toFixed(2);
const b = F.S.beats;
const marks: Record<string, number> = Object.fromEntries(
  ['boys', 'house', 'ten', 'call', 'painter', 'pencil', 'drove', 'knock', 'stood', 'night', 'alone'].filter((k) => b[k]).map((k) => [k, sec(b[k].start)]));
const out = {total: sec(F.total), outro: sec(F.S.end), marks};
mkdirSync('out/one-more-plate', {recursive: true});
writeFileSync(`out/one-more-plate/timeline-${variant}.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out));
