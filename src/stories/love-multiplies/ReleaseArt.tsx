// Release art for "Love Multiplies": the 16:9 YouTube thumbnail and the 9:16 Shorts/Reels cover.
// Same paper, ink and drawings as the film: the boy's second drawing of his family, four people now,
// with a red line for every love between them (six), and the three of before beside it.
//   npx remotion still LoveMultipliesThumb out/love-multiplies/thumbnail-16x9.png
//   npx remotion still LoveMultipliesCover out/love-multiplies/cover-9x16.png
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {INK, PAPER, RED} from '../../pencil/art';
import {HAND_FONT} from '../../pencil/fonts';
import {Strokes} from '../../pencil/Journey';
import {staticSlots} from '../../pencil/Hook';
import type {DrawItem} from '../../pencil/draw';
import {familyDrawing} from '../../pencil/family';
import {FOUR} from './story';

const BG: React.CSSProperties = {backgroundColor: PAPER};

/** a drawing in its own coordinates (viewBox), placed in a box of the frame */
const Ink: React.FC<{box: [number, number, number, number]; view: string; items: DrawItem[]}> = ({box: [x, y, w, h], view, items}) => (
  <svg viewBox={view} width={w} height={h} style={{position: 'absolute', left: x, top: y}}>
    <Strokes frame={0} slots={staticSlots(items)} />
  </svg>
);

const Title: React.FC<{size: number; align: 'left' | 'center'}> = ({size, align}) => (
  <div style={{fontFamily: HAND_FONT, fontWeight: 700, lineHeight: 0.95, textAlign: align}}>
    <div style={{fontSize: size, color: INK}}>Love</div>
    <div style={{fontSize: size, color: RED, marginTop: -size * 0.12}}>multiplies.</div>
  </div>
);

/** the four of them with the six numbered lines of love (the sheet 0,0 .. 720 x 640, arcs above it) */
const SIX: DrawItem[] = familyDrawing(0, 0, 720, 640, FOUR, {figureH: 230, arcs: true, count: true, sunTucked: true, rot: -2});

/** 16:9 YouTube thumbnail (1280x720): the title and the count left, the drawing right */
export const LoveMultipliesThumb: React.FC = () => (
  <AbsoluteFill style={BG}>
    <AbsoluteFill style={{paddingLeft: 70, paddingTop: 110}}>
      <Title size={150} align="left" />
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 56, color: INK, marginTop: 50}}>Three people, three lines.</div>
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 56, color: RED}}>Four people... six.</div>
    </AbsoluteFill>
    <Ink box={[660, 40, 600, 640]} view="-40 -60 800 860" items={SIX} />
  </AbsoluteFill>
);

/** 9:16 cover for Shorts / Reels (1080x1920); everything important inside Instagram's centre
 *  3:4 crop (y 240..1680). */
export const LoveMultipliesCover: React.FC = () => (
  <AbsoluteFill style={BG}>
    <AbsoluteFill style={{alignItems: 'center', paddingTop: 260}}>
      <Title size={190} align="center" />
    </AbsoluteFill>
    <Ink box={[110, 700, 860, 840]} view="-40 -60 800 780" items={SIX} />
    <AbsoluteFill style={{alignItems: 'center', top: 1540}}>
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 62, color: RED}}>Nobody's slice gets smaller.</div>
    </AbsoluteFill>
  </AbsoluteFill>
);
