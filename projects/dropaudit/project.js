export default {
  slug: 'dropaudit',
  name: 'dropaudit',
  tagline: 'Replays an OTLP JSON capture through a pinned Collector and reports each span as exported or dropped.',
  repo: 'singhsamjot/dropaudit',
  language: 'Go',
  stack: ['Go 1.22', 'OpenTelemetry Collector Contrib', 'OTLP JSON', 'GitHub Actions'],
  links: [
    { label: 'Source code', href: 'https://github.com/singhsamjot/dropaudit' },
    { label: 'README', href: 'https://github.com/singhsamjot/dropaudit#readme' },
    { label: 'Limits of this version', href: 'https://github.com/singhsamjot/dropaudit#limits-of-this-version' },
  ],

  summary: [
    'A trace can be complete in the application and missing in the backend because a Collector dropped it. Internal metrics count drops per processor. They do not say which span disappeared.',
    'dropaudit takes a Collector config and an OTLP JSON capture, runs pinned otelcol-contrib 0.167.0, and reports each span in the capture as exported or dropped. A drop names the processor. A filter condition, tail-sampling policy, probabilistic decision, or memory or queue pressure is named only when the Collector itself identifies it. The idea is not new. It is not a replacement for Signal Studio, the debug exporter, or Collector metrics. It does not explain SDK or backend loss. A capture does not diagnose a live cluster. The first version covers traces, one pinned Contrib release, and one traces pipeline.',
  ],
  command: [
    'git clone https://github.com/singhsamjot/dropaudit.git',
    'cd dropaudit',
    'scripts/fetch-collector.sh',
    'export DROPAUDIT_COLLECTOR="$PWD/.cache/otelcol-contrib"',
    'go run ./cmd/dropaudit demo',
  ],
  decisions: [
    {
      title: 'The Collector does the evaluation',
      text: 'dropaudit does not reimplement OTTL, tail sampling, or the memory limiter. It replays the capture through the pinned Collector and reads what that run exported.',
    },
    {
      title: 'A drop names the processor',
      text: 'The audit keeps the traces processors from the config and replays the pipeline with those processors added one at a time. The first processor after which a span is missing is the one named.',
    },
    {
      title: 'A reason only when the Collector gives one',
      text: 'A filter condition, tail-sampling policy, probabilistic decision, or memory or queue pressure is named only when the Collector itself identifies it. When the cause cannot be named, the result says unknown.',
    },
    {
      title: 'Open about its limits',
      text: 'The idea is not new. It is not a replacement for Signal Studio, the debug exporter, or Collector metrics. It does not explain SDK or backend loss. A capture does not diagnose a live cluster. The first version covers traces, one pinned Contrib release, and one traces pipeline.',
    },
  ],
};
