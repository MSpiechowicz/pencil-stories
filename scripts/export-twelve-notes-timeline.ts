// Exports a "Twelve Notes" cut's timeline for the music: when the story turns and the total length,
// to out/twelve-notes/timeline-<variant>.json (seconds). VARIANT=shorts (default) or youtube.
// Run: npx esbuild scripts/export-twelve-notes-timeline.ts --bundle --platform=node --loader:.json=json --outfile=/tmp/tnt.cjs && node /tmp/tnt.cjs
import {writeFileSync} from 'node:fs';
import {TWELVE_NOTES_SHORT, TWELVE_NOTES_YOUTUBE} from '../src/stories/twelve-notes/film';

const variant = process.env.VARIANT ?? 'shorts';
const F = variant === 'youtube' ? TWELVE_NOTES_YOUTUBE : TWELVE_NOTES_SHORT;

const sec = (f: number) => +(f / 30).toFixed(2);
const b = F.S.beats;
const marks: Record<string, number> = Object.fromEntries(
  ['tests', 'flu', 'rehearsal', 'lid', 'done', 'now', 'stage', 'last', 'perfect'].filter((k) => b[k]).map((k) => [k, sec(b[k].start)]));
const out = {total: sec(F.total), outro: sec(F.S.end), marks};
writeFileSync(`out/twelve-notes/timeline-${variant}.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out));
