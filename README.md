# Samjot Singh's portfolio

The source of [singhsamjot.github.io/portfolio](https://singhsamjot.github.io/portfolio/).

![Preview card: Samjot Singh, senior full-stack software engineer, above a chart of a system that fails and doesn't recover](assets/og.png)

The home page introduces Samjot and presents each project as a case-study entry. Each project has its own page, with the problem, what the tool does, the design decisions, the limits, source links, and any existing demo.

The [loadwake](https://singhsamjot.github.io/portfolio/loadwake/) page runs the engine from [loadwake](https://github.com/singhsamjot/loadwake), and visitors change a retry policy to bring a failing system back. The [fairweir](https://singhsamjot.github.io/portfolio/fairweir/) page compares three ways to share one rate limit. Those results are simulated, and fairweir has not been run against a real provider. [writemark](https://singhsamjot.github.io/portfolio/writemark/) is a Java library for read-your-writes on PostgreSQL replicas. The idea is not new. It has been tested against local PostgreSQL 18.7 and 19.0, not in production, and it is not published to Maven Central. [dropaudit](https://singhsamjot.github.io/portfolio/dropaudit/) replays an OTLP JSON capture through pinned otelcol-contrib 0.167.0. Each span is reported as exported, dropped, or rewritten. Each log record is reported as exported, dropped, or rewritten. A drop names the processor. A traces identity rewrite is not a drop. A destination traces rewrite is reported from the Collector export and is not a drop. A rewrite onto an identity another exported span already carries is reported from that export. The result can say those spans now share an identity. If a colliding rewrite is followed by a route, each span is reported from the destinations that received that span. A rewritten span is paired to a destination by rewritten identity and name. A sibling is not reported as exported, or as dropped, on a destination that never received it. That includes action: copy. If a rewrite is followed by a filter that omits the rewritten span, the result names that filter from the rewritten identity. If that filter is on a destination pipeline, the result names that filter for that span only. A destination name rewrite whose trace_id and span_id stayed the same stays exported, including after a colliding span-id rewrite. That destination export is paired by the rewritten identity when the destination wrote one span with that identity. If two exported spans still cannot be told apart, the result says so. The renamed span is not reported as dropped. --span-id still explains a span id from the capture. A traces capture that already carries two spans with the same trace_id and span_id keeps both spans. When those spans have different names, an export is paired by identity and name. A sibling export is not treated as proof that the other span was exported. If the two spans still cannot be told apart, the result says so. The dropped span is not reported as exported. The command can follow one traces routing connector on that pinned Collector. The command accepts action: copy on the one traces routing connector, and it names every destination that exported a span. A matched route can be exported. A span that matches no route, with no default_pipelines, was omitted by that pinned Collector and named as routing. The same span with default_pipelines was exported. A destination filter drop is named as that filter. If one destination drops a span and another exports it, the result is partial and names the dropping processor. One export is not the whole answer. A route depending on request metadata is refused unless the replay carries that metadata. A capture does not contain HTTP or gRPC headers. The command also audits one logs pipeline. A logs processor that rewrites a field used in log identity is reported as rewritten when pinned otelcol-contrib 0.167.0 exported the record, not as a drop. A destination logs rewrite is reported from the Collector export and is not a drop. A real filter drop stays a drop. If a destination rewrite is followed by a destination filter that omits the rewritten record, the result names that filter. Two identical log records cannot be told apart. Two records that still share an identity after a rewrite cannot be told apart. log_dedup stays for later. A capture whose signal does not match the pipeline is refused. The command also audits one logs routing connector, and it names every destination that exported a log record. The command audits action: copy on the one logs routing connector. A log can leave through more than one pipeline. One export is not the whole answer. A log that matches no route, with no default_pipelines, is reported from what that pinned Collector exported. Two identical routed logs cannot be told apart. A copy route() where true evaluation is not reported as identifying one log record. Two identical copied logs cannot be told apart. A logs route that depends on request metadata stays refused. The idea is not new. It is not a replacement for Signal Studio, otelsight, the debug exporter, or Collector metrics. It does not explain SDK or backend loss. A capture does not diagnose a live cluster. A groupbytrace hold on a complete capture is reported from the export after that hold. Logs metadata routes and metrics stay refused or uncovered. A mixed traces-and-logs audit stays refused. Other connectors stay refused. Two spans that share trace_id, span_id, and name cannot be told apart. [lateflag](https://singhsamjot.github.io/portfolio/lateflag/) is a local command that applies one admission policy to a fixture and then syncs scanner journals. A fixture can change a scanner's reachability. A reconnect uploads local admissions and does not reverse them. A still-disconnected scanner can still admit the same ticket. The final sync still only reports that each admission already happened. Unrestricted disconnected scanners cannot guarantee one admission. Synchronization cannot reverse a physical admission. Assigned-gate policy reduces cross-gate risk and does not make admission unique. Strict online refuses when the authority is unreachable. The idea is not new. This is not a door app and has not been used at a real event.

## How it works

It's a static site with no framework and no runtime dependencies. A small Node script refreshes the saved GitHub data, then renders `index.html`, one `index.html` per project, and `404.html`. Those pages are committed so the repository matches the last local build. The Pages workflow runs that same build on every deploy, fetches the current public GitHub data, and publishes the rebuilt files. A content change that skips a local rebuild cannot keep serving a previous generated page.

The pages ask search engines not to index them (`noindex, nofollow`), and `/portfolio/robots.txt` asks crawlers not to fetch the site. There is no host-root `robots.txt` and no sitemap. Anyone with the link can still open the page. GitHub Pages does not set custom response headers, so these files are the crawl block.

| Path | What it holds |
| --- | --- |
| `index.html` | Home page, which introduces Samjot and leads with the projects |
| `loadwake/`, `fairweir/`, `writemark/`, `dropaudit/`, `lateflag/` | One page per project, with the writeup, limits, source links, and any demo |
| `content/site.js` | Name, introduction, and contact links |
| `projects/` | One folder per project, listed in order in `projects/index.js` |
| `assets/` | Styles, fonts and images |
| `data/github.json` | The saved GitHub data used when the API can't be reached |
| `scripts/` | Build, local server and update scripts |
| `sw.js` | Removes the service worker that the previous version of this site installed |
| `robots.txt` | Asks crawlers not to index the site |

**Demos** live on the loadwake and fairweir project pages. They load only when they are close to the screen. The build renders each demo's first state into the page, so it is readable before any script runs, and without JavaScript.

**GitHub data** comes from the public API. Local builds send no token. The Pages workflow sends the Actions token so the deploy is not limited as an anonymous client. The build saves that response into `data/github.json`. The home page does not show the commit feed or repository cards.

## Develop

You need Node.js 22 or later. There is nothing to install.

```bash
npm start       # http://127.0.0.1:4173/portfolio/
npm run build   # refreshes GitHub data, then rebuilds after changing content/, projects/ or scripts/render.mjs
npm test
```

The tests fail if the committed pages don't match their source, so run the build before you commit.

## Add a project

1. Create `projects/<slug>/project.js`. Copy the fields from [`projects/loadwake/project.js`](projects/loadwake/project.js). Leave out `demo` if there isn't one.
2. Import it in [`projects/index.js`](projects/index.js). The order there is the order on the home page and in the site navigation.
3. Run `npm run build`, which refreshes the saved GitHub data and builds the pages.

A demo has three fields:

| Field | What it does |
| --- | --- |
| `render` | Returns the demo's first state as HTML. It runs in Node during the build. |
| `module` | A browser module that exports `mount(container)`, where `container` holds that HTML. Set `container.dataset.ready` once the controls work. |
| `styles` | A stylesheet for the demo. Start each selector with the demo's own class. |

If the HTML includes a hidden element with `data-error`, the page reveals it when the module can't load. The content security policy allows scripts and workers from this site only, and network requests to `api.github.com` only.

## Move the site

Nothing depends on this repository's history. Copy the files, change `url` and `repo` in `content/site.js`, and run `npm run build`. If the address stays the same, keep `sw.js`.

## Update loadwake

`projects/loadwake/engine.js` is built from a tagged loadwake release:

```bash
node scripts/vendor-loadwake.mjs v0.4.0
npm run build && npm test
```

## Update fairweir

`projects/fairweir/engine.js` is built from a tagged fairweir release. You need a JDK 21 and sbt:

```bash
node scripts/vendor-fairweir.mjs v0.3.0
npm run build && npm test
```

`node scripts/social-images.mjs` redraws the link preview image with a local copy of Chrome.

## Credits

Display titles use [Source Serif 4](https://github.com/adobe-fonts/source-serif), and body text uses [Source Sans 3](https://github.com/adobe-fonts/source-sans). Both are under the SIL Open Font License ([Source Serif 4](assets/fonts/OFL-SourceSerif4.txt), [Source Sans 3](assets/fonts/OFL-SourceSans3.txt)).
