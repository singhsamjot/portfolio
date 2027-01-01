// Markup for the fairweir demo. The build draws the first run into the page.
import { KNOBS, PRESETS, presetOf } from './scenarios.js';

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function seconds(ms) {
  if (ms < 100) return '0.1 s';
  return `${Math.round(ms / 100) / 10} s`;
}

export function chartLabel(result) {
  const total = result.chatAnswered + result.chatFailed;
  return `${result.label}: ${result.chatAnswered} of ${total} chat requests answered. Each mark is one chat request, placed by how long it waited.`;
}

export function waitScale(results) {
  const waits = results.flatMap((result) => result.points.map((point) => point.wait));
  return Math.max(1000, ...waits, 1);
}

export function chartSvg(result, durationMs, maxWait = waitScale([result])) {
  const width = 640;
  const height = 188;
  const padX = 18;
  const padTop = 12;
  const padBottom = 16;
  const plotH = height - padTop - padBottom;
  const scale = Math.max(maxWait, 1);
  const marks = result.points
    .map((point) => {
      const x = (padX + (point.at / durationMs) * (width - padX * 2)).toFixed(1);
      const y = (padTop + plotH - (Math.min(point.wait, scale) / scale) * plotH).toFixed(1);
      return point.ok
        ? `<circle cx="${x}" cy="${y}" r="4.5"/>`
        : `<path d="M${x} ${y}l-5-5m0 5l5-5" />`;
    })
    .join('');
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escape(chartLabel(result))}"><line x1="${padX}" y1="${height - padBottom}" x2="${width - padX}" y2="${height - padBottom}"/>${marks}</svg>`;
}

export function rowHtml(result, durationMs, maxWait) {
  const total = result.chatAnswered + result.chatFailed;
  const wait = result.chatAnswered === 0 ? 'none' : seconds(result.chatP95WaitMs);
  return `<section class="fw-row${result.id === 'Fair' ? ' fw-own' : ''}" data-row="${result.id}">
      <h3>${escape(result.label)}</h3>
      <dl>
        <div><dt>chat answered</dt><dd data-answered>${result.chatAnswered} of ${total}</dd></div>
        <div><dt>95% of those waited under</dt><dd data-wait>${wait}</dd></div>
        <div><dt>batch answered</dt><dd data-batch>${result.batchAnswered}</dd></div>
        <div><dt>refusals (429)</dt><dd data-refusals>${result.refusals}</dd></div>
      </dl>
      <div class="fw-chart-block">
        <div class="fw-y" aria-hidden="true"><span>Long wait</span><span>Short wait</span></div>
        <div class="fw-chart" data-chart>${chartSvg(result, durationMs, maxWait)}</div>
        <p class="fw-x">Each mark is one chat request. Crosses failed.</p>
      </div>
    </section>`;
}

export function demoHtml(run, url) {
  const preset = presetOf(run.settings);
  const knobs = Object.entries(KNOBS)
    .map(([name, knob]) => {
      const value = run.settings[name];
      return `<div class="fw-slider">
        <label for="fw-${name}">${knob.label}</label>
        <output for="fw-${name}" data-out="${name}">${knob.show(value)}</output>
        <input type="range" id="fw-${name}" name="${name}" min="${knob.min}" max="${knob.max}" step="${knob.step}" value="${value}">
      </div>`;
    })
    .join('\n      ');
  return `
<div class="fw">
  <p class="fw-note wrap">These results are simulated. fairweir has not been run against a real provider.</p>
  <div class="fw-top wrap">
    <fieldset class="fw-presets" disabled>
      <legend class="sr-only">Example traffic</legend>
      ${PRESETS.map((item) => `<label><input type="radio" name="preset" value="${item.id}"${item.id === preset ? ' checked' : ''}><span>${item.label}</span></label>`).join('\n      ')}
    </fieldset>
    <p class="fw-verdict" data-verdict>${escape(run.verdict)}</p>
  </div>
  <fieldset class="fw-controls wrap" disabled>
    <legend class="sr-only">Traffic</legend>
      ${knobs}
  </fieldset>
  <div class="fw-results wrap" data-results>
    ${run.results.map((result) => rowHtml(result, run.durationMs, waitScale(run.results))).join('\n    ')}
  </div>
  <p class="fw-foot wrap">Each change reruns the scheduler from fairweir 0.3.0 in your browser. <a data-full href="${url}">Open this setup in the lab</a></p>
  <p class="sr-only" role="status" data-status></p>
  <p class="fw-error wrap" data-error hidden>The simulation couldn't start in this browser. <a href="https://singhsamjot.github.io/fairweir/">Try the lab instead</a>.</p>
  <noscript><p class="wrap">Turn on JavaScript to change the traffic. The charts show a simulated run of the default batch flood.</p></noscript>
</div>`;
}
