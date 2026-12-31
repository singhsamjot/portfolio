// Turns the demo's controls into a loadwake topology, runs the engine, and
// reduces the result to what the page draws. Runs in Node and in the worker.
import {
  analyze,
  checkoutYaml,
  cloneTopology,
  edgeAmplification,
  edges,
  encodeShare,
  llmGatewayYaml,
  nominalLoad,
  parseTopology,
  serializeTopology,
  simulate,
  verdict,
} from './engine.js';
import { SCENARIOS } from './scenarios.js';

const TOPOLOGIES = { checkout: parseTopology(checkoutYaml), llm: parseTopology(llmGatewayYaml) };
const FULL_DEMO = 'https://singhsamjot.github.io/loadwake/';
const LOAD_BARS = 60;

function configure({ scenario, retries, budget, fault, rps }) {
  const t = cloneTopology(TOPOLOGIES[scenario]);
  t.client.rps = rps;
  t.simulation.faults[0].duration = fault * 1000;
  for (const { call } of edges(t)) {
    if (call.retries === 0) continue;
    call.retries = retries;
    call.retryBudget = budget && retries > 0 ? 0.1 : null;
  }
  return t;
}

/** Worst-case traffic relative to normal at each service on the way to the faulted one. */
function hops(t, target) {
  const path = (name, seen) => {
    if (name === target) return seen;
    for (const call of t.services[name].calls) {
      const found = path(call.to, [...seen, call]);
      if (found) return found;
    }
    return null;
  };
  let factor = 1;
  return path(t.client.call.to, [t.client.call]).map((call) => {
    factor *= edgeAmplification(call);
    return { name: call.to, factor };
  });
}

export function runScenario(settings) {
  const t = configure(settings);
  const sim = simulate(t);
  const v = verdict(t, sim);
  const [fault] = t.simulation.faults;
  const service = fault.service;

  const perBar = Math.ceil(sim.timeline.length / LOAD_BARS);
  const nominal = nominalLoad(t).get(service);
  const load = [];
  for (let i = 0; i < sim.timeline.length; i += perBar) {
    const group = sim.timeline.slice(i, i + perBar);
    const requests = group.reduce((n, b) => n + b.completed, 0);
    const attempts = group.reduce((n, b) => n + b.attempts[service], 0);
    load.push(requests ? attempts / (requests * nominal) : 0);
  }

  return {
    settings,
    kind: v.kind,
    success: sim.timeline.map((b) => b.success),
    load,
    peakLoad: Math.max(...load),
    duration: sim.duration / 1000,
    faultStart: fault.start / 1000,
    faultEnd: (fault.start + fault.duration) / 1000,
    faultSuccess: v.faultSuccess,
    endSuccess: v.recoverySuccess,
    sustained: v.sustaining.includes(service),
    recoverySeconds: v.recoveryMs === null ? null : v.recoveryMs / 1000,
    hops: hops(t, service),
    worstCase: analyze(t).amplification,
  };
}

export async function shareUrl(settings) {
  return `${FULL_DEMO}#t=${await encodeShare(serializeTopology(configure(settings)))}`;
}

export const defaults = (scenario) => ({ scenario, ...SCENARIOS[scenario].defaults });
