import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import projects from '../projects/index.js';
import { renderNotFound, renderPage, renderProject } from '../scripts/render.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const html = read('index.html');

test('the committed pages match the source', async () => {
  const stale = 'Run npm run build and commit the result.';
  assert.equal(html, await renderPage(JSON.parse(read('data/github.json'))), stale);
  assert.equal(read('404.html'), renderNotFound(), stale);
});

test('every local file the page refers to exists', () => {
  const paths = [...html.matchAll(/(?:href|src|data-demo)="\.\/([^"#]+)"/g)].map((m) => m[1]);
  assert.ok(paths.length > 5);
  for (const path of [...paths, 'assets/og.png']) assert.ok(existsSync(new URL(path, root)), `${path} is missing`);
});

test('every in-page link has a target, and ids are unique', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), `#${id} has no target`);
});

test('search engines are asked not to index the site', () => {
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(read('404.html'), /<meta name="robots" content="noindex, nofollow">/);
  const robots = read('robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Disallow: \/$/m);
  assert.equal(existsSync(new URL('sitemap.xml', root)), false);
});

test('the page loads nothing from other hosts', () => {
  assert.doesNotMatch(html, /<(?:script|img|iframe|source)[^>]+src="https?:/);
  assert.doesNotMatch(html, /<link[^>]+rel="(?:stylesheet|preload|icon)"[^>]+href="https?:/);
});

test('structured data parses and lists every project', () => {
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1]);
  const names = data['@graph'].filter((n) => n['@type'] === 'SoftwareSourceCode').map((n) => n.name);
  assert.deepEqual(names, projects.map((p) => p.name));
});

test('a project can be added with or without a demo', async () => {
  const project = {
    slug: 'example',
    name: 'example',
    tagline: 'An example.',
    summary: ['Text.'],
    command: ['run <file>'],
    links: [{ label: 'Source code', href: 'https://github.com/singhsamjot/example' }],
    stack: ['Python'],
    decisions: [{ title: 'Title', text: 'Text.' }],
  };
  const plain = await renderProject(project);
  assert.match(plain, /id="example"/);
  assert.match(plain, /run &#60;file&#62;/);
  assert.doesNotMatch(plain, /data-demo/);
  const withDemo = await renderProject({ ...project, demo: { module: './projects/example/demo.js', render: async () => '<p>Demo</p>' } });
  assert.match(withDemo, /data-demo="\.\/projects\/example\/demo\.js"><p>Demo<\/p>/);
});
