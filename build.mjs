// Bundles src/ into one self-contained dist/index.html (no server or network needed).
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import http from 'node:http';

async function build(plan = 'b') {
  const r = await esbuild.build({
    entryPoints: ['src/main.js'], bundle: true, minify: true, write: false,
    format: 'iife', target: 'es2022', legalComments: 'none', logLevel: 'warning', define: { __PLAN__: JSON.stringify(plan) },
  });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = readFileSync('src/style.css', 'utf8');
  let html = readFileSync('src/index.html', 'utf8')
    .replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
  mkdirSync('dist', { recursive: true });
  writeFileSync('dist/index.html', html);
  return html;
}
const html = await build();
console.log(`dist/index.html  ${(html.length / 1024).toFixed(0)} KB`);
if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT) || 5178;
  http.createServer(async (q, s) => {
    if (q.url !== '/' && !q.url.startsWith('/?')) { s.writeHead(404); return s.end(); }
    try { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(await build()); }
    catch (e) { s.statusCode = 500; s.end(String(e)); }
  }).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}  (rebuilds on refresh)`));
}
