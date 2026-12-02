// Release art for "Never Too Late": the 16:9 YouTube thumbnail and the 9:16 Shorts/Reels cover.
// Same paper, ink and drawings as the film: his first cup (melting, shaky), the cup he can draw now
// (steady), and him at the kitchen table with his sketchbook and pencil.
//   npx remotion still NeverTooLateThumb out/never-too-late/thumbnail-16x9.png
//   npx remotion still NeverTooLateCover out/never-too-late/cover-9x16.png
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {INK, PAPER, RED} from '../../pencil/art';
import {HAND_FONT} from '../../pencil/fonts';
import {Strokes} from '../../pencil/Journey';
import {staticSlots} from '../../pencil/Hook';
import type {DrawItem} from '../../pencil/draw';
import {shaky} from '../../pencil/shaky';
import {kitchenTable} from '../../pencil/furniture';
import {grandpa} from '../../pencil/people';
import {melting, openBook, pencil, teacup} from '../../pencil/objects';

const BG: React.CSSProperties = {backgroundColor: PAPER};

/** a drawing in its own coordinates (viewBox), placed in a box of the frame */
const Ink: React.FC<{box: [number, number, number, number]; view: string; items: DrawItem[]}> = ({box: [x, y, w, h], view, items}) => (
  <svg viewBox={view} width={w} height={h} style={{position: 'absolute', left: x, top: y}}>
    <Strokes frame={0} slots={staticSlots(items)} />
  </svg>
);

const Title: React.FC<{size: number; align: 'left' | 'center'}> = ({size, align}) => (
  <div style={{fontFamily: HAND_FONT, fontWeight: 700, lineHeight: 0.95, textAlign: align}}>
    <div style={{fontSize: size, color: INK}}>Never</div>
    <div style={{fontSize: size, color: RED, marginTop: size * 0.08}}>too late.</div>
  </div>
);

/** his first cup, shaky and melting, an arrow, and the cup he draws now, steady (local: centred on 0,
 *  the cups' feet at 0, about 640 wide) */
const CUPS: DrawItem[] = [
  ...shaky(melting(teacup(-200, 0, 1), [-312, -140, -88, 0], 1), 1.4, 55),
  {d: 'M-50 -70 L50 -70 M28 -88 L50 -70 L28 -52', color: RED, w: 7},
  ...teacup(200, 0, 1, {steam: true}),
];

/** him at the kitchen table drawing (the floor at 0, about 520 wide) */
const AT_TABLE: DrawItem[] = kitchenTable({
  x0: -260, x1: 260, g: 0,
  sitters: [{x: -40, draw: (x, y) => grandpa(x, y, {pose: 'atTable', mood: 'smile'})}],
  onTable: (top) => [...openBook(-40, top), ...pencil(45, top - 61, 132, 128, 0.3), ...teacup(110, top, 0.36, {steam: true})],
});

/** 16:9 YouTube thumbnail (1280x720): the title and the two cups left, him at the table right */
export const NeverTooLateThumb: React.FC = () => (
  <AbsoluteFill style={BG}>
    <AbsoluteFill style={{paddingLeft: 72, paddingTop: 70}}>
      <Title size={140} align="left" />
    </AbsoluteFill>
    <Ink box={[40, 392, 640, 290]} view="-420 -250 840 380" items={CUPS} />
    <Ink box={[700, 140, 560, 560]} view="-280 -500 560 560" items={AT_TABLE} />
  </AbsoluteFill>
);

/** 9:16 cover for Shorts / Reels (1080x1920); everything important inside Instagram's centre
 *  3:4 crop (y 240..1680). */
export const NeverTooLateCover: React.FC = () => (
  <AbsoluteFill style={BG}>
    <AbsoluteFill style={{alignItems: 'center', paddingTop: 290}}>
      <Title size={190} align="center" />
    </AbsoluteFill>
    <Ink box={[90, 700, 900, 407]} view="-420 -250 840 380" items={CUPS} />
    <Ink box={[240, 1090, 600, 482]} view="-280 -440 560 450" items={AT_TABLE} />
    <AbsoluteFill style={{alignItems: 'center', top: 1572}}>
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 60, color: INK}}>It's never too late</div>
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 60, color: RED}}>to begin.</div>
    </AbsoluteFill>
  </AbsoluteFill>
);
