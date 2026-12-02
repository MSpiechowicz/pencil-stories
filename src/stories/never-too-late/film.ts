// The book film for "Never Too Late": the schedule built from the story's steps, on the scene proposed
// in the sandbox (scenes/never-too-late.json: the kitchen table, the two-page sketchbook, the cup
// study and the ruined chair, dawn light). NEVER_TOO_LATE is silent (timed by the steps' own holds).
import {schedule} from '../../book/timeline';
import type {BookFilm} from '../../book/Book';
import {sandboxScene} from '../../book/Sandbox';
import scene from '../../../scenes/never-too-late.json';
import {SHORT_SPREADS, SHORT_STEPS, SPREADS, STEPS} from './story';

const OUTRO = 210;
const SET = sandboxScene(scene);

const S = schedule(STEPS);
export const NEVER_TOO_LATE: BookFilm = {...SET, S, spreads: SPREADS, outro: OUTRO, total: S.end + OUTRO};

const SS = schedule(SHORT_STEPS);
export const NEVER_TOO_LATE_SHORT: BookFilm = {...SET, S: SS, spreads: SHORT_SPREADS, outro: 150, total: SS.end + 150};

/* ---------------- with the Kokoro test narration (am_michael, tags removed) ---------------- */
import kokoroLines from './narration-kokoro.json';
import kokoroTiming from './narration-kokoro.timing.json';
const FPS = 30;
const voiceFrames = (durations: Record<string, number>) =>
  Object.fromEntries(Object.entries(durations).map(([id, sec]) => [id, Math.ceil(sec * FPS)]));

const SK = schedule(STEPS, kokoroLines, voiceFrames(kokoroTiming.durations));
export const NEVER_TOO_LATE_KOKORO: BookFilm = {
  ...SET, S: SK, spreads: SPREADS, outro: OUTRO, total: SK.end + OUTRO,
  voice: {dir: 'never-too-late/voice-kokoro', outroLine: 'keep'},
};
/** the Shorts / Reels cut (vertical) with the same Kokoro test narration */
const SSK = schedule(SHORT_STEPS, kokoroLines, voiceFrames(kokoroTiming.durations));
export const NEVER_TOO_LATE_SHORT_KOKORO: BookFilm = {
  ...SET, S: SSK, spreads: SHORT_SPREADS, outro: 150, total: SSK.end + 150,
  voice: {dir: 'never-too-late/voice-kokoro', outroLine: 'keep'},
};

/** The Shorts / Reels cut narrated by ElevenLabs "Spuds Oxley - Grandpa" (eleven_v4, CONTEXT=1:
 *  every line also hears the plain words of the lines around it), with the Eleven Music score. */
import shortsLines from './narration-shorts.json';
import shortsTiming from './narration-shorts.timing.json';
const SPUDS = voiceFrames(shortsTiming.durations);
const SSP = schedule(SHORT_STEPS, shortsLines, SPUDS);
export const NEVER_TOO_LATE_SHORT_SPUDS: BookFilm = {
  ...SET, S: SSP, spreads: SHORT_SPREADS, outro: 120, total: SSP.end + 120,
  voice: {dir: 'never-too-late/voice-shorts', outroLine: 'keep', frames: SPUDS},
  music: 'never-too-late/music/score-shorts.m4a',
};

/** The full film (16:9, YouTube) narrated by Spuds Oxley (eleven_v4, CONTEXT=1); the lines shared with
 *  the Shorts are the same takes (voice-youtube copies voice-shorts), the film-only lines keep only
 *  short tags (v4 reads long descriptive tags aloud). */
import youtubeLines from './narration-youtube.json';
import youtubeTiming from './narration-youtube.timing.json';
const SPUDS_FULL = voiceFrames(youtubeTiming.durations);
const SYT = schedule(STEPS, youtubeLines, SPUDS_FULL);
export const NEVER_TOO_LATE_YOUTUBE: BookFilm = {
  ...SET, S: SYT, spreads: SPREADS, outro: OUTRO, total: SYT.end + OUTRO,
  voice: {dir: 'never-too-late/voice-youtube', outroLine: 'keep', frames: SPUDS_FULL},
  music: 'never-too-late/music/score-youtube.m4a',
};
