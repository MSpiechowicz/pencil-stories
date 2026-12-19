// The book film for "One More Plate": the schedule built from the story's steps, on the user's scene
// (scenes/one-more-plate.json: an office desk with an oak top, the canvas, the Christmas objects
// and a burning tea light, lamp light), the brush laying everything down in gouache, and the calm
// camera (fixed 1.2, slow, no tilt, arc or drift, framing the canvas's middle: the user asked for
// little motion in the whole film).
import {schedule, type Camera} from '../../book/timeline';
import type {BookFilm} from '../../book/Book';
import {sandboxScene} from '../../book/Sandbox';
import scene from '../../../scenes/one-more-plate.json';
import {SHORT_SPREADS, SHORT_STEPS, SPREADS, STEPS} from './story';

const OUTRO = 210;
const FPS = 30;
const voiceFrames = (durations: Record<string, number>) =>
  Object.fromEntries(Object.entries(durations).map(([id, sec]) => [id, Math.ceil(sec * FPS)]));
const SET = sandboxScene(scene, {atmosphere: true});
const CALM: Camera = {zoom: 1.2, angle: 0, speed: 'slow', arc: 0, drift: 0, lead: 10, focus: {side: 'left', x: 500, y: 700}, throughTears: true};
// no camera at all: the whole desk in the locked frame the whole film (the user: the 1.2 push-in
// filled the frame with the canvas and hid the desk; and no motion). CALM kept for a closer cut.
const {camera: _sceneCamera, ...SET_STILL} = SET as typeof SET & {camera?: Camera};
const LOOK = {...SET_STILL, tool: {kind: 'brush' as const, paint: {style: 'gouache' as const}}};
void CALM;
const surface = {surface: SET.surface};

const S = schedule(STEPS, [], {}, surface);
/** silent (timed by the steps' own holds) */
export const ONE_MORE_PLATE: BookFilm = {...LOOK, S, spreads: SPREADS, outro: OUTRO, total: S.end + OUTRO};

/* ---------------- with the Kokoro test narration (am_michael 0.92) ---------------- */
import kokoroLines from './narration-kokoro.json';
import kokoroTiming from './narration-kokoro.timing.json';
const SK = schedule(STEPS, kokoroLines, voiceFrames(kokoroTiming.durations), surface);
export const ONE_MORE_PLATE_KOKORO: BookFilm = {
  ...LOOK, S: SK, spreads: SPREADS, outro: OUTRO, total: SK.end + OUTRO,
  voice: {dir: 'one-more-plate/voice-kokoro'},
};

/** the Shorts / Reels cut (vertical) with the same Kokoro test narration */
const SSK = schedule(SHORT_STEPS, kokoroLines, voiceFrames(kokoroTiming.durations), surface);
export const ONE_MORE_PLATE_SHORT_KOKORO: BookFilm = {
  ...LOOK, S: SSK, spreads: SHORT_SPREADS, outro: 120, total: SSK.end + 120,
  voice: {dir: 'one-more-plate/voice-kokoro'},
};

/** The Shorts / Reels cut narrated by ElevenLabs "Brian - Deep, Resonant and Comforting" on eleven_v4
 *  with CONTEXT=1 (each line hears the one before and after; tags one word, as v4 may read long tags
 *  aloud), with the Eleven Music score. */
import shortsLines from './narration-shorts.json';
import shortsTiming from './narration-shorts.timing.json';
const BRIAN = voiceFrames(shortsTiming.durations);
const SSB = schedule(SHORT_STEPS, shortsLines, BRIAN, surface);
export const ONE_MORE_PLATE_SHORT_BRIAN: BookFilm = {
  ...LOOK, S: SSB, spreads: SHORT_SPREADS, outro: 120, total: SSB.end + 120,
  voice: {dir: 'one-more-plate/voice-shorts', outroLine: 'outro', frames: BRIAN},
  music: 'one-more-plate/music/score-shorts.m4a',
};

/* ---------------- release art: the thumbnail and the Shorts cover, painted on the film's own canvas ---------------- */
import {atMumsTable} from './story';
import type {Step} from '../../book/timeline';
import {INK, RED, heart} from '../../pencil/art';
const t = (text: string, x: number, y: number, size: number, color: string) => ({text, x, y, size, color, center: true});
const artFilm = (left: Step['left']): BookFilm => {
  const SA = schedule([{id: 'art', spread: 0, hold: 1, speed: 40, left}], [], {}, surface);
  return {...LOOK, S: SA, spreads: 1, outro: 0, total: SA.end + 1};
};
/** 16:9: the title over the three of them at Mum's table (rendered at --scale=2, cropped to the canvas's middle) */
export const ONE_MORE_PLATE_THUMB = artFilm([
  t('One more', 500, 250, 150, INK), t('plate.', 500, 400, 150, RED),
  ...atMumsTable({waferOn: true}), heart(500, 560, 0.7, RED),
]);
/** 9:16: the same, with the film's last line under the table */
export const ONE_MORE_PLATE_COVER = artFilm([
  t('One more', 500, 230, 150, INK), t('plate.', 500, 380, 150, RED),
  ...atMumsTable({waferOn: true}), heart(500, 540, 0.7, RED),
  t('Nobody should be', 500, 1200, 56, INK), t('alone at Christmas.', 500, 1268, 56, RED),
]);

/* ---------------- the full film narrated by Brian (the 31 Shorts takes + 20 film-only lines, v4 CONTEXT=1) ---------------- */
import youtubeLines from './narration-youtube.json';
import youtubeTiming from './narration-youtube.timing.json';
const BRIAN_FULL = voiceFrames(youtubeTiming.durations);
const SYB = schedule(STEPS, youtubeLines, BRIAN_FULL, surface);
export const ONE_MORE_PLATE_YOUTUBE: BookFilm = {
  ...LOOK, S: SYB, spreads: SPREADS, outro: OUTRO, total: SYB.end + OUTRO,
  voice: {dir: 'one-more-plate/voice-youtube', outroLine: 'outro', frames: BRIAN_FULL},
  music: 'one-more-plate/music/score-youtube.m4a',
};
