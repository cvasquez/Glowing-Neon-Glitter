#!/usr/bin/env node
import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const watch = process.argv.includes('--watch');
const outdir = resolve(root, 'public');
mkdirSync(outdir, { recursive: true });

const apiBase = process.env.GNG_API_BASE ?? '/api/v1';

/** @type {import('esbuild').BuildOptions} */
const options = {
  entryPoints: [resolve(root, 'src/app.ts')],
  outfile: resolve(outdir, 'app.js'),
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

// Copy any static html/css alongside the bundle.
function copyStatic() {
  const staticDir = resolve(root, 'src/static');
  const walk = (dir, base) => {
    for (const entry of readdirSync(dir)) {
      const p = join(dir, entry);
      const target = join(outdir, base, entry);
      if (statSync(p).isDirectory()) {
        mkdirSync(target, { recursive: true });
        walk(p, join(base, entry));
      } else {
        copyFileSync(p, target);
      }
    }
  };
  try {
    walk(staticDir, '');
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  copyStatic();
  console.log('🌟 web watching for changes (out: public/)');
} else {
  await esbuild.build(options);
  copyStatic();
  console.log('🌟 web built → public/');
}
