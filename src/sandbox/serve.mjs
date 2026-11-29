// The sandbox page's dev server: `npm run sandbox`. Bundles src/sandbox/main.tsx with esbuild (watching
// src/ and rebuilding on every save), serves the page, the bundle and public/ (where the film's
// staticFile() assets live, e.g. paper-grain.png: staticFile('x') is '/x' outside Studio), and tells
// open pages to reload after each rebuild. Remotion Studio (port 3000) is not touched.
//
//   npm run sandbox                 http://localhost:3210
//   PORT=4000 npm run sandbox       another port
//   NO_OPEN=1 npm run sandbox       do not open the page in the browser (it opens once the first build is ready)
//   SANDBOX_ONCE=1 OUT_DIR=/tmp/x   build once, no watching or reloading (for long headless checks)
//
// Saved scenes: the page's "Save scene" writes scenes/<name>.json in the repo root ({name, savedAt,
// layout, atmosphere, settings}; settings = the full sandbox settings object of sandboxSchema.ts, so a
// scene reloads exactly; `atmosphere: true` = a film using it also takes its light, window, rain,
// storm, steam and tea light; agents' proposals add `proposedBy: "agent"`).
// Agents write scenes without a browser: npm run scene -- <name> '<settings JSON | ps1:code>'
// (src/sandbox/scene-cli.ts), then open http://localhost:3210/#scene=<name>; #code=ps1:... opens a code. /api/scenes lists them, GET/PUT/DELETE /api/scenes/<name> reads, writes
// (answers {exists: true} and writes nothing if it exists, unless ?overwrite=1) and deletes one. Names are a-z, 0-9 and dashes only.
import * as esbuild from 'esbuild';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync} from 'node:fs';
import {dirname, extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const OUT = process.env.OUT_DIR || join(ROOT, 'out', 'sandbox');
const ONCE = !!process.env.SANDBOX_ONCE;
const PUBLIC = join(ROOT, 'public');
const SCENES = process.env.SCENES_DIR || join(ROOT, 'scenes');
const PORT = Number(process.env.PORT || 3210);
mkdirSync(OUT, {recursive: true});

/** open the page in the default browser once: when the server listens and the first build is ready
 *  (so it never opens on a missing bundle); not with NO_OPEN=1 or a one-off build */
let listening = false, built = false, opened = false;
const openPage = () => {
  if (opened || !listening || !built || ONCE || process.env.NO_OPEN) return;
  opened = true;
  const url = `http://localhost:${PORT}`;
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  try {
    const p = spawn(cmd, args, {stdio: 'ignore', detached: true});
    p.on('error', () => console.log(`sandbox: could not open a browser; open ${url}`));
    p.unref();
  } catch { console.log(`sandbox: could not open a browser; open ${url}`); }
};

/** pages waiting to be told to reload */
const clients = new Set();
const reload = {
  name: 'reload',
  setup(b) {
    b.onEnd((r) => {
      const n = r.errors.length;
      console.log(n ? `sandbox: build failed (${n} error${n > 1 ? 's' : ''})` : `sandbox: built ${new Date().toLocaleTimeString()}`);
      if (!n) for (const c of clients) c.write('data: reload\n\n');
      if (!n) { built = true; openPage(); }
    });
  },
};
const ctx = await esbuild.context({
  entryPoints: [join(HERE, 'main.tsx')],
  bundle: true,
  format: 'esm',
  outfile: join(OUT, 'main.js'),
  sourcemap: true,
  jsx: 'automatic',
  target: 'es2022',
  define: {'process.env.NODE_ENV': '"development"'},
  logLevel: 'warning',
  plugins: [reload],
});
if (ONCE) await ctx.rebuild(); else await ctx.watch();

const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.map': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2'};
const send = (res, file) => {
  res.writeHead(200, {'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
  createReadStream(file).pipe(res);
};
const inside = (dir, url) => {
  const f = normalize(join(dir, decodeURIComponent(url)));
  return f.startsWith(dir) && existsSync(f) && statSync(f).isFile() ? f : null;
};
/* ---------------- saved scenes ---------------- */
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const json = (res, code, v) => { res.writeHead(code, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}); res.end(JSON.stringify(v)); };
const body = (req) => new Promise((ok, fail) => {
  let n = 0; const parts = [];
  req.on('data', (c) => { n += c.length; if (n > 2e6) { fail(new Error('too big')); req.destroy(); } else parts.push(c); });
  req.on('end', () => ok(Buffer.concat(parts).toString('utf8')));
  req.on('error', fail);
});
const scenes = async (req, res, url, query) => {
  const name = decodeURIComponent(url.slice('/api/scenes'.length).replace(/^\//, ''));
  if (!name) {
    if (req.method !== 'GET') return json(res, 405, {error: 'method'});
    const list = existsSync(SCENES) ? readdirSync(SCENES).filter((f) => f.endsWith('.json')).map((f) => {
      try { const v = JSON.parse(readFileSync(join(SCENES, f), 'utf8')); return {name: f.slice(0, -5), savedAt: v.savedAt ?? null, layout: v.layout ?? null, atmosphere: !!v.atmosphere, ...(v.proposedBy ? {proposedBy: v.proposedBy} : {}), ...(v.preset ? {preset: true} : {}), ...(v.description ? {description: String(v.description)} : {})}; } catch { return {name: f.slice(0, -5), savedAt: null, layout: null, broken: true}; }
    }).sort((a, b) => (b.preset ? 1 : 0) - (a.preset ? 1 : 0) || String(b.savedAt).localeCompare(String(a.savedAt))) : [];
    return json(res, 200, list);
  }
  if (!NAME.test(name) || name.length > 60) return json(res, 400, {error: 'A name is a-z, 0-9 and dashes, up to 60 characters.'});
  const file = join(SCENES, `${name}.json`);
  if (req.method === 'GET') return existsSync(file) ? json(res, 200, JSON.parse(readFileSync(file, 'utf8'))) : json(res, 404, {error: 'no such scene'});
  const isPreset = () => { try { return !!JSON.parse(readFileSync(file, 'utf8')).preset; } catch { return false; } };
  if (req.method === 'DELETE') { if (existsSync(file) && isPreset()) return json(res, 400, {error: 'a ready-made scene is kept'}); if (existsSync(file)) unlinkSync(file); return json(res, 200, {ok: true}); }
  if (req.method === 'PUT') {
    if (existsSync(file) && isPreset()) return json(res, 400, {error: 'That name is a ready-made scene: pick another.'});
    if (existsSync(file) && query.get('overwrite') !== '1') return json(res, 200, {exists: true});
    let v;
    try { v = JSON.parse(await body(req)); } catch { return json(res, 400, {error: 'not JSON'}); }
    if (!v || typeof v.settings !== 'object') return json(res, 400, {error: 'no settings'});
    mkdirSync(SCENES, {recursive: true});
    const out = {name, savedAt: new Date().toISOString(), layout: v.layout === 'tall' ? 'tall' : 'wide', atmosphere: v.atmosphere === true, settings: v.settings};
    writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
    return json(res, 200, out);
  }
  return json(res, 405, {error: 'method'});
};

const server = createServer((req, res) => {
  const [url0, q = ''] = (req.url || '/').split('?');
  const url = url0;
  if (url === '/api/scenes' || url.startsWith('/api/scenes/')) {
    scenes(req, res, url, new URLSearchParams(q)).catch((e) => json(res, 500, {error: e.message}));
    return;
  }
  if (url === '/events') {
    res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive'});
    res.write(': hi\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (url === '/' || url === '/index.html') return send(res, join(HERE, 'index.html'));
  if (url.startsWith('/sandbox/')) {
    const f = inside(OUT, url.slice('/sandbox/'.length));
    if (f) return send(res, f);
  }
  const f = inside(PUBLIC, url.slice(1));
  if (f) return send(res, f);
  res.writeHead(404, {'Content-Type': 'text/plain'});
  res.end('not found');
});
server.listen(PORT, () => { console.log(`sandbox: open http://localhost:${PORT}  (Ctrl+C to stop)`); listening = true; openPage(); });
const stop = async () => { await ctx.dispose().catch(() => {}); server.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
