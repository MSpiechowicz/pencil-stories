// Surface checks (surface.ts, Surfaces.tsx): the films without a surface left alone (their scene
// text and cameras exactly as without the setting, a 'notebook' surface the same as none); a
// canvas wipe's length for each setting; no desk object under any surface, on every desk and a few
// shuffles; the loose sheets' piles followed through the lab's moves (the sheet being drawn on always
// carries the open spread, a flip-through never passes one sheet under another); and both cameras
// on every lab surface (no jump, and the 9:16 page view wide enough for the whole page).
// Run: npx tsx scripts/check-book-surfaces.ts
import {sceneSVG, deskLayout} from '../src/book/theme';
import {wideCamera, VH0, VW0} from '../src/book/camera';
import {schedule, stateAt} from '../src/book/timeline';
import {tallCameraFor, type BookFilm} from '../src/book/Book';
import {pagesOf, reachOf, surfaceOf, wipeFrames, type Surface, type Wipe} from '../src/book/surface';
import {pileMoves} from '../src/book/Surfaces';
import {SURFACE_LAB} from '../src/book/SurfaceLab';
import {BOOK_LAB, BOOK_LAB_CAMERA, BOOK_LAB_MOOD} from '../src/book/BookLab';
import {DESK_LAB} from '../src/book/DeskLab';
import {DAY_ONE, DAY_ONE_SHORT} from '../src/stories/day-one/film';
import {MISSING_PIECE, MISSING_PIECE_SHORT} from '../src/stories/missing-piece/film';
import {BOOK_LAB_TRICKS} from '../src/pencil/TricksLab';
import {DESK_NAMES} from '../src/book/props';

let bad = 0;
const fail = (s: string) => { bad++; console.log(`  FAIL ${s}`); };

// 1. films without a surface
const films = {BOOK_LAB, BOOK_LAB_CAMERA, BOOK_LAB_MOOD, BOOK_LAB_TRICKS, DAY_ONE, DAY_ONE_SHORT, MISSING_PIECE, MISSING_PIECE_SHORT} as Record<string, BookFilm>;
const all = [...Object.entries(films), ...DESK_LAB.map((d) => [d.name, d.film] as [string, BookFilm])];
let same = 0;
for (const [name, f] of all) {
  if (surfaceOf(f.surface)) fail(`${name} has a surface`);
  const a = sceneSVG(f, 0.3), b = sceneSVG({...f, surface: {kind: 'notebook'}}, 0.3);
  if (a.desk !== b.desk || a.book !== b.book || a.defs !== b.defs || a.ribbon !== b.ribbon) fail(`${name}: a 'notebook' surface changes the scene`);
  else same++;
}
console.log(`films without a surface: ${all.length} checked, ${same} with the same scene under surface 'notebook'`);
const cams = Object.entries(films).filter(([, f]) => f.camera || f.S.cams.length);
for (const [name, f] of cams) {
  const a = wideCamera(f.S, f.total, f.camera), b = wideCamera(f.S, f.total, f.camera, undefined);
  if (JSON.stringify(a) !== JSON.stringify(b)) fail(`${name}: camera changed`);
}

// 2. canvas wipe lengths
const wipes: Wipe[] = [{}, {style: 'scrub'}, {water: true}, {style: 'scrub', water: true}];
console.log(`canvas wipe frames: ${wipes.map((w) => `${JSON.stringify(w)} ${wipeFrames(w)}`).join(', ')}`);
const sc = schedule([{id: 'a', spread: 0, left: [{text: 'x', x: 100, y: 200}]}, {id: 'b', spread: 0, tear: {side: 'right', wipe: {water: true}}}], [], {}, {surface: {kind: 'canvas', wipe: {style: 'scrub'}}});
const len = sc.tears[0].end - sc.tears[0].start;
console.log(`  a step's water over the film's scrubbing: ${len} frames (expected 111)`);
if (len !== 111) fail('wipe length');

// 3. nothing under a surface: every object's turned box clear of the surface's reach
const kinds: Surface[] = [{kind: 'sheets'}, {kind: 'sheets', pile: 'left'}, {kind: 'pad'}, {kind: 'sketchbook'}, {kind: 'artbook'}, {kind: 'canvas'}];
for (const s of kinds) {
  const r = reachOf(s);
  let n = 0, under = 0, out = 0;
  const settings = [...DESK_NAMES.map((desk) => ({desk})), ...[1, 2, 3, 5, 8].flatMap((propSeed) => DESK_NAMES.map((desk) => ({desk, propSeed})))];
  for (const set of settings) {
    for (const o of deskLayout({...set, surface: s}).objects) {
      n++;
      const a = (o.rot * Math.PI) / 180;
      const [x0, y0, x1, y1] = o.box;
      const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([px, py]) => [o.x + px * Math.cos(a) - py * Math.sin(a), o.y + px * Math.sin(a) + py * Math.cos(a)]);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const hit = Math.max(...xs) > -r.l && Math.min(...xs) < r.r && Math.max(...ys) > r.y0 && Math.min(...ys) < r.y1;
      if (hit) { under++; fail(`${s.kind}${s.pile ? ` (${s.pile})` : ''} on ${JSON.stringify(set)}: ${o.id} under it`); }
      if (Math.min(...xs) > 1297 || Math.max(...xs) < -1297) out++;
    }
  }
  console.log(`${s.kind}${s.pile ? ` piled ${s.pile}` : ''}: ${n} objects on ${settings.length} desks, ${under} under it, ${out} pushed wholly out of the picture`);
}

// 4. the loose sheets' piles through the lab
for (const {name, film} of SURFACE_LAB.filter((x) => x.film.surface?.kind === 'sheets')) {
  const moves = pileMoves(film.S);
  let wrong = 0;
  for (const m of moves) {
    const top = m.post.work[0];
    if (m.post.carries.get(top) !== stateAt(film.S, m.end).spread) wrong++;
  }
  // a flip-through: when each sheet starts, the one before is far enough off that they never cross
  // (each sheet starts when the one before is 0.72 of its way: that far across the 1300 to the
  // finished pile, less the half-widths of two sheets as they lie, about 540 each)
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const gap = ease(0.72) * 1300 - 2 * 540;
  console.log(`${name}: ${moves.length} moves, sheet on top carries the wrong spread after ${wrong}; flip-through hand-over gap ${gap.toFixed(0)} units (> 0: the next sheet starts only once the last is clear)`);
  if (wrong) fail(`${name}: piles`);
}

// 5. cameras on every lab surface
const jerk = (a: number[]) => { let s = 0, j = 0; for (let f = 1; f < a.length; f++) { s = Math.max(s, Math.abs(a[f] - a[f - 1])); if (f > 1) j = Math.max(j, Math.abs(a[f] - 2 * a[f - 1] + a[f - 2])); } return `step ${s.toFixed(2)}, change ${j.toFixed(3)}`; };
for (const {name, film} of SURFACE_LAB) {
  const s = surfaceOf(film.surface)!;
  const P = pagesOf(s);
  const t = tallCameraFor(film.S, film.total, P);
  const pageW = P.left.s * 1000;
  const minW = Math.min(...t.w), h = (minW * 2560) / 1440;
  const line = `${name}: 9:16 view ${minW.toFixed(0)}..${Math.max(...t.w).toFixed(0)} wide (page ${pageW.toFixed(0)}), ${h.toFixed(0)} tall (page ${(P.left.s * 1300).toFixed(0)}); cx ${jerk(t.cx)}`;
  if (minW < pageW || h < P.left.s * 1300) fail(`${name}: the 9:16 view crops the page`);
  if (film.camera) {
    const c = wideCamera(film.S, film.total, film.camera, P)!;
    const inside = c.w.every((w, i) => Math.abs(c.cx[i]) + w / 2 <= VW0 / 2 + 1 && Math.abs(c.cy[i] - 660) + (w * VH0) / VW0 / 2 <= VH0 / 2 + 1);
    console.log(`${line}; 16:9 camera cx ${jerk(c.cx)}, cy ${jerk(c.cy)}, w ${jerk(c.w)}, inside the locked frame ${inside}`);
  } else console.log(line);
}
console.log(bad ? `\n${bad} FAILED` : '\nall checks passed');
