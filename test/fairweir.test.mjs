import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { labUrl, run } from '../projects/fairweir/model.js';
import { DEFAULTS, KNOBS, PRESETS } from '../projects/fairweir/scenarios.js';
import { chartSvg, seconds } from '../projects/fairweir/view.js';

const byId = (result, id) => result.results.find((row) => row.id === id);

test('the default batch flood matches the published lab', () => {
  const result = run(DEFAULTS);
  const direct = byId(result, 'Direct');
  const queue = byId(result, 'SharedQueue');
  const fair = byId(result, 'Fair');
  assert.equal(direct.chatAnswered + direct.chatFailed, 33);
  assert.equal(direct.chatFailed, 28);
  assert.equal(queue.chatFailed, 0);
  assert.equal(fair.chatFailed, 0);
  assert.equal(seconds(queue.chatP95WaitMs), '26.6 s');
  assert.equal(seconds(fair.chatP95WaitMs), '2.4 s');
  assert.match(result.verdict, /28 of 33 chat requests failed/);
  assert.match(result.verdict, /all 33 were answered/);
});

test('each example gives a described result and a drawable chart', () => {
  for (const preset of PRESETS) {
    const result = run(preset.settings);
    assert.doesNotMatch(result.verdict, /NaN|undefined|null/, preset.id);
    assert.equal(result.results.length, 3, preset.id);
    for (const row of result.results) {
      const svg = chartSvg(row, result.durationMs);
      assert.match(svg, /<svg /, preset.id);
      assert.doesNotMatch(svg, /NaN|undefined/, preset.id);
    }
  }
});

test('room for everyone says the gateway is not needed', () => {
  const room = PRESETS.find((preset) => preset.id === 'room');
  assert.match(run(room.settings).verdict, /do not need fairweir/);
});

test('every corner of the controls stays inside the lab ranges', () => {
  for (const [name, knob] of Object.entries(KNOBS)) {
    for (const value of [knob.min, knob.max]) {
      const result = run({ ...DEFAULTS, [name]: value });
      assert.equal(result.settings[name], value);
      assert.ok(result.results.every((row) => Number.isFinite(row.chatP95WaitMs) && Number.isFinite(row.batchAnswered)));
    }
  }
});

test('the lab link carries the same setup', () => {
  const url = new URL(labUrl({ ...DEFAULTS, rate: 20, weight: 4 }));
  assert.equal(url.origin + url.pathname, 'https://singhsamjot.github.io/fairweir/');
  assert.equal(url.hash, '#quota=120000&workers=24&batch=2000&rate=20&chat=2000&weight=4');
});

test('the vendored engine is fairweir v0.3.0', () => {
  const banner = readFileSync(new URL('../projects/fairweir/engine.js', import.meta.url), 'utf8').split('\n', 1)[0];
  assert.match(banner, /fairweir v0\.3\.0 \(cb9af9b\)/);
});

test('the page names the 0.3.0 release and keeps the simulation limits', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const section = html.match(/<article class="project" id="fairweir"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.match(section, /Each change reruns the scheduler from fairweir 0\.3\.0/);
  assert.match(section, /compiled from the 0\.3\.0 release/);
  assert.match(section, /releases\/download\/v0\.3\.0\/fairweir\.jar/);
  assert.match(section, /releases\/tag\/v0\.3\.0/);
  assert.match(section, /Several copies can share one quota/);
  assert.match(section, /A waiting standby can take the fence after the active board stops/);
  assert.match(section, /Joining copies refuse new work while no board is reachable/);
  assert.match(section, /Issue 1 stays open/);
  assert.match(section, /These results are simulated/);
  assert.match(section, /has not been run against a real provider/);
  assert.match(section, /No container image is published/);
  assert.doesNotMatch(section, /0\.1\.1/);
  assert.doesNotMatch(section, /0\.2\.0/);
  assert.doesNotMatch(section, /0\.2\.1/);
  assert.doesNotMatch(section, /high availability/i);
  assert.doesNotMatch(section, /\bunique\b/i);
});
