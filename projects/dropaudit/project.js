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
    'dropaudit takes a Collector config and an OTLP JSON capture, runs pinned otelcol-contrib 0.167.0, and reports each span in a traces capture as exported, dropped, or rewritten when a processor changed span_id or trace_id and pinned otelcol-contrib 0.167.0 still exported the span. A drop names the processor. A filter condition, tail-sampling policy, probabilistic decision, or memory or queue pressure is named only when the Collector itself identifies it.',
    'A traces identity rewrite is not a drop. The rewriting processor is named from prefix replay. The rewritten span_id or trace_id is the identity that export carried. A destination traces rewrite is reported from the Collector export and is not a drop. A rewrite onto an identity another exported span already carries is reported from that export. The result can say those spans now share an identity.',
    'If a colliding rewrite is followed by a route, each span is reported from the destinations that received that span. A rewritten span is paired to a destination by rewritten identity and name. A sibling is not reported as exported, or as dropped, on a destination that never received it. That includes action: copy. If a rewrite is followed by a filter that omits the rewritten span, the result names that filter from the rewritten identity. If that filter is on a destination pipeline, the result names that filter for that span only. When two exported spans still share an identity and prefix replay cannot tell which span is which, the result says those identities cannot be told apart. A destination name rewrite whose trace_id and span_id stayed the same stays exported, including after a colliding span-id rewrite. That destination export is paired by the rewritten identity when the destination wrote one span with that identity. If two exported spans still cannot be told apart, the result says so. The renamed span is not reported as dropped. --span-id still explains a span id from the capture.',
    'A traces capture that already carries two spans with the same trace_id and span_id keeps both spans. When those spans have different names, an export is paired by identity and name. A sibling export is not treated as proof that the other span was exported. If the two spans still cannot be told apart, the result says so. The dropped span is not reported as exported.',
    'The command can follow one traces routing connector on pinned otelcol-contrib 0.167.0. The command accepts action: copy on the one traces routing connector, and it names every destination that exported a span. A matched route can be exported. A span that matches no route, with no default_pipelines, was omitted by that pinned Collector and named as routing. The same span with default_pipelines was exported. A destination filter drop is named as that filter. If one destination drops a span and another exports it, the result is partial and names the dropping processor. One export is not the whole answer. A route depending on request metadata is refused unless the replay carries that metadata. A capture does not contain HTTP or gRPC headers.',
    'A groupbytrace hold on a complete capture is reported from the export after that hold. When wait_duration is omitted, this Collector uses 1s. Replay waits longer than that hold, including prefix replay and a destination groupbytrace. That result is from this replay of the capture. It does not diagnose a live cluster.',
    'The command also audits one logs pipeline, and reports each log record in a logs capture as exported, dropped, or rewritten when a processor changed a field used in log identity and pinned otelcol-contrib 0.167.0 still exported the record. A rewrite is not a drop. The rewriting processor is named from prefix replay. The rewritten fields are the fields that export carried. A destination logs rewrite is reported from the Collector export and is not a drop. A real filter drop stays a drop. If a destination rewrite is followed by a destination filter that omits the rewritten record, the result names that filter. Two identical log records cannot be told apart. Two records that still share an identity after a rewrite cannot be told apart. log_dedup stays for later. A capture whose signal does not match the pipeline is refused.',
    'The command also audits one logs routing connector, and it names every destination that exported a log record. The command audits action: copy on the one logs routing connector. A log can leave through more than one pipeline. One export is not the whole answer. A log that matches no route, with no default_pipelines, is reported from what that pinned Collector exported. Two identical routed logs cannot be told apart. A copy route() where true evaluation is not reported as identifying one log record. Two identical copied logs cannot be told apart. A logs route that depends on request metadata stays refused.',
  ],
  limits: [
    'The idea is not new. It is not a replacement for Signal Studio, otelsight, the debug exporter, or Collector metrics. It does not explain SDK or backend loss. A capture does not diagnose a live cluster.',
    'A groupbytrace hold on a complete capture is reported from the export after that hold. That result does not diagnose a live cluster.',
    'This version covers traces, one logs pipeline, one logs routing connector, one pinned Contrib release, one traces pipeline, and one traces routing connector. Logs metadata routes and metrics stay refused or uncovered. A mixed traces-and-logs audit stays refused. Other connectors stay refused. Two spans that share trace_id, span_id, and name cannot be told apart.',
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
      text: 'The audit keeps the traces or logs processors from the config and replays the pipeline with those processors added one at a time. The first processor after which a span or log record is missing is the one named. A traces processor that rewrites span_id or trace_id is reported as rewritten when pinned otelcol-contrib 0.167.0 exported the span, not as a drop. A logs processor that rewrites a field used in log identity is reported as rewritten when pinned otelcol-contrib 0.167.0 exported the record, not as a drop.',
    },
    {
      title: 'One traces routing connector',
      text: 'The command follows one traces routing connector and names every destination that exported a span. A route depending on request metadata is refused unless the replay carries that metadata.',
    },
    {
      title: 'Wait for a groupbytrace hold',
      text: 'A groupbytrace hold on a complete capture is reported from the export after that hold. Replay waits longer than that hold, including prefix replay and a destination groupbytrace.',
    },
    {
      title: 'One logs pipeline',
      text: 'The command also audits one logs pipeline. A rewrite is not a drop. A real filter drop stays a drop. Two identical log records cannot be told apart.',
    },
    {
      title: 'One logs routing connector',
      text: 'The command also audits one logs routing connector. A log can leave through more than one pipeline. One export is not the whole answer.',
    },
    {
      title: 'A reason only when the Collector gives one',
      text: 'A filter condition, tail-sampling policy, probabilistic decision, or memory or queue pressure is named only when the Collector itself identifies it. When the cause cannot be named, the result says unknown.',
    },
    {
      title: 'Open about its limits',
      text: 'The idea is not new. A capture does not diagnose a live cluster. This version covers one pinned Contrib release, and it stays inside the traces and logs shapes named under Limits.',
    },
  ],
};
