// Renders assets/og.png and assets/apple-touch-icon.png with a local Chrome.
// Usage: CHROME=/path/to/chrome node scripts/social-images.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import site from '../content/site.js';
import { defaults, runScenario } from '../projects/loadwake/model.js';
import { loadPath, loadScale, successPath } from '../projects/loadwake/view.js';

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const assets = resolve(import.meta.dirname, '../assets');
const dir = mkdtempSync(join(tmpdir(), 'social-images-'));
const run = runScenario(defaults('checkout'));

const card = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Archivo; src: url('${pathToFileURL(join(assets, 'fonts/archivo-latin.woff2'))}'); font-weight: 400 700; font-stretch: 100% 125% }
* { margin: 0 }
body { width: 1200px; height: 630px; overflow: hidden; background: #ff6a45; color: #111; font: 400 36px/1.3 Archivo }
h1 { padding: 52px 0 0 52px; font-size: 158px; font-weight: 600; font-stretch: 112%; letter-spacing: -0.055em; line-height: .88 }
p { padding: 30px 0 0 60px }
svg { position: absolute; left: 0; width: 1200px; overflow: visible }
</style><h1>${site.name}</h1><p>${site.role}</p>
<svg style="top:345px;height:170px" viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="${successPath(run.success)}" fill="none" stroke="#111" stroke-width="7" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
<svg style="top:515px;height:80px" viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="${loadPath(run.load, loadScale(run))}" fill="#111"/></svg>`;

const icon = `<!doctype html><style>*{margin:0}svg{display:block;width:180px;height:180px}</style>${readFileSync(join(assets, 'favicon.svg'), 'utf8').replace(' rx="7"', '')}`;

function shoot(html, width, height, name) {
  const page = join(dir, `${name}.html`);
  writeFileSync(page, html);
  execFileSync(
    chrome,
    [
      '--headless',
      '--hide-scrollbars',
      '--allow-file-access-from-files',
      `--user-data-dir=${join(dir, 'profile')}`,
      `--window-size=${width},${height}`,
      `--screenshot=${join(assets, `${name}.png`)}`,
      pathToFileURL(page).href,
    ],
    { stdio: 'ignore' },
  );
}

try {
  shoot(card, 1200, 630, 'og');
  shoot(icon, 180, 180, 'apple-touch-icon');
  console.log('Wrote assets/og.png and assets/apple-touch-icon.png.');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
