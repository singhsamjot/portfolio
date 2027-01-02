import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import projects from '../projects/index.js';
import { renderHome, renderNotFound, renderProject, renderProjectPage } from '../scripts/render.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const html = read('index.html');
const github = JSON.parse(read('data/github.json'));
const projectHtml = Object.fromEntries(projects.map((p) => [p.slug, read(`${p.slug}/index.html`)]));
const allPages = [html, read('404.html'), ...Object.values(projectHtml)];

test('the committed pages match the source', async () => {
  const stale = 'Run npm run build and commit the result.';
  assert.equal(html, await renderHome(github), stale);
  assert.equal(read('404.html'), renderNotFound(), stale);
  for (const project of projects) {
    assert.equal(projectHtml[project.slug], await renderProjectPage(project), stale);
  }
});

test('the build refreshes the saved GitHub snapshot before writing pages', () => {
  const build = read('scripts/build.mjs');
  assert.match(build, /fetchGitHub/);
  assert.match(build, /data\/github\.json/);
  assert.equal(typeof github.fetchedAt, 'string');
  assert.ok(github.commits.length > 0);
  assert.ok(github.repos.length > 0);
  assert.doesNotMatch(html, /Recent work on GitHub/);
  assert.doesNotMatch(html, /data-github/);
  for (const commit of github.commits) {
    assert.doesNotMatch(html, new RegExp(commit.sha));
  }
});

test('the Pages deploy refreshes the GitHub snapshot before publishing', () => {
  const workflow = read('.github/workflows/pages.yml');
  assert.match(workflow, /npm run build/);
  assert.match(workflow, /upload-pages-artifact/);
  assert.match(workflow, /deploy-pages/);
  const buildAt = workflow.indexOf('npm run build');
  const uploadAt = workflow.indexOf('upload-pages-artifact');
  assert.ok(buildAt >= 0 && uploadAt > buildAt);
});

test('every local file a page refers to exists', () => {
  for (const page of [html, ...Object.values(projectHtml)]) {
    const paths = [...page.matchAll(/(?:href|src|data-demo)="(\.\.?\/[^"#]+)"/g)].map((m) => m[1]);
    assert.ok(paths.length > 3);
    for (const path of paths) {
      const resolved = new URL(path, page === html ? root : new URL(`${projects.find((p) => projectHtml[p.slug] === page).slug}/`, root));
      const target = path.endsWith('/') ? new URL('index.html', resolved) : resolved;
      assert.ok(existsSync(target), `${path} is missing`);
    }
  }
  assert.ok(existsSync(new URL('assets/og.png', root)));
});

test('every in-page link has a target, and ids are unique', () => {
  for (const page of [html, ...Object.values(projectHtml)]) {
    const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [, id] of page.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), `#${id} has no target`);
  }
});

test('search engines are asked not to index the site', () => {
  for (const page of allPages) assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
  const robots = read('robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Disallow: \/$/m);
  assert.equal(existsSync(new URL('sitemap.xml', root)), false);
  assert.equal(existsSync(new URL('../robots.txt', root)), false);
});

test('the missing page keeps the site chrome', () => {
  const missing = read('404.html');
  assert.match(missing, /<header class="site-header">/);
  assert.match(missing, /class="nav-narrow"/);
  assert.match(missing, /nav-close-label">Close</);
  assert.match(missing, /id="contact"/);
  assert.match(missing, /href="\/portfolio\/loadwake\/"/);
  assert.match(missing, /Page not found/);
});

test('install commands wrap instead of clipping', () => {
  const css = read('assets/site.css');
  assert.match(css, /white-space: pre-wrap/);
  assert.match(css, /overflow-wrap: anywhere/);
  assert.match(css, /scroll-padding-top: 4\.75rem/);
});

test('the pages load nothing from other hosts', () => {
  for (const page of allPages) {
    assert.doesNotMatch(page, /<(?:script|img|iframe|source)[^>]+src="https?:/);
    assert.doesNotMatch(page, /<link[^>]+rel="(?:stylesheet|preload|icon)"[^>]+href="https?:/);
  }
});

test('the home page introduces Samjot and links to each project without the full writeups', () => {
  assert.match(html, /<h1>Samjot Singh<\/h1>/);
  assert.match(html, /Senior full-stack software engineer/);
  for (const project of projects) {
    assert.match(html, new RegExp(`href="\\./${project.slug}/"`));
    assert.match(html, new RegExp(project.tagline.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.doesNotMatch(html, /Design decisions/);
    assert.doesNotMatch(html, new RegExp(project.summary[1].replace(/<[^>]+>/g, '').slice(0, 40).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(html, /data-demo/);
  assert.doesNotMatch(html, /Every policy faces the same traffic/);
  assert.doesNotMatch(html, /These results are simulated\. fairweir has not been run against a real provider/);
  assert.doesNotMatch(html, /Each project is on its own page/);
  assert.doesNotMatch(html, /intro-note/);
  assert.match(html, /class="work-card"/);
  assert.match(html, /I build distributed systems, cloud infrastructure and <span class="nowrap">AI-powered<\/span> applications, in Scala, Java, Python, TypeScript and React\./);
  assert.doesNotMatch(html, /intro-panel/);
  assert.doesNotMatch(html, /Languages and focus/);
  assert.doesNotMatch(html, /What I work on/);
  assert.doesNotMatch(html, /Products and developer tools built on language models/);
});

test('structured data parses and lists every project', () => {
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1]);
  const names = data['@graph'].filter((n) => n['@type'] === 'SoftwareSourceCode').map((n) => n.name);
  assert.deepEqual(names, projects.map((p) => p.name));
});

test('each project page keeps the technical writeup, source links, and any existing demo', () => {
  for (const project of projects) {
    const page = projectHtml[project.slug];
    assert.match(page, new RegExp(`<h1 id="${project.slug}-name">${project.name}</h1>`));
    assert.match(page, /Problem/);
    assert.match(page, /What it does/);
    assert.match(page, /Design decisions/);
    assert.match(page, /Limits/);
    assert.match(page, new RegExp(`https://github.com/${project.repo}`));
    if (project.demo) assert.match(page, new RegExp(`data-demo="\\.\\./projects/${project.slug}/demo\\.js"`));
    else assert.doesNotMatch(page, /data-demo/);
    assert.doesNotMatch(page, /Fidelity|Cloudflare|Plaid/);
    assert.doesNotMatch(page, /(?:is unique|unique project|first of its kind)/i);
    assert.doesNotMatch(page, /Open about its limits/);
    if (project.slug === 'dropaudit') assert.match(page, /span_pruning/);
    else assert.doesNotMatch(page, /span_pruning/);
    assert.match(page, /nav-close-label">Close</);
    const escaped = project.command
      .join('\n')
      .replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
      .replace(/\//g, '/<wbr>');
    assert.match(page, new RegExp(escaped.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('writemark, dropaudit, and lateflag show the same fixture result as the home row', () => {
  assert.match(html, /Health-filter fixture/);
  assert.match(projectHtml.dropaudit, /class="work-preview project-result"/);
  assert.match(projectHtml.dropaudit, /Health-filter fixture/);
  assert.match(projectHtml.dropaudit, /GET \/health/);
  assert.match(projectHtml.dropaudit, /dropped, filter/);
  assert.match(projectHtml.dropaudit, /GET \/cart/);
  assert.match(projectHtml.dropaudit, /<details class="finding-notes">/);
  assert.match(projectHtml.writemark, /class="work-preview project-result"/);
  assert.match(projectHtml.writemark, /Read after a commit/);
  assert.match(projectHtml.writemark, /Read from the replica/);
  assert.match(projectHtml.writemark, /Read from the primary/);
  assert.match(projectHtml.lateflag, /class="work-preview project-result"/);
  assert.match(projectHtml.lateflag, /Disconnected scanners, ticket T/);
  assert.match(projectHtml.lateflag, /conflict, already admitted/);
});

test('writemark is listed with its limits, and without a demo', () => {
  const section = projectHtml.writemark;
  assert.match(section, /https:\/\/github\.com\/singhsamjot\/writemark/);
  assert.match(section, /The idea is not new/);
  assert.match(section, /PostgreSQL 18\.7 and 19\.0/);
  assert.match(section, /not in production/);
  assert.match(section, /not published to Maven Central/);
  assert.match(section, /class="project project-plain"/);
  assert.doesNotMatch(section, /data-demo/);
});

test('dropaudit is listed with its limits, and without a demo or a version', () => {
  const section = projectHtml.dropaudit;
  assert.match(section, /https:\/\/github\.com\/singhsamjot\/dropaudit/);
  assert.match(section, /OTLP JSON capture/);
  assert.match(section, /otelcol-contrib 0\.167\.0/);
  assert.match(section, /Each span is reported as exported, dropped, or rewritten/);
  assert.match(section, /Each log record is reported as exported, dropped, or rewritten/);
  assert.doesNotMatch(section, /reports each span or log record as exported or dropped/);
  assert.doesNotMatch(section, /Each span is reported as exported or dropped/);
  assert.match(section, /A drop names the processor/);
  assert.match(section, /A traces identity rewrite is not a drop/);
  assert.match(section, /reported as rewritten when pinned otelcol-contrib 0\.167\.0 exported the span, not as a drop/);
  assert.match(section, /A destination traces rewrite is reported from the Collector export and is not a drop/);
  assert.match(section, /A rewrite onto an identity another exported span already carries is reported from that export/);
  assert.match(section, /The result can say those spans now share an identity/);
  assert.match(section, /If a colliding rewrite is followed by a route, each span is reported from the destinations that received that span/);
  assert.match(section, /A rewritten span is paired to a destination by rewritten identity and name/);
  assert.match(section, /A sibling is not reported as exported, or as dropped, on a destination that never received it/);
  assert.match(section, /That includes action: copy/);
  assert.match(section, /If a rewrite is followed by a filter that omits the rewritten span, the result names that filter from the rewritten identity/);
  assert.match(section, /If that filter is on a destination pipeline, the result names that filter for that span only/);
  assert.match(section, /When two exported spans still share an identity and prefix replay cannot tell which span is which, the result says those identities cannot be told apart/);
  assert.match(section, /A destination name rewrite whose trace_id and span_id stayed the same stays exported, including after a colliding span-id rewrite/);
  assert.match(section, /That destination export is paired by the rewritten identity when the destination wrote one span with that identity/);
  assert.match(section, /If two exported spans still cannot be told apart, the result says so/);
  assert.match(section, /The renamed span is not reported as dropped/);
  assert.doesNotMatch(section, /A name rewrite that leaves trace_id and span_id unchanged can stay exported/);
  assert.match(section, /A traces capture that already carries two spans with the same trace_id and span_id keeps both spans/);
  assert.match(section, /When those spans have different names, an export is paired by identity and name/);
  assert.match(section, /A sibling export is not treated as proof that the other span was exported/);
  assert.match(section, /If the two spans still cannot be told apart, the result says so/);
  assert.match(section, /The dropped span is not reported as exported/);
  assert.match(section, /Two spans that share trace_id, span_id, and name cannot be told apart/);
  assert.match(section, /A groupbytrace hold on a complete capture is reported from the export after that hold/);
  assert.match(section, /When wait_duration is omitted, this Collector uses 1s/);
  assert.match(section, /Replay waits longer than that hold, including prefix replay and a destination groupbytrace/);
  assert.doesNotMatch(section, /a colliding rewrite is a drop/i);
  assert.match(section, /--span-id still explains a span id from the capture/);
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
  assert.match(section, /If a destination pipeline exports to more than one exporter, the result names every exporter that exported the span/);
  assert.match(section, /A fixture with debug\/health-a and debug\/health-b reports both as exported for GET \/health/);
  assert.match(section, /If a destination filter drops the span, the result names that filter/);
  assert.match(section, /A traces destination pipeline that exports to more than one exporter is covered by naming every exporter that exported the span/);
  assert.match(section, /Fan-out from the input pipeline stays refused/);
  assert.match(section, /Logs destination fan-out is refused/);
  assert.match(section, /A span_pruning collapse is reported from the export/);
  assert.match(section, /A collapsed leaf is reported dropped and named span_pruning/);
  assert.match(section, /The result says this Collector replaced the original span with a summary span/);
  assert.match(section, /When this Collector wrote more than one summary span with the same name, each collapsed leaf is paired to the summary this export carried, using the parent and the attributes that summary kept/);
  assert.match(section, /Those original leaf ids are dropped and named span_pruning, not rewritten/);
  assert.match(section, /A collapsed leaf is also paired when that summary's parent is itself a summary span/);
  assert.match(section, /A capture parent id that this Collector replaced is not a reason to refuse that pairing/);
  assert.match(section, /If this Collector replaced similar parent spans with a summary parent, those original parent span ids are reported dropped and named span_pruning/);
  assert.match(section, /If a later filter omits the summary span, the result names that filter for the collapsed leaves/);
  assert.match(section, /If a later filter omits one summary, the result names that filter for that group's collapsed leaves/);
  assert.match(section, /If a later filter omits every summary with that name, the result names that filter/);
  assert.match(section, /If a later filter omits a summary parent, the result names that filter for that original parent/);
  assert.match(section, /The collapsed leaves stay named span_pruning unless a later filter also omits the leaf summary/);
  assert.match(section, /If a later filter omits the parent, the result names that filter as a drop/);
  assert.match(section, /The command does not invent a span id/);
  assert.match(section, /Below the aggregate threshold, original leaf ids stay exported/);
  assert.match(section, /A destination span_pruning collapse is reported from that destination export/);
  assert.match(section, /Original leaf span ids that this destination replaced with a summary span are dropped and named span_pruning on that destination/);
  assert.match(section, /An original parent that this destination replaced is dropped and named span_pruning on that destination/);
  assert.match(section, /The parent stays exported on that destination when this Collector still exported that parent/);
  assert.match(section, /A surviving summary with the same name is not the original span/);
  assert.match(section, /If a copy destination did not prune, those original ids stay exported from that copy destination/);
  assert.match(section, /If the pruning destination fans out, the result names every exporter that exported the parent and does not name an exporter as having exported those original leaf ids/);
  assert.match(section, /If a later destination filter omits the summary, that filter is named for the collapsed leaves on that destination/);
  assert.match(section, /A span_pruning collapse on a routing input pipeline is reported from the export/);
  assert.match(section, /Original leaf span ids that this Collector replaced with a summary span are dropped and named span_pruning/);
  assert.match(section, /The parent stays exported on the destination that received it when this Collector still exported that parent/);
  assert.match(section, /If a later destination filter omits the summary, that filter is named for the collapsed leaves\./);
  assert.match(section, /Outlier preservation stays later/);
  assert.doesNotMatch(section, /log_dedup stay later/);
  assert.doesNotMatch(section, /log_dedup stays for later/);
  assert.doesNotMatch(section, /Outlier preservation and log_dedup stay later/);
  assert.doesNotMatch(section, /span_pruning on a routing input pipeline, outlier preservation, and log_dedup stay later/);
  assert.doesNotMatch(section, /Destination span_pruning,/);
  assert.doesNotMatch(section, /parent aggregation above the leaves/);
  assert.match(section, /If one destination drops a span and another exports it, the result is partial and names the dropping processor/);
  assert.match(section, /One export is not the whole answer/);
  assert.match(section, /A route depending on request metadata is refused unless the replay carries that metadata/);
  assert.match(section, /A capture does not contain HTTP or gRPC headers/);
  assert.match(section, /also audits one logs pipeline/);
  assert.match(section, /reported as rewritten when pinned otelcol-contrib 0\.167\.0 exported the record, not as a drop/);
  assert.match(section, /A rewrite is not a drop/);
  assert.match(section, /A destination logs rewrite is reported from the Collector export and is not a drop/);
  assert.match(section, /A real filter drop stays a drop/);
  assert.match(section, /If a destination rewrite is followed by a destination filter that omits the rewritten record, the result names that filter/);
  assert.match(section, /Two identical log records cannot be told apart/);
  assert.match(section, /Two records that still share an identity after a rewrite cannot be told apart/);
  assert.match(section, /A logs identity rewrite is reported from the export, even without log_dedup/);
  assert.match(section, /If this Collector still exported the rewritten record, the result is rewritten/);
  assert.match(section, /If two records still cannot be told apart, the result says so/);
  assert.match(section, /If a later filter omits that rewritten record, that filter is named/);
  assert.match(section, /A logs rewrite of both body and time is reported from the export/);
  assert.match(section, /If this Collector still exported the rewritten record, the result is rewritten/);
  assert.match(section, /If a later filter omits that rewritten record, that filter is named/);
  assert.match(section, /A destination rewrite of body and time is reported from that destination export/);
  assert.match(section, /If two records still cannot be told apart, the result says so/);
  assert.match(section, /A logs span-id rewrite is reported from the export/);
  assert.match(section, /If this Collector still exported the rewritten record, the result is rewritten/);
  assert.match(section, /If a later filter omits that rewritten record, that filter is named/);
  assert.match(section, /A destination rewrite of those span ids is reported from that destination export/);
  assert.match(section, /The command does not invent a log identity/);
  assert.match(section, /If two rewritten records still cannot be told apart, the result says so/);
  assert.match(section, /A logs rewrite of body, time, and http.route is reported from the export/);
  assert.match(section, /When this Collector still exported the rewritten health-filter logs, the result is rewritten/);
  assert.match(section, /A later filter\/cart names that filter/);
  assert.match(section, /The destination rewrite is reported from logs\/app/);
  assert.match(section, /If two rewritten records still cannot be told apart, the result says so/);
  assert.match(section, /A log_dedup collapse is reported from the export/);
  assert.match(section, /A log record this Collector replaced through log_dedup is reported rewritten when that survivor is still in the export/);
  assert.match(section, /A distinguishable log record this Collector omitted is dropped and named log_dedup/);
  assert.match(section, /If a later filter omits the rewritten survivor, that filter is named/);
  assert.match(section, /A later logs rewrite after log_dedup is reported from the export/);
  assert.match(section, /If this Collector still exported the rewritten survivor, the result is rewritten/);
  assert.match(section, /If a later filter omits that rewritten record, that filter is named/);
  assert.match(section, /An input-pipeline log_dedup survivor is followed onto each destination from the export/);
  assert.match(section, /If a destination processor rewrites that survivor and this Collector still exported it, the result is rewritten/);
  assert.match(section, /If a destination filter omits the survivor, that filter is named/);
  assert.match(section, /A capture whose signal does not match the pipeline is refused/);
  assert.match(section, /also audits one logs routing connector/);
  assert.match(section, /names every destination that exported a log record/);
  assert.match(section, /audits action: copy on the one logs routing connector/);
  assert.match(section, /A log can leave through more than one pipeline/);
  assert.match(section, /A log that matches no route, with no default_pipelines, is reported from what that pinned Collector exported/);
  assert.match(section, /Two identical routed logs cannot be told apart/);
  assert.match(section, /A copy route\(\) where true evaluation is not reported as identifying one log record/);
  assert.match(section, /Two identical copied logs cannot be told apart/);
  assert.match(section, /A logs route that depends on request metadata stays refused/);
  assert.match(section, /Logs metadata routes and metrics stay refused or uncovered/);
  assert.match(section, /A mixed traces-and-logs audit stays refused/);
  assert.match(section, /Other connectors stay refused/);
  assert.doesNotMatch(section, /Logs action copy stays refused/);
  assert.doesNotMatch(section, /Logs routing and metrics stay uncovered/);
  assert.doesNotMatch(section, /identical routed logs can be told apart/i);
  assert.doesNotMatch(section, /identical copied logs can be told apart/i);
  assert.doesNotMatch(section, /identical log records can be told apart/i);
  assert.doesNotMatch(section, /a rewrite is a drop/i);
  assert.doesNotMatch(section, /The first version covers traces, one pinned Contrib release, and one traces pipeline/);
  assert.match(section, /class="project project-plain"/);
  assert.doesNotMatch(section, /data-demo/);
  assert.doesNotMatch(section, /unique/i);
  assert.doesNotMatch(section, /dropaudit v?\d+\.\d+/i);
  assert.doesNotMatch(html, /Fidelity|Cloudflare|Plaid/);
});

test('lateflag is listed with its limits, and without a demo or a version', () => {
  const section = projectHtml.lateflag;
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
  assert.match(projectHtml.loadwake, /This page runs the v0\.4\.0 simulator/);
  assert.match(projectHtml.fairweir, /fairweir 0\.3\.0/);
});

test('a project can be added with or without a demo', async () => {
  const project = {
    slug: 'example',
    name: 'example',
    tagline: 'An example.',
    language: 'Python',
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
  assert.match(withDemo, /data-demo="\.\.\/projects\/example\/demo\.js"><p>Demo<\/p>/);
});
