// A test book for the pencil's tricks (effects.ts), at real speed: a chaotic traced erase with the
// pencil writing over the spot, a tidy clean erase without crumbs, an area rubbed out; highlights in
// three colours (part of a line, a whole line, a tilted line); washes from several sides with
// different seeds, one with a rough edge; a scribble without and one with the frame shaking. Then
// a block turn back to the erased spread, and a turn on to the washed one. Render it as
// "BookLabTricks" (16:9, with the camera and a lamp from the right, so shadows fall left) and
// "BookLabTricksTall" (9:16, the default light); "BookLabTricksLocked" is the 16:9 one without the
// camera or the lamp, for frame-to-frame difference checks.
import type {DrawItem} from './draw';
import {INK, RED} from './art';
import {schedule, type Step} from '../book/timeline';
import type {BookFilm} from '../book/Book';

const T = (text: string, x: number, y: number, size = 72, color = INK, mark?: string): DrawItem => ({text, x, y, size, color, mark});
const circ = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
const SKY = 'M150 372 C300 300 520 356 700 312 C800 296 876 330 904 388 C876 470 916 560 872 652 C760 640 640 690 560 690 C420 700 300 650 138 704 C172 600 116 480 150 372Z';
const LEAF = 'M560 1010 C640 900 800 900 860 980 C800 1080 640 1100 560 1010Z';

export const BOOK_LAB_TRICKS_STEPS: Step[] = [
  {id: 'erase', spread: 0, hold: 45,
    left: [
      T('His best run yet.', 150, 300, 66),
      T('Forty days.', 150, 460, 116, RED, 'forty'),
      {erase: {target: 'forty'}},
      T('Day one.', 150, 460, 116),
      T('(chaotic, traced, crumbs)', 150, 600, 48),
    ],
    right: [
      T('a wrong line here', 110, 300, 72, INK, 'wrong'),
      {erase: {target: 'wrong', pattern: 'rows', trace: false, crumbs: false, frames: 110}},
      T('the right one', 110, 300, 72),
      T('(rows, clean, no crumbs)', 110, 400, 48),
      {d: 'M140 600 C260 520 380 700 520 600 S760 560 820 640', w: 6},
      T('rub this area out', 140, 760, 60),
      {erase: {target: {x: 120, y: 540, w: 500, h: 250}, seed: 23}},
      T('(an area, seed 23)', 140, 900, 48),
    ]},
  {id: 'highlight-wash', spread: 1, hold: 60,
    left: [
      T("He hadn't been failing.", 120, 300, 72),
      T('He had been climbing.', 120, 420, 72, INK, 'climb'),
      {highlight: {target: 'climb', part: 'been climbing.'}},
      T('Keep going.', 120, 600, 96, RED, 'keep'),
      {highlight: {target: 'keep', color: '#a5e86c', frames: 50}},
      {text: 'one small step', x: 160, y: 820, size: 64, color: INK, rot: -5, mark: 'step'},
      {highlight: {target: 'step', part: [4, 14], color: '#ff9ec4'}},
    ],
    right: [
      {d: SKY, w: 6, mark: 'sky', speed: 60},
      {d: circ(520, 480, 120), w: 7, mark: 'sun', speed: 60},
      {wash: {target: 'sky', color: '#f3bb93', from: 'left', rough: true, opacity: 0.4}},
      {wash: {target: 'sun', from: 'centre', seed: 3, opacity: 0.6}},
      {d: LEAF, w: 6, mark: 'leaf', speed: 60},
      {wash: {target: 'leaf', color: '#7dbf6a', from: 'random', seed: 17}},
      T('washes: left, centre, random', 150, 1200, 48),
    ]},
  {id: 'scribble', spread: 2, hold: 60,
    left: [
      T('His best run yet.', 150, 300, 66),
      T('Forty days.', 150, 460, 116, RED, 'f40'),
      {scribble: {target: 'f40'}},
      T('He ripped the calendar', 150, 680, 68),
      T('off the wall.', 150, 770, 68),
    ],
    right: [
      T('It did not matter.', 110, 300, 80, INK, 'nm'),
      {scribble: {target: 'nm', shake: true, seed: 9}},
      {d: circ(260, 700, 110), w: 6, mark: 'c1', speed: 60},
      {d: circ(560, 700, 110), w: 6, mark: 'c2', speed: 60},
      {d: circ(410, 960, 110), w: 6, mark: 'c3', speed: 60},
      {wash: {target: 'c1', color: '#8fb8e0', from: 'top', seed: 31}},
      {wash: {target: 'c2', color: '#8fb8e0', from: 'top', seed: 44}},
      {wash: {target: 'c3', color: '#e08f9a', from: 'bottom', seed: 5, frames: 80}},
      T('same side, two seeds; bottom', 110, 1200, 44),
    ]},
  // back past the washed spread to the erased one, then on to the washed one again
  {id: 'back-to-erased', spread: 0, bulk: {frames: 54}, hold: 70},
  {id: 'on-to-washed', spread: 1, hold: 70},
];

const S = schedule(BOOK_LAB_TRICKS_STEPS);
export const BOOK_LAB_TRICKS: BookFilm = {S, spreads: 4, outro: 30, total: S.end + 30, paper: 'margin', camera: {}, light: {mood: 'lamp', from: 'right'}};
/** the same book in the locked whole-desk frame and the default light (for frame-difference checks) */
export const BOOK_LAB_TRICKS_LOCKED: BookFilm = {S, spreads: 4, outro: 30, total: S.end + 30, paper: 'margin'};
export const BOOK_LAB_TRICKS_TALL: BookFilm = {S, spreads: 4, outro: 30, total: S.end + 30, paper: 'margin'};
