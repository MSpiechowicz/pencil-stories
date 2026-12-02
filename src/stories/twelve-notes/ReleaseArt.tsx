// Release art for "Twelve Notes": the 16:9 YouTube thumbnail and the 9:16 Shorts/Reels cover.
// Same paper, ink and drawings as the film: her first song's twelve notes on the staff, the
// wrong ones crossed in red, and her beside Grandma's piano, small but smiling.
//   npx remotion still TwelveNotesThumb out/twelve-notes/thumbnail-16x9.png
//   npx remotion still TwelveNotesCover out/twelve-notes/cover-9x16.png
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {INK, PAPER, RED} from '../../pencil/art';
import {HAND_FONT} from '../../pencil/fonts';
import {Strokes} from '../../pencil/Journey';
import {staticSlots} from '../../pencil/Hook';
import type {DrawItem} from '../../pencil/draw';
import {her, staff, star, upright} from './story';

const BG: React.CSSProperties = {backgroundColor: PAPER};
/** the notes she missed at the first lesson (as in the film's hook) */
const MISSED = [1, 3, 4, 6, 8, 9, 11];

const Ink: React.FC<{w: number; h: number; items: DrawItem[]}> = ({w, h, items}) => (
  <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={{position: 'absolute', inset: 0}}>
    <Strokes frame={0} slots={staticSlots(items)} />
  </svg>
);

const Title: React.FC<{size: number; align: 'left' | 'center'}> = ({size, align}) => (
  <div style={{fontFamily: HAND_FONT, fontWeight: 700, lineHeight: 0.95, textAlign: align}}>
    <div style={{fontSize: size, color: INK}}>Twelve</div>
    <div style={{fontSize: size, color: RED, marginTop: size * 0.08}}>Notes.</div>
  </div>
);

/** 16:9 YouTube thumbnail (1280x720): big title left, the staff with the wrong notes crossed,
 *  and her by the piano right. */
export const TwelveNotesThumb: React.FC = () => (
  <AbsoluteFill style={BG}>
    <AbsoluteFill style={{justifyContent: 'center', paddingLeft: 72, paddingBottom: 150}}>
      <Title size={150} align="left" />
    </AbsoluteFill>
    <Ink w={1280} h={720} items={[
      ...staff(70, 540, 560),
      ...staff(70, 540, 560, {marksOnly: true, wrong: MISSED}),
      ...upright(860, 640, 0.75, {sheet: true}),
      ...her(1130, 640, {mood: 'smile', s: 1.1}),
      star(1160, 250, 26), star(1220, 190, 34),
      {d: 'M660 640 L1250 640', w: 6},
    ]} />
  </AbsoluteFill>
);

/** 9:16 cover for Shorts / Reels (1080x1920); everything important inside Instagram's centre
 *  3:4 crop (y 240..1680). */
export const TwelveNotesCover: React.FC = () => (
  <AbsoluteFill style={BG}>
    <AbsoluteFill style={{alignItems: 'center', paddingTop: 290}}>
      <Title size={190} align="center" />
    </AbsoluteFill>
    <Ink w={1080} h={1920} items={[
      ...staff(140, 820, 800),
      ...staff(140, 820, 800, {marksOnly: true, wrong: MISSED}),
      ...upright(400, 1480, 0.95, {sheet: true}),
      ...her(800, 1480, {mood: 'smile', s: 1.35}),
      star(880, 1110, 30), star(950, 1050, 40),
      {d: 'M110 1480 L970 1480', w: 6},
    ]} />
    <AbsoluteFill style={{alignItems: 'center', top: 1540}}>
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 60, color: INK}}>Every beautiful song</div>
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 60, color: RED}}>starts with wrong notes.</div>
    </AbsoluteFill>
  </AbsoluteFill>
);
