#!/usr/bin/env node
import * as esbuild from 'esbuild';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const watch = process.argv.includes('--watch');
const outdir = resolve(root, 'public');
mkdirSync(outdir, { recursive: true });

const apiBase = process.env.GNG_API_BASE ?? 'http://localhost:8787/api/v1';

/** @type {import('esbuild').BuildOptions} */
const options = {
  entryPoints: [resolve(root, 'src/widget.ts')],
  outfile: resolve(outdir, 'widget.js'),
  bundle: true,
  format: 'iife',
  target: ['chrome100', 'firefox100', 'safari15'],
  minify: !watch,
  sourcemap: true,
  define: {
    'process.env.NODE_ENV': watch ? '"development"' : '"production"',
    GNG_API_BASE: JSON.stringify(apiBase),
  },
  legalComments: 'none',
  logLevel: 'info',
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log('🌟 widget watching for changes (out: public/widget.js)');
} else {
  const result = await esbuild.build(options);
  if (result.errors.length) process.exit(1);
  console.log(`🌟 widget built → public/widget.js`);
}
