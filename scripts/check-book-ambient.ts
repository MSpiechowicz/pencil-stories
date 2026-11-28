// Ambient life checks (ambient.ts): the films without it left alone; no snap in any level (largest
// step and change of step per frame); the tea light's light keeping its pool's size while it
// wavers; every shaving starting at the pencil's tip and landing at rest, clear of the book and
// inside the picture; the effects following their objects on each lab desk; the moth starting and
// ending outside every frame it could be seen in (16:9 locked or with the camera, 9:16), so its
// first and last visible frames are at the frame's edge; and the lightning's profile.
// Run: npx tsx scripts/check-book-ambient.ts
import {ambientFor, ambientLight, flashAt, mothPos, type AmbientPlan} from '../src/book/ambient';
import {VH0, VW0, CY, wideCameraFor} from '../src/book/camera';
import {tallCameraFor, type BookFilm, type BookLayout} from '../src/book/Book';
import {moodTrackFor} from '../src/book/mood';
import {deskLayout} from '../src/book/theme';
import {ambientLab} from '../src/book/AmbientLab';
import {BOOK_LAB, BOOK_LAB_CAMERA, BOOK_LAB_MOOD} from '../src/book/BookLab';
import {DESK_LAB} from '../src/book/DeskLab';
import {BOOK_LAB_TRICKS, BOOK_LAB_TRICKS_LOCKED, BOOK_LAB_TRICKS_TALL} from '../src/pencil/TricksLab';
import {DAY_ONE, DAY_ONE_KOKORO, DAY_ONE_SHORT, DAY_ONE_YOUTUBE} from '../src/stories/day-one/film';
import {MISSING_PIECE, MISSING_PIECE_KOKORO, MISSING_PIECE_SHORT, MISSING_PIECE_YOUTUBE} from '../src/stories/missing-piece/film';

const films = {BOOK_LAB, BOOK_LAB_CAMERA, BOOK_LAB_MOOD, BOOK_LAB_TRICKS, BOOK_LAB_TRICKS_LOCKED, BOOK_LAB_TRICKS_TALL, DAY_ONE, DAY_ONE_KOKORO, DAY_ONE_SHORT, DAY_ONE_YOUTUBE,
  MISSING_PIECE, MISSING_PIECE_KOKORO, MISSING_PIECE_SHORT, MISSING_PIECE_YOUTUBE} as Record<string, BookFilm>;
const off = Object.entries(films).filter(([, f]) => ambientFor(f)).map(([n]) => n).concat(DESK_LAB.filter((d) => ambientFor(d.film)).map((d) => d.name));
console.log(`films without ambient: ${Object.keys(films).length} films and ${DESK_LAB.length} desk-lab settings, ${off.length ? `AMBIENT ON in ${off.join(', ')} (unexpected)` : 'none has any'}`);

/** largest step and change of step per frame (`wrap`: an angle in degrees, the short way round) */
const stepJerk = (a: number[], wrap = false) => {
  const d = (x: number, y: number) => (wrap ? ((((x - y) % 360) + 540) % 360) - 180 : x - y);
  let s = 0, j = 0;
  for (let f = 1; f < a.length; f++) { s = Math.max(s, Math.abs(d(a[f], a[f - 1]))); if (f > 1) j = Math.max(j, Math.abs(d(a[f], a[f - 1]) - d(a[f - 1], a[f - 2]))); }
  return `step ${s.toFixed(4)}, change of step ${j.toFixed(5)}`;
};

/** the part of the desk in the frame at f: centre, size and tilt */
const viewsOf = (film: BookFilm, layout: BookLayout) => {
  if (layout === 'tall') { const c = tallCameraFor(film.S, film.total); return (f: number) => ({cx: c.cx[f], cy: CY, w: c.w[f], h: (c.w[f] * 2560) / 1440, roll: 0}); }
  const c = wideCameraFor(film.S, film.total, film.camera);
  return (f: number) => (c ? {cx: c.cx[f], cy: c.cy[f], w: c.w[f], h: (c.w[f] * VH0) / VW0, roll: c.roll[f]} : {cx: 0, cy: CY, w: VW0, h: VH0, roll: 0});
};
/** how much of a box round (x, y), r units out, is inside the view: 0 none, 1 all of it */
const seen = (v: ReturnType<ReturnType<typeof viewsOf>>, x: number, y: number, r: number) => {
  const a = (v.roll * Math.PI) / 180, dx = x - v.cx, dy = y - v.cy;
  const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
  const ix = Math.max(0, Math.min(lx + r, v.w / 2) - Math.max(lx - r, -v.w / 2)), iy = Math.max(0, Math.min(ly + r, v.h / 2) - Math.max(ly - r, -v.h / 2));
  return (ix * iy) / (4 * r * r);
};

for (const layout of ['wide', 'tall'] as const) for (const {name, film} of ambientLab(layout)) {
  const p = ambientFor(film) as AmbientPlan;
  const {walnut, objects} = deskLayout(film);
  if (layout === 'wide') {
    console.log(`\n${name} (${film.total} frames${film.camera ? ', camera' : ''})`);
    const where = (id: string) => { const o = objects.find((x) => x.id === id); return o ? `${o.x.toFixed(0)},${o.y.toFixed(0)}` : 'not on the desk'; };
    console.log(`  objects: mug ${where('mug')}, pencil ${where('pencil')}${walnut ? ' (walnut, 560 long)' : ''}, candle ${where('candle')}`);
    console.log(`  effects: steam from ${p.mug ? `${p.mug.x.toFixed(0)},${p.mug.y.toFixed(0)}` : '-'}, shavings from ${p.tip ? `${p.tip.x.toFixed(0)},${p.tip.y.toFixed(0)}` : '-'}, flame at ${p.candle ? `${p.candle.x.toFixed(0)},${p.candle.y.toFixed(0)}` : '-'}`);
    for (const k of ['steam', 'win', 'rain', 'burn'] as const) if (p[k].some((v) => v)) console.log(`  ${k.padEnd(5)} ${stepJerk(p[k])}`);
    // the light while the tea light burns: its pool never changes size, only its glow wavers
    if (p.candle && p.burn.some((v) => v)) {
      const moods = moodTrackFor(film.S, film.total, film.light);
      const L = Array.from({length: film.total}, (_, f) => ambientLight(p, f, moods ? moods[f] : null)!).filter(Boolean);
      const burning = L.filter((_, f) => p.burn[f] >= 1);
      console.log(`  candle light: pool radius while burning ${Math.min(...burning.map((l) => l.r))}..${Math.max(...burning.map((l) => l.r))}; x ${stepJerk(L.map((l) => l.x))}; shadows (deg) ${stepJerk(L.map((l) => (l.turn * 180) / Math.PI), true)}; glow ${stepJerk(L.map((l) => l.ga))}`);
    }
    // the shavings: each from the tip, at rest at both ends, landing clear of the book and in the picture
    for (const c of p.curls) {
      const at = (k: number) => { // the same curve as ambient.ts curlAt (its centre)
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, air = 1 - e, env = Math.sin(Math.PI * k) ** 2;
        const mx = (p.tip!.x + c.x) / 2 + c.wind, my = (p.tip!.y + c.y) / 2 + c.lift;
        return [air * air * p.tip!.x + 2 * e * air * mx + e * e * c.x + c.sway * Math.sin(c.ph + k * 6.283 * c.beats) * env, air * air * p.tip!.y + 2 * e * air * my + e * e * c.y];
      };
      const pts = Array.from({length: 41}, (_, i) => at(i / 40));
      const sp = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
      const nearest = Math.min(...pts.map((q) => Math.abs(q[0])));
      console.log(`  curl at frame ${c.t0}: lands ${c.x.toFixed(0)},${c.y.toFixed(0)} r ${c.r.toFixed(0)}; first/last frame moves ${sp[0].toFixed(2)} / ${sp[39].toFixed(2)} units, fastest ${Math.max(...sp).toFixed(1)}; nearest the spine in flight ${nearest.toFixed(0)} (cover 1056)`);
    }
    if (p.strikes.length) {
      const f0 = p.strikes[0].f;
      console.log(`  lightning at ${p.strikes.map((s) => s.f).join(', ')}; flash from frame ${f0 - 1}: ${Array.from({length: 22}, (_, i) => flashAt(p, f0 - 1 + i).toFixed(3)).join(' ')}`);
    }
  }
  // the moth: outside the picture when it starts and ends, so it is first and last seen at an edge
  const view = viewsOf(film, layout);
  for (const fl of p.flights) {
    const R = 120; // the moth and its shadow, with room
    const vis = Array.from({length: fl.frames + 1}, (_, i) => { const m = mothPos(p, fl.start + i)!; return seen(view(Math.min(film.total - 1, fl.start + i)), m.x, m.y, R); });
    const first = vis.findIndex((v) => v > 0), last = vis.length - 1 - [...vis].reverse().findIndex((v) => v > 0);
    const pos = Array.from({length: fl.frames + 1}, (_, i) => mothPos(p, fl.start + i)!);
    const step = Math.max(...pos.slice(1).map((q, i) => Math.hypot(q.x - pos[i].x, q.y - pos[i].y)));
    console.log(`  ${layout} ${name}: moth flight ${fl.start}-${fl.start + fl.frames}: seen at start ${vis[0].toFixed(2)}, at end ${vis[vis.length - 1].toFixed(2)}; first seen frame ${fl.start + first} (${(100 * vis[first]).toFixed(0)}% inside), last seen ${fl.start + last} (${(100 * vis[last]).toFixed(0)}% inside); fastest ${step.toFixed(1)} units a frame`);
  }
}
