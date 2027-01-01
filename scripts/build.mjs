import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { renderHome, renderNotFound, renderProjectPage, sitePages } from './render.mjs';
import projects from '../projects/index.js';

const root = new URL('../', import.meta.url);
const github = JSON.parse(readFileSync(new URL('data/github.json', root), 'utf8'));

writeFileSync(new URL('index.html', root), await renderHome(github));
writeFileSync(new URL('404.html', root), renderNotFound());

for (const project of projects) {
  mkdirSync(new URL(`${project.slug}/`, root), { recursive: true });
  writeFileSync(new URL(`${project.slug}/index.html`, root), await renderProjectPage(project));
}

const names = sitePages().map((p) => p.file);
console.log(`Wrote ${names.join(', ')} and 404.html.`);
