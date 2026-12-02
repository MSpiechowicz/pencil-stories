// "Never Too Late": at seventy-one, a widower picks up a pencil for the first time. His granddaughter
// (eight, never quiet) leaves him a sketchbook; his first cup looks like it is melting, her drawings on
// the fridge are better than his, and the sketchbook gathers dust: too old, too late. She finds it:
// "Mine looked like that too. Then I drew every day." Five minutes with his morning tea, and his
// lines stop wandering. The twist: every line of the film is his, even the first one, the one that shook.
//
// The film is drawn by him, so it is drawn with his hand: each spread's drawings pass through
// shaky() (src/pencil/shaky.ts) at the shakiness he has reached by then, a beginner's at the start,
// steady by the end. Handwriting stays as it is.
//
// Each page has its own coordinates: x 0..1000, y 0..1300 (see src/book), content x 120..880 on both
// pages, handwriting on the ruled lines R(k), never below R(16). Step ids are the narration lines'.
import type {DrawItem} from '../../pencil/draw';
import {AMBER, INK, PAPER, RED, check, clock, door, house, moon, windowFrame} from '../../pencil/art';
import {stick, stickHead} from '../../pencil/stick';
import {circ, ellipse, place, rr} from '../../pencil/geo';
import {shaky} from '../../pencil/shaky';
import {alarm, girl} from '../missing-piece/story';
import {headTop, wordsOver} from '../../pencil/bubbles';
import {grandpa, grandpaHead} from '../../pencil/people';
import {armchair, stepStool, cupboardOpen, fridge, frame, kitchenTable, shelfWithBooks, table} from '../../pencil/furniture';
import {bakery, bench, bridge, days, feederWindow, loop, openBook, present, sparrow, dog, kidPicture, newspaper, pencil as pencilDrawn, cottage, melting, sketchbookClosed, sketchbookClosing, sketchbookOpen, sketchbookShut, teacup, television, windowView} from '../../pencil/objects';
import {scaled} from '../twelve-notes/story';
import type {Step} from '../../book/timeline';
import {clearOfWriting} from '../../book/contentArea';

/** Mark the first of a group of items: the narration line with this mark starts there. */
const mk = (mark: string, items: DrawItem[]): DrawItem[] => items.map((it, k) => (k ? it : {...it, mark}));
/** baseline of ruled line k */
const R = (k: number) => 84 + 72 * k;
const T = (text: string, x: number, y: number, size = 60, color = INK, extra: Partial<DrawItem> = {}): DrawItem => ({text, x, y, size, color, ...extra});
const C = (text: string, x: number, y: number, size = 60, color = INK, extra: Partial<DrawItem> = {}): DrawItem => T(text, x, y, size, color, {center: true, ...extra});
const X0 = 120; // text start on both pages (content area x 120..880)
const f1 = (n: number) => n.toFixed(1);
const GREY = '#8d9097'; // dust
const ROSE = '#d9a7a0';
const floor = (x0: number, x1: number, y: number): DrawItem => ({d: `M${x0} ${y} L${x1} ${y}`, w: 5.5, speed: 160});

/* ----------------------------------- people ----------------------------------- */

type StickO = Partial<Parameters<typeof stick>[0]>;
/** his granddaughter: eight, pigtails, a skirt (the Missing Piece girl at the size she stands beside him) */
const kid = (x: number, y: number, o: StickO = {}) => girl(x, y, {s: 1.25, hands: 0.7, mood: 'smile', ...o});
/** the neighbour: long hair, a skirt */
const neighbour = (x: number, y: number, o: StickO = {}) => stick({x, y, hair: 'long', skirt: true, mood: 'smile', ink: 1, ...o});

/* ----------------------------------- things ----------------------------------- */

/** the teacup (objects.ts), as the story places it: the saucer's foot at (x, y) */
const cup = (x: number, y: number, s = 1, steam = false): DrawItem[] => teacup(x, y, s, {steam});
/** the sketchbook closed (objects.ts), as the story places it */
const sketchbook = (x: number, y: number, w = 300, h = 220, o: {bow?: boolean} = {}): DrawItem[] => sketchbookClosed(x, y, w, h, o);
/** him and her at the kitchen table, drawing side by side (the floor at g): furniture.ts kitchenTable */
const atTable = (cx: number, g: number, o: {him?: StickO; her?: StickO; mug?: boolean} = {}): DrawItem[] => kitchenTable({
  x0: cx - 300, x1: cx + 300, g,
  sitters: [
    {x: cx - 140, draw: (x, y) => grandpa(x, y, {pose: 'atTable', mood: 'smile', ...o.him})},
    {x: cx + 140, child: true, draw: (x, y) => kid(x, y, {pose: 'atTableChild', mood: 'grin', ...o.her})},
  ],
  // each drawing in their own open sketchbook, a pencil in the right hand, its point on the page
  onTable: (top) => [...openBook(cx - 140, top), ...openBook(cx + 140, top, 130), ...(o.mug ? cup(cx, top, 0.34) : []),
    ...pencilDrawn(cx - 140 + 85, top - 61, 132, 128, 0.3), ...pencilDrawn(cx + 140 + 53, top - 53, 132, 128, 0.26)],
});
/** him alone at the kitchen table (the floor at g), with what lies in front of him */
const aloneAtTable = (cx: number, g: number, him: StickO, onTable: (top: number) => DrawItem[]): DrawItem[] => kitchenTable({
  x0: cx - 260, x1: cx + 260, g,
  sitters: [{x: cx - 40, draw: (x, y) => grandpa(x, y, {pose: 'atTable', ...him})}],
  onTable,
});
/** him at the same kitchen table as on Sundays, her chair beside him empty (the floor at g) */
const besideEmptyChair = (cx: number, g: number, him: StickO, onTable: (top: number) => DrawItem[]): DrawItem[] => kitchenTable({
  x0: cx - 300, x1: cx + 300, g,
  sitters: [{x: cx - 140, draw: (x, y) => grandpa(x, y, {pose: 'atTable', ...him})}, {x: cx + 140, empty: true, draw: () => []}],
  onTable,
});
/** his drawing of the two of them, filling a 600 x 500 picture (centred on 0, 0): their kitchen, the
 *  window behind them, the lamp over the table, the two of them drawing side by side, the cup between */
const portrait = (): DrawItem[] => [
  ...windowView(-170, -80, 0.65),
  {d: 'M150 -250 L150 -200', w: 4},
  {d: 'M112 -150 L188 -150 L168 -200 L132 -200 Z', fill: AMBER, fillOpacity: 0.55, w: 5},
  {d: 'M140 -150 C140 -138 160 -138 160 -150', fill: '#fff2cf', w: 3.5},
  ...scaled(atTable(0, 0, {mug: true}), 0, 240, 0.85),
];
/** the long line his first stroke made */
const FIRST_LINE = 'M180 1010 C330 990 470 1030 620 1000 C700 984 760 996 820 1004';

/* ----------------------------------- the story ----------------------------------- */

export const SPREADS = 19;
/** how shaky his hand is on each spread: a beginner's at first, steady by the reveal */
const SHAKE = [1, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.85, 0.72, 0.58, 0.45, 0.32, 0.2, 0.1, 0, 0];
/** the spread's drawings drawn by his hand that day (a step may ask for more shake, e.g. the melting cup) */
const hand = (spread: number, items: DrawItem[], extra = 1, salt = spread) => shaky(items, SHAKE[spread] * extra, salt);

const STEPS_DRAWN: Step[] = [
  // 0 — the hook: a pencil, his first line; the title
  {id: 'hook', spread: 0, pause: 20, hold: 30, right: [
    T('At seventy-one,', X0, R(2), 64, INK, {mark: 'open'}), // not 'hook': plan() auto-plays that mark at frame 6
    T('he picked up a pencil', X0, R(3), 64),
    T('for the first time.', X0, R(4), 64),
    ...hand(0, pencilDrawn(700, 520, 360, 138)),
  ]},
  {id: 'hook2', spread: 0, hold: 40, right: [
    ...mk('hook2', hand(0, [{d: FIRST_LINE, w: 6, speed: 60}], 1.6, 99)),
    T('His first line shook.', X0, R(15), 64, RED),
  ]},
  {id: 'title', spread: 0, hold: 20, speed: 1.6, left: [
    C('Never', 470, R(4), 150),
    C('too late.', 470, R(6), 130, RED),
    ...hand(0, [{d: 'M300 560 C420 580 540 578 660 554', color: RED, w: 7, speed: 140}, ...cup(470, 1050, 1.6, true)]),
  ]},

  // 1 — the quiet house; two cups, one used
  {id: 'house', spread: 1, hold: 20, left: [
    T('The house was quiet now.', X0, R(2), 60, INK, {mark: 'house'}),
    ...hand(1, [...cottage(500, 930, 1.05), moon(790, 450, 1.3), floor(140, 860, 1056)]),
  ]},
  {id: 'cups', spread: 1, hold: 40, right: [
    T('Two cups in the cupboard.', X0, R(2), 60, INK, {mark: 'cups'}),
    ...hand(1, [
      // the kitchen cupboard, doors open; the two cups on the middle shelf, a clear gap between them
      ...cupboardOpen(320, 400, 360, 540, [140, 290, 420]),
      // plates stacked on the top shelf, a jar and a bowl on the bottom one
      {d: 'M420 536 L580 536 L572 526 L428 526 Z M424 524 L576 524 L568 514 L432 514 Z M428 512 L572 512 L564 502 L436 502 Z', fill: PAPER, w: 3.5},
      {d: 'M400 816 L400 770 C400 760 448 760 448 770 L448 816 Z', fill: '#f3e3b8', w: 4}, {d: 'M396 770 L452 770 L452 758 L396 758 Z', fill: '#c99a66', w: 3.5},
      {d: 'M540 816 C540 790 620 790 620 816 Z M534 790 L626 790', fill: PAPER, w: 4},
      ...teacup(410, 686, 0.62, {eyeLevel: true}), ...teacup(590, 686, 0.62, {eyeLevel: true}),
    ]),
    check(592, 576, 0.9, RED),
    T('He only used one.', X0, R(15), 62, RED, {mark: 'cupsb'}),
  ]},

  // 2 — her chair by the window; the same day again and again
  {id: 'chair', spread: 2, hold: 20, left: [
    T('Her chair stayed', X0, R(2), 62, INK, {mark: 'chair'}),
    T('by the window.', X0, R(3), 62),
    ...hand(2, [...windowView(690, 700, 1.15), ...armchair(340, 1080, 1.2), floor(140, 860, 1080)]),
    T('He never moved it.', X0, R(15), 62, RED, {mark: 'chairb'}),
  ]},
  {id: 'days', spread: 2, hold: 40, right: [
    ...mk('days', hand(2, [...cup(240, 640, 1)])),
    T('Tea.', 190, R(9), 54),
    ...mk('daysn', hand(2, newspaper(500, 640, 1))),
    T('Newspaper.', 410, R(9), 54),
    ...mk('daystv', hand(2, television(760, 640, 0.85))),
    T('Television.', 660, R(9), 54),
    ...hand(2, loop(500, 1000, 230)),
    T('The same day, again and again.', X0, R(15), 54, INK, {mark: 'daysb'}),
  ]},

  // 3 — Sundays: his granddaughter; the sketchbook
  {id: 'visit', spread: 3, hold: 20, left: [
    T('On Sundays,', X0, R(2), 60, INK, {mark: 'visit'}),
    T('his granddaughter came.', X0, R(3), 60),
    // the front door on the left; he stands beside it, she has just come in, arms up, never quiet
    ...hand(3, [...door({x: 230, y: 1060, s: 1.25}), ...grandpa(430, 1060, {mood: 'smile'}),
      ...kid(680, 1060, {pose: 'holdHands', mood: 'grin'}),
      {d: 'M770 790 L820 760 M784 836 L842 830 M772 880 L824 900', w: 4, opacity: 0.7},
      floor(140, 860, 1060)]),
    T('Eight years old,', X0, R(15), 56, INK, {mark: 'visitb'}),
    T('and never quiet.', X0, R(16), 56, RED),
  ]},
  {id: 'gift', spread: 3, hold: 40, right: [
    T('She left him a sketchbook.', X0, R(2), 58, INK, {mark: 'gift'}),
    ...hand(3, [...sketchbook(330, 420, 340, 250, {bow: true}), ...kid(620, 1120, {mood: 'grin'}), floor(140, 860, 1120)]),
    ...mk('giftb', wordsOver(620, headTop(1120, 1.25, true), [['Draw something,', 46], ['Grandpa. Anything.', 46, RED]])),
  ]},

  // 4 — he laughed; a week on the table
  {id: 'laugh', spread: 4, hold: 20, left: [
    T('He laughed.', X0, R(2), 66, INK, {mark: 'laugh'}),
    ...hand(4, [...grandpa(480, 1080, {mood: 'grin', pose: 'handOnHip', s: 1.4}), {d: 'M590 660 L650 630 M600 712 L672 708 M590 764 L652 790', w: 5}, floor(200, 800, 1080)]),
    T("He hadn't drawn", X0, R(15), 60, INK, {mark: 'laughb'}),
    T('since school.', X0, R(16), 60),
  ]},
  {id: 'shelf', spread: 4, hold: 40, right: [
    T('The sketchbook sat on', X0, R(2), 58, INK, {mark: 'shelf'}),
    T('the table for a week.', X0, R(3), 58),
    ...hand(4, [...table(170, 830, 780, 200), ...sketchbookShut(500, 780, 1.3, {thump: false}), ...days(190, 1060, 7, 7, 90)]),
  ]},

  // 5 — the first cup; it looked like it was melting
  {id: 'cup', spread: 5, hold: 20, left: [
    T('One evening, he drew', X0, R(2), 60, INK, {mark: 'cup'}),
    T('the cup in front of him.', X0, R(3), 60),
    ...hand(5, besideEmptyChair(560, 1080, {mood: 'worried'}, (top) => [...openBook(420, top), ...pencilDrawn(505, top - 61, 132, 128, 0.3), ...cup(560, top, 0.36, true)])),
  ]},
  {id: 'cup2', spread: 5, hold: 40, right: [
    // his first cup: shaky, and sagging as if it were melting, drops running off it
    ...(hand(5, melting(cup(500, 880, 2.4), [230, 560, 770, 880], 1), 1.6, 55)),
    T('It looked like', X0, R(15), 62, INK, {mark: 'cup2'}),
    T('it was melting.', X0, R(16), 62, RED),
  ]},

  // 6 — his hands; her drawings on the fridge
  {id: 'hands', spread: 6, hold: 20, left: [
    T("His hands weren't", X0, R(2), 62, INK, {mark: 'hands'}),
    T('steady anymore.', X0, R(3), 62),
    ...hand(6, [{d: 'M160 620 C300 560 400 760 520 660 C620 580 700 820 840 700', w: 6, speed: 90},
      {d: 'M160 860 C320 900 420 780 560 880 C680 960 760 840 840 900', w: 6, speed: 90}], 2.4, 66),
    T('Every line wandered.', X0, R(15), 62, INK, {mark: 'handsb'}),
  ]},
  {id: 'fridge', spread: 6, hold: 20, right: [
    T('On the fridge hung', X0, R(2), 58, INK, {mark: 'fridge'}),
    T('her drawings.', X0, R(3), 58),
    ...hand(6, [...fridge(280, 380, 440, 640),
      ...kidPicture(320, 420, 150, 120, 'sun', -6), ...kidPicture(320, 620, 170, 150, 'house', 4), ...kidPicture(520, 600, 140, 170, 'flower', -3)]),
    T('Bright, sure, fearless.', X0, R(14), 54, INK, {mark: 'fridgeb'}),
  ]},
  {id: 'fridge2', spread: 6, hold: 40, right: [
    T('An eight-year-old drew', X0, R(15), 56, RED, {mark: 'fridge2'}),
    T('better than he did.', X0, R(16), 56, RED),
  ]},

  // 7 — he hid it; the voice in his head
  {id: 'hide', spread: 7, hold: 20, left: [
    T('When she came, he closed', X0, R(2), 56, INK, {mark: 'hide'}),
    T('the sketchbook before', X0, R(3), 56),
    T('she could look.', X0, R(4), 56),
    // at the table he shuts the sketchbook as she comes up beside him, curious
    ...hand(7, [...aloneAtTable(420, 1100, {mood: 'worried'}, (top) => sketchbookShut(380, top, 0.95)),
      ...kid(760, 1100, {mood: 'smile', flip: true}),
      ...wordsOver(760, headTop(1100, 1.25, true), [["What's that?", 44]], {x1: 872})]),
  ]},
  {id: 'voice', spread: 7, hold: 50, right: [
    T('And a voice in his head', X0, R(2), 58, INK, {mark: 'voice'}),
    T('said:', X0, R(3), 58),
    ...hand(7, grandpaHead(500, 640, 170, {mood: 'crushed'})),
    C('Too old.', 500, R(12), 96, INK, {mark: 'voiceb'}),
    C('Too late.', 500, R(14), 110, RED),
  ]},

  // 8 — back on the shelf; dust
  {id: 'dust', spread: 8, hold: 20, left: [
    T('The sketchbook went', X0, R(2), 60, INK, {mark: 'dust'}),
    T('back on the shelf.', X0, R(3), 60),
    ...hand(8, shelfWithBooks(500, 820, 1.4)),
  ]},
  {id: 'weeks', spread: 8, hold: 40, right: [
    // one week crossed off, a pause, then the second
    T('One week.', X0, R(2), 64, INK, {mark: 'weeks'}),
    ...hand(8, days(190, 480, 7, 7, 90)),
    T('Two.', 430, R(2), 64, INK, {mark: 'weeks2', pause: 12}),
    ...hand(8, days(190, 570, 7, 7, 90)),
    ...hand(8, shelfWithBooks(500, 1040, 1.1, {dust: 24})),
    T('Dust on the cover.', X0, R(15), 62, RED, {mark: 'weeksb', pause: 20}),
  ]},

  // 9 — she found it; he waited for her to laugh
  {id: 'found', spread: 9, hold: 20, left: [
    T('One Sunday,', X0, R(2), 64, INK, {mark: 'found'}),
    T('she found it.', X0, R(3), 64, RED),
    // the same shelf; she has climbed onto a step stool and reaches out to the sketchbook's wire end
    ...hand(9, [...shelfWithBooks(500, 830, 1, {dust: 14}), ...stepStool(230, 980), ...kid(230, 980, {pose: 'reachOut', mood: 'grin', flip: true}), floor(150, 860, 1100)]),
  ]},
  {id: 'look', spread: 9, hold: 40, right: [
    T('She opened it to', X0, R(2), 58, INK, {mark: 'look'}),
    T('the melting cup.', X0, R(3), 58),
    ...hand(9, [...sketchbookOpen(210, 400, 580, 360),
      {d: 'M590 694 C610 686 690 684 714 694 C694 702 612 704 590 694 Z', fill: '#2f3338', fillOpacity: 0.12, w: 0.1}, ...scaled(shaky(melting(cup(0, 0, 1), [-112, -140, 112, 0], 1), 1.6, 55), 650, 690, 0.62), ...grandpa(300, 1120, {mood: 'worried', s: 0.9}), floor(150, 860, 1120)]),
    T('He waited for her to laugh.', X0, R(16), 54, INK, {mark: 'lookb'}),
  ]},

  // 10 — "Mine looked like that too"; every day
  {id: 'same', spread: 10, hold: 30, left: [
    ...mk('same', hand(10, [...kid(500, 1100, {mood: 'smile'}), floor(200, 800, 1100)])),
    ...wordsOver(500, headTop(1100, 1.25, true), [['Mine looked', 54], ['like that too.', 54]]),
    T('"Then I drew', X0, R(15), 62, INK, {mark: 'sameb'}),
    T('every day."', X0, R(16), 62, RED),
  ]},
  {id: 'every', spread: 10, hold: 40, right: [
    ...mk('every', hand(10, [...grandpa(500, 1100, {mood: 'neutral'}), floor(200, 800, 1100)])),
    ...wordsOver(500, headTop(1100, 1), [['Every day.', 66, RED]], {thought: true}),
    T('He thought about it', X0, R(2), 58, INK, {mark: 'everyb'}),
    T('all evening.', X0, R(3), 58),
  ]},

  // 11 — the rule: five minutes with his morning tea; day one
  {id: 'plan', spread: 11, hold: 20, left: [
    T('So he made a rule.', X0, R(2), 64, INK, {mark: 'plan'}),
    ...hand(11, [...alarm(320, 760, 2.4, 7, 0), ...cup(650, 860, 1.3, true)]),
    T('Five minutes,', X0, R(14), 62, INK, {mark: 'planb'}),
    T('with his morning tea.', X0, R(15), 62, RED),
  ]},
  {id: 'cup3', spread: 11, hold: 40, right: [
    T('Day one: the cup again.', X0, R(2), 58, INK, {mark: 'cup3'}),
    // the cup again, with his morning tea in it, a little less melting
    ...hand(11, melting(teacup(500, 880, 2.4), [230, 560, 770, 880], 0.35), 1.1, 111),
    T('A little less melting.', X0, R(15), 60, INK, {mark: 'cup3b'}),
  ]},

  // 12 — day ten: the window; day twenty: her chair
  {id: 'window', spread: 12, hold: 30, left: [
    T('Day ten: the window.', X0, R(2), 60, INK, {mark: 'window'}),
    T('The bird feeder.', X0, R(3), 60),
    ...hand(12, feederWindow(500, 1000, 2.2)),
    T("A sparrow that wouldn't", X0, R(15), 54, INK, {mark: 'windowb'}),
    T('sit still.', X0, R(16), 54),
  ]},
  {id: 'chair2', spread: 12, hold: 40, right: [
    T('Day twenty: her chair.', X0, R(2), 60, INK, {mark: 'chair2'}),
    ...hand(12, [...armchair(500, 1080, 1.9), floor(160, 840, 1080)], 0.8),
    T('He drew it slowly.', X0, R(16), 58, INK, {mark: 'chair2b'}),
  ]},

  // 13 — the lines stopped wandering; what the pencil taught him
  {id: 'steady', spread: 13, hold: 40, left: [
    T('His hands still shook.', X0, R(2), 62, INK, {mark: 'steady'}),
    ...hand(13, [{d: 'M160 700 L840 700', w: 6, speed: 90}, {d: 'M160 820 L840 820', w: 6, speed: 90}, {d: 'M160 940 L840 940', w: 6, speed: 90}]),
    T('But the lines had', X0, R(15), 60, INK, {mark: 'steadyb'}),
    T('stopped wandering.', X0, R(16), 60, RED),
  ]},
  {id: 'lessons', spread: 13, hold: 10, right: [
    T('And the pencil', X0, R(2), 60, INK, {mark: 'lessons'}),
    T('taught him things.', X0, R(3), 60),
  ]},
  {id: 'l1', spread: 13, hold: 10, right: [
    check(150, R(6) - 20, 1.1, RED, ), T("Draw what's in front of you.", 200, R(6), 50, INK, {mark: 'l1'}),
  ]},
  {id: 'l2', spread: 13, hold: 10, right: [
    check(150, R(9) - 20, 1.1, RED), T("Don't erase everything.", 200, R(9), 50, INK, {mark: 'l2'}),
    T('Some wobbles are part of it.', 200, R(10), 50),
  ]},
  {id: 'l3', spread: 13, hold: 40, right: [
    check(150, R(13) - 20, 1.1, RED), T('Come back tomorrow,', 200, R(13), 50, INK, {mark: 'l3'}),
    T('even after a bad day.', 200, R(14), 50, RED),
  ]},

  // 14 — walks; the neighbour's dog
  {id: 'walk', spread: 14, hold: 30, left: [
    T('He took the sketchbook', X0, R(2), 58, INK, {mark: 'walk'}),
    T('on walks.', X0, R(3), 58),
    ...hand(14, [...bench(310, 740, 0.95), ...bakery(670, 740, 0.95), ...bridge(500, 1060)]),
    T('the park', 230, R(10) + 10, 44, INK, {mark: 'walkb'}), T('the bakery', 610, R(10) + 10, 44),
    T('the old bridge', 380, R(15) - 4, 44),
  ]},
  {id: 'neighbor', spread: 14, hold: 40, right: [
    T('A neighbour asked to see.', X0, R(2), 56, INK, {mark: 'neighbor'}),
    // her dog in front of her, its lead from her hand under its chin to the collar
    ...hand(14, [...dog(360, 1080, 0.85, {lead: {x: 712, y: 958}}), ...neighbour(760, 1080, {mood: 'smile'}), floor(160, 860, 1080)]),
    T('Then asked him', X0, R(15), 58, INK, {mark: 'neighborb'}),
    T('to draw her dog.', X0, R(16), 58, RED),
  ]},

  // 15 — Sundays side by side; her birthday
  {id: 'sunday', spread: 15, hold: 40, left: [
    T('On Sundays,', X0, R(2), 62, INK, {mark: 'sunday'}),
    T('they drew side by side.', X0, R(3), 62),
    ...hand(15, atTable(500, 1080)),
  ]},
  {id: 'birthday', spread: 15, hold: 40, right: [
    T('For her birthday,', X0, R(2), 60, INK, {mark: 'birthday'}),
    T('he gave her a drawing.', X0, R(3), 60),
    ...hand(15, [...present(500, 640), ...kid(500, 1120, {pose: 'holdHands', mood: 'grin'}), floor(200, 800, 1120)]),
  ]},

  // 16 — the two of them, every line steady; on her fridge
  {id: 'birthday2', spread: 16, hold: 40, left: [
    T('The two of them, at', X0, R(2), 60, INK, {mark: 'birthday2'}),
    T('the kitchen table.', X0, R(3), 60),
    ...hand(16, [...frame(170, 400, 660, 560), ...scaled(portrait(), 500, 680, 0.95)]),
    T('Every line steady.', X0, R(15), 62, RED, {mark: 'birthday2b'}),
  ]},
  {id: 'fridge3', spread: 16, hold: 50, right: [
    T('It hangs on her fridge now.', X0, R(2), 56, INK, {mark: 'fridge3'}),
    // her sun on the freezer door, his drawing on the fridge door below the seam: both doors still open
    ...hand(16, [...fridge(280, 400, 440, 680), ...kidPicture(330, 430, 130, 110, 'sun', 5),
      ...frame(330, 650, 300, 250), ...scaled(portrait(), 480, 775, 0.38), {d: circ(480, 656, 11), color: RED, fill: RED, w: 3}]),
  ]},

  // 17 — the twist: he drew every line; even the first one
  {id: 'reveal', spread: 17, hold: 20, left: [
    T('Every line you just saw...', X0, R(2), 60, INK, {mark: 'reveal'}),
    // at the table, the open sketchbook right in front of him; his pencil runs through his right hand
    // (resting at 514, top - 18), its point on the page below-left of it, its end leaning up and out
    ...hand(17, besideEmptyChair(560, 1100, {mood: 'smile'}, (top) => [...openBook(420, top), ...pencilDrawn(505, top - 61, 132, 128, 0.3)])),
  ]},
  {id: 'reveal2', spread: 17, hold: 30, right: [
    C('he drew himself.', 500, R(4), 84, RED, {mark: 'reveal2'}),
  ]},
  {id: 'firstline', spread: 17, hold: 50, right: [
    T('Even the first one.', X0, R(10), 60, INK, {mark: 'firstline'}),
    ...shaky([{d: FIRST_LINE, w: 6, speed: 60}], 1.6, 99),
    T('The one that shook.', X0, R(15), 60, RED, {mark: 'firstlineb'}),
  ]},

  // 18 — never too late to begin
  {id: 'close', spread: 18, hold: 60, left: [
    // the pencil he first picked up, steady now, and the line it draws now: steady
    ...pencilDrawn(720, 520, 360, 138),
    {d: 'M180 1010 C330 1000 470 1012 620 1004 C700 1000 760 1002 820 1004', w: 6, speed: 60},
  ], right: [
    C("It's never too late", 500, R(6), 80, INK, {mark: 'close'}),
    C('to begin.', 500, R(8), 96, RED),
    ...cup(500, 1100, 2.1, true),
  ]},
];

/** the pencil's pace per step (>1 faster): the long walks and the table drawn a little quicker */
const PACE: Record<string, number> = {walk: 1.4, sunday: 1.3, birthday2: 1.5, fridge3: 1.5, reveal: 1.3, house: 1.2};
/** every step's drawing on each page kept clear of that page's writing (contentArea.ts clearOfWriting):
 *  the writing is every handwritten line on the page, from every step drawn on it; words inside a
 *  drawing (a speech bubble's) move with the drawing */
const spaced = (steps: Step[]): Step[] => {
  const writing = (spread: number, side: 'left' | 'right') => steps.filter((x) => x.spread === spread).flatMap((x) => (x[side] ?? []).filter((it) => it.text !== undefined));
  // pages whose writing is captions right under each drawing (the walks) keep their own spacing
  const CAPTIONED = new Set(['walk']);
  return steps.map((st) => CAPTIONED.has(st.id) ? st : ({
    ...st,
    ...(st.left ? {left: clearOfWriting(st.left, writing(st.spread, 'left'))} : {}),
    ...(st.right ? {right: clearOfWriting(st.right, writing(st.spread, 'right'))} : {}),
  }));
};
export const STEPS: Step[] = spaced(STEPS_DRAWN).map((s) => (PACE[s.id] ? {...s, speed: PACE[s.id]} : s));

/** the Shorts / Reels cut: the lines in narration-shorts.json */
const SHORT_IDS = [
  'hook', 'hook2', 'house', 'cups', 'visit', 'gift', 'cup', 'cup2', 'fridge', 'fridge2', 'voice', 'dust', 'found', 'same', 'plan',
  'chair2', 'steady', 'sunday', 'birthday', 'birthday2', 'fridge3', 'reveal', 'reveal2', 'firstline', 'close',
];
const shortSpreads = [...new Set(STEPS.filter((s) => SHORT_IDS.includes(s.id)).map((s) => s.spread))];
export const SHORT_SPREADS = shortSpreads.length;
export const SHORT_STEPS: Step[] = STEPS.filter((s) => SHORT_IDS.includes(s.id)).map((s) => ({
  ...s,
  spread: shortSpreads.indexOf(s.spread),
  hold: Math.min(s.hold ?? 45, s.id === 'close' ? 30 : 6),
  speed: (s.speed ?? 1) * 2,
  flip: Math.min(s.flip ?? 34, 16),
  pause: Math.min(s.pause ?? 6, 8),
}));
