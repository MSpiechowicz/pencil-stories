// Subtitles (.srt) for the book films, timed from each cut's own schedule: every narration line
// starts on the frame the schedule plays it and lasts as long as its recording (plus a short read
// hold, never into the next line); the closing line is spoken over the end card. English comes
// from the narration (delivery tags removed); other languages from src/stories/<story>/subtitles.json
// ({lang: {line id: text}}). Writes out/<story>/subtitles/<cut>.<lang>.srt.
// Run: npx esbuild scripts/export-subtitles.ts --bundle --platform=node --loader:.json=json --outfile=/tmp/subs.cjs && node /tmp/subs.cjs [story]
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import type {BookFilm} from '../src/book/Book';
import {TWELVE_NOTES_SHORT, TWELVE_NOTES_YOUTUBE} from '../src/stories/twelve-notes/film';
import {DAY_ONE_SHORT, DAY_ONE_YOUTUBE} from '../src/stories/day-one/film';
import {MISSING_PIECE_SHORT, MISSING_PIECE_YOUTUBE} from '../src/stories/missing-piece/film';
import {NEVER_TOO_LATE_SHORT_SPUDS, NEVER_TOO_LATE_YOUTUBE} from '../src/stories/never-too-late/film';
import {STILL_ME_SHORT_LAURA, STILL_ME_YOUTUBE} from '../src/stories/still-me/film';
import tnY from '../src/stories/twelve-notes/narration-youtube.json';
import tnS from '../src/stories/twelve-notes/narration-shorts.json';
import doY from '../src/stories/day-one/narration-youtube.json';
import doS from '../src/stories/day-one/narration-shorts.json';
import mpY from '../src/stories/missing-piece/narration-youtube.json';
import mpS from '../src/stories/missing-piece/narration-shorts.json';
import ntY from '../src/stories/never-too-late/narration-youtube.json';
import ntS from '../src/stories/never-too-late/narration-shorts.json';
import smY from '../src/stories/still-me/narration-youtube.json';
import smS from '../src/stories/still-me/narration-shorts.json';
import {LOVE_MULTIPLIES_SHORT_KEVIN, LOVE_MULTIPLIES_YOUTUBE} from '../src/stories/love-multiplies/film';
import lmY from '../src/stories/love-multiplies/narration-youtube.json';
import lmS from '../src/stories/love-multiplies/narration-shorts.json';
import {ONE_MORE_PLATE_SHORT_BRIAN, ONE_MORE_PLATE_YOUTUBE} from '../src/stories/one-more-plate/film';
import ompY from '../src/stories/one-more-plate/narration-youtube.json';
import ompS from '../src/stories/one-more-plate/narration-shorts.json';

type Line = {id: string; text: string};
const FPS = 30;
const CUTS: Record<string, Record<string, [BookFilm, Line[]]>> = {
  'twelve-notes': {youtube: [TWELVE_NOTES_YOUTUBE, tnY], shorts: [TWELVE_NOTES_SHORT, tnS]},
  'day-one': {youtube: [DAY_ONE_YOUTUBE, doY], shorts: [DAY_ONE_SHORT, doS]},
  'missing-piece': {youtube: [MISSING_PIECE_YOUTUBE, mpY], shorts: [MISSING_PIECE_SHORT, mpS]},
  'never-too-late': {youtube: [NEVER_TOO_LATE_YOUTUBE, ntY], shorts: [NEVER_TOO_LATE_SHORT_SPUDS, ntS]},
  'still-me': {youtube: [STILL_ME_YOUTUBE, smY], shorts: [STILL_ME_SHORT_LAURA, smS]},
  'love-multiplies': {youtube: [LOVE_MULTIPLIES_YOUTUBE, lmY], shorts: [LOVE_MULTIPLIES_SHORT_KEVIN, lmS]},
  'one-more-plate': {youtube: [ONE_MORE_PLATE_YOUTUBE, ompY], shorts: [ONE_MORE_PLATE_SHORT_BRIAN, ompS]},
};
const plain = (t: string) => t.replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
const ts = (f: number) => {
  const ms = Math.max(0, Math.round((f / FPS) * 1000));
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
/** at most two lines of about 42 characters, broken at a space nearest the middle */
const wrap = (t: string) => {
  if (t.length <= 42) return t;
  const mid = t.length / 2;
  let best = -1;
  for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? t : `${t.slice(0, best)}\n${t.slice(best + 1)}`;
};
/** a long line split into cues sentence by sentence (each under ~84 characters) */
const pieces = (t: string): string[] => {
  if (t.length <= 84) return [t];
  const parts = t.match(/[^.!?…»“”"]+[.!?…]+["»“”]?\s*|[^.!?…]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [t];
  const out: string[] = [];
  for (const s of parts) {
    if (out.length && (out[out.length - 1] + ' ' + s).length <= 84) out[out.length - 1] += ' ' + s;
    else out.push(s);
  }
  return out;
};

const only = process.argv[2];
for (const [story, cuts] of Object.entries(CUTS)) {
  if (only && only !== story) continue;
  const tPath = `src/stories/${story}/subtitles.json`;
  const tr: Record<string, Record<string, string>> = existsSync(tPath) ? JSON.parse(readFileSync(tPath, 'utf8')) : {};
  mkdirSync(`out/${story}/subtitles`, {recursive: true});
  for (const [cut, [film, lines]] of Object.entries(cuts)) {
    const S: any = film.S;
    const frames = film.voice?.frames ?? {};
    const timed: {id: string; start: number; end: number}[] = S.lines.map((l: any) => ({id: l.id, start: l.start, end: l.start + (frames[l.id] ?? 60)}));
    const outro = film.voice?.outroLine;
    if (outro) timed.push({id: outro, start: S.end + 34, end: S.end + 34 + (frames[outro] ?? 60)});
    timed.sort((a, b) => a.start - b.start);
    for (const lang of ['en', ...Object.keys(tr)]) {
      const text = (id: string) => (lang === 'en' ? plain(lines.find((l) => l.id === id)?.text ?? '') : tr[lang][id]);
      const missing = timed.filter((t) => !text(t.id)).map((t) => t.id);
      if (missing.length) { console.log(`${story} ${cut} ${lang}: no text for ${missing.join(', ')}`); continue; }
      let n = 0, srt = '';
      timed.forEach((t, k) => {
        const next = timed[k + 1]?.start ?? Infinity;
        const end = Math.min(t.end + 0.6 * FPS, next - 2, film.total);
        const ps = pieces(text(t.id));
        const total = ps.reduce((a, p) => a + p.length, 0);
        let at = t.start;
        ps.forEach((p, i) => {
          const until = i === ps.length - 1 ? end : at + ((end - t.start) * p.length) / total;
          srt += `${++n}\n${ts(at)} --> ${ts(until)}\n${wrap(p)}\n\n`;
          at = until;
        });
      });
      writeFileSync(`out/${story}/subtitles/${cut}.${lang}.srt`, srt);
      console.log(`out/${story}/subtitles/${cut}.${lang}.srt  ${n} cues`);
    }
  }
}
