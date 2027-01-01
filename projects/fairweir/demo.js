import { KNOBS, PRESETS } from './scenarios.js';
import { chartSvg, seconds, waitScale } from './view.js';

const ANNOUNCE_MS = 700;

export function mount(container) {
  const root = container.querySelector('.fw');
  const $ = (selector) => root.querySelector(selector);
  const fieldsets = root.querySelectorAll('fieldset');
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  let latest = 0;
  let busy = false;
  let queued = false;
  let announcing = 0;

  const settings = () => Object.fromEntries(Object.keys(KNOBS).map((name) => [name, $(`input[name="${name}"]`).valueAsNumber]));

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
    for (const fieldset of fieldsets) fieldset.disabled = true;
    $('[data-error]').hidden = false;
  }

  function showValues() {
    const current = settings();
    for (const [name, knob] of Object.entries(KNOBS)) $(`[data-out="${name}"]`).textContent = knob.show(current[name]);
    const match = PRESETS.find((preset) => Object.keys(KNOBS).every((name) => preset.settings[name] === current[name]));
    for (const input of root.querySelectorAll('input[name="preset"]')) input.checked = input.value === match?.id;
  }

  function render(run, url) {
    $('[data-verdict]').textContent = run.verdict;
    $('[data-full]').href = url;
    const maxWait = waitScale(run.results);
    for (const result of run.results) {
      const row = $(`[data-row="${result.id}"]`);
      const total = result.chatAnswered + result.chatFailed;
      row.querySelector('[data-answered]').textContent = `${result.chatAnswered} of ${total}`;
      row.querySelector('[data-wait]').textContent = result.chatAnswered === 0 ? 'none' : seconds(result.chatP95WaitMs);
      row.querySelector('[data-batch]').textContent = String(result.batchAnswered);
      row.querySelector('[data-refusals]').textContent = String(result.refusals);
      row.querySelector('[data-chart]').innerHTML = chartSvg(result, run.durationMs, maxWait);
    }
    clearTimeout(announcing);
    announcing = setTimeout(() => ($('[data-status]').textContent = run.verdict), ANNOUNCE_MS);
  }

  let started = false;
  worker.onerror = fail;
  worker.onmessage = ({ data }) => {
    busy = false;
    if (data.error) return fail();
    if (!started) {
      started = true;
      for (const fieldset of fieldsets) fieldset.disabled = false;
      container.dataset.ready = '';
    }
    render(data.result, data.url);
    if (queued) {
      queued = false;
      request();
    }
  };

  root.addEventListener('input', (event) => {
    if (event.target.name === 'preset') {
      const preset = PRESETS.find((item) => item.id === event.target.value);
      for (const [name, value] of Object.entries(preset.settings)) $(`input[name="${name}"]`).value = value;
    }
    showValues();
    request();
  });

  const start = PRESETS[0].settings;
  for (const [name, value] of Object.entries(start)) $(`input[name="${name}"]`).value = value;
  showValues();
  request();
}
