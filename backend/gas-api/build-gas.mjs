/**
 * Bundles `backend/gas-api/src/main.ts` into a single GAS-ready `backend/gas-api/dist/Code.gs`
 * using the `esbuild` binary already installed via Vite (zero extra dependencies).
 *
 * Usage: node backend/gas-api/build-gas.mjs
 */
import { build } from 'esbuild';
import { mkdirSync, copyFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(__dirname, 'dist');
mkdirSync(distDir, { recursive: true });

await build({
  entryPoints: [resolve(__dirname, 'src/main.ts')],
  outfile: resolve(distDir, 'Code.gs'),
  bundle: true,
  format: 'iife',
  globalName: 'NxLifeApi',
  target: 'es2020',
  platform: 'neutral',
  footer: {
    js: '\nfunction doPost(e) { return NxLifeApi.doPost(e); }\nfunction doGet() { return NxLifeApi.doGet(); }\n',
  },
});

copyFileSync(resolve(__dirname, 'appsscript.json'), resolve(distDir, 'appsscript.json'));
console.log('Built GAS bundle -> backend/gas-api/dist/Code.gs');
