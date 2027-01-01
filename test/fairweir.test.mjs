import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { labUrl, run } from '../projects/fairweir/model.js';
import { DEFAULTS, KNOBS, PRESETS } from '../projects/fairweir/scenarios.js';
import { chartSvg, seconds, waitScale } from '../projects/fairweir/view.js';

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
    const maxWait = waitScale(result.results);
    assert.ok(maxWait >= 1000, preset.id);
    for (const row of result.results) {
      const svg = chartSvg(row, result.durationMs, maxWait);
      assert.match(svg, /<svg /, preset.id);
      assert.match(svg, /viewBox="0 0 640 188"/, preset.id);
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
  const html = readFileSync(new URL('../fairweir/index.html', import.meta.url), 'utf8');
  assert.match(html, /Each change reruns the scheduler from fairweir 0\.3\.0/);
  assert.match(html, /compiled from the 0\.3\.0 release/);
  assert.match(html.replaceAll('<wbr>', ''), /releases\/download\/v0\.3\.0\/fairweir\.jar/);
  assert.match(html, /releases\/tag\/v0\.3\.0/);
  assert.match(html, /Several copies can share one quota/);
  assert.match(html, /A waiting standby can take the fence after the active board stops/);
  assert.match(html, /Joining copies refuse new work while no board is reachable/);
  assert.match(html, /Issue 1 stays open/);
  assert.match(html, /These results are simulated/);
  assert.match(html, /has not been run against a real provider/);
  assert.match(html, /No container image is published/);
  assert.match(html, /data-demo="\.\.\/projects\/fairweir\/demo\.js"/);
  assert.doesNotMatch(html, /0\.1\.1/);
  assert.doesNotMatch(html, /0\.2\.0/);
  assert.doesNotMatch(html, /0\.2\.1/);
  assert.doesNotMatch(html, /high availability/i);
  assert.doesNotMatch(html, /\bunique\b/i);
});
