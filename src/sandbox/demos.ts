// One-click demos for the sandbox's sections: each step of the approved mockup lab (the snapshot of
// 2026-11-27, pencil-stories-mockups-snapshot-2026-11-27/page, sections 0 to 6) as a set of
// settings, with the lab's own label and order and its caption, shortened. A demo sets everything
// its step needs (and the page move or drawing it plays on) and resets only its own section's other
// settings, so leftovers do not spoil it; the desk, its objects and the main object stay as they are
// unless the step is about them.
//
// not possible yet:
// - 0 "Flip-through forward" and "Bulk turn back" appear twice in the lab's clip (segments 8, 9):
//   the same moves as 2 and 3, so they are not repeated here.
// - 2b "Hard switch (the blink)": the lab shows a one-frame jump to show what to avoid; the sandbox's
//   fades are at least 24 frames (lightChange fadeFrames >= 24), so this demo is the shortest fade
//   allowed, not a one-frame blink (as the lab says it should be).
// - 3b "Props, cover and paper as settings" has no steps in the lab (it is a set of switches); its
//   switches are the Desk and Main object settings, with two demos below (shuffle, coffee spots).
// - 6 "Sketchbook, one page": there is no one-page spiral sketchbook; the nearest is the one-page
//   pad (kraft board, rings along the top), used here.
import {mainObjectSchema, moveSchema, sandboxSchema, type SandboxProps} from '../book/sandboxSchema';
import {deskSpots} from '../book/theme';
import {sandboxFilm} from '../book/Sandbox';
import {toByHand, infoOf} from './model';

export type Demo = {id: string; label: string; note: string; apply: (d: SandboxProps) => void};
type Sec = 'mainObject' | 'drawing' | 'pencilTricks' | 'pageMoves' | 'camera' | 'light' | 'desk' | 'ambient';

// zod hands back the same default objects on every parse: every parsed value is copied before it is
// changed, so a demo never edits the schema's own defaults
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const parse = (v: unknown) => copy(sandboxSchema.parse(v));
const DEF = () => parse({});
type Move = SandboxProps['pageMoves']['moves'][number];
const move = (m: Record<string, unknown>) => copy(moveSchema.parse(m)) as Move;
const LINE = 'His best run yet. Forty days.';
/** a drawing to watch: the character and a line of handwriting (kept if already there) */
const story = (d: SandboxProps) => {
  if (d.drawing.character === 'none') d.drawing.character = 'man';
  if (!d.drawing.handwriting.trim()) d.drawing.handwriting = LINE;
};
/** the light: one mood, no changes */
const mood = (d: SandboxProps, m: string) => {
  d.light = parse({light: {light: 'mood light', look: {mood: m}}}).light;
};
/** an object on the desk if it is not there yet (the desk goes "by hand" from exactly what lies there) */
const ensure = (d: SandboxProps, id: string, x: number, y: number, rot = 0) => {
  if (deskSpots(sandboxFilm(d)).some((s) => s.id === id)) return;
  const q = toByHand(d, infoOf(d));
  const o = q.desk.objects as Extract<SandboxProps['desk']['objects'], {layout: 'by hand'}>;
  o.placed.push({object: id as never, x, y, turnDegrees: rot});
  d.desk = q.desk;
};
const ambientOff = (d: SandboxProps) => { d.ambient = DEF().ambient; };
/** a page that stays long enough for an effect that takes its time */
const holdFor = (d: SandboxProps, frames: number) => { d.pageMoves.holdAfterDrawing = Math.min(300, Math.max(d.pageMoves.holdAfterDrawing, frames)); };
/** the desk by hand, with one object put where the demo needs it (any other of its kind taken off) */
const putAside = (d: SandboxProps, id: string, x: number, y: number, rot = 0) => {
  const q = toByHand(d, infoOf(d));
  const o = q.desk.objects as Extract<SandboxProps['desk']['objects'], {layout: 'by hand'}>;
  o.placed = o.placed.filter((p) => p.object !== id);
  o.placed.push({object: id as never, x, y, turnDegrees: rot});
  d.desk = q.desk;
};
/** a stained sheet turned so its top right corner lies free beside the book, in the picture (the desks' own
 *  sheets all reach under the book or out of the frame) */
const sheetAside = (d: SandboxProps) => putAside(d, 'sheet-stained', -1560, 1117, 25);
/** the desk by hand with just these objects (id, x, y, turn, and its size when not 1), the walnut desk's own pieces taken off:
 *  for a demo that is about the objects laid round the book */
const layOut = (d: SandboxProps, spots: [string, number, number, number, number?][]) => {
  d.desk = {...d.desk, objects: {layout: 'by hand', seed: 1, named: [],
    placed: spots.map(([id, x, y, turnDegrees, size]) => ({object: id as never, x, y, turnDegrees, ...(size ? {size} : {})}))}};
};
/** the mug to the right of the book, where the whole cup is in the picture */
const mugAside = (d: SandboxProps) => putAside(d, 'mug', 1262, 1050);
const tricksOff = (d: SandboxProps) => { d.pencilTricks = DEF().pencilTricks; };
/** the planned camera only pushes in on a page held long enough */
const planned = (d: SandboxProps, c: Record<string, unknown> = {}) => {
  d.camera = parse({camera: {mode: 'planned', ...c}}).camera;
  d.pageMoves.holdAfterDrawing = Math.max(d.pageMoves.holdAfterDrawing, 150);
};
/** a mood change across the first page turn: `at` = where the fade's middle lies, frames from the
 *  turn's middle (the default page change takes 34 frames, so its middle is 17 in) */
const across = (fade: number, at: number) => ({fadeFrames: fade, leadFrames: Math.round(fade / 2 - 17 - at)});
const turnOnce = (d: SandboxProps) => { d.pageMoves.moves = [move({move: 'page change', direction: 'forward'})]; };

export const DEMOS: Partial<Record<Sec, Demo[]>> = {
  /* 0. What the book can already do (the BookLab clip's moves) */
  pageMoves: [
    {id: 'move-page-forward', label: 'Page turn forward', note: 'One sheet folds over from its corner, with a highlight along the fold and a soft shadow beneath.',
      apply: (d) => { d.pageMoves.moves = [move({move: 'page change', direction: 'forward', framesPerTurn: 34})]; }},
    {id: 'move-flip-forward', label: 'Flip-through forward', note: 'Many sheets fan over the spine one after another, for time passing.',
      apply: (d) => { d.pageMoves.moves = [move({move: 'flip-through', direction: 'forward', spreads: 3, sheets: 18, frames: 75})]; }},
    {id: 'move-bulk-back', label: 'Bulk turn back', note: 'One thick block of pages swings back over the spine in a single move.',
      apply: (d) => { d.pageMoves.moves = [move({move: 'bulk turn', direction: 'back', spreads: 3, frames: 54})]; }},
    {id: 'move-bulk-forward', label: 'Bulk turn forward', note: 'One thick block of pages swings forward over the spine in a single move.',
      apply: (d) => { d.pageMoves.moves = [move({move: 'bulk turn', direction: 'forward', spreads: 3, frames: 54})]; }},
    {id: 'move-flip-back', label: 'Flip-through back', note: 'The sheets fan back the other way, to an earlier page.',
      apply: (d) => { d.pageMoves.moves = [move({move: 'flip-through', direction: 'back', spreads: 3, sheets: 18, frames: 60})]; }},
    {id: 'move-tear-right', label: 'Tear out the right page', note: 'The page rips down by the spine, bends with the pull and slides off, leaving a ragged stub.',
      apply: (d) => { d.pageMoves.moves = [move({move: 'tear or wipe', side: 'right'})]; }},
    {id: 'move-tear-left', label: 'Tear out the left page', note: 'The same tear on the left page; the stub stays in later turns.',
      apply: (d) => { d.pageMoves.moves = [move({move: 'tear or wipe', side: 'left'})]; }},
    // not in the lab
    {id: 'move-three-pages', label: 'Three pages in a row', note: 'Three single page turns, one after another, a short pause between.',
      apply: (d) => { d.pageMoves.moves = [move({move: 'page change', direction: 'forward', spreads: 3, framesBetweenTurns: 6})]; }},
  ],

  /* 1. A moving camera for the 16:9 cut */
  camera: [
    {id: 'camera-locked', label: 'Today: locked frame', note: 'How the wide video looks today: one still frame of the whole book.',
      apply: (d) => { story(d); d.camera = {mode: 'locked'}; }},
    {id: 'camera-push-in', label: 'Push in', note: 'As the pencil starts, the camera eases in on its page and settles at a slight tilt.',
      apply: (d) => { story(d); planned(d, {speed: 'normal', tiltDegrees: 1.5}); }},
    {id: 'camera-follow', label: 'Follow the pencil', note: 'The camera drifts down the page a little ahead of the pencil, closer on the big line, wider on the drawing.',
      apply: (d) => { story(d); d.drawing.handwritingSize = Math.max(d.drawing.handwritingSize, 90); planned(d, {focus: {frames: 'the pencil'}, leadFrames: 14, drift: 1}); }},
    {id: 'camera-glide', label: 'Glide to the other page', note: 'Crossing the spine, the camera breathes out, dips and leans into the move, then settles.',
      apply: (d) => { story(d); d.drawing.characterPage = 'left'; planned(d, {arc: 1.6}); }},
    {id: 'camera-pull-back', label: 'Pull back for the turn', note: 'Before a page turn the camera pulls back to the whole book, so the turn plays in full view.',
      apply: (d) => { story(d); planned(d); if (!d.pageMoves.moves.length) turnOnce(d); }},
    // not in the lab: the framing over any camera
    {id: 'camera-see-more', label: 'See more of the desk', note: 'The whole picture zoomed out a little, more of the desk round the book.',
      apply: (d) => { d.framing = {zoom: 0.8, x: 0, y: 0}; }},
  ],

  /* 2. Mood lighting that follows the story */
  light: [
    {id: 'light-day', label: 'Neutral day', note: "Today's look: flat, even light for the whole video.", apply: (d) => mood(d, 'day')},
    {id: 'light-lamp', label: 'Evening lamp', note: 'A warm pool of light from the top left, darker towards the edges.', apply: (d) => mood(d, 'lamp')},
    {id: 'light-night', label: 'Night', note: 'The warmth drains into cold blue moonlight.', apply: (d) => mood(d, 'night')},
    {id: 'light-low', label: 'The lowest point', note: 'Darker and almost colourless.', apply: (d) => mood(d, 'low')},
    {id: 'light-grey', label: 'Grey morning', note: 'Flat, washed-out daylight with the colour pulled down.', apply: (d) => mood(d, 'grey')},
    {id: 'light-dawn', label: 'Dawn', note: 'Warm, soft light returns with a pink edge.', apply: (d) => mood(d, 'dawn')},
    /* 2b. Changing mood across a page turn */
    {id: 'light-turn-blink', label: 'Hard switch (the blink)', note: 'What to avoid: the mood jumps in the middle of the turn. Here as short as the sandbox allows (24 frames).',
      apply: (d) => { story(d); turnOnce(d); mood(d, 'lamp'); Object.assign(d.light, {change: {change: 'at a move', atMove: 1, look: {mood: 'night'}, comesFrom: {place: 'varied'}, aim: {aim: 'auto'}, ...across(24, 0)}}); }},
    {id: 'light-turn-ease', label: 'Ease across the turn', note: 'The fade starts as the page lifts and ends just after it lands; the turn covers the change.',
      apply: (d) => { story(d); turnOnce(d); mood(d, 'lamp'); Object.assign(d.light, {change: {change: 'at a move', atMove: 1, look: {mood: 'night'}, comesFrom: {place: 'varied'}, aim: {aim: 'auto'}, ...across(78, 0)}}); }},
    {id: 'light-turn-slow', label: 'Slow burn', note: 'The light changes well before the turn and finishes while the new page is drawn; six seconds.',
      apply: (d) => { story(d); turnOnce(d); mood(d, 'lamp'); Object.assign(d.light, {change: {change: 'at a move', atMove: 1, look: {mood: 'night'}, comesFrom: {place: 'varied'}, aim: {aim: 'auto'}, ...across(180, 9)}}); }},
    {id: 'light-turn-two', label: 'Two changes close together', note: 'Evening to night to the lowest point within three seconds; the fades blend into one slide.',
      apply: (d) => {
        story(d); turnOnce(d); mood(d, 'lamp');
        Object.assign(d.light, {change: {change: 'at a move', atMove: 1, look: {mood: 'night'}, comesFrom: {place: 'varied'}, aim: {aim: 'auto'}, ...across(72, -15)},
          moreChanges: [{atMove: 1, look: {mood: 'low'}, comesFrom: {place: 'varied'}, aim: {aim: 'auto'}, ...across(72, 33)}]});
      }},
  ],

  /* 3. A desk of its own for each story (and 3b's switches) */
  desk: [
    ...([['walnut', 'Walnut desk (today)', 'brown', 'leather', 'plain', "Today's desk: dark walnut, brown leather, plain paper, used notes and pencil shavings."],
      ['kitchen', 'Kitchen table', 'teal', 'cloth', 'ruled', "The mother's story: light oak, a teal cloth cover, ruled paper, crayons and a child's drawing."],
      ['office', 'Office desk', 'navy', 'leather', 'margin', 'A work story: pale laminate, a navy cover, a keyboard, a phone, sticky notes and a staff badge.'],
      ['teen', "Teenager's desk", 'lilac', 'print', 'ruled', "A daughter's story: a pale painted desk, a lilac printed cover, coloured pencils, stickers and a phone."]] as const)
      .map(([desk, label, cover, material, paper, note]): Demo => ({id: `desk-${desk}`, label, note, apply: (d) => {
        d.desk = {...d.desk, desk, top: {texture: "desk's own wood"}, objects: {layout: "desk's own"}};
        d.mainObject = copy(mainObjectSchema.parse({kind: 'notebook', coverColor: cover, coverMaterial: material, paper}));
      }})),
    {id: 'desk-shuffle', label: 'Shuffle the props', note: "3b: the desk's objects dealt from its own library by a seed; another seed, another desk.",
      apply: (d) => { d.desk.objects = parse({desk: {objects: {layout: 'shuffled', seed: 7}}}).desk.objects; }},
    {id: 'desk-coffee', label: 'Coffee spots by the mug', note: '3b: the mug has left a dried ring and a few drops on the desk beside it.',
      apply: (d) => { ensure(d, 'mug', -1330, 1430); d.desk.coffeeSpill = true; }},
    // (new, after the lab's sections 3d and 3e: ten desk things, a baby on the way)
    {id: 'desk-things', label: 'Ten desk things', note: "Reading glasses, an envelope, a ring of keys, a potted plant, coins and a banknote, a postcard, a calculator with its receipt, a school exercise book, a matchbox and an hourglass lie in the two strips beside the book, each turned its own way, every shadow falling down and to the right.",
      apply: (d) => {
        story(d);
        layOut(d, [['glasses', -1180, 100, 90, 0.85], ['envelope', -1180, 400, 90, 0.88], ['keys', -1180, 700, -10], ['potted-plant', -1180, 925, 0, 0.85], ['money', -1180, 1215, 90],
          ['postcard', 1180, 90, 90, 0.95], ['calculator', 1180, 370, 0, 0.8], ['exercise-book', 1180, 650, 0, 0.72], ['matchbox', 1180, 925, 90], ['hourglass', 1180, 1215, 90]]);
      }},
    {id: 'desk-baby', label: 'A baby on the way', note: 'An ultrasound scan, a pregnancy test, knitted socks, a pacifier, a rattle, a baby bottle, a hospital wristband, a onesie, a little knitted hat and a soft bunny lie in the two strips beside the book, each turned its own way, every shadow falling down and to the right.',
      apply: (d) => {
        story(d);
        layOut(d, [['ultrasound', -1180, 215, -3, 0.92], ['hospital-band', -1185, 640, 82], ['baby-hat', -1185, 905, 12], ['rattle', -1185, 1125, -20], ['pacifier', -1185, 1295, 25],
          ['pregnancy-test', 1185, 110, 92, 0.85], ['baby-bottle', 1185, 440, 88, 0.85], ['baby-socks', 1185, 750, 84, 0.85], ['onesie', 1185, 1035, 92, 0.9], ['soft-toy', 1185, 1270, -10, 0.85]]);
      }},
  ],

  /* 4. More things the pencil can do */
  pencilTricks: [
    {id: 'trick-eraser', label: 'Eraser', note: 'The desk eraser rubs a line out, then the pencil writes over it, a faint ghost and crumbs left.',
      apply: (d) => { story(d); tricksOff(d); Object.assign(d.pencilTricks.eraser, {on: true, target: 'handwriting', trace: true, crumbs: true, writeOver: 'Day one.'}); }},
    {id: 'trick-highlighter', label: 'Highlighter', note: 'After the line is written, a marker sweeps over the phrase that carries the point.',
      apply: (d) => { story(d); tricksOff(d); Object.assign(d.pencilTricks.highlighter, {on: true, part: 'Forty days', colour: '#ffe14d'}); if (!d.drawing.handwriting.includes('Forty days')) d.pencilTricks.highlighter.part = ''; }},
    {id: 'trick-wash', label: 'Colour wash', note: 'Watercolour bleeds into a finished outline, fast at first, pigment settling at the edge.',
      apply: (d) => { story(d); tricksOff(d); Object.assign(d.pencilTricks.wash, {on: true, shape: 'ground under the feet', from: 'random', seed: 3}); }},
    {id: 'trick-scribble', label: 'Scribble-out', note: 'An angry zigzag with a heavier line and one hard slash; the frame stays still.',
      apply: (d) => { story(d); tricksOff(d); Object.assign(d.pencilTricks.scribble, {on: true, target: 'character', shakeFrame: false}); }},
  ],

  /* 5. Small ambient life on the desk */
  ambient: [
    {id: 'ambient-steam', label: 'Steam from the mug', note: 'Soft steam drifts up from the coffee, with a faint moving shadow on the notes beside it.',
      apply: (d) => { ambientOff(d); ensure(d, 'mug', -1330, 1430); mood(d, 'lamp'); d.ambient.steam.on = true; }},
    {id: 'ambient-shavings', label: 'Shavings pile up', note: 'Single curls drop from the desk pencil\'s tip like falling leaves and settle beside each other.',
      apply: (d) => { ambientOff(d); story(d); ensure(d, 'pencil', 1080, 180, 72); d.ambient.shavings = {...d.ambient.shavings, on: true, when: {timing: 'spread over the film', count: 8, seed: 1}}; }},
    {id: 'ambient-window-rain', label: 'Window light and rain', note: 'Moonlight through a window; rain runs down the glass in soft shadows; lightning flashes twice.',
      apply: (d) => { ambientOff(d); mood(d, 'night'); Object.assign(d.ambient.window, {on: true, rain: 'medium', strength: 0.2}); d.ambient.storm = {...d.ambient.storm, on: true, when: {timing: 'spread over the film', count: 2, seed: 1}}; }},
    {id: 'ambient-window-snow', label: 'Window light and snow', note: 'The same window on a snowy night, its light cooler and a little brighter; crystals and specks fall past the glass, a thin ridge of snow builds on each pane\'s lower edge.',
      apply: (d) => { ambientOff(d); mood(d, 'night'); Object.assign(d.ambient.window, {on: true, weather: 'snow', snowAmount: 'medium', wind: 'gentle', flakeSize: 'mixed', settle: true, strength: 0.2}); }},
    {id: 'ambient-candle-moth', label: 'Candle and a moth', note: 'A tea light for night scenes: the flame and its warm pool waver; a moth circles it once.',
      apply: (d) => { ambientOff(d); ensure(d, 'candle', -1190, 900); mood(d, 'night'); d.desk.waxSpill = true; d.ambient.teaLight.on = true; d.ambient.moth = {...d.ambient.moth, on: true, when: {timing: 'spread over the film', count: 1, seed: 1}}; }},
    {id: 'ambient-dawn', label: 'All together, at dawn', note: 'Everything on at its quiet strength: dawn light through the window, steam, shavings.',
      apply: (d) => {
        ambientOff(d); story(d); ensure(d, 'mug', -1330, 1430); ensure(d, 'pencil', 1080, 180, 72); mood(d, 'dawn');
        Object.assign(d.ambient.window, {on: true, strength: 0.16}); d.ambient.steam.on = true;
        d.ambient.shavings = {...d.ambient.shavings, on: true, when: {timing: 'spread over the film', count: 4, seed: 2}};
      }},
    // (new, after the lab's section 5: 5b the watch, 5c the phone, 5d the beam and the dust)
    {id: 'ambient-watch', label: 'A watch keeps the story\'s time', note: 'A wristwatch beside the book ticks; as the first page turns, its hands swing forward an hour and a half.',
      apply: (d) => {
        ambientOff(d); story(d); ensure(d, 'watch', -1176, 700, 6); mood(d, 'lamp');
        d.ambient.watch = {time: '21:40', seconds: 'tick'};
        d.ambient.change = {...copy(d.ambient.change), change: 'at a move', atMove: 1, steam: 'keep', windowLight: 'keep', rain: 'keep', teaLight: 'keep', fadeFrames: 60,
          windowColour: {colour: 'keep'}, shavings: 0, lightning: 0, moths: 0, seed: 1, watchTime: '23:10', watchSwingFrames: 48} as never;
      }},
    {id: 'ambient-phone', label: 'A phone lights up', note: 'The teen desk\'s phone buzzes, its screen wakes with a missed call, then dims and goes dark; at night its light pools on the desk.',
      apply: (d) => {
        ambientOff(d); d.desk = parse({desk: {desk: 'teen'}}).desk; mood(d, 'night');
        d.ambient.phone = {...d.ambient.phone, on: true, message: 'missed call', when: {timing: 'spread over the film', count: 1, seed: 1}};
      }},
    // (new, after the lab's section 3c: Christmas on the desk)
    {id: 'ambient-christmas', label: 'Christmas on the desk', note: 'A sprig of pine, a string of fairy lights, a candy cane, a wrapped present and a glass bauble lie beside the book; at night the lights are the one warm thing, each bulb swelling and dimming on its own slow rhythm.',
      apply: (d) => {
        ambientOff(d); story(d); mood(d, 'night');
        // the strip left of the book, clear of the walnut desk's own paperclip, mug and coffee ring (the lab's spots)
        ensure(d, 'pine-sprig', -1190, 84, 9); ensure(d, 'fairy-lights', -1176, 492, -5); ensure(d, 'candy-cane', -1190, 752, 24);
        ensure(d, 'present', -1180, 992, -9); ensure(d, 'bauble', -1196, 1146, 150);
        Object.assign(d.desk, {caneStripes: 'red', presentPaper: 'red', presentRibbon: 'gold', sprigCone: true, baubleColour: 'red', lightBulbs: 'multicolour', lightsOn: true, lightsTwinkle: true});
      }},
    // (new, after the lab's section 5e to 5g: a cloud and the lamp, a draught, the coffee)
    {id: 'ambient-cloud', label: 'A cloud passes', note: 'By day a soft, slightly cool shade slides across the desk, the book and the page and away again; it has no edge you could point at, and starts and ends outside the picture.',
      apply: (d) => { ambientOff(d); story(d); mood(d, 'day'); holdFor(d, 480); d.ambient.cloud = {...d.ambient.cloud, on: true}; }},
    {id: 'ambient-lamp-dip', label: 'The lamp dips', note: 'By the lamp the light dims and warms for a moment, three quick dips and a small one later (a sag and a brown-out are the other kinds); nothing moves, so every shadow stays where it was.',
      apply: (d) => { ambientOff(d); story(d); mood(d, 'lamp'); holdFor(d, 150); d.ambient.flicker = {...d.ambient.flicker, on: true}; }},
    {id: 'ambient-draught-sheet', label: 'A draught lifts a sheet\'s corner', note: 'A loose sheet lies with one corner free beside the book. A breath of air lifts it, curling more towards the tip, its face catching the light and its shadow growing under it; it settles back with a small second lift.',
      apply: (d) => { ambientOff(d); story(d); mood(d, 'lamp'); holdFor(d, 240); sheetAside(d); d.ambient.draught = {...d.ambient.draught, on: true, what: 'a loose sheet'}; }},
    {id: 'ambient-draught-page', label: 'A draught lifts the page corner', note: 'The outer bottom corner of the page being drawn on lifts, with what is drawn there; under it the next page. It lifts less readily than a loose sheet: keep it for a beat that wants it (it never runs across a page turn).',
      apply: (d) => { ambientOff(d); story(d); mood(d, 'lamp'); holdFor(d, 300); d.pageMoves.moves = []; d.ambient.draught = {...d.ambient.draught, on: true, what: 'the page corner'}; }},
    {id: 'ambient-coffee', label: 'Coffee going down', note: 'The mug beside the book is drunk from as the story goes on: its level follows the story\'s time (the watch\'s), the steam thins as it cools, the inside of the cup keeps a mottled film where the coffee stood, and at the end only the dregs are left.',
      apply: (d) => {
        ambientOff(d); story(d); mood(d, 'lamp'); holdFor(d, 450); mugAside(d);
        d.ambient.coffee = {...d.ambient.coffee, on: true, ring: false};
        d.ambient.watch = {time: '21:40', seconds: 'tick'};
      }},
    {id: 'ambient-dust-lamp', label: 'Dust in the lamp\'s light', note: 'Specks of dust float in the lamp\'s pool of light, glinting as they turn; outside the light they fade away.',
      apply: (d) => { ambientOff(d); story(d); mood(d, 'lamp'); d.ambient.dust = {...d.ambient.dust, on: true}; }},
    {id: 'ambient-beam-dust', label: 'A window beam, dust in it', note: 'A slanting beam of dawn light from the window; the dust takes it as its light and is seen only inside it.',
      apply: (d) => { ambientOff(d); story(d); mood(d, 'dawn'); d.ambient.beam = {...d.ambient.beam, on: true}; d.ambient.dust = {...d.ambient.dust, on: true}; }},
    {id: 'ambient-beam-comes-on', label: 'The beam comes on at a page turn', note: 'Dust in the lamp\'s pool; as the first page turns a beam comes in from the window and the dust moves into it.',
      apply: (d) => {
        ambientOff(d); story(d); mood(d, 'lamp'); d.ambient.dust = {...d.ambient.dust, on: true};
        d.ambient.change = {...copy(d.ambient.change), change: 'at a move', atMove: 1, steam: 'keep', windowLight: 'keep', rain: 'keep', teaLight: 'keep', fadeFrames: 90,
          windowColour: {colour: 'keep'}, shavings: 0, lightning: 0, moths: 0, seed: 1, beam: 'on'} as never;
      }},
  ],

  /* 6. Other things to draw on */
  mainObject: [
    {id: 'object-sheets', label: 'Loose sheets', note: 'A stack of loose sheets; each move lays the finished sheet aside.', apply: (d) => { d.mainObject = copy(mainObjectSchema.parse({kind: 'loose sheets'})); }},
    {id: 'object-one-page', label: 'Sketchbook, one page', note: 'One page at a time (the one-page pad: the nearest the sandbox has to a one-page sketchbook).', apply: (d) => { d.mainObject = copy(mainObjectSchema.parse({kind: 'one-page pad'})); }},
    {id: 'object-sketchbook', label: 'Sketchbook, two pages', note: 'A spiral-bound sketchbook open flat, rings down the middle.', apply: (d) => { d.mainObject = copy(mainObjectSchema.parse({kind: 'two-page sketchbook'})); }},
    {id: 'object-art-book', label: 'Art book', note: 'A large, heavy art book with a frame round each plate and a dark linen cover.', apply: (d) => { d.mainObject = copy(mainObjectSchema.parse({kind: 'art book'})); }},
    {id: 'object-canvas', label: 'Canvas', note: 'A stretched canvas lying on the desk, no pages; its "tear" is a wipe.', apply: (d) => { d.mainObject = copy(mainObjectSchema.parse({kind: 'canvas'})); }},
  ],

  /* not in the lab: a few starting points for the drawing */
  drawing: [
    {id: 'drawing-line', label: 'Character and a line', note: 'The man and one line of handwriting on the facing page.',
      apply: (d) => { d.drawing.character = 'man'; d.drawing.handwriting = LINE; }},
    {id: 'drawing-big-line', label: 'A big handwritten line', note: 'Only a large line of handwriting, no character.',
      apply: (d) => { d.drawing.character = 'none'; d.drawing.handwriting = 'Day one. Again.'; d.drawing.handwritingSize = 110; }},
    {id: 'drawing-mother-daughter', label: 'Mother and daughter', note: 'The woman with her daughter beside her, from Missing Piece.',
      apply: (d) => { d.drawing.character = 'woman'; d.drawing.companions = [parse({drawing: {companions: [{character: 'daughter'}]}}).drawing.companions[0]]; }},
    {id: 'drawing-grandpa-says', label: 'Grandpa and a speech bubble', note: 'Grandpa (Never Too Late) with his granddaughter; she speaks in the stories\' speech bubble.',
      apply: (d) => { d.drawing.character = 'grandpa'; d.drawing.expression = 'smile'; d.drawing.companions = [parse({drawing: {companions: [{character: 'daughter', expression: 'grin', mirror: true}]}}).drawing.companions[0]];
        d.drawing.speech = {kind: 'speech bubble', who: 'first companion', line1: '"Draw something,', line2: 'Grandpa."', size: 48, lastLineRed: true}; }},
    {id: 'drawing-thought', label: 'A thought cloud', note: 'Grandpa thinking, in the stories\' thought cloud.',
      apply: (d) => { d.drawing.character = 'grandpa'; d.drawing.speech = {kind: 'thought cloud', who: 'main character', line1: 'Every day.', line2: '', size: 64, lastLineRed: true}; }},
    {id: 'drawing-grandma-teacher', label: 'Grandma and the teacher', note: 'Twelve Notes\' Grandma (grey bun, glasses, a walking stick) beside the teacher (long hair, plum dress).',
      apply: (d) => { d.drawing.character = 'grandma'; d.drawing.expression = 'smile'; d.drawing.companions = [parse({drawing: {companions: [{character: 'teacher', expression: 'smile', mirror: true}]}}).drawing.companions[0]]; }},
    {id: 'drawing-library', label: 'Objects from the library', note: "Grandpa at home: the armchair, the window with the bird feeder, a teacup and the dog, each from the drawing library.",
      apply: (d) => { d.drawing.character = 'grandpa'; d.drawing.characterX = 300; d.drawing.objects = [
        {object: 'window-feeder', page: 'character page', x: 650, y: 700, size: 1, mirror: false},
        {object: 'dog', page: 'character page', x: 640, y: 1100, size: 0.9, mirror: false},
        {object: 'armchair', page: 'other page', x: 400, y: 1100, size: 1, mirror: false},
        {object: 'teacup', page: 'other page', x: 720, y: 1100, size: 0.8, mirror: false}]; }},
    {id: 'drawing-shaky-hand', label: 'A shaky hand getting steadier', note: "A beginner's shaky lines on the first page, steadier with every page turn, steady by the last (Never Too Late).",
      apply: (d) => { d.drawing.character = 'man'; d.drawing.handwriting = 'Day one.'; d.drawing.shakiness = 1; d.drawing.shakinessAtEnd = 0;
        d.pageMoves.moves = [move({move: 'page change', direction: 'forward', spreads: 1}), move({move: 'page change', direction: 'forward', spreads: 1}), move({move: 'page change', direction: 'forward', spreads: 1})]; }},
  ],
};

/** a demo applied to a copy of the settings, filled in and checked by the schema */
export const withDemo = (p: SandboxProps, demo: Demo): SandboxProps => {
  const d = JSON.parse(JSON.stringify(p)) as SandboxProps;
  demo.apply(d);
  return sandboxSchema.parse(d);
};
