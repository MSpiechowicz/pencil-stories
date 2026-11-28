// The 16:9 book camera's checks: no jump (largest step and change of step per frame), the view
// inside the locked frame (tilted box included), the locked frame exactly during every turn, tear
// and the outro, and the films without a camera left alone.
// Run: npx tsx scripts/check-book-camera.ts
import {CY, VH0, VW0, wideCamera} from '../src/book/camera';
import {BOOK_LAB, BOOK_LAB_CAMERA} from '../src/book/BookLab';
import {DAY_ONE, DAY_ONE_KOKORO, DAY_ONE_YOUTUBE} from '../src/stories/day-one/film';
import {MISSING_PIECE, MISSING_PIECE_KOKORO, MISSING_PIECE_YOUTUBE} from '../src/stories/missing-piece/film';
import type {BookFilm} from '../src/book/Book';

for (const [name, film] of Object.entries({BOOK_LAB, DAY_ONE, DAY_ONE_KOKORO, DAY_ONE_YOUTUBE, MISSING_PIECE, MISSING_PIECE_KOKORO, MISSING_PIECE_YOUTUBE}) as [string, BookFilm][]) {
  console.log(`${name}: ${wideCamera(film.S, film.total, film.camera) ? 'CAMERA ON (unexpected)' : 'locked frame'}`);
}

const film = BOOK_LAB_CAMERA;
const {S, total} = film;
const c = wideCamera(S, total, film.camera)!;
const keys = ['cx', 'cy', 'w', 'roll'] as const;
const step: Record<string, number> = {};
const jerk: Record<string, number> = {};
let outside = 0;
let worst = Infinity;
for (const k of keys) {
  step[k] = 0;
  jerk[k] = 0;
  for (let f = 1; f < total; f++) {
    step[k] = Math.max(step[k], Math.abs(c[k][f] - c[k][f - 1]));
    if (f > 1) jerk[k] = Math.max(jerk[k], Math.abs(c[k][f] - 2 * c[k][f - 1] + c[k][f - 2]));
  }
}
for (let f = 0; f < total; f++) {
  const a = (Math.abs(c.roll[f]) * Math.PI) / 180;
  const w = c.w[f];
  const h = (w * VH0) / VW0;
  const ex = (w * Math.cos(a) + h * Math.sin(a)) / 2;
  const ey = (w * Math.sin(a) + h * Math.cos(a)) / 2;
  const room = Math.min(VW0 / 2 - (Math.abs(c.cx[f]) + ex), VH0 / 2 - (Math.abs(c.cy[f] - CY) + ey));
  worst = Math.min(worst, room);
  if (room < -1e-6) outside++;
}
const locked = (f: number) => c.cx[f] === 0 && c.cy[f] === CY && c.w[f] === VW0 && c.roll[f] === 0;
let notLocked = 0;
const must: number[] = [];
for (const t of S.turns) for (let f = t.start; f < t.end; f++) must.push(f);
for (const t of S.tears) for (let f = t.start; f < t.end; f++) must.push(f);
for (let f = S.end; f < total; f++) must.push(f);
for (const f of must) if (!locked(f)) notLocked++;
console.log(`\nBOOK_LAB_CAMERA: ${total} frames, end ${S.end}`);
console.log('turns', S.turns.map((t) => `${t.kind} ${t.start}-${t.end}`).join(', '), '| tears', S.tears.map((t) => `${t.start}-${t.end}`).join(', '));
console.log('beats', Object.entries(S.beats).map(([id, b]) => `${id} ${b.start}/${b.drawEnd}/${b.end}`).join(', '));
for (const k of keys) console.log(`${k}: largest step per frame ${step[k].toFixed(4)}, largest change of step ${jerk[k].toFixed(4)}`);
console.log(`smallest room to the locked frame's edge: ${worst.toFixed(3)} units, frames outside: ${outside}`);
console.log(`frames that must be locked (turns, tears, outro): ${must.length}, not locked: ${notLocked}`);
// leaving and re-entering the locked frame must be from rest, not a snap
let edge = 0;
for (let f = 1; f < total; f++) if (locked(f) !== locked(f - 1)) for (const k of keys) edge = Math.max(edge, Math.abs(c[k][f] - c[k][f - 1]));
console.log(`largest step where the locked frame is left or re-entered: ${edge.toExponential(2)}`);
console.log(`closest: ${(VW0 / Math.min(...c.w)).toFixed(3)}x, tilt ${Math.min(...c.roll).toFixed(3)}..${Math.max(...c.roll).toFixed(3)} deg`);
if (process.env.DUMP) for (let f = 0; f < total; f += Number(process.env.DUMP)) console.log(f, c.cx[f].toFixed(2), c.cy[f].toFixed(2), c.w[f].toFixed(1), c.roll[f].toFixed(3));
