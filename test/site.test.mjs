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

test('writemark is listed with its limits, and without a demo', () => {
  const section = html.match(/<article class="project project-plain" id="writemark"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.match(section, /https:\/\/github\.com\/singhsamjot\/writemark/);
  assert.match(section, /The idea is not new/);
  assert.match(section, /PostgreSQL 18\.7 and 19\.0/);
  assert.match(section, /not in production/);
  assert.match(section, /not published to Maven Central/);
  assert.match(section, /class="project project-plain"/);
  assert.doesNotMatch(section, /data-demo/);
  assert.match(html, /data-demo="\.\/projects\/loadwake\/demo\.js"/);
  assert.match(html, /data-demo="\.\/projects\/fairweir\/demo\.js"/);
});

test('dropaudit is listed with its limits, and without a demo or a version', () => {
  const section = html.match(/<article class="project project-plain" id="dropaudit"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.match(section, /https:\/\/github\.com\/singhsamjot\/dropaudit/);
  assert.match(section, /OTLP JSON capture/);
  assert.match(section, /otelcol-contrib 0\.167\.0/);
  assert.match(section, /exported or dropped/);
  assert.match(section, /A drop names the processor/);
  assert.match(section, /only when the Collector itself identifies it/);
  assert.match(section, /The idea is not new/);
  assert.match(section, /not a replacement for Signal Studio, otelsight, the debug exporter, or Collector metrics/);
  assert.match(section, /does not explain SDK or backend loss/);
  assert.match(section, /A capture does not diagnose a live cluster/);
  assert.match(section, /follow one traces routing connector on pinned otelcol-contrib 0\.167\.0/);
  assert.match(section, /accepts action: copy on the one traces routing connector/);
  assert.match(section, /names every destination that exported a span/);
  assert.match(section, /A matched route can be exported/);
  assert.match(section, /matches no route, with no default_pipelines, was omitted by that pinned Collector and named as routing/);
  assert.match(section, /The same span with default_pipelines was exported/);
  assert.match(section, /A destination filter drop is named as that filter/);
  assert.match(section, /If one destination drops a span and another exports it, the result is partial and names the dropping processor/);
  assert.match(section, /One export is not the whole answer/);
  assert.match(section, /A route depending on request metadata is refused unless the replay carries that metadata/);
  assert.match(section, /A capture does not contain HTTP or gRPC headers/);
  assert.match(section, /also audits one logs pipeline/);
  assert.match(section, /Two identical log records cannot be told apart/);
  assert.match(section, /A capture whose signal does not match the pipeline is refused/);
  assert.match(section, /also audits one logs routing connector/);
  assert.match(section, /names every destination that exported a log record/);
  assert.match(section, /A log that matches no route, with no default_pipelines, is reported from what that pinned Collector exported/);
  assert.match(section, /Two identical routed logs cannot be told apart/);
  assert.match(section, /Logs action copy stays refused/);
  assert.match(section, /A logs route that depends on request metadata stays refused/);
  assert.match(section, /Metrics stay uncovered/);
  assert.match(section, /Other connectors stay refused/);
  assert.doesNotMatch(section, /Logs routing and metrics stay uncovered/);
  assert.doesNotMatch(section, /identical routed logs can be told apart/i);
  assert.doesNotMatch(section, /identical log records can be told apart/i);
  assert.doesNotMatch(section, /The first version covers traces, one pinned Contrib release, and one traces pipeline/);
  assert.match(section, /class="project project-plain"/);
  assert.doesNotMatch(section, /data-demo/);
  assert.doesNotMatch(section, /unique/i);
  assert.doesNotMatch(section, /dropaudit v?\d+\.\d+/i);
  assert.doesNotMatch(html, /Fidelity|Cloudflare|Plaid/);
});

test('lateflag is listed with its limits, and without a demo or a version', () => {
  const section = html.match(/<article class="project project-plain" id="lateflag"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.match(section, /https:\/\/github\.com\/singhsamjot\/lateflag/);
  assert.match(section, /local command/);
  assert.match(section, /applies one admission policy to a fixture and then syncs scanner journals/);
  assert.match(section, /A fixture can change a scanner's reachability/);
  assert.match(section, /A reconnect uploads local admissions and does not reverse them/);
  assert.match(section, /A still-disconnected scanner can still admit the same ticket/);
  assert.match(section, /The final sync still only reports that each admission already happened/);
  assert.match(section, /Unrestricted disconnected scanners cannot guarantee one admission/);
  assert.match(section, /Synchronization cannot reverse a physical admission/);
  assert.match(section, /Assigned-gate policy reduces cross-gate risk and does not make admission unique/);
  assert.match(section, /Strict online refuses when the authority is unreachable/);
  assert.match(section, /The idea is not new/);
  assert.match(section, /This is not a door app and has not been used at a real event/);
  assert.match(section, /python3 -m lateflag demo/);
  assert.match(section, /class="project project-plain"/);
  assert.doesNotMatch(section, /data-demo/);
  assert.doesNotMatch(section, /lateflag is unique|unique project|first of its kind/i);
  assert.doesNotMatch(section, /lateflag v?\d+\.\d+/i);
  assert.doesNotMatch(html, /Fidelity|Cloudflare|Plaid/);
  assert.match(html, /This page runs the v0\.4\.0 simulator/);
  assert.match(html, /fairweir 0\.3\.0/);
  assert.match(html, /id="writemark"/);
  assert.match(html, /id="dropaudit"/);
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
