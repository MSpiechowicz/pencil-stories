// A small test book for the page turns: an ordinary turn, a riffle forward, a block back, a block
// forward and a riffle back, a right and a left page torn out, with a drawing on every page so the first and last sheets of each
// turn can be checked against the pages under them. Render it as the "BookLab" composition.
import type {DrawItem} from '../pencil/draw';
import {INK, RED} from '../pencil/art';
import {stick} from '../pencil/stick';
import {schedule, type Step} from './timeline';
import type {BookFilm} from './Book';

const T = (text: string, x: number, y: number, size = 72, color = INK): DrawItem => ({text, x, y, size, color});
const pageOf = (n: number, side: 'left' | 'right'): DrawItem[] => [
  T(`Spread ${n}`, 160, 260, 96, side === 'left' ? INK : RED),
  T(side === 'left' ? 'left page' : 'right page', 160, 380, 60),
  ...stick({x: 520, y: 1000, s: 1.1, mood: n % 2 ? 'smile' : 'neutral'}),
];
const at = (id: string, spread: number, extra: Partial<Step> = {}): Step =>
  ({id, spread, hold: 30, speed: 3, left: pageOf(spread, 'left'), right: pageOf(spread, 'right'), ...extra});

export const BOOK_LAB_STEPS: Step[] = [
  at('start', 0),
  at('turn', 1),
  at('riffle-forward', 6, {flipThrough: {sheets: 16, perSheet: 3, frames: 70}}),
  at('bulk-back', 1, {bulk: {frames: 54}, left: [], right: []}),
  at('bulk-forward', 6, {bulk: {frames: 54}, left: [], right: []}),
  at('riffle-back', 2, {flipThrough: {sheets: 12, perSheet: 3, frames: 60}}),
  // tear out the right page, then the left one: the drawings go onto the pages revealed below
  at('tear-right', 2, {tear: {side: 'right'}, left: [], right: [T('A new page.', 160, 260, 96, RED)]}),
  at('tear-left', 2, {tear: {side: 'left'}, left: [T('Torn too.', 160, 260, 96)], right: []}),
  // the stubs travel with their pages: riffle away and swing back
  at('away', 5, {flipThrough: {sheets: 10, perSheet: 2, frames: 55}, left: [], right: []}),
  at('back-to-stubs', 2, {bulk: {frames: 54}, left: [], right: []}),
];

const S = schedule(BOOK_LAB_STEPS);
export const BOOK_LAB: BookFilm = {S, spreads: 7, outro: 30, total: S.end + 30, paper: 'margin'};

// The 16:9 camera at real drawing speed: push in, follow down the left page, glide to the right,
// pull back for a turn; a step with its own (slow, steeper) camera; a tear; a step framing a fixed
// point with a fixed zoom and stronger drift; a riffle and the outro. Render it as "BookLabCamera".
const lines = (n: number, side: 'left' | 'right'): DrawItem[] => [
  T(`Chapter ${n}`, 140, 220, 96, side === 'left' ? INK : RED),
  T('a line of handwriting', 140, 380, 60),
  T('and another one below', 140, 480, 60),
  T('ruled lines must stay crisp', 140, 580, 60),
  ...stick({x: 520, y: 1000, s: 1.1, mood: n % 2 ? 'smile' : 'neutral'}),
];
const cam = (id: string, spread: number, extra: Partial<Step> = {}): Step =>
  ({id, spread, hold: 75, left: lines(spread, 'left'), right: lines(spread, 'right'), ...extra});
export const BOOK_LAB_CAMERA_STEPS: Step[] = [
  cam('open', 0),
  cam('slow-steep', 1, {camera: {speed: 'slow', angle: 3}}),
  cam('tear', 1, {tear: {side: 'right'}, left: [], right: [T('A new page.', 160, 300, 96, RED), T('written after the tear', 160, 440, 60)], hold: 240}),
  cam('point', 2, {camera: {focus: {side: 'right', y: 900}, zoom: 1.5, drift: 2}, hold: 360}),
  cam('riffle', 6, {flipThrough: {sheets: 12, perSheet: 2, frames: 60}, hold: 90}),
];
const SC = schedule(BOOK_LAB_CAMERA_STEPS);
export const BOOK_LAB_CAMERA: BookFilm = {S: SC, spreads: 7, outro: 90, total: SC.end + 90, paper: 'ruled', camera: {}};

// Mood lighting: every named mood from its own place ('varied'), a change across a page turn, a
// slow burn that starts well before its turn, two changes close together, a block turn, a light at
// an explicit point thrown at an explicit angle, then one mood (lamp) moved round the frame so the
// shadows can be seen swinging to the far side. Render it as "BookLabMood".
const md = (id: string, spread: number, light: Step['light'], extra: Partial<Step> = {}): Step =>
  ({id, spread, hold: 90, speed: 2, light, left: lines(spread, 'left'), right: lines(spread, 'right'), ...extra});
const still = (id: string, spread: number, light: Step['light']): Step => ({id, spread, hold: 150, light});
export const BOOK_LAB_MOOD_STEPS: Step[] = [
  md('day', 0, undefined),
  md('lamp-across-turn', 1, {mood: 'lamp'}),
  md('night-slow-burn', 2, {mood: 'night', moodLead: 60, moodFade: 180}),
  md('low', 3, {mood: 'low'}, {right: []}),
  // two changes close together: grey, then dawn starting before grey has finished
  md('grey-then-dawn', 3, {mood: 'grey'}, {left: [], right: lines(3, 'right'), hold: 10}),
  md('dawn-block', 5, {mood: 'dawn', moodLead: 30}, {bulk: {frames: 54}}),
  md('point-and-angle', 5, {mood: 'lamp', from: {x: -600, y: -520}, angle: 30}, {left: [], right: []}),
  still('lamp-top-left', 5, {mood: 'lamp', from: 'top left', angle: 'auto'}),
  still('lamp-right', 5, {mood: 'lamp', from: 'right'}),
  still('lamp-bottom', 5, {mood: 'lamp', from: 'bottom'}),
  still('grey-settled', 5, {mood: 'grey', from: 'varied'}),
];
const SM = schedule(BOOK_LAB_MOOD_STEPS);
export const BOOK_LAB_MOOD: BookFilm = {S: SM, spreads: 7, outro: 90, total: SM.end + 90, paper: 'ruled', light: {mood: 'day'}};
