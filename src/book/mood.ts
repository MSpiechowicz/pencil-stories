// Mood lighting for the book (pure, no React), ported from the approved mockup
// (scripts/mockups/template.html: MOODS, moodMix, st.mood, buildMood, buildMoodTurn). A mood is the
// light on the desk, not part of a page: a multiply colour pool (a radial gradient from the light,
// stretched along its aim), a screen glow and a desaturation layer over the whole scene, and the
// direction every shadow falls, away from the light.
// The track is one continuous function of the frame: the film's light from frame 0, then each
// change eases from wherever the light is at that moment to its new look over `moodFade` frames,
// so overlapping changes blend into one slide, nothing snaps, and angles turn the short way round.
import type {Schedule} from './timeline';

/** the look of a mood: light pool radius r, its centre colour c0 and edge colour c1 (multiplied
 *  over the scene: white = no change), glow colour g at strength ga (screened), desaturation d */
export type MoodLook = {r: number; c0: string; c1: string; g: string; ga: number; d: number};
export const MOODS = {
  day: {r: 2600, c0: '#ffffff', c1: '#ffffff', g: '#ffffff', ga: 0, d: 0},
  lamp: {r: 2500, c0: '#fff1d6', c1: '#96643c', g: '#ffb45e', ga: 0.2, d: 0},
  night: {r: 2500, c0: '#bccae8', c1: '#1c2542', g: '#8fb0ff', ga: 0.07, d: 0.15},
  low: {r: 2300, c0: '#8d9ab8', c1: '#151b30', g: '#8fb0ff', ga: 0.03, d: 0.4},
  grey: {r: 2700, c0: '#e4e7eb', c1: '#99a0aa', g: '#ffffff', ga: 0, d: 0.6},
  dawn: {r: 2800, c0: '#fff3da', c1: '#dc9f8a', g: '#ffd08a', ga: 0.2, d: 0},
} satisfies Record<string, MoodLook>;
export type MoodName = keyof typeof MOODS;

/** where the light can sit around the frame (book units, the spine at x = 0, the book's middle at
 *  y = 660) */
export const SPOTS = {
  'top left': [-1100, -300], top: [0, -430], 'top right': [1100, -300], left: [-1550, 660], right: [1550, 660],
  'bottom left': [-1100, 1620], bottom: [0, 1760], 'bottom right': [1100, 1620],
} as const;
export type Spot = keyof typeof SPOTS;
/** 'varied': every named mood has its own place, so two moods never share a source */
const VARIED: Record<MoodName, Spot> = {day: 'top left', lamp: 'left', night: 'top right', low: 'top', grey: 'right', dawn: 'bottom left'};

/**
 * The light. On a film: from frame 0. On a step: a change that starts `moodLead` frames before the
 * step begins (the step begins with its page turn, if any) and takes `moodFade` frames. `mood`,
 * `from` and `angle` carry on to later steps until changed; `moodFade` and `moodLead` are per change.
 */
export type Light = {
  /** a named look or your own. Default 'day' (no colour change). */
  mood?: MoodName | MoodLook;
  /** frames a change takes; at least MIN_FADE. Default 80. */
  moodFade?: number;
  /** frames the change starts before its step (negative: after). Default 0: it begins as the page
   *  lifts, so the movement of the turn covers it. */
  moodLead?: number;
  /** where the light sits: a spot round the frame, a point in book units, or 'varied' (each named
   *  mood its own spot; your own looks: top left). Default 'varied'. */
  from?: Spot | 'varied' | {x: number; y: number};
  /** which way the pool of light is thrown, degrees (0 = to the right, 90 = down); 'auto' aims it
   *  at the middle of the book. Default 'auto'. */
  angle?: 'auto' | number;
};
export const MIN_FADE = 24; // frames: a shorter change would read as a blink
const DEFAULT_FADE = 80;
const BOOK = {x: 0, y: 660};
/** the direction shadows fell before mood lighting (the book's own shadow, down-right): a light
 *  whose shadows fall this way turns nothing */
export const SHADOW0 = Math.atan2(40, 26);

/** the light at one frame: the look, the light's place and aim (deg), and `turn`, how far every
 *  shadow is turned from SHADOW0 (radians) */
export type LightAt = MoodLook & {x: number; y: number; a: number; turn: number};

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; };
/** the short way round, in degrees */
const turnDeg = (a: number, b: number, t: number) => a + (((((b - a) % 360) + 540) % 360) - 180) * t;
/** colours mix as numbers (rgb with decimals), so a slow fade has no 1/255 steps */
type Rgb = number[];
type State = {look: Omit<MoodLook, 'c0' | 'c1' | 'g'> & {c0: Rgb; c1: Rgb; g: Rgb}; x: number; y: number; a: number; sh: number};

const lookOf = (m: MoodName | MoodLook): MoodLook => (typeof m === 'string' ? MOODS[m] : m);
const stateOf = (l: Required<Pick<Light, 'mood' | 'from' | 'angle'>>): State => {
  const L = lookOf(l.mood);
  const spot = l.from === 'varied' ? (typeof l.mood === 'string' ? VARIED[l.mood] : 'top left') : l.from;
  const [x, y] = typeof spot === 'string' ? SPOTS[spot] : [spot.x, spot.y];
  const toBook = (Math.atan2(BOOK.y - y, BOOK.x - x) * 180) / Math.PI;
  return {look: {r: L.r, c0: hex(L.c0), c1: hex(L.c1), g: hex(L.g), ga: L.ga, d: L.d}, x, y,
    a: l.angle === 'auto' ? toBook : l.angle,
    // shadows fall away from the light, towards and past the book: one direction for the whole
    // scene, as from a light some way off
    sh: toBook};
};
const mixState = (A: State, B: State, t: number): State => ({
  look: {r: lerp(A.look.r, B.look.r, t), ga: lerp(A.look.ga, B.look.ga, t), d: lerp(A.look.d, B.look.d, t),
    c0: A.look.c0.map((v, i) => lerp(v, B.look.c0[i], t)), c1: A.look.c1.map((v, i) => lerp(v, B.look.c1[i], t)), g: A.look.g.map((v, i) => lerp(v, B.look.g[i], t))},
  x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), a: turnDeg(A.a, B.a, t), sh: turnDeg(A.sh, B.sh, t),
});
const rgb = (c: Rgb) => `rgb(${c.map((v) => v.toFixed(2)).join(',')})`;

/** Per frame, the light; null when neither the film nor a step sets one (no overlays, shadows as
 *  they always were). */
export const moodTrack = (S: Schedule, total: number, film?: Light): LightAt[] | null => {
  if (!film && !S.lights.length) return null;
  const base = {mood: 'day' as MoodName | MoodLook, from: 'varied' as NonNullable<Light['from']>, angle: 'auto' as NonNullable<Light['angle']>, ...film};
  let cur = {mood: base.mood, from: base.from, angle: base.angle};
  const start = stateOf(cur);
  // each change: its window and the full light it heads for (what it leaves unset carries on)
  const changes = S.lights.map(({start: at, light}) => {
    cur = {mood: light.mood ?? cur.mood, from: light.from ?? cur.from, angle: light.angle ?? cur.angle};
    const fade = Math.max(MIN_FADE, light.moodFade ?? film?.moodFade ?? DEFAULT_FADE);
    const a = at - (light.moodLead ?? film?.moodLead ?? 0);
    return {a, b: a + fade, to: stateOf(cur)};
  });
  const out: LightAt[] = [];
  for (let f = 0; f < total; f++) {
    let s = start;
    for (const c of changes) if (f > c.a) s = mixState(s, c.to, ease((f - c.a) / (c.b - c.a)));
    out.push({r: s.look.r, c0: rgb(s.look.c0), c1: rgb(s.look.c1), g: rgb(s.look.g), ga: s.look.ga, d: s.look.d,
      x: s.x, y: s.y, a: s.a, turn: (s.sh * Math.PI) / 180 - SHADOW0});
  }
  return out;
};

const CACHE = new WeakMap<Schedule, Map<string, LightAt[] | null>>();
/** moodTrack, computed once per schedule, length and settings */
export const moodTrackFor = (S: Schedule, total: number, film?: Light) => {
  if (!CACHE.has(S)) CACHE.set(S, new Map());
  const m = CACHE.get(S)!;
  const key = `${total}|${JSON.stringify(film ?? null)}`;
  if (!m.has(key)) m.set(key, moodTrack(S, total, film));
  return m.get(key)!;
};

/** a light at rest (no change under way): what moodTrack gives on every frame of a film with only
 *  this light (used where something else, the burning tea light, takes the light over) */
export const lightAt = (l: Light = {}): LightAt => moodTrack({lights: []} as unknown as Schedule, 1, l)![0];
const rgbOf = (c: string) => c.slice(4, -1).split(',').map(Number);
/** two lights mixed: the look and the place as numbers, the aim and the shadows the short way round */
export const mixLight = (A: LightAt, B: LightAt, t: number): LightAt => {
  if (t <= 0) return A;
  const deg = (r: number) => (r * 180) / Math.PI;
  const c = (a: string, b: string) => rgb(rgbOf(a).map((v, i) => lerp(v, rgbOf(b)[i], t)));
  return {r: lerp(A.r, B.r, t), c0: c(A.c0, B.c0), c1: c(A.c1, B.c1), g: c(A.g, B.g), ga: lerp(A.ga, B.ga, t), d: lerp(A.d, B.d, t),
    x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), a: turnDeg(A.a, B.a, t),
    turn: (turnDeg(deg(A.turn + SHADOW0), deg(B.turn + SHADOW0), t) * Math.PI) / 180 - SHADOW0};
};
