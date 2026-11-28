// A test reel for the ambient life (ambient.ts), one film after another like DeskLab:
// - 'one': an explicit desk (mug bottom right, pencil and tea light on the left), each effect alone
//   then together: steam, shavings, window light, rain light / medium / heavy, a lightning strike on
//   a story mark, the tea light catching (the light moves to it), a moth on a story mark, then
//   everything at once across a page turn;
// - 'two': a shuffled kitchen desk (propSeed 3: mug bottom left, tea light top left, the pencil's
//   tip lower), everything at once, a moth from a seed, a riffle;
// - 'walnut': today's walnut desk, steam and shavings at the mockup's places;
// - one short film per window shape (and the four places).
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

export const AMBIENT_LAB_FILMS = (layout: BookLayout): {name: string; film: BookFilm}[] => [
  {name: 'one', film: one},
  {name: 'two', film: two(layout === 'wide')},
  {name: 'walnut', film: walnut},
  ...shapes.map(([s, a]) => ({name: `window ${s}, ${a}`, film: win(s, a)})),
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
