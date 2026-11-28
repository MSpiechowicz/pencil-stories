// Runs src/sandbox/scene-cli.ts (see there): bundles it with esbuild into a temporary file, then runs it.
import * as esbuild from 'esbuild';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'sandbox-scene-'));
const out = join(dir, 'scene-cli.mjs');
try {
  await esbuild.build({entryPoints: [join(HERE, 'scene-cli.ts')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error',
    banner: {js: "import {createRequire as __cr} from 'node:module'; const require = __cr(import.meta.url);"}});
  process.env.SANDBOX_ROOT ??= join(HERE, '..', '..');
  await import(pathToFileURL(out).href);
} finally {
  rmSync(dir, {recursive: true, force: true});
}
