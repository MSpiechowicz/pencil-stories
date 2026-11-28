// `npm run scene`: write, read and list sandbox scenes without a browser (bundled and run by
// src/sandbox/scene.mjs). For agents proposing a scenery for a new film:
//
//   npm run scene -- <name> '<settings JSON | scene file JSON | ps1:code>' [--atmosphere] [--layout=tall] [--force]
//       checks the settings against sandboxSchema, writes scenes/<name>.json as
//       {name, savedAt, layout, atmosphere, proposedBy: 'agent', settings} (refuses to replace an
//       existing scene without --force) and prints the URL that opens it in the sandbox page
//   npm run scene -- --code <name>     the ps1: code of a saved scene
//   npm run scene -- --list            the saved scenes
//
// The page opens http://localhost:3210/#scene=<name> (the file) or #code=ps1:... (a code).
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {sandboxSchema} from '../book/sandboxSchema';
import {SCENE_NAME, sceneCode, settingsFrom, type SceneFile} from './code';

const ROOT = process.env.SANDBOX_ROOT ?? process.cwd();
const DIR = process.env.SCENES_DIR ?? join(ROOT, 'scenes');
const PORT = process.env.PORT ?? '3210';
const args = process.argv.slice(2);
const flag = (k: string) => args.includes(`--${k}`);
const opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
const plain = args.filter((a) => !a.startsWith('--'));
const fail = (s: string): never => { console.error(`scene: ${s}`); process.exit(1); };
const fileOf = (name: string) => {
  if (!SCENE_NAME.test(name) || name.length > 60) fail('a name is a-z, 0-9 and dashes, up to 60 characters');
  return join(DIR, `${name}.json`);
};

if (flag('list')) {
  const list = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.json')) : [];
  if (!list.length) console.log('no scenes yet');
  for (const f of list) {
    try {
      const v = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
      console.log(`${f.slice(0, -5)}  ${v.layout === 'tall' ? '9:16' : '16:9'}${v.atmosphere ? '  + atmosphere' : ''}${v.proposedBy ? `  proposed by ${v.proposedBy}` : ''}  ${v.savedAt ?? ''}`);
    } catch { console.log(`${f.slice(0, -5)}  (damaged)`); }
  }
} else if (flag('code')) {
  const name = plain[0] ?? fail('which scene? npm run scene -- --code <name>');
  const file = fileOf(name);
  if (!existsSync(file)) fail(`no scenes/${name}.json`);
  const v = JSON.parse(readFileSync(file, 'utf8'));
  const r = sandboxSchema.safeParse(v.settings);
  if (!r.success) fail(`scenes/${name}.json does not fit the sandbox settings: ${r.error.issues[0]?.message}`);
  console.log(sceneCode(r.data!, v.atmosphere === true));
} else {
  const [name, input] = plain;
  if (!name || !input) fail("usage: npm run scene -- <name> '<settings JSON | scene file JSON | ps1:code>' [--atmosphere] [--layout=tall] [--force]");
  const file = fileOf(name);
  if (existsSync(file) && !flag('force')) fail(`scenes/${name}.json exists (add --force to replace it)`);
  const r = settingsFrom(input);
  if ('error' in r) fail(r.error);
  const ok = r as Exclude<typeof r, {error: string}>;
  const out: SceneFile = {name, savedAt: new Date().toISOString(), layout: opt('layout') === 'tall' ? 'tall' : ok.layout ?? 'wide',
    atmosphere: flag('atmosphere') || ok.atmosphere === true, proposedBy: 'agent', settings: ok.p};
  mkdirSync(DIR, {recursive: true});
  writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  console.log(`wrote scenes/${name}.json`);
  console.log(`open it: http://localhost:${PORT}/#scene=${name}`);
  console.log(`code:    ${sceneCode(ok.p, out.atmosphere)}`);
}
