// The book film for "Still Me": the schedule built from the story's steps, on the scene the user set
// in the sandbox (scenes/still-me.json: the kitchen table at night, the lilac cloth notebook, the baby
// things, the watch at 3:10, blinds in the middle with light rain). The scene file has no atmosphere
// flag, but its window, rain and night light were set on purpose, so the atmosphere is on.
import {schedule} from '../../book/timeline';
import type {BookFilm} from '../../book/Book';
import {sandboxScene} from '../../book/Sandbox';
import scene from '../../../scenes/still-me.json';
import {SHORT_SPREADS, SHORT_STEPS, SPREADS, STEPS} from './story';

const OUTRO = 210;
const SET = sandboxScene(scene, {atmosphere: true});

const S = schedule(STEPS);
/** silent (timed by the steps' own holds) */
export const STILL_ME: BookFilm = {...SET, S, spreads: SPREADS, outro: OUTRO, total: S.end + OUTRO};

/* ---------------- with the Kokoro test narration (af_heart) ---------------- */
import kokoroLines from './narration-kokoro.json';
import kokoroTiming from './narration-kokoro.timing.json';
const FPS = 30;
const voiceFrames = (durations: Record<string, number>) =>
  Object.fromEntries(Object.entries(durations).map(([id, sec]) => [id, Math.ceil(sec * FPS)]));

const SK = schedule(STEPS, kokoroLines, voiceFrames(kokoroTiming.durations));
export const STILL_ME_KOKORO: BookFilm = {
  ...SET, S: SK, spreads: SPREADS, outro: OUTRO, total: SK.end + OUTRO,
  voice: {dir: 'still-me/voice-kokoro', outroLine: 'keep'},
};
/** the Shorts / Reels cut (vertical) with the same Kokoro test narration */
const SSK = schedule(SHORT_STEPS, kokoroLines, voiceFrames(kokoroTiming.durations));
export const STILL_ME_SHORT_KOKORO: BookFilm = {
  ...SET, S: SSK, spreads: SHORT_SPREADS, outro: 150, total: SSK.end + 150,
  voice: {dir: 'still-me/voice-kokoro', outroLine: 'keep'},
};

/** The Shorts / Reels cut narrated by ElevenLabs "Laura - a top narration voice" on eleven_v4 with
 *  CONTEXT=1 (eleven_v3 refuses previous_text / next_text, so the context needs v4; tags kept to one
 *  word, as v4 may read long tags aloud), with the Eleven Music score. */
import shortsLines from './narration-shorts.json';
import shortsTiming from './narration-shorts.timing.json';
const LAURA = voiceFrames(shortsTiming.durations);
const SSL = schedule(SHORT_STEPS, shortsLines, LAURA);
export const STILL_ME_SHORT_LAURA: BookFilm = {
  ...SET, S: SSL, spreads: SHORT_SPREADS, outro: 120, total: SSL.end + 120,
  voice: {dir: 'still-me/voice-shorts', outroLine: 'keep', frames: LAURA},
  music: 'still-me/music/score-shorts.m4a',
};

/** The full film (16:9, YouTube) narrated by Laura (eleven_v4, CONTEXT=1); the lines shared with the
 *  Shorts are the same takes (voice-youtube copies voice-shorts), the film-only lines got one-word tags. */
import youtubeLines from './narration-youtube.json';
import youtubeTiming from './narration-youtube.timing.json';
const LAURA_FULL = voiceFrames(youtubeTiming.durations);
const SYT = schedule(STEPS, youtubeLines, LAURA_FULL);
export const STILL_ME_YOUTUBE: BookFilm = {
  ...SET, S: SYT, spreads: SPREADS, outro: OUTRO, total: SYT.end + OUTRO,
  voice: {dir: 'still-me/voice-youtube', outroLine: 'keep', frames: LAURA_FULL},
  music: 'still-me/music/score-youtube.m4a',
};
