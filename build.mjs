// Bundles src/ into one self-contained dist/index.html (no server or network needed).
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import http from 'node:http';

async function build(plan = 'a') {
  const r = await esbuild.build({
    entryPoints: ['src/main.js'], bundle: true, minify: true, write: false,
    format: 'iife', target: 'es2022', legalComments: 'none', logLevel: 'warning', define: { __PLAN__: JSON.stringify(plan) },
  });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = readFileSync('src/style.css', 'utf8');
  let html = readFileSync('src/index.html', 'utf8')
    .replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
  if (plan === 'b') html = html.replace('<title>Apartment Walkthrough</title>', '<title>Apartment Walkthrough: Plan B (builder doorway)</title>');
  const dir = plan === 'b' ? 'dist/plan-b' : 'dist';
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/index.html', html);
  return html;
}
// Plan A (dist/index.html) and Plan B (dist/plan-b/index.html): see src/plan.js
const html = await build();
console.log(`dist/index.html  ${(html.length / 1024).toFixed(0)} KB`);
const htmlB = await build('b');
console.log(`dist/plan-b/index.html  ${(htmlB.length / 1024).toFixed(0)} KB`);
if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT) || 5178;
  http.createServer(async (q, s) => {
    if (q.url !== '/' && !q.url.startsWith('/?')) { s.writeHead(404); return s.end(); }
    try { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(await build(q.url.includes('plan=b') ? 'b' : 'a')); }
    catch (e) { s.statusCode = 500; s.end(String(e)); }
  }).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}  (rebuilds on refresh)`));
}
