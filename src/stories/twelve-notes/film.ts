// The book film for "Twelve Notes": the schedule built from the story's steps, on the scene the
// user set up in the sandbox (scenes/twelve-notes.json: the teen desk, the teal card notebook and
// the objects where she put them). TWELVE_NOTES is silent (timed by the steps' own holds);
// TWELVE_NOTES_KOKORO carries the local Kokoro test narration (af_heart, tags removed).
import {schedule} from '../../book/timeline';
import type {BookFilm} from '../../book/Book';
import {sandboxScene} from '../../book/Sandbox';
import scene from '../../../scenes/twelve-notes.json';
import {SHORT_SPREADS, SHORT_STEPS, SPREADS, STEPS} from './story';
import kokoroLines from './narration-kokoro.json';
import kokoroTiming from './narration-kokoro.timing.json';

const OUTRO = 210;
const FPS = 30;
const SET = sandboxScene(scene);
const voiceFrames = (durations: Record<string, number>) =>
  Object.fromEntries(Object.entries(durations).map(([id, sec]) => [id, Math.ceil(sec * FPS)]));

const S = schedule(STEPS);
export const TWELVE_NOTES: BookFilm = {...SET, S, spreads: SPREADS, outro: OUTRO, total: S.end + OUTRO};

const SK = schedule(STEPS, kokoroLines, voiceFrames(kokoroTiming.durations));
export const TWELVE_NOTES_KOKORO: BookFilm = {
  ...SET, S: SK, spreads: SPREADS, outro: OUTRO, total: SK.end + OUTRO,
  voice: {dir: 'twelve-notes/voice-kokoro', outroLine: 'keep'},
};

/** The Shorts / Reels cut (vertical), with the same Kokoro test narration. */
const SS = schedule(SHORT_STEPS, kokoroLines, voiceFrames(kokoroTiming.durations));
export const TWELVE_NOTES_SHORT_KOKORO: BookFilm = {
  ...SET, S: SS, spreads: SHORT_SPREADS, outro: 150, total: SS.end + 150,
  voice: {dir: 'twelve-notes/voice-kokoro', outroLine: 'keep'},
};

/** The Shorts / Reels cut narrated by ElevenLabs "Bianca - City girl" (eleven_v3,
 *  narration-shorts.json, every line tagged from the lines around it). */
import shortsLines from './narration-shorts.json';
import shortsTiming from './narration-shorts.timing.json';
const BIANCA = voiceFrames(shortsTiming.durations);
const SB = schedule(SHORT_STEPS, shortsLines, BIANCA);
export const TWELVE_NOTES_SHORT: BookFilm = {
  ...SET, S: SB, spreads: SHORT_SPREADS, outro: 120, total: SB.end + 120,
  voice: {dir: 'twelve-notes/voice-shorts', outroLine: 'keep', frames: BIANCA},
  music: 'twelve-notes/music/score-shorts.m4a',
};

/** The full film (16:9, YouTube) narrated by Bianca (eleven_v3, narration-youtube.json, every line
 *  tagged from the lines around it; the lines shared with the Shorts are the same takes). */
import youtubeLines from './narration-youtube.json';
import youtubeTiming from './narration-youtube.timing.json';
const BIANCA_FULL = voiceFrames(youtubeTiming.durations);
const SY = schedule(STEPS, youtubeLines, BIANCA_FULL);
export const TWELVE_NOTES_YOUTUBE: BookFilm = {
  ...SET, S: SY, spreads: SPREADS, outro: OUTRO, total: SY.end + OUTRO,
  voice: {dir: 'twelve-notes/voice-youtube', outroLine: 'keep', frames: BIANCA_FULL},
  music: 'twelve-notes/music/score-youtube.m4a',
};
