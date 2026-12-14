// A family with a new baby ("Love Multiplies", 2026-12-14), pure, no React, shared like people.ts:
//
//   boy             the big brother, about five: a child's body, side-parted hair, a blue jumper
//   mum             his mother: long hair, a coral dress
//   dad             his father: the stories' stick man with glasses
//   sister          the baby sister: baby() in a pink blanket
//   mumWithBaby     mum holding the sister across her chest (people.ts babyInArms)
//   familyDrawing   a child's crayon drawing of his family on a sheet of paper; `arcs` joins every two
//                   heads with a red arc (one for every love) and numbers them
//   cake            a round cake seen from above, cut into slices (shares), one slice his
//   fingerGrip      a close-up: a baby's hand wrapped round a bigger child's finger
//   childInBed      a child tucked in bed, the head on the pillow
import type {DrawItem} from './draw';
import {AMBER, INK, PAPER, RED, heart} from './art';
import {stick, stickHead} from './stick';
import {baby, babyInArms} from './people';
import {circ, place, rr} from './geo';

type StickO = Partial<Parameters<typeof stick>[0]>;
const f1 = (n: number) => n.toFixed(1);

export const BOY_JUMPER = '#8fb6dc';
export const BOY_STRIPES = '#4f7fb5';
export const MUM_DRESS = '#eaa597';
export const SISTER_PINK = '#f6c9d4';

/** the big brother: a child of five (s 1 stands about two thirds of a grown-up), small hands to match */
export const boy = (x: number, y: number, o: StickO = {}): DrawItem[] =>
  stick({x, y, child: true, hair: 'side', mood: 'neutral', ink: 1, s: 1, hands: 0.8, tshirt: BOY_JUMPER, tshirtStripes: BOY_STRIPES, ...o});
/** his head alone (centre cx, cy; radius R) */
export const boyHead = (cx: number, cy: number, R: number, o: StickO = {}): DrawItem[] =>
  stickHead(cx, cy, R, {child: true, hair: 'side' as 'tufts', mood: o.mood, color: o.color});
/** the top of his head standing on g (for words over it) */
export const boyTop = (g: number, s = 1) => g - (136.3 + 68) * s;

export const mum = (x: number, y: number, o: StickO = {}): DrawItem[] =>
  stick({x, y, hair: 'long', skirt: true, skirtFill: MUM_DRESS, mood: 'smile', ink: 1, ...o});
export const dad = (x: number, y: number, o: StickO = {}): DrawItem[] =>
  stick({x, y, hair: 'tufts', glasses: true, mood: 'smile', ink: 1, ...o});
export const sister = (x: number, y: number, o: Parameters<typeof baby>[2] = {}): DrawItem[] =>
  baby(x, y, {blanket: SISTER_PINK, ...o});
export const mumWithBaby = (x: number, y: number, o: Parameters<typeof babyInArms>[2] = {}): DrawItem[] =>
  babyInArms(x, y, {who: mum, blanket: SISTER_PINK, mood: 'smile', ...o});

/* ----------------------------------- the child's drawing ----------------------------------- */

export type Member = 'mum' | 'dad' | 'boy' | 'baby';
export type DrawnMember = {who: Member; x: number; s?: number; sad?: boolean; y?: number};
const CRAYON: Record<Member, string> = {mum: RED, dad: '#3f6fc0', boy: '#3f9462', baby: '#d96f9a'};
const GRASS = '#4e9a52';

/** a seeded wobble, so a crayon line shakes the same way every frame */
const rngOf = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** a crayon stroke from (x0, y0) to (x1, y1): not quite straight, as a small hand draws it */
const wob = (r: () => number, x0: number, y0: number, x1: number, y1: number, amt = 0.06) => {
  const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1), k = (r() - 0.5) * 2 * amt * L;
  return `M${f1(x0)} ${f1(y0)} Q${f1((x0 + x1) / 2 + nx * k)} ${f1((y0 + y1) / 2 + ny * k)} ${f1(x1)} ${f1(y1)}`;
};
/** a crayon ring: a lumpy circle that does not quite close, the end running over the start */
const lumpy = (r: () => number, cx: number, cy: number, rad: number) => {
  const n = 16, a0 = r() * Math.PI * 2;
  let d = '';
  for (let i = 0; i <= n + 1; i++) {
    const a = a0 + (i / n) * Math.PI * 2, q = rad * (1 + (r() - 0.5) * 0.12);
    d += `${i ? 'L' : 'M'}${f1(cx + Math.cos(a) * q)} ${f1(cy + Math.sin(a) * q)} `;
  }
  return d;
};
/** colouring-in: a zigzag scribble across a box, kept inside `clip` */
const scribble = (r: () => number, x0: number, y0: number, x1: number, y1: number) => {
  let d = `M${f1(x0)} ${f1(y0)}`;
  for (let y = y0, k = 0; y < y1; y += 9 + r() * 4, k++) d += ` L${f1(k % 2 ? x0 - 4 : x1 + 4)} ${f1(y + 5)}`;
  return d;
};
/** a hand as a five-year-old draws it: a stick arm ending in three or four spread fingers */
const fingers = (x: number, y: number, dir: number, len: number, n = 4) =>
  Array.from({length: n}, (_, i) => { const a = (-0.9 + (1.8 * i) / (n - 1)) * 0.9; return `M${f1(x)} ${f1(y)} l${f1(dir * Math.cos(a) * len)} ${f1(Math.sin(a) * len)}`; }).join(' ');

/**
 * One crayon figure as a five-year-old draws it, standing on (x, g), H tall: a big round head (dot
 * eyes, a wide U smile, pink cheeks; a frown if sad), a coloured-in body (mum a triangle dress, dad a
 * square shirt, him a small T-shirt, the baby a round bundle), stick arms straight out with spread
 * fingers (so neighbours hold hands), stick legs with flat feet, and hair by who it is. Every line
 * wobbles a little.
 */
const crayonFigure = (m: DrawnMember, g: number, H: number, seed: number): DrawItem[] => {
  const r = rngOf(seed * 7919 + 13);
  const c = CRAYON[m.who], h = H * (m.s ?? 1), x = m.x, y = m.y ?? g, w = Math.max(4.5, h * 0.03);
  const R = h * 0.2, hy = y - h + R, neck = hy + R, hip = y - h * 0.34, arm = neck + h * 0.1, reach = h * 0.3;
  const shoe = h * 0.06;
  const face = `${circ(x - R * 0.36, hy - R * 0.12, R * 0.09)} ${circ(x + R * 0.36, hy - R * 0.12, R * 0.09)}`;
  const mouth = m.sad ? `M${f1(x - R * 0.38)} ${f1(hy + R * 0.55)} Q${f1(x)} ${f1(hy + R * 0.18)} ${f1(x + R * 0.38)} ${f1(hy + R * 0.55)}`
    : `M${f1(x - R * 0.5)} ${f1(hy + R * 0.18)} Q${f1(x)} ${f1(hy + R * 0.85)} ${f1(x + R * 0.5)} ${f1(hy + R * 0.18)}`;
  const cheeks = `${circ(x - R * 0.6, hy + R * 0.28, R * 0.13)} ${circ(x + R * 0.6, hy + R * 0.28, R * 0.13)}`;
  // the body outline and the box it is coloured in
  const bw = m.who === 'mum' ? h * 0.2 : m.who === 'dad' ? h * 0.13 : m.who === 'boy' ? h * 0.13 : h * 0.15;
  const bodyBot = m.who === 'mum' ? hip + h * 0.06 : hip;
  const body = m.who === 'mum' ? `M${f1(x)} ${f1(neck - 2)} L${f1(x - bw)} ${f1(bodyBot)} L${f1(x + bw)} ${f1(bodyBot)} Z`
    : m.who === 'baby' ? lumpy(r, x, (neck + hip) / 2, (hip - neck) / 2 + 3)
    : `M${f1(x - bw)} ${f1(neck)} L${f1(x + bw)} ${f1(neck + 2)} L${f1(x + bw * 0.95)} ${f1(bodyBot)} L${f1(x - bw * 1.02)} ${f1(bodyBot)} Z`;
  // the baby gets short stubby legs from under her round body, so she stands on the grass too
  const legTop = m.who === 'baby' ? hip + 2 : bodyBot;
  const legs = [-1, 1].map((sg) => {
    const lx = x + sg * bw * (m.who === 'baby' ? 0.4 : 0.45), fx = lx + sg * h * 0.02;
    return `${wob(r, lx, legTop, fx, y - 2)} M${f1(fx)} ${f1(y - 2)} l${f1(sg * shoe)} 0`;
  }).join(' ');
  const ay = arm + h * 0.02;
  const arms = `${wob(r, x - bw * 0.8, arm, x - reach, ay, 0.05)} ${wob(r, x + bw * 0.8, arm, x + reach, ay, 0.05)} ${fingers(x - reach, ay, -1, h * 0.045)} ${fingers(x + reach, ay, 1, h * 0.045)}`;
  const hair = m.who === 'mum'
    ? [-1, 1].map((sg) => `M${f1(x + sg * R * 0.9)} ${f1(hy - R * 0.5)} L${f1(x + sg * R * 1.2)} ${f1(hy + R * 0.4)} L${f1(x + sg * R * 1.0)} ${f1(hy + R * 0.9)} L${f1(x + sg * R * 1.3)} ${f1(hy + R * 1.6)}`).join(' ') +
      ` M${f1(x - R)} ${f1(hy - R * 0.35)} Q${f1(x - R * 0.2)} ${f1(hy - R * 1.5)} ${f1(x + R)} ${f1(hy - R * 0.35)}`
    : m.who === 'dad' ? [-0.6, -0.3, 0, 0.3, 0.6].map((t) => `M${f1(x + t * R)} ${f1(hy - R * 0.95)} l${f1(t * R * 0.5)} ${f1(-R * 0.45)}`).join(' ')
    : m.who === 'boy' ? `M${f1(x - R * 0.95)} ${f1(hy - R * 0.3)} Q${f1(x - R * 0.6)} ${f1(hy - R * 1.25)} ${f1(x + R * 0.1)} ${f1(hy - R * 1.05)} Q${f1(x + R * 0.8)} ${f1(hy - R * 1.2)} ${f1(x + R * 0.95)} ${f1(hy - R * 0.3)} M${f1(x - R * 0.4)} ${f1(hy - R * 1.1)} l${f1(R * 0.2)} ${f1(R * 0.4)} M${f1(x + R * 0.2)} ${f1(hy - R * 1.08)} l${f1(R * 0.15)} ${f1(R * 0.38)}`
    : `M${f1(x)} ${f1(hy - R)} q${f1(R * 0.35)} ${f1(-R * 0.5)} ${f1(R * 0.05)} ${f1(-R * 0.65)}`;
  const box = body;
  return [
    {d: body, color: c, w, fill: '#fdf6ec'},
    {d: scribble(r, x - bw - 6, neck - 4, x + bw + 6, bodyBot + 4), color: c, w: w * 0.55, opacity: 0.55, clip: box},
    ...(legs ? [{d: legs, color: c, w}] : []),
    {d: arms, color: c, w},
    {d: lumpy(r, x, hy, R), color: c, w, fill: '#fdf6ec'},
    {d: cheeks, color: '#f2a7a0', fill: '#f2a7a0', w: 1, opacity: 0.7},
    {d: hair, color: m.who === 'dad' || m.who === 'boy' ? INK : '#7a4a2a', w: w * 0.85},
    {d: `${face} ${mouth}`, color: INK, w: w * 0.6},
  ];
};

/**
 * A child's crayon drawing of the family on a sheet (top left x, y; w by h; turned rot about its
 * middle): the members standing on a green line of grass, a sun in a corner. `arcs` joins every two
 * heads with a red arc, the further apart the higher, and `count` numbers them (1, 2, 3 ...), so the
 * loves can be counted: three people make three, four make six.
 */
export const familyDrawing = (x: number, y: number, w: number, h: number, members: DrawnMember[],
  o: {arcs?: boolean; count?: boolean; sun?: boolean; /** the sun smaller and further into the corner (arcs will be drawn over this drawing) */ sunTucked?: boolean; rot?: number; figureH?: number; arcColor?: string} = {}): DrawItem[] => {
  const cx = x + w / 2, cy = y + h / 2, rot = o.rot ?? 0;
  const P = (d: string) => (rot ? place(d, {x: cx, y: cy, rot}) : place(d, {x: cx, y: cy}));
  // members' x are 0..1 across the sheet; drawn in the sheet's own frame, centred on 0, 0
  const g = h / 2 - h * 0.12, H = o.figureH ?? h * 0.42;
  const loc = (m: DrawnMember): DrawnMember => ({...m, x: -w / 2 + m.x * w, y: m.y !== undefined ? -h / 2 + m.y * h : undefined});
  const figs = members.map(loc);
  const out: DrawItem[] = [{d: P(rr(-w / 2, -h / 2, w, h, 4)), fill: '#fdfbf4', w: 4}];
  // the sun with a face, well inside the corner (its rays clear of the edges)
  if (o.sun !== false) {
    const tuck = o.arcs || o.sunTucked, sr = h * (tuck ? 0.06 : 0.07), ins = tuck ? 2.3 : 2.9, sx = -w / 2 + sr * ins, sy = -h / 2 + sr * ins, rs = rngOf(5);
    out.push({d: P(lumpy(rs, sx, sy, sr)), color: AMBER, fill: '#f5d564', w: 5},
      {d: P(Array.from({length: 9}, (_, k) => { const a = (k / 9) * Math.PI * 2 + 0.2, r0 = sr * 1.35, r1 = sr * (1.85 + (k % 2) * 0.25);
        return `M${f1(sx + Math.cos(a) * r0)} ${f1(sy + Math.sin(a) * r0)} L${f1(sx + Math.cos(a) * r1)} ${f1(sy + Math.sin(a) * r1)}`; }).join(' ')), color: AMBER, w: 4.5},
      {d: P(`${circ(sx - sr * 0.35, sy - sr * 0.15, 3)} ${circ(sx + sr * 0.35, sy - sr * 0.15, 3)} M${f1(sx - sr * 0.4)} ${f1(sy + sr * 0.2)} Q${f1(sx)} ${f1(sy + sr * 0.6)} ${f1(sx + sr * 0.4)} ${f1(sy + sr * 0.2)}`), color: '#b77a12', w: 3});
  }
  // the grass: a green line with little blades sticking up, as children draw it
  const rg = rngOf(3);
  let grass = `M${f1(-w / 2 + 18)} ${f1(g)} L${f1(w / 2 - 18)} ${f1(g + 2)}`;
  for (let gx = -w / 2 + 26; gx < w / 2 - 24; gx += 18 + rg() * 10) grass += ` M${f1(gx)} ${f1(g + 1)} l${f1((rg() - 0.5) * 8)} ${f1(-10 - rg() * 10)}`;
  out.push({d: P(grass), color: GRASS, w: 4.5});
  figs.forEach((m, i) => { for (const it of crayonFigure(m, g, H, i + 1)) out.push({...it, d: P(it.d!), ...(it.clip ? {clip: P(it.clip)} : {})}); });
  if (o.arcs) {
    // each head: its centre and radius (as crayonFigure draws it: R = 0.2 of the figure's height)
    const heads = figs.map((m) => { const hh = H * (m.s ?? 1), R = hh * 0.2; return {x: m.x, y: (m.y ?? g) - hh + R, R}; });
    const arcs: DrawItem[] = [];
    let n = 0;
    // neighbours first (low arcs), then one apart, then the two ends (the highest)
    for (let hop = 1; hop < heads.length; hop++) for (let i = 0; i + hop < heads.length; i++) {
      const a = heads[i], b = heads[i + hop];
      // leave each head from a point on its top, fanned towards the other one (further pairs wider)
      const ang = (deg: number) => (deg * Math.PI) / 180;
      // neighbours leave low on the side of the head, the furthest pair straight from the top
      const spread = [0, 55, 28, 6][Math.min(hop, 3)];
      const fa = ang(-90 + spread), fb = ang(-90 - spread);
      const ax = a.x + Math.cos(fa) * a.R, ay = a.y + Math.sin(fa) * a.R;
      const bx = b.x + Math.cos(fb) * b.R, by = b.y + Math.sin(fb) * b.R;
      // the apex rises a fixed step per hop over the higher end; a quadratic's control point sits
      // twice as far above as its apex
      const apex = Math.min(ay, by) - h * [0, 0.08, 0.25, 0.42][Math.min(hop, 3)];
      // never up into the sheet's top edge (its number stands over the apex)
      const apexIn = Math.max(apex, -h / 2 + h * 0.1);
      const cy2 = 2 * apexIn - (ay + by) / 2, mx = (ax + bx) / 2;
      n++;
      arcs.push({d: P(`M${f1(ax)} ${f1(ay)} Q${f1(mx)} ${f1(cy2)} ${f1(bx)} ${f1(by)}`), color: o.arcColor ?? RED, w: 4.5, speed: 120});
      if (o.count) arcs.push({text: String(n), x: cx + mx, y: cy + apexIn - 10, size: Math.max(26, h * 0.055), color: o.arcColor ?? RED, center: true});
    }
    out.push(...arcs);
  }
  return out;
};

/* ----------------------------------- the cake ----------------------------------- */

/**
 * A round cake seen from above (centre cx, cy; radius r) cut into slices: `shares` (any numbers, as
 * parts of the whole) go clockwise from the top; slice `mine` is tinted red, `labels` are written in
 * the slices. Five candles stand along the back rim.
 */
export const cake = (cx: number, cy: number, r: number, shares: number[], o: {mine?: number; labels?: string[]; labelSize?: number} = {}): DrawItem[] => {
  const s = r / 250, y = cy - 22 * s;
  const P = (d: string) => place(d, {x: cx, y, s});
  const cream = '#fff3dc', blush = '#f4b7ae';
  const out: DrawItem[] = [
    // Blue china, with a rolled lip.
    {d: P('M-300 131 A300 129 0 0 0 300 131 A300 119 0 0 0 -300 131 Z'), fill: '#9abdc9', w: 5},
    {d: P('M-300 131 A300 123 0 1 1 300 131 A300 123 0 1 1 -300 131 Z'), fill: '#dcecef', w: 5},
    {d: P('M-281 130 A281 113 0 0 0 281 130'), w: 3, opacity: 0.55},
    // Sponge and strawberry jam.
    {d: P('M-250 0 L-250 127 A250 116 0 0 0 250 127 L250 0 Z'), fill: '#f4ca89', w: 5},
    {d: P('M-249 62 A249 116 0 0 0 249 62 L249 83 A249 116 0 0 1 -249 83 Z'), fill: '#ef9592', w: 3.5},
    {d: P('M-234 135 l4 5 M-188 171 l7 2 M-121 194 l3 -4 M-66 223 l6 -2 M14 211 l4 3 M80 222 l5 -4 M144 192 l4 2 M202 167 l5 -5 M232 132 l2 3'), color: '#ad673e', w: 3, opacity: 0.65},
    // Uneven lobes of icing hanging over the lip.
    {d: P('M-250 0 C-255 44 -239 42 -234 59 C-229 99 -204 98 -205 79 C-206 58 -179 91 -165 101 C-146 114 -164 145 -139 146 C-118 147 -133 109 -106 123 Q-81 136 -60 133 C-40 130 -53 161 -32 162 C-9 163 -24 134 0 137 Q25 141 49 134 C75 128 53 168 79 165 C104 162 82 121 112 121 C152 121 153 89 173 96 C201 109 193 64 215 68 C239 73 253 26 250 0 Z'), fill: cream, w: 4.5},
    {d: P('M-250 0 A250 116 0 1 1 250 0 A250 116 0 1 1 -250 0 Z'), fill: cream, w: 5},
  ];

  const total = shares.reduce((a, b) => a + b, 0);
  const pi = Math.PI;
  const point = (a: number, k = 1, drop = 0) => `${f1(250 * k * Math.sin(a))} ${f1(drop - 116 * k * Math.cos(a))}`;
  const cuts: DrawItem[] = [], labels: DrawItem[] = [];
  let start = 0;
  shares.forEach((share, i) => {
    const fraction = share / total, end = start + fraction * 2 * pi;
    const mine = i === o.mine, color = mine ? RED : INK;
    if (mine) {
      // Only the front semicircle has a visible vertical face.
      const left = Math.max(start, pi / 2), right = Math.min(end, 1.5 * pi);
      if (right > left) {
        out.push({d: P(`M${point(left)} A250 116 0 0 1 ${point(right)} l0 127 A250 116 0 0 0 ${point(left, 1, 127)} Z`), fill: blush, color, opacity: 0.55, w: 4});
      }
      out.push({d: P(`M0 0 L${point(start)} A250 116 0 ${fraction > 0.5 ? 1 : 0} 1 ${point(end)} Z`), fill: blush, color, w: 4});
    }
    if (shares.length > 1) {
      const front = start > pi / 2 && start < 1.5 * pi;
      const red = mine || (i + shares.length - 1) % shares.length === o.mine;
      cuts.push({d: P(`M0 0 L${point(start)}${front ? ' l0 127' : ''}`), color: red ? RED : INK, w: 4.5});
    }
    const text = o.labels?.[i];
    if (text) {
      const mid = (start + end) / 2, thin = fraction < 0.12;
      const size = o.labelSize ?? 40;
      const x = 250 * Math.sin(mid), h = -116 * Math.cos(mid);
      const offset = thin ? 65 : 0, k = thin ? 1 : 0.54;
      const length = Math.hypot(x, h);
      if (thin) labels.push({d: P(`M${point(mid, 0.84)} L${point(mid, 1 + 38 / length)}`), color, w: 3.5});
      labels.push({text, x: cx + s * x * (k + offset / length), y: y + s * h * (k + offset / length) + size * 0.29, size, color, center: true});
    }
    start = end;
  });
  out.push(...cuts,
    {d: P('M-218 -9 l10 5 M-148 51 l10 -3 M-72 80 l7 6 M50 86 l11 -3 M135 59 l7 -7 M204 -21 l10 4 M69 -76 l7 5'), color: RED, w: 5},
    {d: P('M-201 22 l7 -6 M-100 72 l8 -3 M-13 95 l9 -5 M106 68 l8 3 M195 21 l9 4 M-81 -77 l8 4'), color: '#679da5', w: 5},
    {d: P('M-184 37 l8 2 M-39 90 l6 -4 M83 80 l5 -6 M174 37 l8 -2 M-158 -52 l6 -5 M145 -55 l9 4'), color: '#e69d36', w: 5},
  );
  // Leave a gap at the back for the little slice and its pointer.
  for (const [x, h, tilt, stripe] of [
    [-182, -65, -6, RED], [-112, -87, 3, '#5896a8'], [31, -95, -3, RED],
    [109, -84, 5, '#5896a8'], [183, -63, 7, RED],
  ] as const) {
    const C = (d: string) => P(place(d, {x, y: h, rot: tilt}));
    out.push(
      {d: C('M-10 0 L-10 -58 Q0 -64 10 -58 L10 0 Q0 6 -10 0 Z'), fill: '#fffaf0', w: 4},
      {d: C('M-7 -39 L7 -49 M-7 -21 L7 -31 M-6 -4 L7 -13'), color: stripe, w: 5},
      {d: C('M0 -61 l-1 -9'), w: 3.5},
      {d: C('M0 -69 C-21 -71 -9 -91 4 -104 C2 -89 24 -74 0 -69 Z'), fill: '#ffd36e', w: 4},
      {d: C('M-2 -76 Q-5 -80 0 -86'), color: '#ec883e', w: 3.5},
    );
  }
  return [...out, ...labels];
};

/* ----------------------------------- the finger ----------------------------------- */

/**
 * A close-up (centre x, y; size s): a child's finger comes in from the left, and a baby's tiny hand,
 * in a pink sleeve from below, holds on to it: the palm under the finger, four little fingers curled
 * over its top, the thumb round the near side.
 */
export const fingerGrip = (x: number, y: number, s = 1): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const SKIN = '#fdf1e6';
  return [
    // From the big knuckle to the tip, then back around the three curled fingers.
    {d: P('M-246 -20 C-184 -26 -176 -93 -69 -93 C-42 -93 -28 -83 -4 -82 C72 -79 152 -84 213 -75 C262 -68 258 -18 212 -14 C143 -8 75 -7 8 -1 C54 16 42 60 11 64 C34 93 5 122 -24 117 C-35 161 -104 157 -144 133 C-186 108 -201 108 -242 116 Z'), fill: SKIN, w: 5.5},
    {d: P('M8 -1 Q-15 -9 -48 -3 M11 64 Q-10 48 -54 55 M-24 117 Q-41 100 -79 99'), w: 4.5},
    {d: P('M196 -64 C242 -68 244 -27 198 -26 Q190 -44 196 -64 Z M32 -62 Q25 -48 32 -32 M130 -30 Q127 -24 132 -18 M-182 28 Q-175 44 -180 61'), w: 3, opacity: 0.6},
    // His thumb folds across the curled fingers.
    {d: P('M-162 -36 C-140 -78 -93 -70 -61 -41 L-25 -7 C2 19 -28 58 -59 40 C-73 31 -82 14 -107 9 Q-128 6 -139 -6'), fill: SKIN, w: 5},
    {d: P('M-59 17 Q-53 3 -39 -1 C-16 13 -32 38 -49 27 Z M-84 -4 Q-82 -16 -68 -23'), w: 3, opacity: 0.6},
    // A soft blue cuff around his wrist.
    {d: P('M-304 -31 Q-270 -44 -225 -42 C-204 -39 -227 -3 -221 50 C-219 96 -198 124 -217 133 Q-260 150 -299 149 Q-318 70 -304 -31 Z'), fill: BOY_JUMPER, w: 5},
    {d: P('M-249 -41 Q-267 50 -238 139'), w: 3.5, opacity: 0.6},
    // Her fingertips hook down over the far edge, each at a different angle.
    {d: P('M68 -75 C69 -109 100 -110 100 -79 L94 -56 C89 -35 60 -40 65 -61 Z'), fill: SKIN, w: 4.5},
    {d: P('M96 -83 C102 -121 137 -115 133 -78 L126 -47 C119 -23 87 -31 92 -58 Z'), fill: SKIN, w: 4.5},
    {d: P('M131 -83 C139 -117 170 -104 166 -77 L159 -50 C152 -25 121 -35 126 -58 Z'), fill: SKIN, w: 4.5},
    {d: P('M164 -78 C171 -102 198 -88 191 -65 L185 -51 C177 -32 151 -43 159 -63 Z'), fill: SKIN, w: 4.5},
    {d: P('M73 -69 Q79 -65 86 -66 M101 -64 Q110 -59 119 -61 M135 -66 Q143 -61 153 -62 M168 -69 Q174 -65 181 -65'), w: 2.5, opacity: 0.6},
    // Her palm cups the underside. The thumb overlaps his finger on our side.
    {d: P('M179 -11 C197 10 192 32 220 54 L152 119 C134 78 84 84 75 37 Q69 16 77 -6 Q125 -8 179 -11'), fill: SKIN, w: 5},
    {d: P('M145 27 C118 18 115 -7 97 -24 C79 -43 53 -24 61 1 C68 24 86 43 109 45'), fill: SKIN, w: 4.5},
    {d: P('M72 -6 C68 -22 84 -26 92 -12 Q89 -3 77 1 Z M87 18 Q92 11 101 10 M145 75 Q170 72 185 50'), w: 3, opacity: 0.6},
    // A little turned pink sleeve.
    {d: P('M145 104 Q197 78 211 37 C224 21 243 48 244 60 C280 69 307 109 316 144 Q290 202 220 221 Q182 208 162 150 C139 145 121 116 145 104 Z'), fill: SISTER_PINK, w: 5},
    {d: P('M162 150 Q224 118 244 60 M197 143 Q206 167 224 176'), w: 3.5, opacity: 0.6},
    heart(x + 290 * s, y - 190 * s, 1.4 * s),
  ];
};

/* ----------------------------------- the bed ----------------------------------- */

/**
 * A child tucked in bed (the bed's middle at x, the floor at g; size s), as Twelve Notes' sick bed
 * draws it: the face on the pillow turned to us and tipped a little, the neck from under the chin
 * into the blanket, the blanket up to the chin. `table` puts a bedside table by the head with these
 * things standing on its top (given the top's y).
 */
export const childInBed = (x: number, g: number, s = 1, o: {mood?: Parameters<typeof stickHead>[3]['mood']; blanket?: string; table?: (top: number, cx: number) => DrawItem[]} = {}): DrawItem[] => {
  const X = (v: number) => x + v * s, Y = (v: number) => g + v * s;
  const hx = X(-182), hy = Y(-150);
  return [
    ...(o.table ? [
      {d: `${rr(X(-388), Y(-112), 112 * s, 16 * s, 4)} ${rr(X(-378), Y(-96), 92 * s, 96 * s, 4)}`, fill: PAPER, w: 5},
      {d: `M${X(-368)} ${Y(-50)} L${X(-296)} ${Y(-50)} M${X(-342)} ${Y(-72)} L${X(-322)} ${Y(-72)}`, w: 3.5},
      ...o.table(Y(-112), X(-332)),
    ] : []),
    {d: `M${X(-260)} ${g} L${X(-260)} ${Y(-170)} M${X(260)} ${g} L${X(260)} ${Y(-110)}`, w: 6},
    {d: rr(X(-260), Y(-110), 520 * s, 50 * s, 10), fill: PAPER, w: 6},
    {d: rr(X(-240), Y(-152), 96 * s, 42 * s, 20), fill: PAPER, w: 5},
    {d: `M${hx + 12 * s} ${hy + 24 * s} L${X(-136)} ${Y(-126)}`, w: 6},
    ...stickHead(0, 0, 30 * s, {mood: o.mood ?? 'closed', hair: 'side' as 'tufts', child: true}).map((it) => (it.d ? {...it, d: place(it.d, {x: hx, y: hy, rot: -12})} : it)),
    {d: `M${X(-140)} ${Y(-110)} C${X(-140)} ${Y(-140)} ${X(-110)} ${Y(-150)} ${X(-70)} ${Y(-146)} C${X(20)} ${Y(-160)} ${X(160)} ${Y(-156)} ${X(250)} ${Y(-112)}`, fill: o.blanket ?? BOY_JUMPER, w: 5.5},
  ];
};
