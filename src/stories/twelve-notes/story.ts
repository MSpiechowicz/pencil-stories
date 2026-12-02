// "Twelve Notes": a girl learns the piano from Grandma's old upright. Her first song has twelve
// notes and she gets five right. Practice stars fill a notebook, then test week and the flu leave
// empty days; a rehearsal goes wrong and she closes the lid. Her teacher plays back the recording
// of the first lesson and asks her to play the same song now: twelve right. The empty days never
// erased the stars. She plans ten minutes before school, the family joins in, and at the recital
// she misses one note and keeps playing. The teacher presses record again.
//
// Each page has its own coordinates: x 0..1000, y 0..1300 (see src/book). Handwriting sits on the
// ruled lines (R(k)). Keep drawings clear of the gutter (x < 940 on left pages, x > 60 on right).
// Step ids are beats; every narration line's mark is carried by the item that starts it.
import type {DrawItem} from '../../pencil/draw';
import {AMBER, INK, PAPER, RED, check, clock, cloud, door, heart, moon, mug, windowFrame} from '../../pencil/art';
import {marks, stick, stickHead} from '../../pencil/stick';
import {note, type NoteOpts} from '../../pencil/notes';
import {circ, ellipse, place, rr} from '../../pencil/geo';
import {alarm, girl, mom} from '../missing-piece/story';
import type {Step} from '../../book/timeline';

/** a sticky note exactly as Day One and The Missing Piece draw it (the pinned yellow note) */
const sticky = (x: number, y: number, lines: string[], o: Omit<NoteOpts, 'style'> = {}): DrawItem[] => note(x, y, lines, {...o, style: 'pin'});

/** Mark the first of a group of items: the narration line with this mark starts there. */
const mk = (mark: string, items: DrawItem[]): DrawItem[] => items.map((it, k) => (k ? it : {...it, mark}));

/** baseline of ruled line k */
const R = (k: number) => 84 + 72 * k;
const T = (text: string, x: number, y: number, size = 58, color = INK, extra: Partial<DrawItem> = {}): DrawItem => ({text, x, y, size, color, ...extra});
const C = (text: string, x: number, y: number, size = 58, color = INK, extra: Partial<DrawItem> = {}): DrawItem => T(text, x, y, size, color, {center: true, ...extra});
const L0 = 120; // left page text start (content area x 120..880 on both pages)
const R0 = 120; // right page text start: both pages share the content area x 120..880 (left: 21 past the red margin at 99, 120 from the gutter; right: mirrored)
const f1 = (n: number) => n.toFixed(1);
const FAST = 18;
const GREEN = '#4f9a5c';

const floor = (x0: number, x1: number, y: number): DrawItem => ({d: `M${x0} ${y} L${x1} ${y}`, w: 5.5, speed: 160});

/* ----------------------------------- people ----------------------------------- */

type StickO = Partial<Parameters<typeof stick>[0]>;
/** her: the missing-piece daughter (pigtails, skirt) at the size she stands beside grown-ups */
export const her = (x: number, y: number, o: StickO = {}) => girl(x, y, {s: 1.3, hands: 0.7, ...o});
const brother = (x: number, y: number, o: StickO = {}) => stick({x, y, child: true, hair: 'tufts', mood: 'grin', ink: 1, s: 1.15, hands: 0.8, ...o});
const dad = (x: number, y: number, o: StickO = {}) => stick({x, y, mood: 'smile', ink: 1, ...o});
/** Grandma: grey hair pulled into a bun, glasses, a walking stick in her right hand */
const grandma = (x: number, y: number, o: StickO = {}): DrawItem[] => {
  const s = o.s ?? 0.92;
  const hy = y - 281 * s; // head centre
  const m = o.flip ? -1 : 1;
  return [
    {d: circ(x, hy - 52 * s, 20 * s), fill: '#c9cdd3', w: 4.5},
    ...stick({x, y, hair: 'none', glasses: true, skirt: true, mood: 'smile', ink: 1, s, ...o}),
    {d: `M${f1(x - 44 * s)} ${f1(hy - 4 * s)} C${f1(x - 50 * s)} ${f1(hy - 56 * s)} ${f1(x + 50 * s)} ${f1(hy - 56 * s)} ${f1(x + 44 * s)} ${f1(hy - 4 * s)} C${f1(x + 30 * s)} ${f1(hy - 36 * s)} ${f1(x - 30 * s)} ${f1(hy - 36 * s)} ${f1(x - 44 * s)} ${f1(hy - 4 * s)} Z`, fill: '#c9cdd3', w: 4.5},
    {d: `M${f1(x + m * 50 * s)} ${f1(y - 122 * s)} L${f1(x + m * 64 * s)} ${y} M${f1(x + m * 50 * s)} ${f1(y - 122 * s)} q${f1(m * -16 * s)} ${f1(-14 * s)} ${f1(m * -26 * s)} ${f1(2 * s)}`, color: '#7a4a2e', w: 6},
  ];
};
/** her teacher: long hair, glasses and a plum dress from the shoulders to below the knees (drawn
 *  over the stick body, so she reads apart from Mom at a glance) */
const DRESS = '#8a6fb5';
const teacher = (x: number, y: number, o: StickO = {}): DrawItem[] => {
  const s = o.s ?? 1;
  const body = stick({x, y, hair: 'long', glasses: true, mood: 'smile', ink: 1, ...o});
  if (o.headOnly) return body;
  const P = (d: string) => place(d, {x, y, s});
  return [
    ...body,
    {d: P('M-14 -234 L14 -234 L27 -204 L21 -152 L60 -74 Q0 -62 -60 -74 L-21 -152 L-27 -204 Z'), fill: DRESS, w: 5},
    {d: P('M-21 -152 Q0 -146 21 -152'), w: 3.5},
  ];
};

/* ----------------------------------- music ----------------------------------- */

// the treble clef as a filled shape of changing width (outline of a printed clef's stroke, at 100
// units a line gap, x 0 at the spiral's dot on the G line, y 0 the top line), and its two dots
const CLEF = 'M-5.5 299.0 L-6.4 298.9 L-7.7 298.9 L-9.1 298.8 L-10.6 298.8 L-12.3 298.8 L-14.0 298.8 L-15.8 298.7 L-17.6 298.7 L-19.4 298.6 L-21.1 298.4 L-22.6 298.2 L-24.0 297.9 L-25.1 297.6 L-25.9 297.3 L-26.6 296.9 L-27.2 296.5 L-27.7 296.0 L-28.2 295.5 L-28.7 294.9 L-29.1 294.3 L-29.5 293.6 L-29.9 292.8 L-30.2 292.0 L-30.5 291.2 L-30.8 290.3 L-31.1 289.4 L-31.4 288.5 L-31.6 287.6 L-31.8 286.7 L-32.0 285.9 L-32.1 285.0 L-32.2 284.1 L-32.3 283.2 L-32.3 282.2 L-32.3 281.2 L-32.2 280.3 L-32.1 279.3 L-32.0 278.3 L-31.9 277.3 L-31.7 276.4 L-31.5 275.4 L-31.2 274.5 L-30.9 273.6 L-30.6 272.6 L-30.2 271.7 L-29.8 270.7 L-29.4 269.7 L-28.9 268.7 L-28.3 267.8 L-27.8 266.8 L-27.2 265.9 L-26.6 264.9 L-25.9 264.0 L-25.3 263.1 L-24.6 262.3 L-23.8 261.5 L-23.1 260.6 L-22.3 259.8 L-21.4 259.0 L-20.5 258.2 L-19.6 257.4 L-18.6 256.6 L-17.6 255.8 L-16.6 255.1 L-15.6 254.4 L-14.5 253.7 L-13.5 253.0 L-12.4 252.4 L-11.3 251.8 L-10.1 251.3 L-9.0 250.8 L-7.8 250.3 L-6.5 249.8 L-5.3 249.3 L-4.0 248.9 L-2.7 248.5 L-1.3 248.1 L0.0 247.7 L1.4 247.4 L2.8 247.2 L4.1 246.9 L5.5 246.7 L6.9 246.6 L8.2 246.4 L9.6 246.4 L11.1 246.3 L12.5 246.3 L14.0 246.3 L15.5 246.4 L16.9 246.5 L18.4 246.6 L19.9 246.8 L21.4 247.0 L22.9 247.2 L24.4 247.5 L25.8 247.8 L27.3 248.1 L28.7 248.5 L30.1 249.0 L31.5 249.4 L33.0 249.9 L34.5 250.5 L35.9 251.1 L37.3 251.7 L38.8 252.4 L40.2 253.1 L41.6 253.8 L43.0 254.6 L44.3 255.4 L45.6 256.2 L46.9 257.1 L48.1 258.0 L49.4 258.9 L50.6 259.9 L51.8 260.9 L53.0 262.0 L54.2 263.1 L55.4 264.2 L56.6 265.4 L57.7 266.6 L58.8 267.8 L59.8 269.1 L60.8 270.3 L61.8 271.6 L62.7 272.9 L63.6 274.2 L64.4 275.5 L65.2 276.9 L66.0 278.4 L66.8 279.8 L67.6 281.3 L68.3 282.8 L68.9 284.4 L69.6 285.9 L70.2 287.5 L70.7 289.1 L71.2 290.6 L71.7 292.2 L72.1 293.8 L72.4 295.4 L72.7 297.0 L73.0 298.6 L73.3 300.3 L73.4 302.0 L73.6 303.7 L73.7 305.4 L73.8 307.1 L73.8 308.9 L73.8 310.6 L73.7 312.3 L73.6 314.0 L73.5 315.7 L73.3 317.4 L73.0 319.0 L72.7 320.7 L72.4 322.4 L72.0 324.1 L71.5 325.9 L71.0 327.6 L70.5 329.3 L69.9 331.0 L69.3 332.7 L68.6 334.4 L67.9 336.0 L67.1 337.7 L66.3 339.3 L65.5 340.8 L64.6 342.4 L63.7 343.9 L62.7 345.4 L61.7 347.0 L60.6 348.5 L59.5 350.0 L58.3 351.5 L57.1 353.0 L55.8 354.4 L54.5 355.9 L53.2 357.2 L51.9 358.6 L50.5 359.9 L49.1 361.1 L47.7 362.3 L46.2 363.5 L44.6 364.7 L43.0 365.8 L41.4 367.0 L39.7 368.1 L38.0 369.1 L36.3 370.2 L34.5 371.2 L32.7 372.1 L30.9 373.0 L29.1 373.9 L27.3 374.7 L25.4 375.4 L23.6 376.1 L21.7 376.8 L19.7 377.4 L17.7 378.0 L15.7 378.5 L13.7 379.0 L11.6 379.5 L9.5 379.9 L7.5 380.3 L5.4 380.6 L3.3 380.9 L1.2 381.1 L-0.9 381.3 L-3.0 381.4 L-5.0 381.4 L-7.1 381.4 L-9.2 381.4 L-11.4 381.3 L-13.5 381.2 L-15.7 381.0 L-17.9 380.8 L-20.1 380.5 L-22.2 380.1 L-24.4 379.7 L-26.5 379.3 L-28.6 378.8 L-30.7 378.3 L-32.7 377.7 L-34.7 377.1 L-36.7 376.4 L-38.8 375.7 L-40.8 374.9 L-42.8 374.0 L-44.8 373.1 L-46.8 372.2 L-48.8 371.2 L-50.8 370.2 L-52.7 369.1 L-54.6 368.0 L-56.5 366.8 L-58.2 365.6 L-60.0 364.4 L-61.7 363.1 L-63.4 361.8 L-65.0 360.5 L-66.7 359.0 L-68.3 357.6 L-69.9 356.0 L-71.5 354.5 L-73.0 352.9 L-74.5 351.2 L-76.0 349.6 L-77.4 347.9 L-78.7 346.2 L-80.0 344.5 L-81.2 342.7 L-82.4 341.0 L-83.5 339.2 L-84.6 337.4 L-85.7 335.5 L-86.7 333.5 L-87.7 331.6 L-88.6 329.6 L-89.5 327.5 L-90.4 325.5 L-91.1 323.4 L-91.9 321.4 L-92.5 319.3 L-93.1 317.3 L-93.7 315.2 L-94.2 313.0 L-94.8 310.6 L-95.3 308.3 L-95.7 306.3 L-96.1 304.6 L-96.3 303.0 L-96.5 301.6 L-96.6 300.2 L-96.6 298.8 L-96.6 297.2 L-96.6 295.2 L-96.4 293.0 L-96.2 290.3 L-95.9 287.1 L-95.4 283.3 L-94.8 278.9 L-94.1 274.1 L-93.4 268.9 L-92.5 263.5 L-91.6 257.9 L-90.6 252.0 L-89.5 245.9 L-88.2 239.7 L-86.9 233.4 L-85.4 227.0 L-83.8 220.5 L-82.0 214.0 L-80.1 207.6 L-78.1 201.1 L-75.8 194.4 L-73.3 187.5 L-70.7 180.4 L-68.0 173.1 L-65.0 165.7 L-62.0 158.2 L-58.8 150.6 L-55.5 143.0 L-52.0 135.3 L-48.4 127.6 L-44.7 119.9 L-40.9 112.3 L-37.0 104.7 L-33.0 97.3 L-28.8 89.9 L-24.2 82.5 L-19.1 74.8 L-13.7 67.1 L-8.1 59.2 L-2.3 51.3 L3.5 43.3 L9.2 35.4 L14.9 27.5 L20.3 19.6 L25.4 11.8 L30.2 4.1 L34.4 -3.5 L38.1 -11.0 L41.1 -18.3 L43.8 -25.4 L46.1 -32.4 L48.0 -39.4 L49.6 -46.2 L51.0 -52.8 L52.0 -59.3 L52.9 -65.7 L53.5 -71.9 L53.9 -77.9 L54.1 -83.7 L54.2 -89.4 L54.2 -94.8 L54.0 -100.1 L53.6 -105.3 L52.9 -110.5 L52.0 -115.6 L50.7 -120.5 L49.3 -125.2 L47.7 -129.7 L46.0 -134.0 L44.1 -138.1 L42.2 -141.9 L40.3 -145.5 L38.4 -148.8 L36.5 -151.9 L34.6 -154.6 L32.9 -157.0 L31.1 -159.2 L29.2 -161.2 L27.3 -163.0 L25.2 -164.6 L23.2 -166.0 L21.0 -167.1 L18.8 -167.9 L16.6 -168.4 L14.4 -168.5 L12.2 -168.3 L10.1 -167.6 L8.1 -166.6 L6.2 -165.1 L4.5 -163.3 L2.9 -161.2 L1.2 -158.8 L-0.4 -156.1 L-2.1 -153.0 L-3.7 -149.6 L-5.3 -145.9 L-6.9 -141.9 L-8.4 -137.6 L-9.8 -132.9 L-11.1 -128.0 L-12.3 -122.7 L-13.3 -117.2 L-14.3 -111.4 L-15.0 -105.3 L-15.6 -98.9 L-16.0 -92.3 L-16.4 -85.3 L-16.7 -78.0 L-16.8 -70.5 L-16.9 -62.6 L-16.8 -54.5 L-16.7 -46.1 L-16.4 -37.4 L-16.1 -28.4 L-15.6 -19.1 L-15.1 -9.6 L-14.5 0.2 L-13.7 10.3 L-12.9 20.8 L-11.8 31.7 L-10.6 43.0 L-9.3 54.7 L-7.8 66.7 L-6.3 79.0 L-4.6 91.4 L-3.0 104.0 L-1.3 116.8 L0.3 129.6 L1.9 142.4 L3.5 155.1 L4.9 167.8 L6.3 180.4 L7.5 193.1 L8.8 206.2 L10.1 219.7 L11.3 233.4 L12.5 247.2 L13.7 261.0 L14.9 274.7 L16.0 288.2 L17.1 301.5 L18.2 314.4 L19.3 326.9 L20.3 338.7 L21.3 349.9 L22.3 360.4 L23.2 370.1 L24.2 379.3 L25.2 388.0 L26.2 396.3 L27.2 404.1 L28.1 411.5 L29.0 418.6 L29.8 425.3 L30.6 431.6 L31.2 437.7 L31.7 443.6 L32.1 449.2 L32.4 454.7 L32.5 460.0 L32.5 465.1 L32.3 469.9 L32.1 474.5 L31.7 478.7 L31.3 482.7 L30.7 486.5 L30.1 489.9 L29.3 493.2 L28.5 496.2 L27.6 499.0 L26.7 501.7 L25.7 504.1 L24.6 506.4 L23.5 508.4 L22.3 510.0 L21.0 511.4 L19.5 512.5 L17.8 513.5 L15.9 514.3 L13.9 514.9 L11.8 515.5 L9.7 515.9 L7.7 516.2 L5.7 516.4 L3.8 516.7 L2.1 516.9 L0.5 517.2 L-0.7 517.6 L0.7 522.4 L1.6 522.1 L2.9 522.0 L4.4 521.8 L6.3 521.6 L8.4 521.4 L10.6 521.2 L12.9 520.8 L15.3 520.3 L17.8 519.6 L20.2 518.6 L22.5 517.4 L24.8 515.9 L26.8 513.9 L28.5 511.6 L29.9 509.2 L31.2 506.7 L32.4 504.0 L33.6 501.1 L34.6 498.1 L35.6 494.8 L36.4 491.3 L37.2 487.6 L37.9 483.7 L38.4 479.5 L38.9 475.0 L39.2 470.3 L39.4 465.3 L39.5 460.0 L39.4 454.5 L39.2 448.8 L38.9 443.0 L38.4 437.1 L37.7 430.9 L37.0 424.4 L36.3 417.7 L35.4 410.6 L34.5 403.2 L33.6 395.4 L32.6 387.2 L31.6 378.5 L30.7 369.3 L29.7 359.6 L28.8 349.2 L27.8 338.1 L26.8 326.2 L25.7 313.8 L24.6 300.9 L23.5 287.6 L22.4 274.1 L21.2 260.3 L20.0 246.5 L18.8 232.7 L17.5 219.0 L16.3 205.5 L15.0 192.4 L13.7 179.6 L12.4 167.0 L10.9 154.3 L9.4 141.5 L7.8 128.6 L6.2 115.8 L4.5 103.1 L2.9 90.5 L1.3 78.0 L-0.2 65.8 L-1.7 53.8 L-3.1 42.2 L-4.3 30.9 L-5.4 20.1 L-6.3 9.7 L-7.0 -0.3 L-7.7 -10.1 L-8.3 -19.5 L-8.9 -28.7 L-9.3 -37.6 L-9.7 -46.3 L-9.9 -54.6 L-10.1 -62.7 L-10.2 -70.4 L-10.2 -77.9 L-10.0 -85.1 L-9.8 -91.9 L-9.5 -98.5 L-9.0 -104.7 L-8.4 -110.6 L-7.7 -116.3 L-6.9 -121.7 L-5.9 -126.8 L-4.8 -131.6 L-3.6 -136.1 L-2.4 -140.4 L-1.1 -144.3 L0.3 -147.9 L1.7 -151.1 L3.2 -154.1 L4.6 -156.7 L6.1 -158.9 L7.5 -160.7 L8.9 -162.1 L10.2 -163.0 L11.6 -163.6 L13.0 -163.9 L14.3 -163.9 L15.7 -163.6 L17.2 -163.1 L18.6 -162.3 L20.1 -161.3 L21.6 -160.1 L23.0 -158.6 L24.4 -156.9 L25.8 -155.1 L27.1 -153.0 L28.5 -150.7 L29.9 -148.0 L31.4 -145.0 L32.9 -141.8 L34.4 -138.3 L35.9 -134.6 L37.3 -130.7 L38.5 -126.7 L39.6 -122.4 L40.6 -118.1 L41.3 -113.7 L41.8 -109.2 L42.0 -104.6 L42.0 -99.9 L41.8 -95.0 L41.4 -89.8 L41.0 -84.5 L40.4 -79.1 L39.7 -73.5 L38.7 -67.7 L37.6 -61.9 L36.2 -56.0 L34.6 -50.0 L32.7 -43.9 L30.5 -37.7 L28.0 -31.5 L25.1 -25.3 L21.9 -19.0 L18.3 -12.7 L13.9 -6.2 L9.1 0.5 L3.7 7.5 L-2.1 14.6 L-8.2 21.8 L-14.5 29.2 L-20.9 36.6 L-27.3 44.2 L-33.7 51.8 L-40.0 59.4 L-46.0 67.2 L-51.7 75.0 L-57.0 82.7 L-61.8 90.4 L-66.5 98.0 L-71.1 105.7 L-75.6 113.5 L-79.9 121.3 L-84.1 129.0 L-88.2 136.8 L-92.1 144.5 L-95.8 152.1 L-99.4 159.7 L-102.8 167.2 L-106.1 174.5 L-109.1 181.8 L-111.9 188.9 L-114.6 196.1 L-117.1 203.4 L-119.3 210.6 L-121.4 217.7 L-123.2 224.8 L-124.9 231.7 L-126.4 238.4 L-127.7 245.0 L-128.9 251.3 L-130.0 257.4 L-130.9 263.2 L-131.7 268.6 L-132.4 273.7 L-133.1 278.4 L-133.6 282.9 L-134.0 287.2 L-134.2 291.2 L-134.2 294.9 L-134.1 298.4 L-133.8 301.8 L-133.4 305.0 L-132.8 307.9 L-132.2 310.7 L-131.4 313.2 L-130.7 315.6 L-130.0 317.8 L-129.3 320.0 L-128.6 322.4 L-127.7 325.2 L-126.7 328.1 L-125.7 331.0 L-124.5 333.8 L-123.3 336.7 L-122.1 339.4 L-120.7 342.2 L-119.3 344.9 L-117.9 347.6 L-116.3 350.2 L-114.7 352.8 L-113.1 355.3 L-111.4 357.7 L-109.7 360.1 L-107.9 362.5 L-106.0 364.9 L-104.0 367.1 L-102.0 369.4 L-100.0 371.6 L-97.8 373.7 L-95.7 375.8 L-93.5 377.8 L-91.3 379.7 L-89.0 381.6 L-86.7 383.4 L-84.3 385.2 L-82.0 386.9 L-79.6 388.5 L-77.1 390.1 L-74.6 391.7 L-72.1 393.1 L-69.5 394.5 L-66.9 395.8 L-64.3 397.1 L-61.6 398.3 L-58.9 399.4 L-56.2 400.5 L-53.5 401.5 L-50.8 402.5 L-48.1 403.3 L-45.4 404.1 L-42.7 404.9 L-39.9 405.5 L-37.1 406.2 L-34.3 406.7 L-31.5 407.1 L-28.7 407.5 L-25.9 407.9 L-23.1 408.1 L-20.3 408.3 L-17.5 408.5 L-14.7 408.5 L-11.9 408.5 L-9.1 408.5 L-6.4 408.4 L-3.7 408.2 L-0.9 407.9 L1.8 407.6 L4.5 407.2 L7.2 406.8 L9.9 406.3 L12.6 405.7 L15.2 405.0 L17.8 404.4 L20.4 403.6 L23.0 402.8 L25.5 401.9 L28.0 401.0 L30.4 400.1 L32.8 399.1 L35.2 398.0 L37.6 396.8 L39.9 395.6 L42.2 394.4 L44.4 393.1 L46.7 391.7 L48.8 390.3 L51.0 388.9 L53.1 387.4 L55.1 385.9 L57.1 384.3 L59.0 382.7 L60.9 381.1 L62.7 379.4 L64.5 377.7 L66.3 375.9 L68.0 374.1 L69.6 372.2 L71.2 370.3 L72.8 368.4 L74.2 366.5 L75.7 364.5 L77.0 362.5 L78.4 360.5 L79.6 358.4 L80.8 356.4 L81.9 354.3 L83.0 352.3 L84.0 350.1 L85.0 348.0 L85.9 345.8 L86.8 343.6 L87.5 341.4 L88.3 339.2 L88.9 337.0 L89.5 334.8 L90.1 332.5 L90.6 330.3 L91.0 328.1 L91.4 325.9 L91.7 323.7 L91.9 321.5 L92.1 319.3 L92.2 317.0 L92.3 314.8 L92.3 312.6 L92.2 310.4 L92.1 308.2 L91.9 306.0 L91.7 303.8 L91.4 301.6 L91.1 299.5 L90.7 297.4 L90.2 295.3 L89.8 293.2 L89.2 291.2 L88.6 289.2 L88.0 287.1 L87.3 285.2 L86.5 283.2 L85.7 281.2 L84.8 279.3 L83.9 277.4 L82.9 275.6 L81.9 273.8 L80.9 272.0 L79.8 270.2 L78.7 268.5 L77.6 266.8 L76.4 265.2 L75.2 263.6 L73.9 262.0 L72.6 260.5 L71.2 259.0 L69.8 257.5 L68.4 256.1 L66.9 254.8 L65.4 253.4 L63.9 252.1 L62.4 250.9 L60.8 249.7 L59.3 248.5 L57.7 247.4 L56.1 246.4 L54.5 245.4 L52.8 244.4 L51.1 243.4 L49.4 242.6 L47.7 241.7 L45.9 240.9 L44.2 240.2 L42.4 239.5 L40.6 238.8 L38.9 238.2 L37.1 237.7 L35.3 237.2 L33.5 236.7 L31.8 236.3 L30.0 235.9 L28.2 235.6 L26.4 235.3 L24.6 235.1 L22.8 234.9 L21.0 234.8 L19.2 234.7 L17.4 234.6 L15.6 234.6 L13.9 234.7 L12.1 234.8 L10.4 234.9 L8.7 235.1 L7.1 235.3 L5.4 235.5 L3.7 235.8 L2.0 236.1 L0.4 236.5 L-1.2 237.0 L-2.8 237.4 L-4.4 237.9 L-6.0 238.5 L-7.5 239.1 L-9.0 239.7 L-10.5 240.3 L-11.9 241.0 L-13.3 241.7 L-14.7 242.4 L-16.0 243.2 L-17.4 244.0 L-18.7 244.8 L-19.9 245.7 L-21.2 246.6 L-22.4 247.5 L-23.5 248.5 L-24.7 249.5 L-25.8 250.5 L-26.8 251.5 L-27.8 252.5 L-28.8 253.6 L-29.7 254.7 L-30.6 255.7 L-31.5 256.8 L-32.3 258.0 L-33.1 259.1 L-33.8 260.3 L-34.5 261.5 L-35.2 262.7 L-35.8 264.0 L-36.3 265.2 L-36.9 266.4 L-37.3 267.6 L-37.8 268.9 L-38.2 270.1 L-38.5 271.3 L-38.8 272.6 L-39.1 273.8 L-39.3 275.0 L-39.5 276.3 L-39.6 277.5 L-39.7 278.8 L-39.7 280.0 L-39.7 281.3 L-39.6 282.5 L-39.5 283.7 L-39.4 284.9 L-39.2 286.1 L-39.0 287.3 L-38.7 288.4 L-38.4 289.5 L-38.0 290.5 L-37.7 291.5 L-37.3 292.6 L-36.9 293.6 L-36.4 294.7 L-35.9 295.8 L-35.3 296.9 L-34.6 297.9 L-33.9 298.9 L-33.0 299.9 L-32.1 300.9 L-31.0 301.7 L-29.8 302.5 L-28.5 303.1 L-26.9 303.7 L-25.3 304.1 L-23.5 304.4 L-21.7 304.6 L-19.8 304.7 L-17.9 304.8 L-16.0 304.9 L-14.1 304.9 L-12.3 304.9 L-10.6 304.9 L-9.1 304.9 L-7.7 304.9 L-6.6 304.9 L-5.8 304.9 Z';
// the bass clef, filled the same way (100 units a line gap; x 0 at its big dot on the F line, y 0 the top line)
const BASS_CLEF = 'M-25.4 81.9 L-24.3 79.5 L-23.2 76.4 L-22.0 72.9 L-20.8 69.1 L-19.4 64.9 L-17.9 60.5 L-16.2 56.0 L-14.4 51.5 L-12.5 47.1 L-10.4 42.8 L-8.2 38.8 L-5.8 35.1 L-3.4 31.9 L-0.8 29.2 L2.2 26.7 L5.5 24.1 L9.2 21.5 L13.0 19.1 L17.1 16.7 L21.3 14.5 L25.7 12.5 L30.1 10.7 L34.5 9.1 L38.9 7.8 L43.2 6.9 L47.4 6.2 L51.3 5.9 L55.0 6.0 L58.7 6.4 L62.6 7.1 L66.6 8.1 L70.6 9.4 L74.6 10.9 L78.6 12.8 L82.5 14.8 L86.3 17.1 L90.1 19.5 L93.6 22.2 L97.0 24.9 L100.1 27.9 L103.0 30.9 L105.6 34.0 L108.1 37.3 L110.5 41.0 L112.8 45.1 L115.0 49.4 L117.2 53.9 L119.2 58.7 L121.0 63.6 L122.8 68.6 L124.3 73.6 L125.7 78.7 L126.9 83.7 L127.9 88.7 L128.7 93.5 L129.3 98.1 L129.6 102.6 L129.8 107.3 L129.9 112.1 L129.7 117.1 L129.4 122.2 L128.9 127.4 L128.3 132.6 L127.5 138.0 L126.6 143.3 L125.6 148.7 L124.5 154.0 L123.3 159.2 L122.1 164.4 L120.8 169.4 L119.5 174.3 L118.0 179.0 L116.5 183.8 L114.8 188.5 L113.0 193.3 L111.1 198.1 L109.0 202.8 L106.9 207.6 L104.6 212.4 L102.3 217.1 L99.8 221.8 L97.2 226.5 L94.6 231.2 L91.9 235.8 L89.1 240.4 L86.1 244.9 L83.0 249.5 L79.7 254.2 L76.3 258.8 L72.8 263.4 L69.2 267.9 L65.6 272.5 L61.8 276.9 L58.1 281.3 L54.3 285.5 L50.6 289.7 L46.9 293.7 L43.3 297.6 L39.8 301.2 L36.2 304.8 L32.5 308.2 L28.8 311.6 L25.0 314.9 L21.2 318.1 L17.4 321.2 L13.6 324.2 L9.9 327.2 L6.2 330.0 L2.5 332.8 L-1.0 335.6 L-4.5 338.3 L-7.8 340.9 L-11.0 343.4 L-14.3 345.9 L-17.5 348.3 L-20.8 350.7 L-24.0 353.0 L-27.1 355.2 L-30.1 357.3 L-33.0 359.3 L-35.7 361.2 L-38.3 362.9 L-40.6 364.5 L-42.7 365.9 L-44.5 367.2 L-46.0 368.3 L-44.0 371.7 L-42.3 370.8 L-40.4 369.8 L-38.1 368.6 L-35.6 367.3 L-32.9 365.9 L-29.9 364.4 L-26.8 362.7 L-23.5 361.0 L-20.1 359.2 L-16.6 357.3 L-13.0 355.3 L-9.4 353.3 L-5.8 351.2 L-2.2 349.1 L1.4 347.0 L5.2 344.9 L9.1 342.7 L13.1 340.5 L17.2 338.1 L21.4 335.7 L25.7 333.2 L30.1 330.6 L34.5 327.9 L38.9 325.1 L43.4 322.1 L47.9 319.0 L52.3 315.8 L56.7 312.4 L61.0 309.0 L65.5 305.4 L70.0 301.8 L74.5 297.9 L79.1 294.0 L83.7 290.0 L88.3 285.8 L92.8 281.6 L97.3 277.2 L101.7 272.8 L106.1 268.2 L110.2 263.6 L114.3 258.9 L118.1 254.2 L121.8 249.4 L125.3 244.7 L128.8 239.9 L132.2 234.9 L135.5 229.9 L138.8 224.8 L141.8 219.7 L144.8 214.4 L147.6 209.0 L150.3 203.5 L152.8 197.9 L155.2 192.2 L157.3 186.4 L159.2 180.6 L160.9 174.7 L162.5 168.8 L164.0 162.7 L165.3 156.5 L166.5 150.2 L167.4 143.8 L168.2 137.4 L168.8 130.9 L169.2 124.3 L169.3 117.8 L169.1 111.2 L168.7 104.7 L167.9 98.3 L166.7 91.9 L165.3 85.7 L163.5 79.5 L161.4 73.4 L159.0 67.3 L156.4 61.4 L153.5 55.5 L150.5 49.8 L147.2 44.2 L143.8 38.9 L140.2 33.8 L136.4 28.9 L132.5 24.3 L128.5 20.0 L124.4 16.0 L120.1 12.3 L115.6 9.0 L110.9 5.8 L106.0 3.0 L101.1 0.4 L96.0 -1.9 L90.9 -3.9 L85.7 -5.7 L80.5 -7.2 L75.3 -8.3 L70.1 -9.2 L65.0 -9.8 L60.0 -10.1 L55.0 -10.0 L50.0 -9.5 L44.9 -8.7 L39.8 -7.5 L34.8 -5.9 L29.8 -4.1 L24.8 -2.0 L19.9 0.3 L15.2 2.8 L10.6 5.4 L6.1 8.3 L1.9 11.2 L-2.1 14.3 L-5.8 17.5 L-9.2 20.8 L-12.5 24.5 L-15.4 28.6 L-18.1 33.1 L-20.5 37.8 L-22.6 42.6 L-24.5 47.5 L-26.3 52.3 L-27.9 57.1 L-29.3 61.6 L-30.6 65.9 L-31.8 69.8 L-32.9 73.2 L-33.8 75.9 L-34.6 78.1 Z';
/** the first song's twelve notes (steps above the bottom staff line, two steps a line) */
const SONG = [4, 3, 2, 3, 4, 4, 4, 3, 3, 3, 4, 6];
/** the left hand's part (bass staff), sitting higher on its staff */
const BASS_SONG = [6, 4, 4, 5, 3, 3, 2, 4, 6, 5, 3, 2];
/** the seven she missed at the first lesson */
const MISSED = [1, 3, 4, 6, 8, 9, 11];

/** A staff (top-left x, y; w wide, lines 18 apart) with the song's first `n` notes. `wrong`: red
 *  crosses over those notes; `right`: a small green tick over those. */
export const staff = (x: number, y: number, w: number, o: {n?: number; wrong?: number[]; right?: number[]; speed?: number; marksOnly?: boolean; bass?: boolean} = {}): DrawItem[] => {
  const gap = 18;
  const n = o.n ?? 12;
  const bottom = y + gap * 4;
  let lines = '';
  for (let k = 0; k < 5; k++) lines += `M${x} ${y + k * gap} L${x + w} ${y + k * gap} `;
  const out: DrawItem[] = [
    {d: lines, w: 3, opacity: 0.8, speed: 420},
    // the treble clef: its spiral round the G line (the second from the bottom), the loop above
    // the staff, the stem down through it to the hook and its dot (drawn at 100 units a line gap)
    ...(o.bass
      // the bass clef: its dot on the F line (second from the top), the curl over and down, two dots
      ? [{d: place(BASS_CLEF, {x: x + 34, y, s: gap / 100}), fill: INK, w: 1.5, speed: 260} as DrawItem,
         {d: `${circ(x + 34, y + gap, 0.36 * gap)} ${circ(x + 34 + 2.05 * gap, y + 0.5 * gap, 0.16 * gap)} ${circ(x + 34 + 2.05 * gap, y + 1.5 * gap, 0.16 * gap)}`, fill: INK, w: 1.5} as DrawItem]
      : [{d: place(CLEF, {x: x + 44, y, s: gap / 100}), fill: INK, w: 1.5, speed: 260} as DrawItem,
         {d: `${circ(x + 44, y + 3 * gap, 0.17 * gap)} ${circ(x + 44 - 0.14 * gap, y + 5.02 * gap, 0.2 * gap)}`, fill: INK, w: 1.5} as DrawItem]),
  ];
  // marksOnly: only the crosses and ticks, over a staff already on the page (drawing its lines
  // again would send the pencil over them in the air)
  if (o.marksOnly) out.length = 0;
  const step = (w - 110) / 12;
  const notes = o.bass ? BASS_SONG : SONG;
  const at = (i: number) => ({cx: x + 90 + step * (i + 0.5), cy: bottom - notes[i] * (gap / 2)});
  for (let i = 0; i < (o.marksOnly ? 0 : n); i++) {
    const {cx, cy} = at(i);
    out.push({d: place(ellipse(0, 0, 13, 9.5), {x: cx, y: cy, rot: -22}), fill: INK, w: 3, speed: o.speed ?? 200});
    // stems as in printed music: up on the right below the middle line, down on the left from it up
    const down = notes[i] >= 4;
    out.push({d: down ? `M${f1(cx - 12)} ${f1(cy + 3)} L${f1(cx - 12)} ${f1(cy + 62)}` : `M${f1(cx + 12)} ${f1(cy - 3)} L${f1(cx + 12)} ${f1(cy - 62)}`, w: 3.5, speed: o.speed ?? 200});
  }
  for (const i of o.wrong ?? []) {
    const {cx, cy} = at(i);
    out.push({d: `M${cx - 22} ${cy - 22} L${cx + 22} ${cy + 22} M${cx + 22} ${cy - 22} L${cx - 22} ${cy + 22}`, color: RED, w: 6, speed: 140});
  }
  for (const i of o.right ?? []) {
    const {cx} = at(i);
    out.push(check(cx + 4, y - 44, 0.9, GREEN));
  }
  return out;
};

/** The practice notebook, one letter a day from her first Monday (s: a star, e: an empty day), the
 *  same on every page that shows it: week 1 every day; week 2 test week (Monday to Friday empty: the
 *  five empty days), stars at the weekend; week 3 Monday, then the flu (Tuesday to the next Monday
 *  empty: seven more); week 4 back from Tuesday. */
const PRACTICE_LOG = 'sssssss' + 'eeeeess' + 'seeeeee' + 'essssss';
/** a five-point star, centre (cx, cy), outer radius r */
const starD = (cx: number, cy: number, r: number) => {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr0 = k % 2 ? r * 0.45 : r;
    d += `${k ? 'L' : 'M'}${f1(cx + Math.cos(a) * rr0)} ${f1(cy + Math.sin(a) * rr0)} `;
  }
  return d + 'Z';
};
export const star = (cx: number, cy: number, r: number, color = AMBER): DrawItem => ({d: starD(cx, cy, r), color, fill: '#ffd96a', w: 4, speed: 160});

/** The practice notebook's grid (top-left x, y; cells `cell` wide, seven a row): 's' a star,
 *  'e' an empty day (a box left blank), anything else not drawn. */
const practiceGrid = (x: number, y: number, cell: number, days: string, o: {label?: boolean} = {}): DrawItem[] => {
  const out: DrawItem[] = [];
  let boxes = '';
  const stars: DrawItem[] = [];
  [...days].forEach((c, k) => {
    if (c !== 's' && c !== 'e') return;
    const cx = x + (k % 7) * cell, cy = y + Math.floor(k / 7) * cell;
    boxes += `${rr(cx + 6, cy + 6, cell - 12, cell - 12, 6)} `;
    if (c === 's') stars.push(star(cx + cell / 2, cy + cell / 2, cell * 0.32));
  });
  if (o.label) out.push(...'MTWTFSS'.split('').map((d, k) => C(d, x + k * cell + cell / 2, y - 14, cell * 0.42, '#7d8a9c')));
  out.push({d: boxes, w: 3.5, speed: 320}, ...stars);
  return out;
};

/** The practice notebook's board, the same on every page that shows it: a card with PRACTICE at
 *  the top, the days of the week, and room for `rows` weeks (four by default, the board filling up
 *  page by page); `rowLabels`: a label at the start of each row (then the card is that much wider). */
const practiceCard = (x: number, y: number, cell: number, days: string, o: {rows?: number; rowLabels?: string[]; speed?: number} = {}): DrawItem[] => {
  const pad = 28, lab = o.rowLabels ? 130 : 0;
  const rows = o.rows ?? 4;
  const w = lab + 7 * cell + 2 * pad, h = 134 + rows * cell + pad;
  const gx = x + pad + lab, gy = y + 134;
  const out: DrawItem[] = [
    {d: rr(x, y, w, h, 12), fill: PAPER, w: 5.5},
    C('PRACTICE', x + w / 2, y + 58, 48),
    ...practiceGrid(gx, gy, cell, days, {label: true}),
    ...(o.rowLabels ?? []).map((t, r) => T(t, x + pad, gy + r * cell + cell * 0.62, 36, '#7d8a9c')),
  ];
  return o.speed ? out.map((it) => ({...it, speed: o.speed})) : out;
};

/** Piano keys seen from above (top-left x, y; `n` white keys, each kw wide, h tall), black keys
 *  in the octave's pattern. */
const keys = (x: number, y: number, n: number, kw: number, h: number): DrawItem[] => {
  let whites = '';
  for (let k = 1; k < n; k++) whites += `M${f1(x + k * kw)} ${y} L${f1(x + k * kw)} ${y + h} `;
  let blacks = '';
  for (let k = 0; k < n - 1; k++) {
    if ([2, 6].includes(k % 7)) continue; // no black key between E-F and B-C
    blacks += `${rr(x + (k + 1) * kw - kw * 0.3, y, kw * 0.6, h * 0.6, 3)} `;
  }
  return [
    {d: rr(x, y, n * kw, h, 6), fill: PAPER, w: 5.5, speed: 220},
    {d: whites, w: 3, speed: 400},
    {d: blacks, fill: INK, w: 2.5, speed: 400},
  ];
};

/** A hand on the keys, seen from above (palm centre x, y; scale s): the sleeve and wrist coming in
 *  from the player's side (below), the palm, four fingers reaching up onto the keys and the thumb
 *  to one side (`left`: a left hand, thumb on the right). `tangled`: fingers splayed every which way. */
/** one staff of the sheet music on the upright's music desk (piano at x, ground, scale s; top line
 *  at local y top): five lines 5 apart, a small treble clef, six notes with their stems */
const sheetStaff = (x: number, ground: number, s: number, top: number): DrawItem[] => {
  const P = (d: string) => place(d, {x, y: ground, s});
  let lines = '';
  for (let k = 0; k < 5; k++) lines += `M-68 ${top + k * 4} L68 ${top + k * 4} `;
  const steps = [3, 5, 4, 2, 4, 6]; // half-gaps above the bottom line
  let heads = '', stems = '';
  steps.forEach((h, i) => {
    const nx = -36 + i * 18, ny = top + 16 - h * 2;
    heads += `${place(ellipse(0, 0, 3.6, 2.7), {x: nx, y: ny, rot: -22})} `;
    stems += `M${nx + 3.4} ${ny - 1} L${nx + 3.4} ${ny - 15} `;
  });
  return [
    {d: P(lines), w: 1.4, opacity: 0.85, speed: 400},
    {d: place(CLEF, {x: x + (-60) * s, y: ground + top * s, s: (4 / 100) * s}), fill: INK, w: 0.6},
    {d: P(heads), fill: INK, w: 1.2},
    {d: P(stems), w: 1.4},
  ];
};

/** Grandma's upright piano, front on (centre x, standing on `ground`, scale s): the top lid over
 *  the case, the music desk with a sheet on it, the fallboard, the keyboard between its two cheeks,
 *  the key slip, the lower panel between two legs, the toe board and three brass pedals.
 *  `closed`: the fallboard down over the keys. `books`: a pile of school books on the lid. */
const WOOD = '#8f5f3e', WOOD_LIGHT = '#a8754f', WOOD_DARK = '#6f4630';
export const upright = (x: number, ground: number, s = 1, o: {closed?: boolean; books?: boolean; sheet?: boolean} = {}): DrawItem[] => {
  const P = (d: string) => place(d, {x, y: ground, s});
  const out: DrawItem[] = [
    // the case and its top lid
    {d: P(rr(-215, -400, 430, 128, 6)), fill: WOOD, w: 6, speed: 220},
    {d: P(rr(-232, -418, 464, 20, 6)), fill: WOOD_DARK, w: 5.5},
    // the upper panel, and the music desk: a ledge with a sheet of music on it
    {d: P(rr(-185, -386, 370, 92, 6)), fill: WOOD_LIGHT, w: 4},
    {d: P(rr(-170, -290, 340, 14, 4)), fill: WOOD_DARK, w: 4},
    // the cheeks at both ends of the keyboard
    {d: P(`${rr(-232, -272, 30, 92, 6)} ${rr(202, -272, 30, 92, 6)}`), fill: WOOD_DARK, w: 5},
  ];
  if (o.closed) {
    out.push({d: P(rr(-202, -272, 404, 70, 6)), fill: WOOD_LIGHT, w: 5});
    out.push({d: P('M-40 -238 L40 -238'), color: AMBER, w: 4});
  } else {
    // the fallboard folded back, then the keys: 21 white keys with the black ones in the octave's pattern
    out.push({d: P(rr(-202, -272, 404, 22, 4)), fill: WOOD_DARK, w: 4});
    const kw = 404 / 21;
    out.push({d: P(rr(-202, -250, 404, 48, 3)), fill: PAPER, w: 4.5});
    let k = '';
    for (let i = 1; i < 21; i++) k += `M${f1(-202 + i * kw)} -250 L${f1(-202 + i * kw)} -202 `;
    out.push({d: P(k), w: 2.2, speed: 400});
    let b = '';
    for (let i = 0; i < 20; i++) if (![2, 6].includes(i % 7)) b += `${rr(-202 + (i + 1) * kw - kw * 0.3, -250, kw * 0.6, 29, 2)} `;
    out.push({d: P(b), fill: INK, w: 2, speed: 400});
  }
  out.push(
    // the key slip, the lower panel and its inset, the legs and the toe board
    {d: P(rr(-225, -202, 450, 18, 4)), fill: WOOD_DARK, w: 5},
    {d: P(rr(-200, -184, 400, 160, 6)), fill: WOOD, w: 5.5},
    {d: P(rr(-165, -164, 330, 112, 10)), fill: WOOD_LIGHT, w: 4},
    {d: P(`${rr(-226, -184, 28, 150, 3)} ${rr(198, -184, 28, 150, 3)}`), fill: WOOD_DARK, w: 4.5},
    {d: P(`${rr(-234, -184, 44, 16, 3)} ${rr(190, -184, 44, 16, 3)} ${rr(-236, -36, 48, 22, 3)} ${rr(188, -36, 48, 22, 3)}`), fill: WOOD_DARK, w: 4},
    {d: P(rr(-198, -14, 396, 14, 3)), fill: WOOD_DARK, w: 4},
    {d: P(`${circ(-212, -6, 6)} ${circ(212, -6, 6)}`), color: '#a37416', fill: AMBER, w: 2.5},
    {d: P(`${rr(-56, -44, 26, 14, 6)} ${rr(-13, -44, 26, 14, 6)} ${rr(30, -44, 26, 14, 6)}`), color: '#a37416', fill: AMBER, w: 3.5},
  );
  if (o.sheet) out.push(
    {d: P(rr(-80, -376, 160, 82, 4)), fill: PAPER, w: 3.5},
    ...sheetStaff(x, ground, s, -366), ...sheetStaff(x, ground, s, -330),
  );
  if (o.books) {
    // a pile of school books on the lid, drawn as The Missing Piece draws them: each a little turned,
    // a spine line near its left edge, the same three tints
    const book = (cx: number, by: number, w: number, h: number, rot: number, tint: string): DrawItem[] => [
      {d: place(rr(-w / 2, -h, w, h, 4), {x: x + cx * s, y: ground + by * s, rot, s}), fill: tint, w: 4.5, speed: 160},
      {d: place(`M${-w / 2 + 8} ${-h + 5} L${-w / 2 + 8} -5`, {x: x + cx * s, y: ground + by * s, rot, s}), w: 3, opacity: 0.6, speed: 160},
    ];
    out.push(
      ...book(-40, -418, 230, 34, 0, '#e4edf5'),
      ...book(-30, -452, 214, 30, -2, '#f4e2df'),
      ...book(-46, -482, 200, 36, 3, '#fbf0c4'),
      ...book(-24, -518, 186, 28, -4, '#e4edf5'),
    );
  }
  return out;
};

/** A grand piano seen side on (its keyboard end at x, on `ground`) and her on a bench at the keys.
 *  Side on, the keys are not seen from above: only the keybed jutting out at her end with the white
 *  edge of the keys on top. The case is one long rounded body; the music desk stands up behind the
 *  keys; the lid is propped open on its stick, rising towards the tail; two tapered legs with
 *  castors and the pedal lyre between them. She is small: her feet hang above the floor. */
const PIANO_BLACK = '#33383f';
const grandWithHer = (x: number, ground: number, mood: Parameters<typeof stick>[0]['mood'] = 'determined'): DrawItem[] => {
  const G = ground;
  const top = G - 176, base = G - 116; // the case's top edge and underside
  const kx = x - 20; // where the case starts (the keybed juts out to its left)
  const shoe = 'M-6 -7 C-6 -16 22 -16 32 -5 C34 2 28 6 -6 6 Z';
  const bx = x - 112; // the bench and her, close to the keys
  const leg = (lx: number): string => `M${lx - 14} ${base} L${lx + 14} ${base} L${lx + 8} ${G - 12} L${lx - 8} ${G - 12} Z`;
  return [
    // the lid propped open (behind everything): tall over the keyboard end, sweeping down to the tail
    {d: `M${kx + 90} ${top} L${kx + 120} ${top - 214} C${kx + 210} ${top - 222} ${kx + 250} ${top - 110} ${kx + 330} ${top - 84} C${kx + 400} ${top - 64} ${kx + 450} ${top - 60} ${kx + 462} ${top - 30} L${kx + 462} ${top} Z`, fill: '#474d55', w: 5},
    {d: `M${kx + 170} ${top} L${kx + 136} ${top - 176}`, color: '#8a9098', w: 3},
    // the music desk leaning back over the keys
    {d: `M${kx + 40} ${top} L${kx + 78} ${top - 92}`, w: 7},
    // the case: one long body, its tail rounded
    {d: `M${kx} ${top} L${kx + 420} ${top} C${kx + 452} ${top} ${kx + 470} ${top + 18} ${kx + 470} ${top + 30} C${kx + 470} ${base - top - 12 + top} ${kx + 452} ${base} ${kx + 420} ${base} L${kx} ${base} Z`, fill: PIANO_BLACK, color: INK, w: 6, speed: 200},
    // the keybed jutting out at her end, the white edge of the keys on it, a black key's step
    {d: rr(kx - 56, top - 2, 60, 34, 4), fill: PIANO_BLACK, w: 4.5},
    {d: rr(kx - 54, top - 10, 50, 9, 2), fill: PAPER, w: 3},
    {d: rr(kx - 30, top - 16, 18, 7, 2), fill: INK, w: 2},
    // the pedals, drawn BEFORE the legs so the front leg covers the rods where they pass behind it
    // (side on, as in the photo: two thin rods slanting down from under the case to the pedal box on
    // the floor right under her feet, the brass pedal pointing at her)
    {d: `M${kx + 62} ${base} L${kx - 6} ${G - 18} M${kx + 76} ${base} L${kx + 8} ${G - 18}`, w: 3.5},
    {d: rr(kx - 18, G - 20, 34, 14, 3), fill: PIANO_BLACK, w: 3.5},
    {d: `M${kx - 18} ${G - 12} L${kx - 42} ${G - 10}`, color: '#a37416', w: 5},
    // two legs with castors, in front of the lyre's rods
    {d: `${leg(kx + 24)} ${leg(kx + 430)}`, fill: PIANO_BLACK, color: INK, w: 4.5},
    {d: `${circ(kx + 24, G - 6, 6)} ${circ(kx + 430, G - 6, 6)}`, color: '#a37416', fill: AMBER, w: 2.5},
    // the bench, and her side on, facing the keys: back, head in profile, arm out to the keys,
    // thigh along the bench, the shin hanging, the shoe pointing at the pedals
    {d: rr(bx - 46, G - 112, 84, 16, 4), fill: WOOD_DARK, w: 5},
    {d: `M${bx - 36} ${G - 96} L${bx - 38} ${G} M${bx + 26} ${G - 96} L${bx + 26} ${G}`, w: 6},
    ...sideSitter(bx - 8, G - 114, kx - 46, top - 4, mood),
  ];
};
/** her seated side on, facing right (hips at x, seat), her hands on the keys at (hx, hy) */
const sideSitter = (x: number, seat: number, hx: number, hy: number, mood: Parameters<typeof stick>[0]['mood']): DrawItem[] => {
  const s = 1.3, r = 34 * s;
  const neck = {x: x + 6, y: seat - 92}, head = {x: x + 10, y: seat - 92 - r};
  const shoe = 'M-6 -7 C-6 -16 22 -16 32 -5 C34 2 28 6 -6 6 Z';
  return [
    {d: `M${x} ${seat} L${neck.x} ${neck.y}`, w: 6},
    {d: `M${neck.x + 2} ${neck.y + 22} L${f1((neck.x + hx) / 2)} ${f1(neck.y + 58)} L${hx} ${hy}`, w: 6},
    {d: circ(hx, hy, 9), fill: PAPER, w: 4},
    {d: `M${x} ${seat} L${x + 62} ${seat} L${x + 62} ${seat + 62}`, w: 6},
    {d: place(shoe, {x: x + 62, y: seat + 66, s: 0.6}), fill: PAPER, w: 4},
    // her skirt over the top of the thigh (side on: from the waist down over the lap to the knee)
    {d: `M${x - 6} ${seat - 34} L${x + 8} ${seat - 34} L${x + 58} ${seat - 4} L${x + 60} ${seat + 10} L${x - 10} ${seat + 10} Z`, fill: PAPER, w: 5},
    // her head in profile, facing the keys: only the one bun at the back of her head shows
    {d: circ(head.x - r - 9, head.y - 6, 13), fill: PAPER, w: 4.5},
    {d: `M${f1(head.x - r - 1)} ${f1(head.y - 6)} l-8 0`, color: RED, w: 5},
    {d: circ(head.x, head.y, r), fill: PAPER, w: 5},
    ...(mood === 'closed'
      ? [{d: `M${head.x + 14} ${head.y - 2} q8 7 16 0 M${head.x + 20} ${head.y + 22} q8 4 14 -2`, w: 4} as DrawItem]
      : [{d: place(ellipse(0, 0, 5.5, 9), {x: head.x + 22, y: head.y - 4}), fill: INK, w: 2} as DrawItem,
         {d: mood === 'worried'
           ? `M${head.x + 12} ${head.y - 26} L${head.x + 32} ${head.y - 20} M${head.x + 18} ${head.y + 22} q8 -4 16 2`
           : `M${head.x + 12} ${head.y - 24} Q${head.x + 22} ${head.y - 30} ${head.x + 32} ${head.y - 24} M${head.x + 16} ${head.y + 20} L${head.x + 34} ${head.y + 18}`, w: 4} as DrawItem]),
  ];
};

/** Her at the upright, seen from behind (piano at x, on `ground`, scale ps): the piano, a bench in
 *  front of it, and her on the bench: the back of her head with its pigtail buns, her stick back and
 *  arms reaching up to the keys, her short legs hanging off the bench, feet well above the floor. */
const herAtUpright = (x: number, ground: number, ps: number): DrawItem[] => {
  const keysY = ground - 225 * ps; // the keyboard's height
  const seat = ground - 120, hy = seat - 150, r = 34;
  const shoe = 'M-6 -7 C-6 -16 22 -16 32 -5 C34 2 28 6 -6 6 Z';
  return [
    ...upright(x, ground, ps),
    {d: rr(x - 110, seat, 220, 18, 4), fill: WOOD_DARK, w: 5},
    {d: `M${x - 96} ${seat + 18} L${x - 98} ${ground} M${x + 96} ${seat + 18} L${x + 98} ${ground}`, w: 6},
    {d: `M${x} ${hy + r} L${x} ${seat} M${x - 70} ${keysY + 6} L${x - 30} ${hy + r + 34} L${x} ${hy + r + 20} L${x + 30} ${hy + r + 34} L${x + 70} ${keysY + 6}`, w: 6},
    {d: `${circ(x - 70, keysY + 6, 9)} ${circ(x + 70, keysY + 6, 9)}`, fill: PAPER, w: 4},
    {d: `M${x - 30} ${seat + 6} L${x - 18} ${seat + 74} M${x + 30} ${seat + 6} L${x + 18} ${seat + 74}`, w: 6},
    {d: `${place(shoe, {x: x - 18, y: seat + 78, s: 0.6, flip: true})} ${place(shoe, {x: x + 18, y: seat + 78, s: 0.6})}`, fill: PAPER, w: 4},
    {d: circ(x, hy, r), fill: PAPER, w: 5},
    {d: `M${x - 22} ${hy - 26} Q${x} ${hy - 6} ${x + 22} ${hy - 26}`, w: 3.5},
    {d: `${circ(x - r - 9, hy - 6, 11)} ${circ(x + r + 9, hy - 6, 11)}`, fill: PAPER, w: 4.5},
    {d: `M${x - r - 1} ${hy - 6} l-7 0 M${x + r + 1} ${hy - 6} l7 0`, color: RED, w: 5},
  ];
};

/** drawn items moved to (x, y) and scaled by s (paths only; line widths scale with them) */
const scaled = (items: DrawItem[], x: number, y: number, s: number): DrawItem[] =>
  items.map((it) => (it.d ? {...it, d: place(it.d, {x, y, s}), w: (it.w ?? 5) * s} : it));

/* ----------------------------------- things ----------------------------------- */

const bubble = (x: number, y: number, w: number, h: number, tx: number, ty: number, lines: [string, number, string?][]): DrawItem[] => {
  // a short tail: the bubble comes down to sit just above the speaker's head (tail at most 60 long)
  y = Math.max(y, ty - h - 60);
  const r = Math.min(38, h / 2.6);
  const tw = Math.min(54, w * 0.22);
  const bx = Math.min(x + w - r - tw, Math.max(x + r, tx - tw / 2));
  const out: DrawItem[] = [
    {d: rr(x, y, w, h, r), color: INK, w: 5.5, fill: PAPER, speed: 150},
    {d: `M${bx} ${y + h - 6} L${tx} ${ty} L${bx + tw} ${y + h - 6}`, color: INK, w: 5.5, fill: PAPER, speed: 90},
  ];
  const total = lines.reduce((s, [, size]) => s + size * 1.05, 0);
  let ly = y + (h - total) / 2;
  for (const [text, size, color] of lines) {
    ly += size * 1.05;
    out.push(C(text, x + w / 2, ly - size * 0.22, size, color ?? INK));
  }
  return out;
};

/** the top of a stick figure's head (feet at y, scale s): the stick's neck sits 235 above the feet
 *  (0.58 of that for a child) and the head is 2 x 46 tall (2 x 34 for a child); tufts of hair add a
 *  little more. Speech bubbles and thought clouds end SPEAK_GAP above it, the same on every page. */
const headTop = (y: number, s: number, child = false, tufts = false) => y - (child ? 136.3 + 68 : 235 + 92) * s - (tufts ? 30 * s : 0);
const SPEAK_GAP = 18;
/** a speech bubble w x h whose tail ends SPEAK_GAP over the head at (hx, top), its box a fixed 50 above that */
const say = (x: number, w: number, h: number, hx: number, top: number, lines: [string, number, string?][]): DrawItem[] =>
  bubble(x, top - SPEAK_GAP - 50 - h, w, h, hx, top - SPEAK_GAP, lines);

/** A thought cloud (top-left x, y; w x h) rising from (fx, fy): a scalloped cloud (round bumps
 *  all along an oval) sized to its lines, and three small circles leading down to the head. */
const thought = (x: number, y: number, w: number, h: number, fx: number, fy: number, lines: [string, number, string?][]): DrawItem[] => {
  const cx = x + w / 2, cy = y + h / 2, rx = w / 2 - 16, ry = h / 2 - 16;
  const n = 11;
  const pt = (k: number): [number, number] => {
    const a = (k / n) * Math.PI * 2 + 0.2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  };
  let d = `M${f1(pt(0)[0])} ${f1(pt(0)[1])}`;
  for (let k = 1; k <= n; k++) {
    const [ax, ay] = pt(k - 1), [bx, by] = pt(k);
    const r = Math.hypot(bx - ax, by - ay) * 0.58;
    d += ` A${f1(r)} ${f1(r)} 0 0 1 ${f1(bx)} ${f1(by)}`;
  }
  // the trail starts right at the cloud's lower edge (on its oval, where the bumps sit) towards the head
  const ux = Math.max(-0.9, Math.min(0.9, (fx - cx) / rx * 0.6));
  const bx = cx + ux * rx, by = cy + ry * Math.sqrt(1 - ux * ux) + 14;
  const out: DrawItem[] = [
    {d: d + ' Z', fill: PAPER, w: 5, speed: 170},
    ...[0.12, 0.42, 0.72].map((t, i): DrawItem => ({d: circ(bx + (fx - bx) * t, by + (fy - by) * t, 13 - i * 4), fill: PAPER, w: 4, speed: 80})),
  ];
  const total = lines.reduce((acc, [, size]) => acc + size * 1.05, 0);
  let ly = cy - total / 2;
  for (const [text, size, color] of lines) {
    ly += size * 1.05;
    out.push(C(text, cx, ly - size * 0.22, size, color ?? INK));
  }
  return out;
};

/** her phone (centre x, y, scale s), with a screen: recording, a play button, or a heart */
const phone = (x: number, y: number, s: number, screen: 'rec' | 'play' | 'heart' | 'none'): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  const out: DrawItem[] = [
    {d: P(rr(-60, -110, 120, 220, 18)), fill: '#f6b9dc', w: 6},
    {d: P(rr(-48, -92, 96, 168, 8)), fill: PAPER, w: 3.5},
    {d: P(circ(0, 92, 7)), w: 3.5},
  ];
  if (screen === 'rec') out.push({d: P(circ(0, -22, 26)), color: RED, fill: RED, w: 3}, T('REC', x - 30 * s, y + 46 * s, 34 * s, RED));
  if (screen === 'play') out.push({d: P('M-18 -40 L28 -8 L-18 24 Z'), fill: INK, w: 3}, {d: P('M-34 52 L34 52'), w: 4}, {d: P(circ(-34, 52, 6)), fill: INK, w: 2});
  if (screen === 'heart') out.push(heart(x, y - 10 * s, 1.2 * s));
  return out;
};

/** her in bed (`sick`: with the flu, a thermometer in her mouth and tea on the bedside table). The
 *  head lies on the pillow turned as in Day One's bed (rotated -90, chin towards the blanket), her
 *  neck runs into the blanket, whose edge starts at her shoulder. */
const THX = 6, THY = 14; // the corner of her mouth (the thermometer's root)
const sickBed = (x: number, ground: number, sick = true): DrawItem[] => {
  const hx = x - 182, hy = ground - 150; // head centre on the pillow
  const out: DrawItem[] = [
    {d: `M${x - 260} ${ground} L${x - 260} ${ground - 170} M${x + 260} ${ground} L${x + 260} ${ground - 110}`, w: 6},
    {d: rr(x - 260, ground - 110, 520, 50, 10), fill: PAPER, w: 6},
    {d: rr(x - 240, ground - 152, 96, 42, 20), fill: PAPER, w: 5},
    // her face on the pillow, turned to us and tipped a little, the blanket up to her chin
    // her neck from under the chin into the blanket (drawn first, the head over its top)
    {d: `M${hx + 12} ${hy + 24} L${x - 136} ${ground - 126}`, w: 6},
    ...stickHead(0, 0, 30, {mood: 'sad', hair: 'pigtails', child: true}).map((it) => (it.d ? {...it, d: place(it.d, {x: hx, y: hy, rot: -12})} : it)),
    {d: `M${x - 140} ${ground - 110} C${x - 140} ${ground - 140} ${x - 110} ${ground - 150} ${x - 70} ${ground - 146} C${x + 20} ${ground - 160} ${x + 160} ${ground - 156} ${x + 250} ${ground - 112}`, fill: '#f3dceb', w: 5.5},
  ];
  if (sick) out.push(
    // the thermometer: a glass tube from her mouth, pointing up and away, its red line inside
    {d: place(rr(-4, -46, 8, 48, 4), {x: hx + THX, y: hy + THY, rot: 66}), fill: '#eef3f8', w: 3},
    {d: place('M0 -4 L0 -30', {x: hx + THX, y: hy + THY, rot: 66}), color: RED, w: 2.5},
    // the bedside table by her head (top and body), then the tea standing on it
    {d: `${rr(x - 388, ground - 112, 112, 16, 4)} ${rr(x - 378, ground - 96, 92, 96, 4)}`, fill: PAPER, w: 5},
    {d: `M${x - 368} ${ground - 50} L${x - 296} ${ground - 50} M${x - 342} ${ground - 72} L${x - 322} ${ground - 72}`, w: 3.5},
    ...mug({x: x - 336, y: ground - 118, s: 1}),
  );
  return out;
};


/** stage curtains over the top of a page (x0..x1, from y), drawn in red */
const curtains = (x0: number, x1: number, y: number): DrawItem[] => [
  {d: `M${x0} ${y} L${x1} ${y}`, w: 6},
  {d: `M${x0} ${y} C${x0 + 120} ${y + 120} ${x0 + 90} ${y + 300} ${x0 + 40} ${y + 520} L${x0} ${y + 520} Z`, color: RED, fill: '#e9a29b', w: 5.5},
  {d: `M${x1} ${y} C${x1 - 120} ${y + 120} ${x1 - 90} ${y + 300} ${x1 - 40} ${y + 520} L${x1} ${y + 520} Z`, color: RED, fill: '#e9a29b', w: 5.5},
  {d: `M${x0} ${y} Q${(x0 + x1) / 2} ${y + 70} ${x1} ${y}`, color: RED, w: 5},
];

type Hair = 'tufts' | 'long' | 'pigtails';
type Seat = [Hair, boolean]; // hair, a child
/** A row of the audience seen from behind, drawn like every stick figure: the back of the head
 *  (a circle with the character's hair lines: short tufts, long strands falling past the neck,
 *  pigtail buns), the stick neck and the stick arms from the shoulders, then the chair back in front
 *  hiding the rest of the body. */
const backRow = (x0: number, y: number, r: number, people: Seat[], gap: number): DrawItem[] => {
  const chairTop = y + r * 1.7;
  // the chair backs first, filled from the start of the row, so nothing drawn later is covered by a
  // fill fading in (that made the bodies blink); the necks and arms then stop on the chairs' top edge
  let backs = '';
  people.forEach((_, k) => { backs += `${rr(x0 + k * gap - gap * 0.42, chairTop, gap * 0.84, r * 1.5, 10)} `; });
  const out: DrawItem[] = [{d: backs, fill: '#c9634f', w: 5}];
  const edge = chairTop - 2.5; // the chair's outline is 5 wide: lines end on its outer edge
  people.forEach(([hair, child], k) => {
    const x = x0 + k * gap;
    const rr0 = child ? r * 0.8 : r;
    const hy = y + (child ? r * 0.35 : 0);
    const neck = hy + rr0, sh = neck + rr0 * 0.45;
    out.push({d: `M${x} ${neck} L${x} ${edge} M${x - rr0 * 0.95} ${edge} L${x} ${sh} L${x + rr0 * 0.95} ${edge}`, w: 5});
    out.push({d: circ(x, hy, rr0), fill: PAPER, w: 5});
    if (hair === 'long') out.push({d: `M${x - rr0 * 0.95} ${hy - rr0 * 0.3} C${x - rr0 * 1.15} ${hy + rr0 * 0.6} ${x - rr0 * 1.2} ${hy + rr0 * 1.2} ${x - rr0 * 1.3} ${hy + rr0 * 1.6} M${x + rr0 * 0.95} ${hy - rr0 * 0.3} C${x + rr0 * 1.15} ${hy + rr0 * 0.6} ${x + rr0 * 1.2} ${hy + rr0 * 1.2} ${x + rr0 * 1.3} ${hy + rr0 * 1.6} M${x - rr0 * 0.7} ${hy - rr0 * 0.75} Q${x} ${hy - rr0 * 0.2} ${x + rr0 * 0.7} ${hy - rr0 * 0.75}`, w: 4});
    if (hair === 'tufts') out.push({d: `M${x - 8} ${hy - rr0} q-5 -14 4 -21 M${x + 3} ${hy - rr0} q2 -16 12 -18 M${x - 18} ${hy - rr0 + 5} q-10 -10 -5 -21`, w: 4});
    if (hair === 'pigtails') out.push({d: `${circ(x - rr0 - 7, hy - 4, 8)} ${circ(x + rr0 + 7, hy - 4, 8)}`, fill: PAPER, w: 4});
  });
  return out;
};

/** a head shaking: short horizontal speed lines at both sides of it (centre x, y; r just outside
 *  the head and its buns), three a side, the middle one longest */
const shakeMarks = (x: number, y: number, r: number): string =>
  [-1, 1].map((m) => [[-14, 18], [0, 26], [14, 18]].map(([dy, len]) =>
    `M${f1(x + m * r)} ${f1(y + dy)} L${f1(x + m * (r + len))} ${f1(y + dy)} `).join('')).join('');

/** musical notes floating up (from x, y), `n` of them */
const floating = (x: number, y: number, n: number, color = INK): DrawItem[] => {
  const out: DrawItem[] = [];
  for (let k = 0; k < n; k++) {
    const cx = x + k * 70 + (k % 2) * 16, cy = y - k * 46 - (k % 2) * 30;
    out.push({d: `${place(ellipse(0, 0, 13, 10), {x: cx, y: cy, rot: -22})}`, fill: color, color, w: 3});
    out.push({d: `M${cx + 12} ${cy - 3} L${cx + 12} ${cy - 56} Q${cx + 30} ${cy - 44} ${cx + 34} ${cy - 30}`, color, w: 3.5});
  }
  return out;
};

/** the clapping marks round a pair of raised hands */
const clapMarks = (x: number, y: number): DrawItem => ({d: `M${x - 40} ${y - 30} l-20 -16 M${x - 44} ${y} l-26 0 M${x + 40} ${y - 30} l20 -16 M${x + 44} ${y} l26 0`, color: AMBER, w: 5});

/* ----------------------------------- the story ----------------------------------- */

export const SPREADS = 18;

const STEPS_DRAWN: Step[] = [
  // 0 — hook + title
  {id: 'hook', spread: 0, pause: 20, hold: 40, right: [
    T('Her first song', R0, R(3), 66, INK, {mark: 'open'}), // not 'hook': plan() auto-plays that mark at frame 6
    T('had twelve notes.', R0, R(4), 66),
    ...staff(R0 + 10, R(7), 700),
    T('She got five', R0, R(11), 70, INK, {mark: 'hook2'}),
    T('of them right.', R0, R(12), 70),
    ...staff(R0 + 10, R(7), 700, {marksOnly: true, wrong: MISSED}),
  ]},
  {id: 'title', spread: 0, hold: 20, speed: 1.6, left: [
    C('Twelve', 470, R(3), 150),
    C('Notes.', 470, R(5), 150, RED),
    {d: 'M320 480 C420 500 540 498 640 474 C606 494 590 502 582 514', color: RED, w: 7, speed: 140},
    ...upright(470, 1130, 1, {sheet: true}),
    floor(160, 800, 1130),
  ]},

  // 1 — Grandma's piano; small hands, big dreams
  {id: 'piano', spread: 1, hold: 20, left: [
    T("The piano came from", L0, R(2), 58, INK, {mark: 'piano'}),
    T("Grandma's house.", L0, R(3), 58),
    ...upright(330, 1040, 0.85),
    ...her(640, 1040, {pose: 'holdHands', mood: 'grin'}),
    ...grandma(820, 1040, {flip: true}),
    floor(150, 880, 1040),
    T('Old, a little out of tune...', L0, R(15), 50),
    T('and hers now.', L0, R(16), 50, RED),
  ]},
  {id: 'piano2', spread: 1, hold: 40, right: [
    T('Her hands were small.', R0, R(2), 64, INK, {mark: 'piano2'}),
    // she stands small on the floor; her dream pops up above her: herself on a stage at a grand piano
    ...her(330, 1080, {mood: 'smile'}),
    floor(R0, 600, 1080),
    ...mk('dream', thought(200, 290, 600, headTop(1080, 1.3, true) - SPEAK_GAP - 90 - 290, 330, headTop(1080, 1.3, true) - SPEAK_GAP, [])),
    ...scaled([
      ...curtains(0, 760, 0),
      ...grandWithHer(250, 560, 'closed'),
    ], 310, 385, 0.5),
    star(370, 355, 16), star(500, 340, 22), star(630, 355, 16),
    T('Her dreams were not.', R0, R(16), 64, RED),
  ]},

  // 2 — Tuesdays with her teacher; the first recording
  {id: 'teacher', spread: 2, hold: 20, left: [
    T('Every Tuesday,', L0, R(2), 64, INK, {mark: 'teacher'}),
    T('her teacher came.', L0, R(3), 64),
    ...upright(345, 1100, 0.9, {sheet: true}),
    ...her(615, 1100, {mood: 'smile'}),
    ...teacher(800, 1100, {flip: true}),
    floor(130, 880, 1100),
  ]},
  {id: 'record', spread: 2, hold: 40, right: [
    ...mk('record', phone(500, 460, 1.6, 'rec')),
    T('"So we remember', R0 + 60, R(12), 62),
    T('where we started."', R0 + 60, R(13), 62, RED),
  ]},

  // 3 — the practice notebook; two hands that won't agree
  {id: 'notebook', spread: 3, hold: 20, left: [
    T('Fifteen minutes a day.', L0, R(2), 60, INK, {mark: 'notebook'}),
    T('One star for each.', L0, R(3), 60, RED),
    ...practiceCard(150, 380, 90, PRACTICE_LOG.slice(0, 1)),
  ]},
  {id: 'hands', spread: 3, hold: 30, right: [
    T('The right hand', R0, R(2), 58, INK, {mark: 'hands'}),
    T('knew the song.', R0, R(3), 58),
    // the piano's two staves: the right hand's (treble) all ticks, the left hand's (bass) all wrong
    T('R', R0, R(6) + 4, 54, GREEN),
    ...staff(R0 + 60, R(5) + 20, 690, {right: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]}),
    T('L', R0, R(9) + 4, 54, RED, {mark: 'hands2'}),
    ...staff(R0 + 60, R(8) + 20, 690, {bass: true, wrong: [0, 1, 3, 4, 6, 7, 9, 10]}),
    T('?!', R0 + 340, R(11), 64, RED),
    T('The left hand', R0, R(13), 58),
    T('had other plans.', R0, R(14), 58, RED),
  ]},

  // 4 — the family hears it; still, she sits down every day
  {id: 'family', spread: 4, hold: 30, left: [
    ...mk('brother', brother(250, 1100, {pose: 'despair', mood: 'worried'})),
    ...say(130, 360, 140, 250, headTop(1100, 1.15, true, true), [['Like a cat', 46], ['on the keys!', 46, RED]]),
    ...mom(700, 1100, {mood: 'smile'}),
    ...say(500, 380, 140, 700, headTop(1100, 1), [["It's lovely,", 46], ['sweetheart.', 46]]).map((it, k) => (k ? it : {...it, mark: 'mom'})),
    floor(130, 880, 1100),
    T("She knew it wasn't.", L0, R(16), 58, RED, {mark: 'mom2'}),
  ]},
  {id: 'week1', spread: 4, hold: 30, right: [
    T('Still, she sat down', R0, R(2), 60, INK, {mark: 'week1'}),
    T('every day.', R0, R(3), 60),
    ...practiceCard(R0, 330, 80, PRACTICE_LOG.slice(0, 7)),
    T('By Tuesday:', R0, R(12), 60, INK, {mark: 'better'}),
    ...staff(R0 + 10, R(14), 700, {wrong: [3, 9, 11, 6], right: [0, 1, 2, 4, 5, 7, 8, 10]}),
  ]},

  // 5 — test week
  {id: 'tests', spread: 5, flip: FAST, hold: 20, left: [
    ...mk('tests', sticky(300, 300, ['MATH', 'Monday'], {w: 300, h: 200, rot: -5, size: 48, color: RED})),
    ...sticky(640, 380, ['HISTORY', 'Wednesday'], {w: 320, h: 200, rot: 4, size: 48, color: RED}),
    ...sticky(290, 640, ['GRAMMAR', 'Friday'], {w: 320, h: 200, rot: -3, size: 48, color: RED}),
    T('The piano waited under', L0, R(15), 52, INK, {mark: 'tests2'}),
    T('a pile of textbooks.', L0, R(16), 52),
    ...upright(640, 1040, 0.7, {books: true, closed: true}),
    floor(380, 880, 1040),
  ]},
  {id: 'nostars', spread: 5, hold: 40, right: [
    ...mk('nostars', practiceCard(R0, 200, 90, PRACTICE_LOG.slice(0, 12))),
    T('Five empty days.', R0, R(12), 72, RED),
  ]},

  // 6 — "Did you practice?"; then the flu
  {id: 'lesson2', spread: 6, flip: FAST, hold: 30, left: [
    ...mk('lesson2', staff(L0 + 10, R(2), 700, {wrong: [2, 5, 7, 10]})),
    ...teacher(300, 1100, {mood: 'neutral'}),
    ...say(130, 400, 130, 300, headTop(1100, 1), [['Did you practice?', 48]]).map((it, k) => (k ? it : {...it, mark: 'lesson2b'})),
    ...her(650, 1100, {mood: 'sad'}),
    // she shakes her head: small, light grey motion strokes all round it
    {d: shakeMarks(650, 882, 96), color: '#9aa3ad', w: 3.5},
    floor(130, 880, 1100),
    T('She shook her head.', L0, R(16), 58, INK, {mark: 'lesson2c'}),
  ]},
  {id: 'flu', spread: 6, hold: 30, light: {mood: 'grey'}, right: [
    T('Then the flu.', R0, R(2), 70, INK, {mark: 'flu'}),
    ...sickBed(525, 700),
    ...door({x: 800, y: 1020, s: 0.8}),
    T('She could hear the piano.', R0, R(10), 52, INK, {mark: 'flu2'}),
    ...floating(540, 1060, 3, '#7d8a9c'),
    T('Seven more empty days.', R0, R(16), 58, RED, {mark: 'flu3'}),
  ]},

  // 7 — starting over; a voice in her head
  {id: 'back', spread: 7, flip: FAST, hold: 30, light: {mood: 'day'}, left: [
    T('Back at the piano,', L0, R(2), 60, INK, {mark: 'back'}),
    T('it felt like starting over.', L0, R(3), 56, RED),
    ...staff(L0 + 10, R(6), 700, {wrong: MISSED}),
    ...upright(360, 1100, 0.8),
    ...her(700, 1100, {mood: 'worried'}),
    floor(130, 880, 1100),
  ]},
  {id: 'compare', spread: 7, hold: 40, right: [
    ...mk('compare', stick({x: 300, y: 540, child: true, hair: 'long', skirt: true, mood: 'grin', s: 1.1, ink: 1, pose: 'holdHands', hands: 0.85})),
    star(200, 230, 30), star(410, 220, 36), star(300, 150, 26),
    T('No mistakes.', R0 + 330, R(5), 58),
    ...her(560, 1240, {mood: 'sad'}),
    ...mk('compare2', thought(300, headTop(1240, 1.3, true) - SPEAK_GAP - 90 - 220, 440, 220, 560, headTop(1240, 1.3, true) - SPEAK_GAP, [['Some people are', 40], ['born for this.', 40], ['Not you.', 46, RED]])),
  ]},

  // 8 — the recital is coming; the rehearsal
  {id: 'recital', spread: 8, flip: FAST, hold: 20, left: [
    ...mk('recital', sticky(470, 470, ['RECITAL', 'in six weeks'], {w: 480, h: 300, size: 66, rot: -3, color: RED})),
    ...floating(330, 940, 4),
    T('On a real stage.', L0, R(15), 62),
  ]},
  {id: 'rehearsal', spread: 8, hold: 30, right: [
    T('She lost her place.', R0, R(2), 58, INK, {mark: 'rehearsal'}),
    ...grandWithHer(340, 820, 'worried'),
    T('?', 210, 470, 80, RED), T('?', 300, 440, 62, RED),
    floor(150, 820, 820),
    // the audience seen from behind, as at the recital
    ...backRow(230, 930, 26, [['long', false], ['tufts', false], ['pigtails', true], ['tufts', false], ['long', false], ['tufts', true]], 104),
    ...backRow(250, 1070, 32, [['tufts', false], ['long', false], ['tufts', false], ['long', false], ['pigtails', true]], 124),
    T('hee hee', 700, 880, 40, '#7d8a9c', {mark: 'laugh'}),
  ]},

  // 9 — night: the lid comes down
  {id: 'lid', spread: 9, flip: FAST, hold: 30, light: {mood: 'night'}, left: [
    T('That night,', L0, R(2), 64, INK, {mark: 'lid'}),
    T('she closed the lid.', L0, R(3), 64),
    ...windowFrame({x: 700, y: 560, s: 0.8}), moon(700 + 52.5 * 0.8, 560 - 120 * 0.8, 0.775 * 0.8),
    ...upright(360, 1000, 0.85, {closed: true}),
    floor(130, 880, 1000),
    T('"I\'m just not good at this."', L0, R(15), 50, INK, {mark: 'quit'}),
    T('"I want to quit."', L0, R(16), 62, RED),
  ]},
  {id: 'parents', spread: 9, hold: 50, right: [
    // her bed on the left; Mom sitting on its edge by the foot, her feet on the floor; Dad in the
    // open, lit doorway on the right (the doorway taller than him, nothing overlapping)
    ...mk('parents', sickBed(390, 1000, false)),
    ...mom(570, 1030, {pose: 'atDesk', mood: 'sad'}),
    {d: 'M554 900 L550 992 M586 900 L590 992', w: 6},
    {d: `${place('M-6 -7 C-6 -16 22 -16 32 -5 C34 2 28 6 -6 6 Z', {x: 550, y: 996, s: 0.62, flip: true})} ${place('M-6 -7 C-6 -16 22 -16 32 -5 C34 2 28 6 -6 6 Z', {x: 590, y: 996, s: 0.62})}`, fill: PAPER, w: 4},
    // the open door: the lit doorway in its frame, the leaf swung in (away from us); Dad in the doorway
    {d: rr(672, 572, 196, 428, 6), fill: PAPER, w: 5},
    {d: rr(688, 588, 164, 412, 4), fill: '#fff2cf', w: 4},
    // the door opened inwards: its leaf seen inside the doorway, hinged on the left, going away from us
    {d: 'M688 588 L732 606 L732 984 L688 1000 Z', fill: '#e9dccb', w: 4.5},
    {d: 'M696 612 L724 622 L724 770 L696 770 Z M696 800 L724 800 L724 970 L696 980 Z', w: 3},
    {d: circ(720, 790, 4.5), fill: AMBER, color: '#a37416', w: 2.5},
    ...dad(790, 1000, {mood: 'sad'}),
    floor(R0, 880, 1000),
    T('Nobody said', R0, R(2), 62),
    T('"you have to."', R0, R(3), 62, RED),
  ]},

  // 10 — she tells her teacher she is done; the first recording
  {id: 'done', spread: 10, flip: FAST, hold: 20, light: {mood: 'day'}, left: [
    ...mk('done', her(620, 1100, {mood: 'sad'})),
    ...say(470, 300, 120, 620, headTop(1100, 1.3, true), [["I'm done.", 52]]),
    ...teacher(300, 1100, {pose: 'reachUp', mood: 'neutral'}),
    floor(130, 880, 1100),
    T('Her teacher didn\'t argue.', L0, R(2), 56),
    ...mk('phone', phone(214, 890, 0.45, 'none')),
  ]},
  {id: 'play1', spread: 10, hold: 30, right: [
    ...mk('play1', phone(500, 380, 1.3, 'play')),
    ...mk('play1b', staff(R0 + 10, R(10), 700)),
    ...staff(R0 + 10, R(10), 700, {marksOnly: true, wrong: MISSED}),
    T('Twelve notes. Five right.', R0, R(15), 56),
  ]},

  // 11 — "now play it for me": twelve right
  {id: 'now', spread: 11, flip: FAST, hold: 20, left: [
    ...mk('now', say(200, 560, 130, 400, headTop(640, 0.8), [['Now play it for me.', 54]])),
    // her teacher under her bubble, above the staff
    ...teacher(400, 640, {s: 0.8}),
    ...staff(L0 + 10, R(9), 700),
    T('She played...', L0, R(12), 60, INK, {mark: 'now2'}),
    ...staff(L0 + 10, R(9), 700, {marksOnly: true, right: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]}),
    C('12 / 12', 470, R(15), 130, GREEN),
  ]},
  {id: 'now3', spread: 11, hold: 50, right: [
    ...mk('now3', her(500, 1050, {pose: 'holdHands', mood: 'grin'})),
    marks(390, 760, 0.9, AMBER), marks(610, 760, 0.9, AMBER),
    floor(360, 640, 1050),
    T("She hadn't even noticed.", R0, R(2), 58),
  ]},

  // 12 — the notebook again: stars and empty days
  {id: 'notebook2', spread: 12, flip: FAST, hold: 20, left: [
    ...mk('notebook2', practiceCard(150, 150, 90, PRACTICE_LOG)),
    T('"The empty days', L0, R(12), 60, INK, {mark: 'gaps'}),
    T("didn't erase the stars.", L0, R(13), 60),
    T('Your hands kept them."', L0, R(15), 60, RED),
  ]},
  {id: 'begin', spread: 12, hold: 60, right: [
    T("She wasn't bad", R0, R(4), 66, INK, {mark: 'begin'}),
    T('at piano.', R0, R(5), 66),
    T('She was just', R0, R(8), 66),
    T('at the beginning.', R0, R(9), 66, RED),
    ...floating(R0 + 200, 1060, 5, AMBER),
  ]},

  // 13 — what each hard week taught her; a plan
  {id: 'lessons', spread: 13, flip: FAST, hold: 20, left: [
    T('Every hard week', L0, R(2), 60, INK, {mark: 'lessons'}),
    T('taught her something.', L0, R(3), 60),
    ...mk('l1', sticky(330, 450, ['Test week:', '10 min > none'], {w: 360, h: 200, rot: -4, size: 44, color: RED})),
    ...mk('l2', sticky(620, 700, ['The flu:', 'hands remember'], {w: 360, h: 200, rot: 4, size: 44, color: RED})),
    ...mk('l3', sticky(350, 960, ['Missed a note?', 'keep playing.'], {w: 380, h: 200, rot: -3, size: 44, color: RED})),
  ]},
  {id: 'plan', spread: 13, hold: 30, right: [
    ...mk('plan', alarm(310, 330, 1.6, 7, 30)),
    T('10 minutes', R0 + 300, R(4), 64),
    T('before school.', R0 + 300, R(5), 64, RED),
    ...dad(370, 1100, {pose: 'holdFamily'}),
    ...her(505, 1100, {pose: 'reachParent', mood: 'smile'}),
    floor(260, 620, 1100),
    T('Dad set the alarm with her.', R0, R(16), 52, INK, {mark: 'dad'}),
  ]},

  // 14 — the family joins in; the weeks fill with stars
  {id: 'brother2', spread: 14, flip: FAST, hold: 20, left: [
    ...mk('brother2', brother(290, 1000, {pose: 'holdHands', mood: 'grin'})),
    ...say(130, 380, 150, 290, headTop(1000, 1.15, true, true), [['Play my', 48], ['favorite!', 48, RED]]),
    floor(130, 500, 1000),
    ...mk('grandma', phone(720, 600, 0.9, 'heart')),
    T('Sundays:', 580, R(11), 52),
    T('for Grandma.', 580, R(12), 52),
  ]},
  {id: 'weeks', spread: 14, hold: 40, right: [
    ...mk('weeks', practiceCard(120, 240, 82, 'sssssss'.repeat(4), {rows: 4, rowLabels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'], speed: 420})),
  ]},

  // 15 — the recital
  {id: 'stage', spread: 15, flip: FAST, hold: 20, light: {mood: 'lamp'}, left: [
    ...mk('stage', curtains(122, 878, 120)),
    ...backRow(200, 800, 26, [['tufts', false], ['long', false], ['tufts', false], ['long', false], ['pigtails', true], ['tufts', false]], 104),
    ...mk('front', backRow(220, 930, 32, [['long', false], ['tufts', false], ['tufts', true], ['long', false], ['tufts', false]], 120)),
    T('A hundred chairs.', L0, R(15), 56),
    ...teacher(812, 900, {s: 0.7, flip: true}),
  ]},
  {id: 'breath', spread: 15, hold: 30, right: [
    ...mk('breath', grandWithHer(300, 760, 'closed')),
    floor(120, 780, 760),
    ...floating(620, 380, 3),
    T('One wrong note.', R0, R(13), 62, INK, {mark: 'miss'}),
    // the cross centred on the line's letters (their middle sits about a third of the size up)
    {d: `M${R0 + 470} ${R(13) - 40} l36 36 M${R0 + 506} ${R(13) - 40} l-36 36`, color: RED, w: 7},
    T('She kept playing.', R0, R(15), 66, RED, {mark: 'miss2'}),
  ]},

  // 16 — the last note; the applause; record again
  {id: 'last', spread: 16, flip: FAST, hold: 30, left: [
    ...mk('last', floating(200, 560, 6, AMBER)),
    T('The last note', L0, R(2), 64),
    T('rang out.', L0, R(3), 64),
    ...mk('clap', brother(470, 1100, {pose: 'hug', mood: 'grin'})),
    clapMarks(470, 900),
    ...mom(260, 1100, {pose: 'cheer', mood: 'grin'}),
    ...dad(700, 1100, {pose: 'cheer', mood: 'grin'}),
    floor(130, 880, 1100),
  ]},
  {id: 'record2', spread: 16, hold: 40, right: [
    ...mk('record2', teacher(330, 1000, {pose: 'reachUp', mood: 'smile'})),
    ...phone(244, 790, 0.5, 'play'), // the whole performance recorded: the saved clip, ready to play
    floor(220, 460, 1000),
    T('"So we remember', R0 + 310, R(5), 54),
    T('where we are."', R0 + 310, R(6), 54, RED),
  ]},

  // 17 — not perfect, hers; to you
  {id: 'perfect', spread: 17, flip: FAST, hold: 20, light: {mood: 'day'}, left: [
    T("It wasn't perfect.", L0, R(3), 76, INK, {mark: 'perfect'}),
    C('It was hers.', 470, R(6), 110, RED, {mark: 'hers'}),
    ...her(470, 1120, {pose: 'holdHands', mood: 'grin'}),
    star(330, 640, 34), star(610, 620, 40),
    floor(200, 760, 1120),
  ]},
  {id: 'you', spread: 17, hold: 60, right: [
    T("If you're just starting,", R0, R(2), 58, INK, {mark: 'you'}),
    T('and it sounds nothing', R0, R(3), 58),
    T('like you hoped...', R0, R(4), 58),
    ...staff(R0 + 10, R(7), 700, {wrong: [0, 2, 3]}),
    T('Every beautiful song', R0, R(12), 62, INK, {mark: 'you2'}),
    T('starts with', R0, R(13), 62),
    T('wrong notes.', R0, R(14), 66, RED),
  ]},
];

/** Drawing speed per step, fitted to the narration (scripts: the pencil finishes each line's drawing
 *  at most about a second after the narrator finishes the line; with Kokoro af_heart timings). */
const PACE: Record<string, number> = {
  hook: 6,
  piano: 2.03,
  piano2: 3.01,
  teacher: 4.2,
  hands: 3.01,
  family: 1.13,
  week1: 2.17,
  tests: 1.62,
  nostars: 1.48,
  lesson2: 1.82,
  flu: 1.19,
  back: 3.89,
  compare: 1.11,
  rehearsal: 2.37,
  lid: 2.03,
  parents: 1.6,
  done: 1.95,
  play1: 1.36,
  now: 2.6,
  now3: 1.57,
  notebook2: 1.22,
  plan: 1.59,
  weeks: 2.12,
  stage: 1.42,
  breath: 1.98,
  last: 2.81,
  perfect: 1.88,
  you: 1.64,
};
export const STEPS: Step[] = STEPS_DRAWN.map((s) => (PACE[s.id] ? {...s, speed: PACE[s.id]} : s));

/* ----------------------------------- Shorts / Reels ----------------------------------- */

/** The vertical cut (under 3 minutes): the hook, the dream, the first recording, test week and the
 *  flu (test week is left out), the rehearsal and the night she quits, the recording played back and twelve right, the
 *  recital, and the ending. Whole steps only, so every narrated line keeps its drawing. */
const SHORT_IDS = [
  'hook', 'title', 'piano2', 'record', 'flu', 'rehearsal', 'lid', 'parents',
  'done', 'play1', 'now', 'now3', 'begin', 'stage', 'breath', 'last', 'record2', 'perfect', 'you',
];
const shortSpreads = [...new Set(STEPS.filter((s) => SHORT_IDS.includes(s.id)).map((s) => s.spread))];
export const SHORT_SPREADS = shortSpreads.length;
// feed pacing: the narration still leads (the pencil waits for it), the silent reading holds are
// short, the pencil draws a little faster and the pages turn quicker
export const SHORT_STEPS: Step[] = STEPS.filter((s) => SHORT_IDS.includes(s.id)).map((s) => ({
  ...s,
  spread: shortSpreads.indexOf(s.spread),
  hold: Math.min(s.hold ?? 45, s.id === 'you' ? 20 : 4),
  speed: (s.speed ?? 1) * 2,
  flip: Math.min(s.flip ?? 34, 16),
  pause: Math.min(s.pause ?? 6, 8),
}));
