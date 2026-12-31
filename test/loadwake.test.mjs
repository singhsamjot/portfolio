import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { defaults, runScenario, shareUrl } from '../projects/loadwake/model.js';
import { RETRIES, SCENARIOS } from '../projects/loadwake/scenarios.js';
import { isDown, verdictText } from '../projects/loadwake/view.js';

for (const scenario of Object.keys(SCENARIOS)) {
  test(`${scenario}: stays down by default and a retry budget brings it back`, () => {
    const before = runScenario(defaults(scenario));
    const after = runScenario({ ...defaults(scenario), budget: true });
    assert.equal(before.kind, 'metastable');
    assert.equal(before.sustained, true);
    assert.equal(after.kind, 'degraded');
    assert.ok(after.endSuccess > 0.95);
    assert.ok(after.worstCase < before.worstCase);
  });

  test(`${scenario}: every corner of the controls gives a drawable, described result`, () => {
    const { fault, rps } = SCENARIOS[scenario];
    for (const retries of [RETRIES.min, RETRIES.max])
      for (const budget of [false, true])
        for (const f of [fault.min, fault.max])
          for (const r of [rps.min, rps.max]) {
            const result = runScenario({ scenario, retries, budget, fault: f, rps: r });
            const label = JSON.stringify(result.settings);
            assert.ok([...result.success, ...result.load].every(Number.isFinite), label);
            assert.ok(result.success.every((v) => v >= 0 && v <= 1), label);
            assert.notEqual(result.kind, 'collapsed', label);
            const { title, detail } = verdictText(result);
            assert.doesNotMatch(title + detail, /NaN|undefined|null/, label);
          }
  });
}

test('the vendored engine is loadwake v0.4.0', () => {
  const banner = readFileSync(new URL('../projects/loadwake/engine.js', import.meta.url), 'utf8').split('\n', 1)[0];
  assert.match(banner, /loadwake v0\.4\.0 \(1a8949f\)/);
});

test('the page names the v0.4.0 simulator and keeps the trace limits', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const section = html.match(/<article class="project" id="loadwake"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.match(section, /This page runs the v0\.4\.0 simulator/);
  assert.match(section, /Traces do not record concurrency, queue sizes or timeouts/);
  assert.doesNotMatch(section, /v0\.3\.0/);
});

test('retries multiply at each hop', () => {
  assert.deepEqual(
    runScenario(defaults('checkout')).hops,
    [
      { name: 'api', factor: 4 },
      { name: 'payments', factor: 16 },
      { name: 'provider', factor: 64 },
    ],
  );
});

test('the verdict decides the colour state', () => {
  assert.equal(isDown({ kind: 'metastable' }), true);
  assert.equal(isDown({ kind: 'degraded' }), false);
});

test('the full simulator link carries the same setup', async () => {
  const url = new URL(await shareUrl({ ...defaults('checkout'), rps: 95, budget: true }));
  assert.equal(url.origin + url.pathname, 'https://singhsamjot.github.io/loadwake/');
  const yaml = inflateRawSync(Buffer.from(url.hash.slice(3), 'base64url')).toString();
  assert.match(yaml, /rps: 95/);
  assert.match(yaml, /retryBudget: 0\.1/);
});
