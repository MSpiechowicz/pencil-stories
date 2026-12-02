// Ambient life on the desk (pure, no React), ported from the approved mockup
// (scripts/mockups/template.html, buildAmbient): faint movement round the book so a held frame is
// never frozen. Steam from the mug, pencil shavings that drop from the desk pencil's tip and pile up,
// light through a window with rain or snow on the glass and lightning, a burning tea light that becomes the
// mood light's source, a moth that crosses once round its flame, and the hands of a watch lying on
// the desk, keeping the story's time (watch.ts), a phone that lights up on a story beat (phone.ts),
// and a beam of light from a window with dust motes in the light (dust.ts), and the lit bulbs of a
// string of fairy lights on the desk (xmas.ts): lights, so drawn over the mood light, each bulb on its
// own slow rhythm.
// - Every effect follows its object: the steam rises from wherever the mug lies on this desk, the
//   shavings fall from wherever the desk pencil's tip is, the flame burns in the tea light, all
//   read from the same layout the desk is drawn from (theme.ts deskLayout). An effect whose object
//   is not on the desk is left out.
// - Everything is a pure function of the frame and seeds; nothing switches in one frame (levels
//   ease, curls fade in at the tip, the moth flies in from outside the picture); every eased move
//   starts and ends at rest. Lightning is the one fast thing, and it still rises over three frames.
// - Shadows fall the scene's way (the light's `turn`, desk.ts shadowAt).
// - Off unless a film or a step sets `ambient`, or a watch or fairy lights lie on the desk (their hands
//   and bulbs have to be drawn): without them nothing here runs and the film renders exactly as before.
// Book units as Book.tsx: the spine at x = 0, the pages y = 0..1300, the cover's edge 1056 out.
import {shadowAt, shaving} from './desk';
import {lightAt, mixLight, type LightAt} from './mood';
import {PICTURE, pencilTip, type Placed} from './props';
import {deskLayout, type SceneSettings} from './theme';
import type {Schedule} from './timeline';
import {minutesOf, watchHands, type WatchOnDesk} from './watch';
import {PHONE_C, PHONE_IDS, PHONE_TINT, beatAt, beatFrames, lightIn, litScreen, type PhoneBeat, type PhoneMessage} from './phone';
import {drawSpotLit, type PropId} from './props';
import {LIGHTS, XMAS_LIVE_DEFS, fairyLit, fairySwitch, type FairyBulbs} from './xmas';
import {BEAM, DUST_DEFS, beamGeom, beamSVG, dustSVG, makeMotes, type Beam, type BeamGeom, type Dust, type Mote} from './dust';
import {SNOW_DEFS, ridgeTrack, snowAmountOf, snowPlan, snowSVG, type Snow, type SnowPlan} from './snow';

/* ---------------- settings ---------------- */

/** when something happens: on story marks (a drawn item's `mark`, as the item starts), or `count`
 *  times spread over the film (or over the step it is set on) from a `seed` */
export type Moments = {marks?: string[]; count?: number; seed?: number};
export type WindowShape = 'four panes' | 'six panes' | 'arched' | 'round' | 'blinds';
export type WindowPreset = 'top left' | 'top' | 'top center' | 'top right' | 'left' | 'center' | 'right' | 'bottom left' | 'bottom' | 'bottom right' | 'wide';
/** where the window's light falls: its top-left corner (book units), turned `angle` degrees,
 *  slanted `skew` degrees, scaled `size` (1: about 1340 x 1140 units of light); `mirror`: the whole
 *  window (and its rain) flipped across the middle of the picture, so the light comes from the right */
export type WindowPlace = {x: number; y: number; angle?: number; size?: number; skew?: number; mirror?: boolean};
export type RainName = 'light' | 'medium' | 'heavy';
export type {Snow, SnowAmountName, SnowSize, SnowWind} from './snow';

export type Ambient = {
  /** frames a level change on a step takes (at least 24; the tea light's, at least 150). Default 60. */
  fade?: number;
  /** steam from the mug: its strength (true = 1, the mockup's look; 0 = off). Off unless set. */
  steam?: boolean | number;
  /** pencil shavings dropping from the desk pencil's tip, one curl each time, staying where they
   *  land: `count` curls (default 6) spread over the film (or the step) from `seed` (default 1), or
   *  one on each of `marks`; they land within `radius` of the tip (default 230), clear of the book,
   *  of every other object and of the picture's edge. Off unless set. */
  shavings?: Moments & {radius?: number};
  /** light through a window thrown across the desk and the book. `at`: a preset (default 'top
   *  left') or your own place; `shape` (default 'four panes'); `strength` (default 0.16); `color`
   *  (default: the mood's glow, paled); `rain` on the glass, as soft shadows inside the panes
   *  (true or 'light' = 0.34, 'medium' 0.6, 'heavy' 1; off unless set); `seed`: how the drops lie
   *  and run (default 23). `weather`: 'rain' (default) or 'snow': flakes fall past the glass as
   *  soft shadows inside the panes (far ones tiny specks, nearer ones six-armed crystals turning as
   *  they fall), the window's light cooler and a little brighter, and `rain` is not drawn; `snow`
   *  sets them (see snow.ts Snow: amount, wind, size, settle, seed). The settled ridge on each
   *  pane's lower edge builds with the time snow has fallen, over the film, and holds when the snow
   *  stops. Place, shape, weather, seed and the snow's wind, size, settle and seed are film-wide
   *  (the first given); a step may change `strength`, `rain`, `color` and the snow's `amount`. */
  window?: {at?: WindowPreset | WindowPlace; shape?: WindowShape; strength?: number; color?: string; rain?: boolean | number | RainName; seed?: number;
    weather?: 'rain' | 'snow'; snow?: Snow};
  /** lightning (needs a window): a bright flash with a weaker second flicker, on `marks` or `count`
   *  strikes (default 2) from `seed` (default 1); `strength` (default 1) */
  storm?: Moments & {strength?: number};
  /** the tea light burns (true = 1; 0 = out): its flame wavers, it becomes the mood light's
   *  source (the pool of light and every shadow come from where it stands) and fine grain over the
   *  frame keeps its long dark fall-off from banding. Needs the 'candle' object on the desk
   *  (propsOn / props); off unless set. */
  candle?: boolean | number;
  /** a moth flies in from outside the picture, circles the burning tea light once and leaves past
   *  the far edge, its shadow under it: on `marks` or `count` times (default 1) from `seed`
   *  (default 1), each flight `frames` long (default 300); flights never overlap */
  moth?: Moments & {frames?: number};
  /** the watch on the desk (the 'watch' or 'pocket-watch' object; its dial and strap are
   *  propOptions.watch). On the film: `time`, what it shows as the film begins ('HH:MM' or
   *  'HH:MM:SS', default '21:40'), and `seconds`: the second hand ticks once a second ('tick', the
   *  default), sweeps ('sweep') or is left off ('off'). On a step: `time`, the story's new time, to
   *  which the hands swing forward as the step begins, easing in and out over `jump` frames
   *  (default 48), always forwards (an earlier time is the next day round the dial). Between marks
   *  the hands keep real time. */
  watch?: {time?: string; seconds?: 'tick' | 'sweep' | 'off'; jump?: number};
  /** the phone on the desk (the office's 'phone' or the teen's 'phone-teen') lights up: on `marks`
   *  or `count` times (default 1) from `seed`, over the film or the step it is set on. It buzzes
   *  twice (`buzz`, default true), its screen wakes with a `message` sliding in ('message', the
   *  default; 'missed call'; 'reminder'), stays lit `lit` frames (default 96), dims and goes dark.
   *  The lit screen throws a pool of its light round the phone (`glow`, default 0.35; 0 = none);
   *  its lock screen shows the story's time (the watch's, see `watch`) unless `clock` is false.
   *  Beats never overlap. Without it the phone's screen is asleep (black glass). */
  phone?: Moments & {message?: PhoneMessage; buzz?: boolean; glow?: number; lit?: number; clock?: boolean};
  /** a beam of light through the air from a window, across the desk and the book: `from` ('top
   *  left', the default; 'left'; 'top'; 'top right', where the slant mirrors), `angle` (degrees,
   *  default 34), `width` (default 560), `strength` (default 0.5; 0 = off), `color` (default dawn's
   *  '#ffe7bf'). Place, angle, width and colour are film-wide (the first given); a step may change
   *  `strength` (on or off), easing over `fade`. */
  beam?: Beam;
  /** dust motes in the light: seen only where light falls, in the beam while it is on (it has
   *  priority), otherwise in the mood light's pool, moving with it. `count` (default 60), `size`
   *  (default 1), `drift` ('still', 'slow' the default, 'draught'), `near` (a few out-of-focus ones
   *  near the camera, default true), `seed` (default 3), `strength` (default 1; 0 = off). A step may
   *  change `strength`, easing over `fade`. */
  dust?: Dust;
  /** the fairy lights on the desk (the 'fairy-lights' object; their bulb colours are
   *  propOptions['fairy-lights'], which also gives `on` and `twinkle` as the film begins, default
   *  both true): `on`, the bulbs lit (the pack's switch slides with them) or dark, and `twinkle`,
   *  each bulb swelling and dimming on its own slow rhythm or all steady. On a step, the new state
   *  from its start, easing over `fade` (default 24 frames, at least 24); over the film's own, so a
   *  film may start them dark and a step switch them on. */
  lights?: {on?: boolean; twinkle?: boolean};
};

const LEVEL = {fade: 60, window: 0.16, rain: {light: 0.34, medium: 0.6, heavy: 1} as Record<RainName, number>};
const MIN_FADE = 24;
const CANDLE_FADE = 150; // frames, at least, for the tea light catching or going out
const WATCH = {time: '21:40', jump: 48};
const WATCH_IDS = ['watch', 'pocket-watch'];
const LIGHTS_ID = 'fairy-lights';
const LIGHTS_FADE = 24; // frames the fairy lights take to come on, go out or start twinkling
/** the window presets (the mockup's four) */
export const WINDOWS: Record<WindowPreset, Required<WindowPlace>> = {
  'top left': {x: -1180, y: -560, angle: 20, skew: -14, size: 1, mirror: false},
  left: {x: -1640, y: 150, angle: 6, skew: -10, size: 0.95, mirror: false},
  top: {x: -360, y: -800, angle: 34, skew: -18, size: 1, mirror: false},
  // straight above the middle of the desk, level: its light over the top half
  'top center': {x: -670, y: -760, angle: 0, skew: 0, size: 1, mirror: false},
  // the light square in the middle of the desk (the window straight overhead)
  center: {x: -670, y: 90, angle: 0, skew: 0, size: 1, mirror: false},
  // from below: the light falls over the bottom of the desk
  'bottom left': {x: -1640, y: 760, angle: -6, skew: 10, size: 0.95, mirror: false},
  bottom: {x: -670, y: 820, angle: 0, skew: 8, size: 1, mirror: false},
  'bottom right': {x: -1640, y: 760, angle: -6, skew: 10, size: 0.95, mirror: true},
  // the left-hand ones, mirrored: the light comes in from the right
  'top right': {x: -1180, y: -560, angle: 20, skew: -14, size: 1, mirror: true},
  right: {x: -1640, y: 150, angle: 6, skew: -10, size: 0.95, mirror: true},
  wide: {x: -1330, y: -660, angle: 18, skew: -14, size: 1.5, mirror: false},
};
const FALL = 40; // frames a shaving takes to fall
const COVER = 1056 + 16; // nothing lies nearer the spine than this

/* ---------------- small helpers ---------------- */

const f4 = (v: number) => v.toFixed(4);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => { const c = clamp(t, 0, 1); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; };
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a), 0, 1);
/** 0 at both ends with zero slope, 1 in the middle: the envelope of every wobble */
const bell = (k: number) => Math.sin(Math.PI * clamp(k, 0, 1)) ** 2;
const seeded = (s: number) => { let v = (Math.abs(Math.round(s)) % 2147483646) + 1; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
const num = (v: boolean | number | undefined, on = 1) => (v === true ? on : v === false || v === undefined ? 0 : v);
const rainOf = (v: boolean | number | RainName | undefined) => (typeof v === 'string' ? LEVEL.rain[v] : num(v, LEVEL.rain.light));
const hex = (c: string) => (c.startsWith('rgb') ? c.slice(4, -1).split(',').map(Number) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
/** how dark a mood's edge colour is (0 white .. 1 black) */
const darkness = (c: string) => { const [r, g, b] = hex(c); return 1 - (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
const rgb = (c: number[]) => `rgb(${c.map((v) => v.toFixed(2)).join(',')})`;

/* ---------------- the plan: what happens when, worked out once per film ---------------- */

type Curl = {x: number; y: number; r: number; rot: number; span: number; t0: number; wind: number; lift: number; sway: number; beats: number; ph: number; spin: number};
type Flight = {start: number; frames: number; side: 1 | -1};
type Strike = {f: number; k: number};
export type AmbientPlan = {
  /** per frame: steam, window light, rain, the tea light's burn */
  steam: number[]; win: number[]; rain: number[]; burn: number[]; winColor: (string | null)[];
  mug: {x: number; y: number} | null; tip: {x: number; y: number} | null; candle: {x: number; y: number} | null;
  curls: Curl[]; strikes: Strike[]; flights: Flight[];
  window: {place: Required<WindowPlace>; shape: WindowShape; seed: number} | null;
  /** snow instead of rain (only when the window's weather is snow): per frame, how much is falling
   *  and how deep the settled snow lies (0..1), and the flakes and panes' edges */
  snow?: {amount: number[]; ridge: number[]; plan: SnowPlan};
  /** the watches on the desk, and the story's time: minutes past midnight at frame 0, and each
   *  swing forward (from frame `a`, over `frames`, by `by` minutes) */
  watches: WatchOnDesk[]; time: {start: number; jumps: {a: number; frames: number; by: number}[]};
  /** the fairy lights on the desk (where each lies, as the phones') and, per frame, how far they are
   *  on (0..1) and how much they twinkle (0..1) */
  lights: {x: number; y: number; rot: number; scale: number; bulbs: FairyBulbs}[]; lightsOn: number[]; twinkle: number[];
  /** the phones on the desk (each where it lies, by its middle as props.ts lays it, and its drawing's
   *  origin) and their beats; a phone with beats is drawn every frame (it buzzes) */
  phones: {id: string; mid: {x: number; y: number}; x: number; y: number; rot: number; scale: number}[]; beats: PhoneBeat[];
  /** per frame: the beam's strength and how far it is on (0..1), the dust's strength; the beam's
   *  place, the dust's settings and its specks */
  beamK: number[]; beamOn: number[]; dustK: number[]; beam: BeamGeom | null; dust: {set: Dust; motes: Mote[]} | null;
};
type FilmLike = SceneSettings & {S: Schedule; total: number; ambient?: Ambient};
/** is an object that is drawn every frame asked for on this desk: a watch (its hands), fairy lights
 *  (their bulbs)? (neither is ever dealt by a shuffle: only by name) */
const liveAsked = (film: FilmLike) => {
  const off = film.propsOff ?? [];
  const ids = [...(film.props ?? []).map((p) => (typeof p === 'string' ? p : p.id)), ...(film.propsOn ?? [])];
  return ids.some((id) => (WATCH_IDS.includes(id) || id === LIGHTS_ID) && !off.includes(id));
};

/** the frames a story mark starts on (every item carrying it, on any page) */
const markFrames = (S: Schedule, marks: string[]) => {
  const out: number[] = [];
  for (const sp of Object.values(S.pages)) for (const side of [sp.left, sp.right]) for (const sl of side) if (sl.item.mark && marks.includes(sl.item.mark)) out.push(sl.start);
  return out.sort((a, b) => a - b);
};
/** when: on marks (between a and `end`), or `count` moments spread evenly (each somewhere in its
 *  own share) over a..b */
const momentsOf = (S: Schedule, m: Moments, a: number, b: number, count: number, salt: number, end = b) => {
  if (m.marks?.length) return markFrames(S, m.marks).filter((f) => f >= a && f <= end);
  const n = m.count ?? count;
  const rnd = seeded((m.seed ?? 1) * 7919 + salt);
  if (b <= a || n <= 0) return [];
  return Array.from({length: n}, (_, i) => Math.round(a + ((b - a) * (i + 0.15 + 0.7 * rnd())) / n));
};

/** is a point (with a margin) inside an object's turned extent? */
const inside = (o: Placed, x: number, y: number, m: number) => {
  const a = (-o.rot * Math.PI) / 180, dx = x - o.x, dy = y - o.y;
  const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  return lx > o.box[0] - m && lx < o.box[2] + m && ly > o.box[1] - m && ly < o.box[3] + m;
};

/** a level track: the film's value from frame 0, each step's change easing from wherever it is */
const levelTrack = (total: number, base: number, changes: {a: number; to: number; fade: number}[]) => {
  const out: number[] = [];
  for (let f = 0; f < total; f++) {
    let v = base;
    for (const c of changes) if (f > c.a) v = lerp(v, c.to, ease((f - c.a) / c.fade));
    out.push(v);
  }
  return out;
};

export const ambientPlan = (film: FilmLike): AmbientPlan | null => {
  const {S, total} = film;
  const A = film.ambient;
  const steps = S.ambients ?? [];
  if (!A && !steps.length && !liveAsked(film)) return null;
  const F = A ?? {};
  const {walnut, objects} = deskLayout(film);
  const find = (id: string) => objects.find((o) => o.id === id) ?? null;
  const mugO = find('mug'), pencilO = find('pencil'), candleO = find('candle');
  const fadeOf = (x?: Ambient) => Math.max(MIN_FADE, x?.fade ?? F.fade ?? LEVEL.fade);

  // levels
  const track = (base: number, pick: (x: Ambient) => number | undefined, least = 0) =>
    levelTrack(total, base, steps.flatMap((s) => { const to = pick(s.ambient); return to === undefined ? [] : [{a: s.start, to, fade: Math.max(least, fadeOf(s.ambient))}]; }));
  const winSet = F.window ?? steps.find((s) => s.ambient.window)?.ambient.window;
  const steam = track(num(F.steam), (x) => (x.steam === undefined ? undefined : num(x.steam)));
  const win = track(F.window ? (F.window.strength ?? LEVEL.window) : 0, (x) => (x.window ? (x.window.strength ?? LEVEL.window) : undefined));
  const rain = track(F.window ? rainOf(F.window.rain) : 0, (x) => (x.window && x.window.rain !== undefined ? rainOf(x.window.rain) : undefined));
  // the tea light takes the light over (or hands it back) slowly: its place may be far from the
  // light's, and the whole pool moves across the desk
  const burn = track(num(F.candle), (x) => (x.candle === undefined ? undefined : num(x.candle)), CANDLE_FADE);
  // a colour given on a step holds from its start (no fade: the colour is mixed as the light is)
  const winColor: (string | null)[] = [];
  for (let f = 0; f < total; f++) {
    let c = F.window?.color ?? null;
    for (const s of steps) if (s.start <= f && s.ambient.window?.color) c = s.ambient.window.color;
    winColor.push(c);
  }

  // the desk pencil's tip, and where its shavings land: round the tip, clear of the book, of the
  // picture's edge, of every other object (the old pile of shavings excepted) and of each other
  const tip = pencilO ? pencilTip(pencilO, walnut) : null;
  const curls: Curl[] = [];
  const shavingSets = [...(F.shavings ? [{m: F.shavings, a: 30, b: S.end - FALL, end: total}] : []),
    ...steps.filter((s) => s.ambient.shavings).map((s) => ({m: s.ambient.shavings!, a: s.start, b: s.end - FALL, end: s.end}))];
  if (tip) {
    const obstacles = objects.filter((o) => o.id !== 'shavings' && o.id !== 'stickers' && o.id !== 'drawing');
    shavingSets.forEach(({m, a, b, end}, si) => {
      const rnd = seeded((m.seed ?? 1) * 104729 + si * 31 + 5);
      const R = m.radius ?? 230;
      for (const t0 of momentsOf(S, m, a, b, 6, 11 + si, end)) {
        const r = 24 + rnd() * 16, sway = 30 + rnd() * 50;
        let spot: [number, number] | null = null;
        for (let tries = 0; tries < 80 && !spot; tries++) {
          const ang = rnd() * 6.283, d = 60 + rnd() * (R - 60);
          const x = tip.x + Math.cos(ang) * d, y = tip.y + Math.sin(ang) * d;
          const m2 = r * 1.15;
          if (Math.abs(x) < COVER + m2 || x < PICTURE.x0 + m2 || x > PICTURE.x1 - m2 || y < PICTURE.y0 + m2 || y > PICTURE.y1 - m2) continue;
          if (obstacles.some((o) => inside(o, x, y, r * 0.5))) continue;
          if (curls.some((c) => Math.hypot(c.x - x, c.y - y) < 0.7 * (c.r + r))) continue;
          spot = [x, y];
        }
        const pick = {rot: rnd() * 360, span: 200 + rnd() * 60, wind: (rnd() < 0.5 ? -1 : 1) * (120 + rnd() * 220), lift: -60 - rnd() * 160, beats: 1.5 + rnd() * 2, ph: rnd() * 6.28, spin: (rnd() < 0.5 ? -1 : 1) * (120 + rnd() * 240)};
        if (!spot) continue;
        // the draught may carry a curl sideways, but never over the book: its path's bend (and the
        // sway on top of it) stays outside the cover's edge
        const side = Math.sign(tip.x) || 1;
        const mx = (tip.x + spot[0]) / 2 + pick.wind;
        // (nor past the picture's edge, as far as the strip beside the book allows)
        const near = COVER + sway + r * 1.3, far = Math.max(near, PICTURE.x1 - sway - r * 1.3);
        const wind = side * clamp(side * mx, near, far) - (tip.x + spot[0]) / 2;
        const my = (tip.y + spot[1]) / 2 + pick.lift;
        const lift = Math.max(my, PICTURE.y0 + r * 1.5) - (tip.y + spot[1]) / 2;
        curls.push({x: spot[0], y: spot[1], r, sway, t0, ...pick, wind, lift});
      }
    });
    curls.sort((p, q) => p.t0 - q.t0);
  }

  // lightning: each strike a flash and a weaker second flicker a few frames later
  const strikes: Strike[] = [];
  const stormSets = [...(F.storm ? [{m: F.storm, a: 30, b: total - 30}] : []), ...steps.filter((s) => s.ambient.storm).map((s) => ({m: s.ambient.storm!, a: s.start, b: s.end}))];
  stormSets.forEach(({m, a, b}, si) => {
    const rnd = seeded((m.seed ?? 1) * 15485863 + si);
    for (const f of momentsOf(S, m, a, b, 2, 101 + si)) {
      const k = (m.strength ?? 1) * (0.8 + 0.2 * rnd());
      strikes.push({f, k}, {f: f + 5 + Math.round(rnd() * 4), k: k * (0.4 + 0.2 * rnd())});
    }
  });

  // the moth: never two at once
  const flights: Flight[] = [];
  const mothSets = [...(F.moth ? [{m: F.moth, a: 0, b: total}] : []), ...steps.filter((s) => s.ambient.moth).map((s) => ({m: s.ambient.moth!, a: s.start, b: s.end}))];
  if (candleO) mothSets.forEach(({m, a, b}, si) => {
    const frames = Math.max(90, m.frames ?? 300);
    for (const start of momentsOf(S, m, a, Math.max(a, b - frames), 1, 211 + si, b)) {
      if (flights.some((q) => start < q.start + q.frames && q.start < start + frames)) continue;
      // it needs the flame burning while it circles
      if ((burn[Math.min(total - 1, start + Math.round(frames / 2))] ?? 0) < 0.5) continue;
      flights.push({start, frames, side: candleO.x < 0 ? 1 : -1});
    }
  });

  // the watch: the story's time from the film's start, each step's time a swing forward from
  // wherever the hands are then (real time keeps running: a minute every 1800 frames)
  const watches: WatchOnDesk[] = objects.filter((o) => WATCH_IDS.includes(o.id)).map((o) => ({
    x: o.x, y: o.y, rot: o.rot, scale: o.scale ?? 1, pocket: o.id === 'pocket-watch', dial: film.propOptions?.watch?.dial ?? 'cream',
    seconds: F.watch?.seconds ?? 'tick'}));
  const start = minutesOf(F.watch?.time ?? WATCH.time);
  const jumps: AmbientPlan['time']['jumps'] = [];
  for (const st of steps) {
    const w = st.ambient.watch;
    if (!w?.time) continue;
    const frames = Math.max(12, w.jump ?? F.watch?.jump ?? WATCH.jump);
    const now = start + st.start / 1800 + jumps.reduce((v, j) => v + j.by, 0);
    const by = (((minutesOf(w.time) - now) % 720) + 720) % 720;
    if (by > 0.5) jumps.push({a: st.start, frames, by});
  }

  // the fairy lights: on and twinkling as the film begins (propOptions, or `lights` on the film), each
  // step's change easing from wherever they are
  const lightOpt = film.propOptions?.['fairy-lights'];
  const lightTrack = (base: boolean, pick: (x: Ambient) => boolean | undefined) =>
    levelTrack(total, base ? 1 : 0, steps.flatMap((s) => { const to = pick(s.ambient); return to === undefined ? [] : [{a: s.start, to: to ? 1 : 0, fade: Math.max(MIN_FADE, s.ambient.fade ?? F.fade ?? LIGHTS_FADE)}]; }));
  const lights = objects.filter((o) => o.id === LIGHTS_ID).map((o) => ({x: o.x, y: o.y, rot: o.rot, scale: o.scale ?? 1, bulbs: lightOpt?.bulbs ?? LIGHTS.bulbs}));
  const lightsOn = lights.length ? lightTrack(F.lights?.on ?? lightOpt?.on ?? LIGHTS.on, (x) => x.lights?.on) : [];
  const twinkle = lights.length ? lightTrack(F.lights?.twinkle ?? lightOpt?.twinkle ?? LIGHTS.twinkle, (x) => x.lights?.twinkle) : [];

  // the phone: its beats, film-wide and each step's own, never two at once
  const phones = objects.filter((o) => PHONE_IDS.includes(o.id)).map((o) => {
    const a = (o.rot * Math.PI) / 180, k = o.scale ?? 1, cx = PHONE_C[0] * k, cy = PHONE_C[1] * k;
    return {id: o.id, mid: {x: o.x + cx * Math.cos(a) - cy * Math.sin(a), y: o.y + cx * Math.sin(a) + cy * Math.cos(a)}, x: o.x, y: o.y, rot: o.rot, scale: k};
  });
  const beats: PhoneBeat[] = [];
  const phoneSets = [...(F.phone ? [{m: F.phone, a: 30, b: total - 30}] : []), ...steps.filter((s) => s.ambient.phone).map((s) => ({m: s.ambient.phone!, a: s.start, b: s.end}))];
  if (phones.length) phoneSets.forEach(({m, a, b}, si) => {
    const beat = {message: m.message ?? 'message', buzz: m.buzz ?? true, glow: m.glow ?? 0.35, lit: Math.max(30, m.lit ?? 96), clock: m.clock ?? true} as const;
    for (const f of momentsOf(S, m, a, Math.max(a, b - 60), 1, 307 + si, b)) {
      const nb = {f, ...beat};
      if (beats.some((q) => f < q.f + beatFrames(q) && q.f < f + beatFrames(nb))) continue;
      beats.push(nb);
    }
  });
  beats.sort((p, q) => p.f - q.f);

  // the beam and the dust: levels film-wide and as steps change them; the beam's place and the
  // dust's settings film-wide (the first given)
  const beamSet = F.beam ?? steps.find((s) => s.ambient.beam)?.ambient.beam;
  const beamStrength = (x: Beam) => x.strength ?? BEAM.strength;
  const beamK = track(F.beam ? beamStrength(F.beam) : 0, (x) => (x.beam ? beamStrength(x.beam) : undefined));
  const beamOn = track(F.beam && beamStrength(F.beam) > 0 ? 1 : 0, (x) => (x.beam ? (beamStrength(x.beam) > 0 ? 1 : 0) : undefined));
  const dustSet = F.dust ?? steps.find((s) => s.ambient.dust)?.ambient.dust;
  const dustK = track(F.dust ? (F.dust.strength ?? 1) : 0, (x) => (x.dust ? (x.dust.strength ?? 1) : undefined));

  // the window's weather is film-wide (the first given): snow takes the rain's place
  const windows = [F.window, ...steps.map((s) => s.ambient.window)];
  const snowOf = <K extends keyof Snow>(k: K) => windows.map((w) => w?.snow?.[k]).find((v) => v !== undefined);
  const snowing = windows.find((w) => w?.weather)?.weather === 'snow';
  const snowAmount = snowing ? track(F.window ? snowAmountOf(F.window.snow?.amount) : 0, (x) => (x.window?.snow?.amount === undefined ? undefined : snowAmountOf(x.window.snow.amount))) : [];

  const place = winSet ? (typeof winSet.at === 'object' ? {angle: 0, size: 1, skew: -14, mirror: false, ...winSet.at} : WINDOWS[winSet.at ?? 'top left']) : null;
  return {
    steam, win, rain, burn, winColor,
    mug: mugO ? {x: mugO.x, y: mugO.y} : null, tip, candle: candleO ? {x: candleO.x, y: candleO.y} : null,
    curls, strikes, flights,
    window: place && winSet ? {place, shape: winSet.shape ?? 'four panes', seed: winSet.seed ?? 23} : null,
    ...(place && winSet && snowing ? {snow: {amount: snowAmount, ridge: ridgeTrack(snowAmount, snowOf('settle') ?? true),
      plan: snowPlan(SHAPES[winSet.shape ?? 'four panes'], {wind: snowOf('wind'), size: snowOf('size'), settle: snowOf('settle'), seed: snowOf('seed')})}} : {}),
    watches, time: {start, jumps}, lights, lightsOn, twinkle, phones, beats,
    beamK, beamOn, dustK, beam: beamSet ? beamGeom(beamSet) : null, dust: dustSet ? {set: dustSet, motes: makeMotes(dustSet)} : null,
  };
};

const PLANS = new WeakMap<Schedule, Map<string, AmbientPlan | null>>();
/** ambientPlan, worked out once per schedule and settings */
export const ambientFor = (film: FilmLike): AmbientPlan | null => {
  if (!film.ambient && !film.S.ambients?.length && !liveAsked(film)) return null;
  if (!PLANS.has(film.S)) PLANS.set(film.S, new Map());
  const m = PLANS.get(film.S)!;
  const key = JSON.stringify([film.total, film.ambient, film.desk, film.props, film.propSeed, film.propsOn, film.propsOff, film.propOptions, film.tall, film.tallObjects, film.surface, film.place]);
  if (!m.has(key)) m.set(key, ambientPlan(film));
  return m.get(key)!;
};

/* ---------------- per frame ---------------- */

const at = (a: number[], f: number) => a[clamp(f, 0, a.length - 1)] ?? 0;
/** the flame's waver, -1..1: three slow sines, so it never jumps */
const waver = (u: number) => 0.5 * Math.sin(u * 9.1) + 0.3 * Math.sin(u * 14.7 + 1) + 0.2 * Math.sin(u * 23.3 + 2);
/** the tea light's own light: a warm pool from where it stands, the rest of the desk falling dark */
const CANDLE_LOOK = {r: 2300, c0: '#ffe4b4', c1: '#4a3a36', g: '#ffb45e', ga: 0.2, d: 0.1};
const candleLights = new Map<string, LightAt>();

/**
 * The light this frame with the tea light burning: the film's light (or plain day) handed over to
 * the candle's as it catches, and back as it goes out. Its waver shows as the glow brightening and
 * dimming; the pool keeps its size, so its fall-off never moves across the page.
 */
export const ambientLight = (p: AmbientPlan, frame: number, light: LightAt | null): LightAt | null => {
  const b = p.candle ? at(p.burn, frame) : 0;
  if (b <= 0) return light;
  const key = `${p.candle!.x}|${p.candle!.y}`;
  if (!candleLights.has(key)) candleLights.set(key, lightAt({mood: CANDLE_LOOK, from: {x: p.candle!.x, y: p.candle!.y}, angle: 'auto'}));
  const c = candleLights.get(key)!;
  const w = waver(frame / 30);
  return mixLight(light ?? lightAt({}), {...c, ga: c.ga + 0.04 * w}, Math.min(1, b));
};

/** filters of the ambient layers (defined once: the book is drawn once per frame) */
export const AMBIENT_DEFS = DUST_DEFS + XMAS_LIVE_DEFS + SNOW_DEFS + `
  <filter id="amb-steam" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="amb-win" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>
  <filter id="amb-halo" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="12"/></filter>
  <filter id="amb-phone" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="60"/></filter>
  <filter id="amb-hand" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".6"/></filter>
  <filter id="amb-drop" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.6"/></filter>
  <filter id="amb-cast" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer></filter>
  <filter id="amb-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="4" result="n"/>
    <feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.12 0 0 0 -0.06" result="l"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.12 0 0 0 0.06" result="d"/>
    <feMerge><feMergeNode in="l"/><feMergeNode in="d"/></feMerge></filter>`;

/** a curl in the air or at rest: k 0 at the pencil's tip, 1 where it lies. It falls like a leaf:
 *  carried off to one side and back by the draught, swaying, turning over, a little bigger while
 *  in the air; its shadow parts from it as it falls and joins it as it lands. */
const curlAt = (c: Curl, tip: {x: number; y: number}, k: number, turn: number) => {
  const e = ease(k), air = 1 - e, env = bell(k);
  const mx = (tip.x + c.x) / 2 + c.wind, my = (tip.y + c.y) / 2 + c.lift;
  const x = air * air * tip.x + 2 * e * air * mx + e * e * c.x + c.sway * Math.sin(c.ph + k * 6.283 * c.beats) * env;
  const y = air * air * tip.y + 2 * e * air * my + e * e * c.y;
  const rot = c.spin * air + 16 * Math.sin(c.ph + k * 9) * env;
  const sc = 1 + 0.22 * env;
  const pose = `rotate(${f4(rot)} ${f4(c.x)} ${f4(c.y)}) translate(${f4(c.x)} ${f4(c.y)}) scale(${f4(sc)}) translate(${f4(-c.x)} ${f4(-c.y)})`;
  const body = shaving(c.x, c.y, c.r, c.rot, c.span, false);
  const [sx, sy] = shadowAt(5 + 30 * env, 8 + 46 * env, turn);
  const op = seg(k, 0, 0.2);
  // the shadow's blur works over an unseen frame round the whole fall, the same every frame (see
  // the steam)
  const xs = [tip.x, c.x, mx], ys = [tip.y, c.y, my], m = c.sway + c.r * 1.6 + 60;
  const fr = `<rect x="${f4(Math.min(...xs) - m)}" y="${f4(Math.min(...ys) - m)}" width="${f4(Math.max(...xs) - Math.min(...xs) + 2 * m)}" height="${f4(Math.max(...ys) - Math.min(...ys) + 2 * m)}" fill="none"/>`;
  return `<g opacity="${f4(op)}"><g filter="url(#amb-cast)" opacity="${f4(1 - 0.5 * env)}">${fr}<g transform="translate(${f4(x - c.x + sx)} ${f4(y - c.y + sy)}) ${pose}">${body}</g></g>` +
    `<g transform="translate(${f4(x - c.x)} ${f4(y - c.y)}) ${pose}">${body}</g></g>`;
};

/** the story's time at a frame: minutes past midnight (real time running, each swing eased in) */
export const watchTime = (p: AmbientPlan, frame: number) =>
  p.time.start + frame / 1800 + p.time.jumps.reduce((v, j) => v + j.by * ease((frame - j.a) / j.frames), 0);

/** the beat under way at a frame (or null) */
const beatNow = (p: AmbientPlan, frame: number) => p.beats.find((b) => frame >= b.f && frame < b.f + beatFrames(b)) ?? null;
/** the story's time as a lock screen shows it */
const clockAt = (p: AmbientPlan, frame: number) => { const m = Math.floor(watchTime(p, frame)) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

/** where an object lies on the desk: its drawing's origin, turned and sized */
const placeOf = (o: {x: number; y: number; rot: number; scale: number}) => `translate(${f4(o.x)} ${f4(o.y)}) rotate(${f4(o.rot)})${o.scale !== 1 ? ` scale(${f4(o.scale)})` : ''}`;

/** on the desk, under the pages: the shavings, the tea light's flame, the watch's hands, the fairy
 *  lights' switch and a phone that has beats (drawn here every frame, left out of the desk drawing:
 *  it buzzes) */
export const ambientDesk = (p: AmbientPlan, frame: number, turn: number, options: Parameters<typeof drawSpotLit>[1] = {}): string => {
  let s = '';
  if (p.beats.length) {
    const b = beatNow(p, frame), shake = b ? beatAt(b, frame).shake : 0;
    for (const ph of p.phones) {
      const r = (ph.rot * Math.PI) / 180;
      s += drawSpotLit({id: ph.id as PropId, x: ph.mid.x - Math.sin(r) * shake, y: ph.mid.y + Math.cos(r) * shake, rot: ph.rot, ...(ph.scale !== 1 ? {scale: ph.scale} : {})}, options, turn);
    }
  }
  if (p.watches.length) {
    const mins = watchTime(p, frame), secs = (p.time.start % 1) * 60 + frame / 30;
    for (const w of p.watches) s += watchHands(w, mins, secs, turn);
  }
  // the pack's switch slides between OFF and ON with the lights
  for (const l of p.lights) s += `<g transform="${placeOf(l)}">${fairySwitch(l.bulbs, clamp(at(p.lightsOn, frame), 0, 1))}</g>`;
  if (p.tip) for (const c of p.curls) {
    const k = (frame - c.t0) / FALL;
    if (k > 0) s += curlAt(c, p.tip, Math.min(1, k), turn);
  }
  const b = p.candle ? clamp(at(p.burn, frame), 0, 1) : 0;
  if (b > 0) {
    const u = frame / 30, w = waver(u), {x, y} = p.candle!;
    s += `<g transform="translate(${f4(x)} ${f4(y)})"><circle r="46" fill="#ffb347" opacity="${f4((0.5 + 0.12 * w) * b)}" filter="url(#amb-halo)"/>` +
      `<ellipse rx="10" ry="15" fill="#fff6d0" opacity="${f4(b)}" transform="translate(${f4(2.5 * w)} ${f4(1.5 * waver(u + 3))}) scale(${f4(1 + 0.08 * w)} ${f4(1 - 0.1 * w)})"/><circle r="3.5" fill="#3a2a1a"/></g>`;
  }
  return s;
};

/** the moth's way: from beyond one edge of any frame (x 2800 out: wider than the whole desk
 *  frame, the tall frames and every camera view), once round the flame, out beyond the other */
const mothAt = (C: {x: number; y: number}, s: number, q: number) => {
  const E = s * 2800;
  const P = [[E, C.y - 420], [E - s * 200, C.y - 380], [lerp(C.x, E, 0.6), C.y - 200], [lerp(C.x, E, 0.3), C.y - 70], [C.x + s * 430, C.y + 60], [C.x + s * 190, C.y - 30],
    [C.x + s * 30, C.y - 180], [C.x - s * 150, C.y - 40], [C.x - s * 20, C.y + 140], [C.x + s * 160, C.y + 40], [C.x + s * 60, C.y - 150], [C.x - s * 110, C.y - 250],
    [-s * 2600, C.y - 420], [-s * 2800, C.y - 460]];
  const f = clamp(q, 0, 1) * (P.length - 3), i = Math.min(P.length - 4, Math.floor(f)), t = f - i;
  // a smooth curve through the points (Catmull-Rom)
  const k = (j: number) => { const [a, b, c, d] = [P[i][j], P[i + 1][j], P[i + 2][j], P[i + 3][j]];
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
  return {x: k(0) + 16 * Math.sin(q * 70), y: k(1) + 12 * Math.sin(q * 53 + 1)};
};
/** the curve's parameter at each 1/400 of its length, so the moth flies at an even speed (the
 *  points are far apart on the way in and out, close together round the flame) */
const EVEN = new Map<string, number[]>();
const evenly = (C: {x: number; y: number}, s: number, q: number) => {
  const key = `${C.x}|${C.y}|${s}`;
  if (!EVEN.has(key)) {
    const N = 2000, len = [0];
    let prev = mothAt(C, s, 0);
    for (let i = 1; i <= N; i++) { const p = mothAt(C, s, i / N); len.push(len[i - 1] + Math.hypot(p.x - prev.x, p.y - prev.y)); prev = p; }
    const table: number[] = [];
    for (let k = 0, i = 0; k <= 400; k++) {
      const want = (len[N] * k) / 400;
      while (i < N && len[i + 1] < want) i++;
      table.push((i + (want - len[i]) / Math.max(1e-9, (len[i + 1] ?? len[i]) - len[i])) / N);
    }
    EVEN.set(key, table);
  }
  const t = EVEN.get(key)!, f = clamp(q, 0, 1) * 400, i = Math.min(399, Math.floor(f));
  return lerp(t[i], t[i + 1], f - i);
};
/** where the moth is at this frame (null when no flight is under way), for drawing and checks */
export const mothPos = (p: AmbientPlan, frame: number) => {
  const fl = p.flights.find((q) => frame >= q.start && frame <= q.start + q.frames);
  if (!fl || !p.candle) return null;
  const q = evenly(p.candle, fl.side, (frame - fl.start) / fl.frames);
  const P = mothAt(p.candle, fl.side, q), N = mothAt(p.candle, fl.side, Math.min(1, q + 0.004));
  return {...P, dir: (Math.atan2(N.y - P.y, N.x - P.x) * 180) / Math.PI + 90};
};

/** in the air, over the pages: the steam and the moth */
export const ambientAir = (p: AmbientPlan, frame: number, turn: number): string => {
  const u = frame / 30;
  let s = '';
  const st = p.mug ? at(p.steam, frame) : 0;
  if (st > 0) {
    // each wisp twice: its soft shadow on what lies beside the mug, and the pale wisp itself
    const rs = seeded(9);
    const [dx, dy] = shadowAt(34, 46, turn);
    let sh = '', wi = '';
    // it drifts in over the desk, away from the frame's edge the mug stands by
    const dir = p.mug!.x < 0 ? 1 : -1;
    for (let i = 0; i < 8; i++) {
      const x0 = p.mug!.x + dir * (30 + rs() * 90), sway = rs() * 6.28, sp = 0.8 + rs() * 0.4;
      const ph = (((u / 5.5) * sp + i / 8) % 1 + 1) % 1, a = Math.sin(Math.PI * ph) ** 1.5;
      const x = x0 + dir * 120 * ph + 26 * Math.sin(sway + ph * 5), y = p.mug!.y - 40 - 260 * ph, rx = 24 + 60 * ph, ry = 30 + 76 * ph;
      sh += `<ellipse cx="${f4(x + dx)}" cy="${f4(y + dy)}" rx="${f4(rx)}" ry="${f4(ry)}" fill="#3a2a1a" opacity="${f4(Math.min(1, 0.2 * a * st))}"/>`;
      wi += `<ellipse cx="${f4(x)}" cy="${f4(y)}" rx="${f4(rx)}" ry="${f4(ry)}" fill="#fff" opacity="${f4(Math.min(1, 0.5 * a * st))}"/>`;
    }
    // an unseen frame round where the wisps can go keeps the blur's region the same every frame
    // (a region that changes with its content makes the browser redraw the whole frame a shade
    // differently now and then: a flicker over the picture)
    const fr = `<rect x="${f4(p.mug!.x - 460)}" y="${f4(p.mug!.y - 520)}" width="920" height="720" fill="none"/>`;
    s += `<g filter="url(#amb-steam)">${fr}${sh}</g><g filter="url(#amb-steam)">${fr}${wi}</g>`;
  }
  const m = mothPos(p, frame);
  if (m) {
    // the wings beat: they narrow and widen about the body
    const flap = 0.5 + 0.5 * Math.abs(Math.sin(u * 23));
    const fore = 'M2 -6 C14 -26 40 -34 52 -24 C56 -16 50 -6 40 0 C28 6 12 6 2 2Z';
    const hind = 'M2 2 C14 4 30 8 36 18 C38 28 28 34 18 32 C10 28 4 18 2 8Z';
    // one side's wings: the forewing (darker band along its edge, a faint eyespot, two veins) over the hindwing
    const side = (sx: number) => `<g transform="scale(${f4(sx * flap)} 1)">
      <path d="${hind}" fill="#bfae8c" stroke="#7d6c50" stroke-width="1.4"/>
      <path d="M8 6 C20 10 30 16 32 24" fill="none" stroke="#8d7c5e" stroke-width="1" opacity=".6"/>
      <path d="${fore}" fill="#cdbb97" stroke="#7d6c50" stroke-width="1.4"/>
      <path d="M30 -24 C42 -30 52 -26 52 -24 C56 -16 50 -6 42 -1 C46 -9 46 -18 30 -24Z" fill="#8d7656" opacity=".55"/>
      <path d="M4 -4 C18 -14 32 -18 44 -16 M6 0 C20 -4 32 -4 42 -2" fill="none" stroke="#8d7c5e" stroke-width="1" opacity=".55"/>
      <circle cx="30" cy="-10" r="4.2" fill="#6e5b40" opacity=".55"/><circle cx="30" cy="-10" r="1.8" fill="#e9dcc0" opacity=".8"/></g>`;
    // the body: furry, in rings; feathered antennae
    const body = `<ellipse cx="0" cy="2" rx="6.5" ry="20" fill="#7a6649"/>
      <path d="M-5.5 -2 H5.5 M-6 6 H6 M-5.5 13 H5.5" stroke="#5c4b33" stroke-width="1.2" opacity=".7"/>
      <ellipse cx="-1.8" cy="-8" rx="2.2" ry="6" fill="#a89270" opacity=".6"/>
      <path d="M-3 -17 Q-10 -30 -18 -32 M3 -17 Q10 -30 18 -32" fill="none" stroke="#5c4b33" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M-6 -23 l-4 -2 M-9 -27 l-4 -1 M-13 -30 l-3 -1 M6 -23 l4 -2 M9 -27 l4 -1 M13 -30 l3 -1" stroke="#5c4b33" stroke-width="1" stroke-linecap="round"/>`;
    const moth = (fill?: string) => fill
      ? `<g transform="scale(${f4(-flap)} 1)"><path d="${fore}" fill="${fill}"/><path d="${hind}" fill="${fill}"/></g><g transform="scale(${f4(flap)} 1)"><path d="${fore}" fill="${fill}"/><path d="${hind}" fill="${fill}"/></g><ellipse cx="0" cy="2" rx="6.5" ry="20" fill="${fill}"/>`
      : side(-1) + side(1) + body;
    // its shadow: its own shape, blurred, thrown away from the flame it is lit by (further off the
    // further it is from it, as under a point of light)
    let dx = 0, dy = 0;
    if (p.candle) {
      const vx = m.x - p.candle.x, vy = m.y - p.candle.y, d = Math.hypot(vx, vy) || 1;
      const reach = Math.min(130, 36 + 0.16 * d);
      dx = (vx / d) * reach; dy = (vy / d) * reach;
    } else [dx, dy] = shadowAt(46, 64, turn);
    s += `<g transform="translate(${f4(m.x + dx)} ${f4(m.y + dy)}) rotate(${f4(m.dir)}) scale(1.08)" filter="url(#dk-cast)" opacity=".34">${moth('#1a1008')}</g>` +
      `<g transform="translate(${f4(m.x)} ${f4(m.y)}) rotate(${f4(m.dir)})">${moth()}</g>`;
  }
  return s;
};

/* ---------------- the window ---------------- */

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y} h${w} v${h} h${-w}Z`;
/** a quarter of a round window */
const quad = (sx: number, sy: number) => { const cx = 670, cy = 570, R = 540, g = 30, k = Math.sqrt(R * R - g * g);
  return `M${cx + sx * g} ${cy + sy * g} L${cx + sx * g} ${cy + sy * k} A${R} ${R} 0 0 ${sx * sy > 0 ? 1 : 0} ${cx + sx * k} ${cy + sy * g}Z`; };
/** the window's glass, as the patches of light it throws (in a box 1340 wide, 1140 high) */
export const SHAPES: Record<WindowShape, string[]> = {
  'four panes': [box(0, 0, 640, 540), box(700, 0, 640, 540), box(0, 600, 640, 540), box(700, 600, 640, 540)],
  'six panes': [0, 396, 792].flatMap((y) => [box(0, y, 640, 346), box(700, y, 640, 346)]),
  arched: ['M0 340 V300 A670 300 0 0 1 640 0.3 V340Z', 'M700 340 V0.3 A670 300 0 0 1 1340 300 V340Z', box(0, 400, 640, 740), box(700, 400, 640, 740)],
  round: [quad(-1, -1), quad(1, -1), quad(1, 1), quad(-1, 1)],
  blinds: Array.from({length: 12}, (_, i) => box(0, i * 95, 1340, 57)),
};
type Drops = {beads: string; runners: {wide: string; dash: string; x: number; y: number; len: number; T: number; ph: number; lean: number; a1: number; w1: number; a2: number; w2: number; wig: number; w: number}[]};
const DROPS = new Map<number, Drops>();
/** the rain on the glass: beads sitting still, and running drops, every one its own (where it
 *  starts, how far and how fast it runs, its lean and wander, its thickness, how its trail breaks) */
const dropsOf = (seed: number): Drops => {
  if (DROPS.has(seed)) return DROPS.get(seed)!;
  const rr = seeded(seed);
  let beads = '';
  for (let i = 0; i < 90; i++) beads += `<ellipse cx="${(rr() * 1340).toFixed(1)}" cy="${(rr() * 1140).toFixed(1)}" rx="${(2 + rr() * rr() * 9).toFixed(2)}" ry="${(2.5 + rr() * rr() * 12).toFixed(2)}" fill="#0b1020" opacity="${(0.16 + rr() * 0.22).toFixed(3)}"/>`;
  const runners = Array.from({length: 30}, () => {
    const w = 3 + rr() * rr() * 7, gap = rr();
    const dash = gap > 0.45 ? ` stroke-dasharray="${(30 + rr() * 120).toFixed(0)} ${(6 + rr() * 30).toFixed(0)} ${(8 + rr() * 40).toFixed(0)} ${(10 + rr() * 50).toFixed(0)}"` : '';
    return {wide: w.toFixed(1), dash, w, x: (rr() < 0.5 ? rr() * rr() : 1 - rr() * rr()) * 1340, y: rr() * 760, len: 120 + rr() * rr() * 1000, T: 4 + rr() * 9, ph: rr(),
      lean: (rr() - 0.5) * 0.3, a1: 4 + rr() * 26, w1: 40 + rr() * 110, a2: rr() * 8, w2: 14 + rr() * 30, wig: rr() * 6.28};
  });
  const d = {beads, runners};
  DROPS.set(seed, d);
  return d;
};

/** the window light in snow: the colour it turns towards, and how much snow turns it all the way */
const SNOW_LIGHT = [226, 237, 255], SNOW_FULL = 0.3;

/** the lightning this frame: each strike rises over three frames and falls back over a fifth of
 *  a second */
export const flashAt = (p: AmbientPlan, frame: number) => p.strikes.reduce((a, {f, k}) => {
  const dt = frame - f;
  return dt <= 0 ? a : a + k * ease(dt / 3) * Math.exp(-dt / 6);
}, 0);

/**
 * Over everything (the mood included): the window's light and the rain on its glass, the
 * lightning, and the fine grain that keeps a burning tea light's long fall-off from banding (over
 * `view`, the part of the scene in the frame).
 */
export const ambientTop = (p: AmbientPlan, frame: number, light: LightAt | null, view: {x: number; y: number; w: number; h: number}): string => {
  const u = frame / 30;
  let s = '';
  const k = at(p.win, frame);
  if (p.window && k > 0) {
    const fl = flashAt(p, frame);
    const {place, shape, seed} = p.window;
    const tf = `${place.mirror ? 'scale(-1 1) ' : ''}translate(${place.x} ${place.y}) rotate(${place.angle}) skewX(${place.skew}) scale(${place.size})`;
    // the window's light is the mood's glow, paled (white by day); in snow cooler (unless a colour
    // is given) and a little brighter, as the snow comes in
    const sn = p.snow ? at(p.snow.amount, frame) : 0, snowy = clamp(sn / SNOW_FULL, 0, 1);
    const given = p.winColor[clamp(frame, 0, p.winColor.length - 1)];
    const pale = given ?? (light ? rgb(hex(light.g).map((v) => lerp(v, 255, 0.55))) : '#ffffff');
    const color = given || snowy <= 0 ? pale : rgb(hex(pale).map((v, i) => lerp(v, SNOW_LIGHT[i], 0.6 * snowy)));
    const panes = SHAPES[shape];
    // clouds passing: the light breathes a little; a flash lifts it
    s += `<g opacity="${f4(Math.min(1, k * (1 + 0.4 * snowy) * (1 + 0.05 * Math.sin(u * 0.9)) * (1 + 2.4 * fl)))}">` +
      `<g filter="url(#amb-win)" style="mix-blend-mode:screen" transform="${tf}">${panes.map((d) => `<path d="${d}" fill="${color}"/>`).join('')}</g>`;
    const r = p.snow ? 0 : at(p.rain, frame);
    if (r > 0) {
      const D = dropsOf(seed);
      let run = '';
      for (const d of D.runners) {
        const c = (((u / d.T + d.ph) % 1) + 1) % 1;
        // 0-0.5 a bead gathers, 0.5-0.82 it runs in fits, 0.82-1 its trail dries
        const q = seg(c, 0.5, 0.82), len = d.len * (0.45 * q + 0.55 * q * q + 0.035 * Math.sin(q * 18) * q * (1 - q) * 4);
        const xAt = (dy: number) => d.x + d.lean * dy + d.a1 * Math.sin(d.wig + dy / d.w1) + d.a2 * Math.sin(dy / d.w2);
        let path = `M${xAt(0).toFixed(2)} ${d.y.toFixed(2)}`;
        for (let dy = 14; dy < len; dy += 14) path += ` L${xAt(dy).toFixed(2)} ${(d.y + dy).toFixed(2)}`;
        path += ` L${xAt(len).toFixed(2)} ${(d.y + len).toFixed(2)}`;
        const life = seg(c, 0, 0.12) * (1 - seg(c, 0.82, 1)), grow = seg(c, 0, 0.5);
        if (life <= 0) continue;
        run += `<path d="${path}" fill="none" stroke="#0b1020" stroke-width="${d.wide}" stroke-linecap="round" stroke-linejoin="round"${d.dash} opacity="${f4(0.36 * life)}"/>` +
          `<ellipse cx="${f4(xAt(len))}" cy="${f4(d.y + len)}" rx="${f4((0.6 + 0.5 * grow) * d.w)}" ry="${f4((0.8 + 0.9 * grow) * d.w)}" fill="#0b1020" opacity="${f4(0.62 * life)}"/>`;
      }
      // the rain is a hint on the glass, a shadow inside the panes; the drawing must stay easy to read
      s += `<clipPath id="amb-panes">${panes.map((d) => `<path d="${d}"/>`).join('')}</clipPath>` +
        `<g opacity="${f4(r)}" style="mix-blend-mode:multiply" transform="${tf}"><g clip-path="url(#amb-panes)" filter="url(#amb-drop)"><rect width="1340" height="1140" fill="none"/>${D.beads}${run}</g></g>`;
    }
    // the snow: soft shadows of flakes and the ridge on each pane's lower edge, inside the panes
    const rg = p.snow ? at(p.snow.ridge, frame) : 0;
    if (p.snow && (sn > 0 || rg > 0)) {
      s += `<clipPath id="amb-panes">${panes.map((d) => `<path d="${d}"/>`).join('')}</clipPath>` +
        `<g style="mix-blend-mode:multiply" transform="${tf}"><g clip-path="url(#amb-panes)">${snowSVG(p.snow.plan, frame, sn, rg)}</g></g>`;
    }
    s += '</g>';
    if (fl > 0) s += `<rect x="-2400" y="-1000" width="4800" height="3400" fill="#dfe8ff" opacity="${f4(0.13 * fl)}" style="mix-blend-mode:screen"/>`;
  }
  // the beam through the air, and the dust in the light (the beam's while it is on, else the pool's)
  const bK = p.beam ? at(p.beamK, frame) : 0;
  if (bK > 0) s += beamSVG(p.beam!, bK);
  const dK = p.dust ? at(p.dustK, frame) : 0;
  if (dK > 0) {
    const L = light ?? lightAt({});
    s += dustSVG(p.dust!.motes, p.dust!.set, frame, {x: L.x, y: L.y, r: L.r}, p.beam, p.beam ? clamp(at(p.beamOn, frame), 0, 1) : 0, dK);
  }
  // a phone's lit screen: a light, so over the mood; its pool of light on the desk round it
  const beat = beatNow(p, frame);
  if (beat) {
    const {shake, level, slide} = beatAt(beat, frame);
    if (level > 0) for (const ph of p.phones) {
      const r = (ph.rot * Math.PI) / 180, [ux, uy] = lightIn(ph.rot, light ? light.turn : 0);
      const tf = `translate(${f4(ph.x - Math.sin(r) * shake)} ${f4(ph.y + Math.cos(r) * shake)}) rotate(${f4(ph.rot)})${ph.scale !== 1 ? ` scale(${f4(ph.scale)})` : ''}`;
      if (beat.glow > 0) s += `<ellipse cx="${f4(ph.mid.x)}" cy="${f4(ph.mid.y)}" rx="${f4(360 * ph.scale)}" ry="${f4(420 * ph.scale)}" fill="${PHONE_TINT[ph.id].glow}" filter="url(#amb-phone)" opacity="${f4(beat.glow * level)}" style="mix-blend-mode:screen"/>`;
      s += `<g transform="${tf}" opacity="${f4(level)}">${litScreen(ph.id, beat.message, beat.clock ? clockAt(p, frame) : null, slide, ux, uy)}</g>`;
    }
  }
  // fairy lights: the bulbs are lights, not lit by one, so over the mood: each bulb's glass lit, and
  // a pool of its colour on the desk (screened), stronger the darker the room is
  const on = p.lights.length ? clamp(at(p.lightsOn, frame), 0, 1) : 0;
  if (on > 0) {
    const dark = light ? darkness(light.c1) : 0, amp = clamp(at(p.twinkle, frame), 0, 1);
    for (const l of p.lights) {
      const {glow, cores} = fairyLit(l.bulbs, u, on, amp, dark);
      s += `<g transform="${placeOf(l)}"><g style="mix-blend-mode:screen">${glow}</g>${cores}</g>`;
    }
  }
  const b = p.candle ? clamp(at(p.burn, frame), 0, 1) : 0;
  if (b > 0) {
    // a long, dark fall-off of light shows as faint rings in 8-bit video (too few shades to go
    // round); grain about a pixel across, a shade lighter and a shade darker, breaks them up (one
    // noise, made white where it is high and black where it is low)
    s += `<rect x="${f4(view.x)}" y="${f4(view.y)}" width="${f4(view.w)}" height="${f4(view.h)}" fill="#fff" filter="url(#amb-grain)" opacity="${f4(b)}" pointer-events="none"/>`;
  }
  return s;
};

