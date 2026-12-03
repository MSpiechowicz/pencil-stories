// Ambient life checks (ambient.ts): the films without it left alone; no snap in any level (largest
// step and change of step per frame); the tea light's light keeping its pool's size while it
// wavers; every shaving starting at the pencil's tip and landing at rest, clear of the book and
// inside the picture; the effects following their objects on each lab desk; the moth starting and
// ending outside every frame it could be seen in (16:9 locked or with the camera, 9:16), so its
// first and last visible frames are at the frame's edge; the lightning's profile; the fairy lights
// (xmas.ts): the lit level and twinkle easing with no jump, every bulb's rhythm smooth and never dark,
// the string clear of the book; and the window's snow (snow.ts): the rain's plans left as they were,
// each pane's lower edge worked out from its outline, the levels and the ridge easing without a snap,
// every flake entering above the box and leaving below it (never appearing or vanishing inside), and
// every frame a pure function; and the four quiet changes (cloud.ts, draught.ts, coffee.ts): a cloud
// starting and ending outside every frame, the grain and the lamp's dip easing with no snap and every dip
// down and up over eight frames at least, a draught's corner rising and settling at rest with no jump in
// its angle or in the picture of it, never across a page turn, and the coffee's level, heat, marks and
// the mug's moves easing, the mug and its inside drawn the same every time.
// Run: npx tsx scripts/check-book-ambient.ts
import {SHAPES, ambientDither, ambientFor, ambientLight, ambientDesk, flashAt, mothPos, pageFlapSVG, type AmbientPlan, type WindowShape} from '../src/book/ambient';
import {cloudBounds} from '../src/book/cloud';
import {gustTheta} from '../src/book/draught';
import {coffeeSVG} from '../src/book/coffee';
import {snowAt, snowSVG} from '../src/book/snow';
import {schedule} from '../src/book/timeline';
import {VH0, VW0, CY, wideCameraFor} from '../src/book/camera';
import {tallCameraFor, type BookFilm, type BookLayout} from '../src/book/Book';
import {moodTrackFor} from '../src/book/mood';
import {XMAS_BOX, bulbLevel} from '../src/book/xmas';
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

// the fairy lights: lit and twinkling, a step puts them out (easing), a later one lights them again steady
{
  const T = (text: string) => ({text, x: 140, y: 300, size: 60, color: '#2f3338'});
  const S = schedule([{id: 'a', spread: 0, hold: 150, speed: 3, left: [T('lit')]}, {id: 'b', spread: 0, hold: 150, speed: 3, left: [T('out')], ambient: {lights: {on: false}}},
    {id: 'c', spread: 0, hold: 150, speed: 3, left: [T('steady')], ambient: {lights: {on: true, twinkle: false}}}]);
  const film = {S, spreads: 1, outro: 30, total: S.end + 30, paper: 'plain', props: [{id: 'fairy-lights' as const, x: -1176, y: 492, rot: -5}], light: {mood: 'night' as const}} as BookFilm;
  const p = ambientFor(film) as AmbientPlan;
  console.log(`\nfairy lights (${film.total} frames): ${p.lights.length} string at ${p.lights.map((l) => `${l.x},${l.y}`).join(' ')}`);
  console.log(`  on      ${stepJerk(p.lightsOn)}; ${p.lightsOn[0]} at the start, ${p.lightsOn[S.ambients[0].start + 100].toFixed(3)} 100 frames into the step that puts them out`);
  console.log(`  twinkle ${stepJerk(p.twinkle)}`);
  // each bulb's brightness, frame by frame, while lit and twinkling: never below its floor, no jump
  let low = 1, fast = 0;
  for (let i = 0; i < 30; i++) for (let f = 1; f < S.ambients[0].start; f++) {
    const b = bulbLevel(i, f / 30, 1, 1);
    low = Math.min(low, b); fast = Math.max(fast, Math.abs(b - bulbLevel(i, (f - 1) / 30, 1, 1)));
  }
  console.log(`  bulbs   dimmest ${low.toFixed(3)} (never fully dark), fastest change ${fast.toFixed(4)} a frame`);
  // clear of the book: the string's turned extent never reaches the cover's edge
  const [x0, y0, x1, y1] = XMAS_BOX.lights, a = (-5 * Math.PI) / 180;
  const reach = Math.max(...[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([px, py]) => -1176 + px * Math.cos(a) - py * Math.sin(a)));
  console.log(`  string's nearest point to the spine: ${Math.abs(reach).toFixed(0)} (cover 1056)`);
}

/* ---------------- the window's snow ---------------- */

console.log('\nsnow');
const rainy = ambientLab('wide').filter(({film}) => ambientFor(film)?.window);
console.log(`  rain films keep their plan: ${rainy.length} lab films with a window, ${rainy.filter(({film}) => 'snow' in (ambientFor(film) as object)).length} with a snow field (expected 0)`);

const SS = schedule([
  {id: 'a', spread: 0, hold: 600, speed: 6, left: [{text: 'snow', x: 140, y: 220, size: 80, color: '#222'}]},
  {id: 'b', spread: 0, hold: 400, speed: 6, left: [{text: 'more', x: 140, y: 420, size: 80, color: '#222'}], ambient: {fade: 90, window: {snow: {amount: 'heavy'}}}},
  {id: 'c', spread: 0, hold: 400, speed: 6, left: [{text: 'none', x: 140, y: 620, size: 80, color: '#222'}], ambient: {fade: 90, window: {snow: {amount: 0}}}},
]);
const snowFilm = (shape: WindowShape, wind: 'still' | 'gentle' | 'gusty' = 'gentle', settle = true): BookFilm =>
  ({S: SS, spreads: 1, outro: 0, total: SS.end, paper: 'plain', light: {mood: 'night'}, ambient: {window: {shape, strength: 0.3, weather: 'snow', snow: {amount: 'light', wind, settle}}}});

{
  const p = ambientFor(snowFilm('four panes')) as AmbientPlan;
  const sn = p.snow!;
  console.log(`  film ${SS.end} frames; amount ${stepJerk(sn.amount)} (from ${sn.amount[0]} to heavy ${Math.max(...sn.amount).toFixed(2)} to ${sn.amount[sn.amount.length - 1].toFixed(2)})`);
  const mono = sn.ridge.every((v, f) => f === 0 || v >= sn.ridge[f - 1] - 1e-12);
  console.log(`  ridge ${stepJerk(sn.ridge)}; from ${sn.ridge[0].toFixed(3)} to ${sn.ridge[sn.ridge.length - 1].toFixed(3)}, never falls: ${mono}, within 0..1: ${sn.ridge.every((v) => v >= 0 && v <= 1)}`);
  const flat = ambientFor(snowFilm('four panes', 'gentle', false)) as AmbientPlan;
  const sets = (q: AmbientPlan) => q.snow!.plan.panes.reduce((n, pane) => n + pane.sets.length, 0);
  console.log(`  without settle: ridge max ${Math.max(...flat.snow!.ridge)}, settling flakes ${sets(flat)} (with settle: ${sets(p)})`);
}

// each pane's lower edge from its outline: the flat ones, and the round window's lower arcs against the circle
for (const shape of Object.keys(SHAPES) as WindowShape[]) {
  const pl = (ambientFor(snowFilm(shape)) as AmbientPlan).snow!.plan;
  const ys = pl.panes.map((q) => `${Math.min(...q.pts.map((a) => a[1])).toFixed(0)}..${Math.max(...q.pts.map((a) => a[1])).toFixed(0)}`);
  let line = `  ${shape}: ${pl.panes.length} panes, ${pl.flakes.length} flakes; lower edges ${ys.slice(0, 4).join(', ')}${ys.length > 4 ? ' ...' : ''}`;
  if (shape === 'round') {
    // the bottom two quarters: their arc (SHAPES draws it bowing in towards the middle) is of radius 540
    // about the point that mirrors the window's middle across the arc's chord
    const k = Math.sqrt(540 ** 2 - 30 ** 2);
    const err = pl.panes.slice(2).flatMap((q, i) => {
      const sx = i === 0 ? 1 : -1, c = {x: 670 + sx * 30 + 670 + sx * k - 670, y: 570 + k + 600 - 570};
      return q.pts.filter(([x]) => Math.abs(x - 670) > 32 && Math.abs(x - 670) < 538).map(([x, y]) => Math.abs(y - (c.y - Math.sqrt(540 ** 2 - (x - c.x) ** 2))));
    });
    line += `; bottom quarters against the circle: largest gap ${Math.max(...err).toFixed(3)} units`;
  }
  console.log(line);
}

// no pops: over window shapes and winds, each flake's move between frames, its entry and its exit
for (const shape of ['four panes', 'round', 'blinds'] as WindowShape[]) for (const wind of ['still', 'gentle', 'gusty'] as const) {
  const pl = (ambientFor(snowFilm(shape, wind)) as AmbientPlan).snow!.plan;
  const WH = 1140, frames = 700;
  let step = 0, wraps = 0, seenWraps = 0, dO = 0, dOsettle = 0, swellStep = 0;
  let prev = snowAt(pl, 0, 0.55);
  for (let f = 1; f < frames; f++) {
    const cur = snowAt(pl, f, 0.55);
    cur.items.forEach((it, i) => {
      const was = prev.items[i];
      if (it.id !== was.id) throw new Error('flakes out of order');
      if (it.id.startsWith('s')) { dOsettle = Math.max(dOsettle, Math.abs(it.o - was.o)); return; }
      dO = Math.max(dO, Math.abs(it.o - was.o));
      if (it.y < was.y - 300) {
        // wrapped: it left past the bottom (all of it below the box) and came in above the top (all of it above)
        wraps++;
        if (!(was.y - was.r > WH + 6 && it.y + it.r < -6)) seenWraps++;
      } else step = Math.max(step, Math.hypot(it.x - was.x, it.y - was.y));
    });
    cur.swell.forEach((row, pi) => row.forEach((v, si) => { swellStep = Math.max(swellStep, Math.abs(v - prev.swell[pi][si])); }));
    prev = cur;
  }
  console.log(`  ${shape}, ${wind}: ${frames} frames at a steady level: fastest flake ${step.toFixed(1)} units a frame; ${wraps} wraps, ${seenWraps} of them in view (expected 0); strength change per frame ${dO.toFixed(4)}, settling flakes' ${dOsettle.toFixed(4)}; ridge swell step ${swellStep.toFixed(4)}`);
}

// a level easing in: no flake changes by more than a small share in a frame; each frame is a pure function
{
  const pl = (ambientFor(snowFilm('four panes')) as AmbientPlan).snow!.plan;
  const lv = (f: number) => Math.min(1, Math.max(0, (f - 100) / 100));
  let worst = 0;
  for (let f = 100; f < 400; f++) {
    const q = snowAt(pl, f, lv(f)).items, r = snowAt(pl, f + 1, lv(f + 1)).items;
    q.forEach((it, i) => { worst = Math.max(worst, Math.abs(it.o - r[i].o)); });
  }
  const none = snowAt(pl, 100, 0).items.every((it) => it.o === 0);
  const first = snowSVG(pl, 321, 0.55, 0.6);
  snowSVG(pl, 50, 1, 0.9);
  const again = snowSVG(pl, 321, 0.55, 0.6);
  console.log(`  amount rising 0 to 1 over 100 frames: no flake's strength changes by more than ${worst.toFixed(4)} (of at most 0.34) in a frame; none shown at amount 0: ${none}; same frame drawn twice, another between: ${first === again ? 'identical' : 'DIFFERENT'} (${first.length} characters)`);
}

/* ---------------- a cloud, the lamp's dips, a draught, the coffee ---------------- */

const lab = (name: string, layout: BookLayout = 'wide') => ambientLab(layout).find((x) => x.name === name)!;
/** the longest run of frames a track stays above zero, and the shortest */
const runs = (a: number[]) => {
  const out: number[] = [];
  let n = 0;
  for (const v of [...a, 0]) { if (v > 1e-9) n++; else if (n) { out.push(n); n = 0; } }
  return out;
};
/** the mean change of a rendering between two frames, for strings: how many characters differ in a row is
 *  too crude, so the checks below compare the numbers behind them */
const MOODS_USED = {day: moodTrackFor(lab('cloud').film.S, lab('cloud').film.total, lab('cloud').film.light), lamp: moodTrackFor(lab('lamp dips').film.S, lab('lamp dips').film.total, lab('lamp dips').film.light)};

console.log('\ncloud');
for (const layout of ['wide', 'tall'] as const) {
  const {film} = lab('cloud', layout), p = ambientFor(film) as AmbientPlan, view = viewsOf(film, layout);
  const half = Math.max(...Array.from({length: film.total}, (_, f) => { const v = view(f); return (Math.abs(v.w * Math.cos((v.roll * Math.PI) / 180)) + Math.abs(v.h * Math.sin((v.roll * Math.PI) / 180))) / 2 + Math.abs(v.cx); }));
  for (const c of p.clouds) {
    const a = cloudBounds(c, c.a)!, b = cloudBounds(c, c.a + c.frames)!;
    const xs = Array.from({length: c.frames + 1}, (_, i) => (cloudBounds(c, c.a + i)!.x0 + cloudBounds(c, c.a + i)!.x1) / 2);
    console.log(`  ${layout}: pass ${c.a}-${c.a + c.frames}: reach at its start ${a.x0.toFixed(0)}..${a.x1.toFixed(0)}, at its end ${b.x0.toFixed(0)}..${b.x1.toFixed(0)}; the widest view reaches +-${half.toFixed(0)}: ` +
      `${a.x1 < -half && b.x0 > half ? 'outside every frame at both ends' : 'VISIBLE AT AN END'}; across ${stepJerk(xs)}`);
  }
  const grain = Array.from({length: film.total}, (_, f) => ambientDither(p, f, MOODS_USED.day![f]));
  console.log(`  ${layout}: grain ${stepJerk(grain)}; ${grain[0]} at the first frame, ${grain[film.total - 1]} at the last, most ${Math.max(...grain).toFixed(3)}`);
}
{
  // by a dark mood the cloud is left out (and its grain): the same film in the lamp's light
  const {film} = lab('cloud'), dark = {...film, light: {mood: 'lamp' as const}}, p = ambientFor(dark) as AmbientPlan;
  const L = moodTrackFor(dark.S, dark.total, dark.light)!;
  console.log(`  in a lamp mood: grain most ${Math.max(...L.map((l, f) => ambientDither(p, f, l))).toFixed(3)} (expected 0)`);
}

console.log('\nlamp dips');
{
  const {film} = lab('lamp dips'), p = ambientFor(film) as AmbientPlan;
  const L = moodTrackFor(film.S, film.total, film.light)!;
  console.log(`  dip ${stepJerk(p.flick)}; most ${Math.max(...p.flick).toFixed(3)}; runs of frames down and up: ${runs(p.flick).join(', ')} (every one at least 8: ${runs(p.flick).every((n) => n >= 8)})`);
  const dim = Array.from({length: film.total}, (_, f) => ambientLight(p, f, L[f])!);
  const same = dim.every((l, f) => l.x === L[f].x && l.y === L[f].y && l.a === L[f].a && l.turn === L[f].turn);
  console.log(`  the light's place, aim and shadows exactly as they were on every frame: ${same}; pool radius ${stepJerk(dim.map((l) => l.r))}, glow ${stepJerk(dim.map((l) => l.ga))}, centre colour ${stepJerk(dim.map((l) => +l.c0.slice(4, -1).split(',')[0]))}`);
  const grain = Array.from({length: film.total}, (_, f) => ambientDither(p, f, dim[f]));
  console.log(`  grain ${stepJerk(grain)}; ${grain[0]} at the first frame, most ${Math.max(...grain).toFixed(3)}`);
  // by day (no change) a dip is left out: the same film under the day's light
  const day = {...film, light: {mood: 'day' as const}}, pd = ambientFor(day) as AmbientPlan, Ld = moodTrackFor(day.S, day.total, day.light)!;
  console.log(`  by day: lights changed ${Array.from({length: day.total}, (_, f) => ambientLight(pd, f, Ld[f])).filter((l, f) => l !== Ld[f]).length} frames (expected 0), grain most ${Math.max(...Ld.map((l, f) => ambientDither(pd, f, l))).toFixed(3)}`);
}

console.log('\ndraught');
for (const name of ['draught: sheet', 'draught: sheet, flutter', 'draught: page']) {
  const {film} = lab(name), p = ambientFor(film) as AmbientPlan;
  for (const d of p.draughts) {
    const th = Array.from({length: d.frames + 8}, (_, i) => gustTheta(d.gust, d.lift, d.a + i - 4, d.a));
    const peak = Math.max(...th);
    console.log(`  ${name}: gust ${d.a}-${d.a + d.frames}; angle at the tip ${stepJerk(th)}; first/last frame ${th[4].toExponential(1)} / ${th[d.frames + 3].toExponential(1)}; peak ${((peak * 180) / Math.PI).toFixed(1)} degrees`);
    // the picture of the corner: no frame of it differs from the next by more than its angle does
    const svgs = Array.from({length: d.frames + 1}, (_, i) => (d.page ? pageFlapSVG(p, d.a + i, 0) : ambientDesk(p, d.a + i, 0)));
    const len = svgs.map((v) => v.length);
    console.log(`    drawn from frame ${svgs.findIndex((v) => v.includes('clip-path'))} to ${svgs.length - 1 - [...svgs].reverse().findIndex((v) => v.includes('clip-path'))}; same frame twice: ${svgs[40] === (d.page ? pageFlapSVG(p, d.a + 40, 0) : ambientDesk(p, d.a + 40, 0)) ? 'identical' : 'DIFFERENT'}; ${len[40]} characters`);
    if (d.page) {
      const clash = [...film.S.turns, ...film.S.tears].filter((t) => t.start < d.a + d.frames + 30 && t.end > d.a - 30).length;
      console.log(`    page corner: ${clash} turns or tears within 30 frames of the gust (expected 0)`);
    }
  }
}
{
  // a film without the sheet where it needs it: left out, not an error
  const {film} = lab('draught: sheet'), none = {...film, props: undefined, sheetsListed: undefined}, p = ambientFor(none) as AmbientPlan;
  console.log(`  no loose sheet on the desk: ${p.draughts.length} gusts (expected 0)`);
}

console.log('\ncoffee');
for (const name of ['coffee: with the time', 'coffee: sips', 'coffee: a ring']) {
  const {film} = lab(name), p = ambientFor(film) as AmbientPlan, c = p.coffee!;
  const last = film.total - 1;
  console.log(`  ${name} (${film.total} frames): level ${c.level[0].toFixed(3)} -> ${c.level[last].toFixed(3)}, ${stepJerk(c.level)}; heat ${c.heat[0].toFixed(3)} -> ${c.heat[last].toFixed(3)}, ${stepJerk(c.heat)}`);
  console.log(`    steam ${stepJerk(p.steam)}; steam at the end ${p.steam[last].toFixed(3)}${c.level[last] < 0.01 ? ' (the cup is empty: expected 0)' : ''}`);
  for (const [i, t] of c.tides.entries()) console.log(`    mark ${i} at level ${t.level.toFixed(2)}: ${stepJerk(t.alpha)}`);
  console.log(`    mug at ${c.px[0].toFixed(0)},${c.py[0].toFixed(0)} -> ${c.px[last].toFixed(0)},${c.py[last].toFixed(0)}; x ${stepJerk(c.px)}, y ${stepJerk(c.py)}; rings ${c.stains.map((s) => `at ${s.a} where it stood ${s.x},${s.y}`).join('; ') || 'none'}`);
  const f = Math.min(last, 200);
  console.log(`    the same frame drawn twice: ${coffeeSVG(c, f, 0) === coffeeSVG(c, f, 0) ? 'identical' : 'DIFFERENT'} (${coffeeSVG(c, f, 0).length} characters)`);
}
{
  // no mug on the desk: left out
  const {film} = lab('coffee: sips'), none = {...film, props: [] as never[]}, p = ambientFor(none) as AmbientPlan;
  console.log(`  no mug on the desk: coffee ${p.coffee ? 'PLANNED' : 'left out'}`);
}
