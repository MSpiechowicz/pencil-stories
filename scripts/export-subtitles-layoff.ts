// Subtitles (.srt) for "Laid Off", which is drawn by the long-page engine (src/pencil), not the book:
// every narration line starts on the frame src/pencil/plan.ts plays it (PLAN.voice) and lasts as
// long as its spoken part (VOICE_FRAMES), plus a short read hold, never into the next line.
// English from the cut's narration (tags removed); other languages from
// src/stories/layoff/subtitles.json ({lang: {wide|reel: {line id: text}}}).
// Cuts: youtube = the 16:9 film (variant "wide"), shorts = the Shorts/Reels (variant "reel").
// Writes out/layoff/subtitles/<youtube|shorts>.<lang>.srt.
// The published videos were rendered at commit 8f0ec2a: to match them, run this there.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {FILMS} from '../src/pencil/plan';
import wide from '../src/stories/layoff/narration-wide.json';
import reel from '../src/stories/layoff/narration-reel.json';

const FPS = 30;
const plain = (t: string) => t.replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
const ts = (f: number) => {
  const ms = Math.max(0, Math.round((f / FPS) * 1000));
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
const wrap = (t: string) => {
  if (t.length <= 42) return t;
  const mid = t.length / 2;
  let best = -1;
  for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? t : `${t.slice(0, best)}\n${t.slice(best + 1)}`;
};
const pieces = (t: string): string[] => {
  if (t.length <= 84) return [t];
  const parts = t.match(/[^.!?…»“”"]+[.!?…]+["»“”]?\s*|[^.!?…]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [t];
  const out: string[] = [];
  for (const s of parts) {
    if (out.length && (out[out.length - 1] + ' ' + s).length <= 84) out[out.length - 1] += ' ' + s;
    else out.push(s);
  }
  return out;
};

const tPath = 'src/stories/layoff/subtitles.json';
const tr: Record<string, Record<string, Record<string, string>>> = existsSync(tPath) ? JSON.parse(readFileSync(tPath, 'utf8')) : {};
mkdirSync('out/layoff/subtitles', {recursive: true});
for (const [cut, variant, lines] of [['youtube', 'wide', wide], ['shorts', 'reel', reel]] as const) {
  const F = FILMS[variant];
  const timed = F.PLAN.voice.map((v: any) => ({id: v.id, start: v.start, end: v.start + (F.VOICE_FRAMES[v.id] ?? 60)})).sort((a: any, b: any) => a.start - b.start);
  for (const lang of ['en', ...Object.keys(tr)]) {
    const text = (id: string) => (lang === 'en' ? plain((lines as any[]).find((l) => l.id === id)?.text ?? '') : tr[lang][variant]?.[id]);
    const missing = timed.filter((t: any) => !text(t.id)).map((t: any) => t.id);
    if (missing.length) { console.log(`layoff ${cut} ${lang}: no text for ${missing.join(', ')}`); continue; }
    let n = 0, srt = '';
    timed.forEach((t: any, k: number) => {
      const next = timed[k + 1]?.start ?? Infinity;
      const end = Math.min(t.end + 0.6 * FPS, next - 2, F.TOTAL_FRAMES);
      const ps = pieces(text(t.id)!);
      const total = ps.reduce((a, p) => a + p.length, 0);
      let at = t.start;
      ps.forEach((p, i) => {
        const until = i === ps.length - 1 ? end : at + ((end - t.start) * p.length) / total;
        srt += `${++n}\n${ts(at)} --> ${ts(until)}\n${wrap(p)}\n\n`;
        at = until;
      });
    });
    writeFileSync(`out/layoff/subtitles/${cut}.${lang}.srt`, srt);
    console.log(`out/layoff/subtitles/${cut}.${lang}.srt  ${n} cues`);
  }
}
