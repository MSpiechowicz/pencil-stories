// A test reel for the surfaces (surface.ts, Surfaces.tsx), one film after another like DeskLab:
// every surface walks through every move, forward and back (a page change, a flip-through, a bulk
// turn, a tear or a wipe), with a drawing on every page so each move's first and last frames can be
// checked against the pages under them; then each surface again with its other settings (loose
// sheets straight, piled left, torn across; covers and textures; every canvas cleaner and wipe, water
// and scrubbing, the drawing across the whole width), one under a lamp from the right (every shadow
// must fall to the left), the sketchbook and the pad with the planned 16:9 camera (at real drawing speed) and one on a shuffled office desk (no
// object may lie under the surface). Render "BookLabSurfaces" (16:9) and "BookLabSurfacesTall" (9:16);
// SURFACE_LAB lists each film's first frame in the reel.
import React from 'react';
import {Sequence} from 'remotion';
import type {DrawItem} from '../pencil/draw';
import {INK, RED} from '../pencil/art';
import {stick} from '../pencil/stick';
import {schedule, type Step} from './timeline';
import {Book, type BookFilm, type BookLayout} from './Book';
import {singlePage, type Surface} from './surface';

const T = (text: string, x: number, y: number, size = 72, color = INK): DrawItem => ({text, x, y, size, color});
const pageOf = (n: number, side: 'left' | 'right', label: string): DrawItem[] => [
  T(`${label} ${n}`, 160, 260, 96, side === 'left' ? INK : RED),
  T(side === 'left' ? 'left page' : 'right page', 160, 380, 60),
  ...stick({x: 520, y: 1000, s: 1.1, mood: n % 2 ? 'smile' : 'neutral'}),
];

/** the moves, as BookLab's: a turn, a riffle forward, a block back and forward, a riffle back, a
 *  turn back, a tear of each side, a riffle away and a block back to the torn pages */
const steps = (s: Surface): Step[] => {
  const one = singlePage(s);
  const label = s.kind === 'canvas' ? 'Canvas' : one ? 'Sheet' : 'Spread';
  const at = (id: string, spread: number, extra: Partial<Step> = {}): Step =>
    ({id, spread, hold: 30, speed: 3, left: pageOf(spread, 'left', label), right: one ? [] : pageOf(spread, 'right', label), ...extra});
  const blank = {left: [], right: []};
  return [
    at('start', 0),
    at('turn', 1),
    at('riffle-forward', 6, {flipThrough: {sheets: 5, perSheet: 1, frames: 70}}),
    at('bulk-back', 1, {bulk: {frames: 54}, ...blank}),
    at('bulk-forward', 6, {bulk: {frames: 54}, ...blank}),
    at('riffle-back', 2, {flipThrough: {sheets: 4, perSheet: 1, frames: 60}}),
    at('turn-back', 1, {...blank}),
    at('tear-right', 1, {tear: {side: 'right'}, left: one ? [T('A new page.', 160, 560, 96, RED)] : [], right: one ? [] : [T('A new page.', 160, 560, 96, RED)]}),
    ...(one ? [] : [at('tear-left', 1, {tear: {side: 'left'}, left: [T('Torn too.', 160, 560, 96)], right: []})]),
    at('away', 4, {flipThrough: {sheets: 3, perSheet: 1, frames: 55}, ...blank}),
    at('back', 1, {bulk: {frames: 54}, ...blank}),
  ];
};
/** a canvas film: draw, change, wipe (with these settings), draw again, change back */
const canvasSteps = (s: Surface): Step[] => {
  const one = singlePage(s);
  const at = (id: string, spread: number, extra: Partial<Step> = {}): Step =>
    ({id, spread, hold: 30, speed: 3, left: pageOf(spread, 'left', 'Canvas'), right: one ? [] : pageOf(spread, 'right', 'Canvas'), ...extra});
  return [
    at('start', 0),
    at('change', 1),
    at('wipe', 1, {tear: {side: 'right'}, left: [T('Wiped clean.', 160, 560, 96, RED)], right: []}),
    at('change-back', 0, {left: [], right: []}),
  ];
};

/** `slow`: drawn at real speed with longer holds, so the planned camera has time to push in */
const film = (surface: Surface, o: Partial<BookFilm> = {}, canvas = false, slow = false): BookFilm => {
  const list = canvas ? canvasSteps(surface) : steps(surface);
  const S = schedule(slow ? list.map((x) => ({...x, speed: 1, hold: 90})) : list, [], {}, {surface});
  return {S, spreads: 7, outro: 30, total: S.end + 30, paper: 'margin', surface, ...o};
};

export const SURFACE_LAB_FILMS: {name: string; film: BookFilm}[] = [
  {name: 'loose sheets', film: film({kind: 'sheets'})},
  {name: 'loose sheets: straight, piled left, torn across', film: film({kind: 'sheets', lie: 'straight', pile: 'left', cut: 'across'}, {paper: 'ruled'})},
  {name: 'one-page pad', film: film({kind: 'pad'})},
  {name: 'one-page pad: red leather, 12 pages', film: film({kind: 'pad', cover: {color: 'red', texture: 'leather'}, pages: 12}, {paper: 'grid'})},
  {name: 'two-page sketchbook', film: film({kind: 'sketchbook'}, {paper: 'plain'})},
  {name: 'two-page sketchbook: navy pebbled', film: film({kind: 'sketchbook', cover: {color: 'navy', texture: 'pebbled'}}, {paper: 'dots'})},
  {name: 'art book', film: film({kind: 'artbook'}, {paper: 'plain'})},
  {name: 'art book: mustard leather', film: film({kind: 'artbook', cover: {color: 'mustard', texture: 'leather'}}, {paper: 'plain'})},
  {name: 'canvas: chamois', film: film({kind: 'canvas'}, {}, true)},
  {name: 'canvas: water, scrubbed, sponge', film: film({kind: 'canvas', wipe: {water: true, style: 'scrub', cleaner: 'sponge'}}, {}, true)},
  {name: 'canvas: squeegee from the top, far band first, small', film: film({kind: 'canvas', wipe: {cleaner: 'squeegee', from: 'top', begins: 'far', size: 'small'}}, {}, true)},
  {name: 'canvas: wide brush from the right, large', film: film({kind: 'canvas', wipe: {cleaner: 'brush', from: 'right', size: 'large'}}, {}, true)},
  {name: 'canvas: roller from the bottom, whole width', film: film({kind: 'canvas', drawing: 'spread', wipe: {cleaner: 'roller', from: 'bottom'}}, {}, true)},
  {name: 'pad under a lamp from the right', film: film({kind: 'pad'}, {light: {mood: 'lamp', from: 'right'}})},
  {name: 'loose sheets under a lamp from the right', film: film({kind: 'sheets'}, {light: {mood: 'lamp', from: 'right'}})},
  {name: 'sketchbook with the planned camera', film: film({kind: 'sketchbook'}, {camera: {}}, false, true)},
  {name: 'pad with the planned camera', film: film({kind: 'pad'}, {camera: {}}, false, true)},
  {name: 'loose sheets on a shuffled office desk', film: film({kind: 'sheets'}, {desk: 'office', propSeed: 5})},
  {name: 'art book on the teen desk', film: film({kind: 'artbook'}, {desk: 'teen'})},
];

export const surfaceLab = () => {
  let at = 0;
  return SURFACE_LAB_FILMS.map((x) => { const r = {...x, from: at}; at += x.film.total; return r; });
};
export const SURFACE_LAB = surfaceLab();
export const SURFACE_LAB_TOTAL = SURFACE_LAB.reduce((a, x) => a + x.film.total, 0);

export const SurfaceLab: React.FC<{layout?: BookLayout}> = ({layout = 'wide'}) => (
  <>
    {SURFACE_LAB.map((x, i) => (
      <Sequence key={i} from={x.from} durationInFrames={x.film.total}>
        <Book film={x.film} layout={layout} />
      </Sequence>
    ))}
  </>
);
