// Runs fairweir's scheduler, compiled from the v0.3.0 release, and shapes the
// result for the page. The same code runs in Node during the build and in the worker.
import { compare } from './engine.js';
import { DEFAULTS, KNOBS } from './scenarios.js';

const LAB = 'https://singhsamjot.github.io/fairweir/';

export function clamp(settings) {
  const next = { ...DEFAULTS, ...settings };
  for (const [name, knob] of Object.entries(KNOBS)) {
    const value = Number(next[name]);
    next[name] = Number.isFinite(value) ? Math.min(knob.max, Math.max(knob.min, Math.round(value / knob.step) * knob.step)) : DEFAULTS[name];
  }
  return next;
}

export function run(settings) {
  const s = clamp(settings);
  const result = JSON.parse(compare(s.quota, s.workers, s.batch, s.rate, s.chat, s.weight));
  return { settings: s, ...result };
}

export function labUrl(settings) {
  const s = clamp(settings);
  const hash = Object.keys(KNOBS)
    .map((name) => `${name}=${s[name]}`)
    .join('&');
  return `${LAB}#${hash}`;
}
