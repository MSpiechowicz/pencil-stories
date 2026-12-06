// "Still Me": a young mother whose whole life, and every conversation, turns around her baby. She
// feels she has lost herself; at three in the morning she finds an old page at the back of her
// notebook ("Things I love"), says it out loud ("I love him. But I miss me."), gets Saturday
// mornings, and a second list, hers, grows next to the feeding times. At the end she writes him into
// her list too, right next to the rain.
//
// The film is her notebook: feeding times crowd out her own handwriting (spread 3), the old page at
// the back is in her quick, happy blue ink from before (spread 8), and the blue comes back as her
// own list grows (spreads 11 and 14).
//
// Each page has its own coordinates: x 0..1000, y 0..1300 (see src/book), content x 120..880 on both
// pages, handwriting on the ruled lines R(k), never below R(16). Step ids are the narration lines'.
import type {DrawItem} from '../../pencil/draw';
import {INK, PAPER, RED, check, clock, cloud as cloudPath, door, heart, sun, windowFrame} from '../../pencil/art';
import {circ} from '../../pencil/geo';
import {headTop, wordsOver} from '../../pencil/bubbles';
import {baby, babyInArms, friend, husband, mother, motherHead} from '../../pencil/people';
import {kitchenTable, mirror} from '../../pencil/furniture';
import {placeObject} from '../../pencil/library';
import {loop, openNovel, teacup} from '../../pencil/objects';
import type {Step} from '../../book/timeline';
import {clearOfWriting} from '../../book/contentArea';

/** Mark the first of a group of items: the narration line with this mark starts there. */
const mk = (mark: string, items: DrawItem[]): DrawItem[] => items.map((it, k) => (k ? it : {...it, mark}));
/** baseline of ruled line k */
const R = (k: number) => 84 + 72 * k;
const T = (text: string, x: number, y: number, size = 60, color = INK, extra: Partial<DrawItem> = {}): DrawItem => ({text, x, y, size, color, ...extra});
const C = (text: string, x: number, y: number, size = 60, color = INK, extra: Partial<DrawItem> = {}): DrawItem => T(text, x, y, size, color, {center: true, ...extra});
const X0 = 120; // text start on both pages (content area x 120..880)
/** her handwriting from before: quick, happy, blue ink */
const BLUE = '#2f5d8a';
/** her old self, faded */
const GREY = '#9aa0a8';
/** a cloud (art.ts outline) filled with paper */
const cloud = (cx: number, cy: number, w: number, h: number): DrawItem[] => [{d: cloudPath(cx, cy, w, h), fill: PAPER, w: 4.5}];
/** a drawing paled towards the paper by t (0..1): every colour (lines, fills, buttons, hair, the tie)
 *  mixed with the paper, still solid (see-through would show the lines under each other) */
const mixHex = (c: string, t: number, to = PAPER): string => {
  const h = (x: string) => (x.length === 4 ? x.slice(1).split('').map((d) => d + d).join('') : x.slice(1, 7));
  if (!/^#[0-9a-f]{3,6}$/i.test(c)) return c;
  const a = h(c), b = h(to);
  return '#' + [0, 2, 4].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
};
const pale = (items: DrawItem[], t: number): DrawItem[] =>
  items.map((i) => ({...i, color: mixHex(i.color ?? INK, t), ...(i.fill ? {fill: mixHex(i.fill, t)} : {})}));
/** a small drawing's lines thinned in proportion with it (every stroke alike) */
const thin = (items: DrawItem[], k: number): DrawItem[] => items.map((i) => (i.w ? {...i, w: i.w * k} : i));
const floor = (x0: number, x1: number, y: number): DrawItem => ({d: `M${x0} ${y} L${x1} ${y}`, w: 5.5, speed: 160});
/** a few short strokes round a point: noise, laughter, a baby's cry */
const burst = (x: number, y: number, dir = 1, color = INK): DrawItem =>
  ({d: `M${x} ${y - 40} L${x + dir * 44} ${y - 70} M${x + dir * 12} ${y} L${x + dir * 62} ${y - 4} M${x} ${y + 40} L${x + dir * 44} ${y + 66}`, w: 4.5, color});
/** a small rain cloud icon centred on (x, y): a cloud with three neat drops under it */
const rainIcon = (x: number, y: number): DrawItem[] => {
  const drop = (dx: number, dy: number) => { const a = x + dx, b = y + dy; return `M${a} ${b - 10} C${a + 6} ${b - 2} ${a + 7} ${b + 6} ${a} ${b + 8} C${a - 7} ${b + 6} ${a - 6} ${b - 2} ${a} ${b - 10} Z`; };
  return [...cloud(x, y - 14, 110, 46), {d: `${drop(-30, 28)} ${drop(0, 36)} ${drop(30, 28)}`, fill: BLUE, color: BLUE, w: 2}];
};
/** two quavers, a tune in the air */
const notes = (x: number, y: number, s = 1, color = INK): DrawItem[] => [
  {d: `M${x} ${y} L${x} ${y - 60 * s} L${x + 40 * s} ${y - 72 * s} L${x + 40 * s} ${y - 12 * s}`, w: 4.5, color},
  {d: `${circ(x - 9 * s, y, 10 * s)} ${circ(x + 31 * s, y - 12 * s, 10 * s)}`, fill: color, w: 3, color},
];
/** one rain drop (a small teardrop) centred on (x, y) */
export const raindrop = (x: number, y: number) =>
  `M${x} ${y - 10} C${x + 6} ${y - 2} ${x + 7} ${y + 6} ${x} ${y + 8} C${x - 7} ${y + 6} ${x - 6} ${y - 2} ${x} ${y - 10} Z `;
/** drops drawn like the film's rain (a path of raindrops) */
export const drops = (d: string, color = BLUE): DrawItem => ({d, w: 2, color, fill: color, opacity: 0.85, speed: 200});
/** rain falling from a cloud: rows of small drops, like the list's rain icon */
export const rain = (x0: number, x1: number, y0: number, y1: number, color = BLUE): DrawItem => {
  let d = '';
  for (let x = x0, k = 0; x < x1; x += 46, k++) {
    const y = y0 + (k % 3) * 34;
    for (let yy = y; yy < y1; yy += 110) d += raindrop(x, yy);
  }
  return drops(d, color);
};
/** a wavy red underline under a heading */
const wave = (x0: number, x1: number, y: number, color = RED): DrawItem => {
  let d = `M${x0} ${y}`;
  for (let x = x0; x < x1; x += 40) d += ` q10 -8 20 0 q10 8 20 0`;
  return {d, w: 4, color};
};

/* ----------------------------------- the people ----------------------------------- */

type O = Parameters<typeof mother>[2];
/** her and someone else at the kitchen table (the floor at g), cups in front of them */
const twoAtTable = (cx: number, g: number, her: O = {}, them: O = {}): DrawItem[] => kitchenTable({
  x0: cx - 300, x1: cx + 300, g,
  sitters: [
    {x: cx - 140, draw: (x, y) => mother(x, y, {pose: 'atTable', ...her})},
    {x: cx + 140, draw: (x, y) => friend(x, y, {pose: 'atTable', ...them})},
  ],
  onTable: (top) => [...teacup(cx - 60, top, 0.34), ...teacup(cx + 60, top, 0.34)],
});
/** the top of a head (for words over it); her bun stands higher than the other heads */
const over = (g: number, s = 1) => headTop(g, s, false, true);
/** the same for someone seated at twoAtTable (the table's floor at g): kitchenTable draws a seated
 *  stick 28 below the floor line (its hip on the seat), so the head is that much lower than standing */
const overSeated = (g: number, bun: boolean) => headTop(g + 28, 1, false, bun);
/** the husband's side-parted hair stands 14 over his head */
const overHusband = (g: number) => headTop(g, 1) - 14;

/* ----------------------------------- the feeding log ----------------------------------- */

/** her nights in the notebook: time, side, minutes; tired handwriting, each row a little crooked */
const LOG: [string, string, string][] = [
  ['2:10', 'L', '20 min'], ['3:40', 'R', '15 min'], ['5:15', 'L', '25 min'], ['6:50', 'R', '...asleep'],
  ['7:05', 'awake again', ''], ['8:30', 'L', '20 min'], ['10:10', 'R', '10 min'], ['11:45', 'L', '30 min'],
  ['1:20', 'R', '15 min'], ['3:00', 'L', '20 min'], ['4:35', 'R', '...'], ['6:10', 'L', '25 min'],
];
/** one row of the log, written on ruled line k: time, side, minutes in three straight columns */
const logRow = (k: number, row: [string, string, string], line: number, color = INK, size = 46, mark?: string): DrawItem[] => [
  T(row[0], X0, R(line), size, color, mark ? {mark} : {}),
  T(row[1], 330, R(line), size, color),
  ...(row[2] ? [T(row[2], 520, R(line), size, color)] : []),
];

/* ----------------------------------- the story ----------------------------------- */

export const SPREADS = 15;

const STEPS_DRAWN: Step[] = [
  // 0 — the hook: asked how she was, she told them how the baby slept; the title
  {id: 'hook', spread: 0, pause: 20, hold: 30, right: [
    T('When people asked', X0, R(2), 62, INK, {mark: 'open'}), // not 'hook': plan() auto-plays that mark at frame 6
    T('how she was, she told', X0, R(3), 62),
    T('them how the baby slept.', X0, R(4), 62),
    ...babyInArms(330, 1060, {mood: 'smile'}),
    ...friend(690, 1060, {flip: true, mood: 'neutral'}),
    ...wordsOver(330, over(1060), [['He slept', 44], ['three hours!', 44, RED]], {x1: 560}),
    floor(140, 860, 1060),
  ]},
  {id: 'hook2', spread: 0, hold: 40, right: [
    T("She hadn't said a word", X0, R(15), 60, RED, {mark: 'hook2'}),
    T('about herself in months.', X0, R(16), 60, RED),
  ]},
  {id: 'title', spread: 0, hold: 20, speed: 1.6, left: [
    C('Still', 470, R(5), 160),
    C('me.', 470, R(7), 140, RED),
    heart(470, 900, 2.4, RED),
  ]},

  // 1 — before: her notebook full of her; she laughed the loudest
  {id: 'before', spread: 1, hold: 10, left: [
    T('Before, her notebook', X0, R(2), 62, INK, {mark: 'before'}),
    T('was full of her.', X0, R(3), 62),
  ]},
  // drawings from the library (src/pencil/library.ts), each standing on 780, its caption a line below;
  // one step each, so the narrator names each thing while it is drawn
  {id: 'before2', spread: 1, hold: 6, left: [
    ...mk('before2', placeObject('book-pile', 250, 780, 0.8)),
    T('books', 250, R(11), 44, BLUE, {center: true}),
  ]},
  {id: 'before3', spread: 1, hold: 6, left: [
    ...mk('before3', placeObject('bridge', 520, 780, 0.5)),
    T('places', 520, R(11), 44, BLUE, {center: true}),
  ]},
  {id: 'before4', spread: 1, hold: 30, left: [
    ...mk('before4', sun(800, 520, 24)),
    ...mother(780, 780, {pose: 'run', s: 0.5, mood: 'grin'}),
    T('a run', 780, R(11), 44, BLUE, {center: true}),
    T('A run every morning, before', X0, R(15), 52, INK),
    T('the city woke up.', X0, R(16), 52),
  ]},
  {id: 'laugh', spread: 1, hold: 40, right: [
    T('Her friends said she laughed', X0, R(2), 52, INK, {mark: 'laugh'}),
    T('louder than anyone', X0, R(3), 52),
    T('at the table.', X0, R(4), 52),
    ...twoAtTable(500, 1060, {mood: 'grin'}, {mood: 'smile'}),
    // her laugh, right by her head (she sits at x 360, her head's centre at 1060 - 281)
    burst(296, 780, -1, RED), T('ha ha!', 150, 690, 48, RED),
  ]},

  // 2 — then he came; she loved him more than she knew a person could love
  {id: 'came', spread: 2, hold: 20, left: [
    C('Then he came.', 500, R(3), 84, INK, {mark: 'came'}),
    ...baby(470, 720, {s: 3, awake: true}),
    burst(740, 700, 1),
  ]},
  {id: 'came2', spread: 2, hold: 20, left: [
    T('Small, warm, and louder', X0, R(15), 60, INK, {mark: 'came2'}),
    T('than all of it.', X0, R(16), 60, RED),
  ]},
  {id: 'love', spread: 2, hold: 40, right: [
    T('She loved him more than she', X0, R(2), 52, INK, {mark: 'love'}),
    T('knew a person could love.', X0, R(3), 52, RED),
    ...babyInArms(500, 1080, {mood: 'smile', s: 1.15}),
    heart(300, 560, 1.2, RED), heart(700, 520, 1.5, RED), heart(760, 680, 0.9, RED),
  ]},

  // 3 — the nights; the notebook fills with feeding times
  {id: 'nights', spread: 3, hold: 10, left: [
    T('And the nights stopped', X0, R(2), 62, INK, {mark: 'nights'}),
    T('being nights.', X0, R(3), 62),
    // the night window from the library: the moon in its upper right pane
    ...placeObject('night-window', 690, 780, 1.1),
    ...babyInArms(340, 1040, {mood: 'closed'}),
    {d: 'M220 1060 Q340 1080 460 1060', w: 4, opacity: 0.6},
  ]},
  {id: 'times', spread: 3, hold: 20, left: [
    T('2:10 · 3:40 · 5:15', X0, R(15), 66, RED, {mark: 'times'}),
  ]},
  {id: 'log', spread: 3, hold: 10, speed: 1.4, right: [
    ...logRow(0, LOG[0], 1, INK, 46, 'log'), ...logRow(1, LOG[1], 2), ...logRow(2, LOG[2], 3),
  ]},
  {id: 'sides', spread: 3, hold: 40, speed: 1.6, right: [
    ...logRow(3, LOG[3], 4, INK, 46, 'sides'),
    ...LOG.slice(4).flatMap((row, k) => logRow(k + 4, row, k + 5, INK, 46)),
    ...logRow(12, ['1:40', 'L', '...'], 13), ...logRow(13, ['2:30', 'R', '...'], 14),
    T('awake', X0, R(15), 46, RED), T('awake', 330, R(15), 46, RED), T('awake', 520, R(15), 46, RED),
  ]},

  // 4 — the days ran together; cold coffee; the same four walls; page twelve
  {id: 'blur', spread: 4, hold: 10, left: [
    T('The days ran together.', X0, R(2), 62, INK, {mark: 'blur'}),
    ...loop(500, 640, 180),
    ...baby(500, 640, {s: 0.9}),
  ]},
  {id: 'coffee', spread: 4, hold: 30, left: [
    ...mk('coffee', teacup(300, 1080, 1.1, {empty: false})),
    T('Coffee, made hot,', 470, R(12), 56, INK),
    T('drunk cold.', 470, R(13), 56, RED),
  ]},
  {id: 'same', spread: 4, hold: 10, right: [
    T('The same shirt. The same', X0, R(2), 56, INK, {mark: 'same'}),
    T('rocking. The same four walls.', X0, R(3), 52),
    {d: 'M170 420 L830 420 L830 1060 L170 1060 Z', w: 6, speed: 160},
    ...babyInArms(420, 1060, {mood: 'neutral', s: 0.95}),
    {d: 'M300 1080 Q420 1096 540 1080', w: 4, opacity: 0.6},
  ]},
  {id: 'book', spread: 4, hold: 40, right: [
    // the nightstand well inside the four walls (they run 170..830), the book open on it
    ...mk('book', [{d: 'M630 940 L770 940 L770 956 L630 956 Z', fill: '#e6d3b3', w: 5},
      {d: 'M642 956 L758 956 L758 1060 L642 1060 Z M642 1006 L758 1006 M692 980 L708 980 M692 1030 L708 1030', fill: '#e6d3b3', w: 4.5},
      ...openNovel(700, 940, 120)]),
    T('The book on the nightstand', X0, R(15), 54, INK),
    T('stayed open at page twelve.', X0, R(16), 54),
  ]},

  // 5 — a friend came over: a new job, Lisbon; her turn: naps, rashes, diapers
  {id: 'friend', spread: 5, hold: 30, left: [
    T('One afternoon,', X0, R(2), 62, INK, {mark: 'friend'}),
    T('a friend came over.', X0, R(3), 62),
    ...twoAtTable(500, 1080, {mood: 'smile'}, {mood: 'grin'}),
    ...mk('lisbon', wordsOver(640, overSeated(1080, false), [['A new job!', 46], ['Lisbon!', 46, RED]], {x0: 420})),
  ]},
  {id: 'turn', spread: 5, hold: 20, right: [
    T('And when it was her turn...', X0, R(2), 54, INK, {mark: 'turn'}),
    T('she talked about naps.', X0, R(3), 54, RED),
    ...mother(310, 1060, {mood: 'grin'}),
    ...friend(700, 1060, {flip: true, mood: 'neutral'}),
    floor(140, 860, 1060),
    ...mk('naps', wordsOver(310, over(1060), [['Naps, rashes,', 44], ['diapers...', 44, RED]], {x1: 560})),
  ]},
  {id: 'drift', spread: 5, hold: 40, right: [
    ...mk('drift', windowFrame({x: 790, y: 540, s: 0.7})),
    T("She saw her friend's eyes", X0, R(15), 54, INK),
    T('drift to the window.', X0, R(16), 54),
  ]},

  // 6 — after the door closed: nothing of hers to say; the mirror
  {id: 'after', spread: 6, hold: 10, left: [
    T('After the door closed, she', X0, R(2), 56, INK, {mark: 'after'}),
    T('tried to think of something', X0, R(3), 56),
    T('else to say.', X0, R(4), 56),
    ...door({x: 260, y: 1060, s: 1.1}),
    ...mother(580, 1060, {mood: 'worried'}),
    ...wordsOver(580, over(1060), [['...', 70]], {thought: true, x0: 400}),
    floor(140, 860, 1060),
  ]},
  {id: 'hers', spread: 6, hold: 10, left: [
    T('Anything that was hers.', X0, R(15), 58, INK, {mark: 'hers'}),
  ]},
  {id: 'nothing', spread: 6, hold: 30, left: [
    T('There was nothing.', X0, R(16), 60, RED, {mark: 'nothing'}),
  ]},
  {id: 'mirror', spread: 6, hold: 20, light: {mood: 'night'}, right: [
    T('That night, the mirror showed', X0, R(2), 52, INK, {mark: 'mirror'}),
    T("a woman she didn't know.", X0, R(3), 52),
    ...mirror(500, 740, 220, 270, motherHead(500, 760, 110, {mood: 'sad'})),
  ]},
  {id: 'mirror2', spread: 6, hold: 40, right: [
    T('Tired eyes.', X0, R(14), 56, INK, {mark: 'mirror2'}),
    T('Hair unwashed for three days.', X0, R(15), 56),
    T("Somebody's mom.", X0, R(16), 60, RED),
  ]},

  // 7 — the voice in her head; she felt herself getting smaller
  {id: 'voice', spread: 7, hold: 10, left: [
    T('And a voice in her head said:', X0, R(2), 52, INK, {mark: 'voice'}),
    ...motherHead(500, 620, 140, {mood: 'crushed'}),
  ]},
  {id: 'voice2', spread: 7, hold: 40, left: [
    C('You have a healthy baby.', 500, R(12), 58, INK, {mark: 'voice2'}),
    C('What else could you want?', 500, R(14), 62, RED),
  ]},
  {id: 'silent', spread: 7, hold: 10, right: [
    T('So she said nothing', X0, R(2), 62, INK, {mark: 'silent'}),
    T('to anyone.', X0, R(3), 62),
  ]},
  {id: 'smaller', spread: 7, hold: 50, speed: 1.3, right: [
    ...mk('smaller', mother(220, 1040, {mood: 'sad', s: 1})),
    ...thin(mother(450, 1040, {mood: 'sad', s: 0.75}), 0.85),
    ...thin(pale(mother(630, 1040, {mood: 'sad', s: 0.52}), 0.3), 0.65),
    ...thin(pale(mother(770, 1040, {mood: 'sad', s: 0.32}), 0.5), 0.5),
    floor(140, 860, 1040),
    T('She just felt herself...', X0, R(15), 58, INK),
    T('getting smaller.', X0, R(16), 60, RED),
  ]},

  // 8 — three a.m.: the back of the notebook; an old page, "Things I love"
  {id: 'back', spread: 8, flipThrough: {sheets: 10, perSheet: 2, frames: 50}, pause: 14, hold: 10, left: [
    T('One night at three, feeding', X0, R(2), 54, INK, {mark: 'back'}),
    T('him in the dark, she turned', X0, R(3), 54),
    T('to the back of the notebook.', X0, R(4), 54),
    ...clock(760, 620, 1.1, 3, 0),
    ...babyInArms(400, 1020, {mood: 'neutral'}),
  ]},
  {id: 'oldpage', spread: 8, hold: 10, right: [
    T('May, two summers ago', 410, R(1), 40, BLUE, {mark: 'oldpage'}),
    ...sun(810, R(1) - 14, 18),
  ]},
  {id: 'list', spread: 8, hold: 10, right: [
    T('Things I love', X0, R(3), 80, BLUE, {mark: 'list'}),
    wave(X0, 640, R(3) + 22),
  ]},
  {id: 'items', spread: 8, hold: 20, speed: 1.3, right: [
    T('~ running in the rain', X0, R(5), 54, BLUE, {mark: 'items'}),
    // the three little pictures in one column (x 760), each centred on its line's writing
    ...rainIcon(760, R(5) - 24),
    T('~ bad karaoke', X0, R(7), 54, BLUE), ...notes(746, R(7) + 2, 0.7, BLUE),
    T('~ the smell of new books', X0, R(9), 54, BLUE),
    T('~ Sunday markets', X0, R(11), 54, BLUE),
    T('~ laughing too loud', X0, R(13), 54, BLUE), heart(760, R(13) - 32, 0.8, RED),
  ]},
  {id: 'forgot', spread: 8, hold: 10, left: [
    T("She'd forgotten she wrote it.", X0, R(14), 54, INK, {mark: 'forgot'}),
  ]},
  {id: 'forgot2', spread: 8, hold: 50, left: [
    T("She'd almost forgotten", X0, R(15), 58, INK, {mark: 'forgot2'}),
    T('she was that woman.', X0, R(16), 58, RED),
  ]},

  // 9 — morning: "I love him. But I miss me."; Saturday mornings are hers
  {id: 'said', spread: 9, hold: 40, light: {mood: 'dawn'}, ambient: {window: {strength: 0, rain: 0}}, left: [
    T('In the morning,', X0, R(2), 62, INK, {mark: 'said'}),
    T('she said it out loud.', X0, R(3), 62),
    ...mother(330, 1060, {mood: 'worried'}),
    ...husband(690, 1060, {flip: true, mood: 'neutral'}),
    floor(140, 860, 1060),
    ...mk('miss', wordsOver(330, over(1060), [['I love him.', 46], ['But I miss me.', 46, RED]], {x1: 600})),
  ]},
  {id: 'wrong', spread: 9, hold: 40, right: [
    T("He didn't tell her", X0, R(2), 62, INK, {mark: 'wrong'}),
    T('she was wrong.', X0, R(3), 62),
    ...babyInArms(360, 1060, {who: husband, mood: 'smile'}),
    ...mother(700, 1060, {flip: true, mood: 'smile'}),
    floor(140, 860, 1060),
    ...mk('saturday', wordsOver(360, overHusband(1060), [["I'll take the baby.", 44], ['Saturday mornings', 44], ['are yours.', 44, RED]], {x1: 640})),
  ]},

  // 10 — the first Saturday: an hour; she walked; she ran, badly; page thirteen; a hot coffee
  {id: 'hour', spread: 10, hold: 10, light: {mood: 'day'}, left: [
    T('The first Saturday, she', X0, R(2), 60, INK, {mark: 'hour'}),
    T("didn't know what to do", X0, R(3), 60),
    T('with an hour.', X0, R(4), 60),
    ...clock(300, 640, 1.2, 9, 0),
  ]},
  {id: 'walked', spread: 10, hold: 30, left: [
    ...mk('walked', mother(620, 1040, {pose: 'walk', mood: 'closed'})),
    ...notes(740, 760, 0.8), ...notes(800, 680, 0.6),
    floor(160, 860, 1040),
    T('She walked. Just walked,', X0, R(15), 54, INK),
    T('with music only she could hear.', X0, R(16), 50),
  ]},
  {id: 'ran', spread: 10, hold: 10, right: [
    T('The next week, she ran.', X0, R(2), 60, INK, {mark: 'ran'}),
    T('Badly.', X0, R(3), 62, RED),
    ...mother(300, 900, {pose: 'run', mood: 'worried', s: 0.85}),
    {d: 'M380 640 q6 14 0 20 q-6 -6 0 -20 Z M410 680 q6 14 0 20 q-6 -6 0 -20 Z', fill: '#bcd6ea', w: 3},
    {d: 'M120 900 L520 900', w: 5},
  ]},
  {id: 'page13', spread: 10, hold: 10, right: [
    // a small table: the book open on it, page thirteen
    ...mk('page13', [{d: 'M560 900 L880 900 L880 916 L560 916 Z M590 916 L596 990 M850 916 L844 990', fill: '#e6d3b3', w: 5}, ...openNovel(650, 900, 130)]),
    T('She read page thirteen.', X0, R(13), 54, INK),
  ]},
  {id: 'hot', spread: 10, hold: 40, right: [
    ...mk('hot', teacup(790, 900, 0.45, {steam: true})),
    T('And she drank a whole coffee...', X0, R(15), 50, INK),
    T('while it was still hot.', X0, R(16), 54, RED),
    // ticked off right after its line, not in the steam
    check(600, R(16) - 22, 1.1, RED),
  ]},

  // 11 — a second list next to the feeding times: hers
  {id: 'second', spread: 11, hold: 10, speed: 1.3, left: [
    T('In the notebook, next to the', X0, R(2), 54, INK, {mark: 'second'}),
    T('feeding times, a second', X0, R(3), 54),
    T('list began.', X0, R(4), 54),
    ...LOG.slice(0, 8).flatMap((row, k) => logRow(k, row, k + 7, GREY, 42)),
  ]},
  {id: 'hers2', spread: 11, hold: 10, right: [
    T('Hers.', X0, R(2), 90, BLUE, {mark: 'hers2'}),
    wave(X0, 340, R(2) + 24),
  ]},
  {id: 'items2', spread: 11, hold: 40, right: [
    ...mk('items2', [check(X0 + 22, R(5) - 18, 1, RED)]), T('ran to the park', X0 + 62, R(5), 54, BLUE),
    check(X0 + 22, R(7) - 18, 1, RED), T('called an old friend', X0 + 62, R(7), 54, BLUE),
    check(X0 + 22, R(9) - 18, 1, RED), T('laughed, too loud,', X0 + 62, R(9), 54, BLUE),
    T('at nothing', X0 + 62, R(10), 54, BLUE),
    ...mother(680, 1160, {mood: 'grin', s: 0.7, pose: 'cheer'}),
  ]},

  // 12 — not her old self; the new one; the girl who loved the rain
  {id: 'notquite', spread: 12, hold: 10, left: [
    T("She didn't get her old self", X0, R(2), 56, INK, {mark: 'notquite'}),
    T('back. Not quite.', X0, R(3), 56),
    // her old self: the same drawing in paler, solid colours
    ...pale(mother(300, 1000, {mood: 'smile'}), 0.62),
    ...babyInArms(640, 1000, {mood: 'smile'}),
    floor(140, 860, 1000),
  ]},
  {id: 'patient', spread: 12, hold: 30, left: [
    T('The new one was more patient.', X0, R(14), 52, INK, {mark: 'patient'}),
    T('Braver at three in the morning.', X0, R(15), 52, RED),
  ]},
  {id: 'sing', spread: 12, hold: 10, right: [
    T('She could sing a whole song', X0, R(2), 54, INK, {mark: 'sing'}),
    T('with one hand free.', X0, R(3), 54),
    ...babyInArms(300, 980, {mood: 'grin'}),
    ...notes(160, 600, 0.8), ...notes(440, 560, 0.7),
  ]},
  {id: 'rain', spread: 12, hold: 40, right: [
    ...mk('rain', cloud(690, 520, 200, 90)),
    rain(600, 800, 590, 900),
    ...mother(690, 980, {pose: 'cheer', mood: 'grin', s: 0.7}),
    floor(140, 860, 980),
    T('But underneath... the girl who', X0, R(15), 50, INK),
    T('loved the rain was still there.', X0, R(16), 50, RED),
  ]},

  // 13 — the friend again: Lisbon first, then her first run, a little about the baby
  {id: 'back2', spread: 13, hold: 10, left: [
    T('When her friend came back,', X0, R(2), 58, INK, {mark: 'back2'}),
    T('she asked about Lisbon.', X0, R(3), 58),
    ...twoAtTable(500, 1080, {mood: 'smile'}, {mood: 'grin'}),
    ...wordsOver(360, overSeated(1080, true), [['How was', 44], ['Lisbon?', 44, RED]], {x1: 560}),
  ]},
  {id: 'run', spread: 13, hold: 10, right: [
    T('Then she told her about', X0, R(2), 60, INK, {mark: 'run'}),
    T('her first run in years.', X0, R(3), 60),
    ...mother(320, 1000, {mood: 'grin', pose: 'handOnHip'}),
    ...friend(690, 1000, {flip: true, mood: 'grin'}),
    floor(140, 860, 1000),
    ...wordsOver(320, over(1000), [['I ran!', 56, RED]], {x1: 540}),
  ]},
  {id: 'between', spread: 13, hold: 40, right: [
    T('And somewhere in between...', X0, R(14), 54, INK, {mark: 'between'}),
    T('a little about the baby.', X0, R(15), 54),
    ...baby(760, R(15) - 30, {s: 0.6}),
  ]},

  // 14 — him at the top of her list; still in there; one small page at a time
  {id: 'him', spread: 14, hold: 20, left: [
    T('Things I love', X0, R(2), 72, BLUE),
    wave(X0, 600, R(2) + 22),
    T('~ running in the rain', X0, R(5), 54, BLUE),
    ...mk('him', [heart(640, R(5) - 36, 1, RED)]), T('him', 680, R(5), 64, RED),
    T('~ bad karaoke', X0, R(7), 54, BLUE),
    T('~ the smell of new books', X0, R(9), 54, BLUE),
    T('~ Saturday mornings', X0, R(11), 54, INK),
    T('~ a hot coffee', X0, R(13), 54, INK),
    T('~ page thirteen', X0, R(15), 54, INK),
  ]},
  {id: 'world', spread: 14, hold: 20, right: [
    C("Being someone's", 500, R(3), 70, INK, {mark: 'world'}),
    C('whole world...', 500, R(4), 70),
    C("doesn't mean you have", 500, R(6), 60),
    C('to lose your own.', 500, R(7), 60, RED),
  ]},
  {id: 'still', spread: 14, hold: 20, right: [
    C("You're still in there.", 500, R(10), 66, INK, {mark: 'still'}),
  ]},
  {id: 'find', spread: 14, hold: 60, right: [
    C('Find yourself again.', 500, R(13), 74, RED, {mark: 'find'}),
    C('One small page at a time.', 500, R(15), 58),
  ]},
];

/** the pencil's pace per step (>1 faster): the long lists and busy pages drawn a little quicker */
const PACE: Record<string, number> = {laugh: 1.3, friend: 1.3, back2: 1.3, him: 1.3, said: 1.2, wrong: 1.2};
/** every step's drawing on each page kept clear of that page's writing (contentArea.ts clearOfWriting);
 *  pages that are all handwriting (the log, the lists) keep their own places */
const WRITTEN = new Set(['laugh', 'log', 'sides', 'oldpage', 'list', 'items', 'second', 'hers2', 'items2', 'him', 'before2', 'before3', 'before4']);
const spaced = (steps: Step[]): Step[] => {
  const writing = (spread: number, side: 'left' | 'right') => steps.filter((x) => x.spread === spread).flatMap((x) => (x[side] ?? []).filter((it) => it.text !== undefined));
  return steps.map((st) => WRITTEN.has(st.id) ? st : ({
    ...st,
    ...(st.left ? {left: clearOfWriting(st.left, writing(st.spread, 'left'))} : {}),
    ...(st.right ? {right: clearOfWriting(st.right, writing(st.spread, 'right'))} : {}),
  }));
};
/**
 * The voice reads what is written, so it starts when the pencil writes the line, not when it begins
 * the drawing before it: on a page whose mark sits on a drawing with the step's sentence written after
 * it, the mark moves to that sentence (its first line, size 48 or more; small labels are passed over).
 */
const voiceOnWriting = (st: Step): Step => {
  const fix = (items?: DrawItem[]): DrawItem[] | undefined => {
    if (!items) return items;
    const mi = items.findIndex((i) => i.mark);
    if (mi < 0 || items[mi].text) return items;
    const ti = items.findIndex((i, k) => k > mi && i.text && (i.size ?? 60) >= 48);
    // a small mark drawn right before its line (a tick, a heart) starts with the voice: the row waits as one
    if (ti < 0 || ti === mi + 1) return items;
    const mark = items[mi].mark;
    return items.map((i, k) => (k === mi ? {...i, mark: undefined} : k === ti ? {...i, mark} : i));
  };
  return {...st, left: fix(st.left), right: fix(st.right)};
};
export const STEPS: Step[] = spaced(STEPS_DRAWN).map(voiceOnWriting).map((s) => (PACE[s.id] ? {...s, speed: (s.speed ?? 1) * PACE[s.id]} : s));

/** the Shorts / Reels cut: the lines in narration-shorts.json */
export const SHORT_IDS = [
  'hook', 'hook2', 'came', 'love', 'nights', 'times', 'log', 'coffee', 'friend', 'turn', 'naps', 'drift',
  'nothing', 'mirror', 'mirror2', 'voice', 'voice2', 'back', 'list', 'items', 'forgot2', 'said', 'miss', 'wrong', 'saturday',
  'ran', 'hot', 'hers2', 'notquite', 'patient', 'rain', 'him', 'world', 'still', 'find',
];
const shortSpreads = [...new Set(STEPS.filter((s) => SHORT_IDS.includes(s.id)).map((s) => s.spread))];
export const SHORT_SPREADS = shortSpreads.length;
export const SHORT_STEPS: Step[] = STEPS.filter((s) => SHORT_IDS.includes(s.id)).map((s) => ({
  ...s,
  spread: shortSpreads.indexOf(s.spread),
  hold: Math.min(s.hold ?? 45, s.id === 'find' ? 30 : 6),
  speed: (s.speed ?? 1) * 2,
  flip: Math.min(s.flip ?? 34, 16),
  pause: Math.min(s.pause ?? 6, 8),
  // the short cut turns one page at a time
  flipThrough: undefined,
}));
