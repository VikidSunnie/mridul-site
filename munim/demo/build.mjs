// Builds the same app into demo/dist as three plain files that work from any folder.
import { build } from 'esbuild';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('demo/dist', { recursive: true });
await build({ entryPoints: ['demo/main.tsx'], outfile: 'demo/dist/app.js', bundle: true, minify: true, format: 'iife', jsx: 'automatic', target: 'es2020', define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_LIVE_AI': '"0"' } });
cpSync('src/app/globals.css', 'demo/dist/app.css');
writeFileSync('demo/dist/index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Munim audit workspace</title>
<meta name="claude:search" content="Munim, a demo audit and GST workspace for accounting firms. Scores every journal entry with ten tests, matches GST credits, drafts findings to accept or dismiss, and records two-person sign-offs. White panels, a blue review band and a scatter map of the ledger. All data is made up.">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"></head><body><div id="root"></div><script src="app.js"></script></body></html>`);
