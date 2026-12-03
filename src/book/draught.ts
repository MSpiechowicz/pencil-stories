// A draught lifts a corner (pure, no React), ported from the approved mockup (scripts/mockups/
// template.html, makeFlap and buildDraught): a breath of air through the room, and the free corner of a
// loose sheet on the desk, or the outer bottom corner of the page being drawn on, lifts, curls a little
// and settles back, its shadow growing under it as it rises.
// - The corner bends along a line across it and curls more towards its tip: six bands, each turned a
//   little more than the one before, seen from straight above (a band turned by t looks shortened by
//   cos t across the bend and moves in towards it). Whatever lies on the corner lifts with it (the
//   writing on the sheet, the drawing on the page); under it is the desk, or the next page.
// - Its face is lighter or darker as it turns to or from the light (one smooth shading over all of it,
//   from nothing at the bend), and its shadow falls the scene's way (desk.ts shadowAt), longer the
//   higher it is: a contact shade in the wedge under the bend, a tight shadow close under the edge and
//   a wide soft one that spreads with height.
// - It rises and settles with no speed at either end, with a small second lift as it lands.
// The hard-won details of the mockup are kept as they are: two passes of bands (wide and overlapping
// under, each exactly its own width on top: either alone leaves a hairline where two meet), the first
// band starting a little before the bend (so the bend shows no line), what shows under the corner
// clipped to a triangle tucked 2 units under the bend, the shading looked up by its own id, and the
// sheet's own cast shadow left out of the copy that lifts (the corner casts its own).
import {shadowAt} from './desk';

export type Corner = 'top left' | 'top right' | 'bottom right' | 'bottom left';
export type Gust = 'one lift' | 'flutter';
export const DRAUGHT = {what: 'sheet' as 'sheet' | 'page', corner: 'top right' as Corner, lift: 0.5, size: 1, gust: 'one lift' as Gust};
/** the corner's size: how far along each edge the bend starts (book units, at size 1) */
export const FLAP_D = 110;
/** frames each gust lasts, from the corner leaving the sheet to its small second lift ending */
export const GUST_FRAMES: Record<Gust, number> = {'one lift': 102, flutter: 123};
/** where the open notebook lies on the desk (spine at x 0; the cover's edge, y from its top to its foot) */
export const BOOK = {x: 1056, y0: -34, y1: 1356};

const f4 = (v: number) => v.toFixed(4);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => { const c = clamp(t, 0, 1); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; };
/** 0 outside a..a+w (seconds), a soft rise and fall inside it (no speed at either end) */
const bump = (u: number, a: number, w: number) => { const k = (u - a) / w; return k > 0 && k < 1 ? Math.sin(Math.PI * k) ** 2 : 0; };

/** how far up the corner is, 0..1.2, `u` seconds into a gust: a rise, a little waver, a settle and a
 *  small second lift as it lands (or a flutter: a quicker waver while it is up) */
export const gustAt = (gust: Gust, u: number): number => {
  if (gust === 'one lift') {
    const up = ease(u / 0.9) * (1 - ease((u - 1.7) / 1.1));
    return up * (1 + 0.1 * Math.sin(2 * Math.PI * 1.3 * u)) + 0.12 * bump(u, 2.8, 0.55);
  }
  const env = ease(u / 0.6) * (1 - ease((u - 2.6) / 0.9));
  return env * (0.62 + 0.38 * Math.sin(2 * Math.PI * 2.4 * u - Math.PI / 2) ** 2) + 0.12 * bump(u, 3.5, 0.55);
};

/** the angle at the very tip (radians) a gust gives at a frame; `lift` (0.3 slight .. 0.7 high) scales it */
export const gustTheta = (gust: Gust, lift: number, frame: number, a: number) => lift * (Math.PI / 2) * clamp(gustAt(gust, (frame - a) / 30), 0, 1.2);

/**
 * What lifts and where, all in the corner's own frame: `tf` places that frame in the scene (empty:
 * it is the scene's), `rot` its turn there (degrees), the corner `C`, the two edges `e1` and `e2`
 * (unit vectors) running into the sheet from it and `d` how far along each the bend starts;
 * `content` is what lies on the corner and `under` what shows when it lifts, both in that frame.
 */
export type FlapSpec = {id: string; tf: string; rot: number; C: [number, number]; e1: [number, number]; e2: [number, number]; d: number; content: string; under: string};

/** a corner of a sheet (w x h, top left at its origin) as the corner's point and its two edges */
const CORNERS: Record<Corner, {C: (w: number, h: number) => [number, number]; e1: [number, number]; e2: [number, number]}> = {
  'top left': {C: () => [0, 0], e1: [1, 0], e2: [0, 1]},
  'top right': {C: (w) => [w, 0], e1: [-1, 0], e2: [0, 1]},
  'bottom right': {C: (w, h) => [w, h], e1: [-1, 0], e2: [0, -1]},
  'bottom left': {C: (_, h) => [0, h], e1: [1, 0], e2: [0, -1]},
};

/** a loose sheet's corner, by its origin (the sheet's top left in the scene), turn and size: the
 *  flap's spec and where in the scene the corner, and the two ends of its bend, lie */
export const sheetFlap = (id: string, sheet: {x: number; y: number; rot: number; scale?: number; w: number; h: number}, corner: Corner, size: number, content: string, under: string) => {
  const k = sheet.scale ?? 1, a = (sheet.rot * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  const {C, e1, e2} = CORNERS[corner], c = C(sheet.w, sheet.h);
  const d = (FLAP_D * size) / k;
  const world = (p: [number, number]) => ({x: sheet.x + k * (p[0] * cos - p[1] * sin), y: sheet.y + k * (p[0] * sin + p[1] * cos)});
  const tf = `translate(${f4(sheet.x)} ${f4(sheet.y)}) rotate(${f4(sheet.rot)})${k !== 1 ? ` scale(${f4(k)})` : ''}`;
  const inv = `${k !== 1 ? `scale(${f4(1 / k)}) ` : ''}rotate(${f4(-sheet.rot)}) translate(${f4(-sheet.x)} ${f4(-sheet.y)})`;
  const spec: FlapSpec = {id, tf, rot: sheet.rot, C: c, e1, e2, d, content, under: `<g transform="${inv}">${under}</g>`};
  return {spec, points: [world(c), world([c[0] + d * e1[0], c[1] + d * e1[1]]), world([c[0] + d * e2[0], c[1] + d * e2[1]])]};
};

/** is a point on the open notebook (its cover), with `m` to spare? */
export const onBook = (x: number, y: number, m = 4) => Math.abs(x) < BOOK.x + m && y > BOOK.y0 - m && y < BOOK.y1 + m;

/** the outer bottom corner of the right page (book units, 0..1000 across, 0..1300 down): the page's
 *  own drawing (`#flap-page`, put there by Book.tsx) lifts, the next page's paper (`#flap-under`) under it */
export const PAGE_FLAP_IDS = {page: 'flap-page', under: 'flap-under'};
export const pageFlap = (size: number): FlapSpec => ({id: 'dr-p', tf: '', rot: 0, C: [1000, 1300], e1: [-1, 0], e2: [0, -1], d: FLAP_D * size,
  content: `<use href="#${PAGE_FLAP_IDS.page}"/>`, under: `<use href="#${PAGE_FLAP_IDS.under}"/>`});

/** the sheet's drawing without its own shadow on the desk (the lifted corner casts its own; left in,
 *  the dark shadow under the paper shows as a hairline where the bands meet), and with its clip ids made
 *  its own (the desk's sheets all share the same one) */
export const liftable = (svg: string): string =>
  svg.replace(/<g [^>]*><path [^>]*filter="url\(#dk-paperShadow\)"\/><\/g>/g, '').replace(/(id="|url\(#)dk-cl/g, '$1dr-cl');

/**
 * The corner at one moment, as SVG: `theta` the angle at the very tip (radians; 0 lying flat draws
 * nothing, the desk's or the page's own drawing showing as it always does), `turn` how far the light
 * has turned the shadows. Drawn over what is already there.
 */
export const flapAt = (o: FlapSpec, theta: number, turn: number): string => {
  if (theta < 1e-4) return '';
  const K = 6, r2 = Math.SQRT2, umax = o.d / r2, id = o.id;
  const n = [-(o.e1[0] + o.e2[0]) / r2, -(o.e1[1] + o.e2[1]) / r2];
  const E = (i: number, v: number) => { const e = i ? o.e2 : o.e1, t = o.d - v * r2; return [o.C[0] + t * e[0], o.C[1] + t * e[1]]; };
  const f = o.C[0] * n[0] + o.C[1] * n[1] - umax; // the bend line: u = x.n - f = 0
  const sk = (k: number) => (umax * k) / K;
  const pts = (a: number[][]) => a.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(' ');
  // the light and the way shadows fall, turned into the sheet's frame (at no turn: from the top left,
  // about 50 degrees up; shadows down and to the right)
  const ang = (-o.rot * Math.PI) / 180, R = ([x, y]: number[]) => [x * Math.cos(ang) - y * Math.sin(ang), x * Math.sin(ang) + y * Math.cos(ang)];
  const Lh = R(shadowAt(-0.54, -0.84, turn)), SH = R(shadowAt(0.545, 0.838, turn)), EL = 0.87;
  const nL = n[0] * Lh[0] + n[1] * Lh[1];

  // two passes of the bands: under, each a little wider so they overlap (no gap between them); over
  // it, each exactly its own width, meeting edge to edge
  let defs = `<g id="${id}-src">${o.content}</g>`;
  for (let k = 0; k < K; k++) {
    const band = (v0: number, v1: number) => pts([E(0, v0), E(0, v1), E(1, v1), E(1, v0)]);
    defs += `<clipPath id="${id}-b${k}"><polygon points="${band(sk(k), sk(k + 1))}"/></clipPath>` +
      `<clipPath id="${id}-w${k}"><polygon points="${band(k ? sk(k) - 0.8 : -1.5, k < K - 1 ? sk(k + 1) + 0.8 : umax)}"/></clipPath>`;
  }
  // what shows under the corner: the triangle beyond the bend, a hair bigger at the tip, its edge at the
  // bend tucked a little under the lifted part (where it would show as a hairline)
  const tip = [o.C[0] + n[0] * 1.5, o.C[1] + n[1] * 1.5];
  defs += `<clipPath id="${id}-tri"><polygon points="${pts([E(0, 2), tip, E(1, 2)])}"/></clipPath>`;
  // the shadows: a tight one close under the edge and a wide soft one that spreads with height (one
  // blurred copy alone reads as a second outline beside the edge), and a contact shade in the wedge under
  // the bend, darkest where the paper still nearly touches, fading towards the tip
  defs += `<filter id="${id}-sh1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>` +
    `<filter id="${id}-sh2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>` +
    `<linearGradient id="${id}-ao" gradientUnits="userSpaceOnUse" x1="${(n[0] * f).toFixed(3)}" y1="${(n[1] * f).toFixed(3)}" x2="${(n[0] * (f + umax)).toFixed(3)}" y2="${(n[1] * (f + umax)).toFixed(3)}">` +
    '<stop offset="0" stop-color="#140b05" stop-opacity=".55"/><stop offset=".35" stop-color="#140b05" stop-opacity=".22"/><stop offset="1" stop-color="#140b05" stop-opacity="0"/></linearGradient>';

  // what each band does at this angle: its matrix (it turns about the bend, looks shortened and moves in
  // towards it) and the light on it
  let U = 0, H = 0;
  const P1: number[][] = [], P2: number[][] = [], Q1: number[][] = [], Q2: number[][] = [], F1: number[][] = [], F2: number[][] = [], mid: number[][] = [], mats: string[] = [];
  // a point of the lifted edge as seen from above (U, H: how far out and how high it is), moved along the
  // way shadows fall by its height times `k` (0: the edge itself)
  const at = (p: number[], s: number, kk = 0.9, h = H) => [p[0] + (U - s) * n[0] + SH[0] * h * kk, p[1] + (U - s) * n[1] + SH[1] * h * kk];
  for (let k = 0; k <= K; k++) {
    P1.push(at(E(0, sk(k)), sk(k), 0.35)); P2.push(at(E(1, sk(k)), sk(k), 0.35));
    Q1.push(at(E(0, sk(k)), sk(k), 1.1)); Q2.push(at(E(1, sk(k)), sk(k), 1.1));
    F1.push(at(E(0, sk(k)), sk(k), 0.9, 0)); F2.push(at(E(1, sk(k)), sk(k), 0.9, 0));
    if (k === K) break;
    const th = (theta * (k + 1)) / K, c = Math.cos(th), s = Math.sin(th), D = umax / K;
    const T = (1 - c) * f + U - sk(k) * c, m = c - 1;
    mats.push(`matrix(${(1 + m * n[0] * n[0]).toFixed(5)} ${(m * n[0] * n[1]).toFixed(5)} ${(m * n[0] * n[1]).toFixed(5)} ${(1 + m * n[1] * n[1]).toFixed(5)} ${(T * n[0]).toFixed(4)} ${(T * n[1]).toFixed(4)})`);
    // lighter as it turns towards the light, darker as it turns away
    const db = -s * nL * Math.cos(EL) + c * Math.sin(EL) - Math.sin(EL);
    mid.push([U + (D * c) / 2, db]);
    U += D * c; H += D * s;
  }
  // the shading runs across the bend, from the bend line to the tip as seen from above (from nothing at
  // the bend itself, so the bend shows no edge)
  const stops = mid.map(([m, db]) => `<stop offset="${(m / U).toFixed(4)}" stop-color="${db > 0 ? '#fff' : '#000'}" stop-opacity="${Math.min(0.5, Math.abs(db) * 0.8).toFixed(4)}"/>`).join('');
  const gr = `<linearGradient id="${id}-gr" gradientUnits="userSpaceOnUse" x1="${(n[0] * f).toFixed(3)}" y1="${(n[1] * f).toFixed(3)}" x2="${(n[0] * (f + U)).toFixed(3)}" y2="${(n[1] * (f + U)).toFixed(3)}">` +
    `<stop offset="0" stop-opacity="0"/>${stops}</linearGradient>`;
  const up = clamp(H / 40, 0, 1);
  // an unseen frame round where the shadow can go keeps the blur's region the same every frame
  const fr = `<rect x="${(o.C[0] - o.d * 2).toFixed(1)}" y="${(o.C[1] - o.d * 2).toFixed(1)}" width="${(o.d * 4).toFixed(1)}" height="${(o.d * 4).toFixed(1)}" fill="none"/>`;
  const band = (clip: string, k: number) => `<g transform="${mats[k]}"><g clip-path="url(#${id}-${clip}${k})"><use href="#${id}-src"/></g></g>`;
  const range = Array.from({length: K}, (_, k) => k);
  return `<g${o.tf ? ` transform="${o.tf}"` : ''}><defs>${defs}${gr}</defs><g clip-path="url(#${id}-tri)">${o.under}</g>` +
    `<polygon points="${pts([E(0, 0), o.C, E(1, 0)])}" fill="url(#${id}-ao)" opacity="${f4(up)}"/>` +
    `<g filter="url(#${id}-sh2)">${fr}<polygon points="${pts([...Q1, ...Q2.reverse()])}" fill="#140b05" opacity="${f4(0.28 * up)}"/></g>` +
    `<g filter="url(#${id}-sh1)">${fr}<polygon points="${pts([...P1, ...P2.reverse()])}" fill="#140b05" opacity="${f4(0.3 * up)}"/></g>` +
    range.map((k) => band('w', k)).join('') + range.map((k) => band('b', k)).join('') +
    `<polygon points="${pts([...F1, ...F2.reverse()])}" fill="url(#${id}-gr)"/></g>`;
};
