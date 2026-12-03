// The things that lie on the desk around the book (pure, no React): the library of objects, each
// desk's own layout made by hand, and a seeded shuffle that deals objects into seven places round
// the book. Ported from the approved mockup (scripts/mockups/build.mjs `library`, `layout`;
// scripts/mockups/template.html `arrange`, `SLOTS`); the drawings are copied, not redrawn.
//
// The desk's own pieces (mug, paper ball, pencil, eraser, paperclip, shavings, loose sheets) come
// from desk.ts and carry their own shadows. Every new object gets two shadows in its own outline: a
// soft cast shadow and a tight contact shadow under its edge. Both are offset in desk space with
// `sv` (so they follow a mood light, see desk.ts `lit`) and only blurred by their filters, so an
// object's turn never swings its shadow. Highlights drawn on the objects stay lit from the top left.
// Nothing here uses a clipPath: an object may lie on the desk twice.
import {stick} from '../pencil/stick';
import {sun} from '../pencil/art';
import {getBoundingBox} from '@remotion/paths';
import type {DrawItem} from '../pencil/draw';
import {WALNUT_THINGS, coffeeStain, crumpled, eraser, lit, looseSheet, mug, paperclip, pencil, shadowTurn, shavings, sv, type DeskName} from './desk';
import type {Reach} from './surface';
import {WATCH_DEFS, pocketWatch, wristwatch, type WatchLook} from './watch';
import {XMAS_BOX, XMAS_DEFS, candyCane, fairyLights, glassBauble, pineSprig, wrappedPresent, type BaubleLook, type CaneLook, type LightsLook, type PresentLook, type SprigLook} from './xmas';
import {THINGS_DEFS, calculator, envelope, exerciseBook, hourglass, keyRing, matchbox, money, pottedPlant, postcard, readingGlasses, thingBox,
  type CalculatorLook, type EnvelopeLook, type ExerciseLook, type GlassesLook, type HourglassLook, type KeysLook, type MatchboxLook, type MoneyLook, type PlantLook, type PostcardLook, type ThingBox, type ThingId} from './things';
import {BABY_BOX, BABY_DEFS, babyBottle, babySocks, hospitalBand, knittedHat, onesie, pacifier, pregnancyTest, rattle, softToy, ultrasound,
  type BandLook, type BottleLook, type HatLook, type OnesieLook, type PacifierLook, type PregnancyTestLook, type RattleLook, type SocksLook, type ToyLook, type UltrasoundLook} from './baby';
import {sleepingScreen} from './phone';
import {SKETCH, SKETCH_TINT, sketchSVG, type SketchId, type SketchLook} from './sketches';

const f4 = (v: number) => v.toFixed(4);
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** a line of quick handwriting from x0, len long, on the line y */
const scribble = (x0: number, y: number, len: number, rn: () => number) => {
  let d = `M${x0} ${y}`;
  let x = x0;
  while (x < x0 + len) { x += 9 + rn() * 8; d += ` Q${(x - 4).toFixed(1)} ${(y - 6 - rn() * 8).toFixed(1)} ${x.toFixed(1)} ${(y + rn() * 3).toFixed(1)}`; }
  return d;
};

/* ---------------- shared definitions ---------------- */

/** the props' shadow filters (blur only: the offset is put on in desk space, see `withShadows`) and
 *  the gradients of their metal, plastic, screens and paper */
export const PROP_DEFS = `<defs>
  <filter id="pr-cast" x="0" y="0" width="100%" height="100%"><feGaussianBlur in="SourceAlpha" stdDeviation="9"/><feComponentTransfer><feFuncA type="linear" slope=".4"/></feComponentTransfer></filter>
  <filter id="pr-castT" x="0" y="0" width="100%" height="100%"><feGaussianBlur in="SourceAlpha" stdDeviation="20"/><feComponentTransfer><feFuncA type="linear" slope=".42"/></feComponentTransfer></filter>
  <filter id="pr-contact" x="0" y="0" width="100%" height="100%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4"/><feComponentTransfer><feFuncA type="linear" slope=".5"/></feComponentTransfer></filter>
  <linearGradient id="pr-kb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#474c55"/><stop offset="1" stop-color="#2a2d33"/></linearGradient>
  <linearGradient id="pr-key" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34383f"/><stop offset="1" stop-color="#24272c"/></linearGradient>
  <linearGradient id="pr-screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22395e"/><stop offset="1" stop-color="#0d1626"/></linearGradient>
  <linearGradient id="pr-screenT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6a6c9"/><stop offset=".55" stop-color="#b58be0"/><stop offset="1" stop-color="#6fa8e8"/></linearGradient>
  <linearGradient id="pr-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f3f5"/><stop offset=".5" stop-color="#aab1b9"/><stop offset="1" stop-color="#6f767e"/></linearGradient>
  <radialGradient id="pr-case" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f1f3f5"/><stop offset="1" stop-color="#dfe3e7"/></radialGradient>
  <linearGradient id="pr-bud" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f1f3f5"/><stop offset="1" stop-color="#d9dde2"/></linearGradient>
  <radialGradient id="pr-caseRim" cx=".5" cy=".5" r=".62"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#5a6470" stop-opacity=".28"/></radialGradient>
  <linearGradient id="pr-noteY" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe98a"/><stop offset="1" stop-color="#e9cf54"/></linearGradient>
  <linearGradient id="pr-noteP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbc6d0"/><stop offset="1" stop-color="#ee9fb0"/></linearGradient>
  <linearGradient id="pr-pen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f6aa3"/><stop offset=".45" stop-color="#234a7d"/><stop offset="1" stop-color="#14305a"/></linearGradient>
  <linearGradient id="pr-ruler" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9ecdf"/><stop offset="1" stop-color="#86cdb9"/></linearGradient>${WATCH_DEFS}${XMAS_DEFS}${THINGS_DEFS}${BABY_DEFS}</defs>`;

/* ---------------- the new objects, each in its own coordinates ---------------- */

/** a wax crayon: paper wrapper with two dark bands and a stripe, a cone tip, lit along its top */
const crayon = (len: number, col: string, dark: string) => `<g>
  <rect x="0" y="-20" width="${len}" height="40" rx="5" fill="${col}"/>
  <path d="M${len} -20 L${len + 34} -9 L${len + 52} -6 L${len + 52} 6 L${len + 34} 9 L${len} 20Z" fill="${col}"/>
  <rect x="${len * 0.2}" y="-20" width="${len * 0.55}" height="40" fill="#f3ecdd"/>
  <rect x="${len * 0.2}" y="-20" width="5" height="40" fill="${dark}"/><rect x="${len * 0.75 - 5}" y="-20" width="5" height="40" fill="${dark}"/>
  <path d="M${len * 0.3} 0 h${len * 0.34}" stroke="${dark}" stroke-width="5" stroke-linecap="round" opacity=".7"/>
  <path d="M0 -20 L${len} -20 L${len + 34} -9 L${len + 34} -4 L${len} -9 L0 -9Z" fill="#fff" opacity=".28"/><path d="M0 9 L${len} 9 L${len + 34} 4 L${len + 34} 9 L${len} 20 L0 20Z" fill="#000" opacity=".16"/></g>`;
/** a colour pencil: painted body with a darker end cap, bare wood cone, coloured lead */
const colourPencil = (len: number, col: string, dark: string) => `<g>
  <rect x="0" y="-13" width="${len}" height="26" fill="${col}"/><rect x="0" y="-13" width="22" height="26" rx="5" fill="${dark}"/>
  <rect x="0" y="-13" width="${len}" height="8" fill="#fff" opacity=".28"/><rect x="0" y="5" width="${len}" height="8" fill="#000" opacity=".15"/>
  <path d="M${len} -13 L${len + 70} 0 L${len} 13Z" fill="#ecd3ad"/><path d="M${len} -13 q10 6 0 13 q10 6 0 13" fill="${col}"/>
  <path d="M${len + 44} -5 L${len + 70} 0 L${len + 44} 5Z" fill="${col}"/></g>`;
/** a child's crayon drawing (sun, house, a figure, grass), on the kitchen table's loose sheet */
const kidDrawing = (() => {
  // flowers in the grass: a stem and five round petals around a yellow middle
  const flower = (x: number, y: number, c: string) => `<path d="M${x} ${y} v-46 M${x} ${y - 18} q-16 -6 -20 -20" stroke="#4e9a52" stroke-width="8"/>
    ${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(x + 15 * Math.sin((a * Math.PI) / 180)).toFixed(1)}" cy="${(y - 62 - 15 * Math.cos((a * Math.PI) / 180)).toFixed(1)}" r="10" fill="${c}" stroke="${c}" stroke-width="4"/>`).join('')}
    <circle cx="${x}" cy="${y - 62}" r="8" fill="#f5d564" stroke="#e8b12a" stroke-width="4"/>`;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".9">
  <!-- the sun in the corner, a cloud and two birds -->
  <circle cx="118" cy="116" r="50" stroke="#e8b12a" stroke-width="12" fill="#f5d564"/>
  <path d="M118 36 v-20 M118 196 v20 M38 116 h-20 M198 116 h22 M62 60 l-16 -16 M174 60 l16 -16 M62 172 l-16 16 M174 172 l18 18" stroke="#e8b12a" stroke-width="11"/>
  <path d="M410 150 q-10 -46 36 -46 q14 -36 58 -22 q34 -22 60 10 q40 6 26 48 q-4 22 -36 18 h-118 q-30 0 -26 -8Z" stroke="#7fa7d6" stroke-width="10" fill="#e6eef8"/>
  <path d="M276 92 q14 -16 26 0 q12 -16 26 0 M330 160 q10 -12 20 0 q10 -12 20 0" stroke="#3a3f47" stroke-width="7"/>
  <!-- the house on the left: chimney, roof, a window with a cross, the door with its knob -->
  <path d="M262 330 v-74 h36 v108" stroke="#7a4a2a" stroke-width="11" fill="#c9453b"/>
  <path d="M86 410 h250 v204 h-250Z" stroke="#c9453b" stroke-width="13" fill="#f0a39b"/>
  <path d="M64 414 L211 292 L358 414" stroke="#7a4a2a" stroke-width="14" fill="#b98a5c"/>
  <path d="M118 448 h70 v62 h-70Z M153 448 v62 M118 479 h70" stroke="#3f6fc0" stroke-width="9" fill="#cfe2f6"/>
  <rect x="234" y="500" width="62" height="114" stroke="#7a4a2a" stroke-width="11" fill="#b98a5c"/><circle cx="282" cy="560" r="5" fill="#7a4a2a" stroke="#7a4a2a" stroke-width="3"/>
  <!-- the tree on the right -->
  <path d="M530 614 v-150 M560 614 v-150" stroke="#7a4a2a" stroke-width="11"/><path d="M530 470 h30" stroke="#7a4a2a" stroke-width="9"/>
  <path d="M500 476 q-50 -6 -40 -56 q-20 -50 32 -66 q16 -44 66 -26 q50 -6 46 46 q30 40 -8 76 q-20 30 -96 26Z" stroke="#3f8a45" stroke-width="12" fill="#8fcf7e"/>
  <circle cx="512" cy="410" r="8" fill="#d2463c" stroke="#d2463c" stroke-width="3"/><circle cx="572" cy="438" r="8" fill="#d2463c" stroke="#d2463c" stroke-width="3"/><circle cx="548" cy="380" r="8" fill="#d2463c" stroke="#d2463c" stroke-width="3"/>
  <!-- the grass right across the sheet, and the figure standing on it between the house and the tree, waving -->
  <path d="M40 618 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0 q24 -26 48 0" stroke="#4e9a52" stroke-width="12"/>
  <circle cx="414" cy="456" r="27" stroke="#3f6fc0" stroke-width="10"/><path d="M402 450 v1 M426 450 v1 M402 466 q12 10 24 0" stroke="#3f6fc0" stroke-width="7"/>
  <path d="M414 483 v72 M414 506 l-40 26 M414 506 l38 -38 M414 555 l-26 58 M414 555 l26 58" stroke="#3f6fc0" stroke-width="10"/>
  ${flower(112, 760, '#d2463c')}${flower(268, 774, '#b25bc9')}${flower(430, 756, '#e88a2a')}
  <path d="M60 790 l8 -22 M178 800 l6 -20 M346 796 l-6 -22 M512 790 l8 -20" stroke="#4e9a52" stroke-width="7"/></g>`;
})();
/** a sticky note: stuck along its top edge, the free bottom-right corner curling up off the desk */
const sticky = (grad: string, seed: number) => {
  const rn = seeded(seed);
  let s = '';
  for (let ly = 62; ly < 190; ly += 38) s += `<path d="${scribble(26, ly, 90 + rn() * 80, rn)}" stroke="#3a3f47" stroke-opacity=".72" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  const body = 'M0 0 L236 0 L236 178 Q232 214 190 232 L0 236Z';
  return `<g><path d="${body}" fill="url(#${grad})"/><rect width="236" height="30" fill="#000" opacity=".05"/>
    <path d="M236 178 Q232 214 190 232 Q214 206 206 176Z" fill="#fff" opacity=".5"/><path d="M236 178 Q232 214 190 232" stroke="#000" stroke-opacity=".18" stroke-width="2" fill="none"/>${s}</g>`;
};
/** the films' own drawing items (paths only) as finished SVG: a stick figure's head for the badge */
const drawn = (items: DrawItem[]) => items.filter((it) => it.d).map((it) => {
  const c = it.color || '#2f3338';
  const common = `d="${it.d}" stroke-linecap="round" stroke-linejoin="round"`;
  return it.tube
    ? `<path ${common} fill="none" stroke="${c}" stroke-width="${it.tube}"/><path ${common} fill="none" stroke="${it.inner || '#fbfaf6'}" stroke-width="${Math.max(1, it.tube - 2 * (it.w || 5))}"/>`
    : `<path ${common} fill="${it.fill || 'none'}" stroke="${c}" stroke-width="${it.w || 6.5}" opacity="${it.opacity ?? 1}"/>`;
}).join('');
/** the films' two main characters, as the badge photo: the man (Day One) and the woman (Missing Piece) */
/** the character as the films draw them (stick.ts stick, standing), sized and placed so the head
 *  sits where a passport photo has it (52 across, its middle at 0, 0): neck, body line and arms
 *  carry on down and the card's face crops them at the photo window */
const portrait = (hair: 'tufts' | 'long') => {
  const items = stick({x: 0, y: 0, s: 1, hair, mood: 'neutral', pose: 'stand'});
  // the head itself (the same figure without hair: its first line is the head), so long hair
  // never makes one character's photo smaller than the other's
  const head = stick({x: 0, y: 0, s: 1, hair: 'none', mood: 'neutral', pose: 'stand'}).find((it) => it.d)!;
  const b = getBoundingBox(head.d!);
  const k = 52 / (b.x2 - b.x1), cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
  return `<g transform="scale(${k.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})">${drawn(items)}</g>`;
};
const HEADS = {
  man: () => portrait('tufts'),
  woman: () => portrait('long'),
};
export type BadgePhoto = keyof typeof HEADS;
/** a staff card in a clear holder on a woven lanyard; the photo is one of the films' own stick
 *  figures. The photo window is a hole in the card's face (even-odd), not a clip. The lanyard trails
 *  away from the book: to the right, or (`left`) mirrored about the card's middle to the left, so the
 *  card itself is never pushed out of the picture to make room for it. */
const badge = (head: string, left = false) => `<g>
  <g${left ? ' transform="matrix(-1 0 0 1 200 0)"' : ''}><path d="M88 -40 C84 -120 150 -170 420 -150" stroke="#1d3050" stroke-width="27" fill="none" stroke-linecap="round"/>
  <path d="M112 -40 C112 -100 170 -128 420 -112" stroke="#243a5e" stroke-width="27" fill="none" stroke-linecap="round"/>
  <path d="M112 -40 C112 -100 170 -128 420 -112" stroke="#fff" stroke-opacity=".12" stroke-width="9" fill="none" transform="translate(${left ? 4 : -4} -6)"/></g>
  <path d="M86 -52 L114 -52 L112 -22 L88 -22Z" fill="#243a5e"/><rect x="86" y="-28" width="28" height="9" rx="2" fill="#9aa1a9"/>
  <path d="M100 -20 v10" stroke="url(#pr-metal)" stroke-width="9" stroke-linecap="round"/>
  <path d="M90 6 C84 -14 116 -14 110 6" fill="none" stroke="url(#pr-metal)" stroke-width="6" stroke-linecap="round"/>
  <rect x="4" y="10" width="192" height="286" rx="9" fill="#f7f6f2"/>
  <path d="M4 19 Q4 10 13 10 L187 10 Q196 10 196 19 L196 72 L4 72Z" fill="#243a5e"/>
  <text x="100" y="52" font-family="Arial, Helvetica, sans-serif" font-size="27" font-weight="700" letter-spacing="5" fill="#f4f2ee" text-anchor="middle">STAFF</text>
  <rect x="50" y="90" width="100" height="112" fill="#dde4ec"/>
  <g transform="translate(100 136)">${head}</g>
  <path d="M4 72 H196 V287 Q196 296 187 296 H13 Q4 296 4 287Z M50 90 V202 H150 V90Z" fill="#f7f6f2" fill-rule="evenodd"/>
  <text x="100" y="232" font-family="Arial, Helvetica, sans-serif" font-size="12.5" font-weight="700" letter-spacing="3" fill="#8b9199" text-anchor="middle">EMPLOYEE</text>
  <text x="100" y="264" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700" letter-spacing="1" fill="#2f3338" text-anchor="middle">No. 0417</text>
  <rect x="0" y="0" width="200" height="300" rx="14" fill="#fff" opacity=".1"/><rect x="1.5" y="1.5" width="197" height="297" rx="13" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"/>
  <rect x="0" y="0" width="200" height="300" rx="14" fill="none" stroke="#9aa1a9" stroke-opacity=".5" stroke-width="1"/>
  <rect x="78" y="-2" width="44" height="12" rx="6" fill="#cfd4da" stroke="#9aa1a9" stroke-width="1"/>
  <path d="M12 286 L70 12 L104 12 L46 286Z" fill="#fff" opacity=".16"/></g>`;
/** the left part of a keyboard: rounded keys with their dark skirts and labels, a lit rim */
/** a full keyboard from above: five rows on a 15-unit grid (wide keys where a real one has them:
 *  tab, caps, shift, return, the space bar, the arrows), each key a dark cap on its shadow, lit along
 *  its top edge, labelled */
const keyboard = (() => {
  const U = 56, P = 26, GAP = 7;
  const rows: [string, number][][] = [
    [['esc', 1], ['1', 1], ['2', 1], ['3', 1], ['4', 1], ['5', 1], ['6', 1], ['7', 1], ['8', 1], ['9', 1], ['0', 1], ['-', 1], ['=', 1], ['delete', 2]],
    [['tab', 1.5], ['Q', 1], ['W', 1], ['E', 1], ['R', 1], ['T', 1], ['Y', 1], ['U', 1], ['I', 1], ['O', 1], ['P', 1], ['[', 1], [']', 1], ['\\', 1.5]],
    [['caps', 1.75], ['A', 1], ['S', 1], ['D', 1], ['F', 1], ['G', 1], ['H', 1], ['J', 1], ['K', 1], ['L', 1], [';', 1], ["'", 1], ['return', 2.25]],
    [['shift', 2.25], ['Z', 1], ['X', 1], ['C', 1], ['V', 1], ['B', 1], ['N', 1], ['M', 1], [',', 1], ['.', 1], ['/', 1], ['shift', 2.75]],
    [['fn', 1], ['ctrl', 1], ['alt', 1.25], ['cmd', 1.5], ['', 4.5], ['cmd', 1.5], ['alt', 1.25], ['◀', 1], ['▼', 1], ['▶', 1]],
  ];
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#39;');
  let keys = '';
  rows.forEach((r, j) => {
    let x = P;
    for (const [k, w] of r) {
      const kw = w * U - GAP, kh = U - GAP, ky = P + j * U, word = k.length > 1;
      keys += `<rect x="${x}" y="${ky + 3}" width="${kw}" height="${kh}" rx="8" fill="#14161a"/><rect x="${x}" y="${ky}" width="${kw}" height="${kh - 3}" rx="8" fill="url(#pr-key)"/>
        <rect x="${x + 5}" y="${ky + 3}" width="${kw - 10}" height="2.5" rx="1.2" fill="#fff" opacity=".13"/>` +
        (k ? `<text x="${word ? x + 8 : x + kw / 2}" y="${word ? ky + kh - 12 : ky + kh / 2 + 6}" font-family="Arial, Helvetica, sans-serif" font-size="${word ? 13 : 19}" font-weight="600" fill="#cfd4db" text-anchor="${word ? 'start' : 'middle'}">${esc(k)}</text>` : '');
      x += w * U;
    }
  });
  const W = 15 * U + 2 * P - GAP, H = 5 * U + 2 * P - GAP;
  return `<g><rect width="${W}" height="${H}" rx="26" fill="url(#pr-kb)"/><rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="25" fill="none" stroke="#6a717b" stroke-width="3"/>
    <rect x="8" y="${H - 12}" width="${W - 16}" height="10" rx="5" fill="#000" opacity=".3"/>${keys}</g>`;
})();
/** the keyboard's size (its drawing's box) */
const KB = {w: 15 * 56 + 2 * 26 - 7, h: 5 * 56 + 2 * 26 - 7};
/** a phone face up: the lock screen (9:41, two notifications), its body and rim in two finishes */
/** a phone lying face up, its screen asleep: black glass with a soft sheen from the side that faces
 *  the light (phone.ts; a story beat lights it, ambient.ts). Built with the light like the desk's own
 *  pieces, so it carries its own two shadows (a tall object's: long and soft, and tight under it). */
const phone = (body: string, edge: string) => {
  const [cx, cy] = sv(26, 38), [tx, ty] = sv(3, 4.5), [sx, sy] = sv(26, 40);
  const shape = '<rect x="-64" y="-64" width="378" height="628" fill="none"/><rect width="250" height="500" rx="40" fill="#000"/>';
  return `<g transform="translate(${f4(cx)} ${f4(cy)})" filter="url(#pr-castT)">${shape}</g><g transform="translate(${f4(tx)} ${f4(ty)})" filter="url(#pr-contact)">${shape}</g><g>
  <rect width="250" height="500" rx="40" fill="${body}"/><rect x="2" y="2" width="246" height="496" rx="38" fill="none" stroke="${edge}" stroke-width="3.5"/>
  ${sleepingScreen(-sx, -sy)}</g>`;
};
/** a ballpoint pen: blue barrel, ridged grip, metal cone and clip */
const pen = (len: number) => `<g>
  <rect x="0" y="-15" width="${len}" height="30" rx="8" fill="url(#pr-pen)"/><rect x="0" y="-15" width="26" height="30" rx="8" fill="#0f2444"/>
  <rect x="${len - 110}" y="-15" width="110" height="30" fill="#17212f"/><path d="M${len - 96} -15 v30 M${len - 80} -15 v30 M${len - 64} -15 v30 M${len - 48} -15 v30" stroke="#2c394b" stroke-width="5"/>
  <path d="M${len} -15 L${len + 50} -5 L${len + 50} 5 L${len} 15Z" fill="url(#pr-metal)"/><path d="M${len + 50} -3 L${len + 66} 0 L${len + 50} 3Z" fill="#3a3f47"/>
  <rect x="20" y="-23" width="150" height="9" rx="4" fill="url(#pr-metal)"/><rect x="20" y="-17" width="150" height="3" fill="#000" opacity=".3"/>
  <rect x="6" y="-12" width="${len - 120}" height="5" rx="2.5" fill="#fff" opacity=".28"/></g>`;
/** a computer mouse from above: two buttons split down the middle, a scroll wheel, a seam across */
const mouse = `<g><rect width="150" height="236" rx="72" fill="url(#pr-kb)"/><rect x="1.5" y="1.5" width="147" height="233" rx="71" fill="none" stroke="#6a717b" stroke-width="2.5"/>
  <path d="M6 96 Q75 112 144 96" fill="none" stroke="#15171a" stroke-width="3"/><path d="M75 6 V100" stroke="#15171a" stroke-width="3"/>
  <rect x="65" y="34" width="20" height="46" rx="10" fill="#14161a"/><rect x="68" y="37" width="14" height="40" rx="7" fill="#8f969e"/>
  <path d="M69 46 h12 M69 54 h12 M69 62 h12 M69 70 h12" stroke="#5a6068" stroke-width="2"/>
  <path d="M22 60 Q20 22 60 12" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="7" stroke-linecap="round"/>
  <path d="M30 200 Q75 232 120 200" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="8" stroke-linecap="round"/></g>`;
/** a clear green ruler with its ticks and centimetres */
const ruler = (() => {
  let t = '';
  for (let i = 0; i <= 30; i++) {
    const x = 20 + i * 20;
    t += `<path d="M${x} 0 v${i % 5 ? 16 : 30}" stroke="#2f6b5c" stroke-width="${i % 5 ? 2 : 3}" opacity=".8"/>`;
    if (i % 5 === 0) t += `<text x="${x}" y="56" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="600" fill="#2f6b5c" text-anchor="middle">${i / 5 * 5}</text>`;
  }
  return `<g><rect width="640" height="92" rx="8" fill="url(#pr-ruler)" opacity=".93"/><rect width="640" height="92" rx="8" fill="none" stroke="#5fb09b" stroke-width="2"/>${t}
    <rect x="6" y="5" width="628" height="9" rx="4" fill="#fff" opacity=".4"/><circle cx="606" cy="62" r="11" fill="#17120f" opacity=".25"/></g>`;
})();
/** a star sticker and a heart sticker, each with its white die-cut border */
const star = (cx: number, cy: number, r: number, col: string) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const q = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${col}" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><path d="${d}Z" fill="${col}"/>`;
};
const heart = (cx: number, cy: number, s: number, col: string) => {
  const d = `M${cx} ${cy + 26 * s} C${cx - 52 * s} ${cy - 8 * s} ${cx - 30 * s} ${cy - 44 * s} ${cx} ${cy - 18 * s} C${cx + 30 * s} ${cy - 44 * s} ${cx + 52 * s} ${cy - 8 * s} ${cx} ${cy + 26 * s}Z`;
  return `<path d="${d}" fill="${col}" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><path d="${d}" fill="${col}"/>`;
};
/** a sheet of stickers: stars, hearts and a rainbow */
const stickerSheet = `<g><rect width="380" height="500" rx="14" fill="#fbfbfd"/><rect width="380" height="500" rx="14" fill="none" stroke="#dcdfe6" stroke-width="2"/>
  ${star(90, 90, 52, '#f6c443')}${heart(250, 96, 1.5, '#ef6f9c')}${star(280, 250, 40, '#7fc7ee')}${heart(100, 250, 1.2, '#b58be0')}
  <g fill="none" stroke-linecap="round"><path d="M60 420 a70 70 0 0 1 140 0" stroke="#fff" stroke-width="52"/><path d="M60 420 a70 70 0 0 1 140 0" stroke="#ef6f6f" stroke-width="14"/><path d="M76 420 a54 54 0 0 1 108 0" stroke="#f6c443" stroke-width="14"/><path d="M92 420 a38 38 0 0 1 76 0" stroke="#7fc7ee" stroke-width="14"/></g>
  ${star(290, 400, 46, '#8fdcb4')}<path d="M0 0 L380 0 L130 500 L0 500Z" fill="#fff" opacity=".18"/></g>`;
/** an instant photo of the family, drawn as the films draw them: him (his tufts), their daughter
 *  between them and the woman (both in skirts, the girl a child with pigtails), the films' own sun
 *  in the sky above the girl; the picture shows through a hole
 *  in the white frame (even-odd), not a clip */
/** one of the films' stick figures standing in a photo, its head's middle at cx, cy; drawn at one
 *  scale for both (a grown-up's head 44 across), so a child is smaller with the same lines */
const posed = (cx: number, cy: number, o: {hair: 'long' | 'pigtails' | 'tufts'; skirt?: boolean; child?: boolean}, mood: 'smile' | 'neutral' = 'smile', headW = 44) => {
  const items = stick({x: 0, y: 0, s: 1, ...o, mood, pose: 'stand'});
  const head = getBoundingBox(stick({x: 0, y: 0, s: 1, child: o.child, hair: 'none', mood, pose: 'stand'}).find((it) => it.d)!.d!);
  const adult = getBoundingBox(stick({x: 0, y: 0, s: 1, hair: 'none', mood, pose: 'stand'}).find((it) => it.d)!.d!);
  const k = headW / (adult.x2 - adult.x1);
  return `<g transform="translate(${cx} ${cy}) scale(${k.toFixed(4)}) translate(${(-(head.x1 + head.x2) / 2).toFixed(2)} ${(-(head.y1 + head.y2) / 2).toFixed(2)})">${drawn(items)}</g>`;
};
const photo = `<g><rect width="204" height="244" rx="5" fill="#fbfaf7"/><rect width="204" height="244" rx="5" fill="none" stroke="#d9d5cc" stroke-width="1.5"/>
  <rect x="15" y="15" width="174" height="170" fill="#cfe3ee"/><path d="M15 150 q50 -26 90 -8 q44 16 84 -10 v53 h-174Z" fill="#bcd9b4"/>
  <g transform="translate(102 47) scale(.36)">${drawn(sun(0, 0, 24))}</g>
  ${posed(50, 74, {hair: 'tufts'}, 'smile', 32)}${posed(102, 98, {hair: 'pigtails', skirt: true, child: true}, 'smile', 32)}${posed(154, 76, {hair: 'long', skirt: true}, 'smile', 32)}
  <path d="M0 5 Q0 0 5 0 H199 Q204 0 204 5 V239 Q204 244 199 244 H5 Q0 244 0 239Z M15 15 V185 H189 V15Z" fill="#fbfaf7" fill-rule="evenodd"/>
  <rect x="15" y="15" width="174" height="170" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="2"/>
  <path d="M102 222 c-22 -14 -12 -30 0 -18 c12 -12 22 4 0 18Z" fill="#d2463c"/>
  <path d="M0 0 L204 0 L60 244 L0 244Z" fill="#fff" opacity=".12"/></g>`;
/** a fabric scrunchie from above: an even ring of fabric (its hole a clean circle), gathered into
 *  soft puffs round its outer edge; every fold line and highlight stays inside the fabric */
const scrunchie = (() => {
  const N = 11, RI = 44, RM = 76, RP = 29;
  const RO = RM + RP - 13;
  const ring = `M${RO} 0 A${RO} ${RO} 0 1 1 ${-RO} 0 A${RO} ${RO} 0 1 1 ${RO} 0Z M${RI} 0 A${RI} ${RI} 0 1 0 ${-RI} 0 A${RI} ${RI} 0 1 0 ${RI} 0Z`;
  let puffs = '', folds = '', shine = '';
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.283, c = Math.cos(a), sn = Math.sin(a);
    puffs += `<circle cx="${(c * RM).toFixed(1)}" cy="${(sn * RM).toFixed(1)}" r="${RP}"/>`;
    // a gather between two puffs: a short curve across the fabric, well inside both edges
    const g = a + Math.PI / N, gc = Math.cos(g), gs = Math.sin(g), bend = 0.22;
    folds += `<path d="M${(gc * (RI + 8)).toFixed(1)} ${(gs * (RI + 8)).toFixed(1)} Q${(Math.cos(g + bend) * 66).toFixed(1)} ${(Math.sin(g + bend) * 66).toFixed(1)} ${(gc * (RO - 6)).toFixed(1)} ${(gs * (RO - 6)).toFixed(1)}"/>`;
    shine += `<ellipse cx="${(c * RM - 7).toFixed(1)}" cy="${(sn * RM - 8).toFixed(1)}" rx="11" ry="8"/>`;
  }
  return `<g><g fill="#b58be0"><path d="${ring}" fill-rule="evenodd"/>${puffs}</g>
  <circle r="${RI + 3}" fill="none" stroke="#7e55a8" stroke-width="6" opacity=".45"/>
  <g fill="none" stroke="#7e55a8" stroke-width="3.2" stroke-linecap="round" opacity=".5">${folds}</g>
  <g fill="#fff" opacity=".18">${shine}</g></g>`;
})();
/** wireless earbuds from above: the closed charging case (a glossy white pebble, shaded towards its
 *  rounded rim, the lid's seam with its thumb notch, the hinge, a status light) and the two buds
 *  lying beside it as a pair, after the real ones: each head flows into its stem, a rimmed speaker
 *  grille on its inner side, a small grille on top, a silver tip; the right bud is the mirror image
 *  of the left, and both shine to the top left */
const earbuds = `<g>
  <rect x="-60" y="-46" width="120" height="92" rx="40" fill="#c7ccd3" transform="translate(1.5 3.5)"/>
  <rect x="-60" y="-46" width="120" height="92" rx="40" fill="url(#pr-case)"/>
  <rect x="-60" y="-46" width="120" height="92" rx="40" fill="url(#pr-caseRim)"/>
  <rect x="-55.5" y="-41.5" width="111" height="83" rx="36" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2"/>
  <path d="M-59.5 -12 C-30 -8 30 -8 59.5 -12" fill="none" stroke="#a9b0b8" stroke-width="2"/>
  <path d="M-59 -10.2 C-30 -6.2 30 -6.2 59 -10.2" fill="none" stroke="#fff" stroke-width="1.3"/>
  <path d="M-9 -8.8 Q0 -2 9 -8.8" fill="#e3e6ea" stroke="#a9b0b8" stroke-width="1.5"/>
  <rect x="-16" y="-47" width="32" height="5" rx="2.5" fill="#b9bfc6"/>
  <ellipse cx="-26" cy="-29" rx="22" ry="7" fill="#fff" opacity=".9" transform="rotate(-10 -26 -29)"/>
  <circle cx="0" cy="22" r="2.8" fill="#4fc47c"/><circle cx="0" cy="22" r="6" fill="#4fc47c" opacity=".2"/>
<g transform="translate(82 -22) rotate(6)"><path d="M-14 46 L-15 8 C-20 -12 -4 -22 10 -20 C26 -18 30 0 22 10 C16 18 4 20 -2 16 C-3 22 -3 26 -3 30 L-3 46 Q-3 50 -7 50 L-10 50 Q-14 50 -14 46Z" fill="#bfc5cc" transform="translate(1.2 2.6)"/>
    <path d="M-14 46 L-15 8 C-20 -12 -4 -22 10 -20 C26 -18 30 0 22 10 C16 18 4 20 -2 16 C-3 22 -3 26 -3 30 L-3 46 Q-3 50 -7 50 L-10 50 Q-14 50 -14 46Z" fill="url(#pr-bud)" stroke="#c3c8cf" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M-14 43 L-3 43 L-3 46 Q-3 50 -7 50 L-10 50 Q-14 50 -14 46Z" fill="#b4bac2"/>
    <path d="M18.5 8.5 C14 14 5 16 1 13.6" fill="none" stroke="#c9ced5" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
    <ellipse cx="15" cy="4" rx="6.4" ry="9.6" transform="rotate(22 15 4)" fill="#eef0f2"/>
    <ellipse cx="15" cy="4" rx="4.8" ry="8" transform="rotate(22 15 4)" fill="#2a2e34"/>
    <rect x="-4.5" y="-17.4" width="12" height="4.6" rx="2.3" transform="rotate(-12 1.5 -15.1)" fill="#2a2e34"/>
    <path d="M-12 2 C-14 -7 -10.5 -12.5 -7.5 -14" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M-11 15 L-10.7 39" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/></g>
<g transform="translate(124 8) rotate(-6)"><path d="M14 46 L15 8 C20 -12 4 -22 -10 -20 C-26 -18 -30 0 -22 10 C-16 18 -4 20 2 16 C3 22 3 26 3 30 L3 46 Q3 50 7 50 L10 50 Q14 50 14 46Z" fill="#bfc5cc" transform="translate(1.2 2.6)"/>
    <path d="M14 46 L15 8 C20 -12 4 -22 -10 -20 C-26 -18 -30 0 -22 10 C-16 18 -4 20 2 16 C3 22 3 26 3 30 L3 46 Q3 50 7 50 L10 50 Q14 50 14 46Z" fill="url(#pr-bud)" stroke="#c3c8cf" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M14 43 L3 43 L3 46 Q3 50 7 50 L10 50 Q14 50 14 46Z" fill="#b4bac2"/>
    <path d="M-18.5 8.5 C-14 14 -5 16 -1 13.6" fill="none" stroke="#c9ced5" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
    <ellipse cx="-15" cy="4" rx="6.4" ry="9.6" transform="rotate(-22 -15 4)" fill="#eef0f2"/>
    <ellipse cx="-15" cy="4" rx="4.8" ry="8" transform="rotate(-22 -15 4)" fill="#2a2e34"/>
    <rect x="-7.5" y="-17.4" width="12" height="4.6" rx="2.3" transform="rotate(12 -1.5 -15.1)" fill="#2a2e34"/>
    <path d="M-23 2 C-24.5 -8 -19.5 -14.5 -12 -16.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M6.2 30 L6.5 41" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/></g>
</g>`;
/** a heart-shaped sticky note with two lines of writing */
const heartNote = (() => {
  const rn = seeded(31);
  const d = 'M120 226 C-40 120 10 -20 120 52 C230 -20 280 120 120 226Z';
  return `<g><path d="${d}" fill="url(#pr-noteP)"/><path d="${scribble(70, 96, 90, rn)}" stroke="#3a3f47" stroke-opacity=".7" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="${scribble(84, 132, 66, rn)}" stroke="#3a3f47" stroke-opacity=".7" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>`;
})();
/** a bracelet of bright beads on a thread, each bead with a highlight to the top left */
const bracelet = (() => {
  const cols = ['#ef6f9c', '#f6c443', '#7fc7ee', '#8fdcb4', '#b58be0'];
  let s = '<circle r="72" fill="none" stroke="#8d7a5c" stroke-width="3"/>';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    const x = Math.cos(a) * 72;
    const y = Math.sin(a) * 72;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="${cols[i % 5]}"/><circle cx="${(x - 4).toFixed(1)}" cy="${(y - 4).toFixed(1)}" r="4" fill="#fff" opacity=".6"/>`;
  }
  return `<g>${s}</g>`;
})();

/** a tea light from above, unlit (ambient.ts lights it): the foil cup with its rolled rim, the
 *  wax, a darker hollow round the wick, the wick; its shadow offset in desk space */
const teaLight = () => `<g>
  <circle r="74" fill="#1a1008" opacity=".45" transform="translate(${sv(12, 18).join(' ')})" filter="url(#dk-cast)"/>
  <circle r="72" fill="#c9ccd1"/><circle r="72" fill="none" stroke="#8d9299" stroke-width="5"/><circle r="66" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
  <circle r="60" fill="#f6f0dc"/><circle r="60" fill="none" stroke="#d9cfae" stroke-width="3"/><circle r="26" fill="#efe2b8" opacity=".8"/>
  <circle r="3.5" fill="#3a2a1a"/></g>`;
/** the tea light's radius on the desk (its foil cup) */
export const CANDLE_R = 72;

/** the loose sheets, each a desk object of its own (it lies under the main object, never pushed
 *  clear of it): its size and its look (desk.ts looseSheet) */
const SHEETS = {
  'sheet-folded': {label: 'folded ruled sheet', w: 620, h: 820, o: {ruled: true, margin: true, writing: true, fold: true, grime: 1, grimeX: 300}},
  'sheet-stained': {label: 'stained ruled sheet', w: 600, h: 800, o: {ruled: true, writing: true, stain: [430, 520] as [number, number], tint: '#ece2cb', grime: 2, grimeX: 340}},
  'sheet-ruled': {label: 'ruled sheet', w: 560, h: 740, o: {ruled: true, writing: true, margin: true, tint: '#f1e9d6'}},
  'sheet-plain': {label: 'plain sheet', w: 620, h: 820, o: {writing: true, tint: '#f4f3ee'}},
  'sheet-plain-stained': {label: 'stained plain sheet', w: 600, h: 800, o: {writing: true, tint: '#f1f0ea', stain: [430, 520] as [number, number]}},
  'sheet-plain-small': {label: 'small plain sheet', w: 560, h: 800, o: {writing: true, tint: '#f4f3ee'}},
  'sheet-white': {label: 'white ruled sheet', w: 600, h: 800, o: {ruled: true, writing: true, margin: true, tint: '#f7f4ee'}},
  'sheet-white-small': {label: 'small white ruled sheet', w: 560, h: 780, o: {ruled: true, writing: true, tint: '#f7f4ee'}},
} as const;
type SheetId = keyof typeof SHEETS;
/** each desk's own loose sheets: [object, x, y, turn] with x, y the sheet's top left corner (the walnut ones are today's three) */
const DESK_SHEETS: Record<DeskName, [SheetId | 'drawing', number, number, number][]> = {
  walnut: [['sheet-folded', -1330, -160, -11], ['sheet-stained', -1420, 560, 7], ['sheet-ruled', 1020, 820, 14]],
  kitchen: [['drawing', -1700, -150, -9], ['sheet-ruled', 1020, 860, 12]],
  office: [['sheet-plain', -1330, -160, -6], ['sheet-plain-stained', -1400, 640, 4], ['sheet-plain-small', 1030, 760, 9]],
  teen: [['sheet-white', -1380, 520, 6], ['sheet-white-small', 1040, 780, -8]],
};
const DRAWING = {w: 640, h: 840};
/** loose sheets, under everything else, each desk its own, drawn at their corners as they always were */
const sheetsOf = (desk: DeskName): {id: SheetId | 'drawing'; f: () => string}[] => DESK_SHEETS[desk].map(([id, x, y, r]) => ({id, f: id === 'drawing'
  ? () => looseSheet(x, y, DRAWING.w, DRAWING.h, r, {tint: '#f6f2e8'}) + `<g transform="translate(${x} ${y}) rotate(${r})">${kidDrawing}</g>`
  : () => looseSheet(x, y, SHEETS[id].w, SHEETS[id].h, r, SHEETS[id].o)}));
/* ---------------- the library ---------------- */

export const DESK_NAMES: DeskName[] = ['walnut', 'kitchen', 'office', 'teen'];
/** 'big' things peek in from outside the frame, 'round' ones sit in corners, 'long' ones lie along
 *  the side of the book, 'sheet' ones lie flat under everything else (and are never dealt) */
export type PropKind = 'sheet' | 'big' | 'round' | 'medium' | 'long' | 'small';
/** per-object options: which character's photo is on the staff badge; whether the mug has left
 *  coffee on the desk beside it (a dried ring and a few drops); whether the tea light has spilt wax
 *  round it (true, or a number: the seed of how it lies); the watch's dial and strap (watch.ts); the
 *  Christmas objects' looks (xmas.ts): the cane's stripes, the present's paper and ribbon, whether the
 *  pine sprig has its cone, the bauble's colour, the fairy lights' bulbs and whether they are on and
 *  twinkle (ambient.ts `lights` changes the last two on a step); the ten desk things' looks
 *  (things.ts) and the ten baby things' (baby.ts), each over its own defaults */
export type PropOptions = {badge?: BadgePhoto; coffee?: boolean; wax?: boolean | number; watch?: WatchLook;
  'candy-cane'?: CaneLook; present?: PresentLook; 'pine-sprig'?: SprigLook; bauble?: BaubleLook; 'fairy-lights'?: LightsLook} &
  {glasses?: GlassesLook; envelope?: EnvelopeLook; keys?: KeysLook; 'potted-plant'?: PlantLook; money?: MoneyLook; postcard?: PostcardLook; calculator?: CalculatorLook;
    'exercise-book'?: ExerciseLook; matchbox?: MatchboxLook; hourglass?: HourglassLook} &
  {ultrasound?: UltrasoundLook; 'pregnancy-test'?: PregnancyTestLook; 'baby-socks'?: SocksLook; pacifier?: PacifierLook; rattle?: RattleLook; 'baby-bottle'?: BottleLook;
    'hospital-band'?: BandLook; onesie?: OnesieLook; 'baby-hat'?: HatLook; 'soft-toy'?: ToyLook} &
  /** the grown-up pencil sketches (sketches.ts): smudges and creases, each over its own defaults */
  Partial<Record<SketchId, SketchLook>>;
type Item = {
  id: string; label: string;
  /** the desks it is dealt on by the shuffle (any object can be asked for on any desk) */
  desks: DeskName[]; kind: PropKind;
  /** the point of its drawing that goes where it is placed, and the range it is turned in (deg) */
  c: [number, number]; rot: [number, number];
  /** its extent in its own drawing [x0, y0, x1, y1], to keep it clear of the book */
  box: [number, number, number, number];
  /** a tall object (a mug, a phone) throws a longer, softer shadow */
  tall?: boolean;
  /** paper-thin (a photo, a sticky note): one soft shadow close under it, not a cast one off to the side */
  flat?: boolean;
  /** only ever dealt to the right of the book (the badge: its lanyard trails away to the right) */
  right?: boolean;
  /** a flat sheet that lies partly under the main object: never pushed clear of it */
  under?: boolean;
  /** how it is drawn, and its extent, when it lies left of the spine (the badge's lanyard trails left) */
  left?: Pick<Item, 'svg' | 'box'>;
  /** the drawing; a desk piece (`own`) carries its own shadows and is built with the turn it lies at */
  svg: (o: PropOptions) => string; own?: boolean;
  /** a desk piece whose tight shadow is a filter: put on outside its turn (the pencil) */
  soft?: boolean;
};
const ALL = DESK_NAMES;
const item = (id: string, label: string, desks: DeskName[], kind: PropKind, c: [number, number], rot: [number, number], box: Item['box'], svg: Item['svg'], more: Partial<Item> = {}): Item =>
  ({id, label, desks, kind, c, rot, box, svg, ...more});
const fixed = (s: string) => () => s;
const own = {own: true};

/** a desk thing's extent over all its looks, the widest of each side (an item has one box, whatever look it is asked for) */
const thingsBox = (id: ThingId): Item['box'] => {
  const looks: Record<ThingId, object[]> = {
    glasses: [{pose: 'open'}, {pose: 'folded'}], envelope: [{seal: 'sealed'}, {seal: 'torn'}], keys: [{keys: 2}, {keys: 5, fob: 'car fob'}, {keys: 5, fob: 'house tag'}],
    'potted-plant': [{plant: 'succulent'}, {plant: 'trailing'}], money: [{note: 20}, {note: 20, currency: 'invented'}, {note: false}, {note: false, currency: 'invented'}],
    postcard: [{}], calculator: [{receipt: 'none'}, {receipt: 'long'}], 'exercise-book': [{open: false}, {open: true}], matchbox: [{box: 'open', burnt: true}, {box: 'closed'}], hourglass: [{}],
  };
  const boxes = looks[id].map((l) => thingBox(id, l) as ThingBox);
  return [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];
};

export const PROP_LIBRARY: Item[] = [
  item('mug', 'coffee mug', ALL, 'round', [0, 0], [0, 0], [-190, -190, 283, 190], () => mug(0, 0), {...own, tall: true}),
  item('ball', 'crumpled paper', ['walnut', 'office'], 'round', [0, 0], [0, 0], [-110, -110, 110, 110], () => crumpled(0, 0, 105), {...own, tall: true}),
  item('pencil', 'pencil', ALL, 'long', [280, 0], [64, 108], [-96, -14, 560, 14], () => pencil(0, 0, 0, 480, false), {...own, soft: true}),
  item('eraser', 'eraser', ALL, 'small', [0, 20], [-28, 28], [-125, -51, 125, 51], () => eraser(0, 0, 0), own),
  item('clip', 'paperclip', ALL, 'small', [22, 40], [-60, 60], [-4, -30, 48, 116], () => paperclip(0, 0, 0), own),
  item('shavings', 'pencil shavings', ['walnut', 'kitchen', 'teen'], 'medium', [0, 10], [0, 0], [-135, -100, 135, 125], () => shavings(0, 0), own),
  item('crayon-red', 'red crayon', ['kitchen'], 'long', [150, 0], [62, 110], [0, -20, 302, 20], fixed(crayon(250, '#d2463c', '#8e2a23'))),
  item('crayon-blue', 'blue crayon', ['kitchen'], 'long', [150, 0], [62, 110], [0, -20, 302, 20], fixed(crayon(250, '#3f6fc0', '#274a86'))),
  item('crayon-yellow', 'yellow crayon', ['kitchen'], 'long', [140, 0], [62, 110], [0, -20, 282, 20], fixed(crayon(230, '#e8b12a', '#a57a12'))),
  item('crayon-green', 'green crayon', ['kitchen'], 'long', [145, 0], [62, 110], [0, -20, 292, 20], fixed(crayon(240, '#4e9a52', '#2f6a34'))),
  item('note-yellow', 'yellow sticky note', ['office', 'teen'], 'medium', [118, 118], [-10, 10], [0, 0, 236, 236], fixed(sticky('pr-noteY', 17)), {flat: true}),
  item('note-pink', 'pink sticky note', ['office', 'teen'], 'medium', [118, 118], [-10, 10], [0, 0, 236, 236], fixed(sticky('pr-noteP', 51)), {flat: true}),
  item('badge', 'staff badge', ['office'], 'medium', [100, 150], [-8, 10], [-10, -185, 434, 300], (o) => badge(HEADS[o.badge ?? 'man']()),
    {right: true, left: {box: [-234, -185, 210, 300], svg: (o) => badge(HEADS[o.badge ?? 'man'](), true)}}),
  item('keyboard', 'keyboard', ['office'], 'big', [KB.w / 2, KB.h / 2], [-6, 6], [0, 0, KB.w, KB.h], fixed(keyboard), {tall: true}),
  item('phone', 'phone', ['office'], 'medium', [125, 250], [-12, 12], [0, 0, 250, 500], () => phone('#101215', '#5b616b'), {...own, tall: true}),
  item('pen', 'ballpoint pen', ['office'], 'long', [150, 0], [64, 108], [0, -23, 366, 15], fixed(pen(300))),
  item('mouse', 'computer mouse', ['office'], 'medium', [75, 118], [-18, 18], [0, 0, 150, 236], fixed(mouse), {tall: true}),
  item('phone-teen', 'phone, pastel case', ['teen'], 'medium', [125, 250], [-14, 14], [0, 0, 250, 500], () => phone('#f4c6dc', '#fff'), {...own, tall: true}),
  item('pencil-pink', 'pink pencil', ['teen'], 'long', [200, 0], [62, 112], [0, -13, 410, 13], fixed(colourPencil(340, '#ef6f9c', '#b9426f'))),
  item('pencil-blue', 'blue pencil', ['teen'], 'long', [200, 0], [62, 112], [0, -13, 410, 13], fixed(colourPencil(340, '#5aa9e6', '#2f76b3'))),
  item('pencil-green', 'green pencil', ['teen'], 'long', [190, 0], [62, 112], [0, -13, 390, 13], fixed(colourPencil(320, '#6fcf97', '#3c9a66'))),
  item('ruler', 'ruler', ['teen'], 'long', [320, 46], [80, 100], [0, 0, 640, 92], fixed(ruler)),
  item('photo', 'instant photo', ['teen'], 'medium', [102, 122], [-12, 12], [0, 0, 204, 244], fixed(photo), {flat: true}),
  item('scrunchie', 'hair scrunchie', ['teen'], 'round', [0, 0], [0, 0], [-107, -107, 107, 107], fixed(scrunchie), {tall: true}),
  item('earbuds', 'earbuds', ['teen'], 'small', [44, 4], [-40, 40], [-64, -50, 156, 62], fixed(earbuds)),
  item('heart-note', 'heart note', ['teen'], 'medium', [120, 120], [-14, 14], [0, 0, 240, 230], fixed(heartNote), {flat: true}),
  item('bracelet', 'bead bracelet', ['teen'], 'small', [0, 0], [0, 0], [-85, -85, 85, 85], fixed(bracelet)),
  // only on the desk when asked for (propsOn, props): never dealt by a desk's own shuffle, so every
  // shuffled desk stays as it was
  item('candle', 'tea light', [], 'medium', [0, 0], [0, 0], [-74, -74, 74, 74], teaLight, own),
  // a watch whose hands keep the story's time (watch.ts; ambient.ts moves the hands), also only when
  // asked for: an open wristwatch lies along the side of the book; a pocket watch's chain trails
  // away from the book
  item('watch', 'wristwatch', [], 'long', [0, 50], [-14, 14], [-55, -273, 102, 372], (o) => wristwatch(o.watch), own),
  item('pocket-watch', 'pocket watch', [], 'medium', [0, -60], [-12, 12], [-104, -292, 190, 104], (o) => pocketWatch(o.watch, 1),
    {...own, left: {box: [-190, -292, 104, 104], svg: (o) => pocketWatch(o.watch, -1)}}),
  // Christmas on the desk (xmas.ts), also only when asked for: each lies beside the book, turned any way;
  // the fairy lights' bulbs are drawn lit every frame by ambient.ts
  item('candy-cane', 'candy cane', [], 'long', [0, 0], [-50, 50], [...XMAS_BOX.cane], (o) => candyCane(o['candy-cane']), own),
  item('present', 'wrapped present', [], 'medium', [0, 0], [-15, 15], [...XMAS_BOX.present], (o) => wrappedPresent(o.present), own),
  item('pine-sprig', 'pine sprig', [], 'medium', [0, 0], [-20, 20], [...XMAS_BOX.sprig], (o) => pineSprig(o['pine-sprig']), own),
  item('bauble', 'glass bauble', [], 'small', [0, 0], [-180, 180], [...XMAS_BOX.bauble], (o) => glassBauble(o.bauble), own),
  item('fairy-lights', 'fairy lights', [], 'medium', [0, 0], [-10, 10], [...XMAS_BOX.lights], (o) => fairyLights(o['fairy-lights']), own),
  // ten desk things (things.ts), also only when asked for: each lies beside the book, turned a little. The
  // box is the union of the object's looks (the glasses open or folded, the envelope torn, five keys...),
  // so it clears the book whatever look it has
  item('glasses', 'reading glasses', [], 'small', [0, 0], [-30, 30], thingsBox('glasses'), (o) => readingGlasses(o.glasses), own),
  item('envelope', 'envelope', [], 'medium', [0, 0], [-15, 15], thingsBox('envelope'), (o) => envelope(o.envelope), own),
  item('keys', 'ring of keys', [], 'small', [0, 0], [-180, 180], thingsBox('keys'), (o) => keyRing(o.keys), own),
  item('potted-plant', 'potted plant', [], 'medium', [0, 0], [0, 0], thingsBox('potted-plant'), (o) => pottedPlant(o['potted-plant']), own),
  item('money', 'coins and a banknote', [], 'small', [0, 0], [-25, 25], thingsBox('money'), (o) => money(o.money), own),
  item('postcard', 'postcard', [], 'medium', [0, 0], [-15, 15], thingsBox('postcard'), (o) => postcard(o.postcard), own),
  item('calculator', 'calculator with its receipt', [], 'medium', [0, 0], [-15, 15], thingsBox('calculator'), (o) => calculator(o.calculator), own),
  item('exercise-book', 'school exercise book', [], 'medium', [0, 0], [-15, 15], thingsBox('exercise-book'), (o) => exerciseBook(o['exercise-book']), own),
  item('matchbox', 'matchbox', [], 'small', [0, 0], [-25, 25], thingsBox('matchbox'), (o) => matchbox(o.matchbox), own),
  item('hourglass', 'hourglass', [], 'small', [0, 0], [-25, 25], thingsBox('hourglass'), (o) => hourglass(o.hourglass), own),
  // a baby on the way (baby.ts), the same way
  item('ultrasound', 'ultrasound scan', [], 'long', [0, 0], [-20, 20], [...BABY_BOX.ultrasound], (o) => ultrasound(o.ultrasound), own),
  item('pregnancy-test', 'pregnancy test', [], 'small', [0, 0], [-40, 40], [...BABY_BOX['pregnancy-test']], (o) => pregnancyTest(o['pregnancy-test']), own),
  item('baby-socks', 'baby socks', [], 'small', [0, 0], [-25, 25], [...BABY_BOX['baby-socks']], (o) => babySocks(o['baby-socks']), own),
  item('pacifier', 'pacifier', [], 'small', [0, 0], [-180, 180], [...BABY_BOX.pacifier], (o) => pacifier(o.pacifier), own),
  item('rattle', 'rattle', [], 'small', [0, 0], [-180, 180], [...BABY_BOX.rattle], (o) => rattle(o.rattle), own),
  item('baby-bottle', 'baby bottle', [], 'medium', [0, 0], [-40, 40], [...BABY_BOX['baby-bottle']], (o) => babyBottle(o['baby-bottle']), own),
  item('hospital-band', 'hospital wristband', [], 'small', [0, 0], [-30, 30], [...BABY_BOX['hospital-band']], (o) => hospitalBand(o['hospital-band']), own),
  item('onesie', 'onesie', [], 'medium', [0, 0], [-20, 20], [...BABY_BOX.onesie], (o) => onesie(o.onesie), own),
  item('baby-hat', 'knitted baby hat', [], 'small', [0, 0], [-30, 30], [...BABY_BOX['baby-hat']], (o) => knittedHat(o['baby-hat']), own),
  item('soft-toy', 'soft toy', [], 'medium', [0, 0], [-30, 30], [...BABY_BOX['soft-toy']], (o) => softToy(o['soft-toy']), own),
  // flat sheets: under everything, placed by hand only (the teen desk's stickers, the kitchen's drawing)
  item('stickers', 'sticker sheet', [], 'sheet', [190, 250], [-10, 10], [0, 0, 380, 500], fixed(stickerSheet)),
  item('drawing', "child's drawing", [], 'sheet', [320, 420], [-10, 10], [0, 0, 640, 840],
    () => looseSheet(0, 0, 640, 840, 0, {tint: '#f6f2e8'}) + kidDrawing, {...own, under: true}),
  // grown-up pencil sketches on sketch paper (sketches.ts): a study of a cup, a ruined chair, sparrows;
  // never dealt by a shuffle, laid by hand or asked for by name
  ...(([['sketch-cup', 'pencil study: a cup'], ['sketch-chair', 'ruined pencil sketch: a chair'], ['sketch-sparrow', 'pencil studies: sparrows']]) as [SketchId, string][])
    .map(([id, label]) => item(id, label, [], 'sheet', [SKETCH.w / 2, SKETCH.h / 2], [-10, 10], [0, 0, SKETCH.w, SKETCH.h],
      (o) => looseSheet(0, 0, SKETCH.w, SKETCH.h, 0, {tint: SKETCH_TINT}) + sketchSVG(id, o[id]), {...own, under: true})),
  // the desks' loose sheets: they lie partly under the main object, as on the desks' own layouts
  ...(Object.entries(SHEETS) as [SheetId, (typeof SHEETS)[SheetId]][]).map(([id, d]) =>
    item(id, d.label, [], 'sheet', [d.w / 2, d.h / 2], [-12, 12], [0, 0, d.w, d.h], () => looseSheet(0, 0, d.w, d.h, 0, d.o), {...own, under: true})),
];
export type PropId = 'mug' | 'ball' | 'pencil' | 'eraser' | 'clip' | 'shavings' | 'crayon-red' | 'crayon-blue' | 'crayon-yellow' | 'crayon-green' |
  'note-yellow' | 'note-pink' | 'badge' | 'keyboard' | 'phone' | 'pen' | 'mouse' | 'phone-teen' | 'pencil-pink' | 'pencil-blue' | 'pencil-green' |
  'ruler' | 'photo' | 'scrunchie' | 'earbuds' | 'heart-note' | 'bracelet' | 'stickers' | 'drawing' | 'candle' | 'watch' | 'pocket-watch' |
  'candy-cane' | 'present' | 'pine-sprig' | 'bauble' | 'fairy-lights' |
  'glasses' | 'envelope' | 'keys' | 'potted-plant' | 'money' | 'postcard' | 'calculator' | 'exercise-book' | 'matchbox' | 'hourglass' |
  'ultrasound' | 'pregnancy-test' | 'baby-socks' | 'pacifier' | 'rattle' | 'baby-bottle' | 'hospital-band' | 'onesie' | 'baby-hat' | 'soft-toy' | SketchId | SheetId;
const BY_ID = new Map(PROP_LIBRARY.map((i) => [i.id, i]));
const itemOf = (id: string) => {
  const it = BY_ID.get(id);
  if (!it) throw new Error(`props.ts: no desk object called "${id}"`);
  return it;
};
/** the object as it lies at x: its left-hand drawing and extent when it has one and lies left of the spine */
const laid = (it: Item, x: number): Item => (x < 0 && it.left ? {...it, ...it.left} : it);

/** a sheet laid by its corner, as an object laid by its middle */
const sheetSpot = ([id, x, y, r]: [SheetId | 'drawing', number, number, number]): PropSpot => {
  const {w, h} = id === 'drawing' ? DRAWING : SHEETS[id];
  const a = (r * Math.PI) / 180;
  return {id, x: Math.round(x + (w / 2) * Math.cos(a) - (h / 2) * Math.sin(a)), y: Math.round(y + (w / 2) * Math.sin(a) + (h / 2) * Math.cos(a)), rot: r};
};

/* ---------------- placing ---------------- */

/** one object on the desk: its centre (the item's `c`) at x, y, turned rot degrees */
export type PropSpot = {id: PropId; x: number; y: number; rot?: number;
  /** drawn this much bigger or smaller about its middle (1: as drawn) */
  scale?: number};

/** the board's outer edge, from the spine, and the gap every object keeps from it */
const COVER_EDGE = 1056;
const CLEAR = 16;
/** what a surface other than the notebook covers (surface.ts reachOf), while a scene for one is
 *  built (`clearOf`); null: the notebook, as always */
let REACH: Reach | null = null;
/** build part of the scene keeping every object clear of a surface's reach */
export const clearOf = <T>(reach: Reach | null, build: () => T): T => {
  const was = REACH;
  REACH = reach;
  try { return build(); } finally { REACH = was; }
};
/** how far out an object's turned corners (relative to where it lies, x, y) must be pushed to clear
 *  the surface's reach; objects above or below it stay where they are */
const pushOut = (x: number, y: number, pts: [number, number][], r: Reach) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  if (y + Math.max(...ys) < r.y0 - CLEAR || y + Math.min(...ys) > r.y1 + CLEAR) return x;
  return x >= 0 ? Math.max(x, r.r + CLEAR - Math.min(...xs)) : Math.min(x, -r.l - CLEAR - Math.max(...xs));
};
/**
 * Nothing may lie under the notebook: an object is pushed straight outwards (away from the spine)
 * until its whole extent, turned as it lies, clears the cover's edge, even if that leaves only part
 * of it in the frame. Under another surface, clear of that surface's reach instead.
 */
const clearOfBook = (item: Item, x: number, rot: number, y = 0, scale = 1) => {
  const it = laid(item, x);
  if (it.under) return x;
  const a = (rot * Math.PI) / 180;
  const [x0, y0, x1, y1] = it.box.map((v, i) => it.c[i % 2] + (v - it.c[i % 2]) * scale) as Item['box'];
  if (REACH) return pushOut(x, y, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([px, py]) =>
    [(px - it.c[0]) * Math.cos(a) - (py - it.c[1]) * Math.sin(a), (px - it.c[0]) * Math.sin(a) + (py - it.c[1]) * Math.cos(a)]), REACH);
  const xs = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([px, py]) => (px - it.c[0]) * Math.cos(a) - (py - it.c[1]) * Math.sin(a));
  return x >= 0 ? Math.max(x, COVER_EDGE + CLEAR - Math.min(...xs)) : Math.min(x, -COVER_EDGE - CLEAR - Math.max(...xs));
};
/**
 * An object laid above or below the main object (the 9:16 desk, theme.ts): moved straight up or
 * down, away from it, until its whole turned extent is clear of the reach `r` (a few units more, so
 * clearOfBook never reads it as touching and pushes it sideways)
 */
export const clearAboveBelow = (s: PropSpot, r: Reach): PropSpot => {
  const it = laid(itemOf(s.id), s.x);
  if (it.under) return s;
  const k = s.scale ?? 1, a = ((s.rot ?? 0) * Math.PI) / 180;
  const [x0, y0, x1, y1] = it.box.map((v, i) => it.c[i % 2] + (v - it.c[i % 2]) * k);
  const ys = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([px, py]) => (px - it.c[0]) * Math.sin(a) + (py - it.c[1]) * Math.cos(a));
  const above = s.y < (r.y0 + r.y1) / 2;
  return {...s, y: above ? Math.min(s.y, r.y0 - CLEAR - 2 - Math.max(...ys)) : Math.max(s.y, r.y1 + CLEAR + 2 - Math.min(...ys))};
};
/** where one of today's walnut desk things lies under a surface (desk.ts WALNUT_THINGS: x, y, rot
 *  and its box in its own turned frame from x, y): pushed clear of the surface's reach */
export const walnutAt = (id: keyof typeof WALNUT_THINGS, x: number): number => {
  if (!REACH) return x;
  const t = WALNUT_THINGS[id];
  const a = (t.rot * Math.PI) / 180;
  const [x0, y0, x1, y1] = t.box;
  return pushOut(x, t.y, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([px, py]) => [px * Math.cos(a) - py * Math.sin(a), px * Math.sin(a) + py * Math.cos(a)]), REACH);
};

/**
 * One object where it lies. A new object: a soft cast shadow and a tight contact shadow, copies of
 * its own outline offset in desk space towards where shadows fall (outside its turn, so they never
 * swing with it), blurred; each copy carries an unseen frame round it so the blur is never cut off.
 * A desk piece: its own shadows, built with the light turned back by its own turn, so they fall the
 * scene's way once it is turned; the pencil's tight filter shadow goes on outside the turn.
 */
/**
 * Coffee the mug has left beside it, wherever the mug stands: the dried ring of where it stood
 * before (uneven, with a gap where it was lifted) and a few drops. It lies on the desk and the
 * sheets, under every object, on the mug's side away from the book, and never under the book.
 */
const coffeeSpots = (mx: number, my: number, k = 1): string => {
  let seed = (Math.abs(Math.round(mx * 31 + my * 17)) % 2147483646) + 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const side = mx < 0 ? -1 : 1;
  const edge = REACH ? (side < 0 ? REACH.l : REACH.r) : 1056;
  const clear = (x: number, r: number) => side * Math.max(Math.abs(x), edge + r + 14); // off the cover
  // the ring the mug's base left (its base a little smaller than its rim), at the mug's size
  const R = 150 * k;
  // the ring where the mug stood before: beside it, on whichever side has the most of the ring
  // inside the picture and off the book (above, below, outward or inward, a little to one side)
  const seen = (x: number, y: number) => {
    const over = (a: number, b: number, lo: number, hi: number) => Math.max(0, Math.min(b, hi) - Math.max(a, lo));
    const inX = over(x - R, x + R, PICTURE.x0, PICTURE.x1) / (2 * R), inY = over(y - R, y + R, PICTURE.y0, PICTURE.y1) / (2 * R);
    const offBook = Math.abs(x) - R >= edge + 14 ? 1 : 0.2;
    return inX * inY * offBook;
  };
  // just beside the cup (its rim 190 across at size 1): every offset grows and shrinks with it
  const tries: [number, number][] = ([[side * 40, -215], [side * 40, 215], [side * 225, -30], [side * 190, -170], [side * 190, 170], [-side * 30, -225], [-side * 30, 225]] as [number, number][]).map(([x, y]) => [x * k, y * k]);
  const jit = rnd() * 25 * k;
  const [ox, oy] = tries.map(([dx, dy]) => [dx, dy + Math.sign(dy) * jit] as [number, number]).sort((p, q) => seen(mx + q[0], my + q[1]) - seen(mx + p[0], my + p[1]))[0];
  const cx = clear(mx + ox, R), cy = my + oy;
  // drawn as the stained sheets' own ring (desk.ts), the same soft wash, faint rims and drops
  return coffeeStain(cx, cy, R, (Math.abs(Math.round(mx * 7 + my * 3)) % 9973) + 1);
};

/** the edges of the picture (the locked 16:9 frame, book units): spilt things stay inside it */
export const PICTURE = {x0: -1297, x1: 1297, y0: -70, y1: 1390};
/**
 * Wax the tea light has spilt round it, wherever it stands: flat, uneven splashes close to the cup,
 * a few run into short drips, thin enough that a sheet's lines still show at their edges. Never on
 * the book or past the picture's edge (a splash that would be is left out). Ported from the
 * mockup's `splash`.
 */
const waxSpots = (cx: number, cy: number, seed0: number, k = 1): string => {
  const rnd = seeded((Math.abs(Math.round(cx * 29 + cy * 13 + seed0 * 7907)) % 2147483646) + 1);
  const R0 = 74 * k;
  /** a smooth closed outline through points at these radii round (0, 0) */
  const ring = (rad: (a: number) => number, n = 48) => {
    const pts = Array.from({length: n}, (_, j) => { const a = (j / n) * 6.283, r = rad(a); return [Math.cos(a) * r, Math.sin(a) * r]; });
    return pts.map((p, j) => { const nx = pts[(j + 1) % n], mx = (p[0] + nx[0]) / 2, my = (p[1] + nx[1]) / 2;
      return `${j ? '' : `M${((pts[n - 1][0] + p[0]) / 2).toFixed(1)} ${((pts[n - 1][1] + p[1]) / 2).toFixed(1)} `}Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`; }).join(' ') + 'Z';
  };
  const da = (a: number, b: number) => { const d = Math.abs(a - b) % 6.283; return d > 3.1416 ? 6.283 - d : d; };
  // the pool round the foot: a lumpy band, wider in a few lobes where the wax ran further
  const lobes = Array.from({length: 4 + Math.floor(rnd() * 3)}, () => ({a: rnd() * 6.283, w: 0.16 + rnd() * 0.18, h: (8 + rnd() * 18) * k}));
  const lumps = Array.from({length: 7}, () => ({f: 3 + Math.floor(rnd() * 6), ph: rnd() * 6.283, h: (1.5 + rnd() * 3) * k}));
  // never under the book: towards the spine the pool stops short of the cover's edge
  const edge0 = (REACH ? (cx < 0 ? REACH.l : REACH.r) : COVER_EDGE) + CLEAR, toSpine = cx < 0 ? 1 : -1;
  const room = (a: number) => { const c = Math.cos(a) * toSpine; return c > 0.05 ? (Math.abs(cx) - edge0) / c - 4 * k : Infinity; };
  const rad = (a: number) => Math.max(R0 + 2 * k, Math.min(room(a), R0 + 6 * k + lumps.reduce((t, l) => t + l.h * Math.sin(l.f * a + l.ph), 0) +
    lobes.reduce((t, l) => t + l.h * Math.exp(-((da(a, l.a) / l.w) ** 4)), 0)));
  // where a lobe ends the wax set thicker: a swelling or two of the pool's own edge (part of the
  // pool, one outline, never a bead stuck on it)
  const swells: {a: number; h: number; w: number}[] = [];
  for (const l of lobes) {
    const n = 1 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) {
      const a = l.a + (rnd() - 0.5) * l.w * 1.2, h = (2.5 + rnd() * 3.5) * k;
      swells.push({a, h, w: (h * 3) / (R0 + l.h)});
    }
  }
  const radS = (a: number) => Math.min(room(a), rad(a) + swells.reduce((t, s) => t + s.h * Math.exp(-((da(a, s.a) / s.w) ** 2)), 0));
  const pool = ring(radS, 180);
  // a few drops flicked off along one or two of the runs: flat, close in, each smaller than the
  // last, stretched the way they flew (wax sets flat and a little translucent; it casts almost no shadow)
  const drops: {x: number; y: number; r: number; rot: number; d: string}[] = [];
  const runs = [...lobes].sort((p, q) => q.h - p.h).slice(0, 1 + Math.floor(rnd() * 2));
  for (const l of runs) {
    const n = Math.floor(rnd() * 4);
    let d = rad(l.a);
    for (let i = 0; i < n; i++) {
      const a = l.a + (rnd() - 0.5) * 0.14, r = Math.max(1.4, 4.2 - i * 1.1 + rnd() * 1.2) * k;
      d += (7 + i * 9 + rnd() * 8) * k + r;
      if (d + r * 1.5 >= room(a)) break;
      const shape = ring((t) => r * (1 + 0.12 * Math.cos(2 * t)) * (0.93 + 0.07 * Math.sin(3 * t + i)), 24);
      drops.push({x: Math.cos(a) * d, y: Math.sin(a) * d, r, rot: (a * 180) / Math.PI, d: shape});
      d += r;
    }
  }
  const dropSvg = (paint: (d: string, r: number) => string) => drops.map((p) => `<g transform="translate(${f4(p.x)} ${f4(p.y)}) rotate(${f4(p.rot)})">${paint(p.d, p.r)}</g>`).join('');
  const [sx, sy] = sv(1.8 * k, 2.6 * k), [dx, dy] = sv(0.5 * k, 0.7 * k);
  const wax = (d: string) => `<path d="${d}" fill="#f2e8cc"/><path d="${d}" fill="none" stroke="#c9b583" stroke-width="${f4(1.4 * k)}"/>`;
  // keep clear of the book and inside the picture: drop the whole spill if the pool would reach under the cover
  if (Math.abs(cx) < edge0 + R0) return '';
  return `<g transform="translate(${f4(cx)} ${f4(cy)})">
    <g transform="translate(${f4(sx)} ${f4(sy)})" opacity=".22"><path d="${pool}" fill="#1a1008"/></g>
    <g transform="translate(${f4(dx)} ${f4(dy)})" opacity=".14">${dropSvg((d) => `<path d="${d}" fill="#1a1008"/>`)}</g>
    ${wax(pool)}
    <g opacity=".88">${dropSvg((d) => `<path d="${d}" fill="#f2e8cc"/><path d="${d}" fill="none" stroke="#c9b583" stroke-width="${f4(0.8 * k)}"/>`)}</g>
    <path d="${ring((a) => radS(a) - 5 * k, 180)}" fill="none" stroke="#fffaf0" stroke-width="${f4(3 * k)}" opacity=".55" transform="translate(${f4(-1.5 * k)} ${f4(-1.5 * k)})"/>
    ${dropSvg((d, r) => `<path d="${d}" fill="#fffaf0" opacity=".4" transform="translate(${f4(-0.25 * r)} ${f4(-0.25 * r)}) scale(.4)"/>`)}
  </g>`;
};

/** is this a loose sheet (lying by its top left corner, under everything: a desk's own sheet, a
 *  child's drawing, a pencil sketch)? ambient.ts lifts the corner of one in a draught */
export const isLooseSheet = (id: string) => id in SHEETS || id === 'drawing' || id.startsWith('sketch-');
/** an object's own drawing, in its own frame (its drawing's origin at 0, 0) without any shadow of
 *  its own on the desk: what ambient.ts copies when a corner of a sheet lifts */
export const itemSVG = (id: string, o: PropOptions = {}): string => itemOf(id).svg(o);

/** one object drawn on its own, with its shadows from a light turned `turn` (for an object
 *  ambient.ts draws every frame: liveProps) */
export const drawSpotLit = (s: PropSpot, o: PropOptions, turn: number): string => lit(turn, () => drawSpot(s, o));

const drawSpot = (s: PropSpot, o: PropOptions): string => {
  const it = laid(itemOf(s.id), s.x);
  const rot = s.rot ?? 0;
  const sc = s.scale && s.scale !== 1 ? ` scale(${f4(s.scale)})` : '';
  const at = (dx: number, dy: number) => `translate(${f4(s.x + dx)} ${f4(s.y + dy)}) rotate(${f4(rot)})${sc} translate(${-it.c[0]} ${-it.c[1]})`;
  if (it.own) {
    const svg = lit(shadowTurn() - (rot * Math.PI) / 180, () => it.svg(o));
    const g = `<g transform="${at(0, 0)}">${svg}</g>`;
    return it.soft ? `<g filter="url(#dk-soft)">${g}</g>` : g;
  }
  const svg = it.svg(o);
  const P = it.tall ? 64 : 32;
  const [x0, y0, x1, y1] = it.box;
  const frame = `<rect x="${x0 - P}" y="${y0 - P}" width="${x1 - x0 + 2 * P}" height="${y1 - y0 + 2 * P}" fill="none"/>`;
  const [cx, cy] = it.tall ? sv(26, 38) : it.flat ? sv(3, 5) : sv(12, 18);
  const [tx, ty] = sv(3, 4.5);
  return `<g transform="${at(cx, cy)}" filter="url(#pr-cast${it.tall ? 'T' : ''})">${frame}${svg}</g>` +
    `<g transform="${at(tx, ty)}" filter="url(#pr-contact)">${frame}${svg}</g>` +
    `<g transform="${at(0, 0)}">${svg}</g>`;
};

/** the places around the book, and the kinds of object each can take */
const SLOTS: {at: [number, number]; kinds: PropKind[]}[] = [
  {at: [-1200, 120], kinds: ['small', 'medium']}, {at: [-1212, 760], kinds: ['medium', 'long']}, {at: [-1330, 1430], kinds: ['round']},
  {at: [1215, 40], kinds: ['round', 'big', 'medium']}, {at: [1180, 480], kinds: ['long', 'medium']}, {at: [1190, 920], kinds: ['medium', 'small']}, {at: [1200, 1260], kinds: ['small', 'medium']},
];
/** what lies over what: sheets first, big things under round ones, small things on top */
const RANK: Record<PropKind, number> = {sheet: -1, big: 0, round: 1, medium: 2, long: 3, small: 4};

/**
 * The seeded shuffle (same seed, same desk): the desk's objects in a random order, the ones asked
 * for (`want`, from any desk) dealt first into a place that suits them (or any place left), then
 * the others into the free places, one in ten places left empty; `drop` never comes; `only`, when
 * given, is all that may come. Each is nudged a little in its place, turned within its range and
 * pushed clear of the book. The first loose sheet always lies there, each other one seven times in
 * ten (`allSheets`: all of them). `taken`: points already covered by objects put there by hand; a
 * place near one is not dealt.
 */
export const arrangeProps = (desk: DeskName, seed: number, want: string[] = [], drop: string[] = [],
  {only, allSheets = false, taken = []}: {only?: string[]; allSheets?: boolean; taken?: [number, number][]} = {}) => {
  const rnd = seeded(seed * 7919 + 13);
  const wanted = new Set(want.filter((id) => !drop.includes(id)));
  const pool = PROP_LIBRARY.filter((i) => (i.desks.includes(desk) || wanted.has(i.id)) && !drop.includes(i.id) && (!only || only.includes(i.id)))
    .map((i) => [rnd(), i] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const dealt = [...pool.filter((i) => wanted.has(i.id)), ...pool.filter((i) => !wanted.has(i.id))];
  const sheets = sheetsOf(desk).filter((_, i) => i === 0 || rnd() < 0.7 || allSheets);
  const placed: PropSpot[] = [];
  const free = SLOTS.filter((sl) => !taken.some(([x, y]) => Math.hypot(x - sl.at[0], y - sl.at[1]) < 260));
  const fits = (it: Item) => (sl: (typeof SLOTS)[number]) => !it.right || sl.at[0] > 0;
  const put = (it: Item, slot: (typeof SLOTS)[number]) => {
    free.splice(free.indexOf(slot), 1);
    const x = slot.at[0] + (rnd() - 0.5) * 50;
    const y = slot.at[1] + (rnd() - 0.5) * 60;
    const rot = lerp(it.rot[0], it.rot[1], rnd());
    placed.push({id: it.id as PropId, x: clearOfBook(it, x, rot, y), y, rot});
  };
  for (const it of dealt.filter((i) => wanted.has(i.id))) {
    const ok = free.filter(fits(it));
    const slot = ok.find((sl) => sl.kinds.includes(it.kind)) || ok.find((sl) => sl.kinds.length > 1) || ok[0];
    if (slot) put(it, slot);
  }
  for (const slot of free.slice()) {
    const it = dealt.find((i) => !wanted.has(i.id) && slot.kinds.includes(i.kind) && fits(i)(slot) && !placed.some((q) => q.id === i.id));
    if (!it || rnd() < 0.1) continue;
    put(it, slot);
  }
  return {sheets, spots: placed};
};

/** each desk as it was laid out by hand (walnut: today's desk, drawn by desk.ts itself); drawn in
 *  this order, `under` before the loose sheets */
const HAND: Record<Exclude<DeskName, 'walnut'>, {under?: PropSpot[]; spots: PropSpot[]}> = {
  kitchen: {spots: [
    {id: 'mug', x: -1330, y: 1430}, {id: 'crayon-red', x: 1120, y: 300, rot: 78}, {id: 'crayon-blue', x: 1246, y: 240, rot: 86},
    {id: 'crayon-yellow', x: 1186, y: 644, rot: 62}, {id: 'crayon-green', x: 1240, y: 644, rot: 96},
    {id: 'pencil', x: 1153, y: 1072, rot: 76}, {id: 'eraser', x: 1200, y: 1300, rot: -18}, {id: 'clip', x: -1150, y: 660, rot: -18},
  ]},
  office: {spots: [
    {id: 'mug', x: -1330, y: 1430}, {id: 'clip', x: -1140, y: 160, rot: 24}, {id: 'phone', x: -1236, y: 706, rot: -7},
    {id: 'keyboard', x: 1338, y: 60, rot: 5}, {id: 'badge', x: 1176, y: 640, rot: 6}, {id: 'note-yellow', x: 1216, y: 940, rot: -7},
    {id: 'note-pink', x: 1232, y: 1120, rot: 6}, {id: 'pen', x: 1214, y: 1316, rot: 22}, {id: 'mouse', x: -1196, y: 1130, rot: 12},
  ]},
  teen: {under: [{id: 'stickers', x: -1236, y: 150, rot: -8}], spots: [
    {id: 'mug', x: -1330, y: 1430}, {id: 'phone-teen', x: -1226, y: 760, rot: 8}, {id: 'bracelet', x: -1196, y: 1168},
    {id: 'pencil-pink', x: 1130, y: 250, rot: 80}, {id: 'pencil-blue', x: 1196, y: 262, rot: 92}, {id: 'pencil-green', x: 1258, y: 240, rot: 100},
    {id: 'photo', x: 1196, y: 610, rot: -9}, {id: 'heart-note', x: 1200, y: 870, rot: 8}, {id: 'scrunchie', x: 1226, y: 1100}, {id: 'earbuds', x: 1160, y: 1300, rot: -22},
  ]},
};

/** what to put on the desk (see BookFilm in Book.tsx): nothing set is the desk's own layout */
export type PropsSpec = {
  /** an explicit list: an object where you put it, or a name, dealt into a free place */
  props?: (PropId | PropSpot)[];
  /** a seeded shuffle of the desk's objects (same seed, same desk) */
  propSeed?: number;
  /** always on the desk / never on it (either one alone shuffles, with seed 1) */
  propsOn?: PropId[];
  propsOff?: PropId[];
  propOptions?: PropOptions;
  /** objects that lie on the desk but are drawn every frame by ambient.ts (a buzzing phone): left
   *  out of the desk drawing, placed as always */
  liveProps?: string[];
  /** only sheets in `props` lie on the desk (the desk's own loose sheets are not dealt) */
  sheetsListed?: boolean;
};

/** clear of the book, kept as given otherwise */
const cleared = (s: PropSpot): PropSpot => ({...s, x: clearOfBook(itemOf(s.id), s.x, s.rot ?? 0, s.y, s.scale ?? 1)});
const byRank = (a: PropSpot, b: PropSpot) => RANK[itemOf(a.id).kind] - RANK[itemOf(b.id).kind];

/** where everything lies on a desk other than today's walnut layout: `under` the loose sheets (a
 *  hand layout's flat sheets), the `sheets`, then `spots`, in drawing order; null for the walnut
 *  desk's own layout (desk.ts deskSVG, WALNUT_THINGS). Objects in `propsOff` are still listed. */
type Sheet = ReturnType<typeof sheetsOf>[number];
const layoutOf = (desk: DeskName, spec: PropsSpec): {under: PropSpot[]; sheets: Sheet[]; spots: PropSpot[]} | null => {
  const off = spec.propsOff ?? [];
  if (spec.props) {
    const names = [...spec.props.filter((p): p is PropId => typeof p === 'string'), ...(spec.propsOn ?? [])];
    const given = spec.props.filter((p): p is PropSpot => typeof p !== 'string').map(cleared);
    const dealt = arrangeProps(desk, spec.propSeed ?? 1, names, off, {only: names, allSheets: true, taken: given.map((g) => [g.x, g.y])});
    // a list whose sheets are its own (the sandbox "by hand") is drawn in its own order, later on top;
    // otherwise by kind (sheets, big, round, medium, long, small), each kind in the list's order
    return {under: [], sheets: spec.sheetsListed ? [] : dealt.sheets, spots: spec.sheetsListed ? [...given, ...dealt.spots] : [...given, ...dealt.spots].sort(byRank)};
  }
  if (spec.propSeed !== undefined || spec.propsOn || spec.propsOff) {
    const a = arrangeProps(desk, spec.propSeed ?? 1, spec.propsOn, off);
    return {under: [], sheets: a.sheets, spots: a.spots.sort(byRank)};
  }
  if (desk === 'walnut') return null;
  const hand = HAND[desk];
  return {under: (hand.under ?? []).map(cleared), sheets: sheetsOf(desk), spots: hand.spots.map(cleared)};
};

/**
 * Everything lying on a desk other than today's walnut layout (the planks are drawn by desk.ts):
 * the props' definitions, the loose sheets, then the objects, built with the light being built
 * (desk.ts `lit`). Hand layouts keep their own order; dealt and listed objects lie by kind.
 */
export const propsSVG = (desk: DeskName, spec: PropsSpec = {}): string => {
  const o = spec.propOptions ?? {};
  const off = spec.propsOff ?? [];
  const live = spec.liveProps ?? [];
  const shown = (list: PropSpot[]) => list.filter((s) => !off.includes(s.id) && !live.includes(s.id));
  // spilt coffee and wax go under the objects they lie beside
  const spilt = (list: PropSpot[]) =>
    (o.coffee ? shown(list).filter((s) => s.id === 'mug').map((s) => coffeeSpots(s.x, s.y, s.scale ?? 1)).join('') : '') +
    (o.wax ? shown(list).filter((s) => s.id === 'candle').map((s) => waxSpots(s.x, s.y, o.wax === true ? 1 : Number(o.wax), s.scale ?? 1)).join('') : '');
  // flat sheets first, then what was spilt (it lies on the paper as on the desk), then the objects over it
  const isFlat = (s: PropSpot) => itemOf(s.id).kind === 'sheet';
  const draw = (list: PropSpot[]) => shown(list).filter(isFlat).map((s) => drawSpot(s, o)).join('') + spilt(list) +
    shown(list).filter((s) => !isFlat(s)).map((s) => drawSpot(s, o)).join('');
  const l = layoutOf(desk, spec);
  if (!l) throw new Error('props.ts: the walnut desk\'s own layout is desk.ts deskSVG()');
  return PROP_DEFS + (l.under.length ? draw(l.under) : '') + l.sheets.map((x) => x.f()).join('') + draw(l.spots);
};

/** one object as it lies on the desk: its drawing's origin at x, y, turned rot degrees, and its
 *  extent in that turned frame [x0, y0, x1, y1] (for keeping things clear of it) */
export type Placed = {id: string; x: number; y: number; rot: number; box: readonly [number, number, number, number];
  /** drawn this much bigger or smaller (1: as drawn); `box` is already scaled */
  scale?: number};
/**
 * Where the objects lie on the desk these settings draw (the same layout propsSVG and deskSVG
 * draw), for the ambient effects that follow them (ambient.ts): today's walnut desk from
 * desk.ts WALNUT_THINGS, any other from the hand layouts or the shuffle; objects taken off are left out.
 */
export const placedProps = (desk: DeskName, spec: PropsSpec | null): Placed[] => {
  if (!spec && desk === 'walnut') return Object.entries(WALNUT_THINGS).map(([id, t]) => ({id, x: walnutAt(id as keyof typeof WALNUT_THINGS, t.x), y: t.y, rot: t.rot, box: t.box}));
  const l = layoutOf(desk, spec ?? {});
  if (!l) return [];
  const off = spec?.propsOff ?? [];
  return [...l.under, ...l.spots].filter((s) => !off.includes(s.id)).map((s) => {
    const it = laid(itemOf(s.id), s.x);
    const [x0, y0, x1, y1] = it.box;
    // the drawing's origin is its `c` pulled back along its turn; the box, relative to that origin
    const a = ((s.rot ?? 0) * Math.PI) / 180, k = s.scale ?? 1, cx = it.c[0] * k, cy = it.c[1] * k;
    return {id: s.id, x: s.x - cx * Math.cos(a) + cy * Math.sin(a), y: s.y - cx * Math.sin(a) - cy * Math.cos(a), rot: s.rot ?? 0,
      box: [x0 * k, y0 * k, x1 * k, y1 * k] as const, ...(k !== 1 ? {scale: k} : {})};
  });
};
/** the tip of a desk pencil lying at `p` (placedProps): the library pencil is 480 long, the walnut
 *  desk's own 560; the point is 80 beyond the wood */
export const pencilTip = (p: Placed, desk = false) => {
  const a = (p.rot * Math.PI) / 180, L = ((desk ? WALNUT_THINGS.pencil.len : 480) + 80) * (p.scale ?? 1);
  return {x: p.x + L * Math.cos(a), y: p.y + L * Math.sin(a)};
};

/** today's walnut desk things as library objects laid by their middles (its pencil is the library's,
 *  laid with its point where the desk's longer pencil has it) */
const walnutSpots = (): PropSpot[] => (Object.entries(WALNUT_THINGS) as [keyof typeof WALNUT_THINGS, (typeof WALNUT_THINGS)[keyof typeof WALNUT_THINGS]][]).map(([id, t]) => {
  const it = itemOf(id), a = (t.rot * Math.PI) / 180, x = walnutAt(id, t.x);
  const along = id === 'pencil' ? WALNUT_THINGS.pencil.len - 480 + it.c[0] : it.c[0];
  return {id, x: Math.round(x + along * Math.cos(a) - it.c[1] * Math.sin(a)), y: Math.round(t.y + along * Math.sin(a) + it.c[1] * Math.cos(a)), rot: t.rot};
});
/**
 * Everything lying on the desk these settings draw, loose sheets included, as objects laid by their
 * middles in drawing order (sheets first): the layout a desk "by hand" starts from, so switching
 * keeps exactly what is there.
 */
export const spotsOf = (desk: DeskName, spec: PropsSpec | null): PropSpot[] => {
  if ((!spec || !Object.keys(spec).some((k) => (spec as Record<string, unknown>)[k] !== undefined)) && desk === 'walnut')
    return [...DESK_SHEETS.walnut.map(sheetSpot), ...walnutSpots()];
  const l = layoutOf(desk, spec ?? {});
  if (!l) return [];
  const off = spec?.propsOff ?? [];
  const sheets = l.sheets.map((x) => sheetSpot(DESK_SHEETS[desk].find((d) => d[0] === x.id)!));
  return [...l.under, ...sheets, ...l.spots].filter((s) => !off.includes(s.id));
};

/** the objects a desk deals, for the mockup page's list */
export const propsOfDesk = (desk: DeskName) => PROP_LIBRARY.filter((i) => i.desks.includes(desk)).map((i) => ({id: i.id, label: i.label}));
