import { SCENARIOS } from './scenarios.js';
import { chartLabel, hopsHtml, isDown, loadLabel, loadPath, loadScale, outputs, successPath, verdictText } from './view.js';

const MORPH_MS = 260;
const ANNOUNCE_MS = 700;

export function mount(container) {
  const root = container.querySelector('.lw');
  const $ = (selector) => root.querySelector(selector);
  const input = (name) => $(`input[name="${name}"]`);
  const fieldsets = root.querySelectorAll('fieldset');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  let latest = 0;
  let busy = false;
  let queued = false;
  let drawn = null;
  let frame = 0;
  let announcing = 0;

  const settings = () => ({
    scenario: $('input[name="scenario"]:checked').value,
    budget: input('budget').checked,
    retries: input('retries').valueAsNumber,
    fault: input('fault').valueAsNumber,
    rps: input('rps').valueAsNumber,
  });

  // One run at a time: while the worker is busy, only the newest settings wait.
  function request() {
    if (busy) {
      queued = true;
      return;
    }
    busy = true;
    worker.postMessage({ id: ++latest, settings: settings() });
  }

  function fail() {
    worker.terminate();
    for (const f of fieldsets) f.disabled = true;
    $('[data-error]').hidden = false;
  }

  function drawLines(r) {
    const to = { success: r.success, load: r.load, scale: loadScale(r) };
    const from = drawn;
    drawn = to;
    cancelAnimationFrame(frame);
    const paint = (s) => {
      $('[data-success]').setAttribute('d', successPath(s.success));
      $('[data-load]').setAttribute('d', loadPath(s.load, s.scale));
    };
    if (!from || calm.matches || from.success.length !== to.success.length || from.load.length !== to.load.length) {
      paint(to);
      return;
    }
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / MORPH_MS);
      const k = 1 - (1 - t) ** 3;
      const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
      const state = { success: mix(from.success, to.success), load: mix(from.load, to.load), scale: from.scale + (to.scale - from.scale) * k };
      drawn = t < 1 ? state : to;
      paint(drawn);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  function render(r, url) {
    const { title, detail } = verdictText(r);
    const chart = $('.lw-chart');
    root.dataset.state = isDown(r) ? 'down' : 'up';
    $('[data-status-label]').textContent = isDown(r) ? 'Stays down' : 'Recovered';
    $('[data-title]').textContent = title;
    $('[data-detail]').textContent = detail;
    $('[data-story]').textContent = SCENARIOS[r.settings.scenario].story;
    $('[data-load-label]').textContent = loadLabel(r);
    $('[data-hops]').innerHTML = hopsHtml(r);
    $('[data-full]').href = url;
    chart.setAttribute('aria-label', chartLabel(r));
    chart.style.setProperty('--from', `${(r.faultStart / r.duration) * 100}%`);
    chart.style.setProperty('--to', `${(r.faultEnd / r.duration) * 100}%`);
    drawLines(r);
    clearTimeout(announcing);
    announcing = setTimeout(() => ($('[data-status]').textContent = `${title} ${detail}`), ANNOUNCE_MS);
  }

  function showValues() {
    for (const [name, text] of Object.entries(outputs(settings()))) $(`[data-out="${name}"]`).textContent = text;
  }

  function loadScenario(id) {
    const { defaults, fault, rps } = SCENARIOS[id];
    for (const [name, range] of Object.entries({ fault, rps })) Object.assign(input(name), range);
    for (const name of ['retries', 'fault', 'rps']) input(name).value = defaults[name];
    input('budget').checked = defaults.budget;
  }

  let started = false;
  worker.onerror = fail;
  worker.onmessage = ({ data }) => {
    busy = false;
    if (data.error) return fail();
    if (!started) {
      started = true;
      for (const f of fieldsets) f.disabled = false;
      container.dataset.ready = '';
    }
    render(data.result, data.url);
    if (queued) {
      queued = false;
      request();
    }
  };

  root.addEventListener('input', (event) => {
    if (event.target.name === 'scenario') loadScenario(event.target.value);
    showValues();
    request();
  });

  // Browsers can restore old form values on reload, so start from a known state.
  $('input[name="scenario"][value="checkout"]').checked = true;
  loadScenario('checkout');
  showValues();
  request();
}
