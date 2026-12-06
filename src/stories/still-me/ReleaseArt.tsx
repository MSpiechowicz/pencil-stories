// Release art for "Still Me": the 16:9 YouTube thumbnail and the 9:16 Shorts/Reels cover.
// Same paper, ink and drawings as the film: her with the baby in her arms, tired, thinking of the
// woman she was: herself running in the rain (the first thing on her "Things I love" list).
//   npx remotion still StillMeThumb out/still-me/thumbnail-16x9.png
//   npx remotion still StillMeCover out/still-me/cover-9x16.png
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {INK, PAPER, RED} from '../../pencil/art';
import {HAND_FONT} from '../../pencil/fonts';
import {Strokes} from '../../pencil/Journey';
import {staticSlots} from '../../pencil/Hook';
import type {DrawItem} from '../../pencil/draw';
import {thought} from '../../pencil/bubbles';
import {babyInArms, mother} from '../../pencil/people';
import {drops, raindrop} from './story';

const BG: React.CSSProperties = {backgroundColor: PAPER};

/** a drawing in its own coordinates (viewBox), placed in a box of the frame */
const Ink: React.FC<{box: [number, number, number, number]; view: string; items: DrawItem[]}> = ({box: [x, y, w, h], view, items}) => (
  <svg viewBox={view} width={w} height={h} style={{position: 'absolute', left: x, top: y}}>
    <Strokes frame={0} slots={staticSlots(items)} />
  </svg>
);

const Title: React.FC<{size: number; align: 'left' | 'center'}> = ({size, align}) => (
  <div style={{fontFamily: HAND_FONT, fontWeight: 700, lineHeight: 0.95, textAlign: align}}>
    <div style={{fontSize: size, color: INK}}>Still</div>
    <div style={{fontSize: size, color: RED, marginTop: -size * 0.22}}>me.</div>
  </div>
);

/** where the drops fall in the thought bubble (its inside: centre -90,-635, about 190 x 145 round
 *  it before the scallops): loosely scattered, a little uneven, none near the outline or over her */
const SCATTER: [number, number][] = [
  [-232, -668], [-205, -598], [-248, -560], [-188, -714], [-176, -540], [-140, -752],
  [-18, -742], [12, -690], [-4, -596], [30, -548], [58, -646], [78, -588], [44, -730],
];

/** her with the baby in her arms (the floor at 0) and, in a thought bubble over her, herself
 *  running in the rain (about 620 wide, from y -820 to 0) */
const THINKING: DrawItem[] = [
  ...babyInArms(90, 0, {mood: 'worried'}),
  ...thought(-300, -800, 420, 330, 40, -330, []),
  // the film's raindrops, scattered by hand (not a grid) and clear of the bubble's outline and of her
  drops(SCATTER.map(([x, y]) => raindrop(x, y)).join('')),
  ...mother(-90, -500, {pose: 'run', s: 0.7, mood: 'grin'}),
];

/** 16:9 YouTube thumbnail (1280x720): the title and her words left, her thinking right */
export const StillMeThumb: React.FC = () => (
  <AbsoluteFill style={BG}>
    <AbsoluteFill style={{paddingLeft: 80, paddingTop: 80}}>
      <Title size={170} align="left" />
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 54, color: INK, marginTop: 46}}>I love him.</div>
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 54, color: RED}}>But I miss me.</div>
    </AbsoluteFill>
    <Ink box={[600, 14, 680, 700]} view="-330 -830 640 850" items={THINKING} />
  </AbsoluteFill>
);

/** 9:16 cover for Shorts / Reels (1080x1920); everything important inside Instagram's centre
 *  3:4 crop (y 240..1680). */
export const StillMeCover: React.FC = () => (
  <AbsoluteFill style={BG}>
    <AbsoluteFill style={{alignItems: 'center', paddingTop: 250}}>
      <Title size={200} align="center" />
    </AbsoluteFill>
    <Ink box={[170, 640, 740, 900]} view="-410 -830 720 875" items={THINKING} />
    <AbsoluteFill style={{alignItems: 'center', top: 1560}}>
      <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: 64, color: RED}}>You're still in there.</div>
    </AbsoluteFill>
  </AbsoluteFill>
);
