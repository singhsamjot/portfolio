# Samjot Singh's portfolio

The source of [singhsamjot.github.io/portfolio](https://singhsamjot.github.io/portfolio/).

![Preview card: Samjot Singh, senior full-stack software engineer, above a chart of a system that fails and doesn't recover](assets/og.png)

The home page introduces Samjot and presents each project with a short result from the work. Each project has its own page, with the problem, what the tool does, the design decisions, the limits, source links, and any existing demo.

The [loadwake](https://singhsamjot.github.io/portfolio/loadwake/) page runs the engine from [loadwake](https://github.com/singhsamjot/loadwake), and visitors change a retry policy to bring a failing system back. The [fairweir](https://singhsamjot.github.io/portfolio/fairweir/) page compares three ways to share one rate limit. Those results are simulated, and fairweir has not been run against a real provider. [writemark](https://singhsamjot.github.io/portfolio/writemark/) is a Java library for read-your-writes on PostgreSQL replicas. The idea is not new. It has been tested against local PostgreSQL 18.7 and 19.0, not in production, and it is not published to Maven Central. [dropaudit](https://singhsamjot.github.io/portfolio/dropaudit/) replays an OTLP JSON capture through pinned otelcol-contrib 0.167.0. Each span is reported as exported, dropped, or rewritten. Each log record is reported as exported, dropped, or rewritten. A drop names the processor. A rewrite is not a drop. A destination name rewrite whose trace_id and span_id stayed the same stays exported, including after a colliding span-id rewrite. The renamed span is not reported as dropped. If a destination pipeline exports to more than one exporter, the result names every exporter that exported the span. A fixture with debug/health-a and debug/health-b reports both as exported for GET /health. If a destination filter drops the span, the result names that filter. One export is not the whole answer. A traces capture that already carries two spans with the same trace_id and span_id keeps both spans. If the two spans still cannot be told apart, the result says so. The dropped span is not reported as exported. A groupbytrace hold on a complete capture is reported from the export after that hold. When wait_duration is omitted, this Collector uses 1s. Replay waits longer than that hold. The idea is not new. A capture does not diagnose a live cluster. [lateflag](https://singhsamjot.github.io/portfolio/lateflag/) is a local command that applies one admission policy to a fixture and then syncs scanner journals. Unrestricted disconnected scanners cannot guarantee one admission. Synchronization cannot reverse a physical admission. Assigned-gate policy reduces cross-gate risk and does not make admission unique. The idea is not new. This is not a door app and has not been used at a real event.

## How it works

It's a static site with no framework and no runtime dependencies. A small Node script refreshes the saved GitHub data, then renders `index.html`, one `index.html` per project, and `404.html`. Those pages are committed so the repository matches the last local build. The Pages workflow runs that same build on every deploy, fetches the current public GitHub data, and publishes the rebuilt files. A content change that skips a local rebuild cannot keep serving a previous generated page.

The pages ask search engines not to index them (`noindex, nofollow`), and `/portfolio/robots.txt` asks crawlers not to fetch the site. There is no host-root `robots.txt` and no sitemap. Anyone with the link can still open the page. GitHub Pages does not set custom response headers, so these files are the crawl block.

| Path | What it holds |
| --- | --- |
| `index.html` | Home page, which introduces Samjot and presents the projects |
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
