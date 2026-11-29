// Snow on the window's glass (pure, no React), ported from the approved mockup
// (scripts/mockups/template.html, section 5, buildAmbient: "Window light and snow").
// - Flakes fall past the glass and show as soft shadows inside the window's light, as the rain does
//   (ambient.ts clips them to the panes and multiplies). Far flakes are tiny soft specks; the middle
//   and near ones are six-armed crystals in six patterns (branched arms, hexagon centres, forked or
//   dotted tips), each turning as it falls and swaying on its own; the wind leans the whole fall
//   and, gusty, pushes it in gusts.
// - Nothing is stored between frames: every flake is its own phase of a cycle that starts above the
//   box and ends below it, so none appears or vanishes inside a pane. The amount fades flakes in and
//   out one by one (each has its own threshold), never all at once.
// - A thin soft ridge of settled snow lies along the lower edge of each pane (worked out from the
//   pane's outline), with a few flakes that fall the pane's whole height and sink into it, which
//   swells where they land. In a film its level is a track built from the time snow has been
//   falling (ridgeTrack): it does not loop.
// Window units, as ambient.ts SHAPES: a box 1340 wide and 1140 high.
import {getBoundingBox, getLength, getPointAtLength} from '@remotion/paths';

/* ---------------- settings ---------------- */

export type SnowAmountName = 'light' | 'medium' | 'heavy';
export type SnowWind = 'still' | 'gentle' | 'gusty';
export type SnowSize = 'fine' | 'mixed' | 'large';
/** `amount`: 0..1 or a name (light 0.3, medium 0.55, heavy 1; default medium); `wind` (default
 *  'gentle'); `size` of the flakes (default 'mixed'); `settle`: the ridge on each pane's lower edge
 *  and the flakes that sink into it (default true); `seed` (default 1): how the flakes are dealt */
export type Snow = {amount?: number | SnowAmountName; wind?: SnowWind; size?: SnowSize; settle?: boolean; seed?: number};

export const SNOW_AMOUNT: Record<SnowAmountName, number> = {light: 0.3, medium: 0.55, heavy: 1};
export const snowAmountOf = (v: number | SnowAmountName | undefined) => (typeof v === 'string' ? SNOW_AMOUNT[v] : Math.min(1, Math.max(0, v ?? SNOW_AMOUNT.medium)));

const WIND: Record<SnowWind, {lean: number; sway: number; gust: number}> = {still: {lean: 0, sway: 10, gust: 0}, gentle: {lean: 0.12, sway: 22, gust: 22}, gusty: {lean: 0.22, sway: 30, gust: 70}}; // lean: sideways per downward unit
const FLAKE: Record<SnowSize, number> = {fine: 0.65, mixed: 1, large: 1.5};
/** far, middle, near: share of the flakes, trips down the box per loop, radius, strength, softness, how far a gust pushes it */
const LAYERS = [
  {share: 0.5, trips: 1, r: [3, 4.8], o: 0.26, blur: 1.5, push: 0.6, crystal: false},
  {share: 0.32, trips: 1, r: [9, 14], o: 0.34, blur: 0.7, push: 1, crystal: true},
  {share: 0.18, trips: 2, r: [17, 26], o: 0.24, blur: 1.6, push: 1.25, crystal: true},
];
const RIDGE_BLUR = 2.4;
/** seconds the flakes' cycles are counted in (the mockup's loop: three breaths of the window light) */
const LOOP = (6 * Math.PI) / 0.9;
const TAU = 2 * Math.PI;
const WH = 1140, WW = 1340, WM = 60; // WM: how far above and below the box a flake starts and ends
const INK = '#0b1020';

/* ---------------- small helpers ---------------- */

const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a), 0, 1);
const ease = (t: number) => { const c = clamp(t, 0, 1); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; };
const seeded = (s: number) => { let v = (Math.abs(Math.round(s)) % 2147483646) + 1; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
const frac = (v: number) => ((v % 1) + 1) % 1;

/* ---------------- the crystals ---------------- */

/** snow crystals: six arms, each with its own pattern (side branches at set places along the arm,
 *  forked or plain tips, a small hexagon in the middle), drawn as fine lines on a radius of 10 */
const CRYSTALS = (() => {
  const kinds = [
    {br: [[0.45, 0.32], [0.7, 0.22]], tip: 'fork', hex: 0},
    {br: [[0.35, 0.28], [0.6, 0.3], [0.82, 0.16]], tip: 'plain', hex: 0.28},
    {br: [[0.55, 0.42]], tip: 'dot', hex: 0.22},
    {br: [[0.3, 0.2], [0.5, 0.26], [0.7, 0.22], [0.88, 0.12]], tip: 'plain', hex: 0},
    {br: [[0.62, 0.34]], tip: 'fork', hex: 0.34},
    {br: [[0.4, 0.36], [0.72, 0.2]], tip: 'dot', hex: 0},
  ];
  const pt = (a: number, r: number) => `${f2(Math.sin(a) * r)} ${f2(-Math.cos(a) * r)}`;
  return kinds.map((k) => {
    let d = '';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      d += `M0 0 L${pt(a, 10)} `;
      for (const [f, l] of k.br) {
        const bx = Math.sin(a) * 10 * f, by = -Math.cos(a) * 10 * f;
        for (const s of [-1, 1]) { const b = a + (s * Math.PI) / 3; d += `M${f2(bx)} ${f2(by)} L${f2(bx + Math.sin(b) * 10 * l)} ${f2(by - Math.cos(b) * 10 * l)} `; }
      }
      if (k.tip === 'fork') for (const s of [-1, 1]) { const b = a + s * 0.5, tx = Math.sin(a) * 10, ty = -Math.cos(a) * 10; d += `M${f2(tx)} ${f2(ty)} L${f2(tx + Math.sin(b) * 2.2)} ${f2(ty - Math.cos(b) * 2.2)} `; }
    }
    if (k.hex) d += 'M' + Array.from({length: 6}, (_, i) => pt((i * Math.PI) / 3 + Math.PI / 6, 10 * k.hex)).join(' L') + 'Z';
    const dots = k.tip === 'dot' ? Array.from({length: 6}, (_, j) => `<circle cx="${f2(Math.sin((j * Math.PI) / 3) * 10)}" cy="${f2(-Math.cos((j * Math.PI) / 3) * 10)}" r="1.4" fill="${INK}"/>`).join('') : '';
    return `<g id="amb-cr${kinds.indexOf(k)}"><path d="${d}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>${dots}</g>`;
  });
})();

/** the crystals (each at a radius of 10, scaled where it is used) and the softness of every layer */
export const SNOW_DEFS = CRYSTALS.join('') + [...LAYERS.map((L) => L.blur), RIDGE_BLUR].map((b, i) =>
  `<filter id="amb-sn${i}" filterUnits="userSpaceOnUse" x="-150" y="-150" width="1640" height="1440"><feGaussianBlur stdDeviation="${b}"/></filter>`).join('');

/* ---------------- the plan: the flakes and the panes' edges, worked out once ---------------- */

type Flake = {layer: number; x: number; ph: number; k: number; sway: number; sp: number; thr: number; r: number; rot0: number; spin: number; kind: number};
/** a flake that falls a pane's whole height and sinks into its ridge */
type Settler = {thr: number; trips: number; xl: number; yl: number; ph: number; k: number; sway: number; sp: number; w: number; r: number; rot0: number; spin: number; kind: number};
type Pane = {x0: number; w: number; top: number; pts: [number, number][]; hmax: number; sets: Settler[]; b1: number; b2: number};
export type SnowPlan = {wind: SnowWind; flakes: Flake[]; panes: Pane[]};

const EDGES = new Map<string, {x0: number; w: number; top: number; pts: [number, number][]}>();
/** where a pane's glass ends at its lower edge, sampled across its width every 12 units: the lowest
 *  point of the outline at each x, found along the path's own geometry */
const lowerEdge = (d: string) => {
  if (EDGES.has(d)) return EDGES.get(d)!;
  const b = getBoundingBox(d), L = getLength(d), n = Math.max(8, Math.ceil(L / 3));
  const poly = Array.from({length: n + 1}, (_, i) => getPointAtLength(d, (L * i) / n)).filter((q) => q !== null);
  const pts: [number, number][] = [];
  for (let x = b.x1; x < b.x1 + b.width + 6; x += 12) {
    const xi = clamp(x, b.x1 + 1, b.x1 + b.width - 1);
    let y = -Infinity;
    for (let i = 0; i + 1 < poly.length; i++) {
      const p = poly[i], q = poly[i + 1];
      if ((xi < Math.min(p.x, q.x)) || (xi > Math.max(p.x, q.x)) || p.x === q.x) continue;
      y = Math.max(y, p.y + ((q.y - p.y) * (xi - p.x)) / (q.x - p.x));
    }
    pts.push([clamp(x, b.x1, b.x1 + b.width), Number.isFinite(y) ? y : b.y2]);
  }
  const e = {x0: b.x1, w: b.width, top: b.y1, pts};
  EDGES.set(d, e);
  return e;
};
const edgeAt = (P: {x0: number; pts: [number, number][]}, x: number) => P.pts[clamp(Math.round((x - P.x0) / 12), 0, P.pts.length - 1)][1];

/** every flake and every settling flake dealt from the seed (the same sequence as the mockup's at
 *  seed 1), for the window's panes (SVG paths) */
export const snowPlan = (panes: string[], set: Snow): SnowPlan => {
  const wind = set.wind ?? 'gentle', wnd = WIND[wind], size = FLAKE[set.size ?? 'mixed'], settle = set.settle ?? true;
  const rs = seeded(31336 + 7919 * ((set.seed ?? 1) - 1));
  rs(); rs();
  // flakes start spread wide enough that the slanted fall (and a gust) still fills the box
  const lean = wnd.lean * 1.45 * (WH + 2 * WM), pad = wnd.sway * 1.5 + wnd.gust * 1.4 + 20, x0 = -lean - pad, span = WW + lean + 2 * pad;
  const N = Math.ceil((150 * span) / WW);
  const flakes: Flake[] = Array.from({length: N}, (_, i) => {
    const q = rs(), layer = q < LAYERS[0].share ? 0 : q < LAYERS[0].share + LAYERS[1].share ? 1 : 2, L = LAYERS[layer];
    const r = lerp(L.r[0], L.r[1], rs()) * size, kind = Math.floor(rs() * CRYSTALS.length);
    // (object literal: the draws are made in this order)
    return {layer, x: x0 + rs() * span, ph: rs(), k: L.trips === 1 ? 2 + Math.floor(rs() * 3) : 1 + Math.floor(rs() * 2), sway: wnd.sway * (0.5 + rs()) * L.push, sp: rs(),
      thr: (i / N) * 0.85, // how much snow there must be before this one shows
      r, rot0: rs() * 60, spin: (rs() < 0.5 ? -1 : 1) * (1 + Math.floor(rs() * 2)) * 60, kind}; // it turns a whole number of sixths of a turn per trip: seamless
  });
  const lanes: Pane[] = panes.map((d) => {
    const P = lowerEdge(d);
    const hp = Math.max(...P.pts.map((p) => p[1])) - P.top, T = clamp(hp / 85, 1.4, 9), trips = Math.max(1, Math.round(LOOP / T));
    // three that fall the whole height of the pane and sink into the ridge where they land
    const sets: Settler[] = settle ? [0, 0.4, 0.75].map((thr) => {
      const xl = P.x0 + P.w * (0.12 + 0.76 * rs());
      const r = (9 + 4 * rs()) * size;
      return {thr, trips, xl, yl: edgeAt(P, xl) - clamp(hp * 0.05, 5, 18) * 0.5, ph: rs(), k: 1 + Math.floor(rs() * 2), sway: wnd.sway * 0.8, sp: rs(), w: 30 + rs() * 40, r,
        rot0: rs() * 60, spin: 60, kind: Math.floor(rs() * CRYSTALS.length)};
    }) : [];
    return {...P, hmax: clamp(hp * 0.05, 5, 18), sets, b1: rs() * 6.28, b2: rs() * 6.28};
  });
  return {wind, flakes, panes: lanes};
};

/* ---------------- levels over a film ---------------- */

const PRE = 1200;   // frames of snow already fallen when it is falling as the film begins
const FAST = 240;   // frames of full snow for the first, quick settling of the ridge
const SLOW = 4500;  // ... and for its long, slow build
/**
 * The ridge's level per frame (0..1) from the snow's amount per frame: it builds with the time snow
 * has been falling (a frame of full snow counts 1, of light snow less), quickly at first (a thin
 * cover) and then very slowly; it holds when the snow stops, and is 0 without `settle`. Snow already
 * falling as the film begins has been falling a while (PRE).
 */
export const ridgeTrack = (amount: number[], settle: boolean): number[] => {
  let fallen = (amount[0] ?? 0) * PRE;
  return amount.map((a) => {
    fallen += a;
    return settle ? 0.5 * (1 - Math.exp(-fallen / FAST)) + 0.5 * (1 - Math.exp(-fallen / SLOW)) : 0;
  });
};

/* ---------------- per frame ---------------- */

/** a flake (or a settling one) at a frame: its place, turn, radius and strength (a speck: `kind` -1) */
export type FlakeAt = {id: string; layer: number; kind: number; x: number; y: number; rot: number; r: number; o: number};

/**
 * Every flake at a frame, in drawing order (`lvl`: how much is falling, 0..1), and how far each
 * settling flake's landing has swollen the ridge under it (per pane, per settling flake).
 */
export const snowAt = (P: SnowPlan, frame: number, lvl: number) => {
  const t = frame / 30 / LOOP, wnd = WIND[P.wind];
  // a gust: the fall leans harder and everything is pushed along for a few seconds, twice or more per loop
  const gust = 0.62 * Math.sin(TAU * 2 * t + 1.3) + 0.38 * Math.sin(TAU * 5 * t + 0.4);
  const lean = wnd.lean * (1 + 0.45 * gust), push = wnd.gust * gust;
  const items: FlakeAt[] = [];
  P.flakes.forEach((f, i) => {
    const L = LAYERS[f.layer];
    const c = frac(t * L.trips + f.ph), y = -WM + c * (WH + 2 * WM);
    const x = f.x + lean * (y + WM) + f.sway * Math.sin(TAU * (f.k * c + f.sp)) + push * L.push;
    items.push({id: `f${i}`, layer: f.layer, kind: L.crystal ? f.kind : -1, x, y, rot: f.rot0 + f.spin * c, r: f.r, o: lvl > 0 ? L.o * seg(lvl, f.thr, f.thr + 0.12) : 0});
  });
  const swell: number[][] = [];
  P.panes.forEach((pane, pi) => {
    swell.push(pane.sets.map((s, si) => {
      const c = frac(t * s.trips + s.ph), drop = 1 - (1 - seg(c, 0, 0.78)) ** 1.6; // slows as it lands
      const y = lerp(pane.top - 40, s.yl, drop), calm = 1 - seg(c, 0.4, 0.78), shown = seg(lvl, s.thr, s.thr + 0.12);
      items.push({id: `s${pi}.${si}`, layer: 1, kind: s.kind, x: s.xl - lean * (s.yl - y) + (s.sway * Math.sin(TAU * (s.k * c + s.sp)) + push) * calm, y, rot: s.rot0 + s.spin * Math.min(c, 0.78), r: s.r * (1 + 0.2 * seg(c, 0.7, 0.9)),
        o: 0.36 * seg(y, pane.top - 34, pane.top + 16) * (1 - seg(c, 0.72, 0.9)) * shown}); // seen only once it is in front of its pane
      // where it landed the ridge swells over a couple of seconds, then packs down again before the next comes
      const since = frac(c - 0.78);
      return shown * ease(since / 0.45) * (1 - ease(seg(since, 0.45, 1)));
    }));
  });
  return {items, swell};
};

/**
 * The snow in the window's own units (to be put inside the panes' clip, multiplied, under the
 * window's transform): `lvl` how much is falling (0..1), `ridge` how deep the settled snow lies.
 */
export const snowSVG = (P: SnowPlan, frame: number, lvl: number, ridge: number): string => {
  if (lvl <= 0 && ridge <= 0) return '';
  const {items, swell} = snowAt(P, frame, lvl);

  const layers = ['', '', ''];
  for (const f of items) {
    if (f.o <= 0) continue;
    layers[f.layer] += f.kind < 0
      ? `<circle cx="${f2(f.x)}" cy="${f2(f.y)}" r="${f2(f.r)}" fill="${INK}" opacity="${f3(f.o)}"/>`
      : `<use href="#amb-cr${f.kind}" transform="translate(${f2(f.x)} ${f2(f.y)}) rotate(${f2(f.rot)}) scale(${(f.r / 10).toFixed(4)})" opacity="${f3(f.o)}"/>`;
  }

  let ridges = '';
  P.panes.forEach((pane, pi) => {
    const top: string[] = [], low: string[] = [];
    for (const [x, yb] of pane.pts) {
      const taper = Math.sin(Math.PI * clamp((x - pane.x0) / pane.w, 0, 1)) ** 0.35;
      let h = pane.hmax * (0.5 + 0.18 * Math.sin(x / 90 + pane.b1) + 0.12 * Math.sin(x / 37 + pane.b2));
      pane.sets.forEach((s, i) => { h += pane.hmax * 0.7 * swell[pi][i] * Math.exp(-(((x - s.xl) / s.w) ** 2)); });
      top.push(`${x.toFixed(1)} ${f2(yb - h * taper * ridge)}`);
      low.push(`${x.toFixed(1)} ${(yb + 8).toFixed(1)}`);
    }
    if (ridge > 0) ridges += `<path d="M${top.join(' L')} L${low.reverse().join(' L')}Z" fill="${INK}"/>`;
  });

  // (its strip below the glass's edge is blurred a little into the pane: that comes in with the ridge)
  return (ridges ? `<g filter="url(#amb-sn3)" opacity="${f3(0.4 * Math.min(1, ridge / 0.05))}">${ridges}</g>` : '') +
    layers.map((s, i) => (s ? `<g filter="url(#amb-sn${i})">${s}</g>` : '')).join('');
};
