// The book film for "Love Multiplies": the schedule built from the story's steps, on the scene
// proposed in the sandbox (scenes/love-multiplies.json: a dusty-blue linen tablecloth, the forest
// green card notebook, crayons, pink booties, a flower rattle and a hospital band; day light, a round
// window at the top right). The scene was saved with its atmosphere.
import {schedule} from '../../book/timeline';
import type {BookFilm} from '../../book/Book';
import {sandboxScene} from '../../book/Sandbox';
import scene from '../../../scenes/love-multiplies.json';
import {SHORT_SPREADS, SHORT_STEPS, SPREADS, STEPS} from './story';

const OUTRO = 210;
const SET = sandboxScene(scene, {atmosphere: true});
const FPS = 30;
const voiceFrames = (durations: Record<string, number>) =>
  Object.fromEntries(Object.entries(durations).map(([id, sec]) => [id, Math.ceil(sec * FPS)]));

const S = schedule(STEPS);
/** silent (timed by the steps' own holds) */
export const LOVE_MULTIPLIES: BookFilm = {...SET, S, spreads: SPREADS, outro: OUTRO, total: S.end + OUTRO};

/* ---------------- with the Kokoro test narration ---------------- */
import kokoroLines from './narration-kokoro.json';
import kokoroTiming from './narration-kokoro.timing.json';
const SK = schedule(STEPS, kokoroLines, voiceFrames(kokoroTiming.durations));
export const LOVE_MULTIPLIES_KOKORO: BookFilm = {
  ...SET, S: SK, spreads: SPREADS, outro: OUTRO, total: SK.end + OUTRO,
  voice: {dir: 'love-multiplies/voice-kokoro'},
};
/** the Shorts / Reels cut (vertical) with the same Kokoro test narration */
const SSK = schedule(SHORT_STEPS, kokoroLines, voiceFrames(kokoroTiming.durations));
export const LOVE_MULTIPLIES_SHORT_KOKORO: BookFilm = {
  ...SET, S: SSK, spreads: SHORT_SPREADS, outro: 150, total: SSK.end + 150,
  voice: {dir: 'love-multiplies/voice-kokoro'},
};

/** The Shorts / Reels cut narrated by ElevenLabs "Kevin Jr." (the user's voice for this film) on
 *  eleven_v4 with CONTEXT=1 (each line hears the words of the lines around it), one-word tags, with the
 *  Eleven Music score (tools/eleven/music_love_multiplies.py seed 101, accepted by measurement: the
 *  flagged "swells" were single piano notes in the sparse corner-of-the-page section; lead trimmed 1.1 s). */
import shortsLines from './narration-shorts.json';
import shortsTiming from './narration-shorts.timing.json';
const KEVIN = voiceFrames(shortsTiming.durations);
const SSE = schedule(SHORT_STEPS, shortsLines, KEVIN);
export const LOVE_MULTIPLIES_SHORT_KEVIN: BookFilm = {
  ...SET, S: SSE, spreads: SHORT_SPREADS, outro: 120, total: SSE.end + 120,
  voice: {dir: 'love-multiplies/voice-shorts', frames: KEVIN},
  music: 'love-multiplies/music/score-shorts.m4a',
};

/** The full film (16:9, YouTube) narrated by Kevin Jr. (eleven_v4, CONTEXT=1); the lines shared with the
 *  Shorts are the same takes (voice-youtube copies voice-shorts), the 18 film-only lines got one-word tags;
 *  edge silence trimmed as in the Shorts, the gaps kept at their full length. Score: music_love_multiplies.py
 *  VARIANT=youtube seed 101, accepted by measurement (flagged swells were breaths between phrases), lead trimmed 1.1 s. */
import youtubeLines from './narration-youtube.json';
import youtubeTiming from './narration-youtube.timing.json';
const KEVIN_FULL = voiceFrames(youtubeTiming.durations);
const SYT = schedule(STEPS, youtubeLines, KEVIN_FULL);
export const LOVE_MULTIPLIES_YOUTUBE: BookFilm = {
  ...SET, S: SYT, spreads: SPREADS, outro: OUTRO, total: SYT.end + OUTRO,
  voice: {dir: 'love-multiplies/voice-youtube', frames: KEVIN_FULL},
  music: 'love-multiplies/music/score-youtube.m4a',
};
