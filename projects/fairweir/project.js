import { labUrl, run } from './model.js';
import { DEFAULTS } from './scenarios.js';
import { demoHtml } from './view.js';

export default {
  slug: 'fairweir',
  name: 'fairweir',
  tagline: 'Shares one LLM rate limit between teams, so a batch job can\'t lock out a chat product.',
  repo: 'singhsamjot/fairweir',
  language: 'Scala',
  stack: ['Scala 3', 'Scala.js', 'Java 21', 'Docker', 'GitHub Actions'],
  links: [
    { label: 'Source code', href: 'https://github.com/singhsamjot/fairweir' },
    { label: 'Lab', href: 'https://singhsamjot.github.io/fairweir/' },
    { label: 'Release 0.3.0', href: 'https://github.com/singhsamjot/fairweir/releases/tag/v0.3.0' },
    { label: 'How it works', href: 'https://github.com/singhsamjot/fairweir/blob/main/docs/how-it-works.md' },
  ],

  demo: {
    module: './projects/fairweir/demo.js',
    styles: './projects/fairweir/demo.css',
    render: async () => demoHtml(run(DEFAULTS), labUrl(DEFAULTS)),
  },

  problem:
    'LLM providers set rate limits per account, not per team. When a nightly batch job and a chat product share an account, the batch job can keep the quota at zero and the chat requests get refused. A higher limit helps only until the batch job grows into it.',
  approach: [
    'fairweir is a small gateway in front of an OpenAI-compatible API. The results on this page are simulated. fairweir has not been run against a real provider. The list below is how it shares the quota.',
  ],
  findings: [
    {
      title: 'Results',
      items: [
        { name: 'Team keys', text: 'Each team gets its own key and a weight.' },
        { name: 'Fair turn', text: 'When the quota is tight, requests wait in one queue per team, and the team that has used the least for its weight goes next.' },
        { name: 'Idle share', text: 'When a team is idle, the others use its share.' },
        { name: 'This page', text: 'The page runs the fairweir 0.3.0 scheduler as a simulation.' },
      ],
    },
  ],
  limits: [
    'By default this version runs as one process. Several copies can share one quota through a host board. A waiting standby can take the fence after the active board stops. Joining copies refuse new work while no board is reachable. The fence is a file lock and a ledger on one host. Issue 1 stays open. Output length is unknown until a response ends, so shares even out over time. The page shows a simulation, and the command-line demo measures the gateway against a mock provider over HTTP. It has not been run against a real provider. No container image is published.',
  ],
  summary: [
    'LLM providers set rate limits per account, not per team. When a nightly batch job and a chat product share an account, the batch job can keep the quota at zero and the chat requests get refused. A higher limit helps only until the batch job grows into it.',
    'fairweir is a small gateway in front of an OpenAI-compatible API. Each team gets its own key and a weight. When the quota is tight, requests wait in one queue per team, and the team that has used the least for its weight goes next. When a team is idle, the others use its share. The results on this page are simulated. fairweir has not been run against a real provider.',
  ],
  command: [
    'curl -LO https://github.com/singhsamjot/fairweir/releases/download/v0.3.0/fairweir.jar',
    'java -jar fairweir.jar demo',
  ],
  decisions: [
    {
      title: 'One scheduler, three places',
      text: 'The gateway, the simulator and the browser lab run the same scheduler. It is an immutable value that never reads a clock, so a run can be replayed and checked. This page runs that scheduler, compiled from the 0.3.0 release.',
    },
    {
      title: 'Charge for the scarcer limit',
      text: 'When a pool limits both tokens and requests, a request is charged for whichever it uses more of. A team sending many tiny requests cannot take every slot while looking cheap.',
    },
    {
      title: 'An idle share is not saved up',
      text: 'A team that comes back from idle starts level with the others. It is served promptly, and it cannot claim the time it was away. If the next request needs more tokens than are left, everyone waits, so small requests cannot starve large ones.',
    },
    {
      title: 'Open about its limits',
      text: 'By default this version runs as one process. Several copies can share one quota through a host board. A waiting standby can take the fence after the active board stops. Joining copies refuse new work while no board is reachable. The fence is a file lock and a ledger on one host. Issue 1 stays open. Output length is unknown until a response ends, so shares even out over time. The page shows a simulation, and the command-line demo measures the gateway against a mock provider over HTTP. It has not been run against a real provider. No container image is published.',
    },
  ],
};
