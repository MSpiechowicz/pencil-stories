// "One More Plate" (Christmas): a painter, silent for ten years with his brother after a fight over
// their late father's house. Every Christmas Eve their mother sets one more plate, for the stranger
// who might knock. This year he paints her table from memory, and finds he has painted his brother
// beside the empty plate. A pencil can be erased; paint can't: you can only paint over it. He drives
// through the snow, knocks, and his brother opens the door: "I set one more plate every year too."
//
// The first film painted, not drawn: the canvas (surface 'canvas', one page in its middle) and the
// brush in gouache (pencil/paint.ts). Each picture is washed off the canvas before the next (a
// 'tear' with a wipe), except once: after "you can only paint over it" the canvas is painted over.
// The pictures follow the approved sandbox mockups scenes/omp-01 ... omp-09 (with 07b).
//
// One page: x 0..1000, y 0..1300, content x 120..880; every step is on the left side (a canvas
// drawn as one page). Step ids are the narration lines'.
import type {DrawItem} from '../../pencil/draw';
import {INK, RED, heart} from '../../pencil/art';
import {rr} from '../../pencil/geo';
import {headTop, wordsOver} from '../../pencil/bubbles';
import {placeObject as obj} from '../../pencil/library';
import {grandma} from '../../pencil/people';
import {man} from '../day-one/story';
import {girl} from '../missing-piece/story';
import {stick} from '../../pencil/stick';
import {cupboardOpen, kitchenTable} from '../../pencil/furniture';
import type {Step} from '../../book/timeline';
import type {Wipe} from '../../book/surface';

const T = (text: string, x: number, y: number, size = 60, color = INK, extra: Partial<DrawItem> = {}): DrawItem => ({text, x, y, size, color, ...extra});
const C = (text: string, x: number, y: number, size = 60, color = INK, extra: Partial<DrawItem> = {}): DrawItem => T(text, x, y, size, color, {center: true, ...extra});
/** the first item carries the narration line's mark */
const mk = (mark: string, items: DrawItem[]): DrawItem[] => items.map((it, k) => (k ? it : {...it, mark}));
const G = 1100; // the floor the figures stand on
const S = 1.2; // the figures' size
/** the narrator: tufts, as Day One's man */
const me = (x: number, o: Parameters<typeof man>[2] = {}) => man(x, G, {s: S, ...o});
/** his brother: side hair and round glasses, so he never looks like the narrator */
const brother = (x: number, o: Partial<Parameters<typeof stick>[0]> = {}) => stick({x, y: G, s: S, hair: 'side', glasses: true, mood: 'neutral', ink: 1, ...o});
/** Mum: Twelve Notes' grandma (grey bun, cane) */
const mum = (x: number, o: Parameters<typeof grandma>[2] = {}) => grandma(x, G, {s: 0.92 * S, ...o});
const meTop = headTop(G, S, false, true);
/** over his head the same as over the narrator's (whose tufts stand 30·S higher): every bubble the same gap from the head */
const brotherTop = headTop(G, S, false, true);
/** the canvas washed clean before a step's picture: always the chamois (the user: one cleaner, not a new one each time) */
let wipes = 0;
/** the n-th wipe's way across: always the chamois, but from a different side and band each time,
 *  sometimes scrubbed (a fixed shuffle, so every render is the same; the user: not always left to right) */
const WAYS: Wipe[] = [
  {from: 'right'}, {from: 'top', begins: 'far'}, {from: 'left', style: 'scrub'}, {from: 'bottom'},
  {from: 'right', begins: 'far', style: 'scrub'}, {from: 'top'}, {from: 'left', begins: 'far'},
  {from: 'bottom', style: 'scrub'}, {from: 'right'}, {from: 'left', begins: 'far', style: 'scrub'},
  {from: 'top', begins: 'far'}, {from: 'bottom', begins: 'far'},
];
const wipe = (w: Wipe = {}): Step['tear'] => ({side: 'left', frames: 54, wipe: {size: 'large', ...WAYS[wipes++ % WAYS.length], ...w}});
/** the kitchen table (library, its top 140 above the floor at size 1) */
const TABLE_TOP = (size: number) => G - 140 * size;

/** the boys when small (the same hair and glasses, child-sized) */
const kidMe = (x: number, o: Partial<Parameters<typeof stick>[0]> = {}) => man(x, G, {s: S, child: true, mood: 'grin', ...o});
const kidBrother = (x: number, o: Partial<Parameters<typeof stick>[0]> = {}) => stick({x, y: G, s: S, child: true, hair: 'side', mood: 'grin', ink: 1, ...o});
/** the three of them seated at Mum's table, a plate before each (furniture.ts kitchenTable) */
export const atMumsTable = (o: {waferOn?: boolean} = {}): DrawItem[] => kitchenTable({
  x0: 140, x1: 860, g: G, s: S,
  sitters: [
    {x: 260, draw: (x, y) => man(x, y, {s: S, pose: 'atTable', mood: 'smile'})},
    {x: 500, draw: (x, y) => grandma(x, y, {s: 0.92 * S, pose: 'atTable', mood: 'grin'})},
    {x: 740, draw: (x, y) => stick({x, y, s: S, hair: 'side', glasses: true, pose: 'atTable', mood: 'smile', ink: 1})},
  ],
  onTable: (top) => [
    ...obj('plate-food', 260, top, 0.6), ...obj('plate-food', 500, top, 0.6), ...obj('plate-food', 740, top, 0.6),
    ...(o.waferOn ? obj('wafer-broken', 380, top - 4, 0.3) : []),
  ],
});

export const SPREADS = 1;

const STEPS_DRAWN: Step[] = [
  // 1 — Mum's table on Christmas Eve, the plate that waits
  {id: 'open', spread: 0, pause: 20, hold: 20, left: [
    T('Every Christmas Eve,', 140, 230, 64, INK, {mark: 'open'}), // not 'hook': plan() auto-plays that mark
    T('one more plate.', 140, 320, 64, RED),
    ...obj('kitchen-table', 600, G, 1),
    ...obj('plate-food', 450, TABLE_TOP(1), 0.85),
    ...mum(250),
    ...obj('plate-waiting', 740, TABLE_TOP(1), 0.85),
  ]},
  {id: 'stranger', spread: 0, hold: 30, left: [
    ...mk('stranger', [heart(740, TABLE_TOP(1) - 150, 0.7, RED)]),
  ]},
  {id: 'nobody', spread: 0, hold: 40, left: [
    C('Nobody left outside.', 500, 1230, 56, RED, {mark: 'nobody'}),
  ]},
  // title
  {id: 'title', spread: 0, hold: 50, speed: 2, tear: wipe(), left: [
    C('One more', 500, 470, 130),
    C('plate.', 500, 620, 130, RED),
    ...obj('plate-waiting-above', 500, 900, 1.1),
  ]},

  // 2 — brothers
  {id: 'boys', spread: 0, hold: 20, tear: wipe(), left: [
    C('Brothers.', 500, 240, 72, INK, {mark: 'boys'}),
    ...me(300, {mood: 'grin'}),
    ...brother(700, {mood: 'grin', flip: true}),
  ]},
  {id: 'shared', spread: 0, hold: 40, left: [
    ...mk('shared', obj('house', 500, 860, 0.55)),
    heart(500, 450, 0.6, RED),
  ]},
  // the first star, when they were small
  {id: 'small', spread: 0, hold: 20, tear: wipe(), left: [
    ...mk('small', obj('night-window', 500, 760, 1.1)),
    ...kidMe(380),
    ...kidBrother(620, {flip: true}),
  ]},
  {id: 'first', spread: 0, hold: 40, left: [
    // in the upper-left pane, the moon's mirror, smaller than the moon (25 vs 35 wide)
    ...mk('first', obj('star', 446, 632, 0.55).map((it) => ({...it, w: 1.2}))),
    T('The first star.', 140, 240, 64, RED),
  ]},
  // the wafer
  {id: 'wafer', spread: 0, hold: 20, tear: wipe(), left: [
    ...mk('wafer', mum(300, {mood: 'smile'})),
    ...obj('wafer-broken', 640, 900, 1.15),
  ]},
  {id: 'forgive', spread: 0, hold: 50, left: [
    T('Forgive.', 140, 240, 72, RED, {mark: 'forgive'}),
    T('Start again.', 140, 330, 64),
  ]},

  // 3 — Dad's house, the fight
  {id: 'house', spread: 0, hold: 20, tear: wipe(), left: [
    C("Dad's house.", 500, 240, 72, INK, {mark: 'house'}),
    ...obj('house', 500, 760, 0.8),
  ]},
  {id: 'fight', spread: 0, hold: 20, left: [
    ...mk('fight', me(260, {mood: 'determined', pose: 'akimbo'})),
    ...brother(740, {mood: 'determined', pose: 'stop', flip: true}),
  ]},
  {id: 'words', spread: 0, hold: 20, left: [
    ...mk('words', wordsOver(260, meTop, [["It's mine!", 52]])),
  ]},
  {id: 'slam', spread: 0, hold: 40, left: [
    C('Slam.', 740, 1230, 64, RED, {mark: 'slam'}),
  ]},

  // 4 — ten years
  {id: 'ten', spread: 0, hold: 20, tear: wipe(), left: [
    T('Ten years.', 140, 240, 72, INK, {mark: 'ten'}),
    ...me(280, {mood: 'sad', pose: 'slump'}),
    ...obj('night-window', 680, 720, 1),
  ]},
  {id: 'asked', spread: 0, hold: 20, left: [
    ...mk('asked', obj('calendar-christmas', 700, G, 0.8)),
  ]},
  {id: 'empty', spread: 0, hold: 40, left: [
    T('Next year.', 140, 340, 56, RED, {mark: 'empty'}),
  ]},
  // his life, heard from Mum
  {id: 'heard', spread: 0, hold: 20, tear: wipe(), left: [
    // a big photo taped to the canvas: him and his little girl, hand in hand, big enough to read
    T('His life, in pieces.', 140, 240, 64, INK, {mark: 'heard'}),
    {d: rr(230, 470, 540, 680, 6), fill: '#f4efe4', w: 4},
    {d: rr(262, 502, 476, 540, 3), fill: '#e9e1cf', w: 2, opacity: 0.8},
    {d: 'M220 470 L300 452 L312 494 L232 512 Z M700 452 L780 470 L768 512 L688 494 Z', fill: '#e8dcc0', color: '#bfae8a', w: 2, opacity: 0.85},
    ...stick({x: 420, y: 1010, s: 0.9, hair: 'side', glasses: true, mood: 'smile', pose: 'holdHands', ink: 1}),
    // his girl: The Missing Piece's (dress, buns, small hands) at the size the sandbox's daughter has beside a grown-up
    ...girl(580, 1010, {s: 1.15, hands: 0.6, hair: 'long', mood: 'grin', pose: 'holdHands', flip: true}),
  ]},
  {id: 'niece', spread: 0, hold: 40, left: [
    C('A niece I never met.', 500, 1200, 60, RED, {mark: 'niece'}),
  ]},
  {id: 'slower', spread: 0, hold: 40, tear: wipe(), left: [
    T('Mum got slower.', 140, 240, 64, INK, {mark: 'slower'}),
    T('Her hands shook.', 140, 330, 60, RED),
    ...mum(330, {mood: 'sad'}),
    ...obj('kitchen-table', 650, G, 0.9),
    ...obj('plate', 650, G - 140 * 0.9, 0.8),
  ]},
  // the call
  {id: 'call', spread: 0, hold: 20, tear: wipe(), left: [
    ...mk('call', obj('phone', 500, 1000, 1.6)),
    T('November.', 140, 240, 64),
  ]},
  {id: 'once', spread: 0, hold: 30, left: [
    C('My boys at one table.', 500, 420, 64, RED, {mark: 'once'}),
    C('Once.', 500, 520, 64, RED),
  ]},
  {id: 'think', spread: 0, hold: 40, left: [
    C("I'll think about it.", 500, 1230, 56, INK, {mark: 'think'}),
  ]},

  // 5 — the painting
  {id: 'painter', spread: 0, hold: 20, tear: wipe(), left: [
    T('Her table.', 140, 240, 72, INK, {mark: 'painter'}),
    ...me(240),
    ...obj('easel-painted', 620, G, 1.5),
  ]},
  {id: 'cloth', spread: 0, hold: 40, left: [
    ...mk('cloth', [heart(620, 300, 0.6, RED)]),
  ]},

  // 6 — the empty plate, and him beside it
  {id: 'beside', spread: 0, hold: 10, tear: wipe(), left: [
    ...mk('beside', obj('kitchen-table', 420, G, 1)),
    ...obj('plate-waiting', 420, TABLE_TOP(1), 1),
  ]},
  {id: 'him', spread: 0, hold: 20, left: [
    ...mk('him', brother(760)),
  ]},
  {id: 'knew', spread: 0, hold: 50, left: [
    T('My hand just knew.', 140, 260, 64, INK, {mark: 'knew'}),
  ]},

  // 7 — paint can't be erased
  {id: 'pencil', spread: 0, hold: 10, tear: wipe(), left: [
    T('A pencil can be erased.', 140, 420, 80, INK, {mark: 'pencil'}),
  ]},
  {id: 'paint', spread: 0, hold: 10, left: [
    T("Paint can't.", 140, 580, 80, INK, {mark: 'paint'}),
  ]},
  {id: 'over', spread: 0, hold: 40, left: [
    T('You can only paint over it.', 140, 760, 76, RED, {mark: 'over'}),
  ]},

  // 8 — painted over, not washed: a fresh layer across the whole picture, then the drive
  {id: 'layer', spread: 0, hold: 20, speed: 2.2, left: [
    {d: rr(100, 130, 800, 1150, 20), fill: '#ebe2d0', color: '#e2d8c3', w: 26, mark: 'layer'},
  ]},
  {id: 'drove', spread: 0, hold: 20, left: [
    T('Through the snow.', 300, 330, 64, INK, {mark: 'drove'}),
    ...obj('snow', 500, G + 15, 1.4),
    ...obj('car-snow', 480, G, 1.2),
  ]},
  {id: 'rehearse', spread: 0, hold: 40, left: [
    T('You...', 140, 430, 60, RED, {mark: 'rehearse'}),
  ]},

  // 9 — the door
  {id: 'knock', spread: 0, hold: 20, tear: wipe(), left: [
    // his front door: people-sized, shut (library 'doorway'); he stands back from it in the snow
    ...mk('knock', obj('doorway', 760, G, 1)),
    ...me(270, {mood: 'worried'}),
    ...obj('snow-falling', 500, 440, 1.2),
  ]},
  {id: 'opened', spread: 0, hold: 20, left: [
    // the door opens: only the lit hall, the swung door and the light painted into the shut door's
    // frame (gouache covers the shut leaf; the frame is not painted twice), and he steps out
    ...mk('opened', obj('doorway-swing', 760, G + 34, 1)),
    ...brother(560, {flip: true}),
  ]},
  {id: 'too', spread: 0, hold: 20, left: [
    ...mk('too', wordsOver(560, brotherTop, [['I set one more', 48], ['plate too.', 48, RED]])),
  ]},
  {id: 'case', spread: 0, hold: 50, left: [
    C('Just in case.', 500, 1250, 60, INK, {mark: 'case'}),
  ]},
  // sorry
  {id: 'stood', spread: 0, hold: 20, tear: wipe(), left: [
    C('In the snow.', 500, 1240, 60, INK, {mark: 'stood'}), // below them: the snow falls over the top
    ...me(300, {mood: 'sad'}),
    ...brother(700, {flip: true, mood: 'sad'}),
    ...obj('snow-falling', 500, 470, 1.2),
  ]},
  {id: 'sorry', spread: 0, hold: 20, left: [
    ...mk('sorry', wordsOver(300, meTop, [["I'm sorry.", 52]])),
  ]},
  {id: 'metoo', spread: 0, hold: 50, left: [
    ...mk('metoo', wordsOver(700, brotherTop, [['Me too.', 52, RED]])),
  ]},
  // Mum's door
  {id: 'mumdoor', spread: 0, hold: 20, tear: wipe(), left: [
    T("Mum's door.", 140, 240, 64, INK, {mark: 'mumdoor'}),
    T('Not a word.', 140, 330, 60, RED),
    // Mum in her open door, the two of them on the step
    ...obj('doorway-open', 250, G + 34, 1),
    ...mum(250, {mood: 'crushed'}),
    ...me(570, {mood: 'smile', flip: true}),
    ...brother(770, {mood: 'smile', flip: true}),
  ]},
  // the cupboard (Never Too Late's, doors open): plates on the top shelf, glasses below; she takes
  // one more plate, and another
  {id: 'another', spread: 0, hold: 50, tear: wipe(), left: [
    T('One more plate.', 140, 240, 64, RED, {mark: 'another'}),
    T('And another.', 140, 330, 60),
    ...cupboardOpen(530, 666, 260, 400, [130, 270]),
    ...obj('plate', 660, 792, 0.8), ...obj('plate', 660, 776, 0.8), ...obj('plate', 660, 760, 0.8),
    ...obj('glass', 590, 932, 0.5), ...obj('glass', 660, 932, 0.5), ...obj('glass', 730, 932, 0.5),
    ...mum(290, {mood: 'grin'}),
  ]},

  // 10 — together
  {id: 'night', spread: 0, hold: 30, speed: 1.6, tear: wipe({water: true}), left: [
    C('Together.', 500, 260, 72, INK, {mark: 'night'}),
    ...atMumsTable({waferOn: true}),
  ]},
  {id: 'broke', spread: 0, hold: 50, left: [
    ...mk('broke', [heart(500, 420, 0.8, RED)]),
  ]},
  {id: 'house2', spread: 0, hold: 40, left: [
    C('It was never about the house.', 500, 1250, 52, INK, {mark: 'house2'}),
  ]},

  // 11 — the painting finished
  {id: 'finished', spread: 0, hold: 20, tear: wipe(), left: [
    ...mk('finished', obj('easel-family', 560, G, 1.6)),
    ...me(220, {mood: 'smile'}),
  ]},
  {id: 'next', spread: 0, hold: 40, left: [
    T('For whoever', 140, 240, 60, RED, {mark: 'next'}),
    T('is alone next year.', 140, 320, 60, RED),
  ]},
  {id: 'someone', spread: 0, hold: 20, tear: wipe(), left: [
    ...mk('someone', obj('phone-screen', 500, 1000, 1.6)),
  ]},
  {id: 'call2', spread: 0, hold: 30, left: [
    C('Set one more plate.', 500, 300, 64, INK, {mark: 'call2'}),
    C('Then call.', 500, 400, 64, RED),
  ]},
  {id: 'alone', spread: 0, hold: 20, left: [
    C('Nobody should be', 500, 600, 60, INK, {mark: 'alone'}),
    C('alone at Christmas.', 500, 690, 60),
  ]},
  {id: 'end', spread: 0, hold: 60, left: [
    C('Not alone.', 500, 1250, 60, RED, {mark: 'end'}),
  ]},
];

/** the brush's pace (>1 faster): a little quicker than the pencil's, so the film keeps to 5 minutes */
const PACE = 1.3;
/** the holds after each step, shortened the same way (the end keeps its own) */
const HOLD = 0.55;
export const STEPS: Step[] = STEPS_DRAWN.map((st) => ({...st, speed: (st.speed ?? 1) * PACE, hold: Math.round((st.hold ?? 45) * HOLD)}));

/** the Shorts / Reels cut (vertical, under 3:00): the core of the story */
export const SHORT_IDS = [
  'open', 'stranger',
  'house', 'fight', 'words', 'slam',
  'ten', 'asked', 'empty',
  'call', 'once',
  'painter', 'beside', 'him', 'knew',
  'pencil', 'paint', 'over', 'layer', 'drove',
  'knock', 'opened', 'too', 'case',
  'stood', 'sorry', 'metoo',
  'night', 'broke',
  'alone', 'end',
];
export const SHORT_SPREADS = 1;
/** each picture of the full film: the index of the step that starts it (a wipe, or the paint-over) */
const pictureOf = (() => {
  let p = 0;
  return STEPS.map((st, i) => (i && (st.tear || st.id === 'layer') ? ++p : p));
})();
export const SHORT_STEPS: Step[] = STEPS.flatMap((s, i) => {
  if (!SHORT_IDS.includes(s.id)) return [];
  // the first step kept of a picture whose start was cut wipes the canvas itself, so it is never
  // painted over the picture before it
  const firstKept = STEPS.findIndex((x, j) => pictureOf[j] === pictureOf[i] && SHORT_IDS.includes(x.id)) === i;
  const tear = s.tear ?? (firstKept && i > 0 && s.id !== 'layer' ? wipe() : undefined);
  return [{
    ...s,
    ...(tear ? {tear} : {}),
    hold: Math.min(s.hold ?? 45, s.id === 'end' ? 30 : 6),
    speed: (s.speed ?? 1) * 2.5,
    pause: Math.min(s.pause ?? 6, 8),
  }];
});
