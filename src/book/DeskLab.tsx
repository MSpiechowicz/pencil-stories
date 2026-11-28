// A test reel for the scene settings (theme.ts, props.ts): one short still per setting, each its own
// film. Every desk with its own layout, a few shuffled desks, an explicit list, every cover colour
// and type, band and ribbon off, the five papers, and two desks under a lamp from the right (their
// props' shadows must fall to the left). Render it as the "BookLabDesks" composition; frame
// i * DESK_LAB_FRAMES + DESK_LAB_FRAMES - 1 is setting i fully drawn.
import React from 'react';
import {Sequence} from 'remotion';
import type {DrawItem} from '../pencil/draw';
import {INK, RED} from '../pencil/art';
import {stick} from '../pencil/stick';
import {schedule} from './timeline';
import {Book, type BookFilm} from './Book';

const T = (text: string, x: number, y: number, size = 64, color = INK): DrawItem => ({text, x, y, size, color});
const S = schedule([{id: 'lab', spread: 0, hold: 2, speed: 40, left: [T('Desk lab', 160, 260, 96, RED)], right: [...stick({x: 520, y: 1000, s: 1.1, mood: 'smile'})]}]);
export const DESK_LAB_FRAMES = S.end + 2;
const film = (o: Partial<BookFilm>): BookFilm => ({S, spreads: 1, outro: 0, total: DESK_LAB_FRAMES, ...o});

export const DESK_LAB: {name: string; film: BookFilm}[] = [
  {name: 'today (walnut, brown leather, ruled)', film: film({})},
  {name: 'kitchen, teal cloth, ruled', film: film({desk: 'kitchen', cover: {color: 'teal', type: 'cloth'}, paper: 'ruled'})},
  {name: 'office, navy leather, margin', film: film({desk: 'office', cover: {color: 'navy'}, paper: 'margin'})},
  {name: 'teen, lilac print, ruled', film: film({desk: 'teen', cover: {color: 'lilac', type: 'print'}, paper: 'ruled'})},
  {name: 'walnut seed 2, plain', film: film({propSeed: 2, paper: 'plain'})},
  {name: 'kitchen seed 3, grid', film: film({desk: 'kitchen', propSeed: 3, cover: {color: 'oxblood', type: 'card'}, paper: 'grid'})},
  {name: 'office seed 5, woman badge, dots', film: film({desk: 'office', propSeed: 5, propsOn: ['badge'], propOptions: {badge: 'woman'}, cover: {color: 'black'}, paper: 'dots'})},
  {name: 'teen seed 4, propsOff mug, grid', film: film({desk: 'teen', propSeed: 4, propsOff: ['mug'], cover: {color: 'lilac', type: 'card'}, paper: 'grid'})},
  {name: 'teal leather', film: film({cover: {color: 'teal'}})},
  {name: 'navy cloth', film: film({cover: {color: 'navy', type: 'cloth'}})},
  {name: 'lilac card', film: film({cover: {color: 'lilac', type: 'card'}})},
  {name: 'oxblood leather', film: film({cover: {color: 'oxblood'}})},
  {name: 'forest print', film: film({cover: {color: 'forest', type: 'print'}})},
  {name: 'black cloth', film: film({cover: {color: 'black', type: 'cloth'}})},
  {name: 'brown leather, band and ribbon off', film: film({cover: {band: false, ribbon: false}})},
  {name: 'explicit list on walnut', film: film({props: ['mug', 'badge', {id: 'keyboard', x: 1300, y: 60, rot: 4}, 'phone', {id: 'ruler', x: -1000, y: 700, rot: 90}]})},
  {name: 'teen under a lamp from the right', film: film({desk: 'teen', cover: {color: 'lilac', type: 'print'}, light: {mood: 'lamp', from: 'right'}})},
  {name: 'office under a lamp from the right', film: film({desk: 'office', cover: {color: 'navy'}, light: {mood: 'lamp', from: 'right'}})},
  {name: 'kitchen under a lamp from the bottom', film: film({desk: 'kitchen', cover: {color: 'teal', type: 'cloth'}, light: {mood: 'lamp', from: 'bottom'}})},
  {name: 'teen in daylight (shadows as always)', film: film({desk: 'teen', cover: {color: 'lilac', type: 'print'}, light: {mood: 'day', from: 'top left'}})},
];

export const DeskLab: React.FC = () => (
  <>
    {DESK_LAB.map((x, i) => (
      <Sequence key={i} from={i * DESK_LAB_FRAMES} durationInFrames={DESK_LAB_FRAMES}>
        <Book film={x.film} />
      </Sequence>
    ))}
  </>
);
