// Ten things for the desk (pure, no React), ported from the approved mockup (scripts/mockups/template.html,
// section 3d, buildObjects): reading glasses, an envelope, a ring of keys, a small potted plant, coins
// with a banknote (the euro or an invented currency), a postcard, a calculator with its receipt, a
// school exercise book, a matchbox and an hourglass. Like the Christmas objects (xmas.ts) they are desk
// objects (props.ts: 'glasses', 'envelope', 'keys', 'potted-plant', 'money', 'postcard', 'calculator',
// 'exercise-book', 'matchbox', 'hourglass'; never dealt by a shuffle, only asked for by name), each drawn
// in its own coordinates round its middle and built with the light like the desk's own pieces.
// - The light comes from the top left by default and follows the mood light: the gradients, the
//   highlight on the side of a curved edge that faces the light and both shadows (a soft cast one and a
//   tight contact one, offset down-right with desk.ts `sv`, in the object's own frame) are all worked
//   out from the light's turn (desk.ts `shadowTurn`), so an object turned any way is lit the same way.
// - No gradient or clipPath id differs between two objects of the same look lying at the same turn
//   (their ids come from what is drawn, not from a counter), and any two that differ have their own, so
//   an object may lie on the desk twice.
// - Sizes are the book's own units (a page is 1000 x 1300): the mug's rim is 380 across, the eraser 250 long.
// - The handwriting (the grade in red pen) is the engine's Caveat (pencil/fonts.ts).
import {shadowTurn, sv} from './desk';
import {HAND_FONT} from '../pencil/fonts';

export type GlassesLook = {frame?: 'tortoiseshell' | 'black' | 'wire'; pose?: 'open' | 'folded'};
export type EnvelopeLook = {stamp?: 'domestic' | 'airmail'; address?: 'handwritten' | 'typed'; seal?: 'sealed' | 'torn'};
export type KeysLook = {keys?: 2 | 3 | 5; fob?: 'plain' | 'house tag' | 'car fob'};
export type PlantLook = {plant?: 'succulent' | 'cactus' | 'trailing'; pot?: 'terracotta' | 'white' | 'sage'};
/** coins: how many of the six lie there (3 or 6); note: the banknote's value or false for none; currency:
 *  the euro, or an invented one (the same drawing in its own colours and motifs, the value in words) */
export type MoneyLook = {coins?: 3 | 6; note?: 10 | 20 | 50 | false; currency?: 'euro' | 'invented'};
export type PostcardLook = {side?: 'picture' | 'written'; picture?: 'sea' | 'mountains' | 'city'};
/** receipt: the strip of thermal paper beside it (short, long or none); display: the number on the screen */
export type CalculatorLook = {receipt?: 'short' | 'long' | 'none'; display?: string | number};
/** open: lying open on its pages (paper: squared or ruled) with a short test and the grade on the page;
 *  scale: how the grade is read (polish: 6 best, german: 1 best; the mark itself is drawn the same) */
export type ExerciseGrade = '1' | '2' | '3' | '4' | '5' | '6' | 'Not yet';
export type ExerciseLook = {cover?: 'blue' | 'green' | 'red' | 'yellow'; open?: boolean; paper?: 'squared' | 'ruled'; grade?: ExerciseGrade; scale?: 'polish' | 'german'};
export type MatchboxLook = {box?: 'open' | 'closed'; burnt?: boolean};
export type HourglassLook = {sand?: 'gold' | 'white' | 'red'; amount?: 'even' | 'left' | 'right'};

/** each object's defaults (the look that props.ts shows when asked for none) */
export const GLASSES_LOOK: Required<GlassesLook> = {frame: 'tortoiseshell', pose: 'open'};
export const ENVELOPE_LOOK: Required<EnvelopeLook> = {stamp: 'domestic', address: 'handwritten', seal: 'sealed'};
export const KEYS_LOOK: Required<KeysLook> = {keys: 3, fob: 'house tag'};
export const PLANT_LOOK: Required<PlantLook> = {plant: 'succulent', pot: 'terracotta'};
export const MONEY_LOOK: Required<MoneyLook> = {coins: 6, note: 20, currency: 'euro'};
export const POSTCARD_LOOK: Required<PostcardLook> = {side: 'picture', picture: 'sea'};
export const CALCULATOR_LOOK: Required<CalculatorLook> = {receipt: 'short', display: '128.50'};
export const EXERCISE_LOOK: Required<ExerciseLook> = {cover: 'blue', open: false, paper: 'squared', grade: '5', scale: 'polish'};
export const MATCHBOX_LOOK: Required<MatchboxLook> = {box: 'open', burnt: true};
export const HOURGLASS_LOOK: Required<HourglassLook> = {sand: 'gold', amount: 'even'};
export const THINGS_LOOK = {
  glasses: GLASSES_LOOK, envelope: ENVELOPE_LOOK, keys: KEYS_LOOK, 'potted-plant': PLANT_LOOK, money: MONEY_LOOK, postcard: POSTCARD_LOOK,
  calculator: CALCULATOR_LOOK, 'exercise-book': EXERCISE_LOOK, matchbox: MATCHBOX_LOOK, hourglass: HOURGLASS_LOOK,
} as const;

const f1 = (v: number) => v.toFixed(1);
const f4 = (v: number) => v.toFixed(4);
const rad = (a: number) => (a * Math.PI) / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hexOf = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const A = hexOf(a), B = hexOf(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const poly = (pts: number[][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join(' ');

/** the objects' blurs (in props.ts PROP_DEFS): blur only, the offset is put on in the object's own
 *  frame; the region is fixed so a thin object's shadow is never cut off */
export const THINGS_DEFS = [1, 2, 4, 6, 9, 13].map((b) => `
  <filter id="th-b${b}" filterUnits="userSpaceOnUse" x="-420" y="-420" width="840" height="840"><feGaussianBlur stdDeviation="${f4(b * 0.55)}"/></filter>`).join('');

/* ---------------- drawing helpers ---------------- */

/** how far the object lies turned from the light's frame, degrees: its turn on the desk when the
 *  light is the default one (see xmas.ts) */
const turnOf = () => (-shadowTurn() * 180) / Math.PI;

/** the key of one drawing's ids: from what is drawn (the kind, the turn, the look), so the same look
 *  lying at the same turn twice shares them and no two different ones do */
const keyOf = (kind: string, rot: number, look: unknown) => {
  const s = `${kind}|${rot.toFixed(3)}|${JSON.stringify(look)}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `${kind}${h.toString(36)}`;
};

type Stop = [number, string] | [number, string, number];
/** gradients fixed in the light's frame for an object turned by `rot` (and, inside a part that turns
 *  again by `extra`, turned back by that too); every drawing collects its own defs under its own ids */
/** The approved mockup has a quirk that this port keeps: in the envelope, the postcard, the exercise book
 *  and the hourglass some shading gradients (the far side darker, a bright rim on the lit edge) are made
 *  after the drawing's `<defs>` was written, so they never existed and those overlays paint nothing. The
 *  approved look is without them. Set this true to put them in (a visible change: brighter lit rims and
 *  darker far sides on those four). */
export const THINGS_FULL_SHADING = false;
/** the gradients each drawing makes, by its key, until `kit` has put them into its markers */
const COLLECT = new Map<string, string[]>();
const grads = (key: string, rot: number) => {
  const defs: string[] = [];
  COLLECT.set(key, defs);
  const stops = (s: Stop[]) => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const next = () => `th-${key}-g${defs.length}`;
  const g = {
    defs,
    id: (s: string) => `th-${key}-${s}`,
    lin: (s: Stop[], R = 100, extra = 0) => {
      const id = next();
      defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${-R}" y1="${-R}" x2="${R}" y2="${R}" gradientTransform="rotate(${f1(-rot - extra)})">${stops(s)}</linearGradient>`);
      return `url(#${id})`;
    },
    rad: (cx: number, cy: number, r: number, s: Stop[], extra = 0) => {
      const id = next();
      defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f1(cx)}" cy="${f1(cy)}" r="${r}" gradientTransform="rotate(${f1(-rot - extra)})">${stops(s)}</radialGradient>`);
      return `url(#${id})`;
    },
    lite: (R: number, extra = 0) => g.lin([[0, '#fff', 0.9], [0.45, '#fff', 0], [1, '#fff', 0]], R, extra),
    shade: (R: number, extra = 0) => g.lin([[0, '#000', 0], [0.5, '#000', 0], [1, '#000', 0.34]], R, extra),
    /** where the gradients made so far are put (a marker `kit` fills in: see THINGS_FULL_SHADING) */
    mark: () => `\u0000${defs.length}\u0000`,
    out: () => `<defs>${g.mark()}</defs>`,
  };
  return g;
};
type G = ReturnType<typeof grads>;

/** a desk-space vector (the offset a shadow or a highlight has, towards where the light is not) in
 *  the object's own frame; `toLocR` inside a part that is turned by `extra` degrees in the object */
const toLoc = (dx: number, dy: number) => sv(dx, dy);
const toLocR = (extra: number, dx: number, dy: number): [number, number] => {
  const [x, y] = sv(dx, dy), a = rad(-extra);
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};
/** content offset in the light's frame, drawn in the object's own coordinates (`dskR`: inside a part turned by `extra`) */
const dsk = (dx: number, dy: number, inner: string) => { const [x, y] = toLoc(dx, dy); return `<g transform="translate(${f1(x)} ${f1(y)})">${inner}</g>`; };
const dskR = (extra: number, dx: number, dy: number, inner: string) => { const [x, y] = toLocR(extra, dx, dy); return `<g transform="translate(${f1(x)} ${f1(y)})">${inner}</g>`; };
/** how much a direction in the object's own coordinates (turned by `rot` on the light's frame) faces
 *  the light, which comes from the top left */
const LIGHT = [-Math.SQRT1_2, -Math.SQRT1_2];
const facing = (rot: number, x: number, y: number) => { const a = rad(rot), c = Math.cos(a), s = Math.sin(a); return (x * c - y * s) * LIGHT[0] + (x * s + y * c) * LIGHT[1]; };

// shading laid over any shape given as its opening tag (`<rect x=".."`, `<path d=".."`), and its edges:
// dark on the far side, a bright line on the side that faces the light
const lay = (tag: string, g: G, R: number, a = 0.6) => `${tag} fill="${g.shade(R)}"/>${tag} fill="${g.lite(R)}" opacity="${a}"/>`;
const rim = (tag: string, g: G, R: number, col = '#000', op = 0.4, w = 1.1) => `${tag} fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="${w}"/>${tag} fill="none" stroke="${g.lite(R)}" stroke-width="1.8"/>`;
// a line of quick handwriting from x0, len long, on the line y (a scribble, never real words)
const scrib = (x0: number, y: number, len: number, seed: number, amp = 5) => {
  const rn = rng(seed);
  let d = `M${f1(x0)} ${f1(y)}`, x = x0;
  while (x < x0 + len) { x += 4 + rn() * 5; d += ` Q${f1(x - 2.5)} ${f1(y - amp * (0.3 + rn()))} ${f1(x)} ${f1(y + (rn() - 0.5) * 2)}`; }
  return d;
};
// a row of typed-looking dashes along y (a dash pattern of varied lengths: letters and gaps)
const typed = (x0: number, y: number, len: number, seed: number, w = 3.2, col = '#3b3f45', op = 0.85) => {
  const rn = rng(seed), pat: string[] = [];
  let sum = 0;
  while (sum < len) { const a = 2 + rn() * 4, b = rn() < 0.22 ? 5 : 1.4; pat.push(f1(a), f1(b)); sum += a + b; }
  return `<path d="M${f1(x0)} ${f1(y)} h${f1(len)}" stroke="${col}" stroke-opacity="${op}" stroke-width="${w}" stroke-dasharray="${pat.join(' ')}"/>`;
};

/** one object's drawing: the picture, its outline (for the shadows), and its two shadows [dx, dy,
 *  blur, opacity] (a soft cast one and a tight contact one) */
type Shadow = [number, number, number, number];
type Drawn = {art: string; sil: string; cast: Shadow; contact: Shadow};
/** the object with its shadows under it: each a copy of the outline, offset the light's way in the
 *  object's own frame (so it follows a mood light), blurred */
const laid = (d: Drawn): string => {
  const sh = ([dx, dy, b, op]: Shadow) => { const [x, y] = sv(dx, dy); return `<g transform="translate(${f4(x)} ${f4(y)})" filter="url(#th-b${b})" opacity="${op}" fill="#1a1008">${d.sil}</g>`; };
  return sh(d.cast) + sh(d.contact) + `<g>${d.art}</g>`;
};

/* ---- a postage stamp, shared by the envelope and the postcard: perforated edge, a little picture, a wavy cancel ---- */
const stamp = (g: G, kind: EnvelopeLook["stamp"], x: number, y: number, w: number, h: number, paperCol: string) => {
  const air = kind === 'airmail', bg = air ? '#2f5fae' : '#3f8a86', inner = air ? '#dfe9f8' : '#f3dfa0';
  const frame = `<rect x="${x}" y="${y}" width="${w}" height="${h}"`;
  const pic = air
    ? `<path d="M${x + w * 0.2} ${y + h * 0.62} L${x + w * 0.82} ${y + h * 0.3} L${x + w * 0.55} ${y + h * 0.7} L${x + w * 0.46} ${y + h * 0.58}Z" fill="#fff"/><path d="M${x + w * 0.46} ${y + h * 0.58} L${x + w * 0.82} ${y + h * 0.3}" stroke="${bg}" stroke-width="1"/><rect x="${x + 6}" y="${y + h - 11}" width="${w - 12}" height="3" fill="#d2463c"/>`
    : `<circle cx="${x + w * 0.5}" cy="${y + h * 0.42}" r="${w * 0.2}" fill="${inner}"/><path d="M${x + 4} ${y + h - 9} Q${x + w * 0.35} ${y + h * 0.5} ${x + w * 0.62} ${y + h - 14} Q${x + w * 0.8} ${y + h * 0.58} ${x + w - 4} ${y + h - 9}Z" fill="#245f5b"/>`;
  return `${frame} fill="#fffdf6"/>${frame} fill="none" stroke="${paperCol}" stroke-width="3.6" stroke-dasharray="0.1 5.6" stroke-linecap="round"/>
    <rect x="${x + 3.5}" y="${y + 3.5}" width="${w - 7}" height="${h - 7}" fill="${bg}"/>${pic}
    <rect x="${x + 3.5}" y="${y + 3.5}" width="${w - 7}" height="${h - 7}" fill="${g.lite(60)}" opacity=".5"/>
    <rect x="${x + 0.6}" y="${y + 0.6}" width="${w - 1.2}" height="${h - 1.2}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".9"/>`;
};
// the postmark: a ring with a date bar and a few wavy lines running on over the stamp
const postmark = (cx: number, cy: number, seed: number, col = '#3b4968', wl = 56) => {
  const rn = rng(seed);
  let waves = '';
  for (let i = 0; i < 4; i++) { const y = cy - 12 + i * 8; waves += `<path d="M${cx + 14} ${y} q7 -5 14 0${' t14 0'.repeat(Math.max(0, Math.floor(wl / 14) - 1))}" fill="none" stroke="${col}" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>`; }
  return `<g transform="rotate(${f1(-8 + rn() * 6)} ${cx} ${cy})"><circle cx="${cx}" cy="${cy}" r="17" fill="none" stroke="${col}" stroke-opacity=".5" stroke-width="1.6"/><circle cx="${cx}" cy="${cy}" r="12" fill="none" stroke="${col}" stroke-opacity=".32" stroke-width="1"/>
    <path d="M${cx - 12} ${cy} h24" stroke="${col}" stroke-opacity=".5" stroke-width="3.4" stroke-dasharray="3 1.4 5 1.4 2 1.4 4 1.4"/>${waves}</g>`;
};

/* ================= 1. reading glasses ================= */
// slim browline reading glasses: rectangular clear lenses, a thicker acetate brow bar along the top of
// each lens tapering down its sides, a thin metal rim along the bottom, a small metal bridge, hinge
// rivets at the outer top corners and slim straight temples with a small bend at the ends
const mkGlasses = (rot: number, key: string, o: Required<GlassesLook>): Drawn => {
  const g = grads(key, rot), F = o.frame, open = o.pose === 'open', wire = F === 'wire';
  const hw = 60, hh = 40, cx = 68, rr = wire ? 22 : 13, ax = cx + hw + 3;
  const metal = g.lin([[0, '#f6f8fa'], [0.5, '#a9b0b7'], [1, '#575d64']], 150);
  const gold = g.lin([[0, '#fff1b8'], [0.5, '#c9a24a'], [1, '#6e5418']], 150);
  const rimM = F === 'tortoiseshell' ? gold : metal, base = F === 'black' ? '#1c1d22' : '#a85d22';
  const lensTag = (sx: number, grow = 0) => `<rect x="${sx * cx - hw - grow}" y="${-hh - grow}" width="${2 * hw + 2 * grow}" height="${2 * hh + 2 * grow}" rx="${rr + grow}"`;
  // acetate parts: the flat colour now; blotches (masked to the parts) and the light after
  const masks: string[] = [], overs: string[] = [];
  const acFill = (d: string) => { masks.push(`<path d="${d}" fill="#fff"/>`); overs.push(`<path d="${d}" fill="${g.shade(150)}" opacity=".9"/><path d="${d}" fill="${g.lite(150)}" opacity=".5"/>`); return `<path d="${d}" fill="${base}"/>`; };
  const line = (d: string, w: number, c: string, ex = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`;
  const acLine = (d: string, w: number) => { masks.push(line(d, w, '#fff')); overs.push(line(d, w, g.shade(150), 'opacity=".9"') + line(d, w, g.lite(150), 'opacity=".5"')); return line(d, w, base); };
  const mLine = (d: string, w: number) => line(d, w, rimM) + line(d, w * 0.5, g.lite(150));
  const blotches = () => {
    if (F !== 'tortoiseshell') return overs.join('');
    const mid = g.id('mk'), rn = rng(77);
    let b = '';
    for (let i = 0; i < 150; i++) {
      const k = i < 50 ? 0 : i < 125 ? 1 : 2, x = -160 + rn() * 320, y = -60 + rn() * 225, a = rn() * 180;
      const rx = [9 + rn() * 7, 4 + rn() * 7, 2.5 + rn() * 4][k], ry = [3.5 + rn() * 3, 2 + rn() * 3, 1.5 + rn() * 2][k];
      b += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${['#8a4515', '#2c1709', '#efb45c'][k]}" opacity="${[0.8, 0.82, 0.7][k]}" transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"/>`;
    }
    return `<defs><mask id="${mid}" maskUnits="userSpaceOnUse" x="-220" y="-120" width="440" height="360"><rect x="-220" y="-120" width="440" height="360" fill="#000"/>${masks.join('')}</mask></defs><g mask="url(#${mid})">${b}</g>${overs.join('')}`;
  };
  // lenses: clear glass, only a faint sheen and a soft reflection that stays top left whatever way it lies
  const lens = (sx: number) => {
    const cid = g.id('l' + (sx > 0 ? 'r' : 'l')), c = sx * cx;
    const refl = `<g transform="rotate(${f1(-rot)} ${c} 0)"><g fill="#fff" filter="url(#th-b1)"><path d="M${c - 50} 2 L${c - 8} ${-hh - 4} L${c + 8} ${-hh - 4} L${c - 50} 22Z" opacity=".4"/><path d="M${c - 50} 32 L${c + 22} ${-hh - 4} L${c + 28} ${-hh - 4} L${c - 50} 38Z" opacity=".24"/></g></g>`;
    return `<defs><clipPath id="${cid}">${lensTag(sx)}/></clipPath></defs>${lensTag(sx)} fill="${g.lin([[0, '#fff', 0.16], [0.6, '#e6f4f8', 0.05], [1, '#cfe6ee', 0.09]], 90)}"/><g clip-path="url(#${cid})">${refl}</g>`;
  };
  const rimStroke = (sx: number) => `${lensTag(sx)} fill="none" stroke="${rimM}" stroke-width="${wire ? 3.2 : 2.4}"/>${lensTag(sx)} fill="none" stroke="${g.lite(150)}" stroke-width="${wire ? 1.6 : 1.2}"/>`;
  // the acetate brow bar: thick along the top, tapering as it runs down the sides of the lens
  const barD = (c: number) => `M${c - hw - 3} ${-hh + 26} L${c - hw - 3} ${-hh + 1} Q${c - hw - 3} ${-hh - 7} ${c - hw + 8} ${-hh - 7} L${c + hw - 8} ${-hh - 7} Q${c + hw + 3} ${-hh - 7} ${c + hw + 3} ${-hh + 1} L${c + hw + 3} ${-hh + 26} L${c + hw} ${-hh + 22} Q${c + hw - 1} ${-hh + 8} ${c + hw - 14} ${-hh + 5.5} L${c - hw + 14} ${-hh + 5.5} Q${c - hw + 1} ${-hh + 8} ${c - hw} ${-hh + 22}Z`;
  const bridgeD = `M${-cx + hw + 1} ${-hh + 10} Q0 ${-hh - 1} ${cx - hw - 1} ${-hh + 10}`;
  const tOpen = (sx: number) => `M${sx * ax} ${-hh + 3} L${sx * (ax + 6)} 110 Q${sx * (ax + 7)} 134 ${sx * (ax - 2)} 148`;
  const tFold = (sx: number) => (sx < 0 ? `M${-ax} ${-hh + 5} L44 ${-hh + 30} Q62 ${-hh + 34} 66 ${-hh + 50}` : `M${ax} ${-hh + 5} L-48 ${-hh + 44} Q-64 ${-hh + 48} -68 ${-hh + 62}`);
  const tw = wire ? 2.6 : 5;
  const temple = (sx: number) => {
    const d = (open ? tOpen : tFold)(sx);
    const sh = open ? '' : dsk(2, 3, line(d, tw, '#000', 'opacity=".33" filter="url(#th-b2)"'));
    return sh + (wire ? mLine(d, tw) : acLine(d, tw));
  };
  const rivet = (sx: number) => `<circle cx="${sx * (cx + hw + 1)}" cy="${-hh - 1}" r="${wire ? 2.8 : 3}" fill="${metal}"/><circle cx="${sx * (cx + hw + 1)}" cy="${-hh - 1}" r="${wire ? 2.8 : 3}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width=".7"/><circle cx="${sx * (cx + hw + 1) - 0.8}" cy="${-hh - 1.8}" r="1" fill="#fff" opacity=".8"/>`;
  const parts = [];
  if (open) parts.push(temple(-1) + temple(1));
  parts.push(lens(-1) + lens(1));
  if (wire) parts.push(rimStroke(-1) + rimStroke(1) + mLine(`M${-cx - hw + 12} ${-hh - 1} H${-cx + hw - 12} M${cx - hw + 12} ${-hh - 1} H${cx + hw - 12}`, 2.2));
  else parts.push(rimStroke(-1) + rimStroke(1) + acFill(barD(-cx)) + acFill(barD(cx)));
  parts.push(mLine(bridgeD, wire ? 2.8 : 3));
  parts.push(rivet(-1) + rivet(1));
  if (!open) parts.push(temple(-1) + temple(1));
  const art = `${g.out()}${parts.join('')}${blotches()}`;
  const silLens = [-1, 1].map((sx) => `${lensTag(sx)} opacity=".15"/>`).join('');
  const rimSil = [-1, 1].map((sx) => `${lensTag(sx)} fill="none" stroke="#1a1008" stroke-width="3.2"/>`).join('');
  const barSil = wire ? '' : `<path d="${barD(-cx)}"/><path d="${barD(cx)}"/>`;
  const tSil = [-1, 1].map((sx) => line((open ? tOpen : tFold)(sx), tw + 0.6, '#1a1008')).join('');
  const sil = silLens + rimSil + barSil + tSil + line(bridgeD, 3, '#1a1008');
  const dy = open ? -52 : -2;
  return {art: `<g transform="translate(0 ${dy})">${art}</g>`, sil: `<g transform="translate(0 ${dy})">${sil}</g>`, cast: [4, 6, 4, 0.3], contact: [1.3, 1.9, 2, 0.46]};
};

/* ================= 2. envelope / letter ================= */
const mkEnvelope = (rot: number, key: string, o: Required<EnvelopeLook>): Drawn => {
  const g = grads(key, rot), hx = 130, hy = 88, torn = o.seal === 'torn', air = o.stamp === 'airmail', hand = o.address === 'handwritten';
  const pc = air ? '#eef1ef' : '#f1e8d0';
  const paper = g.lin(air ? [[0, '#fbfcfb'], [1, '#dde3e5']] : [[0, '#faf4e2'], [1, '#e0d3b2']], 150);
  // the top edge: straight, or torn open along a ragged line (small steps, now and then a bigger bite)
  const jag = [];
  for (let x = -hx, i = 0; x <= hx + 0.1; x += 6.5 + hash(i + 40) * 3, i++) jag.push([Math.min(x, hx), -hy + (air ? 6 : 10) + (hash(i * 3 + 1) - 0.5) * 7 + (hash(i * 7 + 5) > 0.82 ? -4 : 0) + (hash(i * 5 + 9) > 0.86 ? 3 : 0)]);
  if (jag[jag.length - 1][0] < hx) jag.push([hx, -hy + (air ? 6 : 10)]);
  const bodyD = `M${-hx} ${hy} L${poly(jag).slice(1)} L${hx} ${hy}Z`;
  const tag = torn ? `<path d="${bodyD}"` : `<rect x="${-hx}" y="${-hy}" width="${2 * hx}" height="${2 * hy}" rx="3"`;
  // everything printed keeps a clear margin from the paper edge: 20 on plain paper, 1.5 x the border's 14 inside the airmail stripes
  const m = air ? 36 : 20;
  const bid = g.id('b'), rid = g.id('r');
  let letter = '', gap = '', strip = '', tearRim = '';
  let stripePat = '';
  if (air) for (let k = -4; k < 12; k++) { const x0 = -250 + k * 52; stripePat += `<path d="M${x0} -90 h14 l108 180 h-14Z" fill="#c8362f"/><path d="M${x0 + 26} -90 h14 l108 180 h-14Z" fill="#2b55a3"/>`; }
  if (torn) {
    // inside the opened mouth: a dark gap, with the back panel's own torn edge a little higher
    const back = jag.map(([x, y], i) => [x, y - 4 - hash(i + 70) * 3.2]);
    gap = `<path d="${poly(back)} ${poly(jag.slice().reverse()).replace('M', 'L')}Z" fill="#241c12" opacity=".92"/><path d="${poly(back)}" fill="none" stroke="#d9cba6" stroke-width="1.6" stroke-linejoin="round"/>`;
    // the torn-off strip, still hanging on at the left end and lifting away
    const sp = jag.filter(([x]) => x <= -58);
    strip = `<g transform="rotate(-5 ${-hx} ${-hy + 12})">${dsk(2.2, 3.4, `<path d="M${-hx} ${-hy - 3} H-58 ${poly(sp.slice().reverse()).replace('M', 'L')}Z" fill="#000" opacity=".34" filter="url(#th-b2)"/>`)}
      <path d="M${-hx} ${-hy - 3} H-58 ${poly(sp.slice().reverse()).replace('M', 'L')}Z" fill="${paper}"/>${air ? `<clipPath id="${g.id('sc')}"><path d="M${-hx} ${-hy - 3} H-58 ${poly(sp.slice().reverse()).replace('M', 'L')}Z"/></clipPath><g clip-path="url(#${g.id('sc')})">${stripePat}</g>` : ''}<path d="M${-hx} ${-hy - 3} H-58 ${poly(sp.slice().reverse()).replace('M', 'L')}Z" fill="${g.shade(80)}" opacity=".5"/>
      <path d="${poly(sp)}" fill="none" stroke="#fffdf4" stroke-width="1.8" stroke-linejoin="round"/><path d="M${-hx} ${-hy - 3} H-58" stroke="#000" stroke-opacity=".25" stroke-width=".9"/></g>`;
    // a sheet of A4 folded in three, coming out of the mouth: two soft creases, a few lines of writing
    const ls = g.id('ls'), L0 = -172, L1 = -20, lx0 = -52, lx1 = 70;
    let writing = '';
    [[-160, 70], [-151, 84], [-125, 96], [-116, 62], [-108, 88], [-90, 40]].forEach(([y, len], i) => { writing += `<path d="${scrib(lx0 + 12 + (i % 2) * 4, y, Math.min(len, 100), 160 + i, 2.6)}" fill="none" stroke="#2a3a78" stroke-opacity=".78" stroke-width="1.15" stroke-linecap="round"/>`; });
    letter = `<g transform="rotate(4 10 -60)">
      <defs><linearGradient id="${ls}" gradientUnits="userSpaceOnUse" x1="0" y1="-78" x2="0" y2="-104"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
      ${dsk(3, 4.4, `<rect x="${lx0}" y="${L0}" width="${lx1 - lx0}" height="${L1 - L0}" fill="#000" opacity=".3" filter="url(#th-b2)"/>`)}
      <rect x="${lx0}" y="${L0}" width="${lx1 - lx0}" height="${L1 - L0}" rx="1" fill="#fdfbf3"/>
      <rect x="${lx0}" y="${L0}" width="${lx1 - lx0}" height="${L1 - L0}" fill="${g.lin([[0, '#fff', 0], [0.5, '#d9d6c8', 0.12], [1, '#8b8776', 0.3]], 100, 4)}"/>
      ${[-136, -99].map((y) => `<rect x="${lx0}" y="${y - 3}" width="${lx1 - lx0}" height="6" fill="#000" opacity=".035"/><path d="M${lx0} ${y} H${lx1}" stroke="#000" stroke-opacity=".13" stroke-width="1"/><path d="M${lx0} ${y + 1.2} H${lx1}" stroke="#fff" stroke-opacity=".85" stroke-width="1"/>`).join('')}
      ${writing}
      <rect x="${lx0}" y="-104" width="${lx1 - lx0}" height="26" fill="url(#${ls})"/>
      <rect x="${lx0}" y="${L0}" width="${lx1 - lx0}" height="${L1 - L0}" rx="1" fill="none" stroke="#000" stroke-opacity=".14" stroke-width=".8"/><path d="M${lx0} ${L0 + 1} H${lx1}" stroke="${g.lite(100, 4)}" stroke-width="1.5"/></g>`;
    // the torn rim: a lighter band of torn paper showing its thickness, a darker line beneath, a few loose fibres
    let fibres = '';
    for (let i = 2; i < jag.length - 1; i += 2) if (hash(i + 90) > 0.35) { const [x, y] = jag[i], l = 2.4 + hash(i + 95) * 3, a = -Math.PI / 2 + (hash(i + 99) - 0.5) * 1.6; fibres += `<path d="M${f1(x)} ${f1(y)} q${f1(Math.cos(a) * l * 0.5 + 1)} ${f1(Math.sin(a) * l * 0.6)} ${f1(Math.cos(a) * l)} ${f1(Math.sin(a) * l)}" fill="none" stroke="#fffdf4" stroke-opacity=".9" stroke-width=".6" stroke-linecap="round"/>`; }
    tearRim = `<path d="${poly(jag.map(([x, y]) => [x, y + 2.2]))}" fill="none" stroke="#a89468" stroke-opacity=".55" stroke-width="1" stroke-linejoin="round"/><path d="${poly(jag)}" fill="none" stroke="#fffdf4" stroke-width="2.4" stroke-linejoin="round"/>${fibres}`;
  }
  // the airmail border: slanted red and blue stripes inside a band along all four edges
  let stripes = '';
  if (air) {
    stripes = stripePat;
    stripes = `<g clip-path="url(#${bid})"><g clip-path="url(#${rid})">${stripes}</g></g>
      <g clip-path="url(#${rid})"><rect x="-132" y="-90" width="264" height="180" fill="${g.shade(150)}"/></g>`;
  }
  const sw = air ? 46 : 40, sh = air ? 54 : 48, stampX = hx - m - sw, stampY = -hy + m;
  // typed text: small evenly spaced letter-sized marks (x-height bars, now and then an ascender or descender), word gaps
  const fine = (x0: number, y: number, len: number, seed: number, col = '#5d626b', bold = false) => {
    const rn = rng(seed), adv = 2.5, w = bold ? 1.7 : 1.35, xh = 2.1; let x = x0, d = '', wl = 0, wmax = 3 + Math.floor(rn() * 6);
    while (x < x0 + len) {
      if (wl >= wmax) { x += adv * 1.5; wl = 0; wmax = 3 + Math.floor(rn() * 6); continue; }
      const r = rn(), top = r < 0.18 ? xh + 1.8 : xh, bot = r > 0.92 ? 1.6 : 0;
      d += `M${f1(x)} ${f1(y + bot)} V${f1(y - top)} h${w} V${f1(y + bot)}Z`;
      x += adv; wl++;
    }
    return `<path d="${d}" fill="${col}" fill-opacity="${bold ? 0.9 : 0.72}"/>`;
  };
  const lx = -80, ly = air ? -4 : -18, lw = air ? 108 : 124, lh = air ? 54 : 62;
  const bx = hx - m - 52, by = air ? 43 : 58;
  const addr = hand
    ? [0, 1, 2].map((i) => `<path d="${scrib(-64, -2 + i * 24, [112, 92, 70][i], 20 + i, 5.5)}" fill="none" stroke="#2a3a78" stroke-opacity=".85" stroke-width="2.3" stroke-linecap="round"/>`).join('') +
      `<path d="${scrib(-hx + m, -hy + m + 8, 54, 31, 3.4)}" fill="none" stroke="#2a3a78" stroke-opacity=".7" stroke-width="1.5" stroke-linecap="round"/><path d="${scrib(-hx + m, -hy + m + 19, 40, 32, 3.4)}" fill="none" stroke="#2a3a78" stroke-opacity=".7" stroke-width="1.5" stroke-linecap="round"/>`
    : `<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="2.5" fill="#fbfaf5"/><rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="2.5" fill="none" stroke="#000" stroke-opacity=".1" stroke-width=".8"/><rect x="${lx + 0.6}" y="${ly + 0.6}" width="${lw - 1.2}" height="${lh - 1.2}" rx="2" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".7"/>` +
      ([[lw - 24, true], [lw - 14, false], [lw - 34, false], [lw - 58, false]] as [number, boolean][]).map(([len, bold], i) => fine(lx + 8, ly + 13 + i * 11.5, len, 40 + i, bold ? '#3f434b' : '#5d626b', bold)).join('') +
      fine(-hx + m, -hy + m + 8, 40, 50) + fine(-hx + m, -hy + m + 15, 30, 51) +
      `<path d="M${bx} ${by} h52" stroke="#3b3f45" stroke-opacity=".75" stroke-width="7" stroke-dasharray="0.9 1.1 0.6 1.2 1.4 0.9 0.7 1 1.1 0.8 0.6 1.3 1.2 0.9"/>`;
  const label = air && !torn ? `<g transform="rotate(-3 -4 -46)"><rect x="-28" y="-54" width="48" height="15" rx="2" fill="#2b55a3"/><text x="-4" y="-43.4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="700" font-style="italic" text-anchor="middle" fill="#fff">AIR MAIL</text></g>` : '';
  const art = `<defs><clipPath id="${bid}">${tag}/></clipPath><clipPath id="${rid}"><path clip-rule="evenodd" d="M-130 -90 H130 V90 H-130Z M-116 -76 V76 H116 V-76Z"/></clipPath>${g.mark()}</defs>
    ${gap}${letter}
    ${tag} fill="${paper}"/>
    ${stripes}
    ${air ? `<rect x="-116" y="-76" width="232" height="152" fill="none" stroke="#000" stroke-opacity=".05"/>` : ''}
    ${addr}${label}
    ${stamp(g, o.stamp, stampX, stampY, sw, sh, pc)}${postmark(stampX - 6, stampY + sh * 0.55, 7, '#3b4968', sw - 8)}
    ${lay(tag, g, 150, 0.5)}${rim(tag, g, 150, '#6b5a36', 0.45)}${tearRim}${strip}`;
  const dy = torn ? 38 : 0;
  const sil = `${tag}/>${torn ? '<g transform="rotate(4 10 -60)"><rect x="-52" y="-172" width="122" height="152"/></g>' : ''}`;
  return {art: `<g transform="translate(0 ${dy})">${art}</g>`, sil: `<g transform="translate(0 ${dy})">${sil}</g>`, cast: [3.5, 5.5, 4, 0.32], contact: [1, 1.6, 2, 0.45]};
};

/* ================= 3. keys on a ring ================= */
// a split ring (a slightly open double loop of steel wire) through the holes of house keys that hang
// together and overlap. Real Yale-type proportions: the bow is big (about 40% of the key's length: round,
// rounded-square, oval, or a shaped bow with a rubber colour cap) with a hole near its top, a raised rim and
// a soft emboss; a short neck and a clear shoulder; a short straight blade with one plain back edge, a long
// milled groove down its face and five irregular V-shaped cuts on the other edge; a short angled tip
const KEYMET = [['#fbe8a0', '#cfa346', '#7a5a1c'], ['#fafbfc', '#b4bbc3', '#6a7078'], ['#f1f3f5', '#a3abb4', '#5c626a']];
const KEYSPEC = [{m: 0, bow: 'round', len: 52, cuts: [[0.4, 3.2], [0.9, 4.6], [0.55, 2.6], [1.1, 5], [0.7, 3.6]]},
  {m: 1, bow: 'square', len: 48, cuts: [[0.8, 4.4], [0.5, 2.8], [1, 5], [0.6, 3.4], [0.9, 4]]},
  {m: 2, bow: 'oval', len: 54, cuts: [[0.6, 3.8], [1, 5], [0.5, 2.4], [0.9, 4.2], [0.6, 3]]},
  {m: 0, bow: 'square', len: 50, cuts: [[0.9, 4], [0.6, 3], [1, 4.8], [0.5, 2.6], [0.8, 4.2]]},
  {m: 1, bow: 'cap', cap: '#3f78c8', len: 50, cuts: [[0.5, 2.8], [1, 4.8], [0.7, 3.4], [0.9, 5], [0.6, 3]]}];
const mkKeys = (rot: number, key: string, o: Required<KeysLook>): Drawn => {
  const g = grads(key, rot), n = +o.keys, R = 22;
  const spread = n === 2 ? 30 : n === 3 ? 28 : 22;
  let body = '', sil = '', over = '';
  const ringM = g.lin([[0, '#fbfcfd'], [0.5, '#a7aeb6'], [1, '#555b62']], 40);
  // the key's own coordinates: the hole at the origin, the key running along +x
  const keyArt = (i: number, k: number) => {
    const sp = KEYSPEC[k], met = KEYMET[sp.m], c = i - (n - 1) / 2;
    const phi = 90 + c * spread, turn = 90 + c * spread * 1.1 + (hash(i + 5) - 0.5) * 6;
    const bx = (R - 1.35) * Math.cos(rad(phi)), by = (R - 1.35) * Math.sin(rad(phi)), tf = `translate(${f1(bx)} ${f1(by)}) rotate(${f1(turn)})`;
    const m = g.lin([[0, met[0]], [0.5, met[1]], [1, met[2]]], 60, turn), lite = g.lite(60, turn), shade = g.shade(60, turn);
    const T = 36 + sp.len;
    // the cut edge, from the tip back to the shoulder: five V-shaped cuts, sloping flanks, none alike
    const x0 = 43, xe = T - 12;
    // five V-shaped cuts, none alike, kept apart so the outline never doubles back on itself; the bottom of each is slightly rounded
    const cuts = sp.cuts.map(([jit, d], j) => ({xc: x0 + (xe - x0) * (j + 0.5) / 5 + (hash(k * 13 + j) - 0.5) * 3.2, d: d * 0.5 + hash(k * 7 + j + 3) * 0.9, w1: 1.6 + hash(k * 11 + j) * 2, w2: 1.8 + hash(k * 5 + j + 8) * 2.2}));
    for (let j = 0, prev = x0 - 1; j < cuts.length; j++) { const c = cuts[j]; c.w1 = Math.min(c.w1, Math.max(1.2, c.xc - prev - 0.8)); prev = c.xc + c.w2; }
    for (let j = 0; j < cuts.length - 1; j++) { const c = cuts[j], n = cuts[j + 1]; if (c.xc + c.w2 > n.xc - n.w1 - 0.6) c.w2 = Math.max(1.2, n.xc - n.w1 - 0.6 - c.xc); }
    let cutEdge = '';
    for (const q of cuts.slice().reverse()) cutEdge += `L${f1(q.xc + q.w2)} 7 L${f1(q.xc + 0.9)} ${f1(7 - q.d + 0.9)} Q${f1(q.xc)} ${f1(7 - q.d)} ${f1(q.xc - 0.9)} ${f1(7 - q.d + 0.9)} L${f1(q.xc - q.w1)} 7 `;
    const blade = `M26 -7 L${T - 8} -7 L${T} -0.5 L${T - 3.5} 7 ${cutEdge}L36 7 L36 4 L26 4Z`;
    const bows = {
      round: 'M31 0 A20 20 0 1 0 -9 0 A20 20 0 1 0 31 0Z',
      square: 'M-9 -9 Q-9 -19.5 3 -19.5 H17 Q30 -19.5 30 -9 V9 Q30 19.5 17 19.5 H3 Q-9 19.5 -9 9Z',
      oval: 'M-9 0 Q-9 -17 10 -17 Q31 -17 31 0 Q31 17 10 17 Q-9 17 -9 0Z',
      cap: 'M-9 -9 Q-9 -19 1 -19.5 H20 Q31 -19 31 -8 V8 Q31 19 20 19.5 H1 Q-9 19 -9 9Z',
    };
    const embs = {
      round: 'M26 0 A15 15 0 1 0 -4 0 A15 15 0 1 0 26 0Z',
      square: 'M-4 -7 Q-4 -15 4 -15 H16 Q25 -15 25 -7 V7 Q25 15 16 15 H4 Q-4 15 -4 7Z',
      oval: 'M-4 0 Q-4 -12.5 10 -12.5 Q26 -12.5 26 0 Q26 12.5 10 12.5 Q-4 12.5 -4 0Z',
      cap: 'M-4 -7 Q-4 -14 3 -14.5 H18 Q26 -14 26 -6 V6 Q26 14 18 14.5 H3 Q-4 14 -4 7Z',
    };
    const bow = bows[sp.bow as keyof typeof bows], emb = embs[sp.bow as keyof typeof embs], capCol = sp.cap ?? '#3f78c8';
    const hole = 'M3.6 0 A3.6 3.6 0 1 1 -3.6 0 A3.6 3.6 0 1 1 3.6 0Z';
    const [ox, oy] = toLocR(turn, 1, 1), [sx, sy] = toLocR(turn, 1.6, 2.4);
    const shape = `<path d="${bow} ${hole}" fill-rule="evenodd"/><path d="${blade}"/>`;
    const capArt = sp.bow !== 'cap' ? '' : `<path d="${emb} ${hole}" fill="${g.lin([[0, mix(capCol, '#ffffff', 0.35)], [0.5, capCol], [1, mix(capCol, '#000000', 0.45)]], 60, turn)}" fill-rule="evenodd"/><path d="${emb}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/><path d="${emb}" fill="none" stroke="${lite}" stroke-width="1.1"/><circle r="6.2" fill="${m}"/><circle r="6.2" fill="none" stroke="#000" stroke-opacity=".4" stroke-width=".7"/>`;
    body += `<g transform="${tf}">
      <g fill="#000" opacity=".36" filter="url(#th-b2)" transform="translate(${f1(sx)} ${f1(sy)})">${shape}</g>
      <path d="${blade}" fill="${m}"/><path d="${blade}" fill="${shade}"/>
      <path d="M40 -2 L${T - 13} -2" stroke="#000" stroke-opacity=".42" stroke-width="1.5" stroke-linecap="round"/><path d="M40 -2 L${T - 13} -2" stroke="#fff" stroke-opacity=".6" stroke-width=".9" stroke-linecap="round" transform="translate(${f1(ox * 0.9)} ${f1(oy * 0.9)})"/>
      <path d="${blade}" fill="none" stroke="#000" stroke-opacity=".42" stroke-width=".8" stroke-linejoin="round"/><path d="${blade}" fill="none" stroke="${lite}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M36 4 V7" stroke="#000" stroke-opacity=".3" stroke-width=".8"/>
      <path d="${bow} ${hole}" fill="${m}" fill-rule="evenodd"/><path d="${bow} ${hole}" fill="${shade}" fill-rule="evenodd"/>
      <path d="${emb}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1"/><path d="${emb}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".8" transform="translate(${f1(-ox * 0.7)} ${f1(-oy * 0.7)})"/>
      ${capArt}
      <path d="${bow} ${hole}" fill="none" stroke="#000" stroke-opacity=".42" stroke-width=".8" fill-rule="evenodd"/><path d="${bow}" fill="none" stroke="${lite}" stroke-width="1.3"/>
      <circle r="5" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".9"/><circle r="4.2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".7" transform="translate(${f1(ox * 0.6)} ${f1(oy * 0.6)})"/></g>`;
    // the ring wire lies over this key's bow on the side nearer the top of the key
    over += `<clipPath id="${g.id('o' + i)}"><rect x="-14" y="-24" width="30" height="24" transform="${tf}"/></clipPath>`;
    body += `<g clip-path="url(#${g.id('o' + i)})">${ringArt}</g>`;
    sil += `<g transform="${tf}">${shape}</g>`;
  };
  const arc = (r: number, a0: number, sweep: number) => { const a1 = a0 + sweep, p = (a: number) => `${f1(r * Math.cos(rad(a)))} ${f1(r * Math.sin(rad(a)))}`; return `M${p(a0)} A${r} ${r} 0 1 1 ${p(a1)}`; };
  const ringD = [arc(R, -52, 346), arc(R - 2.7, -46, 346)];
  const ringArt = ringD.map((d) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${ringM}" stroke-width="2.3" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${g.lite(40)}" stroke-width="1.1" stroke-linecap="round"/>`).join('');
  const ringShadow = dsk(1.6, 2.4, ringD.map((d) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".32" stroke-width="2.8" stroke-linecap="round" filter="url(#th-b2)"/>`).join(''));
  const ids = KEYSPEC.slice(0, n).map((_, i) => i);
  // the middle key last, so the fan overlaps the way hanging keys do
  const order = ids.slice().sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
  order.forEach((i) => keyArt(i, i));
  sil += ringD.map((d) => `<path d="${d}" fill="none" stroke="#1a1008" stroke-width="3" stroke-linecap="round"/>`).join('');
  // the fob
  let fob = '', jump = null;
  const FA = -96;
  if (o.fob === 'house tag') {
    const tf = `translate(${f1((R - 1.35 - 12 * 0.55) * Math.cos(rad(FA)))} ${f1((R - 1.35 - 12 * 0.55) * Math.sin(rad(FA)))}) rotate(${FA}) scale(0.55)`, m = g.lin([[0, '#fffdf4'], [1, '#d9cfb4']], 80, FA);
    jump = {tf, cx: 12, r: 8, w: 2.4};
    const tagTag = `<path d="M14 -4 L30 -22 H86 Q92 -22 92 -16 V16 Q92 22 86 22 H30 L14 4Z"`;
    const house = `<path d="M45 -2 L58 -15 L71 -2Z" fill="#c8362f" stroke="#7d1f1a" stroke-width="1.4" stroke-linejoin="round"/><rect x="48" y="-2" width="20" height="14" fill="#c8362f" stroke="#7d1f1a" stroke-width="1.4"/><rect x="55" y="3" width="6" height="9" fill="#fffdf4"/><rect x="50.5" y="1.5" width="4" height="4" fill="#fffdf4"/><rect x="61.5" y="1.5" width="4" height="4" fill="#fffdf4" opacity="0"/>`;
    fob = `<g transform="${tf}">
      <g fill="#000" opacity=".3" filter="url(#th-b2)" transform="translate(${f1(toLocR(FA, 3, 4)[0])} ${f1(toLocR(FA, 3, 4)[1])})">${tagTag}/></g>
      <circle cx="12" cy="0" r="8" fill="none" stroke="${ringM}" stroke-width="2.4"/>${tagTag} fill="${m}"/><g transform="rotate(90 58 0)">${house}</g>
      <circle cx="26" cy="0" r="3.6" fill="#3a2d25" fill-opacity=".55"/>${lay(tagTag, g, 80, 0.5)}${rim(tagTag, g, 80, '#6a5c3c', 0.5)}</g>`;
    sil += `<g transform="${tf}">${tagTag}/></g>`;
  } else if (o.fob === 'car fob') {
    const tf = `translate(${f1((R - 1.35 - 14 * 0.55) * Math.cos(rad(FA)))} ${f1((R - 1.35 - 14 * 0.55) * Math.sin(rad(FA)))}) rotate(${FA}) scale(0.55)`;
    jump = {tf, cx: 14, r: 9, w: 2.6};
    const bodyTag = `<path d="M18 -14 C24 -26 40 -29 70 -29 H100 Q122 -29 122 0 Q122 29 100 29 H70 C40 29 24 26 18 14Z"`;
    const m = g.lin([[0, '#4a4e57'], [0.5, '#1f2127'], [1, '#0d0e11']], 90, FA);
    const btn = (cx: number, cy: number, sym: string) => `<circle cx="${cx}" cy="${cy}" r="9.4" fill="#000" opacity=".5" filter="url(#th-b1)"/><circle cx="${cx}" cy="${cy}" r="8.6" fill="${g.lin([[0, '#2b2f36'], [1, '#14161a']], 14, FA)}"/><circle cx="${cx}" cy="${cy}" r="8.6" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="14 40" stroke-dashoffset="-12"/><circle cx="${cx}" cy="${cy}" r="7.6" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="1" stroke-dasharray="12 40" stroke-dashoffset="-36"/><g transform="translate(${cx} ${cy}) scale(0.82) translate(${-cx} ${-cy})">${sym}</g>`;
    const lockSym = (cx: number, cy: number, open: boolean) => `<rect x="${cx - 3.8}" y="${cy - 0.4}" width="7.6" height="5.4" rx="1" fill="#9aa0a8"/><path d="M${cx - 2.4} ${cy - 0.4} v-2.4 a2.4 2.4 0 0 1 4.8 0 ${open ? 'v-1.6' : 'v2.4'}" fill="none" stroke="#9aa0a8" stroke-width="1.2"/>`;
    fob = `<g transform="${tf}">
      <g fill="#000" opacity=".34" filter="url(#th-b4)" transform="translate(${f1(toLocR(FA, 5, 7)[0])} ${f1(toLocR(FA, 5, 7)[1])})">${bodyTag}/></g>
      <circle cx="14" cy="0" r="9" fill="none" stroke="${ringM}" stroke-width="2.6"/>${bodyTag} fill="${m}"/>
      <path d="M32 -21 C60 -24 94 -24 110 -15" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="7" stroke-linecap="round" filter="url(#th-b4)"/>
      ${btn(48, -10, lockSym(48, -10, false))}${btn(48, 12, lockSym(48, 12, true))}${btn(76, 0, '<rect x="70" y="-3.4" width="12" height="7" rx="1.6" fill="none" stroke="#9aa0a8" stroke-width="1.3"/><path d="M70 -1 H82" stroke="#9aa0a8" stroke-width="1"/>')}
      <ellipse cx="102" cy="0" rx="9.5" ry="9.5" fill="#6d727a"/><ellipse cx="102" cy="0" rx="8" ry="8" fill="#15171b"/><path d="M98.4 2.6 L102 -3.4 L105.6 2.6" fill="none" stroke="#9aa0a8" stroke-width="1.4" stroke-linejoin="round"/>
      ${bodyTag} fill="none" stroke="#000" stroke-width="1.2" stroke-opacity=".7"/>${bodyTag} fill="none" stroke="${g.lite(90, FA)}" stroke-width="1.2" stroke-opacity=".3"/></g>`;
    sil += `<g transform="${tf}">${bodyTag}/></g>`;
  }
  // the jump ring and the split ring interlock: the split ring's wire runs over one side of the small ring and under the other
  let jumpOver = '';
  if (jump) {
    const cid = g.id('jo'), {tf, cx, r, w} = jump;
    over += `<clipPath id="${cid}"><rect x="${cx - 14}" y="-24" width="28" height="24" transform="${tf}"/></clipPath>`;
    jumpOver = `<g clip-path="url(#${cid})"><g transform="${tf}"><circle cx="${cx}" cy="0" r="${r}" fill="none" stroke="${ringM}" stroke-width="${w}"/><circle cx="${cx}" cy="0" r="${r + w / 2}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width=".7"/></g></g>
      <g transform="${tf}">${[-1, 1].map((sg) => `<ellipse cx="${cx}" cy="${sg * r}" rx="3.4" ry="2.6" fill="#000" opacity=".32" filter="url(#th-b1)"/>`).join('')}</g>`;
  }
  const oy = o.fob === 'plain' ? -44 : -6;
  return {art: `<g transform="translate(0 ${oy})">${g.out()}<defs>${over}</defs>${ringShadow}${fob}${ringArt}${jumpOver}${body}</g>`, sil: `<g transform="translate(0 ${oy})">${sil}</g>`, cast: [3.4, 5.4, 4, 0.34], contact: [1, 1.6, 2, 0.48]};
};

/* ================= 4. small potted plant ================= */
const POTS = {terracotta: ['#e39a74', '#c4714a', '#87432a', '#c4714a'], white: ['#ffffff', '#e8e6e0', '#aeaba2', '#f1efe9'], sage: ['#c3d5bc', '#9db796', '#617b5f', '#9db796']};
const heartD = (s: number) => `M${f1(s)} 0 C${f1(.75 * s)} ${f1(-.28 * s)} ${f1(.35 * s)} ${f1(-.62 * s)} ${f1(.05 * s)} ${f1(-.48 * s)} C${f1(-.18 * s)} ${f1(-.34 * s)} ${f1(-.1 * s)} ${f1(-.1 * s)} ${f1(.08 * s)} 0 C${f1(-.1 * s)} ${f1(.1 * s)} ${f1(-.18 * s)} ${f1(.34 * s)} ${f1(.05 * s)} ${f1(.48 * s)} C${f1(.35 * s)} ${f1(.62 * s)} ${f1(.75 * s)} ${f1(.28 * s)} ${f1(s)} 0Z`;
const leafD = (len: number, w: number) => `M0 0 C${f1(len * .25)} ${f1(-w)} ${f1(len * .72)} ${f1(-w * .85)} ${f1(len)} 0 C${f1(len * .72)} ${f1(w * .85)} ${f1(len * .25)} ${f1(w)} 0 0Z`;
const mkPlant = (rot: number, key: string, o: Required<PlantLook>): Drawn => {
  const g = grads(key, rot), [pl, pm, pd] = POTS[o.pot], R1 = 78, R2 = 63, RS = 93, rn = rng(41);
  const body = g.lin([[0, pl], [0.5, pm], [1, pd]], 100);
  const wall = g.lin([[0, mix(pd, '#000000', 0.45)], [0.5, mix(pd, '#000000', 0.1)], [1, pl]], 70);
  const sauc = g.lin([[0, mix(pm, '#000000', 0.12)], [1, mix(pd, '#000000', 0.3)]], 100);
  // the soil, with grit and a few small stones
  let soil = '';
  for (let i = 0; i < 46; i++) { const a = rn() * 6.283, r = Math.sqrt(rn()) * 53; soil += `<circle cx="${f1(r * Math.cos(a))}" cy="${f1(r * Math.sin(a))}" r="${f1(0.8 + rn() * 1.1)}" fill="${rn() < 0.5 ? '#6a5240' : '#241811'}" opacity=".7"/>`; }
  let gravel = '';
  let sil = `<circle r="${RS}"/>`, top = '';
  if (o.plant === 'succulent') {
    const rings = [{n: 8, len: 52, w: 21, off: 0}, {n: 8, len: 44, w: 19, off: 0.5}, {n: 7, len: 35, w: 16, off: 0.2}, {n: 6, len: 26, w: 13, off: 0.7}, {n: 5, len: 17, w: 10, off: 0.1}];
    rings.forEach((rg, ri) => {
      for (let i = 0; i < rg.n; i++) {
        const ang = (i + rg.off + (hash(ri * 9 + i) - 0.5) * 0.2) * 360 / rg.n, c = Math.cos(rad(ang)), s = Math.sin(rad(ang)), tt = clamp(0.5 + 0.7 * facing(rot, c, s), 0, 1);
        const len = rg.len * (0.94 + hash(ri * 7 + i + 2) * 0.12), fill = mix(mix('#4b7a5f', '#7ea98a', ri / 5), '#c6e0c4', tt * 0.85);
        top += `<g transform="rotate(${f1(ang)})"><path d="${leafD(len, rg.w)}" fill="#0d1a10" opacity=".28" transform="translate(${f1(toLocR(ang, 1.8, 2.6)[0])} ${f1(toLocR(ang, 1.8, 2.6)[1])})"/>
          <path d="${leafD(len, rg.w)}" fill="${fill}"/><path d="M${f1(len * 0.1)} 0 L${f1(len * 0.82)} 0" stroke="#2e5a3f" stroke-opacity=".3" stroke-width="1.2"/>
          ${ri < 3 ? `<path d="M${f1(len * 0.8)} ${f1(-rg.w * 0.34)} Q${f1(len * 0.97)} ${f1(-rg.w * 0.12)} ${f1(len)} 0 Q${f1(len * 0.97)} ${f1(rg.w * 0.12)} ${f1(len * 0.8)} ${f1(rg.w * 0.34)}Z" fill="#cf6f86" opacity=".45"/>` : ''}
          <path d="${leafD(len, rg.w)}" fill="none" stroke="#1b3a27" stroke-opacity=".5" stroke-width=".9"/></g>`;
      }
    });
    top += `<circle r="4" fill="#9cc7a2"/>`;
  } else if (o.plant === 'cactus') {
    const N = 14, RC = 47;
    let ribs = '', spines = '';
    for (let i = 0; i < N; i++) {
      const a0 = i * 2 * Math.PI / N, a1 = (i + 1) * 2 * Math.PI / N, am = (a0 + a1) / 2, tt = clamp(0.5 + 0.8 * facing(rot, Math.cos(am), Math.sin(am)), 0, 1);
      ribs += `<path d="M0 0 L${f1(RC * Math.cos(a0))} ${f1(RC * Math.sin(a0))} A${RC} ${RC} 0 0 1 ${f1(RC * Math.cos(a1))} ${f1(RC * Math.sin(a1))}Z" fill="${mix('#27553a', '#79b172', tt)}" stroke="#16331f" stroke-opacity=".7" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M${f1(5 * Math.cos(am - 0.05))} ${f1(5 * Math.sin(am - 0.05))} L${f1(RC * Math.cos(am - 0.02))} ${f1(RC * Math.sin(am - 0.02))}" stroke="#fff" stroke-opacity="${(0.1 + 0.2 * tt).toFixed(2)}" stroke-width="3" stroke-linecap="round"/>`;
      for (const r of [13, 21, 29, 37]) {
        const px = r * Math.cos(am), py = r * Math.sin(am);
        spines += `<circle cx="${f1(px)}" cy="${f1(py)}" r="1.5" fill="#efe6c0"/>` + [0, 1, 2, 3, 4, 5].map((k) => { const sa = am + (k - 2.5) * 0.5, sl = 4.4 + hash(i * 11 + k + r) * 2.6; return `<path d="M${f1(px)} ${f1(py)} l${f1(sl * Math.cos(sa))} ${f1(sl * Math.sin(sa))}" stroke="#f6f0d6" stroke-opacity=".9" stroke-width=".7" stroke-linecap="round"/>`; }).join('');
      }
    }
    const petals = Array.from({length: 8}, (_, i) => `<ellipse cx="8" cy="0" rx="7.5" ry="3.1" fill="${i % 2 ? '#e9648f' : '#f08aa8'}" transform="rotate(${i * 45 + 8})"/>`).join('');
    top += dsk(3, 4.5, `<circle r="${RC}" fill="#0d1a10" opacity=".35" filter="url(#th-b4)"/>`) + ribs +
      `<circle r="${RC}" fill="${g.rad(0, 0, RC, [[0, '#0b1f10', 0.5], [0.45, '#0b1f10', 0], [1, '#0b1f10', 0.1]])}"/><circle r="${RC}" fill="${g.rad(-16, -16, 50, [[0, '#fff', 0.34], [1, '#fff', 0]])}"/>${spines}${petals}<circle r="3.8" fill="#f7d052"/><circle r="3.8" fill="none" stroke="#a97812" stroke-width=".8"/>`;
    // gravel dressing: many small irregular opaque stones packed over the soil ring (never over the cactus body), each with a tiny
    // highlight on its top-left and a dark edge bottom-right; the dark soil shows only in the small gaps between them
    const rg = rng(97), warm = ['#a89f90', '#c9bfa9', '#8f8678', '#b7ab96', '#d6ccb6', '#7d7569', '#bfb49c'];
    for (let k = 0; k < 230; k++) {
      const a = rg() * 6.283, rr = Math.sqrt(RC * RC + rg() * (54.2 * 54.2 - RC * RC)), sz = 1.5 + rg() * 1.9;
      if (rr - sz < RC - 0.5 || rr + sz > 55.4) continue;
      const cx = rr * Math.cos(a), cy = rr * Math.sin(a), rot0 = rg() * 6.283, pts = [];
      for (let q = 0; q < 6; q++) { const th = rot0 + q * Math.PI / 3, w = sz * (0.78 + rg() * 0.4); pts.push([cx + w * Math.cos(th), cy + w * Math.sin(th)]); }
      const [dx, dy] = toLoc(0.5 * sz, 0.6 * sz), [hx2, hy2] = toLoc(-0.38 * sz, -0.4 * sz);
      gravel += `<path d="${poly(pts)}Z" fill="#241a12" transform="translate(${f1(dx)} ${f1(dy)})"/><path d="${poly(pts)}Z" fill="${warm[Math.floor(rg() * warm.length)]}"/><circle cx="${f1(cx + hx2)}" cy="${f1(cy + hy2)}" r="${f1(sz * 0.3)}" fill="#fff" opacity=".6"/>`;
    }
  } else {
    // trailing: a heart-leaved vine mounded in the pot and hanging over its rim onto the desk. The stems lie UNDER the leaves;
    // each leaf hangs on a short stalk leaving the stem at a node, its notch at the stalk's end, its midrib running on in the
    // stalk's direction; leaves alternate sides, point out and forward, and shrink towards the tip, which ends in a tiny new leaf
    const leaf = (x: number, y: number, ang: number, s2: number, sd: number, petiole = 0) => {
      const tt = clamp(0.5 + 0.7 * facing(rot, Math.cos(rad(ang)), Math.sin(rad(ang))), 0, 1), fill = mix('#244f2c', '#69a35a', tt);
      const tf = `translate(${f1(x)} ${f1(y)}) rotate(${f1(ang)}) translate(${f1(-0.08 * s2)} 0)`;
      const vein = (x0: number, y0: number, x1: number, y1: number) => `M${f1(x0 * s2)} ${f1(y0 * s2)} L${f1(x1 * s2)} ${f1(y1 * s2)}`;
      sil += `<g transform="${tf}"><path d="${heartD(s2)}"/></g>`;
      return `<g transform="${tf}"><path d="${heartD(s2)}" fill="#0d1a10" opacity=".3" transform="translate(${f1(toLocR(ang, 2, 3)[0])} ${f1(toLocR(ang, 2, 3)[1])})"/>
        <path d="${heartD(s2)}" fill="${fill}"/><ellipse cx="${f1(s2 * 0.55)}" cy="${f1((hash(sd) - 0.5) * s2 * 0.3)}" rx="${f1(s2 * 0.24)}" ry="${f1(s2 * 0.12)}" fill="#bfd68f" opacity=".26" transform="rotate(${f1((hash(sd + 3) - 0.5) * 40)} ${f1(s2 * 0.55)} 0)"/>
        <path d="${vein(0.08, 0, 0.9, 0)}" stroke="#163a20" stroke-opacity=".6" stroke-width="1" stroke-linecap="round" fill="none"/><path d="${vein(0.3, 0, 0.5, -0.2)} ${vein(0.3, 0, 0.5, 0.2)} ${vein(0.52, 0, 0.7, -0.13)} ${vein(0.52, 0, 0.7, 0.13)}" stroke="#163a20" stroke-opacity=".4" stroke-width=".7" stroke-linecap="round" fill="none"/>
        <path d="${heartD(s2)}" fill="none" stroke="#10291a" stroke-opacity=".55" stroke-width=".9"/></g>`;
    };
    // the crown, centred on the pot: a ring of leaves spilling a little over the rim on every side, then leaves on a spiral
    // that cover the soil evenly from the middle outwards, all pointing away from the centre
    for (let i = 0; i < 11; i++) { const a2 = i * 360 / 11 + (hash(i + 50) - 0.5) * 12; top += leaf(61 * Math.cos(rad(a2)), 61 * Math.sin(rad(a2)), a2 + (hash(i + 60) - 0.5) * 24, 22 + hash(i + 70) * 6, i + 100); }
    for (let i = 0; i < 24; i++) { const a2 = i * 137.5, r = 3 + 42 * Math.sqrt((23 - i) / 23); top += leaf(r * Math.cos(rad(a2)), r * Math.sin(rad(a2)), a2 + (hash(i + 2) - 0.5) * 30, 24 + hash(i + 9) * 8 - (i > 17 ? 6 : 0), i); }
    const VINES = [{a: 38, len: 150, ph: 0.4}, {a: 150, len: 122, ph: 2.1}, {a: 262, len: 132, ph: 4}];
    let vines = '', vleaves = '';
    VINES.forEach((v, vi) => {
      const dx = Math.cos(rad(v.a)), dy = Math.sin(rad(v.a)), pts = [];
      const P = (s2: number) => ({x: dx * s2 - dy * 15 * Math.sin(s2 / 27 + v.ph), y: dy * s2 + dx * 15 * Math.sin(s2 / 27 + v.ph)});
      for (let s2 = 30; s2 <= 30 + v.len; s2 += 4) pts.push(P(s2));
      const stem = poly(pts.map((p) => [p.x, p.y]));
      vines += `<path d="${stem}" fill="none" stroke="#1a2a12" stroke-opacity=".35" stroke-width="3.4" stroke-linecap="round" transform="translate(${f1(toLoc(1, 1.6)[0])} ${f1(toLoc(1, 1.6)[1])})"/><path d="${stem}" fill="none" stroke="#4f6e38" stroke-width="2.2" stroke-linecap="round"/>`;
      sil += `<path d="${stem}" fill="none" stroke="#1a1008" stroke-width="3" stroke-linecap="round"/>`;
      const list = [];
      for (let k = 0; 40 + k * 17 < 30 + v.len - 4; k++) {
        const s2 = 40 + k * 17, p = P(s2), q = P(s2 + 3), tan = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI, side = k % 2 ? 1 : -1;
        const u = (s2 - 30) / v.len, size = (26 - 14 * u) * (0.9 + hash(vi + k) * 0.2), pl = 4 + size * 0.22, dir = tan + side * (42 + hash(vi * 20 + k) * 16), px = p.x + pl * Math.cos(rad(dir)), py = p.y + pl * Math.sin(rad(dir));
        vleaves += `<path d="M${f1(p.x)} ${f1(p.y)} L${f1(px)} ${f1(py)}" stroke="#4f6e38" stroke-width="1.4" stroke-linecap="round"/>`;
        list.push([px, py, dir, size, vi * 30 + k]);
      }
      const e = P(30 + v.len), e2 = P(30 + v.len - 3);
      list.push([e.x, e.y, Math.atan2(e.y - e2.y, e.x - e2.x) * 180 / Math.PI, 8, vi * 30 + 29]);
      for (const [x, y, ang, s2, sd] of list.reverse()) vleaves += leaf(x, y, ang, s2, sd);
    });
    top += vines + vleaves;
  }
  // the pot: a saucer, the rim, the inner wall (dark where it faces away from the light), the soil
  const art = `${dsk(4, 6, `<circle r="${RS}" fill="#000" opacity=".18" filter="url(#th-b4)"/>`)}
    <circle r="${RS}" fill="${sauc}"/><circle r="${RS - 5}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="2"/>${dsk(1.4, 1.4, `<circle r="${RS - 4}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/>`)}<circle r="${RS}" fill="none" stroke="${g.lite(100)}" stroke-width="1.8"/>
    ${dsk(3.2, 4.4, `<circle r="${R1 + 1}" fill="#000" opacity=".4" filter="url(#th-b4)"/>`)}
    <circle r="${R1}" fill="${body}"/><circle r="${R1}" fill="${g.shade(100)}"/><circle r="${R1}" fill="${g.lite(100)}" opacity=".55"/>
    <circle r="${R1 - 1}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1"/><circle r="${R1 - 6}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.2"/>
    ${dsk(1.2, 1.2, `<circle r="${R1 - 5}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.3"/>`)}<circle r="${R1}" fill="none" stroke="${g.lite(100)}" stroke-width="2"/>
    <circle r="${R2}" fill="${wall}"/><circle r="${R2}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.4"/>
    <circle r="${R2 - 8}" fill="#2f2118"/>${soil}<circle r="${R2 - 8}" fill="${g.rad(0, 0, 58, [[0, '#000', 0], [0.7, '#000', 0], [1, '#000', 0.35]])}"/>${gravel}
    ${top}`;
  return {art: `${g.out()}${art}`, sil, cast: [11, 16, 8, 0.38], contact: [2.6, 3.8, 3, 0.5]};
};

/* ================= 5. coins and a folded banknote (an invented currency) ================= */
type CoinMetal = 'gold' | 'silver' | 'copper';
const COINMET: Record<CoinMetal, string[]> = {gold: ['#fff2b4', '#d9ad40', '#775414'], silver: ['#fdfdfe', '#aeb5be', '#585e66'], copper: ['#f6bb92', '#c26e3e', '#6a3216']};
// euro coins, at their real sizes to each other (diameter in mm x 1.1 = radius here): the two-tone
// 2 and 1 euro (a ring round a centre of the other metal), the gold 50/20/10 cent and the copper 5
// cent; their common side: the value, EURO or EURO CENT, a few lines of a map and the ring of
// twelve stars. A simplified look, not a copy of the coins.
// one scale for the note and the coins: 133 mm = 178 units, so 1.34 units per mm and radius = diameter / 2 x 1.34
type EuroCoin = [number, number, number, string | string[], string, number];
const EURO_COINS: EuroCoin[] = ([
  [70, 10, 25.75, ['silver', 'gold'], '2', 10], [82, 48, 23.25, ['gold', 'silver'], '1', -25], [32, 116, 24.25, 'gold', '50', 15],
  [66, 90, 22.25, 'gold', '20', -20], [-8, 116, 19.75, 'gold', '10', -10], [-60, 114, 21.25, 'copper', '5', 20]] as EuroCoin[]).map(([x, y, mm, mt, v, a]) => [x, y, mm / 2 * 1.34, mt, v, a] as EuroCoin);
const mkMoney = (rot: number, key: string, o: Required<MoneyLook>): Drawn => {
  const g = grads(key, rot), n = o.coins;
  let art = '', sil = '';
  // the euro coins' common side as an illustration: the value is the dominant element (a big condensed serif
  // numeral, embossed: light edge top-left, dark edge bottom-right), "EURO" or "EURO CENT" small below it, a
  // simplified map over fine diagonal lines with the ring of twelve stars on 1, 2 euro and 10, 20, 50 cent;
  // the copper cents put the numeral on the left, EURO CENT above it and a small globe on the right
  let ecN = 0;
  const SERIF = "'Times New Roman', Times, 'Liberation Serif', serif";
  const euroCoin = ([x, y, r, mt, v, a]: EuroCoin) => {
    const two = Array.isArray(mt), mo = COINMET[(two ? mt[0] : mt) as CoinMetal], mi = COINMET[(two ? mt[1] : mt) as CoinMetal], id = ++ecN;
    const globe = v === '5', euro = v === '1' || v === '2', flower = v === '20';
    const ring = g.lin([[0, mo[0]], [0.5, mo[1]], [1, mo[2]]], r * 1.3), core = g.lin([[0, mi[0]], [0.5, mi[1]], [1, mi[2]]], r);
    const [ex, ey] = toLocR(a, 1, 1), eo = 0.45 + r * 0.02, ox = ex * eo, oy = ey * eo;
    // the 20 cent's "Spanish flower" edge: seven shallow notches
    const edgeD = (R: number) => { const p = []; for (let k = 0; k <= 120; k++) { const th = k * Math.PI * 2 / 120, rr = flower ? R * (1 - 0.06 * Math.pow(Math.max(0, Math.cos(7 * th)), 6)) : R; p.push([rr * Math.cos(th), rr * Math.sin(th)]); } return poly(p) + 'Z'; };
    const raised = (fn: (c: string) => string, k = 1) => `<g transform="translate(${f1(-ox * k)} ${f1(-oy * k)})">${fn(mi[0])}</g><g transform="translate(${f1(ox * k)} ${f1(oy * k)})">${fn(mi[2])}</g>${fn(mi[1])}`;
    const star = (cx: number, cy: number, s: number) => { const p = []; for (let k = 0; k < 10; k++) { const rr = k % 2 ? s * 0.42 : s, th = k * Math.PI / 5 - Math.PI / 2; p.push([cx + rr * Math.cos(th), cy + rr * Math.sin(th)]); } return `<path d="${poly(p)}Z" fill="${mo[2]}" opacity=".7"/>`; };
    const stars = Array.from({length: 12}, (_, k) => { const th = k * Math.PI / 6 - Math.PI / 2; return star(0.9 * r * Math.cos(th), 0.9 * r * Math.sin(th), r * 0.055); }).join('');
    // fine parallel diagonal lines over the half of the coin that carries the map or the globe
    const clipId = g.id('ec' + id), left = !globe && !euro;
    const lines = Array.from({length: 22}, (_, k) => { const o2 = (k - 11) * r * 0.085; return `<path d="M${f1(-r + o2)} ${f1(r)} L${f1(r + o2)} ${f1(-r)}" stroke="${mi[2]}" stroke-opacity=".5" stroke-width="${f1(r * 0.03)}"/>`; }).join('');
    // the side carrying the map or globe: faint fine lines there only
    const half = `<clipPath id="${clipId}"><path d="M0 ${f1(-r * 0.84)} A${f1(r * 0.84)} ${f1(r * 0.84)} 0 0 ${left ? 0 : 1} 0 ${f1(r * 0.84)}Z"/></clipPath>`;
    // a small map of Europe: a few flat landmasses, only a little darker than the metal, low relief;
    // drawn in a box (cx, cy, w) so it never reaches the numeral
    const map = (cx: number, cy: number, w: number) => { const P = (x2: number, y2: number) => `${f1((cx + x2 * w) * r)} ${f1((cy + y2 * w) * r)}`;
      const land = `M${P(-0.5, 0.1)} C${P(-0.45, -0.2)} ${P(-0.2, -0.32)} ${P(0, -0.22)} C${P(0.18, -0.36)} ${P(0.42, -0.3)} ${P(0.5, -0.1)} C${P(0.44, 0.06)} ${P(0.3, 0.12)} ${P(0.2, 0.3)} C${P(0.1, 0.42)} ${P(-0.04, 0.36)} ${P(-0.08, 0.2)} C${P(-0.2, 0.32)} ${P(-0.36, 0.36)} ${P(-0.44, 0.26)}Z` +
        `M${P(-0.1, -0.36)} C${P(-0.06, -0.56)} ${P(0.12, -0.6)} ${P(0.2, -0.44)} C${P(0.1, -0.4)} ${P(0, -0.36)} ${P(-0.04, -0.3)}Z M${P(-0.46, -0.24)} C${P(-0.42, -0.36)} ${P(-0.3, -0.36)} ${P(-0.3, -0.26)}Z`;
      return `<path d="${land}" fill="${mi[0]}" opacity=".5" transform="translate(${f1(-ox * 0.4)} ${f1(-oy * 0.4)})"/><path d="${land}" fill="${mi[2]}" opacity=".28"/>`; };
    // the invented currency's emblem: a laurel branch curving round the coin's free side
    const laurel = (cx: number, cy: number, w: number, dir = 1) => { let out = '';
      for (let k = 0; k < 7; k++) { const t = k / 6, th = (-0.9 + 1.8 * t), px = cx + dir * Math.cos(th) * w * 0.45 - dir * w * 0.2, py = cy + Math.sin(th) * w * 0.62;
        const ang = th * 57.3 + (dir > 0 ? 90 : -90);
        for (const side of [-1, 1]) out += `<ellipse cx="${f1((px + side * 0.05 * w * Math.cos(th)) * r)}" cy="${f1((py + side * 0.05 * w * Math.sin(th)) * r)}" rx="${f1(0.055 * w * r)}" ry="${f1(0.12 * w * r)}" transform="rotate(${f1(ang + side * 35)} ${f1((px + side * 0.05 * w * Math.cos(th)) * r)} ${f1((py + side * 0.05 * w * Math.sin(th)) * r)})" fill="${mi[2]}" opacity=".45"/>`; }
      const pts = Array.from({length: 13}, (_, k) => { const th = -0.9 + 1.8 * k / 12; return `${f1((cx + dir * Math.cos(th) * w * 0.45 - dir * w * 0.2) * r)} ${f1((cy + Math.sin(th) * w * 0.62) * r)}`; });
      return `<path d="M${pts.join(' L')}" fill="none" stroke="${mi[2]}" stroke-opacity=".45" stroke-width="${f1(r * 0.03)}"/>` + out; };
    const globeArt = (cx: number, cy: number, gr: number) => { const s = (v2: number) => f1(v2 * r), fill = mi[2]; return `<g opacity=".65"><circle cx="${s(cx)}" cy="${s(cy)}" r="${s(gr)}" fill="none" stroke="${fill}" stroke-width="${f1(r * 0.035)}"/>` +
      `<path d="M${s(cx - gr)} ${s(cy)} H${s(cx + gr)} M${s(cx - gr * 0.86)} ${s(cy - gr * 0.5)} Q${s(cx)} ${s(cy - gr * 0.66)} ${s(cx + gr * 0.86)} ${s(cy - gr * 0.5)} M${s(cx - gr * 0.86)} ${s(cy + gr * 0.5)} Q${s(cx)} ${s(cy + gr * 0.66)} ${s(cx + gr * 0.86)} ${s(cy + gr * 0.5)}" fill="none" stroke="${fill}" stroke-width="${f1(r * 0.022)}"/>` +
      `<ellipse cx="${s(cx)}" cy="${s(cy)}" rx="${s(gr * 0.42)}" ry="${s(gr)}" fill="none" stroke="${fill}" stroke-width="${f1(r * 0.022)}"/>` +
      `<path d="M${s(cx - gr * 0.3)} ${s(cy - gr * 0.4)} q${s(gr * 0.3)} ${s(-gr * 0.25)} ${s(gr * 0.5)} ${s(0)} q${s(-gr * 0.05)} ${s(gr * 0.3)} ${s(-gr * 0.25)} ${s(gr * 0.5)} q${s(-gr * 0.3)} ${s(-gr * 0.15)} ${s(-gr * 0.25)} ${s(-gr * 0.5)}Z" fill="${fill}" opacity=".7"/></g>`; };
    // the numeral: upright, never squeezed; two digits are set smaller instead
    const numeral = (cx: number, cy: number, h: number) => raised((fill: string) => `<text x="${f1(cx * r)}" y="${f1((cy + h / 2) * r)}" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="${f1(h * r / 0.68)}" fill="${fill}">${v}</text>`, 0.6);
    const words = (cx: number, cy: number, size: number, lines: string[]) => raised((fill: string) => lines.map((t: string, k: number) => `<text x="${f1(cx * r)}" y="${f1((cy + k * size * 1.05) * r)}" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="${f1(size * r)}" letter-spacing="${f1(size * r * 0.06)}" fill="${fill}">${t}</text>`).join(''), 0.25);
    const rimLite = `<path d="${edgeD(r - 0.8)}" fill="none" stroke="${g.lite(r * 1.3)}" stroke-width="1.7"/>`;
    // laid out as the real common sides: 1 and 2 euro, the big numeral left, EURO beside it, the map
    // upper right; 10/20/50 cent, the map left, the numeral right with EURO CENT under it; the copper
    // cents, the numeral left, EURO CENT above the globe on the right
    let face;
    if (inv) face = (globe || euro ? laurel(0.42, 0, 0.9, 1) : laurel(-0.42, 0, 0.9, -1)) + (globe || euro ? numeral(-0.22, -0.06, 0.95) + words(-0.22, 0.6, 0.12, [euro ? (v === '1' ? 'ONE' : 'TWO') : 'CENTS']) : numeral(0.16, -0.08, 0.62) + words(0.16, 0.42, 0.12, ['CENTS']));
    else if (globe) face = globeArt(0.36, 0.14, 0.3) + words(0.36, -0.42, 0.13, ['EURO', 'CENT']) + numeral(-0.34, 0.02, 0.95);
    else if (euro) face = map(0.38, -0.3, 0.62) + numeral(-0.3, 0.02, 1.05) + words(0.4, 0.3, 0.2, ['EURO']);
    else face = map(-0.4, -0.05, 0.7) + numeral(0.3, -0.1, 0.62) + words(0.3, 0.42, 0.13, ['EURO', 'CENT']);
    art += `<g transform="translate(${x} ${y})">
      ${dsk(2.4, 3.3, `<path d="${edgeD(r)}" fill="#000" opacity=".36" filter="url(#th-b2)"/>`)}
      <path d="${edgeD(r)}" fill="${ring}"/>${flower ? '' : `<circle r="${r - 1}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.6" stroke-dasharray="1 1.2"/>`}
      <circle r="${f1(two ? r * 0.7 : r - 2.4)}" fill="${core}"/><circle r="${f1(two ? r * 0.7 : r - 2.4)}" fill="none" stroke="#000" stroke-opacity="${two ? 0.4 : 0.22}" stroke-width="${two ? 1.2 : 0.8}"/>
      <g transform="rotate(${a})">${inv ? '' : `<defs>${half}</defs><g clip-path="url(#${clipId})" opacity=".45">${lines}</g>${stars}`}${face}</g>
      <path d="${edgeD(r)}" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="1"/>${rimLite}</g>`;
    sil += `<path d="${edgeD(r)}" transform="translate(${x} ${y})"/>`;
  };
  // the banknote (folded once, a corner turned down) lies under the coins
  let note = '';
  // field gradient (left, right), the numeral's gradient, the left and right window, per value
  const EURO_NOTE = {'10': {f: ['#f0c4bf', '#fde6dc'], n: ['#b3382e', '#7a2a58'], wl: '#b8586a', wr: '#ea9f98', d: '#8a2e28'}, '20': {f: ['#bcd1f1', '#e8e0f6'], n: ['#2f4fa6', '#5b3f9e'], wl: '#4f6fc4', wr: '#c88ad2', d: '#2f4a8a'}, '50': {f: ['#f5cfa2', '#fdeed8'], n: ['#c2661a', '#8c3a1e'], wl: '#d9822a', wr: '#eba86c', d: '#9a4e18'}};
  // the invented currency's notes: the same construction as a real note, its own colours and motifs
  // (a round seal instead of the flag, a guilloche rosette, a classical portico, the value in words)
  const INV_NOTE = {'10': {f: ['#bfe0dc', '#e6f3ef'], n: ['#1f6f68', '#2f5a7a'], wl: '#3f8f86', wr: '#7fbfb4', d: '#1d5a54'}, '20': {f: ['#cfe3c2', '#eef4e2'], n: ['#3d6b2e', '#5a6e2a'], wl: '#5d8f45', wr: '#a9c98a', d: '#335a28'}, '50': {f: ['#ead7bd', '#f8eedf'], n: ['#7a4a22', '#8a5a2a'], wl: '#a06a3a', wr: '#d2aa7a', d: '#6a3e1c'}};
  const INV_WORD = {'10': 'TEN', '20': 'TWENTY', '50': 'FIFTY'};
  const inv = o.currency !== 'euro';
  if (o.note !== false) {
    // a euro note as an illustration (no microtext, signature or serial number): a white margin with the
    // value, the EU flag, the value large and "EURO" below it, two overlapping gothic windows, scattered
    // stars, a plain foil stripe and a fine-lined right margin; one fold crease, one corner turned down
    const v = String(o.note) as '10' | '20' | '50', E = (inv ? INV_NOTE : EURO_NOTE)[v], c2 = E.d;
    const W = 178, H = 96, nt = (inner: string) => `<g transform="translate(-86 56) rotate(-7)">${inner}</g>`, cid = g.id('nt');
    const rt = `<path d="M${-W / 2 + 28} ${-H / 2} H${W / 2} V${H / 2} H${-W / 2} V${-H / 2 + 28}Z"`;
    const gf = g.id('gf'), gn = g.id('gn'), gv = g.id('gv'), gfo = g.id('go'), wid = [g.id('wl'), g.id('wr')];
    const noteDefs = `<linearGradient id="${gf}" gradientUnits="userSpaceOnUse" x1="-63" y1="0" x2="89" y2="0"><stop offset="0" stop-color="${E.f[0]}"/><stop offset="1" stop-color="${E.f[1]}"/></linearGradient>
      <linearGradient id="${gn}" gradientUnits="userSpaceOnUse" x1="-60" y1="-26" x2="-18" y2="0"><stop offset="0" stop-color="${E.n[0]}"/><stop offset="1" stop-color="${E.n[1]}"/></linearGradient>
      <linearGradient id="${gv}" gradientUnits="userSpaceOnUse" x1="-86" y1="26" x2="-66" y2="40"><stop offset="0" stop-color="#3f9a6a"/><stop offset="1" stop-color="#2f5fb0"/></linearGradient>
      <linearGradient id="${gfo}" gradientUnits="userSpaceOnUse" x1="0" y1="-48" x2="0" y2="48"><stop offset="0" stop-color="#dfe3e9"/><stop offset=".2" stop-color="#ecd6ec"/><stop offset=".4" stop-color="#cfe9ec"/><stop offset=".6" stop-color="#f0e8c6"/><stop offset=".8" stop-color="#d8dbe7"/><stop offset="1" stop-color="#bcc2cf"/></linearGradient>`;
    const archD = (x: number, w: number, top: number, bot: number) => `M${x - w} ${bot} V${top + 30} Q${x - w} ${top + 12} ${x} ${top} Q${x + w} ${top + 12} ${x + w} ${top + 30} V${bot}Z`;
    // the invented note's motif: a classical portico (pediment, four columns, steps)
    const portico = `<g><path d="M8 -26 L35 -42 L62 -26Z" fill="${E.wl}"/><path d="M12 -27 L35 -39 L58 -27" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9"/>
      <rect x="6" y="-26" width="58" height="5" fill="${E.wr}"/>${[12, 26, 40, 54].map((x) => `<rect x="${x}" y="-21" width="5" height="48" fill="${E.wr}"/><path d="M${x + 1.6} -21 V27" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/><path d="M${x + 4} -21 V27" stroke="${c2}" stroke-opacity=".35" stroke-width=".8"/>`).join('')}
      <rect x="4" y="27" width="62" height="4" fill="${E.wl}"/><rect x="1" y="31" width="68" height="4" fill="${E.wr}"/><path d="M6 -26 H64 M4 27 H66 M1 31 H69" stroke="${c2}" stroke-opacity=".5" stroke-width=".8"/></g>`;
    // its seal and rosette
    const seal = `<circle cx="-47" cy="-36" r="9" fill="none" stroke="${c2}" stroke-opacity=".7" stroke-width="1.2"/><circle cx="-47" cy="-36" r="6.5" fill="${E.wl}" fill-opacity=".35" stroke="${c2}" stroke-opacity=".5" stroke-width=".7"/>` +
      Array.from({length: 16}, (_, k) => { const th = k * Math.PI / 8; return `<path d="M${f1(-47 + 6.5 * Math.cos(th))} ${f1(-36 + 6.5 * Math.sin(th))} L${f1(-47 + 9 * Math.cos(th))} ${f1(-36 + 9 * Math.sin(th))}" stroke="${c2}" stroke-opacity=".5" stroke-width=".6"/>`; }).join('');
    const rosette = Array.from({length: 12}, (_, k) => `<ellipse cx="-30" cy="24" rx="14" ry="5" transform="rotate(${k * 15} -30 24)" fill="none" stroke="${E.n[0]}" stroke-opacity=".22" stroke-width=".6"/>`).join('');
    const windows = inv ? portico : ([[22, E.wl, 0], [48, E.wr, 1]] as [number, string, number][]).map(([x, col, wi]) => {
      const panes: string[] = [];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) panes.push(`<rect x="${x - 14 + c * 14}" y="${-34 + r * 12}" width="14" height="12" fill="#fff" opacity="${f1(0.05 + hash(wi * 40 + r * 3 + c) * 0.3)}"/>`);
      return `<defs><clipPath id="${wid[wi]}"><path d="${archD(x, 14, -42, 38)}"/></clipPath></defs>
        <path d="${archD(x, 14, -42, 38)}" fill="${col}"/><g clip-path="url(#${wid[wi]})">${panes.join('')}
          <path d="M${x} -42 V38 M${x - 14} -8 H${x + 14} M${x - 14} 16 H${x + 14}" stroke="#fff" stroke-opacity=".6" stroke-width="1"/>
          <path d="${archD(x, 8, -30, 38)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".9"/><circle cx="${x}" cy="-20" r="4.2" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width=".9"/>
          <path d="M${x - 14} 4 Q${x - 7} -8 ${x} 4 Q${x + 7} -8 ${x + 14} 4" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".8"/>
          <rect x="${x - 14}" y="-42" width="28" height="80" fill="${g.lin([[0, '#fff', 0.3], [1, '#000', 0.12]], 60, -7)}"/></g>
        <path d="${archD(x, 14, -42, 38)}" fill="none" stroke="${c2}" stroke-opacity=".75" stroke-width="1.4"/>`;
    }).join('');
    // a ring of twelve small stars: the flag
    const ring = Array.from({length: 12}, (_, k) => { const th = k * Math.PI / 6; return `<circle cx="${f1(-47 + 5.2 * Math.cos(th))}" cy="${f1(-36.5 + 5.2 * Math.sin(th))}" r="1.1" fill="#f3d34c"/>`; }).join('');
    const star = (x: number, y: number, r: number) => { const p = []; for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.45 : r, th = k * Math.PI / 5 - Math.PI / 2; p.push([x + rr * Math.cos(th), y + rr * Math.sin(th)]); } return `<path d="${poly(p)}Z" fill="#f2cf45" opacity="${f1(0.55 + hash(x * 3 + y) * 0.4)}"/>`; };
    let scatter = ''; for (let k = 0; k < 15; k++) scatter += star(-58 + hash(k + 3) * 70, -42 + hash(k + 11) * 84, 1.5 + hash(k + 5) * 1.2);
    const fine = `<path d="M84 -48 V48" stroke="${E.n[0]}" stroke-opacity=".5" stroke-width="10" stroke-dasharray=".5 1.9"/>`;
    note = nt(`<defs><clipPath id="${cid}">${rt}/></clipPath>${noteDefs}</defs>
      ${dskR(-7, 2.6, 3.6, `${rt} fill="#000" opacity=".34" filter="url(#th-b2)"/>`)}
      ${rt} fill="#fbfaf6"/><g clip-path="url(#${cid})">
      <rect x="-63" y="${-H / 2}" width="${W / 2 + 63}" height="${H}" fill="url(#${gf})"/>
      ${Array.from({length: 9}, (_, i) => `<path d="M-63 ${-40 + i * 10} q11 -4 22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0" fill="none" stroke="${E.n[1]}" stroke-opacity=".1" stroke-width="1"/>`).join('')}
      ${inv ? rosette + seal : `${scatter}
      <rect x="-58" y="-44" width="22" height="15" fill="#2f4a9a"/>${ring}<rect x="-58" y="-44" width="22" height="15" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".7"/>`}
      <text x="-60" y="-2" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="36" fill="url(#${gn})">${v}</text>
      <text x="-60" y="14" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="11" letter-spacing="2.4" fill="${c2}" fill-opacity=".9">${inv ? INV_WORD[v] : 'EURO'}</text>
              ${windows}
      <rect x="66" y="${-H / 2}" width="12" height="${H}" fill="url(#${gfo})"/><rect x="70" y="-34" width="5" height="12" rx="1" fill="#fff" opacity=".55"/><rect x="66" y="${-H / 2}" width="12" height="${H}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".7"/>
      <path d="M66.6 ${-H / 2} V${H / 2}" stroke="#fff" stroke-opacity=".8" stroke-width=".8"/>
      ${fine}
      <text x="-84" y="38" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="17" fill="url(#${gv})">${v}</text>
      <path d="M0 ${-H / 2} V${H / 2}" stroke="#000" stroke-opacity=".28" stroke-width="1.6"/><path d="M-1.6 ${-H / 2} V${H / 2}" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>
      <rect x="0" y="${-H / 2}" width="${W / 2}" height="${H}" fill="#000" opacity=".05"/></g>
      <path d="M${-W / 2} ${-H / 2 + 28} L${-W / 2 + 28} ${-H / 2} L${-W / 2 + 28} ${-H / 2 + 28}Z" fill="#10131a" opacity=".3" transform="translate(1.6 1.8)" filter="url(#th-b1)"/>
      <path d="M${-W / 2} ${-H / 2 + 28} L${-W / 2 + 28} ${-H / 2} L${-W / 2 + 28} ${-H / 2 + 28}Z" fill="#f2efe6"/><path d="M${-W / 2} ${-H / 2 + 28} L${-W / 2 + 28} ${-H / 2} L${-W / 2 + 28} ${-H / 2 + 28}Z" fill="${g.shade(40, -7)}"/>
      <path d="M${-W / 2} ${-H / 2 + 28} L${-W / 2 + 28} ${-H / 2}" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>
      ${lay(rt, g, 120, 0.5)}${rim(rt, g, 120, c2, 0.5)}`);
    sil += nt(`${rt}/>`);
  }
  EURO_COINS.slice(0, n).forEach(euroCoin);
  // the note and the coins always share one scale; the strip beside the book is narrower, so there they are smaller together
  const tr = o.currency !== 'euro' ? 'translate(-52 -2)' : 'translate(50 -67)';
  return {art: `<g transform="${tr}">${g.out()}${note}${art}</g>`, sil: `<g transform="${tr}">${sil}</g>`, cast: [3.4, 5, 4, 0.3], contact: [1, 1.6, 2, 0.46]};
};

/* ================= 6. postcard ================= */
// a white card with a white border. Picture side: a flat illustrated landscape in layers (blue-grey
// mountains with pale peaks, green slopes, dark pines, soft clouds), no real place. Written side: a
// vertical divider, a stamp box and address lines on the right, scribbled message and a small inset
// picture on the left
const mkPostcard = (rot: number, key: string, o: Required<PostcardLook>): Drawn => {
  const g = grads(key, rot), W = 250, H = 168, hx = W / 2, hy = H / 2;
  const tag = `<rect x="${-hx}" y="${-hy}" width="${W}" height="${H}" rx="2.5"`;
  const cloud = (x: number, y: number, s: number, op = 0.85) => `<g fill="#fff" opacity="${op}"><ellipse cx="${x}" cy="${y}" rx="${16 * s}" ry="${4.4 * s}"/><ellipse cx="${x + 7 * s}" cy="${y - 3 * s}" rx="${9 * s}" ry="${4.4 * s}"/><ellipse cx="${x - 8 * s}" cy="${y - 2 * s}" rx="${7 * s}" ry="${3.6 * s}"/></g>`;
  const pine = (x: number, y: number, s: number, c = '#2c5237') => `<path d="M${x} ${y - 24 * s} l${-6 * s} ${11 * s} h${3.4 * s} l${-6 * s} ${10 * s} h${4 * s} l${-7 * s} ${12 * s} h${22 * s} l${-7 * s} ${-12 * s} h${4 * s} l${-6 * s} ${-10 * s} h${3.4 * s}Z" fill="${c}"/><rect x="${x - 1.4 * s}" y="${y + 9 * s}" width="${2.8 * s}" height="${4 * s}" fill="#3a2a1c"/>`;
  // every picture is drawn over IW x IH centred on the origin; the inset on the written side scales it
  const IW = 230, IH = 148, ix = -IW / 2, iy = -IH / 2;
  const scenes = {
    mountains: () => `<rect x="${ix}" y="${iy}" width="${IW}" height="${IH}" fill="${g.lin([[0, '#d3e3ec'], [1, '#f6f2e6']], 110, 90)}"/>
      ${cloud(-60, -50, 1)}${cloud(48, -36, 0.8)}${cloud(84, -58, 0.7, 0.7)}
      <path d="M${ix} 4 L-86 -34 L-70 -22 L-40 -58 L-6 -14 L16 -28 L44 -6 L78 -40 L${-ix} -6 V${-iy} H${ix}Z" fill="#b7c6d6"/>
      <path d="M-40 -58 L-49 -41 L-43 -45 L-38 -38 L-33 -46 L-28 -38Z" fill="#f2f5f8"/><path d="M78 -40 L70 -26 L76 -29 L80 -22 L85 -30Z" fill="#f2f5f8"/><path d="M-86 -34 L-92 -22 L-86 -25 L-81 -20Z" fill="#f2f5f8"/>
      <path d="M${ix} 20 L-96 -2 L-70 14 L-34 -22 L2 14 L36 -10 L74 16 L${-ix} 0 V${-iy} H${ix}Z" fill="#8aa0b8"/>
      <path d="M-34 -22 L-41 -9 L-36 -12 L-31 -6 L-27 -13Z" fill="#e9eef3"/><path d="M36 -10 L30 0 L35 -2 L40 4Z" fill="#e9eef3"/>
      <path d="M${ix} 40 Q-70 14 -20 32 T50 30 T${-ix} 24 V${-iy} H${ix}Z" fill="#7fa886"/>
      <path d="M${ix} 58 Q-60 38 0 52 T${-ix} 44 V${-iy} H${ix}Z" fill="#5f8e6b"/>
      ${[-84, -70, -58, 62, 76, 90].map((x, i) => pine(x, 52 + (i % 2) * 5, 0.8 + (i % 3) * 0.12)).join('')}${pine(-100, 60, 1.1)}${pine(102, 62, 1.2)}`,
    sea: () => `<rect x="${ix}" y="${iy}" width="${IW}" height="${IH}" fill="${g.lin([[0, '#d9eaf1'], [1, '#f7f1e2']], 110, 90)}"/>
      <circle cx="48" cy="-22" r="15" fill="#f7e6b6"/>${cloud(-62, -46, 1)}${cloud(70, -52, 0.75, 0.7)}
      <path d="M${ix} -8 L-70 -24 L-40 -10 L-4 -28 L36 -10 L${-ix} -22 V6 H${ix}Z" fill="#b9cad8"/>
      <rect x="${ix}" y="-6" width="${IW}" height="${IH / 2 + 6}" fill="#7db4c6"/><rect x="${ix}" y="14" width="${IW}" height="${IH / 2 - 14}" fill="#5c9bb2"/><rect x="${ix}" y="40" width="${IW}" height="${IH / 2 - 40}" fill="#437f98"/>
      ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${ix + 14 + (i * 41) % 80} ${6 + i * 11} q8 -5 16 0 t16 0 t16 0" fill="none" stroke="#fff" stroke-opacity="${0.7 - i * 0.07}" stroke-width="1.6" stroke-linecap="round"/>`).join('')}
      <path d="M-6 6 L2 -26 L12 6Z" fill="#fffaf0"/><path d="M14 6 L4 -16 L30 6Z" fill="#f0d9a8"/><path d="M-12 8 H34 L28 16 H-6Z" fill="#a8523a"/><path d="M3 6 V-28" stroke="#5a3a24" stroke-width="1.2"/>
      <path d="M${ix} 64 L${ix} 32 Q-80 36 -62 74Z" fill="#5f8e6b"/>${pine(-96, 54, 1)}${pine(-82, 60, 0.8)}
      <path d="M50 -52 q4 -4 8 0 q4 -4 8 0 M76 -40 q3 -3 6 0 q3 -3 6 0" fill="none" stroke="#6a7480" stroke-width="1.1"/>`,
    city: () => `<rect x="${ix}" y="${iy}" width="${IW}" height="${IH}" fill="${g.lin([[0, '#a9b5d6'], [0.6, '#f0c9a8'], [1, '#f7e2b8']], 110, 90)}"/>
      <circle cx="-58" cy="-38" r="11" fill="#fbeab8"/>${cloud(40, -52, 1, 0.55)}${cloud(-4, -34, 0.7, 0.5)}
      ${Array.from({length: 16}, (_, i) => { const x = ix + 2 + i * 14.6, h = 26 + hash(i + 3) * 44; return `<rect x="${f1(x)}" y="${f1(22 - h)}" width="${f1(11 + hash(i + 8) * 5)}" height="${f1(h + 40)}" fill="#a3aecb"/>`; }).join('')}
      ${Array.from({length: 13}, (_, i) => { const x = ix + 8 + i * 18, h = 30 + hash(i + 21) * 56, w = 13 + hash(i + 31) * 6;
        return `<rect x="${f1(x)}" y="${f1(34 - h)}" width="${f1(w)}" height="${f1(h + 40)}" fill="${i % 2 ? '#5b6590' : '#4a547e'}"/>` + (i % 4 === 1 ? `<path d="M${f1(x + w / 2)} ${f1(34 - h)} v-11" stroke="#4a547e" stroke-width="1.4"/>` : '') +
        Array.from({length: Math.floor(h / 12)}, (_, k) => hash(i * 17 + k) < 0.5 ? `<rect x="${f1(x + 2.6 + (k % 2) * 4.4)}" y="${f1(38 - h + k * 12)}" width="3.2" height="4.4" fill="#f6dc8a"/>` : '').join(''); }).join('')}
      <rect x="${ix}" y="34" width="${IW}" height="${IH}" fill="#6c749c"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${ix + 16 + i * 38} ${44 + (i % 3) * 8} h${16 + (i % 2) * 8}" stroke="#f6dc8a" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>`).join('')}
      <path d="M${ix} 62 Q-70 40 -40 74 V${-iy} H${ix}Z" fill="#3f6a4d"/>${pine(-100, 56, 1.1)}${pine(-84, 62, 0.8)}${pine(104, 60, 1)}<path d="M${-ix} 40 Q80 44 70 ${-iy} H${-ix}Z" fill="#3f6a4d"/>`,
  };
  const pid = g.id('ip');
  const front = `<defs><clipPath id="${pid}"><rect x="${ix}" y="${iy}" width="${IW}" height="${IH}"/></clipPath></defs>
    <rect x="${-hx}" y="${-hy}" width="${W}" height="${H}" rx="2.5" fill="${g.lin([[0, '#fffefb'], [1, '#ebe8df']], 150)}"/>
    <g clip-path="url(#${pid})">${scenes[o.picture]()}${o.picture === 'mountains' ? `<rect x="22" y="${iy}" width="4" height="${IH}" fill="#fffefb"/>` : ''}
      <rect x="${ix}" y="${iy}" width="${IW}" height="${IH}" fill="#fff" opacity=".07"/></g>
    <rect x="${ix}" y="${iy}" width="${IW}" height="${IH}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width=".9"/>`;
  const insetW = 54, insetH = 36, k = insetW / IW, iid = g.id('in');
  const ink = '#2a3a78';
  const back = `<rect x="${-hx}" y="${-hy}" width="${W}" height="${H}" rx="2.5" fill="${g.lin([[0, '#fffefb'], [1, '#ece9e0']], 150)}"/>
    <path d="M4 -66 V66" stroke="#8d887b" stroke-opacity=".7" stroke-width="1.2"/>
    <defs><clipPath id="${iid}"><rect x="-114" y="-68" width="${insetW}" height="${insetH}"/></clipPath></defs>
    <g clip-path="url(#${iid})"><g transform="translate(${-114 + insetW / 2} ${-68 + insetH / 2}) scale(${k})">${scenes[o.picture]()}</g></g><rect x="-114" y="-68" width="${insetW}" height="${insetH}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width=".8"/>
    <path d="${scrib(-52, -48, 44, 41, 5)}" fill="none" stroke="${ink}" stroke-opacity=".85" stroke-width="2" stroke-linecap="round"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="${scrib(-114, -16 + i * 15, [100, 96, 100, 88, 52][i], 50 + i, 5)}" fill="none" stroke="${ink}" stroke-opacity=".85" stroke-width="2" stroke-linecap="round"/>`).join('')}
    <rect x="76" y="-70" width="40" height="40" fill="none" stroke="#8d887b" stroke-width="1.2"/>${postmark(44, -46, 3, '#5a6684')}
    ${[0, 1, 2, 3].map((i) => `<path d="M24 ${-8 + i * 20} H114" stroke="#8d887b" stroke-opacity=".75" stroke-width="1"/><path d="${scrib(28, -11 + i * 20, [74, 66, 58, 40][i], 70 + i, 4.6)}" fill="none" stroke="${ink}" stroke-opacity=".85" stroke-width="2" stroke-linecap="round"/>`).join('')}`;
  const art = `${g.out()}${o.side === 'picture' ? front : back}${lay(tag, g, 150, 0.5)}${rim(tag, g, 150, '#6b6050', 0.45)}`;
  return {art, sil: `${tag}/>`, cast: [3.4, 5.4, 4, 0.32], contact: [1, 1.6, 2, 0.45]};
};

/* ================= 7. calculator, with a shop receipt beside it ================= */
// a clean flat desk calculator seen from above (a slim dark body with a softly rounded edge and one lit rim
// on the top left, a recessed LCD with thin seven-segment digits, a small solar strip, evenly sized flat
// keys in one family, an accent only on "="), and a separate strip of thermal paper lying beside it,
// partly under it, its ends curling up a little, one end torn in a zigzag
const SEG: Record<string, string> = {'0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g'};
const mkCalculator = (rot: number, key: string, o: Required<CalculatorLook>): Drawn => {
  const g = grads(key, rot), BW = 150, BH = 226, hx = BW / 2, hy = BH / 2, rec = o.receipt;
  const body = `<rect x="${-hx}" y="${-hy}" width="${BW}" height="${BH}" rx="13"`;
  // ---- the receipt: a strip of thermal paper lying beside the calculator, its top-left corner tucked under it ----
  const RW = 62, RA = -6, nItems = rec === 'long' ? 9 : 4;
  const yItems = 38, yDiv2 = yItems + nItems * 9 + 1, yTot = yDiv2 + 11, yCode = yTot + 12, RL = yCode + 28;
  let receipt = '', recSil = '';
  if (rec !== 'none') {
    const rid = g.id('rc'), grey = '#7d7d85';
    const tear = []; for (let k = 0; k <= 15; k++) tear.push([k * RW / 15, k % 2 ? 3 : 0]);
    const outline = `M${poly(tear).slice(1)} L${RW} ${RL} L0 ${RL}Z`;
    const paper = g.lin([[0, '#f8f6f1'], [1, '#ebe9e3']], 100, RA);
    const price = ['3.40', '12.90', '0.99', '7.25', '4.10', '15.60', '2.30', '9.80', '1.45'];
    const tot = String(o.display).includes('.') ? String(o.display) : o.display + '.00';
    const th = (x: number, y: number, str: string, w = 6.2, fill = grey, bold = false) => `<text x="${x}" y="${y}" text-anchor="end" font-family="'Courier New', Courier, monospace" font-weight="${bold ? 700 : 400}" font-size="${w}" fill="${fill}">${str}</text>`;
    let rows = `<path d="M${RW / 2 - 12} 14 H${RW / 2 + 12}" stroke="${grey}" stroke-width="1.8" stroke-linecap="round"/><path d="M${RW / 2 - 8} 20 H${RW / 2 + 8}" stroke="${grey}" stroke-width="1.3" stroke-linecap="round" stroke-opacity=".85"/>
      <path d="M6 28 H${RW - 6}" stroke="${grey}" stroke-width="1" stroke-dasharray="2.4 2" stroke-opacity=".85"/>`;
    for (let i = 0; i < nItems; i++) { const y = yItems + i * 9; rows += `<path d="${scrib(6, y, 12 + (i * 7 % 13), 120 + i, 1.8)}" fill="none" stroke="${grey}" stroke-width="1.1" stroke-linecap="round"/>${th(RW - 6, y + 2, price[i])}`; }
    rows += `<path d="M6 ${yDiv2} H${RW - 6}" stroke="${grey}" stroke-width="1" stroke-dasharray="2.4 2" stroke-opacity=".85"/>
      <path d="${scrib(6, yTot, 14, 140, 2.4)}" fill="none" stroke="#4a4a52" stroke-width="2" stroke-linecap="round"/>${th(RW - 6, yTot + 2.6, tot, 7.4, '#4a4a52', true)}
      <path d="M10 ${yCode} H${RW - 10}" stroke="#55555c" stroke-opacity=".8" stroke-width="10" stroke-dasharray="0.8 0.9 1.6 0.8 0.7 1.2 1.2 0.9 0.8 1.6 0.6 0.8"/>`;
    const tf = `translate(${hx - 4} ${-hy + 26}) rotate(${RA})`;
    const [cx1, cy1] = toLocR(RA, 1.1, 1.7), [cx0, cy0] = toLocR(RA, 1.4, 3.6);
    receipt = `<g transform="${tf}">
      <defs><clipPath id="${rid}c"><path d="${outline}"/></clipPath>
        <linearGradient id="${rid}b" gradientUnits="userSpaceOnUse" x1="0" y1="${RL - 30}" x2="0" y2="${RL}"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity=".04"/></linearGradient></defs>
      <path d="${outline}" fill="#000" opacity=".26" transform="translate(${f1(cx1)} ${f1(cy1)})" filter="url(#th-b1)"/>
      <path d="M2 ${RL} H${RW - 2} V${RL + 3} H2Z" fill="#000" opacity=".3" transform="translate(${f1(cx0)} ${f1(cy0)})" filter="url(#th-b1)"/>
      <path d="${outline}" fill="${paper}"/>
      <g clip-path="url(#${rid}c)">${rows}
        <rect x="0" y="${RL - 30}" width="${RW}" height="30" fill="url(#${rid}b)"/><path d="M0 ${RL - 0.8} H${RW}" stroke="#fff" stroke-opacity=".85" stroke-width="1.6"/>
        <path d="${outline}" fill="${g.shade(100, RA)}" opacity=".35"/></g>
      <path d="${outline}" fill="none" stroke="#5d5d63" stroke-opacity=".45" stroke-width=".8" stroke-linejoin="round"/><path d="${outline}" fill="none" stroke="${g.lite(100, RA)}" stroke-width="1.2" opacity=".8"/></g>`;
    recSil = `<g transform="${tf}"><path d="${outline}" opacity=".45"/></g>`;
  }
  // ---- the calculator ----
  const bodyG = g.lin([[0, '#454a52'], [0.5, '#2e3238'], [1, '#1d2025']], 130);
  // seven-segment digits: every segment a slanted hexagon with a gap round it, evenly spaced cells,
  // right aligned, the decimal point a small square at the cell's bottom right, unlit segments a faint ghost
  const dw = 10.5, dh = 20, th = 2.6, gp = 0.7, pitch = 15.5, top = -84, slant = -6;
  const seg = (d: string, x: number) => {
    const hs = dh / 2;
    const hx6 = (yc: number) => `M${f1(x + th / 2 + gp)} ${f1(yc)} L${f1(x + th + gp)} ${f1(yc - th / 2)} H${f1(x + dw - th - gp)} L${f1(x + dw - th / 2 - gp)} ${f1(yc)} L${f1(x + dw - th - gp)} ${f1(yc + th / 2)} H${f1(x + th + gp)}Z`;
    const vx6 = (xc: number, y0: number, y1: number) => `M${f1(xc)} ${f1(y0 + th / 2 + gp)} L${f1(xc + th / 2)} ${f1(y0 + th + gp)} V${f1(y1 - th - gp)} L${f1(xc)} ${f1(y1 - th / 2 - gp)} L${f1(xc - th / 2)} ${f1(y1 - th - gp)} V${f1(y0 + th + gp)}Z`;
    const P = {a: hx6(top), b: vx6(x + dw - th / 2, top, top + hs), c: vx6(x + dw - th / 2, top + hs, top + dh), d: hx6(top + dh), e: vx6(x + th / 2, top + hs, top + dh), f: vx6(x + th / 2, top, top + hs), g: hx6(top + hs)};
    return {on: [...(SEG[d] || '')].map((k) => P[k as keyof typeof P]).join(' '), all: Object.values(P).join(' ')};
  };
  const cellX = (k: number) => 50 - k * pitch - dw;
  let ghost = '', digits = '';
  const str = String(o.display), chars: {ch: string; dot?: boolean}[] = []; for (const ch of str) { if (ch === '.' && chars.length) chars[chars.length - 1].dot = true; else chars.push({ch}); }
  for (let k = 0; k < 7; k++) ghost += `<path d="${seg('8', cellX(k)).all}" fill="#2a3326" opacity=".07"/><rect x="${f1(cellX(k) + dw + 1.1)}" y="${f1(top + dh - 1.8)}" width="3" height="3" fill="#2a3326" opacity=".07"/>`;
  chars.slice().reverse().forEach((c, k) => {
    const x = cellX(k);
    digits += `<path d="${seg(c.ch, x).on}" fill="#1f281c" opacity=".92"/>${c.dot ? `<rect x="${f1(x + dw + 1.1)}" y="${f1(top + dh - 1.8)}" width="3" height="3" fill="#1f281c" opacity=".95"/>` : ''}`;
  });
  digits = `<g transform="translate(0 ${top + dh / 2}) skewX(${slant}) translate(0 ${-(top + dh / 2)})">${digits}</g>`;
  ghost = `<g transform="translate(0 ${top + dh / 2}) skewX(${slant}) translate(0 ${-(top + dh / 2)})">${ghost}</g>`;
  const keyRows = [['C', '±', '%', '÷'], ['7', '8', '9', '×'], ['4', '5', '6', '−'], ['1', '2', '3', '+'], ['0', null, '.', '=']];
  let keysArt = '';
  const KW = 28, KH = 24;
  keyRows.forEach((row, ri) => row.forEach((lab, ci) => {
    if (lab === null) return;
    const wide = lab === '0', cx = -49.5 + ci * 33 + (wide ? 16.5 : 0), cy = -29 + ri * 31, w = wide ? KW + 33 : KW;
    const kind = lab === '=' ? 'eq' : 'C±%÷×−+'.includes(lab) ? 'op' : 'num';
    const col = {num: '#3b4047', op: '#565c66', eq: '#e58f33'}[kind];
    const tag = `<rect x="${f1(cx - w / 2)}" y="${f1(cy - KH / 2)}" width="${w}" height="${KH}" rx="6"`;
    const [kx, ky] = toLoc(1.1, 1.7);
    keysArt += `<g transform="translate(${f1(kx)} ${f1(ky)})">${tag} fill="#000" opacity=".5" filter="url(#th-b1)"/></g>${tag} fill="${col}"/>${tag} fill="${g.lin([[0, '#fff', 0.1], [0.6, '#fff', 0], [1, '#000', 0.14]], 40)}"/>
      ${tag} fill="none" stroke="#000" stroke-opacity=".4" stroke-width=".7"/>${tag} fill="none" stroke="${g.lite(40)}" stroke-width="1.1" opacity=".55"/>
      <text x="${cx}" y="${cy + 4.2}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="600" font-size="12" fill="${kind === 'eq' ? '#2a1a08' : '#e6e8eb'}">${lab}</text>`;
  }));
  const lcdTag = `<rect x="-58" y="-94" width="116" height="42" rx="4"`;
  const lcd = `${lcdTag} fill="#14161a"/>
    <rect x="-55" y="-91" width="110" height="36" rx="2.5" fill="${g.lin([[0, '#c9d4b8'], [1, '#b5c3a2']], 70)}"/>
    ${ghost}${digits}
    <rect x="-55" y="-91" width="110" height="36" rx="2.5" fill="${g.lin([[0, '#000', 0.32], [0.14, '#000', 0.04], [0.22, '#000', 0], [1, '#000', 0]], 70)}"/>
    <rect x="-55" y="-91" width="110" height="36" rx="2.5" fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".8"/>
    <path d="M-55 -52.6 H55 M55 -91 V-55" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>`;
  const solar = `<rect x="22" y="-104" width="38" height="8" rx="1.6" fill="#3a2f3d"/><path d="M30 -104 V-96 M38 -104 V-96 M46 -104 V-96 M54 -104 V-96" stroke="#6b5c70" stroke-width=".8"/><rect x="22" y="-104" width="38" height="8" rx="1.6" fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".7"/>`;
  const calc = `${dsk(4, 6, `${body} fill="#000" opacity=".4" filter="url(#th-b4)"/>`)}
    ${body} fill="${bodyG}"/>${body} fill="${g.shade(130)}"/>
    <rect x="${-hx + 3}" y="${-hy + 3}" width="${BW - 6}" height="${BH - 6}" rx="10.5" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1"/>
    ${solar}${lcd}${keysArt}
    <rect x="${-hx + 0.8}" y="${-hy + 0.8}" width="${BW - 1.6}" height="${BH - 1.6}" rx="12.4" fill="none" stroke="${g.lite(130)}" stroke-width="1.6"/>
    ${body} fill="none" stroke="#000" stroke-opacity=".6" stroke-width="1"/>`;
  const sx = rec === 'none' ? 0 : -34, oy = rec === 'long' ? 0 : 0;
  return {art: `<g transform="translate(${sx} ${oy})">${g.out()}${receipt}${calc}</g>`, sil: `<g transform="translate(${sx} ${oy})">${recSil}${body}/></g>`, cast: [6, 9, 5, 0.34], contact: [1.6, 2.4, 2, 0.5]};
};

/* ================= 8. school exercise book (a European zeszyt / Schulheft) ================= */
// a thin soft card cover about 1:1.42, stapled along the left fold, the cover lifting a little at the open
// edge so a sliver of the lined pages shows along the right and bottom, soft corners with one dog-eared; or
// lying open on squared (kratka) or ruled pages with a short test in scribbles, ticks and the grade in red pen
const COVERS = {blue: ['#5b8ad0', '#3a6cb6', '#244a86'], green: ['#62b183', '#3f9462', '#276843'], red: ['#df6a5c', '#c24a3d', '#85281f'], yellow: ['#f6d966', '#e2b83a', '#a47c14']};
const mkExercise = (rot: number, key: string, o: Required<ExerciseLook>): Drawn => {
  const g = grads(key, rot), [cl, cm, cd] = COVERS[o.cover], pen = '#cf2a28', ink = '#2a3a78', openB = o.open;
  // a grade written by hand in red pen and circled with a loop that does not quite close
  const gradeMark = (cx: number, cy: number, s: number, a0: number, seed: number) => {
    const rn = rng(seed), N = 40, pts = [];
    for (let k = 0; k <= N; k++) { const th = -2.5 + k * 5.9 / N, w = 0.95 + 0.1 * (k / N) + (rn() - 0.5) * 0.05; pts.push([s * 0.52 * w * Math.cos(th), s * 0.58 * w * Math.sin(th)]); }
    const stroke = (d: string, w: number, op = 0.92) => `<path d="${d}" fill="none" stroke="${pen}" stroke-opacity="${op}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    let inner;
    if (o.grade === 'Not yet') inner = `<text x="0" y="${f1(-s * 0.08)}" text-anchor="middle" font-family="${HAND_FONT}, cursive" font-weight="700" font-size="${f1(s * 0.66)}" fill="${pen}" fill-opacity=".92">Not</text><text x="0" y="${f1(s * 0.52)}" text-anchor="middle" font-family="${HAND_FONT}, cursive" font-weight="700" font-size="${f1(s * 0.66)}" fill="${pen}" fill-opacity=".92">yet</text>${stroke(`M${f1(-s * 0.3)} ${f1(s * 0.66)} Q0 ${f1(s * 0.74)} ${f1(s * 0.3)} ${f1(s * 0.64)}`, s * 0.05)}`;
    else {
      inner = `<text x="${f1(-s * 0.07)}" y="${f1(s * 0.3)}" text-anchor="middle" font-family="${HAND_FONT}, cursive" font-weight="700" font-size="${f1(s * 1.12)}" fill="${pen}" fill-opacity=".93">${o.grade}</text>${stroke(poly(pts), s * 0.07)}${stroke(poly(pts.slice(3, 30).map(([x, y]) => [x * 0.93, y * 0.93])), s * 0.035, 0.45)}`;
    }
    return `<g transform="translate(${f1(cx)} ${f1(cy)}) rotate(${a0})">${inner}</g>`;
  };
  const tick = (x: number, y: number, s = 1, rr = 0) => `<path d="M${f1(x)} ${f1(y)} l${f1(4 * s)} ${f1(5 * s)} l${f1(10 * s)} ${f1(-13 * s)}" fill="none" stroke="${pen}" stroke-opacity=".85" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${rr} ${x} ${y})"/>`;
  if (!openB) {
    const W = 190, H = 270, hx = W / 2, hy = H / 2, cut = 26;
    const cid = g.id('c');
    const coverD = `M${-hx + 7} ${-hy} H${hx - 7} Q${hx} ${-hy} ${hx} ${-hy + 7} V${hy - cut} L${hx - cut} ${hy} H${-hx + 7} Q${-hx} ${hy} ${-hx} ${hy - 7} V${-hy + 7} Q${-hx} ${-hy} ${-hx + 7} ${-hy}Z`;
    const cover = `<path d="${coverD}"`;
    const body = g.lin([[0, cl], [0.5, cm], [1, cd]], 170);
    const pages = `<rect x="${-hx + 3}" y="${-hy + 3.5}" width="${W}" height="${H}" rx="4"`;
    let edge = '';
    for (let i = 0; i < 3; i++) edge += `<path d="M${-hx + 8} ${hy + 1 + i * 0.8} H${hx - cut + 2} M${hx + 1 + i * 0.8} ${-hy + 10} V${hy - cut - 2}" stroke="#b9b4a3" stroke-opacity=".6" stroke-width=".45"/>`;
    const lbl = `<rect x="-64" y="-110" width="128" height="86" rx="3"`;
    const rule = (y: number) => `<path d="M-56 ${y} H8" stroke="#8d97a3" stroke-opacity=".75" stroke-width="1"/>`;
    let tex = ''; for (let k = 0; k < 150; k++) tex += `<circle cx="${f1(-hx + hash(k) * W)}" cy="${f1(-hy + hash(k + 400) * H)}" r="${f1(0.4 + hash(k + 800) * 0.6)}" fill="${k % 2 ? '#fff' : '#000'}" opacity="${f1(0.05 + hash(k + 1200) * 0.05)}"/>`;
    const flap = `M${hx} ${hy - cut} L${hx - cut} ${hy} L${hx - cut} ${hy - cut}Z`;
    const art = `${g.out()}
      ${dsk(1.4, 2, `${cover} fill="#000" opacity=".3" filter="url(#th-b1)"/>`)}
      ${pages} fill="#f8f6ee"/>${edge}${pages} fill="${g.shade(170)}" opacity=".7"/>
      ${dsk(1.8, 2.4, `${cover} fill="#000" opacity=".28" filter="url(#th-b1)"/>`)}
      <defs><clipPath id="${cid}">${cover}/></clipPath></defs>
      ${cover} fill="${body}"/>
      <g clip-path="url(#${cid})">${tex}
        <rect x="${-hx + 18}" y="${-hy + 8}" width="${W - 28}" height="${H - 16}" rx="3" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1"/>
        <rect x="${-hx}" y="${-hy}" width="13" height="${H}" fill="#000" opacity=".16"/>
        <path d="M${-hx + 13} ${-hy} V${hy}" stroke="#000" stroke-opacity=".32" stroke-width="1.1"/><path d="M${-hx + 14.2} ${-hy} V${hy}" stroke="#fff" stroke-opacity=".3" stroke-width="1"/>
        <ellipse cx="${-hx + 26}" cy="${-hy + 22}" rx="60" ry="46" fill="${g.rad(0, 0, 60, [[0, '#fff', 0.2], [1, '#fff', 0]])}" transform="translate(${-hx + 26} ${-hy + 22}) translate(${-(-hx + 26)} ${-(-hy + 22)})" opacity="0"/>
        <circle cx="${-hx + 8}" cy="${-hy + 8}" r="84" fill="${g.rad(-hx + 8, -hy + 8, 84, [[0, '#fff', 0.2], [1, '#fff', 0]])}"/>
      </g>
      ${[-72, 72].map((y) => `${dsk(0.9, 1.3, `<rect x="${-hx + 2.6}" y="${y - 1.5}" width="9" height="3" rx="1" fill="#000" opacity=".4"/>`)}<rect x="${-hx + 2.6}" y="${y - 1.5}" width="9" height="3" rx="1" fill="${g.lin([[0, '#fff'], [1, '#7a8088']], 20)}"/><rect x="${-hx + 2.6}" y="${y - 1.5}" width="9" height="3" rx="1" fill="none" stroke="#000" stroke-opacity=".4" stroke-width=".5"/>`).join('')}
      <g transform="translate(3.2 0)"><!-- the label centred inside the printed frame line (measured) -->
      ${dsk(1.4, 2, `${lbl} fill="#000" opacity=".28" filter="url(#th-b1)"/>`)}${lbl} fill="#fcfbf6"/>${lbl} fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".8"/>
      ${[-84, -62, -40].map((y, i) => `${rule(y)}${typed(-56, y - 4, [13, 10, 14][i], 90 + i, 2.6, '#7d8793', 0.9)}<path d="${scrib(-38, y - 2, [44, 36, 42][i], 100 + i, 5.5)}" fill="none" stroke="#1d2a5c" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
      <rect x="13" y="-87" width="50" height="50" rx="2" fill="none" stroke="#8d97a3" stroke-opacity=".8" stroke-width="1"/>
      ${gradeMark(38, -62, 31, -4, 14)}</g>
      ${cover} fill="${g.shade(170)}"/>
      <path d="${flap}" fill="#000" opacity=".36" transform="translate(2.2 2.8)" filter="url(#th-b1)"/><path d="${flap}" fill="#f6f3ea"/><path d="${flap}" fill="${g.shade(40)}"/><path d="M${hx} ${hy - cut} L${hx - cut} ${hy}" stroke="#000" stroke-opacity=".2" stroke-width="1"/><path d="M${hx - 0.5} ${hy - cut} L${hx - cut} ${hy - 0.5}" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>
      ${rim(cover, g, 170, '#000', 0.4, 1.1)}`;
    return {art, sil: `<path d="${coverD}"/>${pages}/>`, cast: [4, 6, 4, 0.34], contact: [1.1, 1.8, 2, 0.48]};
  }
  // lying open
  const PW = 176, PH = 248, cw = 2 * PW + 12, ch = PH + 12, oid = g.id('o');
  const cov = `<rect x="${-cw / 2}" y="${-ch / 2}" width="${cw}" height="${ch}" rx="6"`;
  const pgL = `<rect x="${-PW - 1}" y="${-PH / 2}" width="${PW}" height="${PH}" rx="2"`, pgR = `<rect x="1" y="${-PH / 2}" width="${PW}" height="${PH}" rx="2"`;
  const pageBg = g.lin([[0, '#fffefa'], [1, '#ece9de']], 200);
  const grid = (x0: number, sign: number) => {
    const gp = '#8fb0d4', lines = [];
    if (o.paper === 'ruled') { for (let y = -PH / 2 + 22; y < PH / 2; y += 14) lines.push(`M${x0} ${y} h${sign * PW}`); }
    else {
      for (let y = -PH / 2 + 11; y < PH / 2; y += 11) lines.push(`M${x0} ${y} h${sign * PW}`);
      for (let k = 1; k * 11 < PW; k++) lines.push(`M${x0 + sign * k * 11} ${-PH / 2} v${PH}`);
    }
    return `<path d="${lines.join(' ')}" stroke="${gp}" stroke-opacity="${o.paper === 'ruled' ? 0.6 : 0.5}" stroke-width=".6" fill="none"/>`;
  };
  const mL = -PW + 24, mR = PW - 24;
  // the test: a date, a title, rows of working in blue, red ticks and a mark in the margin
  const rows = (x0: number, ys: number[], seed: number, wmax: number) => ys.map((y: number, i: number) => `<path d="${scrib(x0 + (i % 3 === 0 ? 0 : 10), y, wmax - (i % 3 === 0 ? 0 : 10) - (hash(seed + i) * 40), seed + i, 3.6)}" fill="none" stroke="${ink}" stroke-opacity=".85" stroke-width="1.5" stroke-linecap="round"/>`).join('');
  const ysL: number[] = []; for (let y = -PH / 2 + 44; y < PH / 2 - 14; y += 22) ysL.push(y);
  const ysR = ysL.slice(2, 8);
  const art = `${g.out()}
    ${dsk(3, 4, `${cov} fill="#000" opacity=".32" filter="url(#th-b2)"/>`)}
    ${cov} fill="${g.lin([[0, cl], [0.5, cm], [1, cd]], 220)}"/>${cov} fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1"/>
    ${[0, 1, 2].map((i) => `<path d="M${-PW + 3} ${PH / 2 + 1.2 + i * 0.9} H${-3} M${3} ${PH / 2 + 1.2 + i * 0.9} H${PW - 3}" stroke="#cfcab9" stroke-opacity=".7" stroke-width=".5"/>`).join('')}
    <defs><clipPath id="${oid}">${pgL}/>${pgR}/></clipPath></defs>
    ${pgL} fill="${pageBg}"/>${pgR} fill="${pageBg}"/>
    <g clip-path="url(#${oid})">${grid(-PW - 1, 1)}${grid(1, 1)}
      <path d="M${mL} ${-PH / 2} V${PH / 2}" stroke="#d9605f" stroke-opacity=".7" stroke-width="1"/><path d="M${mR} ${-PH / 2} V${PH / 2}" stroke="#d9605f" stroke-opacity=".7" stroke-width="1"/>
      <path d="${scrib(-PW + 34, -PH / 2 + 20, 36, 5, 4)}" fill="none" stroke="${ink}" stroke-opacity=".85" stroke-width="1.5" stroke-linecap="round"/>
      <path d="${scrib(-PW + 60, -PH / 2 + 34, 60, 6, 4.4)}" fill="none" stroke="${ink}" stroke-opacity=".9" stroke-width="2.1" stroke-linecap="round"/><path d="M${-PW + 56} ${-PH / 2 + 38} H${-PW + 126}" stroke="${ink}" stroke-opacity=".7" stroke-width="1"/>
      ${rows(-PW + 32, ysL.slice(1), 30, 118)}${rows(14, ysR, 60, 126)}
      ${[0, 2, 3, 5].map((i) => tick(-PW + 150, ysL[i + 1] - 2, 0.8, -6)).join('')}${tick(PW - 40, ysR[1] - 2, 0.8, 4)}
      <path d="M${-PW + 128} ${ysL[5] - 6} l14 12 m0 -12 l-14 12" stroke="${pen}" stroke-opacity=".8" stroke-width="1.6" stroke-linecap="round"/>
      <path d="${scrib(PW - 46, ysR[3] + 8, 30, 77, 4)}" fill="none" stroke="${pen}" stroke-opacity=".7" stroke-width="1.5" stroke-linecap="round"/>
      ${gradeMark(PW - 62, -PH / 2 + 36, 54, -6, 21)}
      <rect x="${-PW - 1}" y="${-PH / 2}" width="${PW}" height="${PH}" fill="${g.lin([[0, '#000', 0], [0.55, '#000', 0], [1, '#000', 0.2]], PW * 0.7, 90)}" opacity="0"/>
      <rect x="-22" y="${-PH / 2}" width="21" height="${PH}" fill="${g.lin([[0, '#000', 0], [1, '#000', 0.24]], 11, 90)}" transform="translate(0 0)"/><rect x="1" y="${-PH / 2}" width="22" height="${PH}" fill="${g.lin([[0, '#000', 0.24], [1, '#000', 0]], 11, 90)}"/>
    </g>
    ${pgL} fill="${g.shade(200)}"/>${pgR} fill="${g.shade(200)}"/>${pgL} fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".8"/>${pgR} fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".8"/>
    <path d="M0 ${-PH / 2} V${PH / 2}" stroke="#000" stroke-opacity=".3" stroke-width="1"/>
    ${[-84, 84].map((y) => `${dsk(1, 1.4, `<rect x="-8" y="${y - 1.5}" width="16" height="3" rx="1" fill="#000" opacity=".4"/>`)}<rect x="-8" y="${y - 1.5}" width="16" height="3" rx="1" fill="${g.lin([[0, '#fff'], [1, '#7a8088']], 20)}"/>`).join('')}
    ${rim(cov, g, 220, '#000', 0.3, 1)}`;
  return {art, sil: `${cov}/>`, cast: [5, 7, 4, 0.34], contact: [1.3, 2, 2, 0.48]};
};

/* ================= 9. matchbox, with a burnt match ================= */
const mkMatchbox = (rot: number, key: string, o: Required<MatchboxLook>): Drawn => {
  const g = grads(key, rot), open = o.box === 'open', burnt = o.burnt, SW = 142, SH = 90, hx = SW / 2, hy = SH / 2, rn = rng(17);
  const sleeve = `<rect x="${-hx}" y="${-hy}" width="${SW}" height="${SH}" rx="3"`;
  // the sleeve's printed label: a red field with a cream flame medallion and a rough striker band
  const cid = g.id('s');
  let grit = ''; for (let i = 0; i < 70; i++) grit += `<circle cx="${f1(-hx + 4 + rn() * (SW - 8))}" cy="${f1(hy - 25 + rn() * 18)}" r="${f1(0.5 + rn() * 0.9)}" fill="${rn() < 0.5 ? '#2a1612' : '#9a6a4a'}" opacity="${f1(0.5 + rn() * 0.4)}"/>`;
  const sleeveArt = `${dsk(3, 4.4, `${sleeve} fill="#000" opacity=".4" filter="url(#th-b2)"/>`)}
    <defs><clipPath id="${cid}">${sleeve}/></clipPath></defs>${sleeve} fill="${g.lin([[0, '#d0453a'], [1, '#9c2a22']], 120)}"/>
    <g clip-path="url(#${cid})">
      <rect x="${-hx}" y="${hy - 28}" width="${SW}" height="28" fill="${g.lin([[0, '#6a3a28'], [1, '#4a2619']], 40)}"/>${grit}<path d="M${-hx} ${hy - 28} H${hx}" stroke="#000" stroke-opacity=".4" stroke-width="1.2"/>
      <rect x="${-hx + 6}" y="${-hy + 6}" width="${SW - 12}" height="${SH - 40}" rx="2" fill="none" stroke="#f3dca0" stroke-opacity=".85" stroke-width="1.6"/>
      <rect x="${-hx + 10}" y="${-hy + 10}" width="${SW - 20}" height="${SH - 48}" rx="1.5" fill="none" stroke="#f3dca0" stroke-opacity=".5" stroke-width=".8"/>
      <g transform="translate(-38 -14)"><circle r="16.5" fill="#f7ecd0"/><circle r="16.5" fill="none" stroke="#9c2a22" stroke-width="1.3"/><circle r="13.6" fill="none" stroke="#9c2a22" stroke-opacity=".35" stroke-width=".7"/>
        <path d="M0 -11.5 C6.5 -5.5 9 1 5.4 7 C3.6 10 -3.6 10 -5.4 7 C-9 1 -6.4 -3.6 -2.8 -6.4 C-2.4 -1.6 0 -1 0 -11.5Z" fill="#d9772a"/><path d="M0 0 C3.4 3 3.2 6.2 0 8 C-3.2 6.2 -3.4 3 0 0Z" fill="#f3d36a"/></g>
      <text x="20" y="-16.8" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="10.5" letter-spacing="1" fill="#f7ecd0">SAFETY</text>
      <text x="20" y="-3.8" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="10.5" letter-spacing="1" fill="#f7ecd0">MATCHES</text>
    </g>${lay(sleeve, g, 100, 0.5)}${rim(sleeve, g, 100, '#4a1410', 0.6)}`;
  // the inner tray, slid out to the right with its rows of matches
  const TX = 8, TW = 134, TH = 80;
  const trayTag = `<rect x="${TX}" y="${-TH / 2}" width="${TW}" height="${TH}" rx="2"`;
  const tid = g.id('tr'), IX = TX + 4, IY = -TH / 2 + 4, IW = TW - 8, IH = TH - 8;
  let sticks = '';
  for (let i = 0; i < 14; i++) {
    const y = IY + 2.7 + i * (IH - 5.4) / 13, x0 = IX - 2, x1 = IX + IW - 3, head = i % 2 === 0;
    sticks += `<rect x="${x0}" y="${f1(y - 2.1)}" width="${x1 - x0}" height="4.2" rx="1.3" fill="#e9cd96"/><rect x="${x0}" y="${f1(y - 2.1)}" width="${x1 - x0}" height="1.5" fill="#fff" opacity=".35"/><rect x="${x0}" y="${f1(y + 0.9)}" width="${x1 - x0}" height="1.3" fill="#8a6a34" opacity=".4"/>`;
    if (head) sticks += `<ellipse cx="${x1 - 1.4}" cy="${f1(y)}" rx="3.3" ry="2.7" fill="${g.rad(x1 - 2.4, y - 1, 4.5, [[0, '#d0503e'], [0.5, '#a3281b'], [1, '#5e150e']])}" stroke="#4a120c" stroke-opacity=".5" stroke-width=".5"/><circle cx="${x1 - 2.4}" cy="${f1(y - 1)}" r=".7" fill="#fff" opacity=".6"/>`;
  }
  const wallsD = `M${TX} ${-TH / 2} H${TX + TW} V${TH / 2} H${TX}Z M${IX} ${IY} V${IY + IH} H${IX + IW} V${IY}Z`;
  const tray = `${dsk(2.4, 3.4, `${trayTag} fill="#000" opacity=".34" filter="url(#th-b2)"/>`)}${trayTag} fill="#a98150"/>
    <defs><clipPath id="${tid}"><rect x="${IX}" y="${IY}" width="${IW}" height="${IH}"/></clipPath></defs>
    <g clip-path="url(#${tid})">${sticks}<rect x="${IX}" y="${IY}" width="${IW}" height="${IH}" fill="${g.lin([[0, '#000', 0.34], [0.22, '#000', 0], [1, '#000', 0]], 90)}"/></g>
    <path d="${wallsD}" fill-rule="evenodd" fill="#c4a06a"/><path d="${wallsD}" fill-rule="evenodd" fill="${g.shade(100)}" opacity=".6"/><path d="M${IX} ${IY} V${IY + IH} H${IX + IW} V${IY}Z" fill="none" stroke="#3a2a14" stroke-opacity=".5" stroke-width="1"/>
    ${lay(trayTag, g, 100, 0.4)}${rim(trayTag, g, 100, '#3a2a14', 0.5)}`;
  // the burnt match: clean wood at one end, charred and curled at the head
  let burn = '', burnSil = '';
  if (burnt) {
    const bm = `translate(-70 ${hy + 24}) rotate(7)`, mg = g.id('m'), d = 'M0 0 H112';
    burn = `<g transform="${bm}"><defs><linearGradient id="${mg}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="112" y2="0"><stop offset="0" stop-color="#e3c88f"/><stop offset=".7" stop-color="#d4b074"/><stop offset=".78" stop-color="#8a6a3a"/><stop offset=".86" stop-color="#3a2a1c"/><stop offset=".94" stop-color="#1c1715"/><stop offset="1" stop-color="#151211"/></linearGradient></defs>
      ${dskR(7, 2, 2.9, `<path d="M0 0 H114" fill="none" stroke="#000" stroke-opacity=".34" stroke-width="4" stroke-linecap="round" filter="url(#th-b2)"/><ellipse cx="111" cy="0" rx="5.4" ry="4.6" fill="#000" opacity=".34" filter="url(#th-b2)"/>`)}
      <path d="${d}" fill="none" stroke="url(#${mg})" stroke-width="3.8" stroke-linecap="butt"/><path d="M0 -1.2 H88" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1"/>
      <path d="M0 1.5 H86" fill="none" stroke="#6a4a24" stroke-opacity=".3" stroke-width="1"/>
      <path d="M92 -1.8 l1.4 1.6 M97 1.6 l1.2 -1.8 M101 -1.4 l1 1.2" stroke="#000" stroke-opacity=".6" stroke-width=".8" fill="none"/>
      <ellipse cx="111" cy="0" rx="5.4" ry="4.6" fill="#242020"/><ellipse cx="111" cy="0" rx="5.4" ry="4.6" fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".7"/><ellipse cx="109.6" cy="-1.4" rx="2.4" ry="1.5" fill="#6a6560" opacity=".55"/>
      <path d="M108 -3 l2.6 2.4 l-1 2.6 M112.6 -2.4 l-1.4 2.6 M114.6 1 l-2.6 .6" stroke="#7a746c" stroke-opacity=".7" stroke-width=".6" fill="none" stroke-linecap="round"/>
      <circle cx="96" cy="8" r="1" fill="#6a6560" opacity=".5"/><circle cx="104" cy="-8" r=".9" fill="#3a3532" opacity=".45"/></g>`;
    burnSil = `<g transform="${bm}"><path d="M0 0 H112" fill="none" stroke="#1a1008" stroke-width="4"/><ellipse cx="111" cy="0" rx="5.4" ry="4.6"/></g>`;
  }
  const ox = open ? -38 : 0, oy = burnt ? -24 : 0;
  const art = `<g transform="translate(${ox} ${oy})">${open ? tray : ''}${sleeveArt}${burn}</g>`;
  const sil = `<g transform="translate(${ox} ${oy})">${open ? `${trayTag}/>` : ''}${sleeve}/>${burnSil}</g>`;
  return {art: `${g.out()}${art}`, sil, cast: [5.5, 8, 5, 0.34], contact: [1.5, 2.2, 2, 0.5]};
};

/* ================= 10. hourglass on its side ================= */
const SANDS = {gold: ['#f3d27c', '#d6a53c', '#96681a'], white: ['#fdfaf0', '#e6e0cc', '#aca48e'], red: ['#ea6d56', '#c0392b', '#7a1d13']};
const mkHourglass = (rot: number, key: string, o: Required<HourglassLook>): Drawn => {
  const g = grads(key, rot), [sl, sm, sd] = SANDS[o.sand], rn = rng(23);
  const X = 98, prof = (x: number) => { const u = Math.abs(x) / X; return u <= 0.6 ? 5 + 31 * Math.sin(Math.PI / 2 * u / 0.6) : 36 - 9 * ((u - 0.6) / 0.4) ** 2; };
  const xs = []; for (let x = -X; x <= X + 0.1; x += 4) xs.push(x);
  const glassD = poly([...xs.map((x) => [x, -prof(x)]), ...xs.slice().reverse().map((x) => [x, prof(x)])]) + 'Z';
  const gid = g.id('g');
  // the sand lies as a flat bed along the bottom of each bulb (gravity points into the desk): seen from
  // above it spreads end to end, deepest and most opaque along the middle line, thinning and paler
  // towards both long edges, its outline a soft uneven line; one bulb may hold more than the other
  const AMT = {even: [0.72, 0.72], left: [0.97, 0.42], right: [0.42, 0.97]}[o.amount || 'even'];
  const bedEdge = (sx: number, f: number) => {
    const gap = 5 + (1 - f) * 22, top = [];
    for (let x = X - 1; x >= gap; x -= 3) {
      const u = (X - x) / (X - gap), end = Math.min(1, u * 9) ** 0.6 * Math.min(1, (1 - u) * 5 + 0.15) ** 0.7; // rounded at both ends of the bed
      const wob = 1 + 0.045 * Math.sin(x * 0.13 + sx * 2) + 0.03 * Math.sin(x * 0.29 + 2.4 * sx);
      top.push([sx * x, prof(x) * (0.5 + 0.44 * f) * wob * (0.35 + 0.65 * end)]);
    }
    return top;
  };
  const bedD = (sx: number, f: number) => { const e = bedEdge(sx, f); return poly([...e.map(([x, y]) => [x, -y]), ...e.slice().reverse().map(([x, y]) => [x, y])]) + 'Z'; };
  const sandId = g.id('sd');
  const bedG = `<linearGradient id="${sandId}" gradientUnits="userSpaceOnUse" x1="0" y1="-38" x2="0" y2="38"><stop offset="0" stop-color="${sl}" stop-opacity=".25"/><stop offset=".3" stop-color="${sm}" stop-opacity=".75"/><stop offset=".5" stop-color="${sd}" stop-opacity=".97"/><stop offset=".7" stop-color="${sm}" stop-opacity=".75"/><stop offset="1" stop-color="${sl}" stop-opacity=".25"/></linearGradient>`;
  let grains = '', ripples = '';
  [-1, 1].forEach((sx, si) => {
    const f = AMT[si], e = bedEdge(sx, f);
    for (let i = 0; i < 80 * (0.5 + f); i++) {
      const x = sx * (X - 3 - rn() * (X - 10 - (5 + (1 - f) * 22))), r = prof(Math.abs(x)) * (0.5 + 0.44 * f), y = (rn() + rn() - 1) * r * 0.95;
      grains += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.45 + rn() * 0.7)}" fill="${rn() < 0.5 ? sl : sd}" opacity="${f1(0.35 + rn() * 0.4)}"/>`;
    }
    for (const k of [-0.35, 0.3]) ripples += `<path d="${poly(e.filter((_, j) => j % 2 === 0).map(([x, y], j) => [x, k * y + Math.sin(j * 1.3 + k * 9 + si) * 0.9]))}" fill="none" stroke="${sl}" stroke-opacity=".3" stroke-width=".8"/>`;
  });
  const trickle = `<path d="M-6 0 H6" stroke="${sm}" stroke-opacity=".5" stroke-width=".8" stroke-linecap="round"/>${[-7.5, -4.5, -2, 0.5, 3, 5.5, 8].map((gx, k) => `<circle cx="${gx}" cy="${f1((k % 3 - 1) * 0.5)}" r="${f1(0.45 + (k % 2) * 0.15)}" fill="${k % 2 ? sd : sl}" opacity=".75"/>`).join('')}`;
  const glassArt = `<defs><clipPath id="${gid}"><path d="${glassD}"/></clipPath>${bedG}</defs>
    <path d="${glassD}" fill="#e4f3f6" fill-opacity=".12"/>
    <g clip-path="url(#${gid})"><g fill="url(#${sandId})"><path d="${bedD(-1, AMT[0])}" opacity="${f1(0.7 + 0.3 * AMT[0])}"/><path d="${bedD(1, AMT[1])}" opacity="${f1(0.7 + 0.3 * AMT[1])}"/></g>${ripples}${grains}${trickle}
      <path d="${glassD}" fill="${g.shade(70)}" opacity=".14"/>
      <path d="M-90 -${prof(-90) * 0.62} Q-50 -34 -14 -${prof(-14) * 0.6}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3.6" stroke-linecap="round" filter="url(#th-b1)"/><path d="M90 -${prof(90) * 0.62} Q50 -34 14 -${prof(14) * 0.6}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3.6" stroke-linecap="round" filter="url(#th-b1)"/>
      <path d="M-80 ${prof(-80) * 0.7} Q-50 36 -12 ${prof(-12) * 0.7} M80 ${prof(80) * 0.7} Q50 36 12 ${prof(12) * 0.7}" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2.4" filter="url(#th-b1)"/></g>
    <path d="${glassD}" fill="none" stroke="#2a4650" stroke-opacity=".5" stroke-width="1.6"/><path d="${glassD}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><path d="${glassD}" fill="none" stroke="${g.lite(110)}" stroke-width="2.2"/>`;
  // wood: an end plate and a thin ring where the glass meets it; two posts between the plates
  const wood = g.lin([[0, '#d2a46a'], [0.5, '#a06f3b'], [1, '#6a4421']], 70);
  const plate = (sx: number) => {
    const x = sx > 0 ? X : -X - 16, tag = `<rect x="${x}" y="-50" width="16" height="100" rx="5"`;
    let grain = ''; for (let i = 0; i < 7; i++) grain += `<path d="M${f1(x + 2 + i * 2)} -46 V46" stroke="#4a2c12" stroke-opacity="${f1(0.12 + hash(i + sx) * 0.12)}" stroke-width=".8"/>`;
    return `${dsk(2.8, 3.8, `${tag} fill="#000" opacity=".34" filter="url(#th-b2)"/>`)}${tag} fill="${wood}"/>${grain}${lay(tag, g, 70, 0.45)}${rim(tag, g, 70, '#2e1a0a', 0.6, 1.2)}
      <rect x="${sx > 0 ? X - 3 : -X}" y="-30" width="3" height="60" fill="#5a3818"/>`;
  };
  const post = (y: number) => {
    const tag = `<rect x="${-X}" y="${y - 2.8}" width="${2 * X}" height="5.6" rx="2.8"`;
    return `${dsk(2, 3, `${tag} fill="#000" opacity=".3" filter="url(#th-b1)"/>`)}${tag} fill="${wood}"/>${lay(tag, g, 70, 0.6)}${rim(tag, g, 70, '#2e1a0a', 0.5, 0.9)}`;
  };
  const art = `${g.out()}${glassArt}${post(-43)}${post(43)}${plate(-1)}${plate(1)}`;
  const sil = `<path d="${glassD}" opacity=".35"/><rect x="${-X - 16}" y="-50" width="16" height="100" rx="5"/><rect x="${X}" y="-50" width="16" height="100" rx="5"/><rect x="${-X}" y="-46" width="${2 * X}" height="5.6"/><rect x="${-X}" y="40.2" width="${2 * X}" height="5.6"/>`;
  return {art, sil, cast: [7, 10, 6, 0.34], contact: [1.8, 2.8, 2, 0.5]};
};

/* ---------------- the ten objects, as props.ts lays them ---------------- */

/** a look over its object's defaults (a missing or undefined option keeps the default) */
const lookOf = <L extends object>(defaults: Required<L>, look: L = {} as L) =>
  ({...defaults, ...Object.fromEntries(Object.entries(look).filter(([, v]) => v !== undefined))}) as Required<L>;
const kit = <L extends object>(kind: string, defaults: Required<L>, make: (rot: number, key: string, o: Required<L>) => Drawn) => (look: L = {} as L): string => {
  const o = lookOf(defaults, look), rot = turnOf();
  const key = keyOf(kind, rot, o), d = make(rot, key, o);
  const defs = COLLECT.get(key) ?? [];
  COLLECT.delete(key);
  return laid({...d, art: d.art.replace(/\u0000(\d+)\u0000/g, (_, n) => (THINGS_FULL_SHADING ? defs : defs.slice(0, +n)).join(''))});
};
/** reading glasses (frame, pose), an envelope (stamp, address, seal), a ring of keys (keys, fob), a potted
 *  plant (plant, pot), coins and a banknote (coins, note, currency), a postcard (side, picture), a calculator
 *  with its receipt (receipt, display), an exercise book (cover, open, paper, grade, scale), a matchbox
 *  (box, burnt) and an hourglass (sand, amount); every look over its own defaults */
export const readingGlasses = kit<GlassesLook>('glas', GLASSES_LOOK, mkGlasses);
export const envelope = kit<EnvelopeLook>('envl', ENVELOPE_LOOK, mkEnvelope);
export const keyRing = kit<KeysLook>('keys', KEYS_LOOK, mkKeys);
export const pottedPlant = kit<PlantLook>('plnt', PLANT_LOOK, mkPlant);
export const money = kit<MoneyLook>('mony', MONEY_LOOK, mkMoney);
export const postcard = kit<PostcardLook>('pcrd', POSTCARD_LOOK, mkPostcard);
export const calculator = kit<CalculatorLook>('calc', CALCULATOR_LOOK, mkCalculator);
export const exerciseBook = kit<ExerciseLook>('exbk', EXERCISE_LOOK, mkExercise);
export const matchbox = kit<MatchboxLook>('mtch', MATCHBOX_LOOK, mkMatchbox);
export const hourglass = kit<HourglassLook>('hrgl', HOURGLASS_LOOK, mkHourglass);

/* ---------------- each object's extent ---------------- */

export type ThingId = keyof typeof THINGS_LOOK;
export type ThingBox = [number, number, number, number];
/** each object's extent in its own drawing [x0, y0, x1, y1] (measured from what is drawn, a unit
 *  clear of it, the soft shadows not counted), to keep it clear of the book: `look` is the same look
 *  that is drawn, for the options that change the size (the glasses' pose, the envelope's torn mouth,
 *  how many keys and what hangs on them, the trailing plant's vines, the coins and the note, the
 *  receipt's length, the exercise book open, the matchbox's tray and burnt match) */
export const thingBox = (id: ThingId, look: object = {}): ThingBox => {
  switch (id) {
    case 'glasses': {
      const o = lookOf<GlassesLook>(GLASSES_LOOK, look);
      return o.pose === 'open' ? [-141, -101, 141, 100] : [-135, -51, 138, 41];
    }
    case 'envelope': {
      const o = lookOf<EnvelopeLook>(ENVELOPE_LOOK, look);
      return o.seal === 'torn' ? [-133, -140, 132, 130] : [-132, -91, 132, 91];
    }
    case 'keys': {
      const o = lookOf<KeysLook>(KEYS_LOOK, look), [x0, x1] = {2: [-41, 38], 3: [-65, 61], 5: [-85, 84]}[o.keys];
      const top = o.fob === 'car fob' ? -88 : o.fob === 'house tag' ? -73 : -69, bottom = o.fob === 'plain' ? (o.keys === 5 ? 71 : 65) : o.keys === 5 ? 109 : 103;
      return [x0, top, x1, bottom];
    }
    case 'potted-plant': {
      const o = lookOf<PlantLook>(PLANT_LOOK, look);
      return o.plant === 'trailing' ? [-148, -168, 144, 130] : [-96, -96, 101, 103];
    }
    case 'money': {
      const o = lookOf<MoneyLook>(MONEY_LOOK, look), euro = o.currency === 'euro';
      if (o.note !== false) return euro ? [-129, -76, 152, 71] : [-231, -11, 51, 136];
      if (euro) return o.coins === 3 ? [64, -76, 152, 71] : [-26, -76, 152, 71];
      return o.coins === 3 ? [-38, -11, 51, 136] : [-128, -11, 51, 136];
    }
    case 'postcard': return [-127, -86, 127, 86];
    case 'calculator': {
      const o = lookOf<CalculatorLook>(CALCULATOR_LOOK, look);
      return o.receipt === 'none' ? [-77, -115, 84, 124] : o.receipt === 'short' ? [-111, -115, 115, 124] : [-111, -115, 120, 124];
    }
    case 'exercise-book': {
      const o = lookOf<ExerciseLook>(EXERCISE_LOOK, look);
      return o.open ? [-184, -132, 188, 137] : [-97, -137, 100, 140];
    }
    case 'matchbox': {
      const o = lookOf<MatchboxLook>(MATCHBOX_LOOK, look), [x0, x1] = o.box === 'open' ? [-111, 109] : [-73, 77];
      return o.burnt ? [x0, -71, x1, 68] : [x0, -47, x1, 52];
    }
    case 'hourglass': return [-116, -52, 119, 56];
  }
};
/** each object's extent with its default look */
export const THINGS_BOX = Object.fromEntries((Object.keys(THINGS_LOOK) as ThingId[]).map((id) => [id, thingBox(id)])) as Record<ThingId, ThingBox>;
