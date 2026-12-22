// Builds the same screens into demo/dist as three plain files that work from any folder.
import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('demo/dist', { recursive: true });
await build({
  entryPoints: ['demo/main.tsx'], outfile: 'demo/dist/app.js', bundle: true, minify: true, format: 'iife', jsx: 'automatic', target: 'es2020',
  define: { 'process.env.NODE_ENV': '"production"' },
  alias: { 'next/navigation': './demo/shims/navigation.tsx', 'next/link': './demo/shims/link.tsx' },
});
execSync('npx tailwindcss -i src/app/globals.css -o demo/dist/app.css --minify', { stdio: 'inherit' });
writeFileSync('demo/dist/index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>GameNight party games</title>
<meta name="claude:search" content="GameNight, a set of nine pass-and-play party games for one phone or laptop. Players add names, pick a game or a set, and pass the device around. Bright flat-coloured game tiles on a light page.">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"></head>
<body class="font-body bg-background text-foreground antialiased"><div id="root"></div><script src="app.js"></script></body></html>`);
