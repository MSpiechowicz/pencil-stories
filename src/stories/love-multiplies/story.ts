// "Love Multiplies": a boy of five whose whole world is three people. A baby sister comes; Mom is
// always feeding her, Dad falls asleep mid-story, the park waits for "next Saturday". He thinks love
// is like his birthday cake: more people, smaller slices. Mom says love is the only thing that
// multiplies when you share it; he doesn't understand. Then he sings to his crying sister, she
// smiles her first smile for him and holds his finger. At the end he draws his family again, four
// people, and joins every two of them with a line: before there were three lines, now there are six.
//
// The film's device is his crayon drawing of the family (pencil/family.ts familyDrawing): three
// holding hands (spread 2), him small in the corner (6), four joined by six numbered arcs (12, 13).
//
// Each page has its own coordinates: x 0..1000, y 0..1300 (see src/book), content x 120..880 on both
// pages, handwriting on the ruled lines R(k), never below R(16). Step ids are the narration lines'.
import type {DrawItem} from '../../pencil/draw';
import {stickHead} from '../../pencil/stick';
import {INK, PAPER, RED, door, heart} from '../../pencil/art';
import {circ, rr} from '../../pencil/geo';
import {wordsOver} from '../../pencil/bubbles';
import {crib, shelfWithBooks} from '../../pencil/furniture';
import {placeObject} from '../../pencil/library';
import {openNovel} from '../../pencil/objects';
import {MUM_DRESS, boy, boyHead, boyTop, cake, childInBed, dad, familyDrawing, mum, mumWithBaby, sister, type DrawnMember} from '../../pencil/family';
import type {Step} from '../../book/timeline';
import {clearOfWriting} from '../../book/contentArea';

/** Mark the first of a group of items: the narration line with this mark starts there. */
const mk = (mark: string, items: DrawItem[]): DrawItem[] => items.map((it, k) => (k ? it : {...it, mark}));
/** baseline of ruled line k */
const R = (k: number) => 84 + 72 * k;
const T = (text: string, x: number, y: number, size = 60, color = INK, extra: Partial<DrawItem> = {}): DrawItem => ({text, x, y, size, color, ...extra});
const C = (text: string, x: number, y: number, size = 60, color = INK, extra: Partial<DrawItem> = {}): DrawItem => T(text, x, y, size, color, {center: true, ...extra});
const X0 = 120;
const floor = (x0: number, x1: number, y: number): DrawItem => ({d: `M${x0} ${y} L${x1} ${y}`, w: 5.5, speed: 160});
/** a few short strokes round a point: noise, a baby's cry, a squeal */
const burst = (x: number, y: number, dir = 1, color = INK): DrawItem =>
  ({d: `M${x} ${y - 40} L${x + dir * 44} ${y - 70} M${x + dir * 12} ${y} L${x + dir * 62} ${y - 4} M${x} ${y + 40} L${x + dir * 44} ${y + 66}`, w: 4.5, color});
/** two quavers, a tune in the air */
const notes = (x: number, y: number, s = 1, color = INK): DrawItem[] => [
  {d: `M${x} ${y} L${x} ${y - 60 * s} L${x + 40 * s} ${y - 72 * s} L${x + 40 * s} ${y - 12 * s}`, w: 4.5, color},
  {d: `${circ(x - 9 * s, y, 10 * s)} ${circ(x + 31 * s, y - 12 * s, 10 * s)}`, fill: color, w: 3, color},
];
/** a hand-drawn × and ÷ centred on (x, y) (drawn, not typed: a font's glyph sits off its centre) */
const times = (x: number, y: number, r: number, color = RED): DrawItem =>
  ({d: `M${x - r} ${y - r} L${x + r} ${y + r} M${x + r} ${y - r} L${x - r} ${y + r}`, w: 7, color});
const divide = (x: number, y: number, r: number, color = RED): DrawItem[] => [
  {d: `M${x - r} ${y} L${x + r} ${y}`, w: 7, color},
  {d: `${circ(x, y - r * 0.75, 5)} ${circ(x, y + r * 0.75, 5)}`, fill: color, color, w: 3},
];
/** spread 10: the boy kneeling by his sister on a play blanket, her hand holding his finger */
const grabScene = (): DrawItem[] => {
  // both on her pink play blanket: he sits cross-legged beside her and holds his finger out over
  // her; her little hand comes up out of the wrap and closes round its tip
  const g = 1010, top = g - 24, s = 2, k = 0.58 * s, bx = 420, by0 = top + 4;
  const hand = {x: bx + 120 * k, y: by0 - 94 * k};
  const bs = 1.45, bcx = 590, by = top - 38 * bs;
  return [
    {d: rr(250, top, 540, 24, 10), fill: '#f6dbe3', w: 4.5},
    {d: `M272 ${top + 12} L768 ${top + 12}`, w: 2.5, opacity: 0.5, color: '#c98a9c'},
    ...sister(bcx, by, {s: bs, awake: true, smile: true}),
    ...boy(bx, by0, {s, pose: 'crossLegReach', mood: 'smile'}),
    // her short arm, up out of the wrap to his fingertip, and her mitten round it
    {d: `M${hand.x + 22} ${by - 34 * bs} L${hand.x + 14} ${hand.y + 8}`, w: 6},
    {d: circ(hand.x + 12, hand.y + 4, 12), fill: '#fdf1e6', w: 4.5},
    heart(hand.x - 10, hand.y - 120, 1.2, RED),
    floor(140, 860, g),
  ];
};
/** Spread 8. His outstretched hand rests on her chest when Mom kneels. */
// spread 8: he asks; Mom laughs, kneels down by him and opens both arms wide for him
const LAP = {bx: 250, g: 1000};
const askingBoy = (): DrawItem[] => boy(LAP.bx, LAP.g, {mood: 'worried', flip: true});
const hugBoth = (): DrawItem[] => [
  ...mum(LAP.bx + 236, LAP.g, {pose: 'kneelOpen', mood: 'laugh', hands: 0.8}),
  heart(LAP.bx + 125, LAP.g - 150, 0.9, RED),
];
/** his storybooks on a wall shelf over the bed's head (furniture.ts shelfWithBooks, as Never Too Late's) */
const storyShelf = (): DrawItem[] => shelfWithBooks(290, 720, 0.62, {sketchbook: false});
/** the top of a grown-up's head on g (long hair and tufts stand a little over it) */
const adultTop = (g: number) => g - 327;

/* ----------------------------------- his drawings ----------------------------------- */

export const THREE: DrawnMember[] = [{who: 'mum', x: 0.33}, {who: 'boy', x: 0.5, s: 0.7}, {who: 'dad', x: 0.67}];
/** the low point: the baby in the middle, him small and alone in the corner, frowning */
const LEFT_OUT: DrawnMember[] = [{who: 'mum', x: 0.22}, {who: 'baby', x: 0.42, s: 0.5}, {who: 'dad', x: 0.62}, {who: 'boy', x: 0.9, s: 0.38, sad: true}];
export const FOUR: DrawnMember[] = [{who: 'mum', x: 0.15}, {who: 'boy', x: 0.39, s: 0.7}, {who: 'baby', x: 0.61, s: 0.5}, {who: 'dad', x: 0.85}];

/* ----------------------------------- the story ----------------------------------- */

export const SPREADS = 15;

const STEPS_DRAWN: Step[] = [
  // 0 — the hook: his whole world had three people in it; the title
  {id: 'hook', spread: 0, pause: 20, hold: 20, right: [
    T('He was five, and his whole', X0, R(2), 60, INK, {mark: 'open'}), // not 'hook': plan() auto-plays that mark at frame 6
    T('world had three people in it.', X0, R(3), 60),
  ]},
  {id: 'hook2', spread: 0, hold: 40, right: [
    // hands meet: mum's lower right hand (holdFamily) and dad's mirrored one reach the boy's
    // the boy first, so both grown-ups' hands are drawn over his (in front, holding his)
    ...mk('hook2', boy(500, 1040, {pose: 'holdHands', mood: 'grin'})),
    ...mum(384, 1040, {pose: 'holdFamily'}),
    ...dad(616, 1040, {pose: 'holdFamily', flip: true}),
    floor(140, 860, 1040),
    C('Mom. Dad. And him.', 500, R(15), 64, RED),
  ]},
  {id: 'title', spread: 0, hold: 20, speed: 1.6, left: [
    C('Love', 470, R(5), 150),
    C('multiplies.', 470, R(7), 120, RED),
    heart(400, 860, 1.6, RED), times(520, 860 + 7 * 1.6, 22), heart(640, 860, 1.6, RED),
  ]},

  // 1 — before: two stories every night, the park on Saturdays
  {id: 'stories', spread: 1, hold: 30, left: [
    T('Every night, Dad read him', X0, R(2), 60, INK, {mark: 'stories'}),
    T('two stories. Sometimes three.', X0, R(3), 56),
    // the storybooks on the bedside table, not in the air
    ...storyShelf(),
    ...childInBed(520, 1020, 1, {mood: 'smile'}),
    ...dad(820, 1020, {flip: true, mood: 'smile'}),
    floor(140, 860, 1020),
  ]},
  {id: 'park', spread: 1, hold: 40, right: [
    T('On Saturdays, Mom took him', X0, R(2), 58, INK, {mark: 'park'}),
    T('to the park. Just the two', X0, R(3), 58),
    T('of them.', X0, R(4), 58),
    // the park at the people's scale: the tree over their heads, the bench up to the boy's waist
    ...placeObject('bench', 680, 1040, 1.75),
    ...boy(366, 1040, {pose: 'holdHands', mood: 'grin'}),
    ...mum(250, 1040, {pose: 'holdFamily', mood: 'grin'}),
    floor(140, 860, 1040),
  ]},

  // 2 — every evening he drew his family; then the news
  {id: 'drew', spread: 2, hold: 40, left: [
    T('And every evening, he drew', X0, R(2), 58, INK, {mark: 'drew'}),
    T('his family. Three people,', X0, R(3), 58),
    T('holding hands.', X0, R(4), 58, RED),
    ...familyDrawing(160, 470, 680, 560, THREE, {rot: -2}),
  ]},
  {id: 'news', spread: 2, hold: 20, right: [
    T('Then Mom told him a secret.', X0, R(2), 56, INK, {mark: 'news'}),
    ...mum(320, 1040, {mood: 'grin'}),
    ...boy(640, 1040, {mood: 'neutral', flip: true}),
    floor(140, 860, 1040),
    ...mk('news2', wordsOver(320, adultTop(1040), [["You're going to have", 44], ['a little sister!', 44, RED]], {x1: 640})),
  ]},
  {id: 'smiled', spread: 2, hold: 40, right: [
    T("He didn't know what that meant.", X0, R(14), 50, INK, {mark: 'smiled'}),
    T('But everyone smiled...', X0, R(15), 54),
    T('so he smiled too.', X0, R(16), 54, RED),
    C('?', 700, boyTop(1040) - 20, 80, RED),
  ]},

  // 3 — his sister came home: tiny, red, very loud; Mom always feeding her
  {id: 'home', spread: 3, hold: 10, left: [
    T('In spring, his sister', X0, R(2), 62, INK, {mark: 'home'}),
    T('came home.', X0, R(3), 62),
    ...crib(470, 1000, 1.25, sister(470, 1000 - 165 * 1.25, {s: 1.3, crying: true})),
    floor(140, 860, 1000),
  ]},
  {id: 'loud', spread: 3, hold: 40, left: [
    ...mk('loud', [burst(730, 640, 1, RED), burst(230, 640, -1, RED)]),
    T('She was tiny, red, and very,', X0, R(15), 54, INK),
    T('very loud.', X0, R(16), 62, RED),
  ]},
  {id: 'feeding', spread: 3, hold: 40, right: [
    T('Now Mom was always', X0, R(2), 62, INK, {mark: 'feeding'}),
    T('feeding her.', X0, R(3), 62),
    ...mumWithBaby(330, 1040, {mood: 'closed'}),
    ...boy(690, 1040, {mood: 'sad', flip: true}),
    floor(140, 860, 1040),
    ...wordsOver(690, boyTop(1040), [['Mom?', 46]], {x0: 520}),
  ]},

  // 4 — Dad fell asleep mid-story; "next Saturday"
  {id: 'asleep', spread: 4, hold: 40, left: [
    T('Dad fell asleep in the middle', X0, R(2), 56, INK, {mark: 'asleep'}),
    T('of the first story.', X0, R(3), 56),
    ...storyShelf(),
    ...childInBed(520, 1020, 1, {mood: 'neutral'}),
    // sitting on the edge of the bed, nodded off, the storybook open in his lap
    ...dad(700, 1020, {pose: 'sitDoze', flip: true, mood: 'closed'}),
    ...openNovel(700, 1020 - 104, 120),
    T('z', 770, 690, 44, '#7d8a9c'), T('Z', 800, 640, 60, '#7d8a9c'),
    floor(140, 860, 1020),
  ]},
  {id: 'saturday', spread: 4, hold: 10, right: [
    T('"Next Saturday," they said', X0, R(2), 58, INK, {mark: 'saturday'}),
    T('about the park.', X0, R(3), 58),
    ...placeObject('bench', 500, 960, 1.75),
    floor(220, 780, 960),
  ]},
  {id: 'again', spread: 4, hold: 40, right: [
    T('And then again...', X0, R(13), 56, INK, {mark: 'again'}),
    T('"Next Saturday."', X0, R(15), 64, RED),
  ]},

  // 5 — "Hush, the baby's sleeping"; the birthday cake
  {id: 'shh', spread: 5, hold: 40, left: [
    ...mk('shh', mum(310, 1000, {mood: 'worried'})),
    ...boy(680, 1000, {mood: 'sad', flip: true}),
    floor(140, 860, 1000),
    ...wordsOver(310, adultTop(1000), [['Hush...', 50, RED], ["the baby's sleeping.", 42]], {x1: 620}),
    T('He heard it more often', X0, R(15), 56, INK),
    T('than his own name.', X0, R(16), 56),
  ]},
  {id: 'cake', spread: 5, hold: 20, right: [
    T('He knew how it worked.', X0, R(2), 58, INK, {mark: 'cake'}),
    T('It was like his birthday cake.', X0, R(3), 54),
    ...cake(500, 740, 250, [1, 1, 1], {labels: ['Mom', 'Dad', 'me'], mine: 2, labelSize: 48}),
  ]},
  {id: 'slice', spread: 5, hold: 40, right: [
    T('The more people at the table,', X0, R(15), 52, INK, {mark: 'slice'}),
    T('the smaller your slice.', X0, R(16), 56, RED),
  ]},

  // 6 — his slice very small; he drew himself in the corner
  {id: 'small', spread: 6, hold: 40, left: [
    ...mk('small', cake(500, 650, 250, [3, 3, 5, 0.6], {labels: ['Mom', 'Dad', 'baby', 'me'], mine: 3, labelSize: 46})),
    T('And his slice was getting', X0, R(14), 56, INK),
    T('very, very small.', X0, R(15), 62, RED),
  ]},
  {id: 'evening', spread: 6, hold: 10, right: [
    T('That evening, he drew', X0, R(2), 58, INK, {mark: 'evening'}),
    T('his family again.', X0, R(3), 58),
    ...familyDrawing(160, 420, 680, 560, LEFT_OUT, {rot: 2}),
  ]},
  {id: 'middle', spread: 6, hold: 10, right: [
    T('Mom. Dad. The baby, right', X0, R(14), 54, INK, {mark: 'middle'}),
    T('in the middle.', X0, R(15), 54),
  ]},
  {id: 'corner', spread: 6, hold: 50, right: [
    T('And himself... in the corner.', X0, R(16), 54, RED, {mark: 'corner'}),
  ]},

  // 7 — Mom on his bed; the sentence he didn't understand
  {id: 'found', spread: 7, hold: 40, left: [
    T('Mom found the drawing. She sat', X0, R(2), 52, INK, {mark: 'found'}),
    T('on his bed for a long time.', X0, R(3), 52),
    ...storyShelf(),
    ...childInBed(520, 1020, 1, {mood: 'sad'}),
    // sitting on the edge of his bed, by his feet (the mattress top is 110 over the floor)
    ...mum(690, 1020, {pose: 'sitEdge', flip: true, mood: 'worried'}),
    floor(140, 860, 1020),
  ]},
  {id: 'love', spread: 7, hold: 40, right: [
    C('"Love is the only thing', 500, R(3), 64, INK, {mark: 'love'}),
    C('that multiplies', 500, R(5), 76, RED),
    C('when you share it."', 500, R(7), 64),
    heart(500, R(9) - 46, 1.3, RED), times(370, R(9) - 46 + 7 * 1.3, 22), ...divide(630, R(9) - 46 + 7 * 1.3, 24),
  ]},
  {id: 'meaning', spread: 7, hold: 40, right: [
    ...mk('meaning', boyHead(700, 1020, 70, {mood: 'worried'})),
    C('?', 800, 930, 80, RED),
    T("He didn't know what", X0, R(13), 54, INK),
    T('"multiplies" meant.', X0, R(14), 58, RED),
  ]},

  // 8 — "you only have two arms"; she held him with both. The crying, Mom in the shower
  {id: 'arms', spread: 8, hold: 30, left: [
    ...mk('arms', askingBoy()),
    ...crib(760, 1000, 0.8, sister(760, 1000 - 134, {s: 0.85})),
    floor(140, 880, 1000),
    ...wordsOver(LAP.bx, boyTop(LAP.g), [['But you only', 42], ['have two arms...', 42, RED]], {x0: 130, x1: 520}),
  ]},
  {id: 'laughed', spread: 8, hold: 40, left: [
    T('Mom laughed...', X0, R(14), 56, INK, {mark: 'laughed'}),
    // she comes and wraps him in both arms: one round his shoulders, one round his middle
    ...hugBoth(),
    T('and opened both arms for him.', X0, R(15), 56, RED),
  ]},
  {id: 'crying', spread: 8, hold: 10, right: [
    T('One morning, the baby was crying,', X0, R(2), 50, INK, {mark: 'crying'}),
    T('and Mom was in the shower.', X0, R(3), 50),
    ...door({x: 740, y: 1020, s: 1.1}),
    // the shower behind the door: steam curling out over its top
    {d: 'M700 700 q-14 -24 0 -48 q14 -24 0 -48 M750 690 q-14 -24 0 -48 q14 -24 0 -48 M800 700 q-14 -24 0 -48 q14 -24 0 -48', w: 4, color: '#9cc3e0'},
    ...crib(360, 1020, 1, sister(360, 1020 - 165, {s: 1.05, crying: true})),
    burst(560, 760, 1, RED),
    floor(140, 860, 1020),
  ]},
  {id: 'crumpled', spread: 8, hold: 40, right: [
    T('He looked into the crib. Her little', X0, R(14), 48, INK, {mark: 'crumpled'}),
    T('face was red and crumpled.', X0, R(15), 50, RED),
  ]},

  // 9 — he sang her the only song he knew; she stopped crying; her first smile, for him
  {id: 'sang', spread: 9, hold: 20, left: [
    T('So he sang her the only song', X0, R(2), 54, INK, {mark: 'sang'}),
    T('he knew. The one Mom used', X0, R(3), 54),
    T('to sing to him.', X0, R(4), 54),
    ...crib(330, 1040, 1, sister(330, 1040 - 165, {s: 1.05, awake: true})),
    ...boy(680, 1040, {flip: true, mood: 'smile'}),
    ...notes(560, 680, 0.8), ...notes(490, 600, 0.6),
    floor(140, 860, 1040),
  ]},
  {id: 'stopped', spread: 9, hold: 40, left: [
    T('She stopped crying.', X0, R(15), 62, RED, {mark: 'stopped'}),
  ]},
  {id: 'smile', spread: 9, hold: 60, right: [
    T('And then she smiled.', X0, R(2), 62, INK, {mark: 'smile'}),
    ...sister(500, 720, {s: 3.2, awake: true, smile: true}),
    heart(250, 560, 1.1, RED), heart(760, 520, 1.4, RED),
    T('Her very first smile...', X0, R(14), 58, INK),
    T('and it was for him.', X0, R(15), 62, RED),
  ]},

  // 10 — she grabbed his finger and held on; she always looked for him
  {id: 'grab', spread: 10, hold: 30, left: [
    T('She grabbed his finger.', X0, R(2), 62, INK, {mark: 'grab'}),
    T('And held on.', X0, R(3), 62, RED),
    // he kneels by her on her blanket; her tiny hand comes out of the wrap and holds his finger
    ...grabScene(),
  ]},
  {id: 'nobody', spread: 10, hold: 50, left: [
    T('Nobody had ever held on', X0, R(15), 58, INK, {mark: 'nobody'}),
    T('to him like that.', X0, R(16), 58, RED),
  ]},
  {id: 'looked', spread: 10, hold: 10, right: [
    T('After that, she always', X0, R(2), 62, INK, {mark: 'looked'}),
    T('looked for him.', X0, R(3), 62),
    ...door({x: 230, y: 1040, s: 1.1}),
    ...boy(400, 1040, {mood: 'grin', pose: 'cheer'}),
    ...mumWithBaby(690, 1040, {flip: true, awake: true, mood: 'smile'}),
    floor(140, 860, 1040),
  ]},
  {id: 'kicked', spread: 10, hold: 40, right: [
    ...mk('kicked', [burst(800, 790, 1, RED)]),
    T('When he came home, she kicked', X0, R(15), 50, INK),
    T('her legs and squealed.', X0, R(16), 54, RED),
  ]},

  // 11 — funny faces; clapping and gentle; only he could make it stop
  {id: 'faces', spread: 11, hold: 20, left: [
    T('She laughed at his funny', X0, R(2), 60, INK, {mark: 'faces'}),
    T('faces. Only his.', X0, R(3), 60, RED),
    ...boy(300, 1020, {mood: 'grin', pose: 'cheer'}),
    ...crib(640, 1020, 0.9, sister(640, 1020 - 150, {s: 0.95, awake: true})),
    T('ha ha!', 700, 770, 46, RED, {center: true}),
    floor(140, 860, 1020),
  ]},
  {id: 'taught', spread: 11, hold: 40, left: [
    T('He taught her to clap.', X0, R(15), 56, INK, {mark: 'taught'}),
    T('She taught him to be gentle.', X0, R(16), 56, RED),
  ]},
  {id: 'only', spread: 11, hold: 50, right: [
    T('And when she cried,', X0, R(2), 62, INK, {mark: 'only'}),
    T('sometimes... only he', X0, R(3), 62),
    T('could make it stop.', X0, R(4), 62, RED),
    ...crib(400, 1040, 1.1, sister(400, 1040 - 180, {s: 1.15})),
    ...boy(720, 1040, {flip: true, mood: 'smile'}),
    ...notes(600, 700, 0.7),
    floor(140, 860, 1040),
  ]},

  // 12 — someone new to love, who loved him; he drew his family again, and the lines
  {id: 'away', spread: 12, hold: 10, left: [
    T("She hadn't taken his love away.", X0, R(2), 52, INK, {mark: 'away'}),
    ...boy(320, 1000, {mood: 'grin'}),
    ...sister(620, 1000 - 40 * 1.4, {s: 1.4, awake: true, smile: true}),
    floor(140, 860, 1000),
  ]},
  {id: 'new', spread: 12, hold: 20, left: [
    ...mk('new', [heart(470, 560, 1.4, RED)]),
    T('She was someone new to love.', X0, R(14), 54, INK),
  ]},
  {id: 'loved', spread: 12, hold: 40, left: [
    ...mk('loved', [heart(540, 470, 1, RED)]),
    T('And someone new... who loved him.', X0, R(15), 50, RED),
  ]},
  {id: 'again2', spread: 12, hold: 20, right: [
    T('That night, he drew his family', X0, R(2), 54, INK, {mark: 'again2'}),
    T('again. Four people this time.', X0, R(3), 54),
    ...familyDrawing(140, 400, 720, 640, FOUR, {figureH: 230, sunTucked: true}),
  ]},
  {id: 'lines', spread: 12, hold: 40, speed: 0.8, right: [
    ...mk('lines', familyDrawing(140, 400, 720, 640, FOUR, {figureH: 230, arcs: true, count: true, sun: false}).slice(-12)),
    T('One line for every love.', X0, R(15), 56, RED),
  ]},

  // 13 — three lines before, six now; "I know what multiplies means"
  {id: 'count', spread: 13, hold: 30, left: [
    T('Before, there were', X0, R(2), 60, INK, {mark: 'count'}),
    T('three lines.', X0, R(3), 60),
    ...familyDrawing(150, 330, 540, 340, THREE, {arcs: true, count: true, sun: false, figureH: 130}),
    C('3', 790, 560, 140, RED),
  ]},
  {id: 'six', spread: 13, hold: 40, left: [
    T('Now there were six.', X0, R(10), 66, RED, {mark: 'six'}),
    ...familyDrawing(150, 850, 540, 340, FOUR, {arcs: true, count: true, sun: false, figureH: 130}),
    C('6', 790, 1080, 140, RED),
  ]},
  {id: 'knows', spread: 13, hold: 50, right: [
    ...mk('knows', boy(330, 1040, {mood: 'grin', pose: 'cheer'})),
    ...mum(680, 1040, {flip: true, mood: 'grin'}),
    floor(140, 860, 1040),
    ...wordsOver(330, boyTop(1040), [['Mom, I know what', 42], ['multiplies means!', 42, RED]], {x0: 130, x1: 620}),
  ]},

  // 14 — what he lost, what he gained; love doesn't divide, it multiplies
  {id: 'lost', spread: 14, hold: 10, left: [
    T('He lost a few bedtime stories.', X0, R(2), 52, INK, {mark: 'lost'}),
    T('A few Saturdays in the park.', X0, R(3), 52),
  ]},
  {id: 'gained', spread: 14, hold: 30, left: [
    T('But he gained a sister.', X0, R(5), 58, INK, {mark: 'gained'}),
    T('And more love than his', X0, R(6), 58, RED),
    T('page could hold.', X0, R(7), 58, RED),
    ...boy(380, 1120, {mood: 'grin'}),
    ...sister(640, 1120 - 40 * 1.3, {s: 1.3, awake: true, smile: true}),
    heart(250, 820, 1, RED), heart(780, 760, 1.2, RED), heart(520, 700, 0.8, RED), heart(840, 980, 0.7, RED),
    floor(140, 860, 1120),
  ]},
  {id: 'nobody2', spread: 14, hold: 20, right: [
    C('When someone new joins', 500, R(3), 62, INK, {mark: 'nobody2'}),
    C('your family...', 500, R(4), 62),
    C("nobody's slice gets smaller.", 500, R(6), 62, RED),
  ]},
  {id: 'end', spread: 14, hold: 60, right: [
    C("Love doesn't divide.", 500, R(10), 76, INK, {mark: 'end'}),
    C('It multiplies.', 500, R(12), 96, RED),
    heart(500, R(14) - 10, 1.6, RED),
  ]},
];

/** the pencil's pace per step (>1 faster): the busy pages drawn a little quicker */
const PACE: Record<string, number> = {hook2: 1.2, stories: 1.3, park: 1.2, asleep: 1.3, found: 1.2, sang: 1.2, looked: 1.2, faces: 1.2, only: 1.2};
/** every step's drawing kept clear of its page's writing; pages laid out by hand keep their places */
const WRITTEN = new Set(['title', 'drew', 'evening', 'middle', 'corner', 'love', 'cake', 'slice', 'small', 'again2', 'lines', 'count', 'six', 'gained', 'nobody2', 'end', 'grab', 'arms', 'laughed', 'nobody', 'smile']);
const spaced = (steps: Step[]): Step[] => {
  const writing = (spread: number, side: 'left' | 'right') => steps.filter((x) => x.spread === spread).flatMap((x) => (x[side] ?? []).filter((it) => it.text !== undefined));
  return steps.map((st) => WRITTEN.has(st.id) ? st : ({
    ...st,
    ...(st.left ? {left: clearOfWriting(st.left, writing(st.spread, 'left'))} : {}),
    ...(st.right ? {right: clearOfWriting(st.right, writing(st.spread, 'right'))} : {}),
  }));
};
/** the voice starts when the pencil writes the line, not when it begins the drawing before it */
const voiceOnWriting = (st: Step): Step => {
  const fix = (items?: DrawItem[]): DrawItem[] | undefined => {
    if (!items) return items;
    const mi = items.findIndex((i) => i.mark);
    if (mi < 0 || items[mi].text) return items;
    const ti = items.findIndex((i, k) => k > mi && i.text && (i.size ?? 60) >= 48);
    if (ti < 0 || ti === mi + 1) return items;
    const mark = items[mi].mark;
    return items.map((i, k) => (k === mi ? {...i, mark: undefined} : k === ti ? {...i, mark} : i));
  };
  return {...st, left: fix(st.left), right: fix(st.right)};
};
export const STEPS: Step[] = spaced(STEPS_DRAWN).map(voiceOnWriting).map((s) => (PACE[s.id] ? {...s, speed: (s.speed ?? 1) * PACE[s.id]} : s));

/** the Shorts / Reels cut (vertical, under 3:00): the core of the story, the lines below */
export const SHORT_IDS = [
  'hook', 'hook2', 'drew', 'news', 'news2', 'home', 'loud', 'shh', 'cake', 'slice', 'small',
  'evening', 'middle', 'corner', 'found', 'love', 'crying', 'sang', 'stopped', 'smile', 'grab', 'nobody',
  'away', 'new', 'loved', 'again2', 'lines', 'count', 'six', 'knows', 'nobody2', 'end',
];
const shortSpreads = [...new Set(STEPS.filter((s) => SHORT_IDS.includes(s.id)).map((s) => s.spread))];
export const SHORT_SPREADS = shortSpreads.length;
export const SHORT_STEPS: Step[] = STEPS.filter((s) => SHORT_IDS.includes(s.id)).map((s) => ({
  ...s,
  spread: shortSpreads.indexOf(s.spread),
  hold: Math.min(s.hold ?? 45, s.id === 'end' ? 30 : 6),
  speed: (s.speed ?? 1) * 2.5,
  flip: Math.min(s.flip ?? 34, 16),
  pause: Math.min(s.pause ?? 6, 8),
  // the short cut turns one page at a time
  flipThrough: undefined,
}));
