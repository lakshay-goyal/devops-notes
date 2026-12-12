import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'case-study',
  track: 'ai',
  order: 10,
  title: 'Case study: a production AI agent platform, end to end',
  why: 'Putting every piece together is the only way to see which system-design trade-offs actually matter for AI products.',
  level: 'Advanced',
  duration: '2–3 weeks',
  tldr:
    'We design a multi-tenant **AI agent platform**: companies connect their documents and tools, build agents, and their employees chat with those agents or hand them long-running tasks. We start with requirements and back-of-envelope numbers (tasks, LLM calls, tokens, dollars, GPUs, storage), draw the high-level design, then deep-dive into the **agent runtime**, **knowledge & retrieval**, **reliability & scale**, and **deploying & operating** it. A second, smaller case designs an **AI customer-support agent**. Along the way, every box maps back to a classic system-design concept: gateways, queues, caches, sharding, replication, circuit breakers, workflows, pub/sub, SLOs and least privilege.',
  analogy:
    'Think of the platform as a staffing agency for very fast, very literal temps. Clients (tenants) describe the job and hand over their filing cabinets (knowledge) and the keys they are willing to share (tools). The agency provides the office (runtime), a switchboard to the temps (AI gateway), supervisors who check risky work (guardrails), time-sheets (metering), and a manager on call when things go wrong (SRE).',
  topics: [
    {
      title: 'Requirements & back-of-envelope',
      subtopics: ['Functional requirements', 'Non-functional requirements (latency, availability, isolation, cost)', 'Traffic & token estimates', 'API cost vs self-hosted GPU cost', 'Storage estimates'],
      blocks: [
        { type: 'p', text: 'As in any system-design interview or design doc (see *Foundations & thinking framework* in the SD track), start by pinning down **what** the system must do and **how well**, then turn that into numbers. For AI systems the numbers that drive the design are **LLM calls per second**, **tokens per day** and **dollars per task**, not just requests per second.' },
        {
          type: 'list',
          items: [
            '**Functional:** tenants connect sources (Drive, Confluence, Jira, CRM) and tools; admins configure agents (prompt, tools, model, budgets); users chat with agents (streaming answers with citations) in web and Slack; users can hand off **long tasks** (“research X and write a report”) and get notified; admins see usage, cost and audit logs.',
            '**Non-functional:** TTFT p95 < 1.5 s for chat; long tasks finish within 15 min p95; 99.9% availability for chat; **strict tenant isolation** (data, quotas, cost); a user only ever sees documents they could open themselves; data residency per region (EU / US); every agent action auditable; predictable cost per tenant.',
            '**Out of scope for v1:** training our own foundation model, voice, on-prem deployment.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Putting numbers on the boxes',
            caption: 'Each step multiplies the last; the result decides API vs GPUs, and how big every store must be.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2, label: 'Users', sub: '500 tenants', desc: '500 business tenants, 50k daily active users, ~10 agent tasks per user per day.' },
              { id: 'gw', kind: 'gateway', x: 2.4, y: 2, label: 'AI gateway', desc: 'Every LLM call passes here, so this is where calls/s and tokens are counted.' },
              { id: 'mon', kind: 'monitor', x: 2.4, y: 4.6, label: 'Traces & logs', desc: 'Spans for every LLM and tool call; a surprisingly large data volume.' },
              { id: 'api', kind: 'llm', x: 5, y: 0.4, label: 'LLM APIs', sub: 'per-token price', desc: 'Hosted frontier and small models, billed per input and output token.' },
              { id: 'gpu', kind: 'gpu', x: 5.2, y: 3.2, label: 'GPU fleet', sub: 'self-host option', desc: 'The alternative: open-weight models on our own GPUs (chapter 7).' },
              { id: 'vec', kind: 'vector', x: 8, y: 1.8, label: 'Vector index', desc: 'Chunk embeddings for every tenant document.' },
              { id: 'raw', kind: 'bucket', x: 8.4, y: 4.6, label: 'Raw documents', desc: 'Original files and extracted text in object storage.' },
            ],
            edges: [{ from: 'u', to: 'gw' }, { from: 'gw', to: 'api' }, { from: 'gw', to: 'gpu', dashed: true }, { from: 'gw', to: 'mon' }, { from: 'api', to: 'vec', dashed: true }, { from: 'vec', to: 'raw', dashed: true }],
            steps: [
              { title: 'Tasks per day', text: '50k DAU × 10 tasks = **500k agent tasks/day**. Traffic is business-hours heavy, so plan for a peak of ~3× the average.', focus: ['u'], badges: [{ node: 'u', text: '500k tasks/day', tone: 'info' }] },
              { title: 'LLM calls per second', text: 'An agent task averages ~6 LLM calls (plan, a few tool rounds, answer) → **3M calls/day** ≈ 35/s average, **~100/s at peak**, all through the gateway.', focus: ['u', 'gw'], flows: [{ from: 'u', to: 'gw', label: 'x6 calls' }], badges: [{ node: 'gw', text: 'peak ~100 calls/s', tone: 'info' }] },
              { title: 'Tokens per day', text: 'Each call ≈ 3,000 input tokens (system prompt, tools, history, retrieved chunks) and 300 output → **9B input + 0.9B output tokens/day**. Input dominates, so prompt caching matters.', focus: ['gw', 'api'], flows: [{ from: 'gw', to: 'api', label: '3k in / 300 out' }], badges: [{ node: 'api', text: '9.9B tokens/day', tone: 'info' }] },
              { title: 'API cost', text: 'At an assumed $1 per M input and $4 per M output: $9.0k + $3.6k ≈ **$12.6k/day**. If ~⅔ of input is a cached stable prefix at ~10% of the price: ≈ **$7.2k/day ≈ $216k/month**.', focus: ['api'], badges: [{ node: 'api', text: '≈ $216k / month', tone: 'warn' }] },
              { title: 'Self-hosted comparison', text: 'Peak output ≈ 31k tok/s. If one GPU serves ~2k tok/s for a suitable open model at our SLO: 16 GPUs + 30% headroom + N+1 ≈ 22 per region, **44 for two regions** ≈ $80k/month at ~$2.5/GPU-hour, plus the team to run them. Cheaper only if quality is good enough.', focus: ['gw', 'gpu'], flows: [{ from: 'gw', to: 'gpu', label: 'what if?' }], badges: [{ node: 'gpu', text: '~44 GPUs', tone: 'info' }] },
              { title: 'Storage', text: '500 tenants × 20k docs × 30 chunks = **300M chunks**; at 1,024 float32 dims ≈ 1.2 TB of raw vectors (far less with int8 or binary quantization). ~2 TB of raw docs. Traces ≈ 24 GB/day.', focus: ['vec', 'raw', 'mon'], badges: [{ node: 'vec', text: '300M chunks', tone: 'info' }, { node: 'raw', text: '~2 TB', tone: 'info' }, { node: 'mon', text: '24 GB/day', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'the whole estimate in one cell', code: `
tasks_day   = 50_000 * 10                 # DAU x tasks per user
calls_day   = tasks_day * 6               # LLM calls per task
peak_cps    = calls_day / 86_400 * 3      # ~104 calls/s at peak
in_tok_day  = calls_day * 3_000           # 9e9
out_tok_day = calls_day * 300             # 9e8

PRICE_IN, PRICE_OUT, CACHED_SHARE, CACHE_DISCOUNT = 1.0, 4.0, 2/3, 0.9   # $/M tokens (assumed)
in_cost  = in_tok_day / 1e6 * PRICE_IN * (1 - CACHED_SHARE * CACHE_DISCOUNT)
out_cost = out_tok_day / 1e6 * PRICE_OUT
print(round(peak_cps), round((in_cost + out_cost) * 30))   # ~104 calls/s, ~$216k / month

peak_out_tps = out_tok_day / 86_400 * 3                    # ~31k tokens/s
gpus = (math.ceil(peak_out_tps / 2_000 * 1.3) + 1) * 2     # headroom, N+1, 2 regions -> 44` },
        {
          type: 'compare',
          items: [
            { title: 'All hosted APIs', points: ['Best quality, zero GPU ops', '~$200k+/month at this volume', 'Rate limits and provider outages are your problem'] },
            { title: 'All self-hosted', points: ['Lowest marginal cost at high, steady utilisation', 'Open-model quality ceiling', 'GPU scarcity, cold starts, a serving team'] },
            { title: 'Hybrid (our choice)', points: ['Frontier API for planning and hard reasoning', 'Self-hosted small models for triage, classification, embeddings, rerank', 'Second provider as fallback'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'The estimate is not about being exact; it is about finding the **dominant cost and the dominant bottleneck**. Here: input tokens drive cost (so caching and context trimming matter most), and peak LLM calls drive rate-limit and fallback design.' },
      ],
    },
    {
      title: 'High-level design',
      subtopics: ['Components & their responsibilities', 'Interactive path: chat with streaming', 'Async path: long-running tasks', 'Data stores & what each one holds', 'Where every SD concept shows up'],
      blocks: [
        { type: 'p', text: 'The design splits into a **control plane** (tenant and agent configuration, connectors, policies, billing) and a **data plane** with two paths. The **interactive path** must be fast: chat in, streamed answer out, in seconds. The **async path** must be reliable: long tasks run as durable workflows on queues and notify the user when done. Both share the same agent runtime, AI gateway, retrieval layer and tool layer, which is what makes this a platform rather than a single app.' },
        {
          type: 'iso',
          scene: {
            title: 'Interactive path: from a chat message to a streamed, grounded answer',
            caption: 'Every box is a classic component; the AI-specific ones are the runtime, the AI gateway and retrieval.',
            nodes: [
              { id: 'u', kind: 'browser', x: 0, y: 2, label: 'Web / Slack', desc: 'Clients send a message and hold an SSE / WebSocket stream open for the answer (chapter 5).' },
              { id: 'apigw', kind: 'gateway', x: 2.4, y: 2, label: 'API gateway', sub: 'auth · rate limit', desc: 'Authenticates the user (SSO / OIDC), resolves the tenant, applies coarse per-tenant rate limits, routes to services.' },
              { id: 'redis', kind: 'cache', x: 4.4, y: -0.8, label: 'Redis', sub: 'sessions, limits', desc: 'Session state, rate-limit counters, idempotency keys, short-lived caches.' },
              { id: 'chat', kind: 'server', x: 4.8, y: 2, label: 'Chat service', sub: 'streams, history', desc: 'Owns conversations: persists messages, opens the stream to the client, starts agent runs.' },
              { id: 'pg', kind: 'db', x: 4.8, y: 4.6, label: 'Postgres', sub: 'tenants, convos', desc: 'Tenants, agent configs, conversations, task state. Sharded by tenant id as it grows.' },
              { id: 'rt', kind: 'agent', x: 7.2, y: 2, label: 'Agent runtime', desc: 'Runs the agent loop: build context, call the model, execute tools through policy, checkpoint each step.' },
              { id: 'tools', kind: 'tool', x: 7.2, y: -0.4, label: 'Tool layer', sub: 'MCP servers', desc: 'Connectors to tenant systems (CRM, Jira, email) exposed as tools with schemas, behind the policy engine and user-scoped tokens.' },
              { id: 'ret', kind: 'vector', x: 7.2, y: 4.6, label: 'Retrieval', sub: 'hybrid + rerank', desc: 'Per-tenant vector + keyword search with ACL filters (chapter 3 and the retrieval deep dive below).' },
              { id: 'aigw', kind: 'gateway', x: 9.6, y: 2, label: 'AI gateway', sub: 'route · meter', desc: 'Single egress for all model calls: routing, quotas, prompt caching, fallbacks, PII redaction, token metering (chapter 2).' },
              { id: 'llm', kind: 'llm', x: 9.6, y: 4.6, label: 'Model providers', sub: 'APIs + own GPUs', desc: 'Frontier APIs, a fallback provider, and self-hosted small models.' },
            ],
            edges: [
              { from: 'u', to: 'apigw' }, { from: 'apigw', to: 'chat' }, { from: 'chat', to: 'redis' }, { from: 'chat', to: 'pg' }, { from: 'chat', to: 'rt' },
              { from: 'rt', to: 'tools' }, { from: 'rt', to: 'ret' }, { from: 'rt', to: 'aigw' }, { from: 'aigw', to: 'llm' },
            ],
            steps: [
              { title: 'Message in', text: 'The user asks “What did we promise Acme in the last renewal?”. The API gateway authenticates, resolves tenant `t_42`, checks the tenant’s rate limit and routes to the chat service, which loads the session from Redis and opens a stream.', focus: ['u', 'apigw', 'chat', 'redis'], flows: [{ from: 'u', to: 'apigw', label: 'POST /messages' }, { from: 'apigw', to: 'chat' }, { from: 'chat', to: 'redis', label: 'session' }] },
              { title: 'Start an agent run', text: 'The chat service saves the message, loads recent history from Postgres, and starts a run in the agent runtime with the tenant’s agent config (prompt version, tools, model, budgets).', focus: ['chat', 'pg', 'rt'], flows: [{ from: 'chat', to: 'pg', label: 'history' }, { from: 'chat', to: 'rt', label: 'run' }] },
              { title: 'Retrieve', text: 'The runtime searches the tenant’s namespace, filtered to documents this user may read, and gets 8 reranked chunks from contracts and meeting notes.', focus: ['rt', 'ret'], flows: [{ from: 'rt', to: 'ret', label: 'search + ACL' }, { from: 'ret', to: 'rt', label: '8 chunks' }] },
              { title: 'Think through the AI gateway', text: 'The model call goes through the AI gateway: tenant quota check, PII redaction, prompt-cache-friendly ordering, routing to the primary model, token metering.', focus: ['rt', 'aigw', 'llm'], flows: [{ from: 'rt', to: 'aigw', label: 'chat' }, { from: 'aigw', to: 'llm' }], badges: [{ node: 'aigw', text: 'metered', tone: 'info' }] },
              { title: 'Act through tools', text: 'The model asks to look up the Acme account in the CRM. The tool layer checks policy and calls the CRM with a short-lived token scoped to this user.', focus: ['rt', 'tools'], flows: [{ from: 'rt', to: 'tools', label: 'crm.get(Acme)' }, { from: 'tools', to: 'rt', label: 'account' }] },
              { title: 'Stream the answer, record everything', text: 'The final model call streams tokens back through the chat service to the client, with citations. The conversation is persisted; usage events and traces are emitted asynchronously.', focus: ['llm', 'aigw', 'rt', 'chat', 'u'], flows: [{ from: 'rt', to: 'chat', label: 'tokens' }, { from: 'chat', to: 'u', label: 'SSE stream', color: 'green' }], badges: [{ node: 'u', text: 'TTFT 0.9 s', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'iso',
          scene: {
            title: 'Async path: a long research task as a durable workflow',
            caption: 'Accept fast, run durably on fair queues, notify through events.',
            zones: [
              { id: 'zw', x: 3.8, y: 0.8, w: 4.6, d: 5, label: 'background plane', color: 'indigo' },
            ],
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2, label: 'User', sub: '“write a report”', desc: 'Asks: “Research our top 5 competitors’ pricing and write a 5-page report.”' },
              { id: 'chat', kind: 'server', x: 2.4, y: 2, label: 'Chat service', desc: 'Recognises a long task (planner estimate > 30 s), creates a task and returns its id immediately.' },
              { id: 'wf', kind: 'pipeline', x: 4.8, y: 2, label: 'Workflow engine', sub: 'durable runs', desc: 'Runs the task as a durable workflow (Temporal-style): plan → fan-out research → synthesise → review (chapter 6).' },
              { id: 'q', kind: 'queue', x: 4.8, y: 4.6, label: 'Task queues', sub: 'per-tenant lanes', desc: 'Activities are queued per tenant and priority lane, so one tenant’s 1,000 tasks cannot starve another’s.' },
              { id: 'w', kind: 'container', x: 7.2, y: 4.6, label: 'Agent workers', desc: 'Stateless workers that execute activities: sub-agent research steps, tool calls, synthesis.' },
              { id: 'aigw', kind: 'gateway', x: 9.6, y: 3.4, label: 'AI gateway', sub: 'batch lane', desc: 'Same gateway, but background calls use a lower priority and separate quotas so chat is never starved.' },
              { id: 'bus', kind: 'queue', x: 7.2, y: -0.4, label: 'Event bus', sub: 'task.completed', desc: 'Pub/sub topic for task lifecycle events.' },
              { id: 'notif', kind: 'server', x: 9.6, y: -0.4, label: 'Notifier', sub: 'Slack · email · hook', desc: 'Subscribes to task events and notifies the user, or calls the tenant’s signed webhook.' },
            ],
            edges: [
              { from: 'u', to: 'chat' }, { from: 'chat', to: 'wf' }, { from: 'wf', to: 'q' }, { from: 'q', to: 'w' }, { from: 'w', to: 'aigw' }, { from: 'wf', to: 'bus' }, { from: 'bus', to: 'notif' },
            ],
            steps: [
              { title: 'Accept and return a task id', text: 'The planner estimates the work at several minutes, so the chat service creates task `tk_9` and replies “I’m on it, I’ll message you when it’s ready” within a second.', focus: ['u', 'chat'], flows: [{ from: 'u', to: 'chat', label: 'long request' }, { from: 'chat', to: 'u', label: '202 · tk_9', color: 'green' }] },
              { title: 'Start a durable workflow', text: 'The workflow engine starts `research(tk_9)` and records each step in its history. The first activity is a planning call that splits the job into 5 research sub-tasks.', focus: ['chat', 'wf'], flows: [{ from: 'chat', to: 'wf', label: 'start tk_9' }], badges: [{ node: 'wf', text: 'plan ✓', tone: 'good' }] },
              { title: 'Fan out on fair queues', text: 'Five research activities go into this tenant’s background lane. The scheduler interleaves them with other tenants’ work; workers pick them up in parallel.', focus: ['wf', 'q', 'w'], flows: [{ from: 'wf', to: 'q', label: '5 activities' }, { from: 'q', to: 'w', label: 'lease' }], badges: [{ node: 'q', text: 'fair share', tone: 'info' }] },
              { title: 'Survive a crash, protect chat', text: 'Workers call models through the gateway’s batch lane. One worker is evicted mid-activity; the engine retries just that activity on another worker. Interactive chat latency is unaffected.', focus: ['w', 'aigw', 'wf'], flows: [{ from: 'w', to: 'aigw', label: 'low priority' }, { from: 'wf', to: 'q', label: 'retry 1', color: 'orange' }], badges: [{ node: 'w', text: '1 evicted', tone: 'warn' }] },
              { title: 'Synthesise and publish', text: 'With all five results in, a synthesis activity writes the report to storage. The workflow emits `task.completed` on the event bus.', focus: ['wf', 'bus'], flows: [{ from: 'wf', to: 'bus', label: 'task.completed' }], badges: [{ node: 'wf', text: 'done in 6 min', tone: 'good' }] },
              { title: 'Notify', text: 'The notifier posts in the user’s Slack thread with a link, and calls the tenant’s signed webhook if configured. Other subscribers (billing, analytics) consume the same event.', focus: ['bus', 'notif', 'u'], flows: [{ from: 'bus', to: 'notif' }, { from: 'notif', to: 'u', label: 'report ready', color: 'green' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['SD concept', 'Where it lives in this platform', 'AI-track chapter'],
          rows: [
            ['API gateway, rate limiting', 'Edge API gateway; per-tenant token quotas in the AI gateway', '2, 6'],
            ['Load balancing', 'Least-outstanding-requests and prefix-aware routing to model servers', '7'],
            ['Caching', 'Prompt/prefix cache, response cache, embedding cache, session cache', '2, 7'],
            ['Queues, priority, fairness', 'Per-tenant lanes for tasks, ingestion and batch inference', '6'],
            ['Idempotency & retries', 'Idempotency keys on LLM jobs and tool calls; backoff on 429/5xx', '6'],
            ['Workflows / durable execution', 'Agent runs and ingestion as durable workflows', '4, 6'],
            ['Pub/sub & outbox', 'Task events, webhooks, usage events', '6'],
            ['Sharding & partitioning', 'Tenant-sharded Postgres; per-tenant vector namespaces', '3'],
            ['Replication & multi-region', 'Regional cells, cross-region replicas, residency', 'this chapter'],
            ['Circuit breakers & fallbacks', 'Provider breakers and fallback models in the AI gateway', '2'],
            ['Security: least privilege, zero trust', 'User-scoped tool tokens, policy engine, sandboxes, audit log', '8'],
            ['Observability & SLOs', 'GenAI traces, TTFT/TPOT SLOs, cost per tenant', '9'],
          ],
        },
        { type: 'code', lang: 'typescript', title: 'the public API, in types', code: `
// Interactive: stream an answer
// POST /v1/agents/{agentId}/messages   -> text/event-stream
interface SendMessage { conversationId: string; text: string; idempotencyKey: string }

// Async: hand off a long task
// POST /v1/agents/{agentId}/tasks      -> 202 { taskId, statusUrl }
interface CreateTask { input: string; notify?: { slackThread?: string; webhookUrl?: string } }
interface Task { taskId: string; status: "queued" | "running" | "waiting_approval" | "done" | "failed";
                 resultUrl?: string; costUsd: number; traceId: string }

// Events (pub/sub + signed webhooks): task.completed, task.failed, approval.requested` },
        { type: 'callout', tone: 'sde', text: 'In a design review, walk both paths end to end and name, at each hop, the timeout, the retry policy, the idempotency key and the tenant-isolation mechanism. Gaps show up immediately.' },
      ],
    },
    {
      title: 'Deep dive: agent runtime',
      subtopics: ['The agent loop as a durable, checkpointed workflow', 'State & memory: short-term, summaries, long-term', 'Tool registry & MCP servers', 'Step limits, token budgets & loop detection', 'Human approval & resumption'],
      blocks: [
        { type: 'p', text: 'The runtime is where an agent (chapter 4) becomes a production service. The key decision: run each agent loop as a **durable, checkpointed workflow** rather than a function in a web request. After every step (model call or tool call) the runtime saves the run state: messages so far, tool results, step count, tokens spent. Runtime pods are then **stateless**: any pod can pick up any run from its last checkpoint, so deploys, crashes and scale-in do not lose work, and approvals can pause a run for hours.' },
        { type: 'p', text: '**Memory** comes in layers: the current conversation (recent turns verbatim plus a rolling summary of older ones, to fit the context window), and **long-term memory** (facts and preferences per user or tenant, stored as rows plus embeddings and retrieved like any other knowledge). **Tools** come from a registry, typically as **MCP servers** (Model Context Protocol, a standard way to expose tools and data to models), filtered per user before the model ever sees them. Every run has hard **budgets**: max steps, max tokens, max wall-clock time, and loop detection, because a confused agent will happily call the same tool forever.' },
        {
          type: 'iso',
          scene: {
            title: 'A durable agent loop: checkpoint, crash, resume, budget stop, approval',
            caption: 'Stateless pods, durable state. The run outlives any single process.',
            nodes: [
              { id: 'chat', kind: 'server', x: 0, y: 2, label: 'Chat service', desc: 'Starts runs and relays streamed output to the user.' },
              { id: 'rt', kind: 'agent', x: 2.4, y: 2, label: 'Runtime pod A', sub: 'stateless', desc: 'Executes the loop: build context → call model → run tool → checkpoint → repeat.' },
              { id: 'st', kind: 'db', x: 2.4, y: 4.6, label: 'Run state', sub: 'checkpoints', desc: 'Per-run record: step number, messages, tool results, tokens used, status, lease owner. Postgres or the workflow engine’s history.' },
              { id: 'llm', kind: 'llm', x: 4.8, y: 0.2, label: 'Model', sub: 'via AI gateway', desc: 'Decides the next action: answer, or call one or more tools.' },
              { id: 'tools', kind: 'tool', x: 5, y: 2.6, label: 'MCP tools', sub: 'filtered per user', desc: 'Tools from the registry, already filtered to what this user and agent are allowed to use.' },
              { id: 'rt2', kind: 'agent', x: 4.8, y: 5, label: 'Runtime pod B', appear: 3, desc: 'Another stateless pod. Takes over runs whose lease expired.' },
              { id: 'mem', kind: 'vector', x: 7.8, y: 1.6, label: 'Long-term memory', desc: 'Per-user and per-tenant facts (“Priya prefers summaries in bullet points”), retrieved by similarity and recency.' },
              { id: 'appr', kind: 'user', x: 7.8, y: 4.6, label: 'Approver', desc: 'A human who must confirm high-risk tool calls.' },
            ],
            edges: [
              { from: 'chat', to: 'rt' }, { from: 'rt', to: 'st' }, { from: 'rt', to: 'llm' }, { from: 'rt', to: 'tools' }, { from: 'rt2', to: 'st' }, { from: 'rt2', to: 'tools' }, { from: 'rt', to: 'mem' }, { from: 'rt2', to: 'appr', dashed: true },
            ],
            steps: [
              { title: 'Load context', text: 'Pod A takes a lease on run `r-7`, loads the agent config, the last 10 turns plus a summary of older ones, and relevant long-term memories for this user.', focus: ['chat', 'rt', 'st', 'mem'], flows: [{ from: 'chat', to: 'rt', label: 'run r-7' }, { from: 'st', to: 'rt', label: 'state' }, { from: 'mem', to: 'rt', label: 'memories' }] },
              { title: 'Think, act, checkpoint', text: 'Each iteration: call the model, execute the requested tool with an idempotency key `r-7:step-n`, then **checkpoint**. After 4 steps the run state holds 4 completed tool results.', focus: ['rt', 'llm', 'tools', 'st'], flows: [{ from: 'rt', to: 'llm', label: 'step 4' }, { from: 'rt', to: 'tools', label: 'jira.search' }, { from: 'rt', to: 'st', label: 'checkpoint', color: 'green' }], badges: [{ node: 'st', text: 'step 4 saved', tone: 'good' }] },
              { title: 'Tools come filtered', text: 'The registry exposes 40 tools for this tenant, but this user’s role allows 12, and this agent is configured for 6. The model only ever sees those 6 schemas: fewer tokens, fewer mistakes, smaller blast radius.', focus: ['rt', 'tools'], badges: [{ node: 'tools', text: '40 → 6 tools', tone: 'info' }] },
              { title: 'Crash and resume', text: 'Pod A is killed during a deploy. Its lease on `r-7` expires; pod B claims it, reloads the step-4 checkpoint and continues at step 5. Completed tool calls are not re-executed (their idempotency keys are already recorded).', focus: ['rt', 'rt2', 'st'], down: ['rt'], flows: [{ from: 'st', to: 'rt2', label: 'resume @ step 5', color: 'orange' }], badges: [{ node: 'rt2', text: 'lease r-7', tone: 'good' }] },
              { title: 'Budgets stop runaways', text: 'Another run keeps calling `search` with the same arguments. Loop detection (same tool + args 3 times) and the step budget (max 15) stop it with a graceful “I couldn’t find this; here’s what I tried” instead of burning tokens.', focus: ['rt2', 'tools'], badges: [{ node: 'rt2', text: 'step 15/15 · stop', tone: 'warn' }] },
              { title: 'Pause for approval, remember', text: 'The agent wants to close 30 Jira tickets: high risk. The run checkpoints with status `waiting_approval` and frees the pod. When the approver confirms an hour later, any pod resumes it. Useful facts learned are written to long-term memory.', focus: ['rt2', 'appr', 'st'], flows: [{ from: 'rt2', to: 'appr', label: 'approve?' }, { from: 'appr', to: 'rt2', label: 'yes', color: 'green' }], badges: [{ node: 'st', text: 'waiting → resumed', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'the loop, with checkpoints and budgets', code: `
def run_agent(run_id):
    run = state.acquire_lease(run_id, ttl=60)                # only one pod drives a run
    while run.status == "running":
        if run.steps >= run.budget.max_steps or run.tokens >= run.budget.max_tokens:
            return finish(run, reason="budget_exhausted")
        resp = llm.chat(model=run.cfg.model, messages=context(run), tools=allowed_tools(run))
        run.tokens += resp.usage.total_tokens
        if not resp.tool_calls:
            return finish(run, answer=resp.text)
        for call in resp.tool_calls:
            if looping(run, call):                           # same tool + args seen 3 times
                return finish(run, reason="loop_detected")
            decision = policy.authorize(run, call)
            if decision == "needs_approval":
                run.status = "waiting_approval"; state.checkpoint(run); return   # pod is freed
            result = tools.execute(call, idempotency_key=f"{run_id}:{run.steps}:{call.id}")
            run.messages.append(tool_result(call, result))
        run.steps += 1
        state.checkpoint(run)                                # durable after every step
        state.renew_lease(run)` },
        { type: 'callout', tone: 'warn', text: 'Checkpoint size grows with the conversation. Store large tool results (files, long documents) in object storage and keep only references in the run state, or every checkpoint becomes a multi-megabyte write.' },
      ],
    },
    {
      title: 'Deep dive: knowledge & retrieval',
      subtopics: ['Per-tenant ingestion pipelines', 'Tenant isolation in the vector store (namespaces / partitions)', 'Hybrid search & reranking', 'Permission-aware retrieval (ACL filters)', 'Freshness via change events (CDC & webhooks)'],
      blocks: [
        { type: 'p', text: 'Chapter 3 covered RAG mechanics. For this platform, the hard problems are **multi-tenancy** and **permissions**. Isolation first: every chunk lives in its **tenant’s namespace** (a separate index, collection or partition key, the same idea as sharding by tenant id), so a query can never even scan another tenant’s data. Large tenants get dedicated shards; small ones share. Then permissions: inside a tenant, an engineer must not retrieve HR documents just because they are semantically similar. Store each chunk with the **ACL** of its source document (allowed users and groups) and filter **inside the search**, not after it.' },
        { type: 'p', text: '**Freshness** is an event-driven pipeline problem. Connectors subscribe to change notifications (webhooks, change data capture, or periodic delta sync); a changed document or a changed **permission** emits an event; ingestion workers re-chunk, re-embed and upsert only that document; deletions write tombstones. The SLO is “permission changes reflected within minutes”, because a revoked permission that still lets an agent read the document is a data leak.' },
        {
          type: 'iso',
          scene: {
            title: 'Multi-tenant, permission-aware retrieval that stays fresh',
            caption: 'Isolate by tenant, filter by ACL inside the search, and treat permission changes as urgent events.',
            nodes: [
              { id: 'src', kind: 'cloud', x: 0, y: 1.6, label: 'Tenant sources', sub: 'Drive, Jira…', desc: 'The tenant’s SaaS systems, connected through OAuth connectors.' },
              { id: 'cdc', kind: 'queue', x: 2.6, y: 1.6, label: 'Change events', sub: 'CDC / webhooks', desc: 'Document created / updated / deleted and permission-changed events, partitioned by tenant.' },
              { id: 'ing', kind: 'pipeline', x: 5.2, y: 1.6, label: 'Ingestion workers', desc: 'Parse, chunk, embed and upsert, with per-tenant fairness (chapter 6). Each chunk carries `tenant_id`, `doc_id`, `acl_groups`, `updated_at`.' },
              { id: 'acl', kind: 'lock', x: 7.8, y: 1.6, label: 'ACL service', sub: 'who sees what', desc: 'Resolves users to groups for each tenant, mirrored from the source systems’ permissions.' },
              { id: 'ag', kind: 'agent', x: 2.6, y: 4.4, label: 'Agent', sub: 'user: dev_17', desc: 'Searching on behalf of a specific user in a specific tenant.' },
              { id: 'vec', kind: 'vector', x: 5.2, y: 4.4, label: 'Vector + keyword', sub: 'namespace per tenant', desc: 'Hybrid index: dense vectors plus BM25 keywords, partitioned by tenant, with ACL metadata filters.' },
              { id: 'rr', kind: 'llm', x: 7.8, y: 4.4, label: 'Reranker', sub: 'cross-encoder', color: 'teal', desc: 'A small self-hosted model that re-scores the top ~50 candidates for relevance to the exact question.' },
            ],
            edges: [{ from: 'src', to: 'cdc' }, { from: 'cdc', to: 'ing' }, { from: 'ing', to: 'vec' }, { from: 'acl', to: 'ing', dashed: true }, { from: 'ag', to: 'vec' }, { from: 'vec', to: 'rr' }, { from: 'acl', to: 'ag', dashed: true }],
            steps: [
              { title: 'Ingest into the tenant’s namespace', text: 'A new design doc is shared with group `eng`. The connector emits an event; workers chunk and embed it into namespace `t_42` with `acl_groups=[eng]`.', focus: ['src', 'cdc', 'ing', 'vec'], flows: [{ from: 'src', to: 'cdc', label: 'doc.created' }, { from: 'cdc', to: 'ing' }, { from: 'ing', to: 'vec', label: 'upsert t_42' }] },
              { title: 'Permission change = urgent event', text: 'An HR file is accidentally shared company-wide, then fixed an hour later. Both permission changes become events; workers update the chunks’ ACL metadata within minutes, without re-embedding.', focus: ['src', 'cdc', 'ing', 'acl'], flows: [{ from: 'src', to: 'cdc', label: 'acl.changed', color: 'orange' }, { from: 'cdc', to: 'ing', label: 'priority lane' }, { from: 'acl', to: 'ing', label: 'groups' }], badges: [{ node: 'ing', text: 'ACL synced < 5 min', tone: 'good' }] },
              { title: 'Query with tenant + ACL filter', text: 'The agent searches for user `dev_17`. The query is pinned to namespace `t_42` and filtered to `acl_groups ∩ {eng, all-staff}` **inside** the index, so filtered-out chunks never come back.', focus: ['ag', 'acl', 'vec'], flows: [{ from: 'acl', to: 'ag', label: 'dev_17 → eng' }, { from: 'ag', to: 'vec', label: 'q + filter' }] },
              { title: 'Hybrid search', text: 'Dense vectors catch meaning (“renewal promises”); BM25 catches exact terms (“SKU-4471”, names). Results are merged with reciprocal rank fusion into the top 50.', focus: ['vec'], badges: [{ node: 'vec', text: 'dense + BM25 → 50', tone: 'info' }] },
              { title: 'Rerank to the best 8', text: 'A self-hosted cross-encoder scores each of the 50 against the exact question; the top 8 go into the prompt with citations. Fewer, better chunks also cut input tokens.', focus: ['vec', 'rr', 'ag'], flows: [{ from: 'vec', to: 'rr', label: '50' }, { from: 'rr', to: 'ag', label: 'top 8', color: 'green' }] },
              { title: 'The leak that didn’t happen', text: 'The HR salary sheet is the closest semantic match for a question about “compensation bands”, but `dev_17` is not in `hr`. It is never returned. An automated isolation test runs these cross-permission queries every hour.', focus: ['vec', 'ag'], badges: [{ node: 'vec', text: 'hr doc filtered', tone: 'good' }, { node: 'ag', text: 'no leak', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'tenant-pinned, ACL-filtered hybrid query', code: `
def retrieve(tenant_id: str, user_id: str, question: str, k: int = 8):
    groups = acl.groups_for(tenant_id, user_id)              # e.g. ["eng", "all-staff"]
    hits = index.hybrid_search(
        namespace=tenant_id,                                  # hard isolation: other tenants never scanned
        query_text=question,                                  # BM25 side
        query_vector=embed(question),                         # dense side
        filter={"acl_groups": {"$in": groups}},               # filter INSIDE the search, not after
        top_k=50,
        fusion="rrf")
    return reranker.rerank(question, hits)[:k]` },
        {
          type: 'compare',
          items: [
            { title: 'Index per tenant', points: ['Strongest isolation, easy delete-tenant', 'Many small indexes to manage', 'Best for large or regulated tenants'] },
            { title: 'Shared index + tenant partition key', points: ['Efficient for many small tenants', 'Isolation depends on always applying the filter', 'Enforce the filter in one data-access layer'] },
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Never filter permissions **after** retrieving top-k: if 9 of the top 10 are forbidden, the user gets 1 chunk and a bad answer, and the forbidden text may already sit in a log or cache. Filter inside the index query.' },
      ],
    },
    {
      title: 'Deep dive: reliability & scale',
      subtopics: ['Multi-region cells & data residency', 'Provider fallbacks & circuit breakers', 'Per-tenant quotas & bulkheads', 'Graceful degradation', 'Sharding state by tenant'],
      blocks: [
        { type: 'p', text: 'This platform has an unusual dependency: its most important component (the model) is often **someone else’s API**, with rate limits, regional outages and slow-downs you cannot fix. So the reliability design starts at the AI gateway: **circuit breakers** per provider and model, **fallback chains** to a second provider and to self-hosted models (each prompt evaluated against every model in its chain), **timeouts** tuned per call type, and **hedged requests** for latency-critical calls.' },
        { type: 'p', text: 'Around it sit the classic patterns. Deploy in **regional cells** (EU, US), each a full copy of the stack, with each tenant homed in one region for **data residency**; a global load balancer routes users to their home cell, and cross-region replicas allow failover where regulation permits. **Shard** Postgres and vector indexes by tenant. Use **bulkheads**: per-tenant quotas and separate pools for chat and background work, so one tenant or one workload cannot sink the rest. And plan **graceful degradation**: under stress, turn off expensive features before turning away users.' },
        {
          type: 'iso',
          scene: {
            title: 'Quotas, a provider outage, a fallback, and a regional failover',
            caption: 'Isolate tenants, break circuits, fall back, fail over, degrade gracefully.',
            zones: [
              { id: 'za', x: 1.6, y: 0.2, w: 2, d: 2.4, label: 'region A (home)', color: 'blue' },
              { id: 'zb', x: 1.6, y: 3.4, w: 2, d: 2.4, label: 'region B', color: 'purple' },
            ],
            nodes: [
              { id: 'lb', kind: 'lb', x: -0.2, y: 3, label: 'Global LB', sub: 'latency + health', desc: 'DNS / anycast load balancer: routes users to their tenant’s home region, fails over on health-check failure.' },
              { id: 'ga', kind: 'gateway', x: 2.6, y: 1.4, label: 'AI gateway A', desc: 'Region A’s gateway with per-tenant token buckets, circuit breakers and fallback chains.' },
              { id: 'gb', kind: 'gateway', x: 2.6, y: 4.6, label: 'AI gateway B', desc: 'Region B’s gateway: identical config, its own quotas and breakers.' },
              { id: 'p1', kind: 'llm', x: 6, y: -0.2, label: 'Provider 1', sub: 'primary model', desc: 'Main frontier-model provider.' },
              { id: 'p2', kind: 'llm', x: 6, y: 2.4, label: 'Provider 2', sub: 'fallback model', color: 'teal', desc: 'A different provider and model family. Prompts are evaluated against it too, so falling back is a tested path.' },
              { id: 'own', kind: 'gpu', x: 6, y: 5, label: 'Self-hosted pool', sub: 'small models', desc: 'Our own GPUs running small open models for triage, classification and degraded-mode answers.' },
            ],
            edges: [{ from: 'lb', to: 'ga' }, { from: 'lb', to: 'gb' }, { from: 'ga', to: 'p1' }, { from: 'ga', to: 'p2' }, { from: 'gb', to: 'p1' }, { from: 'gb', to: 'p2' }, { from: 'gb', to: 'own' }],
            steps: [
              { title: 'Normal operation', text: 'Users reach their home region. Gateway A routes chat to Provider 1 and enforces each tenant’s token-per-minute bucket in regional Redis.', focus: ['lb', 'ga', 'p1'], flows: [{ from: 'lb', to: 'ga' }, { from: 'ga', to: 'p1', label: 'chat' }], badges: [{ node: 'p1', text: 'healthy', tone: 'good' }] },
              { title: 'Bulkhead: one tenant bursts', text: 'Tenant X starts a script that sends 5× its quota. Its bucket empties and it gets `429 Retry-After`; every other tenant is unaffected and Provider 1 never sees the surge.', focus: ['ga'], badges: [{ node: 'ga', text: 'tenant X: 429', tone: 'warn' }] },
              { title: 'Provider degrades, breaker opens', text: 'Provider 1’s error rate hits 30% and p95 latency 20 s. After the failure threshold within a 30-second window, gateway A’s circuit breaker for Provider 1 **opens**: calls stop going there instead of piling up timeouts.', focus: ['ga', 'p1'], down: ['p1'], flows: [{ from: 'ga', to: 'p1', label: 'errors', color: 'red' }], badges: [{ node: 'ga', text: 'breaker OPEN', tone: 'bad' }] },
              { title: 'Tested fallback', text: 'Traffic flows to Provider 2’s model using the prompt variant evaluated for it. Answers are slightly different but within eval thresholds. Every few seconds a probe tries Provider 1 (half-open) to see if it has recovered.', focus: ['ga', 'p2'], flows: [{ from: 'ga', to: 'p2', label: 'fallback', color: 'green' }], badges: [{ node: 'p2', text: 'serving', tone: 'good' }] },
              { title: 'Region A fails', text: 'A cloud incident takes out region A. Health checks fail and the global LB sends region A’s users to region B (for tenants whose residency rules allow it). Region B scales out; conversation data comes from the cross-region replica.', focus: ['lb', 'ga', 'gb'], down: ['ga'], flows: [{ from: 'lb', to: 'gb', label: 'all traffic', color: 'orange' }], badges: [{ node: 'gb', text: 'scaling 2×', tone: 'warn' }] },
              { title: 'Degrade gracefully', text: 'Region B is now short on capacity. It pauses “deep research” tasks (queued, not dropped), serves triage and simple FAQs from the self-hosted small model, and keeps core chat within SLO.', focus: ['gb', 'own', 'p2'], flows: [{ from: 'gb', to: 'own', label: 'simple queries' }, { from: 'gb', to: 'p2', label: 'core chat' }], badges: [{ node: 'gb', text: 'degraded mode', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'AI gateway route with breaker, fallbacks and quotas (illustrative config)', code: `
routes:
  - name: chat-default
    match: { feature: chat }
    timeout: { ttft: 5s, total: 60s }
    chain:                                   # tried in order; each prompt variant passed evals
      - { provider: provider-1, model: frontier-large, prompt_variant: v15 }
      - { provider: provider-2, model: frontier-alt,   prompt_variant: v15-alt }
      - { provider: self-hosted, model: small-8b,      prompt_variant: v15-small, degraded: true }
    circuit_breaker: { error_rate: 0.25, min_requests: 50, window: 30s, open_for: 60s }
    retries: { on: [429, 500, 503, 529], max: 2, backoff: exponential_jitter }
quotas:
  per_tenant: { tokens_per_minute: plan.tpm, concurrent_requests: plan.concurrency }
  lanes: { interactive: 70%, background: 30% }   # bulkhead between workloads` },
        {
          type: 'table',
          head: ['Failure', 'Detection', 'Response'],
          rows: [
            ['One tenant floods the system', 'Quota counters', '429 for that tenant only (bulkhead)'],
            ['Provider errors / slowness', 'Error rate, latency per provider', 'Circuit breaker → tested fallback model'],
            ['Provider rate limit reached', '429s from provider', 'Shift background lane to batch API, prioritise chat'],
            ['Region down', 'Health checks', 'Global LB failover; replicas; respect residency'],
            ['GPU pool saturated', 'Requests waiting, KV usage', 'Scale out, shed background work, degrade features'],
            ['Bad prompt or model release', 'SLO burn, eval-in-prod scores', 'Automatic rollback (next topic)'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'A fallback you have never evaluated is not a fallback; it is a second incident. Run your eval suite against every model in every fallback chain, on every prompt change.' },
      ],
    },
    {
      title: 'Deploying & operating it',
      subtopics: ['Kubernetes layout: CPU and GPU node pools', 'GitOps for code, prompts & model versions', 'Progressive delivery with SLO-based analysis', 'SLOs & dashboards', 'On-call runbooks for AI incidents'],
      blocks: [
        { type: 'p', text: 'Operationally the platform is a normal cloud-native system with two twists. First, the cluster has **separate node pools**: cheap CPU nodes for gateways, chat, runtime and workers; scarce, expensive GPU nodes (tainted so only model servers land there) for self-hosted models, scaled on queue depth (chapter 7). Second, **prompts, model versions, adapters, tool policies and eval thresholds are deployable artifacts** just like container images, so they go through the same Git, CI and rollout process.' },
        { type: 'p', text: '**GitOps** (Argo CD or Flux) keeps every cluster in sync with Git. CI runs unit tests, builds images, runs security scans and the **eval gate** (chapter 9), then updates manifests. **Progressive delivery** (Argo Rollouts or Flagger) shifts traffic gradually and runs automated **analysis** against SLO metrics. On-call uses **runbooks** for AI-specific incidents: provider outage, cost spike, prompt regression, injection attempt, GPU capacity crunch.' },
        {
          type: 'iso',
          scene: {
            title: 'GitOps for code, prompts and models, with an SLO-driven rollback',
            caption: 'One pipeline for everything that changes behaviour; metrics decide whether it stays.',
            zones: [
              { id: 'zk', x: 6.6, y: 0.4, w: 2.4, d: 5.2, label: 'Kubernetes cluster', color: 'blue' },
            ],
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 1.6, label: 'Engineer', desc: 'Changes the agent runtime and bumps the support prompt to v16 in the same PR.' },
              { id: 'git', kind: 'code', x: 2.6, y: 1.6, label: 'Git repo', sub: 'code + prompts', desc: 'Application code, Helm charts, prompt files, pinned model and adapter versions, tool policies, eval thresholds.' },
              { id: 'ci', kind: 'pipeline', x: 5.2, y: 1.6, label: 'CI', sub: 'tests + eval gate', desc: 'Unit tests, image build and scan, golden-set evals for every affected agent, then a commit that bumps versions in the deploy manifests.' },
              { id: 'argo', kind: 'k8s', x: 5.2, y: 4.4, label: 'Argo CD', sub: '+ Rollouts', desc: 'Syncs the cluster to Git and runs canary rollouts with automated analysis.' },
              { id: 'gpu', kind: 'gpu', x: 7.8, y: 1.6, label: 'GPU pool', sub: 'model servers', desc: 'Tainted GPU node pool for vLLM deployments; scaled by KEDA on waiting requests.' },
              { id: 'cpu', kind: 'server', x: 7.8, y: 4.4, label: 'CPU pool', sub: 'runtime, gateways', desc: 'Agent runtime, gateways, chat service and workers on cheaper general-purpose nodes.' },
              { id: 'mon', kind: 'monitor', x: 10.4, y: 3.6, label: 'SLO monitor', desc: 'TTFT / error-rate SLOs, cost per task, online judge scores on sampled traffic; feeds rollout analysis and paging.' },
            ],
            edges: [{ from: 'dev', to: 'git' }, { from: 'git', to: 'ci' }, { from: 'ci', to: 'git', dashed: true }, { from: 'git', to: 'argo', dashed: true }, { from: 'argo', to: 'cpu' }, { from: 'argo', to: 'gpu' }, { from: 'cpu', to: 'mon' }, { from: 'gpu', to: 'mon' }],
            steps: [
              { title: 'Everything is a PR', text: 'One PR changes runtime code and bumps `support-prompt` to v16. Model and adapter versions are pinned in the same repo, so “what is running?” always has one answer.', focus: ['dev', 'git'], flows: [{ from: 'dev', to: 'git', label: 'PR' }] },
              { title: 'CI with an eval gate', text: 'CI runs unit tests, builds and scans the image, and runs the golden set for the support agent against v16 on the primary **and** fallback models. All green: CI commits the new image tag and prompt version to the deploy manifests.', focus: ['git', 'ci'], flows: [{ from: 'git', to: 'ci', label: 'build + evals' }, { from: 'ci', to: 'git', label: 'bump versions', color: 'green' }], badges: [{ node: 'ci', text: 'evals ✓', tone: 'good' }] },
              { title: 'GitOps sync', text: 'Argo CD sees the manifest change and starts a canary: 10% of runtime pods (and prompt traffic) on the new version. GPU servers are untouched because no model version changed.', focus: ['git', 'argo', 'cpu'], flows: [{ from: 'git', to: 'argo', label: 'sync' }, { from: 'argo', to: 'cpu', label: 'canary 10%' }], badges: [{ node: 'cpu', text: 'v16 @ 10%', tone: 'info' }] },
              { title: 'Automated analysis', text: 'For 30 minutes the rollout compares canary vs stable: error rate, TTFT p95, cost per task and an online LLM-judge score on 2% of sampled conversations.', focus: ['cpu', 'gpu', 'mon', 'argo'], flows: [{ from: 'cpu', to: 'mon', label: 'metrics' }, { from: 'mon', to: 'argo', label: 'analysis' }] },
              { title: 'SLO says no: roll back', text: 'Cost per task is up 35%: the new runtime retries a tool too eagerly and doubles model calls. Analysis fails and Argo Rollouts aborts the canary automatically; on-call gets a ticket, not a page.', focus: ['mon', 'argo', 'cpu'], flows: [{ from: 'argo', to: 'cpu', label: 'abort → stable', color: 'orange' }], badges: [{ node: 'mon', text: 'cost/task +35%', tone: 'bad' }, { node: 'argo', text: 'rolled back', tone: 'good' }] },
              { title: 'Runbooks and learning', text: 'The postmortem adds a cost-per-task assertion to the eval suite and links the runbook “cost spike after deploy”. Other runbooks cover provider outages, GPU capacity crunches and suspected prompt injection.', focus: ['mon', 'git'], badges: [{ node: 'git', text: '+ eval, + runbook', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'Argo Rollouts: canary with SLO + cost analysis', code: `
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata: { name: agent-runtime }
spec:
  strategy:
    canary:
      steps:
        - setWeight: 10
        - analysis: { templates: [{ templateName: ai-slo-check }] }   # 30 min of checks
        - setWeight: 50
        - analysis: { templates: [{ templateName: ai-slo-check }] }
---
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata: { name: ai-slo-check }
spec:
  metrics:
    - name: cost-per-task
      interval: 5m
      count: 6
      successCondition: result[0] <= 1.10      # canary at most 10% more expensive than stable
      provider:
        prometheus:
          address: http://prometheus:9090
          query: |
            (sum(rate(llm_cost_usd_total{version="canary"}[10m])) / sum(rate(tasks_total{version="canary"}[10m])))
            / (sum(rate(llm_cost_usd_total{version="stable"}[10m])) / sum(rate(tasks_total{version="stable"}[10m])))` },
        {
          type: 'table',
          head: ['SLO', 'Target', 'Alert'],
          rows: [
            ['Chat TTFT', '99% < 1.5 s (28 d)', 'Multi-window burn rate'],
            ['Chat availability', '99.9% non-error responses', 'Burn rate; provider breaker state'],
            ['Long task completion', '95% within 15 min', 'Age of oldest queued task'],
            ['Permission sync freshness', '99% of ACL changes indexed < 5 min', 'Lag of change-event consumer'],
            ['Cost per task', 'Within ±15% of weekly baseline', 'Anomaly alert to owning team'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'Write runbooks for the AI-specific incidents before launch: “primary provider down”, “cost per task doubled”, “answers suddenly worse”, “suspected prompt injection”, “GPU pool cannot scale”. Each one names the dashboard, the first three checks and the safe mitigation switch.' },
      ],
    },
    {
      title: 'Mini case: AI customer-support agent',
      subtopics: ['Requirements & constraints', 'Design: triage, retrieval, actions, hand-off', 'Safety: refunds & account changes', 'Metrics: resolution rate, CSAT, cost per ticket', 'What changes at 10× scale'],
      blocks: [
        { type: 'p', text: 'A focused second case shows how the same building blocks fit a narrower product. **Requirements:** answer customers 24/7 in chat and email; resolve common issues (order status, returns, refunds up to a limit, address changes) end to end; hand off to humans with full context when needed; never promise what policy does not allow; keep **cost per ticket** far below a human-handled ticket. **Constraints:** PII everywhere, money involved, angry customers, and a support team that must trust the system.' },
        { type: 'p', text: '**Design:** a cheap **triage** model classifies intent, risk, language and sentiment in ~100 ms and picks the path. Simple FAQs are answered from the help-centre **knowledge base** with citations. Account actions go through the **agent** with read tools, plus write tools gated by the **policy engine** and **idempotency keys**. Anything high-risk, ambiguous, or explicitly requested goes to a **human queue** with a summary and a proposed action, so the human starts at step 5, not step 1.' },
        {
          type: 'iso',
          scene: {
            title: 'Support agent: triage, answer, act, and hand off with context',
            caption: 'Automate the routine, gate the risky, and make human hand-offs better than before.',
            nodes: [
              { id: 'c', kind: 'user', x: 0, y: 1.6, label: 'Customer', desc: '“I was charged twice for order 1182. Please refund one!!”' },
              { id: 'w', kind: 'browser', x: 2.6, y: 1.6, label: 'Support widget', desc: 'Chat widget and email ingestion; both feed the same pipeline.' },
              { id: 'tri', kind: 'llm', x: 5.2, y: 1.6, label: 'Triage model', sub: 'intent + risk', color: 'teal', desc: 'Small, self-hosted classifier: intent (billing/refund), risk (medium), language, sentiment (angry). ~100 ms, fractions of a cent.' },
              { id: 'ag', kind: 'agent', x: 7.8, y: 1.6, label: 'Support agent', desc: 'Frontier-model agent with read tools (orders, payments) and gated write tools (refund, address change).' },
              { id: 'kb', kind: 'vector', x: 7.8, y: 4.4, label: 'Help-centre KB', desc: 'Policies and how-to articles, kept fresh through change events; answers cite them.' },
              { id: 'ord', kind: 'tool', x: 10.2, y: 0.4, label: 'Orders & refunds', desc: 'Order lookup (read) and refund creation (write, idempotent by `order_id + charge_id`).' },
              { id: 'hq', kind: 'queue', x: 5.2, y: 4.4, label: 'Human queue', sub: 'with summary', desc: 'Escalations with an AI-written summary, the transcript, customer history and a proposed action.' },
              { id: 'h', kind: 'user', x: 2.6, y: 4.4, label: 'Human agent', desc: 'Reviews escalations, approves proposed actions in one click, or takes over the chat.' },
            ],
            edges: [{ from: 'c', to: 'w' }, { from: 'w', to: 'tri' }, { from: 'tri', to: 'ag' }, { from: 'ag', to: 'kb' }, { from: 'ag', to: 'ord' }, { from: 'ag', to: 'hq' }, { from: 'hq', to: 'h' }],
            steps: [
              { title: 'Triage in 100 ms', text: 'The message is classified: intent `billing.duplicate_charge`, risk medium, sentiment angry, language English. That routes it to the agent path with a priority bump, not the FAQ path.', focus: ['c', 'w', 'tri'], flows: [{ from: 'c', to: 'w', label: 'message' }, { from: 'w', to: 'tri' }], badges: [{ node: 'tri', text: 'refund · angry', tone: 'info' }] },
              { title: 'Ground in policy', text: 'The agent retrieves the duplicate-charge policy (“refund duplicates immediately, any amount up to the order total”) and will cite it in the reply.', focus: ['tri', 'ag', 'kb'], flows: [{ from: 'tri', to: 'ag' }, { from: 'ag', to: 'kb', label: 'policy?' }, { from: 'kb', to: 'ag', label: 'duplicate-charge §2' }] },
              { title: 'Verify, then act safely', text: '`get_order(1182)` confirms two identical $42 charges. The refund is within the auto-approve limit, so policy allows it. The idempotency key `1182:ch_2` guarantees a retry can never refund twice.', focus: ['ag', 'ord'], flows: [{ from: 'ag', to: 'ord', label: 'get_order' }, { from: 'ag', to: 'ord', label: 'refund $42', color: 'green' }], badges: [{ node: 'ord', text: 'refunded once', tone: 'good' }] },
              { title: 'Hand-off when it should', text: 'A different customer wants a $900 refund for a “damaged” item and threatens a chargeback. Over the limit and high risk: the agent escalates with a summary, evidence and a proposed action.', focus: ['ag', 'hq', 'h'], flows: [{ from: 'ag', to: 'hq', label: 'escalate + summary', color: 'orange' }, { from: 'hq', to: 'h' }], badges: [{ node: 'hq', text: 'context included', tone: 'good' }] },
              { title: 'Humans in one click', text: 'The human agent reads the 5-line summary, checks the photos, and approves the proposed partial refund. Handling time drops from 9 minutes to 2. Their decision is logged as feedback for evals.', focus: ['h', 'hq'], flows: [{ from: 'h', to: 'hq', label: 'approve', color: 'green' }], badges: [{ node: 'h', text: '2 min vs 9', tone: 'good' }] },
              { title: 'Metrics and 10× scale', text: 'Weekly: 62% resolved without a human, CSAT 4.4/5, $0.06 per AI ticket vs ~$4 human. For Black Friday (10×): pre-scale, cache top FAQ answers, move post-chat summaries to batch, and queue (never drop) escalations.', focus: ['tri', 'ag', 'hq'], badges: [{ node: 'ag', text: '62% auto-resolved', tone: 'good' }, { node: 'hq', text: 'peak-ready', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'the support agent as configuration', code: `
agent: customer-support
model_chain: [frontier-large, frontier-alt]          # evaluated fallback
prompt: support-v16
tools:
  - orders.get            # read
  - payments.list         # read
  - refunds.create:       { auto_approve_max: 100, idempotency: "order_id:charge_id" }
  - address.update:       { requires: verified_email }
budgets: { max_steps: 10, max_tokens: 60000, max_seconds: 90 }
handoff:
  when: [user_requests_human, risk: high, refund_over_limit, two_failed_attempts, legal_threat]
  include: [summary, transcript, customer_history, proposed_action]
metrics: [resolution_rate, csat, cost_per_ticket, escalation_rate, time_to_resolution]` },
        {
          type: 'table',
          head: ['At 10× scale…', 'Change'],
          rows: [
            ['Chat volume spikes (sales events)', 'Pre-scale on forecast; cached FAQ answers; triage sends simple questions to a small model'],
            ['Provider rate limits', 'Reserved throughput or second provider; background summaries to batch APIs'],
            ['Human queue overflows', 'Priority by risk and customer value; honest wait-time estimates; callbacks instead of holding'],
            ['Cost grows linearly', 'Prompt caching, shorter retrieved context, distil common flows to a fine-tuned small model'],
            ['More languages and channels', 'Language-aware triage, per-language eval sets, same core agent'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'The success metric of a support agent is not “messages answered”, it is **issues resolved correctly at an acceptable cost**, with humans spending their time only where judgement is needed.' },
      ],
    },
  ],
  sde: [
    'Start every AI design doc with requirements and a back-of-envelope: tasks/day → LLM calls/s → tokens/day → $/month and GPUs, plus vector and trace storage.',
    'Draw both the interactive and the async path, and annotate each hop with timeout, retry policy, idempotency key and tenant-isolation mechanism.',
    'Run agent loops as checkpointed, durable workflows on stateless pods, with step/token/time budgets, loop detection and approval pauses.',
    'Enforce tenant isolation and document permissions inside the retrieval query, and treat permission changes as high-priority events with a freshness SLO.',
    'Put circuit breakers, evaluated fallback chains, per-tenant quotas and workload bulkheads in the AI gateway; plan regional cells around data residency.',
    'Ship prompts, model versions, policies and eval thresholds through the same GitOps pipeline as code, with canary analysis on SLOs and cost per task.',
    'Write AI-specific runbooks (provider outage, cost spike, quality regression, prompt injection, GPU crunch) before launch.',
    'For narrow products like a support agent, measure resolution rate, CSAT and cost per ticket, and design hand-offs that give humans full context.',
  ],
  project: 'Write a 6–10 page design doc for an AI agent platform (or a support agent) using this chapter’s structure: requirements, back-of-envelope, HLD with both paths, three deep dives, SLOs and runbooks. Then build a thin vertical slice: a chat endpoint with streaming, one durable agent loop with two tools behind a policy check, tenant-filtered retrieval, an AI gateway with a fallback model, OpenTelemetry traces and a cost-per-task metric.',
  tools: 'Kubernetes, Argo CD / Argo Rollouts, KEDA, Temporal, Kafka / SQS, Postgres, Redis, a vector DB (pgvector, Qdrant, Weaviate, Milvus), an AI gateway (LiteLLM, Envoy AI Gateway, Kong / cloud AI gateways), vLLM, OPA, MCP servers, OpenTelemetry, Prometheus / Grafana, Langfuse',
};

export default chapter;
