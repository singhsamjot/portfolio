export default {
  slug: 'dropaudit',
  name: 'dropaudit',
  tagline: 'Replays an OTLP JSON capture through a pinned Collector. Each span is reported as exported, dropped, or rewritten. Each log record is reported as exported, dropped, or rewritten.',
  repo: 'singhsamjot/dropaudit',
  language: 'Go',
  stack: ['Go 1.22', 'OpenTelemetry Collector Contrib', 'OTLP JSON', 'GitHub Actions'],
  links: [
    { label: 'Source code', href: 'https://github.com/singhsamjot/dropaudit' },
    { label: 'README', href: 'https://github.com/singhsamjot/dropaudit#readme' },
    { label: 'Limits of this version', href: 'https://github.com/singhsamjot/dropaudit#limits-of-this-version' },
  ],

  problem:
    'A trace or log can be complete in the application and missing in the backend because a Collector dropped it. Internal metrics count drops per processor. They do not say which span or log record disappeared.',
  approach: [
    'dropaudit takes a Collector config and an OTLP JSON capture, runs pinned otelcol-contrib 0.167.0, and reports what that Collector did. Each span is reported as exported, dropped, or rewritten. Each log record is reported as exported, dropped, or rewritten. A drop names the processor. The health-filter fixture above is one result. The notes below are what this version can report. A capture does not diagnose a live cluster.',
  ],
  findings: [
    {
      title: 'Traces',
      items: [
        { name: 'Identity rewrite', text: 'A traces identity rewrite is not a drop. A traces processor that rewrites span_id or trace_id is reported as rewritten when pinned otelcol-contrib 0.167.0 exported the span, not as a drop.' },
        { name: 'Destination rewrite', text: 'A destination traces rewrite is reported from the Collector export and is not a drop.' },
        { name: 'Shared identity', text: 'A rewrite onto an identity another exported span already carries is reported from that export. The result can say those spans now share an identity.' },
        { name: 'Colliding rewrite, then a route', text: 'If a colliding rewrite is followed by a route, each span is reported from the destinations that received that span.' },
        { name: 'Pairing', text: 'A rewritten span is paired to a destination by rewritten identity and name.' },
        { name: 'Unreceived destination', text: 'A sibling is not reported as exported, or as dropped, on a destination that never received it. That includes action: copy.' },
        { name: 'Rewrite, then a filter', text: 'If a rewrite is followed by a filter that omits the rewritten span, the result names that filter from the rewritten identity.' },
        { name: 'Destination filter', text: 'If that filter is on a destination pipeline, the result names that filter for that span only.' },
        { name: 'Untellable identity', text: 'When two exported spans still share an identity and prefix replay cannot tell which span is which, the result says those identities cannot be told apart.' },
        { name: 'Destination rename', text: 'A destination name rewrite whose trace_id and span_id stayed the same stays exported, including after a colliding span-id rewrite.' },
        { name: 'Rename pairing', text: 'That destination export is paired by the rewritten identity when the destination wrote one span with that identity.' },
        { name: 'Rename, still untellable', text: 'If two exported spans still cannot be told apart, the result says so. The renamed span is not reported as dropped.' },
        { name: 'Span id lookup', text: '--span-id still explains a span id from the capture.' },
        { name: 'Duplicate span', text: 'A traces capture that already carries two spans with the same trace_id and span_id keeps both spans.' },
        { name: 'Pair by name', text: 'When those spans have different names, an export is paired by identity and name.' },
        { name: 'Sibling export', text: 'A sibling export is not treated as proof that the other span was exported.' },
        { name: 'Duplicate, still untellable', text: 'If the two spans still cannot be told apart, the result says so. The dropped span is not reported as exported.' },
        { name: 'Same identity and name', text: 'Two spans that share trace_id, span_id, and name cannot be told apart.' },
        { name: 'Named cause', text: 'A filter condition, tail-sampling policy, probabilistic decision, or memory or queue pressure is named only when the Collector itself identifies it.' },
      ],
    },
    {
      title: 'Holds and routing',
      items: [
        { name: 'groupbytrace hold', text: 'A groupbytrace hold on a complete capture is reported from the export after that hold.' },
        { name: 'Default wait', text: 'When wait_duration is omitted, this Collector uses 1s.' },
        { name: 'Replay wait', text: 'Replay waits longer than that hold, including prefix replay and a destination groupbytrace.' },
        { name: 'Traces routing', text: 'The command can follow one traces routing connector on pinned otelcol-contrib 0.167.0. It accepts action: copy on the one traces routing connector, and it names every destination that exported a span.' },
        { name: 'Matched route', text: 'A matched route can be exported.' },
        { name: 'No route', text: 'A span that matches no route, with no default_pipelines, was omitted by that pinned Collector and named as routing.' },
        { name: 'Default pipelines', text: 'The same span with default_pipelines was exported.' },
        { name: 'Destination filter drop', text: 'A destination filter drop is named as that filter.' },
        { name: 'Destination fan-out', text: 'If a destination pipeline exports to more than one exporter, the result names every exporter that exported the span. One export is not the whole answer.' },
        { name: 'Health fan-out', text: 'A fixture with debug/health-a and debug/health-b reports both as exported for GET /health.' },
        { name: 'Fan-out filter', text: 'If a destination filter drops the span, the result names that filter.' },
        { name: 'Partial export', text: 'If one destination drops a span and another exports it, the result is partial and names the dropping processor. One export is not the whole answer.' },
        { name: 'Request metadata', text: 'A route depending on request metadata is refused unless the replay carries that metadata. A capture does not contain HTTP or gRPC headers.' },
      ],
    },
    {
      title: 'Logs',
      items: [
        { name: 'Logs pipeline', text: 'The command also audits one logs pipeline. A logs processor that rewrites a field used in log identity is reported as rewritten when pinned otelcol-contrib 0.167.0 exported the record, not as a drop. A rewrite is not a drop.' },
        { name: 'Destination logs rewrite', text: 'A destination logs rewrite is reported from the Collector export and is not a drop. A real filter drop stays a drop.' },
        { name: 'Logs rewrite, then a filter', text: 'If a destination rewrite is followed by a destination filter that omits the rewritten record, the result names that filter.' },
        { name: 'Identical logs', text: 'Two identical log records cannot be told apart. Two records that still share an identity after a rewrite cannot be told apart. log_dedup stays for later.' },
        { name: 'Signal mismatch', text: 'A capture whose signal does not match the pipeline is refused.' },
        { name: 'Logs routing', text: 'The command also audits one logs routing connector, and it names every destination that exported a log record. It audits action: copy on the one logs routing connector. A log can leave through more than one pipeline.' },
        { name: 'Unmatched logs route', text: 'A log that matches no route, with no default_pipelines, is reported from what that pinned Collector exported.' },
        { name: 'Identical routed logs', text: 'Two identical routed logs cannot be told apart.' },
        { name: 'Copy route', text: 'A copy route() where true evaluation is not reported as identifying one log record. Two identical copied logs cannot be told apart.' },
        { name: 'Logs metadata', text: 'A logs route that depends on request metadata stays refused.' },
      ],
    },
  ],
  limits: [
    'The idea is not new. It is not a replacement for Signal Studio, otelsight, the debug exporter, or Collector metrics. It does not explain SDK or backend loss. A capture does not diagnose a live cluster.',
    'This version covers traces, one logs pipeline, one logs routing connector, one pinned Contrib release, one traces pipeline, and one traces routing connector. A traces destination pipeline that exports to more than one exporter is covered by naming every exporter that exported the span. Fan-out from the input pipeline stays refused. Logs destination fan-out is refused. Logs metadata routes and metrics stay refused or uncovered. A mixed traces-and-logs audit stays refused. Other connectors stay refused.',
  ],
  summary: [
    'A trace or log can be complete in the application and missing in the backend because a Collector dropped it. Internal metrics count drops per processor. They do not say which span or log record disappeared.',
    'dropaudit takes a Collector config and an OTLP JSON capture, runs pinned otelcol-contrib 0.167.0, and reports each span as exported, dropped, or rewritten. A drop names the processor.',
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
      text: 'The audit keeps the traces or logs processors from the config and replays the pipeline with those processors added one at a time. The first processor after which a span or log record is missing is the one named. A rewrite is reported separately from a drop.',
    },
    {
      title: 'Wait for a groupbytrace hold',
      text: 'A groupbytrace hold can delay export. Replay waits longer than that hold, so a complete capture is judged from the export after the hold.',
    },
    {
      title: 'One routing connector at a time',
      text: 'This version follows one traces routing connector and one logs routing connector. For each span, the result names every destination pipeline that exported it. If a destination pipeline exports to more than one exporter, the result names every exporter that exported the span. A route that depends on request metadata is refused unless the replay carries that metadata, because a capture does not contain HTTP or gRPC headers.',
    },
    {
      title: 'A reason only when the Collector gives one',
      text: 'When the Collector does not identify the cause, the result says unknown. The command does not invent a filter condition, a sampling decision, or a memory or queue reason.',
    },
    {
      title: 'Open about its limits',
      text: 'The idea is not new. A capture does not diagnose a live cluster. This version covers one pinned Contrib release, and it stays inside the traces and logs shapes named under Limits.',
    },
  ],
};
