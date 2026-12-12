import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'observability',
  track: 'devops',
  order: 13,
  title: 'Observability: monitoring, logging, tracing',
  why: "You can't run what you can't see.",
  level: 'Intermediate → Advanced',
  duration: '4 weeks',
  tldr:
    'Observability is how you answer “what is my system doing right now, and why?” from the outside, without adding new code during an incident. You get there with three kinds of signals: **metrics** (cheap numbers over time: *is* something wrong?), **traces** (the path of one request across services: *where* is it wrong?) and **logs** (detailed events: *why* is it wrong?). Tools like Prometheus, Loki, Tempo and Grafana collect them; OpenTelemetry is the standard way to emit them; and alerting turns them into a page when users are hurting.',
  analogy:
    'Running production without observability is driving at night with no dashboard. **Metrics** are the speedometer and fuel gauge, **logs** are the trip recorder, **traces** are the GPS track of one journey, and **alerts** are the warning light that tells you to pull over before the engine seizes.',
  topics: [
    {
      title: 'Concepts',
      subtopics: ['Monitoring vs observability', 'Metrics, logs, traces (+ profiles)', 'Golden signals', 'RED & USE methods', 'Cardinality'],
      blocks: [
        { type: 'p', text: '**Monitoring** means watching for problems you already know about: “alert me if CPU > 90% or the site is down”. It answers *known* questions with pre-built dashboards. **Observability** is a property of the system: how well you can answer *new* questions you did not plan for (“why are only Android users in Brazil seeing slow checkouts since 14:02?”) just by slicing the data it already emits. Monitoring tells you *that* something broke; observability lets you find out *why*.' },
        {
          type: 'table',
          head: ['Signal', 'What it is', 'Answers', 'Cost'],
          rows: [
            ['**Metrics**', 'Numbers aggregated over time: `http_requests_total`, p99 latency, queue depth', 'Is something wrong? How bad? Since when?', 'Cheap; fixed size regardless of traffic'],
            ['**Logs**', 'Timestamped text/JSON events: “payment declined for order 81”', 'Why did *this* request fail? What exactly happened?', 'Expensive at volume; grows with traffic'],
            ['**Traces**', 'The tree of timed steps (spans) one request took across services', 'Where did the time go? Which service failed?', 'Medium; usually sampled'],
            ['**Profiles**', 'Which functions use CPU/memory, sampled continuously', 'Which line of code is burning CPU?', 'Low with modern samplers'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Metrics → traces → logs: one debugging journey',
            caption: 'Each signal narrows the search; links between them (exemplars, trace IDs) make the jump one click.',
            nodes: [
              { id: 'oc', kind: 'user', x: 0, y: 2.4, label: 'On-call', desc: 'The engineer who just got paged for high checkout latency.' },
              { id: 'graf', kind: 'monitor', x: 2.6, y: 2.4, label: 'Grafana', sub: 'one UI', color: 'orange', desc: 'A single place to query metrics, traces and logs, with links between them.' },
              { id: 'prom', kind: 'db', x: 5.4, y: 0, label: 'Prometheus', sub: 'metrics', color: 'red', desc: 'Stores time series like `http_request_duration_seconds` for every service.' },
              { id: 'tempo', kind: 'db', x: 5.4, y: 2.4, label: 'Tempo', sub: 'traces', color: 'blue', desc: 'Stores traces. Looked up by trace ID, or found from an exemplar attached to a metric point.' },
              { id: 'loki', kind: 'db', x: 5.4, y: 4.8, label: 'Loki', sub: 'logs', color: 'green', desc: 'Stores logs, labelled by service. Each log line carries the `trace_id` of the request that wrote it.' },
            ],
            edges: [{ from: 'oc', to: 'graf' }, { from: 'graf', to: 'prom' }, { from: 'graf', to: 'tempo' }, { from: 'graf', to: 'loki' }],
            steps: [
              { title: 'Paged', text: 'An alert fires: checkout p99 latency is 2.1 s (SLO: 400 ms). The on-call opens the linked dashboard.', focus: ['oc', 'graf'], flows: [{ from: 'oc', to: 'graf', label: 'open dashboard' }], badges: [{ node: 'oc', text: 'PAGE', tone: 'bad' }] },
              { title: 'Metrics: is it bad, since when?', text: 'The latency graph jumped at 14:02, only on `/checkout`, error rate normal. Metrics say *what* and *when*, not *why*.', focus: ['graf', 'prom'], flows: [{ from: 'graf', to: 'prom', label: 'PromQL' }], badges: [{ node: 'prom', text: 'p99 2.1s', tone: 'bad' }] },
              { title: 'Traces: where?', text: 'Clicking a slow point (an *exemplar*) opens one real slow request. Its waterfall shows 1.8 s spent in the `payments` span.', focus: ['graf', 'tempo'], flows: [{ from: 'graf', to: 'tempo', label: 'trace abc123' }], badges: [{ node: 'tempo', text: 'payments 1.8s', tone: 'warn' }] },
              { title: 'Logs: why?', text: 'Jump to logs for `trace_id=abc123`: “timeout acquiring DB connection (pool 10/10)”. Root cause found in minutes.', focus: ['graf', 'loki'], flows: [{ from: 'graf', to: 'loki', label: 'trace_id=abc123' }], badges: [{ node: 'loki', text: 'pool exhausted', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: 'What should you measure? Google SRE’s **four golden signals** are the default answer for any user-facing service: **latency** (how long requests take; track failed ones separately), **traffic** (requests per second), **errors** (rate of failed requests), and **saturation** (how “full” the service is: CPU, memory, queue depth, connection pool).' },
        {
          type: 'compare',
          items: [
            { title: 'RED method (for services)', points: ['**R**ate: requests per second', '**E**rrors: failed requests per second', '**D**uration: latency distribution (p50/p95/p99)', 'Use for every API, microservice, endpoint'] },
            { title: 'USE method (for resources)', points: ['**U**tilisation: % of time busy', '**S**aturation: work waiting (queue length)', '**E**rrors: device/resource errors', 'Use for CPUs, disks, network, DB pools'] },
          ],
        },
        { type: 'p', text: '**Cardinality** is the number of unique time series a metric creates. Every unique combination of label values is a separate series. `http_requests_total{method, status}` with 5 methods × 10 statuses = 50 series: fine. Add a `user_id` label with a million users and you get 50 million series, which can crash Prometheus or blow up a Datadog bill. Rule: labels are for **bounded** sets (status code, region, endpoint template); unbounded things (user IDs, emails, full URLs with IDs) go in logs and traces.' },
        { type: 'code', lang: 'python', title: 'good vs bad labels', code: `
from prometheus_client import Counter
REQS = Counter("http_requests_total", "HTTP requests", ["route", "status"])

# good: route template has ~50 values, status ~10 -> ~500 series
REQS.labels(route="/orders/{id}", status="200").inc()

# BAD: one new series per order id -> millions of series, memory explodes
REQS.labels(route=f"/orders/{order_id}", status="200").inc()` },
        { type: 'callout', tone: 'key', text: 'Metrics to **detect**, traces to **locate**, logs to **explain**. Put the same `trace_id` in all three so you can jump between them.' },
      ],
    },
    {
      title: 'Metrics',
      subtopics: ['Prometheus (scraping, exporters, service discovery)', 'PromQL', 'Alertmanager', 'Grafana dashboards', 'Thanos / Mimir / VictoriaMetrics for long-term storage'],
      blocks: [
        { type: 'p', text: '**Prometheus** is the standard open-source metrics system. It is **pull-based**: your app exposes a plain-text page at `/metrics`, and Prometheus **scrapes** (HTTP GETs) it every 15–30 seconds and stores the numbers in its time-series database. Software you cannot change (Linux hosts, MySQL, Redis, Nginx) gets an **exporter**, a small sidecar or daemon that translates its stats into `/metrics` format (`node_exporter`, `mysqld_exporter`…). **Service discovery** means Prometheus asks Kubernetes (or AWS, Consul) “which Pods exist right now?” so new replicas are scraped automatically; in Kubernetes you usually declare a `ServiceMonitor` via the Prometheus Operator.' },
        { type: 'code', lang: 'python', title: 'instrument an app and expose /metrics', code: `
from prometheus_client import Counter, Histogram, start_http_server

REQS = Counter("http_requests_total", "Requests", ["route", "status"])
LAT  = Histogram("http_request_duration_seconds", "Latency", ["route"])

start_http_server(9100)               # serves /metrics for Prometheus to scrape

@LAT.labels(route="/checkout").time()  # records duration into histogram buckets
def checkout():
    ...
    REQS.labels(route="/checkout", status="200").inc()

# curl :9100/metrics ->  http_requests_total{route="/checkout",status="200"} 1042` },
        {
          type: 'iso',
          scene: {
            title: 'Scrape → store → alert → page',
            zones: [{ id: 'mon', x: 1.9, y: -0.8, w: 4.6, d: 5.2, label: 'monitoring namespace', color: 'orange' }],
            nodes: [
              { id: 'p1', kind: 'container', x: -0.4, y: 0.4, label: 'checkout-1', sub: '/metrics', color: 'blue', desc: 'An app Pod exposing its counters and histograms on `/metrics`. Found via Kubernetes service discovery.' },
              { id: 'p2', kind: 'container', x: -0.4, y: 3, label: 'checkout-2', sub: '/metrics', color: 'blue', desc: 'Another replica. Prometheus scrapes each one separately and adds labels like `pod` and `namespace`.' },
              { id: 'prom', kind: 'db', x: 2.8, y: 1.7, label: 'Prometheus', sub: 'TSDB + rules', color: 'red', desc: 'Scrapes targets, stores samples locally (~2 weeks typical), and evaluates alerting rules every 30 s.' },
              { id: 'graf', kind: 'monitor', x: 5.6, y: 0, label: 'Grafana', sub: 'dashboards', color: 'orange', desc: 'Runs PromQL queries against Prometheus and draws graphs. Does not store metrics itself.' },
              { id: 'am', kind: 'gateway', x: 5.6, y: 3.4, label: 'Alertmanager', sub: 'group · route', color: 'purple', desc: 'Receives firing alerts, deduplicates and groups them, applies silences, and routes them to the right receiver.' },
              { id: 'pd', kind: 'phone', x: 8.4, y: 3.4, label: 'On-call', sub: 'PagerDuty', color: 'slate', desc: 'The engineer’s phone, buzzed via PagerDuty / Opsgenie. Low-severity alerts go to Slack instead.' },
            ],
            edges: [{ from: 'prom', to: 'p1' }, { from: 'prom', to: 'p2' }, { from: 'graf', to: 'prom', dashed: true }, { from: 'prom', to: 'am' }, { from: 'am', to: 'pd' }],
            steps: [
              { title: 'Discover & scrape', text: 'Prometheus asks the Kubernetes API for Pods matching its ServiceMonitor, then GETs each `/metrics` every 15 s.', focus: ['prom', 'p1', 'p2'], flows: [{ from: 'prom', to: 'p1', label: 'GET /metrics' }, { from: 'prom', to: 'p2', label: 'GET /metrics' }] },
              { title: 'Store as time series', text: 'Each sample is stored as `(metric, labels) → [(time, value)…]`. Counters only go up; PromQL turns them into rates.', focus: ['prom'], flows: [{ from: 'p1', to: 'prom', label: 'samples' }, { from: 'p2', to: 'prom', label: 'samples' }], badges: [{ node: 'prom', text: '3.2k series', tone: 'info' }] },
              { title: 'Dashboards', text: 'Grafana runs PromQL like `sum(rate(http_requests_total[5m]))` and draws the RED graphs your team watches.', focus: ['graf', 'prom'], flows: [{ from: 'graf', to: 'prom', label: 'PromQL' }] },
              { title: 'Rule fires', text: 'An alert rule checks “5xx ratio > 5% for 5 minutes”. It has been true for 5 minutes, so the alert goes from *pending* to *firing*.', focus: ['prom', 'am'], flows: [{ from: 'prom', to: 'am', label: 'FIRING', color: 'red' }], badges: [{ node: 'p2', text: '5xx 8%', tone: 'bad' }] },
              { title: 'Route & page', text: 'Alertmanager groups the alerts from both Pods into one notification, matches `severity=page`, and sends it to PagerDuty.', focus: ['am', 'pd'], flows: [{ from: 'am', to: 'pd', label: 'page', color: 'red' }], badges: [{ node: 'pd', text: '1 page, not 2', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**PromQL** is Prometheus’s query language. The three things you will write most are: a **rate** of a counter (requests/second), a **ratio** of two rates (error percentage), and a **quantile** from a histogram (p99 latency). `[5m]` is a lookback window; `sum by (label)` aggregates across Pods.' },
        { type: 'code', lang: 'promql', title: 'the PromQL you will actually use', code: `
# requests per second, per route, across all pods
sum by (route) (rate(http_requests_total[5m]))

# error ratio (0.0 - 1.0)
sum(rate(http_requests_total{status=~"5.."}[5m]))
  / sum(rate(http_requests_total[5m]))

# p99 latency from histogram buckets
histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))` },
        { type: 'p', text: '**Alertmanager** is a separate component. Prometheus decides *whether* an alert is firing; Alertmanager decides *who hears about it and how*: **grouping** (50 Pods failing becomes one notification), **deduplication**, **inhibition** (if the whole cluster is down, suppress the 200 per-service alerts), **silences** (mute during maintenance) and **routing** by labels to Slack, email, PagerDuty or Opsgenie.' },
        { type: 'p', text: '**Grafana** is the visualisation layer. It connects to many data sources (Prometheus, Loki, Tempo, CloudWatch, Postgres) and builds dashboards from queries, with variables (pick a service from a dropdown), annotations (mark deploys on graphs), and links into traces and logs. Good dashboards start with RED/golden signals at the top and drill down below; store them as JSON in Git (“dashboards as code”).' },
        { type: 'p', text: 'A single Prometheus keeps data on local disk for a couple of weeks and is not highly available. For months of history, many clusters, and a global view, you add **long-term storage**: **Thanos** (sidecars upload Prometheus blocks to object storage like S3 and a querier merges them), **Grafana Mimir** (a horizontally-scalable, multi-tenant Prometheus-compatible backend that Prometheus `remote_write`s into), or **VictoriaMetrics** (a very resource-efficient compatible TSDB). All speak PromQL, so Grafana does not care which you pick.' },
        { type: 'callout', tone: 'sde', text: 'Expose RED metrics for every endpoint you own (a middleware does it once), use route *templates* not raw URLs as labels, and learn the three PromQL patterns above. That covers 90% of what you will ever query.' },
      ],
    },
    {
      title: 'Logging',
      subtopics: ['Structured logging', 'ELK / EFK stack', 'Loki', 'Fluentd / Fluent Bit / Vector', 'Log retention & cost'],
      blocks: [
        { type: 'p', text: '**Structured logging** means writing logs as machine-readable key/value data (usually one JSON object per line) instead of free-form sentences. “User 42 failed payment” is easy for a human but hard to filter; `{"event":"payment_failed","user_id":42,"amount":19.99}` can be searched, counted and graphed. Always include a timestamp, level, service name, and the `trace_id` so logs link to traces. In containers, log to **stdout**, not files: the platform collects stdout for you.' },
        { type: 'code', lang: 'python', title: 'structured logs with structlog', code: `
import structlog
log = structlog.get_logger().bind(service="checkout")

log.info("payment_failed", order_id=81, user_id=42, reason="card_declined",
         trace_id=current_trace_id())
# -> {"event":"payment_failed","order_id":81,"user_id":42,"reason":"card_declined",
#     "trace_id":"abc123","service":"checkout","level":"info","timestamp":"..."}` },
        { type: 'p', text: 'Logs from hundreds of Pods need to be shipped somewhere central. **Log shippers/agents** run on every node (a Kubernetes DaemonSet), tail the container log files, add metadata (namespace, pod, labels), and forward them. **Fluentd** is the older, plugin-rich Ruby agent; **Fluent Bit** is its lightweight C sibling, now the default on most clusters; **Vector** (Rust, from Datadog) is a fast agent and aggregator with a small transform language (VRL) to parse, filter and route logs to many destinations at once.' },
        {
          type: 'iso',
          scene: {
            title: 'A log line’s journey',
            nodes: [
              { id: 'app', kind: 'container', x: 0, y: 1.6, label: 'checkout Pod', sub: 'stdout JSON', color: 'blue', desc: 'Writes one JSON object per line to stdout. The container runtime saves it to a file on the node.' },
              { id: 'fb', kind: 'tool', x: 2.6, y: 1.6, label: 'Fluent Bit', sub: 'DaemonSet', color: 'teal', desc: 'One per node. Tails `/var/log/containers/*.log`, adds Kubernetes labels, buffers, and ships.' },
              { id: 'loki', kind: 'db', x: 5.4, y: 0.2, label: 'Loki', sub: 'label index', color: 'green', desc: 'Indexes only a few labels (app, namespace, level), not the full text, which keeps it cheap.' },
              { id: 's3', kind: 'bucket', x: 5.4, y: 3.2, label: 'S3', sub: 'compressed chunks', color: 'slate', desc: 'The log content itself, compressed in chunks on cheap object storage. Lifecycle rules delete old chunks.' },
              { id: 'graf', kind: 'monitor', x: 8.2, y: 1.6, label: 'Grafana', sub: 'LogQL', color: 'orange', desc: 'Queries Loki with LogQL: select streams by label, then filter and parse the lines.' },
            ],
            edges: [{ from: 'app', to: 'fb' }, { from: 'fb', to: 'loki' }, { from: 'loki', to: 's3' }, { from: 'graf', to: 'loki' }],
            steps: [
              { title: 'Write to stdout', text: 'The app logs `{"level":"error","event":"payment_failed","trace_id":"abc123"}` to stdout. No log files, no network code in the app.', focus: ['app'], badges: [{ node: 'app', text: 'level=error', tone: 'bad' }] },
              { title: 'Collect & enrich', text: 'Fluent Bit on the node tails the file and attaches labels: `namespace=shop, app=checkout, pod=checkout-7f9`.', focus: ['app', 'fb'], flows: [{ from: 'app', to: 'fb', label: 'tail' }] },
              { title: 'Ship & index labels', text: 'Fluent Bit pushes batches to Loki. Loki indexes only the labels and writes the raw lines into compressed chunks.', focus: ['fb', 'loki', 's3'], flows: [{ from: 'fb', to: 'loki', label: 'push' }, { from: 'loki', to: 's3', label: 'chunks' }] },
              { title: 'Query', text: 'In Grafana: `{app="checkout"} |= "payment_failed" | json | reason="card_declined"`. Labels narrow the streams, then Loki scans only those chunks.', focus: ['graf', 'loki', 's3'], flows: [{ from: 'graf', to: 'loki', label: 'LogQL' }, { from: 's3', to: 'loki', label: 'scan' }], badges: [{ node: 'graf', text: '214 lines', tone: 'info' }] },
              { title: 'Retention', text: 'After 30 days a retention rule deletes old chunks. Logs are your biggest observability bill, so keep only what you will read.', focus: ['s3'], badges: [{ node: 's3', text: 'TTL 30d', tone: 'warn' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'ELK / EFK stack', points: ['**E**lasticsearch stores & full-text indexes every word', '**L**ogstash (or **F**luentd) collects and parses', '**K**ibana to search and visualise', 'Powerful search, but indexing everything is RAM- and disk-hungry'] },
            { title: 'Loki (Grafana)', points: ['“Prometheus, but for logs”: indexes **labels only**', 'Raw logs compressed in S3/GCS', 'Much cheaper to run at volume', 'Slower for needle-in-haystack full-text search'] },
          ],
        },
        { type: 'p', text: '**Log retention & cost**: logs grow linearly with traffic and are usually the most expensive signal (commercial tools charge per GB ingested *and* stored). Levers: don’t log every successful request at INFO (use metrics for counts), sample noisy debug logs, drop health-check spam at the shipper, keep hot searchable storage short (7–30 days) and archive to cheap object storage for compliance, and never log secrets or personal data you then have to protect.' },
        { type: 'callout', tone: 'warn', text: 'Logging inside a hot loop or logging full request bodies can cost more than the service itself. If you need a count, use a metric; if you need one example, use a trace.' },
      ],
    },
    {
      title: 'Tracing',
      subtopics: ['Distributed tracing concepts (spans, context propagation)', 'OpenTelemetry (SDKs, Collector)', 'Jaeger', 'Grafana Tempo', 'Zipkin'],
      blocks: [
        { type: 'p', text: 'In a microservice system one click may touch ten services. Logs from each are scattered; metrics are averages. **Distributed tracing** follows one request end-to-end. A **trace** is the whole journey, identified by a `trace_id`. It is made of **spans**: one timed operation each (an HTTP handler, a DB query, an outbound call), with a start time, duration, attributes and a parent span. Drawn as a waterfall, spans show exactly where the time went.' },
        { type: 'p', text: '**Context propagation** is what stitches spans across services: when service A calls service B, it adds a header with the trace ID and its own span ID. The W3C standard header is `traceparent: 00-<trace_id>-<parent_span_id>-01`. B reads it and creates its spans as children. If any service in the chain drops the header, the trace breaks in two.' },
        {
          type: 'iso',
          scene: {
            title: 'One request, one trace, many spans',
            nodes: [
              { id: 'u', kind: 'browser', x: 0, y: 1.6, label: 'User', desc: 'Clicks “Place order”. The whole request takes 2.0 s, which feels slow.' },
              { id: 'gw', kind: 'gateway', x: 2.4, y: 1.6, label: 'API gateway', color: 'orange', desc: 'First hop. Starts the trace: creates the root span and a new `trace_id`.' },
              { id: 'co', kind: 'server', x: 4.8, y: 1.6, label: 'checkout', sub: 'span: 1.95s', color: 'blue', desc: 'Reads `traceparent`, creates a child span, and calls two downstream services in parallel.' },
              { id: 'inv', kind: 'server', x: 7.4, y: 0, label: 'inventory', sub: 'span: 40ms', color: 'teal', desc: 'Fast child span: reserves stock.' },
              { id: 'pay', kind: 'server', x: 8, y: 2.8, label: 'payments', sub: 'span: 1.8s', color: 'red', desc: 'Slow child span. Its own child span (a DB query waiting for a connection) explains the delay.' },
              { id: 'col', kind: 'queue', x: 4.8, y: 4.6, label: 'OTel Collector', color: 'purple', desc: 'Receives spans from every service over OTLP, batches them, applies sampling, and exports to the tracing backend.' },
              { id: 'tempo', kind: 'db', x: 2.2, y: 4.6, label: 'Tempo / Jaeger', color: 'indigo', desc: 'Stores spans and reassembles them by `trace_id` into a waterfall view.' },
            ],
            edges: [{ from: 'u', to: 'gw' }, { from: 'gw', to: 'co' }, { from: 'co', to: 'inv' }, { from: 'co', to: 'pay' }, { from: 'col', to: 'tempo' }],
            steps: [
              { title: 'Trace starts', text: 'The gateway receives the request, generates `trace_id=abc123`, and opens the root span.', focus: ['u', 'gw'], flows: [{ from: 'u', to: 'gw', label: 'POST /order' }], badges: [{ node: 'gw', text: 'root span', tone: 'info' }] },
              { title: 'Context propagates', text: 'It forwards the call with `traceparent: 00-abc123-<span>-01`. Checkout starts a child span under the same trace.', focus: ['gw', 'co'], flows: [{ from: 'gw', to: 'co', label: 'traceparent' }] },
              { title: 'Fan-out', text: 'Checkout calls inventory and payments in parallel, passing the header on. Inventory answers in 40 ms; payments takes 1.8 s.', focus: ['co', 'inv', 'pay'], flows: [{ from: 'co', to: 'inv', label: 'traceparent' }, { from: 'co', to: 'pay', label: 'traceparent' }], badges: [{ node: 'inv', text: '40ms', tone: 'good' }, { node: 'pay', text: '1.8s', tone: 'bad' }] },
              { title: 'Export spans', text: 'When each span ends, the OpenTelemetry SDK in each service sends it (async, batched) to the Collector.', focus: ['gw', 'co', 'inv', 'pay', 'col'], flows: [{ from: 'co', to: 'col', label: 'OTLP' }, { from: 'pay', to: 'col', label: 'OTLP' }, { from: 'inv', to: 'col', label: 'OTLP' }] },
              { title: 'Waterfall', text: 'The Collector exports to Tempo, which joins spans by `trace_id`. The waterfall shows 1.8 s of the 2.0 s inside payments → `db.query` waiting on the pool.', focus: ['col', 'tempo'], flows: [{ from: 'col', to: 'tempo', label: 'export' }], badges: [{ node: 'tempo', text: 'culprit: payments', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**OpenTelemetry (OTel)** is the vendor-neutral CNCF standard for producing telemetry: one API and set of **SDKs** per language for traces, metrics and logs, plus **auto-instrumentation** that wraps popular frameworks (Flask, Express, gRPC, JDBC) so you get spans without code changes. The **Collector** is a separate process (sidecar, DaemonSet or gateway) with *receivers → processors → exporters*: it receives OTLP data, batches, filters, samples, adds metadata, and exports to any backend. Instrument once with OTel and you can switch from Jaeger to Datadog by changing Collector config, not code.' },
        { type: 'code', lang: 'python', title: 'a manual span with OpenTelemetry', code: `
from opentelemetry import trace
tracer = trace.get_tracer("checkout")

def place_order(cart):
    with tracer.start_as_current_span("place_order") as span:   # child of incoming span
        span.set_attribute("cart.items", len(cart))
        reserve_stock(cart)        # auto-instrumented HTTP call -> child span + traceparent header
        charge_card(cart)          # same
# Run with: opentelemetry-instrument python app.py   (auto-instruments Flask, requests, DB drivers)` },
        { type: 'code', lang: 'yaml', title: 'OTel Collector pipeline', code: `
receivers:  { otlp: { protocols: { grpc: {}, http: {} } } }
processors:
  batch: {}
  probabilistic_sampler: { sampling_percentage: 10 }   # keep 10% of traces
exporters:
  otlp/tempo: { endpoint: tempo:4317, tls: { insecure: true } }
service:
  pipelines:
    traces: { receivers: [otlp], processors: [probabilistic_sampler, batch], exporters: [otlp/tempo] }` },
        {
          type: 'table',
          head: ['Backend', 'Origin', 'Notes'],
          rows: [
            ['**Jaeger**', 'Uber, CNCF graduated', 'Full tracing system with its own UI, search by service/tags/duration; storage on Elasticsearch, Cassandra, or Badger. Now built on the OTel Collector.'],
            ['**Grafana Tempo**', 'Grafana Labs', 'Stores traces only in object storage and indexes almost nothing, so it is very cheap; you find traces by ID, via exemplars from metrics, via logs, or with TraceQL.'],
            ['**Zipkin**', 'Twitter, 2012', 'The original open-source tracer (inspired by Google’s Dapper). Simple, still around; its `B3` headers predate W3C `traceparent`.'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Sampling: storing every trace is expensive. *Head sampling* decides at the start (“keep 10%”); *tail sampling* in the Collector decides at the end, so you can keep **all** errors and slow requests and only a few of the boring fast ones.' },
      ],
    },
    {
      title: 'Alerting',
      subtopics: ['Alert on symptoms, not causes', 'Alert fatigue', 'Routing & escalation', 'Runbook links'],
      blocks: [
        { type: 'p', text: 'An alert should wake a human only when **users are hurting (or about to be)** and a human needs to act. **Alert on symptoms, not causes**: page on “checkout error rate > 2%” or “p99 latency > 1 s” (what users feel), not on “CPU 85%” or “one Pod restarted” (possible causes that often do not matter). Causes go on dashboards and into low-priority tickets. A great modern approach is alerting on **SLO burn rate** (see the SRE chapter).' },
        { type: 'code', lang: 'yaml', title: 'a symptom-based Prometheus alert', code: `
groups:
  - name: checkout
    rules:
      - alert: CheckoutHighErrorRate
        expr: |
          sum(rate(http_requests_total{app="checkout",status=~"5.."}[5m]))
            / sum(rate(http_requests_total{app="checkout"}[5m])) > 0.02
        for: 5m                              # must stay true 5 min: no flapping
        labels: { severity: page, team: payments }
        annotations:
          summary: "Checkout 5xx above 2% for 5m"
          runbook_url: https://runbooks.acme.dev/checkout/high-error-rate
          dashboard: https://grafana.acme.dev/d/checkout` },
        { type: 'p', text: '**Alert fatigue** is what happens when people get so many noisy, non-actionable alerts that they start ignoring them, and then miss the real one. Signs: alerts that auto-resolve before anyone looks, alerts everyone acknowledges without action, dozens of pages per shift. Fixes: delete alerts nobody acts on, add `for:` durations, group related alerts, move warnings to Slack/tickets, and review every page in a weekly on-call handoff.' },
        { type: 'p', text: '**Routing & escalation**: alerts carry labels (`team`, `severity`, `service`). Alertmanager routes `severity=page` for team payments to the payments PagerDuty schedule, `severity=ticket` to a Jira queue, everything else to Slack. **Escalation** policies in PagerDuty/Opsgenie make sure someone responds: page the primary on-call, if not acknowledged in 5 minutes page the secondary, then the team lead.' },
        { type: 'code', lang: 'yaml', title: 'Alertmanager routing tree', code: `
route:
  receiver: slack-default
  group_by: [alertname, service]        # 50 pods -> 1 notification
  routes:
    - matchers: [ 'severity="page"', 'team="payments"' ]
      receiver: pagerduty-payments
    - matchers: [ 'severity="ticket"' ]
      receiver: jira
receivers:
  - name: pagerduty-payments
    pagerduty_configs: [{ routing_key: "<secret>" }]
  - name: slack-default
    slack_configs: [{ channel: "#alerts" }]` },
        { type: 'p', text: '**Runbook links**: every page should include a link to a runbook, a short doc that says what the alert means, how to confirm impact (which dashboard), common causes, and the first safe actions (“roll back the last deploy”, “scale the consumer”). At 3 a.m. nobody should have to guess. If an alert has no sensible runbook, it probably should not page.' },
        { type: 'callout', tone: 'key', text: 'Every page must be **urgent, actionable, and user-impacting**. If it is not all three, it is a dashboard panel or a ticket, not a page.' },
      ],
    },
    {
      title: 'Commercial APM',
      optional: true,
      subtopics: ['Datadog', 'New Relic', 'Dynatrace', 'Splunk'],
      blocks: [
        { type: 'p', text: '**APM (Application Performance Monitoring)** vendors bundle metrics, logs, traces, dashboards and alerting in one hosted product with an agent you install. You trade money (often a lot of it, priced per host, per GB, or per span) for not having to run Prometheus, Loki and Tempo yourself, plus polished UIs and out-of-the-box integrations. All of them now accept OpenTelemetry data, which keeps you from being locked in.' },
        {
          type: 'table',
          head: ['Vendor', 'Known for'],
          rows: [
            ['**Datadog**', 'Huge integration catalogue, one agent for infra + APM + logs + RUM + security. Very popular with cloud-native teams; bills can surprise you (custom metrics, log ingestion).'],
            ['**New Relic**', 'One of the original APM tools; strong code-level transaction tracing; usage-based pricing per GB and per user; queried with NRQL.'],
            ['**Dynatrace**', 'Enterprise favourite; the OneAgent auto-discovers and instruments everything on a host; AI engine (“Davis”) for automatic root-cause analysis.'],
            ['**Splunk**', 'The classic log search and SIEM platform (SPL query language), widely used by security teams; Splunk Observability Cloud adds metrics and OTel-native APM.'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'Whatever your company pays for, learn its trace view and its log query language first: those two skills shorten every incident you are in.' },
      ],
    },
    {
      title: 'Other',
      optional: true,
      subtopics: ['Synthetic monitoring & uptime checks', 'Real User Monitoring', 'Continuous profiling (Pyroscope)', 'eBPF-based observability'],
      blocks: [
        { type: 'p', text: '**Synthetic monitoring** runs fake users on a schedule from outside your system: a simple **uptime check** (GET `/health` every minute from 5 regions) or a scripted browser journey (log in, add to cart, check out). It catches outages even at 3 a.m. when no real users are around, and from the user’s side of the network (DNS, TLS, CDN). Tools: Pingdom, Checkly, Grafana Synthetic Monitoring, Datadog Synthetics, or the Prometheus blackbox exporter.' },
        { type: 'p', text: '**Real User Monitoring (RUM)** is a small JavaScript (or mobile SDK) snippet that measures what *actual* users experience in their browsers: page load time, Core Web Vitals (LCP, INP, CLS), JS errors, and slow API calls, sliced by country, device and browser. Backend metrics can look perfect while users on 3G in another continent suffer; RUM shows that.' },
        { type: 'p', text: '**Continuous profiling** samples stack traces from every process all the time (a few percent overhead) and shows **flame graphs**: which functions use the most CPU or allocate the most memory, in production, over time. When a deploy makes CPU jump 30%, you can diff the before/after profiles and see the exact function. **Pyroscope** (now part of Grafana) is the popular open-source option; profiles are becoming the fourth OTel signal.' },
        { type: 'p', text: '**eBPF-based observability** uses eBPF, a way to safely run small programs inside the Linux kernel, to watch every network call, syscall and function from the outside, **without changing or restarting your app**. Tools like Cilium Hubble (network flows), Pixie, Grafana Beyla (auto-RED metrics and traces for any HTTP/gRPC service), and Parca (profiling) give you instant visibility into services you cannot or did not instrument.' },
        { type: 'callout', tone: 'tip', text: 'Use the layers together: synthetics tell you the site is down before users complain, RUM tells you what real users feel, backend signals tell you why, and profiles tell you which line of code.' },
      ],
    },
  ],
  sde: [
    'Instrument every service you own with RED metrics (a middleware), structured JSON logs to stdout, and OpenTelemetry auto-instrumentation, before it goes to production, not after the first incident.',
    'Put `trace_id` in every log line and propagate `traceparent` on every outbound call (including queue messages), so incidents can jump from a graph to a trace to the exact log.',
    'During an incident: dashboard (what/when) → exemplar or trace search (where) → logs filtered by trace ID (why). Practise this loop on a calm day.',
    'In code review, flag unbounded metric labels (user IDs, raw URLs), logging inside hot loops, logging secrets or PII, and outbound calls that drop the trace header.',
    'Write alerts on user-facing symptoms with a `for:` duration and a runbook link; delete or demote any alert you acknowledge without acting on.',
    'Use profiles and traces, not guesses, to justify performance work in design docs (“payments spends 70% of p99 waiting on the connection pool”).',
    'Watch log volume and metric cardinality for your service; they show up on the observability bill with your team’s name on it.',
  ],
  project: 'Instrument your app with OpenTelemetry; ship metrics to Prometheus, logs to Loki, traces to Tempo; one Grafana dashboard + alerts.',
  tools: 'Prometheus, Grafana, Loki, OpenTelemetry, Jaeger',
};

export default chapter;
