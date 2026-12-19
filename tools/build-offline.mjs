// Builds swizzy-offline.html: one self-contained file (game + Three.js + CSS)
// that opens straight from disk (double-click / AirDrop / Files app), no server needed.
// Usage: npm install && npm run build:offline
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const res = await build({
  entryPoints: [join(root, 'src/main.js')],
  bundle: true, write: false, minify: true, format: 'iife', target: 'safari15',
  alias: { three: join(root, 'vendor/three.module.min.js') },
  logLevel: 'warning',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync(join(root, 'styles.css'), 'utf8');
const icon = 'data:image/png;base64,' + readFileSync(join(root, 'icons/apple-touch-icon.png')).toString('base64');
let html = readFileSync(join(root, 'index.html'), 'utf8')
  .replace(/<link rel="manifest"[^>]*>\s*/, '')
  .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="${icon}" />`)
  .replace(/<link rel="apple-touch-icon"[^>]*>/, `<link rel="apple-touch-icon" href="${icon}" />`)
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`)
  .replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '')
  .replace(/<script type="module" src="src\/main.js"><\/script>/, () => `<script>${js}</script>`);
writeFileSync(join(root, 'swizzy-offline.html'), html);
console.log(`swizzy-offline.html written (${(html.length / 1024).toFixed(0)} KB)`);
