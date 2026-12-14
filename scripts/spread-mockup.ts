// `npm run mockup:spreads -- <story>`: the finished look of every spread of a story's Kokoro film,
// as stills (the frame before each page turn, and the last page before the outro), on one page with
// each spread's narration, so drawings can be checked and fixed before the film is rendered.
// Writes out/<story>/mockup/index.html (+ spread-NN.png). Pass spread numbers after the story to
// re-render only those (e.g. `-- love-multiplies 3 7`).
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import type {BookFilm} from '../src/book/Book';

const [story = 'love-multiplies', ...only] = process.argv.slice(2);
const FILMS: Record<string, {comp: string; film: () => Promise<BookFilm>}> = {
  'love-multiplies': {comp: 'LoveMultipliesKokoro', film: async () => (await import('../src/stories/love-multiplies/film')).LOVE_MULTIPLIES_KOKORO},
};
const entry = FILMS[story];
if (!entry) throw new Error(`no mockup set up for ${story}`);
const film = await entry.film();
const out = join('out', story, 'mockup');
mkdirSync(out, {recursive: true});
const ends = [...film.S.turns.map((t) => t.start - 1), film.total - film.outro - 1];
const lines: {id: string; mark: string; text: string}[] = JSON.parse(readFileSync(join('src/stories', story, 'narration-kokoro.json'), 'utf8'));
const pick = only.length ? only.map(Number) : ends.map((_, i) => i);
for (const i of pick) {
  execFileSync('npx', ['remotion', 'still', entry.comp, join(out, `spread-${String(i).padStart(2, '0')}.png`), `--frame=${ends[i]}`, '--scale=0.75', '--log=error'], {stdio: 'inherit'});
  console.log(`spread ${i} done`);
}
// which lines are spoken on which spread: a line's start frame, against the turns
const starts = (film.S.lines ?? []) as {id: string; start: number}[];
const spreadOf = (f: number) => ends.findIndex((e) => f <= e);
const bySpread = ends.map((_, i) => lines.filter((l) => { const s = starts.find((x) => x.id === l.id); return s && spreadOf(s.start) === i; }));
const html = `<!doctype html><meta charset="utf-8"><title>${story} — spreads</title>
<style>body{font:16px system-ui;background:#222;color:#eee;margin:24px}section{margin:0 auto 48px;max-width:1920px}
h2{margin:0 0 8px;font-weight:600}img{width:100%;border-radius:6px;display:block}ol{color:#bbb;margin:8px 0 0}li span{color:#888;font-size:13px}</style>
<h1>${story}: ${ends.length} spreads</h1>
${ends.map((f, i) => `<section id="s${i}"><h2>Spread ${i} <small style="color:#888">frame ${f}</small></h2>
<img src="spread-${String(i).padStart(2, '0')}.png?v=${Date.now()}" loading="lazy">
<ol>${bySpread[i].map((l) => `<li>${l.text} <span>(${l.id})</span></li>`).join('')}</ol></section>`).join('\n')}`;
writeFileSync(join(out, 'index.html'), html);
console.log(`open ${join(process.cwd(), out, 'index.html')}`);
