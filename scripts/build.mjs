import { readFileSync, writeFileSync } from 'node:fs';
import { renderNotFound, renderPage } from './render.mjs';

const root = new URL('../', import.meta.url);
const github = JSON.parse(readFileSync(new URL('data/github.json', root), 'utf8'));

writeFileSync(new URL('index.html', root), await renderPage(github));
writeFileSync(new URL('404.html', root), renderNotFound());
console.log('Wrote index.html and 404.html.');
