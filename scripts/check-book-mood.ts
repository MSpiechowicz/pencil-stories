// Mood lighting checks: no snap (largest change per frame of every mood value and of the shadow
// direction), the minimum fade enforced (a one-frame change asked for still takes MIN_FADE frames),
// and the films without a light left alone.
// Run: npx tsx scripts/check-book-mood.ts
import {MIN_FADE, moodTrack, type LightAt} from '../src/book/mood';
import {schedule} from '../src/book/timeline';
import {BOOK_LAB, BOOK_LAB_CAMERA, BOOK_LAB_MOOD} from '../src/book/BookLab';
import {DAY_ONE, DAY_ONE_YOUTUBE, DAY_ONE_SHORT} from '../src/stories/day-one/film';
import {MISSING_PIECE, MISSING_PIECE_YOUTUBE, MISSING_PIECE_SHORT} from '../src/stories/missing-piece/film';
import type {BookFilm} from '../src/book/Book';

for (const [name, film] of Object.entries({BOOK_LAB, BOOK_LAB_CAMERA, DAY_ONE, DAY_ONE_YOUTUBE, DAY_ONE_SHORT, MISSING_PIECE, MISSING_PIECE_YOUTUBE, MISSING_PIECE_SHORT}) as [string, BookFilm][]) {
  console.log(`${name}: ${moodTrack(film.S, film.total, film.light) ? 'MOOD ON (unexpected)' : 'no mood'}`);
}

const nums = (l: LightAt) => {
  const ch = (c: string) => c.slice(4, -1).split(',').map(Number);
  return {r: l.r, ga: l.ga, d: l.d, x: l.x, y: l.y, aim: l.a, shadow: (l.turn * 180) / Math.PI,
    c0: ch(l.c0), c1: ch(l.c1), g: ch(l.g)} as Record<string, number | number[]>;
};
const report = (name: string, track: LightAt[]) => {
  const step: Record<string, number> = {};
  const jerk: Record<string, number> = {};
  const v = track.map(nums);
  for (let f = 1; f < v.length; f++) {
    for (const k of Object.keys(v[f])) {
      const a = [v[f][k]].flat(), b = [v[f - 1][k]].flat(), c = f > 1 ? [v[f - 2][k]].flat() : b;
      for (let i = 0; i < a.length; i++) {
        step[k] = Math.max(step[k] ?? 0, Math.abs(a[i] - b[i]));
        if (f > 1) jerk[k] = Math.max(jerk[k] ?? 0, Math.abs(a[i] - 2 * b[i] + c[i]));
      }
    }
  }
  console.log(`\n${name}: ${track.length} frames`);
  for (const k of Object.keys(step)) console.log(`  ${k.padEnd(6)} largest step per frame ${step[k].toFixed(4)}, largest change of step ${jerk[k].toFixed(4)}`);
};

const film = BOOK_LAB_MOOD;
const S = film.S;
console.log('\nBOOK_LAB_MOOD turns', S.turns.map((t) => `${t.kind} ${t.start}-${t.end}`).join(', '));
console.log('light changes (step start)', S.lights.map((l) => `${typeof l.light.mood === 'string' ? l.light.mood : 'custom'}@${l.start}`).join(', '));
report('BOOK_LAB_MOOD', moodTrack(S, film.total, film.light)!);

// a change written to happen in one frame: it must still take MIN_FADE frames
const T = schedule([{id: 'a', spread: 0, hold: 60, left: [{text: 'x', x: 100, y: 200}]},
  {id: 'b', spread: 0, hold: 200, light: {mood: 'low', moodFade: 1}, left: [{text: 'y', x: 100, y: 300}]}]);
const tr = moodTrack(T, T.end, {mood: 'day'})!;
const at = T.lights[0].start;
let moving = 0;
for (let f = 1; f < tr.length; f++) if (tr[f].d !== tr[f - 1].d) moving++;
const biggest = Math.max(...tr.slice(1).map((l, i) => Math.abs(l.d - tr[i].d)));
console.log(`\none-frame fade asked for at frame ${at}: the light moves on ${moving} frames (MIN_FADE ${MIN_FADE}); largest desaturation step ${biggest.toFixed(4)} of a 0.4 change`);
