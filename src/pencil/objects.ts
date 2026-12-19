// Detailed everyday objects (pure, no React), drawn the way the stories draw: outlined, lightly
// filled, and shaded with pencil hatching kept inside each shape (a clipped item, see draw.ts `clip`).
// Shared by every story and the sandbox, so a cup or a pencil looks the same wherever it appears.
//
//   teacup   a teacup on its saucer: rim and the tea inside it, a ring handle, hatching on the side
//            away from the light (the light from the upper left, as the desk's), steam if hot
//   pencil   a sharpened yellow pencil: three facets lit, middle and shaded, the metal band with
//            its ridges, the eraser, the bare wood cone with its scalloped edge, the lead
import type {DrawItem} from './draw';
import {AMBER, INK, PAPER, RED} from './art';
import {warpPath} from '@remotion/paths';
import {circ, ellipse, place, rr} from './geo';

const f1 = (n: number) => n.toFixed(1);

/**
 * Hatching inside an outline: parallel strokes `gap` apart at `deg` degrees across the box
 * [x0, y0, x1, y1], clipped to `clip`; `from` 0..1 starts them part way across the box (shade only
 * the far side), measured along the strokes' normal.
 */
export const hatch = (clip: string, box: [number, number, number, number], o: {deg?: number; gap?: number; from?: number; w?: number; opacity?: number; speed?: number} = {}): DrawItem => {
  const [x0, y0, x1, y1] = box;
  const a = ((o.deg ?? 60) * Math.PI) / 180, gap = o.gap ?? 12;
  const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
  let d = '';
  for (let t = -R + (o.from ?? 0) * 2 * R; t <= R; t += gap) {
    d += `M${f1(cx + nx * t - ux * R)} ${f1(cy + ny * t - uy * R)} L${f1(cx + nx * t + ux * R)} ${f1(cy + ny * t + uy * R)} `;
  }
  return {d, clip, w: o.w ?? 2.6, opacity: o.opacity ?? 0.55, speed: o.speed ?? 520};
};

/** a teacup on its saucer, the saucer's foot at (x, y), s its size (1: a cup about 120 wide) */
/** `shade`: pencil hatching on the side away from the light (off: flat, as the films draw) */
export const teacup = (x: number, y: number, s = 1, o: {steam?: boolean; tea?: string; shade?: boolean; eyeLevel?: boolean; empty?: boolean} = {}): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  // the cup stands down in the saucer's well (its foot at the saucer's middle, the saucer's near rim
  // in front of it): the cup's own shapes are drawn 12 lower than the saucer's centre line
  const Q = (d: string) => place(d, {x, y: y + 12 * s, s});
  const body = 'M-60 -118 C-58 -50 -36 -22 0 -20 C36 -22 58 -50 60 -118 Z';
  const out: DrawItem[] = [
    // the saucer (at eye level only its edge shows, a flat lens)
    {d: P(ellipse(0, -10, 108, o.eyeLevel ? 8 : 20)), fill: PAPER, w: 5},
    // the well the cup stands in: under the cup, so only its near curve shows round the foot
    ...(o.eyeLevel ? [] : [{d: P(ellipse(0, -12, 46, 9)), w: 3, opacity: 0.55} as DrawItem]),
    // the cup's body, its foot ring, the handle as a ring, the rim and the tea inside
    {d: Q(body), fill: PAPER, w: 5.5},
    // the handle: a ring whose ends meet the cup's side (the side runs x 59 at y -100, 47 at y -52)
    {d: Q('M59 -100 C100 -106 104 -48 47 -52 Z M57 -86 C82 -88 84 -64 52 -66'), fill: PAPER, w: 4.5},
    // seen from above: the rim as an ellipse and the tea inside; at eye level (a cup on a shelf
    // straight in front of you): the rim a thin line, nothing inside it showing
    ...(o.eyeLevel
      ? [{d: Q('M-60 -118 C-30 -112 30 -112 60 -118'), w: 4} as DrawItem]
      : [{d: Q(ellipse(0, -118, 60, 13)), fill: PAPER, w: 5} as DrawItem,
        // the tea, or (empty) the cup's inside wall going down into it
        o.empty ? {d: Q('M-50 -116 C-30 -108 30 -108 50 -116'), w: 3, opacity: 0.5} as DrawItem : {d: Q(ellipse(0, -114, 50, 8)), fill: o.tea ?? '#b07a4a', fillOpacity: 0.75, w: 3} as DrawItem]),
  ];
  if (o.shade) {
    // the side away from the light, and the cup's shadow on the saucer
    out.push(hatch(Q(body), [x + 10 * s, y - 108 * s, x + 64 * s, y - 6 * s], {deg: 62, gap: 9 * s, w: 2.4 * Math.max(1, s * 0.8)}));
    out.push(hatch(P('M10 -22 C40 -24 80 -20 96 -12 C70 -2 30 0 10 -4 Z'), [x + 4 * s, y - 26 * s, x + 100 * s, y], {deg: 20, gap: 7 * s, w: 2, opacity: 0.45}));
  }
  if (o.steam) out.push({d: Q('M-18 -140 C-32 -160 -4 -176 -18 -200 M14 -140 C0 -162 28 -178 14 -206'), w: 3.5, opacity: 0.55});
  return out;
};

/**
 * A sharpened yellow pencil from its eraser end (x, y) towards its point at angle `deg` (0: to the
 * right), `len` long (the painted body; the cone and the lead come after it), `s` its size (a pencil
 * held by a figure is about 0.3).
 */
export const pencil = (x: number, y: number, len = 420, deg = -40, s = 1): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, rot: deg, s});
  const h = 18; // half the pencil's width
  // the pen thins with the pencil (a fixed 5 pen on a pencil held in a hand, s 0.3, fills it with ink)
  const W = (w: number) => Math.max(1.2, w * Math.min(1, Math.sqrt(s)));
  const small = s < 0.5; // too small for the band's ridges and the facet lines: they would only smudge
  const out: DrawItem[] = [
    // the eraser and the metal band with its ridges
    {d: P(`M-58 ${-h} L-6 ${-h} L-6 ${h} L-58 ${h} C-70 ${h} -70 ${-h} -58 ${-h} Z`), fill: '#e58b9a', w: W(5)},
    {d: P(`M-6 ${-h - 2} L36 ${-h - 2} L36 ${h + 2} L-6 ${h + 2} Z`), fill: '#c9ccd1', w: W(5)},
  ];
  if (!small) out.push({d: P(`M6 ${-h - 2} L6 ${h + 2} M16 ${-h - 2} L16 ${h + 2} M26 ${-h - 2} L26 ${h + 2}`), w: 2.5, opacity: 0.7});
  // the painted body: three facets, the near one lit, the far one shaded
  out.push({d: P(`M36 ${-h} L${len} ${-h} L${len} ${h} L36 ${h} Z`), fill: '#f2c14e', w: W(5)});
  if (!small) out.push({d: P(`M36 -6 L${len} -6 M36 6 L${len} 6`), w: 2.5, opacity: 0.6});
  out.push(
    {d: P(`M36 6 L${len} 6 L${len} ${h} L36 ${h} Z`), fill: '#d99a2b', fillOpacity: 0.6, w: 0.1},
    // the bare wood cone, its edge scalloped by the sharpener, and the lead
    {d: P(`M${len} ${-h} Q${len + 8} -10 ${len + 4} -6 Q${len + 12} 0 ${len + 4} 6 Q${len + 8} 10 ${len} ${h} L${len + 86} 3 L${len + 86} -3 Z`), fill: '#ecd3ad', w: W(5)},
    {d: P(`M${len + 62} -7 L${len + 100} -1 L${len + 100} 1 L${len + 62} 7 Z`), fill: INK, w: W(3)},
  );
  return out;
};

/** a newspaper, a few sheets stacked (centre x, foot y; s its size): the sheets under it showing
 *  evenly down and to the right, the front page laid out on a grid of three columns (x -84..80):
 *  the masthead in handwriting, a rule, the headline over the first two columns, a photo, columns of
 *  print, a small chart going up in the last column */
export const newspaper = (x: number, y: number, s = 1, title = 'DAILY NEWS'): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const COL = [-84, -26, 32], CW = 48; // the three columns' left edges and width
  const print = (c: number, y0: number, n: number) => Array.from({length: n}, (_, i) => `M${COL[c]} ${y0 + i * 10} L${COL[c] + (i === n - 1 ? CW * 0.6 : CW)} ${y0 + i * 10}`).join(' ');
  return [
    // the sheets under it, each one offset the same way: 6 down and 6 right
    {d: P('M-84 -154 L104 -154 L104 12 L-84 12 Z'), fill: '#dcdad4', w: 4},
    {d: P('M-90 -160 L98 -160 L98 6 L-90 6 Z'), fill: '#e8e6e0', w: 4},
    // the front page
    {d: P('M-96 -166 L92 -166 L92 0 L-96 0 Z'), fill: '#f5f3ee', w: 5},
    {text: title, x: x - 2 * s, y: y - 136 * s, size: 30 * s, center: true, color: '#3a3f47'},
    {d: P('M-84 -126 L80 -126'), w: 4},
    {d: P(`M${COL[0]} -112 L${COL[1] + CW} -112`), w: 7},                 // the headline, two columns
    {d: P(`M${COL[0]} -98 L${COL[1] + CW * 0.6} -98`), w: 4, opacity: 0.8},
    {d: P(`${print(0, -82, 7)}`), w: 2, opacity: 0.7},
    {d: P(`M${COL[1]} -86 L${COL[1] + CW} -86 L${COL[1] + CW} -50 L${COL[1]} -50 Z`), fill: '#9ea4ab', w: 3}, // the photo
    {d: P(print(1, -38, 3)), w: 2, opacity: 0.7},
    {d: P(print(2, -112, 6)), w: 2, opacity: 0.7},
    // the small chart in the last column
    {d: P(`M${COL[2] + 4} -12 L${COL[2] + 4} -24 M${COL[2] + 16} -12 L${COL[2] + 16} -30 M${COL[2] + 28} -12 L${COL[2] + 28} -36 M${COL[2] + 40} -12 L${COL[2] + 40} -44`), w: 5},
    {d: P(`M${COL[2] + 2} -34 C${COL[2] + 14} -40 ${COL[2] + 26} -48 ${COL[2] + 44} -54 M${COL[2] + 38} -56 L${COL[2] + 44} -54 L${COL[2] + 42} -48`), w: 2.5},
  ];
};

/** an old television set on its legs (centre x, foot y; s its size): a wooden cabinet, the rounded
 *  screen with a glint, two knobs, the speaker grille, rabbit-ear antennas */
export const television = (x: number, y: number, s = 1): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  return [
    {d: P('M-40 -160 L-82 -236 M40 -160 L86 -242'), w: 4},
    {d: P('M-82 -236 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M86 -242 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0'), fill: '#3a3f47', w: 3},
    {d: P('M-24 -160 C-24 -176 24 -176 24 -160 Z'), fill: '#6b5a48', w: 4},
    {d: P('M-110 -160 L110 -160 L110 -24 L-110 -24 Z'), fill: '#a9784e', w: 6},
    {d: P('M-96 -146 C-96 -150 30 -150 30 -146 L30 -40 C30 -36 -96 -36 -96 -40 Z'), fill: '#7d8a8f', w: 5},
    {d: P('M-80 -132 C-60 -138 -30 -138 -16 -130'), color: '#fff', w: 5, opacity: 0.7},   // the glint
    {d: P('M70 -132 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M70 -98 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0'), fill: '#e9e2d0', w: 4},
    {d: P('M48 -72 L94 -72 M48 -62 L94 -62 M48 -52 L94 -52'), w: 3},
    {d: P('M-80 -24 L-90 0 M80 -24 L90 0'), w: 6},
  ];
};

/**
 * A child's crayon picture pinned up by a red magnet (top-left x, y; w x h; turned `rot` degrees): a
 * sun, a house or a flower, scaled to fit inside the paper with a margin all round and kept below the
 * magnet, so nothing runs off the sheet or touches the magnet.
 */
export const kidPicture = (x: number, y: number, w: number, h: number, kind: 'sun' | 'house' | 'flower', rot = 0): DrawItem[] => {
  const cx = x + w / 2, cy = y + h / 2;
  // each picture's own extent [x0, y0, x1, y1] in its drawing units
  const EXT = {sun: [-68, -68, 68, 68], house: [-68, -60, 68, 54], flower: [-30, -48, 30, 58]} as const;
  const [ex0, ey0, ex1, ey1] = EXT[kind];
  const top = 26, side = 16, bottom = 14; // the room left round it: the magnet takes the top
  const k = Math.min((w - 2 * side) / (ex1 - ex0), (h - top - bottom) / (ey1 - ey0));
  const ax = -(ex0 + ex1) / 2, ay = -h / 2 + top + (h - top - bottom) / 2 - ((ey0 + ey1) / 2) * k;
  // the picture in the paper's own frame (centre at 0, 0), turned with the paper
  const A = (d: string) => place(place(d, {x: ax * k, y: ay, s: k}), {x: cx, y: cy, rot});
  const P = (d: string) => place(d, {x: cx, y: cy, rot});
  const pen = (n: number) => Math.max(3, n * k);
  const art: DrawItem[] = kind === 'sun'
    ? [{d: A(circ(0, 0, 34)), color: AMBER, fill: '#f5d564', w: pen(8)}, {d: A('M0 -46 v-20 M0 46 v20 M-46 0 h-20 M46 0 h20 M-34 -34 l-14 -14 M34 34 l14 14 M34 -34 l14 -14 M-34 34 l-14 14'), color: AMBER, w: pen(7)}]
    : kind === 'house'
      ? [{d: A('M-50 50 L-50 -6 L50 -6 L50 50 Z'), color: RED, fill: '#f0a39b', w: pen(7)}, {d: A('M-64 -2 L0 -56 L64 -2'), color: '#7a4a2a', w: pen(8)}, {d: A('M-10 50 L-10 18 L14 18 L14 50'), color: '#3f6fc0', w: pen(6)}]
      : [{d: A('M0 56 L0 0'), color: '#4e9a52', w: pen(7)}, {d: A(circ(0, -18, 26)), color: '#b25bc9', fill: '#e2b0ef', w: pen(7)}, {d: A(circ(0, -18, 9)), color: AMBER, fill: '#f5d564', w: pen(5)}];
  return [
    {d: P(rr(-w / 2, -h / 2, w, h, 4)), fill: '#fdfbf4', w: 4},
    ...art,
    {d: P(circ(0, -h / 2 + 8, 9)), color: RED, fill: RED, w: 3},
  ];
};

/**
 * A window seen from inside (bottom-middle of the frame at x, y; s its size), with what is outside it
 * (`view`, drawn in the window's own units: x -96..96, y -156..-14, the glass) behind the glass: a pale
 * sky, the view, then the bars and the frame over it and the sill under it, so it reads as through the
 * window, not stuck on it.
 */
export const windowView = (x: number, y: number, s = 1, view: DrawItem[] = []): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  return [
    {d: P(rr(-110, -170, 220, 170, 8)), fill: '#e9dcc4', w: 6},
    {d: P(rr(-96, -156, 192, 142, 4)), fill: '#e6eef8', w: 4.5},
    ...view.map((it) => (it.d ? {...it, d: P(it.d), w: (it.w ?? 5) * Math.min(1, s)} : it)),
    {d: P('M0 -156 L0 -14 M-96 -85 L96 -85'), w: 6},
    {d: P('M-126 0 L126 0 L126 14 L-126 14 Z'), fill: '#e9dcc4', w: 5},
  ];
};

/**
 * A dog standing side on, facing right (its feet at x, y; s its size), drawn as one flowing silhouette
 * like a cartoon dog: the head with pricked ears and a muzzle, the neck flowing into a level back and a
 * deep chest, the waist tucked up, the near front leg straight down from the chest and the near hind
 * leg with a full thigh bending at the stifle and the hock; the far legs behind it, darker. A light
 * blaze on the chest and the muzzle, a tail curling up, a red collar with a gold tag. `lead`: where its
 * lead goes (a hand), if it is held.
 */
export const dog = (x: number, y: number, s = 1, o: {fur?: string; patch?: string; light?: string; lead?: {x: number; y: number}} = {}): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const fur = o.fur ?? '#c98a52', light = o.light ?? '#f1d9b4', far = '#9c6438', ear = '#e8a59a';
  // the outline from the head down: it starts and ends inside the head, which is drawn over it
  const body = 'M126 -204 C112 -212 102 -220 96 -228 '
    + 'C86 -222 76 -196 58 -176 C46 -164 30 -160 0 -160 C-40 -160 -70 -160 -88 -154 C-102 -148 -110 -134 -112 -112 '
    + 'C-112 -90 -102 -78 -98 -62 C-100 -44 -108 -24 -104 -6 L-104 0 L-78 0 C-74 -6 -80 -10 -86 -10 '
    + 'C-88 -26 -84 -44 -78 -58 C-72 -70 -70 -84 -62 -96 C-40 -104 -10 -106 20 -100 C34 -98 42 -96 48 -92 '
    + 'C52 -64 54 -30 54 -8 L54 0 L82 0 C86 -6 80 -10 76 -10 C74 -40 74 -70 76 -96 '
    + 'C86 -118 98 -146 106 -166 C112 -178 118 -192 126 -204 Z';
  const out: DrawItem[] = [
    // the tail, curling up from the rump
    {d: P('M-96 -150 C-120 -164 -132 -190 -118 -214 C-112 -222 -102 -220 -104 -210'), tube: 16, inner: fur, w: 4.5},
    // the far legs, behind and darker
    {d: P('M34 -96 C38 -64 40 -30 40 -8 L40 0 L64 0 C66 -6 62 -10 58 -10 C56 -40 56 -70 58 -98 Z'), fill: far, w: 4.5},
    {d: P('M-70 -92 C-80 -70 -70 -56 -66 -44 C-70 -30 -74 -16 -72 -6 L-72 0 L-48 0 C-46 -6 -52 -10 -56 -10 C-58 -26 -54 -44 -50 -58 C-46 -72 -48 -86 -54 -98 Z'), fill: far, w: 4.5},
    // the dog itself, one outline
    {d: P(body), fill: fur, w: 5.5},
    // the light blaze down the front of the chest, the belly line
    // a soft patch of lighter fur, no outline of its own (an outline made it read as a strap)
    {d: P('M103 -166 C95 -146 83 -118 73 -97 C64 -99 56 -105 54 -112 C68 -130 86 -152 97 -170 Z'), fill: light, color: light, w: 0.5},
    {d: P('M-60 -98 C-30 -104 0 -104 30 -100'), color: '#9c6438', w: 2.5},
    // the near hind thigh's curve
    {d: P('M-112 -112 C-106 -96 -92 -86 -76 -84'), w: 3},
    // the head, bigger than the silhouette's: the far ear behind, the skull, the near ear, the light muzzle
    {d: P('M132 -248 L146 -288 C156 -276 158 -262 154 -246 Z'), fill: far, w: 4},
    {d: P('M94 -214 C94 -246 120 -258 144 -252 C160 -246 168 -230 166 -214 C164 -198 148 -186 126 -186 C106 -186 94 -198 94 -214 Z'), fill: fur, w: 5},
    {d: P('M108 -244 L98 -290 C116 -282 130 -268 132 -250 Z'), fill: fur, w: 4.5},
    {d: P('M106 -254 L102 -278 C112 -272 120 -264 122 -254 Z'), fill: ear, w: 2.5},
    {d: P('M150 -224 C168 -226 186 -218 188 -206 C188 -192 174 -188 158 -190 C146 -192 142 -202 144 -212 Z'), fill: light, w: 4.5},
    {d: P(ellipse(136, -224, 6, 7)), fill: INK, w: 2.5},
    {d: P('M134 -226 m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0'), fill: '#fff', w: 0.5},
    {d: P('M126 -238 C132 -244 142 -244 146 -238'), w: 3},
    {d: P(ellipse(186, -210, 8, 6)), fill: INK, w: 3},
    {d: P('M184 -196 C176 -190 166 -190 160 -196'), w: 3},
    {d: P('M168 -193 C168 -180 178 -178 180 -190'), color: RED, fill: '#f08a8a', w: 2.5},
    // the collar round the neck and its tag at the throat
    {d: P('M78 -206 C90 -196 100 -184 110 -168'), color: RED, w: 10, clip: P('M94 -232 C86 -222 76 -196 58 -176 L106 -166 C110 -174 116 -184 124 -192 Z')},
    {d: P('M108 -162 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0'), color: '#a98417', fill: '#e8c24a', w: 3},
    // toes
    {d: P('M60 -2 L60 -8 M66 -2 L66 -8 M72 -2 L72 -8 M-98 -2 L-98 -8 M-92 -2 L-92 -8 M-86 -2 L-86 -8'), w: 2},
  ];
  // led from in front: the lead hangs in a soft curve from the hand to the collar, under the chin
  if (o.lead) {
    const cx = x + 108 * s, cy = y - 164 * s;
    const sag = Math.max(o.lead.y, cy) + 40 * s;
    out.push({d: `M${o.lead.x} ${o.lead.y} Q${(o.lead.x + cx) / 2} ${sag} ${cx} ${cy}`, color: RED, w: 4});
  }
  return out;
};

/** the spiral's loops as the real sketchbook has them (Surfaces.tsx): small grey metal capsules with a dark edge */
const loops = (pts: {x: number; y: number}[], along: 'h' | 'v', s = 1): DrawItem[] => {
  const w = along === 'v' ? 34 * s : 12 * s, h = along === 'v' ? 12 * s : 34 * s;
  return [{d: pts.map((p) => rr(p.x - w / 2, p.y - h / 2, w, h, Math.min(w, h) / 2)).join(' '), fill: '#b8bec6', color: '#4a4540', w: 3}];
};
/** the sketchbook closed, lying flat (top-left x, y; w x h): its black board, the spiral's loops along
 *  the top edge, a red ribbon `bow` round it as a present if asked */
export const sketchbookClosed = (x: number, y: number, w = 300, h = 220, o: {bow?: boolean} = {}): DrawItem[] => {
  const n = Math.max(5, Math.round(w / 34));
  const out: DrawItem[] = [
    {d: rr(x, y, w, h, 8), fill: '#3e3a36', w: 5.5},
    ...loops(Array.from({length: n}, (_, k) => ({x: x + 22 + (k * (w - 44)) / (n - 1), y})), 'h', Math.min(1, h / 160)),
  ];
  if (o.bow) {
    // the ribbon runs up between two of the spiral's loops (never over one)
    const step = (w - 44) / (n - 1), k = Math.round((w * 0.62 - 22) / step - 0.5);
    const rx = x + 22 + (k + 0.5) * step;
    out.push(
      {d: `M${f1(rx)} ${y} L${f1(rx)} ${y + h} M${x} ${y + h * 0.42} L${x + w} ${y + h * 0.42}`, color: RED, w: 9},
      {d: place('M0 0 C-50 -46 -70 6 0 0 C50 -46 70 6 0 0 M0 0 L-28 40 M0 0 L26 42', {x: rx, y: y + h * 0.42}), color: RED, w: 7, fill: '#f3b4ac'},
    );
  }
  return out;
};
/** the sketchbook open (top-left x, y; w x h for both pages): two pages and the spiral's loops down the middle */
export const sketchbookOpen = (x: number, y: number, w: number, h: number): DrawItem[] => {
  const n = Math.max(5, Math.round(h / 34));
  return [
    // the two white pages first, then the black board only as a rim round them (never a black block)
    {d: `M${x} ${y} L${x + w / 2 - 6} ${y} L${x + w / 2 - 6} ${y + h} L${x} ${y + h} Z M${x + w / 2 + 6} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x + w / 2 + 6} ${y + h} Z`, fill: '#f4eee2', w: 4},
    {d: rr(x - 7, y - 7, w + 14, h + 14, 8), color: '#3e3a36', w: 9},
    ...loops(Array.from({length: n}, (_, k) => ({x: x + w / 2, y: y + 16 + (k * (h - 32)) / (n - 1)})), 'v', Math.min(1, w / 400)),
  ];
};

/** the sketchbook on a table, seen from the front, being shut (spine at x, the table top at y): the
 *  pages lying flat to the left of the spine, the cover hinged at the spine coming down over them (almost
 *  shut), its spiral at the hinge, and arcs over it showing the swing */
export const sketchbookClosing = (x: number, y: number, s = 1): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  return [
    {d: P('M-134 2 L4 2 L4 -2 L-134 -2 Z'), fill: '#3e3a36', w: 3},                       // the back board
    {d: P('M-130 -2 L0 -2 L0 -12 L-128 -12 Z'), fill: '#f4eee2', w: 4},                   // the pages, flat
    // the cover, almost down: a dark wedge hinged at the spine, its free edge just above the pages
    {d: P('M4 -6 L-134 -46 L-136 -36 L0 4 Z'), fill: '#3e3a36', w: 4.5},
    {d: P(rr(-6, -14, 12, 8, 4)), fill: '#b8bec6', color: '#4a4540', w: 2.5},          // the spiral at the hinge
    // the swing: arcs over the cover, from where it stood up to where it is landing
    {d: P('M-20 -70 C-60 -86 -110 -82 -146 -58 M-30 -96 C-74 -112 -130 -104 -162 -76'), w: 3.5, opacity: 0.6},
    {d: P('M-146 -58 L-136 -70 M-146 -58 L-132 -54'), w: 3.5, opacity: 0.6},
  ];
};

/**
 * A drawing that looks like it is melting (`amount` 0..1): everything sags, more the lower it is, and
 * spreads out at the bottom into a puddle, the rim drooping in waves; drops run down from the low points.
 * `box`: the drawing's [x0, top, x1, bottom], the bottom being where it stands.
 */
export const melting = (items: DrawItem[], box: [number, number, number, number], amount: number): DrawItem[] => {
  if (amount <= 0) return items;
  const [x0, top, x1, bottom] = box, cx = (x0 + x1) / 2, H = bottom - top, W = x1 - x0;
  const f = ({x, y}: {x: number; y: number}) => {
    const t = Math.max(0, Math.min(1, (y - top) / H));
    const wave = Math.sin((x - x0) / (W / 5)) * 0.5 + 0.5;
    // the top slumps down (most at the wave's crests, so the rim droops in lobes), the lower part
    // bulges out and spreads into a puddle
    return {x: x + (x - cx) * 0.45 * amount * t * t, y: y + amount * H * (0.06 + 0.3 * wave) * (1 - t) * (1 - t) + amount * H * 0.04 * t};
  };
  const out = items.map((it) => (it.d ? (() => { try { return {...it, d: warpPath(it.d!, f, {interpolationThreshold: 10})}; } catch { return it; } })() : it));
  // drops running down: from the rim's low points, and off the saucer's edge
  // a drip: a thin tongue running down from the edge, swelling into a round drop at its end
  const drop = (px: number, py: number, len: number, r: number) =>
    `M${px - r * 0.45} ${py} C${px - r * 0.5} ${py + len * 0.6} ${px - r} ${py + len - r} ${px - r} ${py + len} A${r} ${r} 0 1 0 ${px + r} ${py + len} C${px + r} ${py + len - r} ${px + r * 0.5} ${py + len * 0.6} ${px + r * 0.45} ${py}`;
  const k = H * amount, r = Math.max(6, W * 0.03);
  for (const [dx, dy, len] of [[-0.2, 0.36, 0.36], [0.16, 0.42, 0.26], [-0.46, 1.02, 0.18]] as const)
    out.push({d: drop(cx + W * dx, top + H * dy + (dy < 1 ? k * 0.12 : 0), k * len, r), w: 4.5, fill: PAPER});
  return out;
};

/**
 * A small cottage at night (its ground line's middle at x, y; s its size): a tiled roof in rows of
 * shingles with a ridge and gutters, a brick chimney with smoke, plank walls, two windows with frames,
 * sills and curtains (`lit`: which ones glow), a panelled door with a knob, a step and a lamp over it,
 * a path, a low fence and bushes. A quiet house: by default one window lit.
 */
export const cottage = (x: number, y: number, s = 1, o: {lit?: [boolean, boolean]; smoke?: boolean} = {}): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const lit = o.lit ?? [false, true];
  const GLOW = '#ffe6a6', DARK = '#7d8590', WALL = '#efe4cf', ROOF = '#b8705a', WOOD = '#a9784e';
  let tiles = '';
  for (let r = 0; r < 4; r++) {
    const ty = -290 + r * 32, half = 70 + r * 44;
    for (let tx = -half + (r % 2) * 18; tx < half - 10; tx += 36) tiles += `M${tx} ${ty + 30} q18 10 36 0 `;
  }
  let planks = '';
  for (let py = -190; py < -10; py += 26) planks += `M-178 ${py} L178 ${py} `;
  let bricks = '';
  for (let by = -330; by < -260; by += 14) bricks += `M100 ${by} L140 ${by} M${by % 28 ? 120 : 110} ${by} L${by % 28 ? 120 : 110} ${by + 14} `;
  const win = (cx: number, glow: boolean): DrawItem[] => [
    {d: P(rr(cx - 50, -170, 100, 90, 4)), fill: glow ? GLOW : DARK, w: 5},
    {d: P(`M${cx} -170 L${cx} -80 M${cx - 50} -125 L${cx + 50} -125`), w: 4},
    // curtains drawn half across
    {d: P(`M${cx - 46} -166 C${cx - 30} -140 ${cx - 36} -110 ${cx - 46} -84 Z M${cx + 46} -166 C${cx + 30} -140 ${cx + 36} -110 ${cx + 46} -84 Z`), fill: glow ? '#f3b4ac' : '#9aa1ab', w: 3},
    {d: P(rr(cx - 60, -80, 120, 12, 3)), fill: WOOD, w: 4},
  ];
  return [
    // smoke from the chimney
    ...(o.smoke !== false ? [{d: P('M120 -350 C100 -380 140 -400 116 -430 C96 -456 130 -476 112 -500'), w: 4, opacity: 0.5} as DrawItem] : []),
    {d: P('M100 -340 L140 -340 L140 -250 L100 -250 Z'), fill: '#c8806a', w: 5},
    {d: P(bricks), w: 2, opacity: 0.6},
    {d: P('M94 -350 L146 -350 L146 -338 L94 -338 Z'), fill: '#8f5a48', w: 4},
    // the walls in planks, the roof over them
    {d: P('M-180 0 L-180 -200 L180 -200 L180 0 Z'), fill: WALL, w: 6},
    // the planks and the tiles kept inside the wall and the roof
    {d: P(planks), w: 2, opacity: 0.35, clip: P('M-176 -4 L-176 -196 L176 -196 L176 -4 Z')},
    {d: P('M-214 -192 L0 -338 L214 -192 Z'), fill: ROOF, w: 6},
    {d: P(tiles), w: 2.5, opacity: 0.55, clip: P('M-204 -196 L0 -332 L204 -196 Z')},
    {d: P('M-220 -190 L220 -190'), w: 7},                                    // the gutter
    {d: P('M-30 -318 L0 -338 L30 -318'), w: 5},                              // the ridge cap
    ...win(-108, lit[0]), ...win(108, lit[1]),
    // the door: panels, a knob, a step; the lamp over it
    {d: P('M-36 0 L-36 -136 C-36 -154 36 -154 36 -136 L36 0 Z'), fill: WOOD, w: 5},
    {d: P(`${rr(-24, -124, 48, 46, 4)} ${rr(-24, -66, 48, 54, 4)}`), w: 3.5, opacity: 0.8},
    {d: P(circ(22, -60, 5)), fill: '#e8c24a', w: 3},
    {d: P('M-52 0 L52 0 L56 14 L-56 14 Z'), fill: '#c9c2b4', w: 4},
    {d: P('M50 -152 L62 -152 L62 -132'), w: 3.5},
    {d: P('M54 -132 L70 -132 L66 -112 L58 -112 Z'), fill: GLOW, w: 3.5},
    // the front yard, on the door's line: the path runs straight from the step to the gap in the
    // middle of the fence; the fence the same on both sides (its posts mirrored, both ends alike);
    // a bush either side standing in the yard in front of the wall
    {d: P('M-48 14 L-66 120 M48 14 L66 120'), w: 3.5, opacity: 0.7},
    {d: P([-1, 1].map((sd) => {
      let d = `M${sd * 90} 86 L${sd * 306} 86 M${sd * 90} 112 L${sd * 306} 112 `;
      for (let k = 0; k < 8; k++) { const px = sd * (96 + k * 30); d += `M${px} 124 L${px} 74 `; }
      return d;
    }).join('')), w: 4},
    {d: P('M-226 48 C-252 42 -254 4 -226 -2 C-220 -28 -182 -28 -178 -2 C-150 2 -152 42 -178 48 Z'), fill: '#8fcf7e', color: '#3f8a45', w: 4},
    {d: P('M178 48 C152 42 150 4 178 -2 C182 -28 220 -28 226 -2 C254 4 252 42 226 48 Z'), fill: '#8fcf7e', color: '#3f8a45', w: 4},
  ];
};

/* ---------------- moved from "Never Too Late" ---------------- */

/** a wall calendar strip of `n` days (top-left x, y), the first `crossed` crossed out */
export const days = (x: number, y: number, n: number, crossed: number, cell = 92, row = 7): DrawItem[] => {
  const out: DrawItem[] = [];
  for (let i = 0; i < n; i++) {
    const cx = x + (i % row) * cell, cy = y + Math.floor(i / row) * cell;
    out.push({d: rr(cx, cy, cell - 12, cell - 12, 6), w: 4, speed: 260});
  }
  for (let i = 0; i < crossed; i++) {
    const cx = x + (i % row) * cell, cy = y + Math.floor(i / row) * cell;
    out.push({d: `M${cx + 16} ${cy + 16} L${cx + cell - 28} ${cy + cell - 28} M${cx + cell - 28} ${cy + 16} L${cx + 16} ${cy + cell - 28}`, color: RED, w: 5, speed: 220});
  }
  return out;
};
/** a window with a bird feeder hanging in it and a sparrow on the feeder's perch */
export const sparrow = (x: number, y: number, s = 1): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  return [
    {d: P('M-30 -6 L-58 -18 L-60 -10 L-54 -2 L-34 4 Z'), fill: '#7a5a3a', w: 3.5},                       // the tail feathers
    {d: P('M-34 -8 C-34 -32 -6 -40 14 -30 C24 -42 44 -38 46 -22 C48 -10 40 -4 30 -2 C24 14 0 18 -16 14 C-30 10 -36 2 -34 -8 Z'), fill: '#c9a37a', w: 4}, // the body and head
    {d: P('M-30 2 C-20 14 4 16 22 6 C10 12 -14 12 -30 2 Z'), fill: '#efe2cc', w: 2.5},                   // the pale belly
    {d: P('M-22 -18 C-10 -30 10 -28 16 -14 C8 -4 -8 -4 -22 -18 Z'), fill: '#8f6a44', w: 3},              // the wing
    {d: P('M-14 -16 L-6 -10 M-6 -20 L2 -12 M4 -20 L8 -12'), w: 2},                                         // its feather rows
    {d: P('M16 -36 C26 -42 40 -38 44 -28 C34 -34 24 -32 16 -36 Z'), fill: '#8a5a35', w: 2.5},            // the brown cap
    {d: P('M28 -12 C34 -8 40 -10 42 -16 C36 -14 32 -14 28 -12 Z'), fill: '#2f3338', w: 2},                // the black bib
    {d: P('M44 -24 L56 -20 L44 -16 Z'), fill: '#5a4630', w: 2.5},                                          // the beak
    {d: P('M33 -27 m-3.5 0 a3.5 3.5 0 1 0 7 0 a3.5 3.5 0 1 0 -7 0'), fill: INK, w: 1.5},
    {d: P('M34 -28 m-1 0 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0'), fill: '#fff', w: 0.5},
    {d: P('M-4 14 L-6 28 M6 14 L6 28 M-12 28 L0 28 M0 28 L12 28'), w: 3},                                   // the legs and toes
  ];
};
/** the window with the bird feeder hanging outside it and a sparrow on the feeder's perch, seen through the glass */
export const feederWindow = (x: number, y: number, s = 1): DrawItem[] => windowView(x, y, s, [
  {d: 'M28 -156 L28 -128', w: 3},
  {d: 'M4 -112 L28 -130 L52 -112 Z', fill: '#c99a66', w: 4},
  {d: 'M10 -112 L10 -78 L46 -78 L46 -112', fill: '#f3e9d6', w: 4},
  {d: 'M-4 -74 L60 -74', w: 4},
  ...sparrow(-30, -84, 0.62),
]);
/** an open sketchbook lying on the table, seen from the front (centre x, table top y) */
export const openBook = (x: number, y: number, w = 150): DrawItem[] => {
  const h = 16, g = 5; // how deep the pages look, the gap at the spine
  return [
    // its black boards, a little bigger than the pages
    {d: `M${x - w / 2 - 6} ${y + 2} L${x - w * 0.42} ${y - h - 4} L${x + w * 0.42} ${y - h - 4} L${x + w / 2 + 6} ${y + 2} Z`, fill: '#3e3a36', w: 3.5},
    // the two pages, rising a little to the spine
    {d: `M${x - w / 2} ${y - 1} L${x - w * 0.4} ${y - h} L${x - g} ${y - h - 2} L${x - g} ${y - 3} Z M${x + w / 2} ${y - 1} L${x + w * 0.4} ${y - h} L${x + g} ${y - h - 2} L${x + g} ${y - 3} Z`, fill: '#f4eee2', w: 3},
    // the spiral's loops down the middle
    {d: [y - h + 1, y - h / 2 - 1, y - 4].map((yy) => rr(x - 5, yy - 2.5, 10, 5, 2.5)).join(' '), fill: '#b8bec6', color: '#4a4540', w: 2},
  ];
};
/**
 * An open book lying on a surface, seen from the front and a little above (its bottom middle at x, y;
 * w wide): the hard cover under it, the two page blocks curving up from the cover to the spine, a few
 * lines of print on each page and, if given, the page number in the left page's lower corner.
 */
export const openNovel = (x: number, y: number, w = 200, o: {page?: string; cover?: string} = {}): DrawItem[] => {
  const h = w * 0.3, f = (n: number) => n.toFixed(1);
  const L = x - w / 2, R = x + w / 2;
  const P = (dx: number, dy: number) => `${f(x + dx * w)} ${f(y - dy * h)}`;
  const print = [0.3, 0.45, 0.6].map((t) => `M${P(-0.42, t + 0.06)} Q${P(-0.25, t + 0.16)} ${P(-0.08, t + 0.1)} M${P(0.08, t + 0.1)} Q${P(0.25, t + 0.16)} ${P(0.42, t + 0.06)}`).join(' ');
  return [
    // the cover: a thin board, a little wider than the pages
    {d: `M${f(L - 6)} ${f(y)} L${f(R + 6)} ${f(y)} L${f(R + 2)} ${f(y - 8)} L${f(L - 2)} ${f(y - 8)} Z`, fill: o.cover ?? '#8a5a44', w: 3.5},
    // the two page blocks: flat at the outer edges, rising in a curve to the spine
    {d: `M${f(L)} ${f(y - 8)} L${f(L)} ${f(y - 8 - h * 0.35)} C${P(-0.35, 1.05)} ${P(-0.12, 1.0)} ${P(0, 0.72)} L${P(0, 0.2)} C${P(-0.12, 0.42)} ${P(-0.32, 0.36)} ${f(L)} ${f(y - 8)} Z`, fill: '#fbf7ee', w: 3.5},
    {d: `M${f(R)} ${f(y - 8)} L${f(R)} ${f(y - 8 - h * 0.35)} C${P(0.35, 1.05)} ${P(0.12, 1.0)} ${P(0, 0.72)} L${P(0, 0.2)} C${P(0.12, 0.42)} ${P(0.32, 0.36)} ${f(R)} ${f(y - 8)} Z`, fill: '#fbf7ee', w: 3.5},
    // print
    {d: print, w: 2, opacity: 0.55},
    ...(o.page ? [{text: o.page, x: x - w * 0.4, y: y - h * 0.32, size: Math.max(24, w * 0.17), color: RED}] : []),
  ];
};
/** a round arrow: the same day again (an open ring going round clockwise, its head where it begins again) */
export const loop = (cx: number, cy: number, r: number): DrawItem[] => {
  const ry = r * 0.42, a0 = -Math.PI * 0.42, a1 = Math.PI * 1.42; // from just right of the top, round, to just left of it
  let d = '';
  for (let k = 0; k <= 48; k++) { const a = a0 + ((a1 - a0) * k) / 48; d += `${k ? 'L' : 'M'}${f1(cx + r * Math.cos(a))} ${f1(cy + ry * Math.sin(a))} `; }
  // the head at the end, pointing on along the ring (to the right at the top)
  const ex = cx + r * Math.cos(a1), ey = cy + ry * Math.sin(a1);
  return [
    {d, color: RED, w: 7},
    {d: `M${f1(ex - 6)} ${f1(ey - 24)} L${f1(ex + 26)} ${f1(ey + 2)} L${f1(ex - 8)} ${f1(ey + 22)}`, color: RED, w: 7},
  ];
};
/** the walks: a park bench, the bakery with its awning, the old bridge */
/** the park (bottom middle at x, y): a tree with a round crown, a park bench with a slatted back,
 *  armrests and iron legs, and a lamp post */
export const bench = (x: number, y: number, s = 1): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  return [
    // the tree behind the bench
    {d: P('M-112 0 L-108 -140 M-100 0 L-96 -140'), color: '#7a4a2a', w: 7},
    {d: P('M-170 -150 C-200 -170 -190 -230 -150 -236 C-150 -290 -80 -300 -60 -256 C-20 -270 4 -220 -20 -190 C0 -160 -30 -128 -70 -138 C-100 -120 -150 -122 -170 -150 Z'), color: '#3f8a45', fill: '#8fcf7e', w: 5},
    // the lamp post
    {d: P('M128 0 L128 -210'), w: 6}, {d: P('M112 -210 L144 -210 L136 -240 L120 -240 Z'), fill: '#fff2cf', w: 4.5}, {d: P('M120 0 L136 0'), w: 6},
    // the bench: back slats, the seat, armrests, legs
    {d: P('M-60 -98 L80 -98 L80 -86 L-60 -86 Z M-60 -78 L80 -78 L80 -66 L-60 -66 Z'), fill: '#c99a66', w: 4},
    {d: P('M-70 -44 L90 -44 L84 -32 L-64 -32 Z'), fill: '#b98a5c', w: 4.5},
    {d: P('M-56 -104 L-56 -44 M76 -104 L76 -44'), w: 5},
    {d: P('M-72 -60 C-72 -66 -48 -66 -48 -60 M68 -60 C68 -66 92 -66 92 -60 M-62 -60 L-62 -36 M82 -60 L82 -36'), w: 5},
    {d: P('M-58 -32 C-60 -16 -66 -6 -70 0 M78 -32 C80 -16 86 -6 90 0'), w: 6},
  ];
};
/** the bakery (bottom middle at x, y): a shop front with a striped awning and a BAKERY sign, a shop
 *  window with loaves and a croissant on shelves, a glass door with its handle, a pretzel sign hanging out */
export const bakery = (x: number, y: number, s = 1): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  // the awning's stripes: 11 equal bands from edge to edge (top -132..132, bottom -120..120), every
  // other one red, both end bands red, so it is the same on both sides
  let stripes = '';
  const N = 11, tx = (t: number) => -132 + 264 * t, bx = (t: number) => -120 + 240 * t;
  for (let k = 0; k < N; k += 2) stripes += `M${tx(k / N)} -176 L${tx((k + 1) / N)} -176 L${bx((k + 1) / N)} -146 L${bx(k / N)} -146 Z `;
  return [
    {d: P('M-120 0 L-120 -230 L120 -230 L120 0 Z'), fill: '#f3e9d6', w: 6},                       // the front
    {d: P('M-110 -226 L110 -226 L110 -186 L-110 -186 Z'), fill: '#7a4a2a', w: 4.5},                  // the sign board
    {text: 'BAKERY', x, y: y - 197 * s, size: 30 * s, center: true, color: '#fff2cf'},
    {d: P('M-132 -176 L132 -176 L120 -146 L-120 -146 Z'), fill: '#fdfbf4', w: 5},                    // the awning
    {d: P(stripes), color: RED, fill: '#e98c84', w: 2},
    {d: P('M-120 -146 Q-108 -134 -96 -146 Q-84 -134 -72 -146 Q-60 -134 -48 -146 Q-36 -134 -24 -146 Q-12 -134 0 -146 Q12 -134 24 -146 Q36 -134 48 -146 Q60 -134 72 -146 Q84 -134 96 -146 Q108 -134 120 -146'), color: RED, w: 3.5},
    // the shop window (x -104..10, its middle -47): two shelves, the bread centred on each, sitting on it
    {d: P('M-104 -120 L10 -120 L10 -34 L-104 -34 Z'), fill: '#fff2cf', w: 5},
    {d: P('M-104 -76 L10 -76'), w: 3.5},
    {d: P('M-88 -78 C-88 -100 -52 -100 -52 -78 Z M-42 -78 C-42 -100 -6 -100 -6 -78 Z'), fill: '#d6a15e', w: 3.5},
    // the cuts on the loaves, kept inside each loaf
    {d: P('M-80 -92 L-76 -84 M-70 -94 L-66 -86 M-34 -92 L-30 -84 M-24 -94 L-20 -86'), w: 2.5,
      clip: P('M-88 -78 C-88 -100 -52 -100 -52 -78 Z M-42 -78 C-42 -100 -6 -100 -6 -78 Z')},
    // below, on the same centres as above (-70 and -24): a round loaf and a croissant
    {d: P('M-88 -36 C-88 -58 -52 -58 -52 -36 Z'), fill: '#e2b06c', w: 3.5},
    {d: P('M-44 -38 C-46 -54 -34 -62 -24 -62 C-14 -62 -2 -54 -4 -38 C-10 -44 -16 -46 -24 -46 C-32 -46 -38 -44 -44 -38 Z'), fill: '#e2b06c', w: 3.5},
    {d: P('M-36 -58 L-31 -46 M-24 -62 L-24 -47 M-12 -58 L-17 -46'), w: 2.5,
      clip: P('M-44 -38 C-46 -54 -34 -62 -24 -62 C-14 -62 -2 -54 -4 -38 C-10 -44 -16 -46 -24 -46 C-32 -46 -38 -44 -44 -38 Z')},
    // the glass door with its handle and the step
    {d: P('M30 0 L30 -122 L96 -122 L96 0 Z'), fill: '#a9784e', w: 5},
    {d: P('M40 -112 L86 -112 L86 -50 L40 -50 Z'), fill: '#e6eef8', w: 3.5},
    {d: P('M84 -36 L84 -24'), w: 5},
    {d: P('M22 0 L104 0 L106 8 L20 8 Z'), fill: '#c9c2b4', w: 3.5},
    // the pretzel sign on its bracket
    {d: P('M120 -136 L162 -136 M150 -136 L150 -124'), w: 4},
    // a pretzel: two lobes whose ends cross in a twist at the top, a band along the bottom
    {d: P('M138 -96 C116 -102 118 -128 138 -127 C150 -126 156 -114 160 -100 M162 -96 C184 -102 182 -128 162 -127 C150 -126 144 -114 140 -100 M138 -96 C144 -90 156 -90 162 -96'), color: '#a9784e', w: 6},
  ];
};
export const bridge = (x: number, y: number): DrawItem[] => {
  const P = (d: string) => place(d, {x, y});
  // the stones round the arch: blocks between the arch and an outer arc
  let voussoirs = '';
  for (let k = 0; k <= 12; k++) {
    const a = Math.PI + (k / 12) * Math.PI;
    voussoirs += `M${(170 * Math.cos(a)).toFixed(1)} ${(110 * Math.sin(a)).toFixed(1)} L${(200 * Math.cos(a)).toFixed(1)} ${(140 * Math.sin(a)).toFixed(1)} `;
  }
  let posts = '';
  for (let px = -230; px <= 230; px += 46) posts += `M${px} -164 L${px} -196 `;
  let bricks = '';
  for (let r = 0; r < 3; r++) for (let px = -250 + (r % 2) * 20; px < 250; px += 40) bricks += `M${px} ${-150 + r * 16} L${px} ${-134 + r * 16} `;
  return [
    // the water under it (running out past both ends of the bridge) and its ripples
    {d: P('M-310 0 L310 0 L310 40 L-310 40 Z'), fill: '#d7e6f3', color: '#7fa7d6', w: 3},
    {d: P('M-200 18 q20 -8 40 0 q20 8 40 0 M40 26 q20 -8 40 0 q20 8 40 0 M-60 34 q16 -6 32 0'), color: '#7fa7d6', w: 3},
    // the bridge: stone face with the arch cut through it
    {d: P('M-270 0 L-270 -164 L270 -164 L270 0 L170 0 C170 -60 120 -110 0 -110 C-120 -110 -170 -60 -170 0 Z'), fill: '#d8d2c4', w: 5},
    {d: P(voussoirs), w: 2.5, opacity: 0.7},
    {d: P('M-200 0 C-200 -80 -130 -140 0 -140 C130 -140 200 -80 200 0'), w: 3, opacity: 0.7},
    {d: P(bricks), w: 2, opacity: 0.4, clip: P('M-268 -162 L268 -162 L268 -102 L-268 -102 Z')},
    // the shadow under the arch on the water
    {d: P('M-166 0 C-160 -50 -110 -98 0 -100 C110 -98 160 -50 166 0 Z'), fill: '#6b7480', fillOpacity: 0.25, w: 0.1},
    // the railing: a top rail on posts
    {d: P('M-250 -196 L250 -196 L250 -186 L-250 -186 Z'), fill: '#c99a66', w: 4},
    {d: P(posts), w: 5},
    // reeds on the banks, out past the bridge's ends and drawn after it, so the stone never hides them
    {d: P('M-302 0 L-304 -40 M-292 0 L-288 -34 M-282 0 L-286 -46 M300 0 L301 -42 M290 0 L286 -36 M281 0 L284 -30'), color: '#4e9a52', w: 3.5},
  ];
};
/** a present, flat and wrapped, ribbon and bow (centre x, y) */
export const present = (x: number, y: number): DrawItem[] => [
  {d: rr(x - 160, y - 110, 320, 220, 8), fill: '#cfe2f6', w: 6},
  {d: `M${x} ${y - 110} L${x} ${y + 110} M${x - 160} ${y} L${x + 160} ${y}`, color: RED, w: 10},
  {d: place('M0 0 C-60 -56 -84 8 0 0 C60 -56 84 8 0 0', {x, y: y - 110}), color: RED, fill: '#f3b4ac', w: 7},
];

/** the sketchbook just slammed shut, lying flat on a table seen from the front (its middle at x, the
 *  table top at y; s its size): the shut boards edge on with the pages between them, the spiral's
 *  loops along its near edge, and short thump lines either side (`thump: false`: just lying there) */
export const sketchbookShut = (x: number, y: number, s = 1, o: {thump?: boolean} = {}): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const out: DrawItem[] = [
    {d: P('M-92 0 L92 0 L92 -8 L-92 -8 Z'), fill: '#3e3a36', w: 3.5},
    {d: P('M-88 -8 L88 -8 L88 -14 L-88 -14 Z'), fill: '#f4eee2', w: 3},
    {d: P('M-92 -14 L92 -14 L92 -22 L-92 -22 Z'), fill: '#3e3a36', w: 3.5},
    {d: P([-66, -40, -14, 12, 38, 64].map((lx) => rr(lx - 4, -20, 8, 16, 4)).join(' ')), fill: '#b8bec6', color: '#4a4540', w: 2},
  ];
  // the thump lines (`thump: false` for the sketchbook just lying there)
  if (o.thump !== false) out.push({d: P('M-104 -10 L-124 -14 M-104 -22 L-122 -34 M104 -10 L124 -14 M104 -22 L122 -34'), w: 3.5, opacity: 0.7});
  return out;
};

/* ---------------- One More Plate (Christmas, 2026-12) ---------------- */

/** a dinner plate (its middle at x, the table top at y; s its size), in one of two views:
 * - 'side' (default): at eye level, as the films draw a table from the front: a flat lens of a plate
 *   standing on the table top (a thin rim, the curve of its underside down to a low foot); `food`
 *   a mound of it on top; no cutlery (lying flat, it would not show from there);
 * - 'above': seen from a little above, on its own (a title, a close look): the rim and a faint
 *   well, a fork on the left and a knife on the right, each a clear shape.
 * `glow`: the plate that waits: three short warm rays over it (not a ring round it). Fine lines:
 * a brush (paint.ts) doubles a line's width, so the plate keeps light outlines. */
export const plateSet = (x: number, y: number, s = 1, o: {food?: boolean; cutlery?: boolean; glow?: boolean; view?: 'side' | 'above'} = {}): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const out: DrawItem[] = [];
  if ((o.view ?? 'side') === 'side') {
    out.push(
      // the underside and the foot, then the rim over it
      // seen a little from above: the underside down to a low foot, the rim an open oval, a faint well
      {d: P('M-110 -22 C-100 -6 -60 0 -40 0 L40 0 C60 0 100 -6 110 -22 Z'), fill: PAPER, w: 3.5},
      {d: P(ellipse(0, -22, 110, 16)), fill: PAPER, w: 3.5},
      {d: P(ellipse(0, -22, 66, 8)), w: 2, opacity: 0.4},
    );
    if (o.food) out.push({d: P('M-54 -24 C-46 -58 46 -58 54 -24 C30 -16 -30 -16 -54 -24 Z'), fill: '#c98b4a', w: 3});
    if (o.glow) out.push({d: P('M-72 -50 L-86 -74 M0 -56 L0 -86 M72 -50 L86 -74'), color: AMBER, w: 4.5, opacity: 0.85});
    return out;
  }
  if (o.glow) out.push({d: P('M-90 -86 L-108 -112 M0 -98 L0 -130 M90 -86 L108 -112'), color: AMBER, w: 5, opacity: 0.85});
  out.push(
    {d: P(ellipse(0, -32, 104, 32)), fill: PAPER, w: 3.5},
    {d: P(ellipse(0, -33, 64, 18)), w: 2, opacity: 0.4},
  );
  if (o.food) out.push({d: P('M-40 -34 C-34 -56 34 -56 40 -34 C26 -24 -26 -24 -40 -34 Z'), fill: '#c98b4a', w: 3});
  if (o.cutlery !== false) out.push(
    // the fork: a handle, the neck widening into a head, three tines
    {d: P('M-146 -2 L-146 -50'), w: 4},
    {d: P('M-156 -50 C-156 -40 -136 -40 -136 -50 M-156 -50 L-156 -76 M-146 -50 L-146 -78 M-136 -50 L-136 -76'), w: 3},
    // the knife: a handle and a long blade, its edge on the right
    {d: P('M146 -2 L146 -40'), w: 5},
    {d: P('M142 -40 L142 -84 C152 -80 154 -56 150 -40 Z'), fill: '#d7dbe0', w: 2.5},
  );
  return out;
};

/** a painter's easel (its feet on the floor at y, its middle at x; s its size): three legs (two in
 *  front splayed, one behind), the ledge, the top clamp and a canvas on it. `canvas`: 'blank', or
 *  'painted' (a table with two plates on it, as the story's painting), or 'none'. */
export const easel = (x: number, y: number, s = 1, o: {canvas?: 'blank' | 'painted' | 'family' | 'none'} = {}): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const WOOD = '#c99a66';
  const out: DrawItem[] = [
    // the back leg first (behind the canvas), then the two front ones meeting at the top
    // a slat like the front ones (a single line tapers to a spike under the brush), darker: it stands back
    {d: P('M-5 -470 L32 0 L46 0 L7 -470 Z'), fill: '#a87a4c', w: 5},
    {d: P('M-14 -500 L-100 0 L-86 0 L-2 -500 Z'), fill: WOOD, w: 5},
    {d: P('M14 -500 L100 0 L86 0 L2 -500 Z'), fill: WOOD, w: 5},
    // the crossbar low down
    {d: P('M-80 -110 L80 -110'), w: 6},
  ];
  const c = o.canvas ?? 'blank';
  if (c !== 'none') {
    out.push({d: P(rr(-120, -440, 240, 190, 3)), fill: '#f6f1e6', w: 6});
    if (c === 'painted') out.push(
      // the painting: a table with a cloth, two plates, a candle
      {d: P('M-96 -300 L96 -300 L84 -278 L-84 -278 Z'), fill: '#f1e3c8', w: 3.5},
      {d: P(ellipse(-46, -306, 26, 6)), fill: PAPER, w: 3},
      {d: P(ellipse(46, -306, 26, 6)), fill: PAPER, w: 3},
      {d: P('M-4 -312 L-4 -350 L4 -350 L4 -312'), fill: '#f6f1e6', w: 3},
      {d: P('M0 -354 C-6 -362 0 -372 0 -372 C0 -372 6 -362 0 -354 Z'), color: AMBER, fill: AMBER, w: 3},
    );
    if (c === 'family') {
      // the finished painting: three people behind the table (him with his tufts, Mum with her bun,
      // his brother with side-parted hair), four plates, and the fourth one empty and glowing
      const figure = (fx: number, hair: string) => [
        {d: P(`M${fx - 17} -300 C${fx - 17} -322 ${fx + 17} -322 ${fx + 17} -300`), fill: '#c9b48e', w: 3},
        {d: P(circ(fx, -336, 13)), fill: '#f6f1e6', w: 3},
        {d: P(`${circ(fx - 4.5, -338, 1.6)} ${circ(fx + 4.5, -338, 1.6)}`), fill: INK, w: 1.5},
        {d: P(`M${fx - 5} -331 Q${fx} -327 ${fx + 5} -331`), w: 2},
        {d: P(hair), w: 2.6},
      ];
      out.push(
        ...figure(-75, 'M-79 -349 L-81 -357 M-75 -349 L-75 -358 M-71 -349 L-68 -357'),
        ...figure(-25, `${circ(-25, -353, 5)}`),
        ...figure(25, 'M13 -340 C13 -352 22 -351 37 -343 C33 -350 24 -353 15 -347'),
        {d: P('M-112 -300 L112 -300 L100 -278 L-100 -278 Z'), fill: '#f1e3c8', w: 3.5},
        ...[-75, -25, 25, 75].map((px) => ({d: P(ellipse(px, -305, 17, 4.5)), fill: PAPER, w: 2.6})),
        {d: P('M60 -318 L54 -328 M75 -320 L75 -332 M90 -318 L96 -328'), color: AMBER, w: 2.6, opacity: 0.9},
      );
    }
  }
  // the ledge the canvas stands on, and the clamp holding its top
  out.push(
    {d: P(rr(-140, -252, 280, 16, 3)), fill: WOOD, w: 5},
    {d: P(rr(-18, -462, 36, 26, 3)), fill: WOOD, w: 4.5},
  );
  return out;
};

/** snow falling over an area (its bottom middle at x, y; w by h; s its size): flakes as small
 *  six-pointed stars and dots, set out by a fixed pattern (`seed`), with a soft drift of snow along
 *  the bottom. Pure: the same seed always gives the same snow. */
export const snowfall = (x: number, y: number, w = 600, h = 420, o: {seed?: number; drift?: boolean; flakes?: number} = {}): DrawItem[] => {
  let sd = (o.seed ?? 7) * 7919 + 13;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const n = o.flakes ?? 26;
  const out: DrawItem[] = [];
  const stars: string[] = [], dots: string[] = [];
  for (let i = 0; i < n; i++) {
    const fx = x - w / 2 + rnd() * w, fy = y - h + rnd() * (h - 60);
    if (rnd() < 0.45) {
      const r = 9 + rnd() * 7;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3 + 0.3;
        stars.push(`M${(fx - Math.cos(a) * r).toFixed(1)} ${(fy - Math.sin(a) * r).toFixed(1)} L${(fx + Math.cos(a) * r).toFixed(1)} ${(fy + Math.sin(a) * r).toFixed(1)}`);
      }
    } else dots.push(circ(fx, fy, 3 + rnd() * 3));
  }
  out.push({d: stars.join(' '), color: '#8fa9c4', w: 3});
  out.push({d: dots.join(' '), color: '#8fa9c4', fill: '#eef4fa', w: 2.5});
  if (o.drift !== false) out.push({d: `M${x - w / 2} ${y} C${x - w / 4} ${y - 34} ${x - w / 8} ${y - 8} ${x} ${y - 22} C${x + w / 6} ${y - 40} ${x + w / 3} ${y - 6} ${x + w / 2} ${y} Z`, fill: '#f4f8fc', color: '#8fa9c4', w: 4});
  return out;
};

/** a small car side on (its wheels on the road at y, its middle at x; s its size; facing right,
 *  `flip` for left): body, roof and windows, two wheels with hubs, a headlight. `snow`: a cap of
 *  snow on the roof and the bonnet. */
export const car = (x: number, y: number, s = 1, o: {colour?: string; snow?: boolean; lights?: boolean} = {}): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const body = o.colour ?? '#b8463a';
  const out: DrawItem[] = [
    {d: P('M-170 -40 L-170 -86 C-170 -96 -160 -100 -150 -100 L-96 -100 L-60 -150 L60 -150 L104 -100 L156 -96 C170 -94 176 -84 176 -72 L176 -40 Z'), fill: body, w: 6},
    {d: P('M-86 -104 L-54 -142 L-4 -142 L-4 -104 Z M6 -104 L6 -142 L54 -142 L88 -104 Z'), fill: '#d8e6f2', w: 4},
    {d: P('M-4 -100 L-4 -46'), w: 3.5, opacity: 0.7},
    {d: P(circ(-104, -36, 34)), fill: '#3e3a36', w: 5},
    {d: P(circ(108, -36, 34)), fill: '#3e3a36', w: 5},
    {d: P(circ(-104, -36, 12) + ' ' + circ(108, -36, 12)), fill: '#b9bcc0', w: 3},
    {d: P(rr(160, -84, 16, 14, 4)), fill: o.lights ? '#ffe7a3' : PAPER, w: 3},
  ];
  if (o.lights) out.push({d: P('M184 -84 L260 -102 M184 -76 L264 -76 M184 -68 L260 -50'), color: AMBER, w: 4, opacity: 0.7});
  if (o.snow) out.push({d: P('M-62 -150 C-40 -166 40 -168 62 -150 Z M104 -100 C120 -110 150 -106 160 -96 Z'), fill: '#f4f8fc', color: '#8fa9c4', w: 3.5});
  return out;
};

/**
 * The Christmas wafer (oplatek), lying flat, seen from the front (its middle at x, its bottom at y;
 * s its size; 300 x 180 at s 1): thin and white, an embossed scalloped border inside its edge and an
 * embossed nativity in the middle (a stable roof, the manger, the star over it), all pressed into
 * it, so drawn faint. `broken`: snapped across, the right piece pulled a little away and turned, its
 * jagged edge matching the left piece's.
 */
export const christmasWafer = (x: number, y: number, s = 1, o: {broken?: boolean} = {}): DrawItem[] => {
  const W = 150, H = 180;
  // the break: a jagged line from the top to the bottom, a little right of the middle
  const crack = [[34, -H], [22, -150], [40, -122], [18, -92], [36, -60], [16, -30], [30, 0]];
  const crackD = (rev: boolean) => (rev ? [...crack].reverse() : crack).map(([cx, cy]) => `L${cx} ${cy}`).join(' ');
  const whole = `M${-W} ${-H} L${W} ${-H} L${W} 0 L${-W} 0 Z`;
  const left = `M${-W} ${-H} ${crackD(false)} L${-W} 0 Z`;
  const right = `M${W} ${-H} L${W} 0 ${crackD(true)} Z`;
  // the embossing: scallops along an inner border, then the nativity
  let sc = '';
  const ix = W - 16, top = -H + 16, bot = -16, r = 8;
  for (let px = -ix; px < ix - 1; px += 2 * r) sc += `M${px} ${top} A${r} ${r} 0 0 1 ${px + 2 * r} ${top} M${px} ${bot} A${r} ${r} 0 0 0 ${px + 2 * r} ${bot} `;
  for (let py = top; py < bot - 1; py += 2 * r) sc += `M${-ix} ${py} A${r} ${r} 0 0 0 ${-ix} ${py + 2 * r} M${ix} ${py} A${r} ${r} 0 0 1 ${ix} ${py + 2 * r} `;
  const frame = `M${-ix} ${top} L${ix} ${top} L${ix} ${bot} L${-ix} ${bot} Z`;
  const stable = 'M-62 -40 L-62 -96 L0 -126 L62 -96 L62 -40 M-76 -90 L0 -134 L76 -90';
  const manger = 'M-30 -62 L30 -62 L22 -44 L-22 -44 Z M-26 -44 L-34 -36 M26 -44 L34 -36 M-14 -70 C-6 -80 6 -80 14 -70';
  const starD = 'M0 -168 L4 -156 L16 -156 L6 -149 L10 -137 L0 -144 L-10 -137 L-6 -149 L-16 -156 L-4 -156 Z';
  const emboss = (xf: {x: number; y: number; s: number; rot?: number}, clipD: string): DrawItem[] => {
    const P = (d: string) => place(place(d, {rot: xf.rot ?? 0}), {x: xf.x, y: xf.y, s: xf.s});
    const clip = P(clipD);
    return [
      {d: P(clipD), fill: '#f8f3e6', color: '#9c8a6c', w: 2.5},
      {d: P(sc), color: '#b7a684', w: 1.4, opacity: 0.55, clip},
      {d: P(frame), color: '#b7a684', w: 1.2, opacity: 0.4, clip},
      {d: P(`${stable} ${manger}`), color: '#a8966f', w: 1.8, opacity: 0.5, clip},
      {d: P(starD), color: '#a8966f', w: 1.4, opacity: 0.55, fill: '#efe4c8', clip},
    ];
  };
  if (!o.broken) return emboss({x, y, s}, whole);
  // the right piece pulled 16 right and 4 up, turned 4 degrees about the bottom of the break
  return [
    ...emboss({x: x - 8 * s, y, s}, left),
    ...emboss({x: x + 8 * s, y: y - 4 * s, s, rot: 4}, right),
  ];
};

/**
 * A front door in its frame, at the scale of the films' people (its sill's middle at x, y; s its
 * size; 240 x 490 at s 1, a head taller than a grown-up at the stories' 1.2): the frame, and either
 * the door shut (two panels, a knob) or `open`: swung in on its left hinge, seen edge-on, the warm
 * light of the hall inside, a little of it spilling onto the step.
 */
export const doorway = (x: number, y: number, s = 1, o: {open?: boolean; swing?: boolean} = {}): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const FRAME = '#a8784c', LEAF = '#d9a874', PANEL = '#cf9a64';
  // `swing`: only what changes when a shut door opens (painted over the shut one, its frame kept):
  // no frame of its own, so the brush never goes round the frame a second time
  const out: DrawItem[] = o.swing ? [] : [
    // the frame: the opening 200 x 470 inside a 20-wide surround
    {d: P('M-120 0 L-120 -490 L120 -490 L120 0 L100 0 L100 -470 L-100 -470 L-100 0 Z'), fill: FRAME, w: 5},
  ];
  if (!o.open && !o.swing) {
    out.push(
      {d: P(rr(-100, -470, 200, 470, 2)), fill: LEAF, w: 5},
      {d: P(`${rr(-76, -446, 152, 190, 4)} ${rr(-76, -226, 152, 196, 4)}`), fill: PANEL, w: 3.5},
      {d: P(circ(78, -240, 8)), fill: '#7a4a26', w: 3},
    );
    return out;
  }
  out.push(
    // the lit hall, the door swung in against the left jamb (the same wood and panels as shut,
    // seen edge-on), the light on the step
    {d: P(rr(-100, -470, 200, 470, 2)), fill: '#fbe3a6', color: '#d9b36a', w: 3},
    {d: P('M-96 -466 L-44 -446 L-44 -22 L-96 -2 Z'), fill: LEAF, w: 5},
    {d: P('M-88 -438 L-52 -424 L-52 -270 L-88 -262 Z M-88 -240 L-52 -248 L-52 -44 L-88 -30 Z'), fill: PANEL, w: 3},
    {d: P(circ(-50, -238, 5)), fill: '#7a4a26', w: 2.5},
    {d: P('M-100 4 L100 4 L170 34 L-170 34 Z'), fill: '#fbe3a6', color: '#fbe3a6', w: 1, opacity: 0.55},
  );
  return out;
};
