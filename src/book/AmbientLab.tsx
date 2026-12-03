// A test reel for the ambient life (ambient.ts), one film after another like DeskLab:
// - 'one': an explicit desk (mug bottom right, pencil and tea light on the left), each effect alone
//   then together: steam, shavings, window light, rain light / medium / heavy, a lightning strike on
//   a story mark, the tea light catching (the light moves to it), a moth on a story mark, then
//   everything at once across a page turn;
// - 'two': a shuffled kitchen desk (propSeed 3: mug bottom left, tea light top left, the pencil's
//   tip lower), everything at once, a moth from a seed, a riffle;
// - 'walnut': today's walnut desk, steam and shavings at the mockup's places;
// - one short film per window shape (and the four places);
// - a cloud's shadow by day, the lamp dipping (a flicker, a sag, a brown-out), a draught lifting a
//   sheet's corner (one lift, a flutter) and the page's corner, and the coffee going down (with the
//   story's time, a sip on each story mark, a ring where the mug was set down).
// Render "BookLabAmbient" (16:9, the planned camera on 'two') and "BookLabAmbientTall" (9:16).
// AMBIENT_LAB lists each film's first frame in the reel.
import React from 'react';
import {Sequence} from 'remotion';
import type {DrawItem} from '../pencil/draw';
import {INK, RED} from '../pencil/art';
import {stick} from '../pencil/stick';
import {schedule, type Step} from './timeline';
import {Book, type BookFilm, type BookLayout} from './Book';
import type {WindowPreset, WindowShape} from './ambient';
import type {Framing} from './camera';

const T = (text: string, x: number, y: number, size = 64, color = INK, mark?: string): DrawItem => ({text, x, y, size, color, mark});
/** one line of the lab's notes, on the next line of the page */
let line = 0;
const say = (id: string, spread: number, hold: number, text: string, extra: Partial<Step> = {}, mark?: string): Step =>
  ({id, spread, hold, speed: 3, [line % 2 ? 'right' : 'left']: [T(text, 140, 380 + 120 * Math.floor(line++ / 2), 60, INK, mark)], ...extra});

/* ---------------- desk one: each effect alone, then together ---------------- */
const ONE_STEPS: Step[] = [
  {id: 'open', spread: 0, hold: 20, speed: 4, left: [T('Desk one', 140, 220, 96, RED)], right: [T('Ambient lab', 140, 220, 96, RED)]},
  say('steam', 0, 210, 'steam alone', {ambient: {steam: 1}, light: {mood: 'lamp'}}),
  say('shavings', 0, 240, 'shavings alone', {ambient: {steam: 0, shavings: {count: 3, seed: 2}}}),
  say('window', 0, 180, 'window light', {ambient: {window: {strength: 0.3}}, light: {mood: 'night'}}),
  say('rain-light', 0, 180, 'rain: light', {ambient: {window: {strength: 0.3, rain: 'light'}}}),
  say('rain-medium', 0, 180, 'rain: medium', {ambient: {window: {strength: 0.3, rain: 'medium'}}}),
  say('rain-heavy', 0, 180, 'rain: heavy', {ambient: {window: {strength: 0.3, rain: 'heavy'}}}),
  say('storm', 0, 150, 'lightning', {ambient: {window: {strength: 0.3, rain: 'light'}, storm: {marks: ['flash']}}}, 'flash'),
  say('candle', 0, 180, 'the tea light', {ambient: {window: {strength: 0, rain: 0}, candle: 1}}),
  say('moth', 0, 300, 'a moth', {ambient: {moth: {marks: ['moth']}}}, 'moth'),
  // everything at once, across a page turn
  {id: 'together', spread: 1, hold: 240, speed: 3, light: {mood: 'dawn'}, left: [T('all together', 140, 240)], right: [...stick({x: 520, y: 900, s: 1.1, mood: 'neutral'})],
    ambient: {steam: 1, window: {strength: 0.16, rain: 'light'}, candle: 1, shavings: {count: 2, seed: 5}}},
];
const S1 = schedule(ONE_STEPS);
const ONE_DESK: Partial<BookFilm> = {
  props: [{id: 'mug', x: 1300, y: 1180}, {id: 'pencil', x: -1200, y: 300, rot: 100}, {id: 'candle', x: -1190, y: 900}, {id: 'clip', x: 1200, y: 300, rot: 20}],
  propOptions: {wax: true},
};
const one: BookFilm = {S: S1, spreads: 2, outro: 30, total: S1.end + 30, paper: 'plain', ...ONE_DESK};

/* ---------------- desk two: shuffled, everything at once ---------------- */
const TWO_STEPS: Step[] = [
  {id: 'open', spread: 0, hold: 300, speed: 3, left: [T('Shuffled desk', 140, 220, 96, RED)], right: [...stick({x: 520, y: 900, s: 1.1, mood: 'smile'})]},
  {id: 'riffle', spread: 4, hold: 150, speed: 3, flipThrough: {sheets: 10, frames: 60}, left: [T('after a riffle', 140, 240)]},
];
const S2 = schedule(TWO_STEPS);
const two = (camera: boolean): BookFilm => ({S: S2, spreads: 5, outro: 30, total: S2.end + 30, paper: 'ruled', desk: 'kitchen', propSeed: 3, propsOn: ['candle', 'mug', 'pencil'],
  propOptions: {wax: 2, coffee: true}, light: {mood: 'night'},
  ambient: {steam: 1, shavings: {count: 4, seed: 3}, window: {at: 'left', shape: 'six panes', strength: 0.2, rain: 'light'}, candle: 1, moth: {seed: 4}, storm: {seed: 2, count: 1}}, ...(camera ? {camera: {}} : {})});

/* ---------------- today's walnut desk ---------------- */
const S3 = schedule([{id: 'walnut', spread: 0, hold: 260, speed: 4, left: [T('Walnut desk', 140, 220, 96, RED)]}]);
const walnut: BookFilm = {S: S3, spreads: 1, outro: 0, total: S3.end, paper: 'plain', light: {mood: 'dawn'},
  ambient: {steam: 1, shavings: {count: 5, seed: 1}, window: {strength: 0.16, color: '#ffe2b0'}}};

/* ---------------- each window shape ---------------- */
const SW = schedule([{id: 'w', spread: 0, hold: 120, speed: 6, left: [T('window', 140, 220, 80, RED)]}]);
const shapes: [WindowShape, WindowPreset][] = [['four panes', 'top left'], ['six panes', 'left'], ['arched', 'top'], ['round', 'wide'], ['blinds', 'top left']];
const win = (shape: WindowShape, at: WindowPreset): BookFilm => ({S: SW, spreads: 1, outro: 0, total: SW.end, paper: 'plain', light: {mood: 'night'},
  ambient: {window: {shape, at, strength: 0.35, rain: 'medium'}}});

/* ---------------- a cloud's shadow, the lamp dipping ---------------- */
const quiet = (id: string, hold: number, text: string, extra: Partial<Step> = {}, mark?: string, y = 220): Step =>
  ({id, spread: 0, hold, speed: 6, left: [T(text, 140, y, 80, RED, mark)], ...extra});
const SCL = schedule([quiet('cloud', 520, 'a cloud passes')]);
const cloud: BookFilm = {S: SCL, spreads: 1, outro: 0, total: SCL.end, paper: 'plain', light: {mood: 'day'}, ambient: {cloud: {count: 1}}};
const SLP = schedule([
  quiet('lamp', 60, 'the lamp', {}),
  quiet('flicker', 150, 'a flicker', {ambient: {flicker: {kind: 'flicker', count: 1}}}, undefined, 360),
  quiet('sag', 120, 'a sag', {ambient: {flicker: {kind: 'sag', depth: 0.6, count: 1}}}, undefined, 500),
  quiet('brown-out', 170, 'a brown-out', {ambient: {flicker: {kind: 'brown-out', depth: 0.9, count: 1}}}, undefined, 640),
]);
const lamp: BookFilm = {S: SLP, spreads: 1, outro: 0, total: SLP.end, paper: 'plain', light: {mood: 'lamp'}};

/* ---------------- a draught lifts a corner ---------------- */
// a stained sheet turned so its top right corner lies free beside the book (the desks' own sheets all
// reach under the book or out of the frame, so one is placed: props.ts)
const SHEET = {id: 'sheet-stained' as const, x: -1560, y: 1117, rot: 25};
const SDR = schedule([quiet('draught', 240, 'a draught')]);
/** the 16:9 films close on what they show (the 9:16 picture frames its own way) */
const closeOn = (layout: BookLayout, framing: Framing): Partial<BookFilm> => (layout === 'wide' ? {framing} : {});
const sheetDraught = (gust: 'one lift' | 'flutter', layout: BookLayout): BookFilm => ({S: SDR, spreads: 1, outro: 0, total: SDR.end, paper: 'plain', light: {mood: 'lamp'}, props: [SHEET], sheetsListed: true,
  ...closeOn(layout, {zoom: 2.2, x: -1100, y: 260}), ambient: {draught: {what: 'sheet', gust, count: 1}}});
const PDR = schedule([{id: 'page', spread: 0, hold: 260, speed: 6, right: [T('the corner', 380, 1160, 80, RED)]}]);
const pageDraught = (layout: BookLayout): BookFilm => ({S: PDR, spreads: 1, outro: 0, total: PDR.end, paper: 'ruled', light: {mood: 'lamp'}, ...closeOn(layout, {zoom: 2, x: 560, y: 560}),
  ambient: {draught: {what: 'page', count: 1}}});

/* ---------------- coffee going down ---------------- */
const MUG = {id: 'mug' as const, x: 1262, y: 1050};
const near: Framing = {zoom: 2.4, x: 1000, y: 380};
// with the story's time: the clock jumps forward twice (the level drops with it), empty at 23:30
const SCT = schedule([
  quiet('start', 150, 'the coffee', {}),
  quiet('later', 200, 'later', {ambient: {watch: {time: '22:50', jump: 120}}}, undefined, 360),
  quiet('empty', 240, 'cold', {ambient: {watch: {time: '23:30', jump: 120}}}, undefined, 500),
]);
const coffeeTime = (layout: BookLayout): BookFilm => ({S: SCT, spreads: 1, outro: 0, total: SCT.end, paper: 'ruled', light: {mood: 'lamp'}, props: [MUG], sheetsListed: true, ...closeOn(layout, near),
  ambient: {watch: {time: '21:40'}, coffee: {from: 0.92, to: 0, empty: '23:30'}}});
// a sip on each story mark
const SCS = schedule([
  {id: 'sips', spread: 0, hold: 160, speed: 4, left: [T('one', 140, 220, 80, RED, 'sip1'), T('two', 140, 420, 80, RED, 'sip2'), T('three', 140, 620, 80, RED, 'sip3')]},
]);
const coffeeSips = (layout: BookLayout): BookFilm => ({S: SCS, spreads: 1, outro: 0, total: SCS.end, paper: 'ruled', light: {mood: 'lamp'}, props: [MUG], sheetsListed: true, ...closeOn(layout, near),
  ambient: {coffee: {drain: 'marks', marks: ['sip1', 'sip2', 'sip3'], from: 0.92, to: 0.1}}});
// the mug set down a little way off, a fresh ring where it stood
const SCR = schedule([quiet('ring', 150, 'the cup', {}), quiet('moved', 380, 'set down', {}, 'ring', 360)]);
// (on the desk's own ruled sheet beside the book, so the ring shows as on the notes)
const coffeeRing = (layout: BookLayout): BookFilm => ({S: SCR, spreads: 1, outro: 0, total: SCR.end, paper: 'ruled', light: {mood: 'lamp'}, props: [{id: 'sheet-ruled', x: 1330, y: 880, rot: 14}, MUG], sheetsListed: true, ...closeOn(layout, {zoom: 2, x: 1000, y: 300}),
  ambient: {coffee: {from: 0.7, to: 0.5, ring: {marks: ['ring']}}}});

export const AMBIENT_LAB_FILMS = (layout: BookLayout): {name: string; film: BookFilm}[] => [
  {name: 'one', film: one},
  {name: 'two', film: two(layout === 'wide')},
  {name: 'walnut', film: walnut},
  ...shapes.map(([s, a]) => ({name: `window ${s}, ${a}`, film: win(s, a)})),
  {name: 'cloud', film: cloud},
  {name: 'lamp dips', film: lamp},
  {name: 'draught: sheet', film: sheetDraught('one lift', layout)},
  {name: 'draught: sheet, flutter', film: sheetDraught('flutter', layout)},
  {name: 'draught: page', film: pageDraught(layout)},
  {name: 'coffee: with the time', film: coffeeTime(layout)},
  {name: 'coffee: sips', film: coffeeSips(layout)},
  {name: 'coffee: a ring', film: coffeeRing(layout)},
];
/** each film's name, first frame in the reel and length */
export const ambientLab = (layout: BookLayout) => {
  let at = 0;
  return AMBIENT_LAB_FILMS(layout).map((x) => { const r = {...x, from: at}; at += x.film.total; return r; });
};
export const AMBIENT_LAB_TOTAL = ambientLab('wide').reduce((a, x) => a + x.film.total, 0);

export const AmbientLab: React.FC<{layout?: BookLayout}> = ({layout = 'wide'}) => (
  <>
    {ambientLab(layout).map((x) => (
      <Sequence key={x.name} from={x.from} durationInFrames={x.film.total}>
        <Book film={x.film} layout={layout} />
      </Sequence>
    ))}
  </>
);
