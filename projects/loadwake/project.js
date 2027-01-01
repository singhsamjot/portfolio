import { defaults, runScenario, shareUrl } from './model.js';
import { demoHtml } from './view.js';

const first = defaults('checkout');

export default {
  slug: 'loadwake',
  name: 'loadwake',
  tagline: 'Finds the retry storms that keep a system down long after the original problem is gone.',
  repo: 'singhsamjot/loadwake',
  language: 'TypeScript',
  stack: ['TypeScript', 'React', 'Web Workers', 'Vitest', 'Docker', 'GitHub Actions'],
  links: [
    { label: 'Source code', href: 'https://github.com/singhsamjot/loadwake' },
    { label: 'Full simulator', href: 'https://singhsamjot.github.io/loadwake/' },
    { label: 'Architecture notes', href: 'https://github.com/singhsamjot/loadwake/blob/main/docs/architecture.md' },
    { label: 'Importing traces', href: 'https://github.com/singhsamjot/loadwake/blob/main/docs/importing-traces.md' },
    { label: 'Importing metrics', href: 'https://github.com/singhsamjot/loadwake/blob/main/docs/importing-metrics.md' },
  ],

  demo: {
    module: './projects/loadwake/demo.js',
    styles: './projects/loadwake/demo.css',
    render: async () => demoHtml(runScenario(first), await shareUrl(first)),
  },

  problem:
    'A service can look healthy, hit a brief slowdown, and stay down long after the slowdown ends. Callers time out and retry, the extra load keeps the dependency slow, and that causes more timeouts. This is a <a href="https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf">metastable failure</a>.',
  approach: [
    'loadwake finds a metastable failure before release. This page runs the v0.4.0 simulator on the two example systems. The list below is what the tool does.',
  ],
  findings: [
    {
      title: 'Results',
      items: [
        { name: 'Describe the system', text: 'You describe your services, timeouts and retry policies in YAML, or build a first topology from OpenTelemetry traces or metrics.' },
        { name: 'Imported assumptions', text: 'Traces do not record concurrency, queue sizes or timeouts, so those imported values are marked as assumptions.' },
        { name: 'Simulate a fault', text: 'It simulates a fault and reports whether the system recovers.' },
        { name: 'Recommend a fix', text: 'It recommends the least invasive fix.' },
        { name: 'Where it runs', text: 'It runs as a command-line tool, in a pull request check, or in the browser.' },
      ],
    },
  ],
  limits: [
    'It is a model. It leaves out connection pools, autoscaling and caches, so it is for comparing designs and catching retry amplification. Real load tests still have the last word.',
  ],
  summary: [
    'A service can look healthy, hit a brief slowdown, and stay down long after the slowdown ends. Callers time out and retry, the extra load keeps the dependency slow, and that causes more timeouts. This is a <a href="https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf">metastable failure</a>.',
    'loadwake finds it before release. You describe your services, timeouts and retry policies in YAML, or build a first topology from OpenTelemetry traces or metrics. Traces do not record concurrency, queue sizes or timeouts, so those imported values are marked as assumptions. It simulates a fault, reports whether the system recovers, and recommends the least invasive fix. It runs as a command-line tool, in a pull request check, or in the browser. This page runs the v0.4.0 simulator on the two example systems.',
  ],
  command: ['git clone https://github.com/singhsamjot/loadwake && cd loadwake', 'npm ci && npm link', 'loadwake import examples/traces/checkout.jsonl --out topology.yaml', 'loadwake simulate examples/checkout.yaml', 'loadwake fix examples/checkout.yaml'],
  decisions: [
    {
      title: 'Every policy faces the same traffic',
      text: 'Request arrivals draw from their own seeded random stream. Two retry policies tested on one seed see identical requests, so any difference in the result comes from the policy.',
    },
    {
      title: 'One engine behind every interface',
      text: 'The command line, the library and the browser demo call the same pure functions. The engine does no I/O and has one runtime dependency, a YAML parser. This page runs it in a Web Worker.',
    },
    {
      title: 'The smallest fix that works',
      text: 'loadwake simulates candidate changes from least to most invasive and recommends the first that restores recovery. If none works alone, it searches for a combination and drops the parts it turns out not to need.',
    },
    {
      title: 'Open about its limits',
      text: 'It is a model. It leaves out connection pools, autoscaling and caches, so it is for comparing designs and catching retry amplification. Real load tests still have the last word.',
    },
  ],
};
