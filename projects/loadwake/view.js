// Markup for the loadwake demo. The build renders the first run into the page,
// and demo.js reuses the same functions when a control changes.
import { RETRIES, SCENARIOS } from './scenarios.js';

const HEIGHT = 100;
const pct = (x) => {
  const value = x * 100;
  return `${value > 99 && value < 100 ? value.toFixed(1) : Math.round(value)}%`;
};
const times = (x) => `${x < 10 ? x.toFixed(1).replace('.0', '') : Math.round(x)}×`;
const seconds = (x) => `${Math.round(x)} s`;

export const isDown = (r) => r.kind === 'metastable' || r.kind === 'collapsed';

export function verdictText(r) {
  const { dependency } = SCENARIOS[r.settings.scenario];
  const after = seconds(r.duration - r.faultEnd);
  switch (r.kind) {
    case 'metastable':
      return {
        title: 'It stays down.',
        detail: `The slowdown ended ${after} before the end of this run, and ${pct(r.endSuccess)} of requests succeed.${r.sustained ? ` Retries keep ${dependency} too busy to recover.` : ''}`,
      };
    case 'degraded':
      return {
        title: r.recoverySeconds >= 1 ? `Back in ${seconds(r.recoverySeconds)}.` : 'Back right away.',
        detail: `${pct(r.faultSuccess)} of requests succeed during the slowdown. After it ends, success returns to ${pct(r.endSuccess)}.`,
      };
    case 'healthy':
      return { title: 'Users barely notice.', detail: 'Success stays above 95% through the whole slowdown.' };
    default:
      return { title: 'Too much traffic.', detail: 'The system is overloaded before anything goes wrong.' };
  }
}

export function successPath(values) {
  const step = 1000 / (values.length - 1);
  return values.map((v, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)} ${((1 - v) * HEIGHT).toFixed(1)}`).join('');
}

export function loadPath(values, max) {
  const width = 1000 / values.length;
  return values
    .map((v, i) => {
      const h = Math.min(1, v / max) * HEIGHT;
      return h > 0 ? `M${(i * width).toFixed(1)} ${HEIGHT}h${(width * 0.6).toFixed(1)}v${(-h).toFixed(1)}h-${(width * 0.6).toFixed(1)}z` : '';
    })
    .join('');
}

export const loadScale = (r) => Math.max(4, Math.ceil(r.peakLoad));

export function chartLabel(r) {
  const { title, detail } = verdictText(r);
  return `Success rate over ${seconds(r.duration)}. ${title} ${detail} Traffic to ${SCENARIOS[r.settings.scenario].dependency} peaks at ${times(r.peakLoad)} normal.`;
}

export function hopsHtml(r) {
  const max = Math.log(Math.max(...r.hops.map((h) => h.factor), 2));
  return r.hops
    .map((h) => `<li style="--size:${(Math.log(h.factor) / max).toFixed(3)}"><b>${times(h.factor)}</b><span>${h.name}</span></li>`)
    .join('');
}

export function outputs({ retries, fault, rps }) {
  return { retries: String(retries), fault: `${fault} s`, rps: `${rps}/s` };
}

export const loadLabel = (r) => `Traffic to ${SCENARIOS[r.settings.scenario].dependency}, peaking at ${times(r.peakLoad)} normal`;

const slider = (name, label, range, value, output) => `
      <div class="lw-slider">
        <label for="lw-${name}">${label}</label>
        <output for="lw-${name}" data-out="${name}">${output}</output>
        <input type="range" id="lw-${name}" name="${name}" min="${range.min}" max="${range.max}" step="${range.step}" value="${value}">
      </div>`;

export function demoHtml(r, url) {
  const s = r.settings;
  const scenario = SCENARIOS[s.scenario];
  const { title, detail } = verdictText(r);
  const out = outputs(s);
  const x = (t) => `${((t / r.duration) * 100).toFixed(2)}%`;
  return `
<div class="lw" data-state="${isDown(r) ? 'down' : 'up'}">
  <div class="lw-top wrap">
    <div>
      <fieldset class="lw-scenarios" disabled>
        <legend class="sr-only">System to simulate</legend>
        ${Object.entries(SCENARIOS)
          .map(([id, sc]) => `<label><input type="radio" name="scenario" value="${id}"${id === s.scenario ? ' checked' : ''}><span>${sc.label}</span></label>`)
          .join('\n        ')}
      </fieldset>
      <p class="lw-story" data-story>${scenario.story}</p>
    </div>
    <div class="lw-verdict">
      <p class="lw-status" data-status-label>${isDown(r) ? 'Stays down' : 'Recovered'}</p>
      <p class="lw-title" data-title>${title}</p>
      <p data-detail>${detail}</p>
    </div>
  </div>

  <figure class="lw-chart" role="img" aria-label="${chartLabel(r)}" style="--from:${x(r.faultStart)};--to:${x(r.faultEnd)}">
    <div class="lw-chart-head wrap">
      <p>Success rate over the run. The shaded band is the slowdown.</p>
      <p class="lw-load-label" data-load-label>${loadLabel(r)}</p>
    </div>
    <div class="lw-chart-frame wrap">
      <div class="lw-y" aria-hidden="true"><span>100%</span><span>0%</span></div>
      <div class="lw-plot-stack">
        <div class="lw-plot">
          <div class="lw-fault" aria-hidden="true"></div>
          <svg viewBox="0 0 1000 ${HEIGHT}" preserveAspectRatio="none" aria-hidden="true"><path class="lw-line" data-success d="${successPath(r.success)}"/></svg>
        </div>
        <div class="lw-load">
          <svg viewBox="0 0 1000 ${HEIGHT}" preserveAspectRatio="none" aria-hidden="true"><path class="lw-bars" data-load d="${loadPath(r.load, loadScale(r))}"/></svg>
        </div>
      </div>
    </div>
  </figure>

  <fieldset class="lw-controls wrap" disabled>
    <legend class="sr-only">Retry policy and conditions</legend>
    <label class="lw-switch">
      <input type="checkbox" role="switch" name="budget"${s.budget ? ' checked' : ''}>
      <span class="lw-track" aria-hidden="true"></span>
      <span><b>Retry budget</b><small>Cap retries at 10% of traffic</small></span>
    </label>${slider('retries', 'Retries per call', RETRIES, s.retries, out.retries)}${slider('fault', 'Slowdown', scenario.fault, s.fault, out.fault)}${slider('rps', 'Requests', scenario.rps, s.rps, out.rps)}
  </fieldset>

  <div class="lw-foot wrap">
    <div>
      <h3>How far retries can multiply traffic at each service</h3>
      <ol class="lw-hops" data-hops>${hopsHtml(r)}</ol>
    </div>
    <p>Every change reruns loadwake's own engine in your browser. <a data-full href="${url}">Open this setup in the full simulator</a></p>
  </div>
  <p class="sr-only" role="status" data-status></p>
  <p class="lw-error wrap" data-error hidden>The simulator couldn't start in this browser. <a href="https://singhsamjot.github.io/loadwake/">Try the full demo instead</a>.</p>
  <noscript><p class="wrap">Turn on JavaScript to change the retry policy. The chart shows a real run with three retries and no budget.</p></noscript>
</div>`;
}
