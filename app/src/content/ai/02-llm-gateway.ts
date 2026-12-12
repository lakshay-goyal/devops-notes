import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'llm-gateway',
  track: 'ai',
  order: 2,
  title: 'LLM gateway, routing & caching',
  why: 'One choke point for every model call is where you control cost, reliability and vendor lock-in.',
  level: 'Advanced',
  duration: '1 week',
  tldr:
    'A **model gateway** (often called an LLM gateway or AI gateway) is a reverse proxy that every model call in your company goes through. It gives all services one API, holds the provider keys, routes each request to the right model, falls back when a provider is down, enforces **token**-based quotas per tenant, caches answers, and records exactly what every call cost. Nearly every feature is a classic pattern (API gateway, load balancer, rate limiter, cache, circuit breaker) adapted to a world where the unit of work is a token, not a request.',
  analogy:
    'A company travel desk. Employees do not each hold contracts with ten airlines; they ask the travel desk. The desk knows which airline is cheapest for which route, rebooks you on another airline when a flight is cancelled, enforces each department’s travel budget, and sends finance one clean monthly report.',
  topics: [
    {
      title: 'The model gateway pattern',
      subtopics: ['Why a model gateway', 'One API in front of many models', 'Keys, auth & usage accounting', 'A reverse proxy that speaks tokens'],
      blocks: [
        { type: 'p', text: 'The first AI feature in a company usually calls a provider SDK directly with an API key from an environment variable. By the fifth feature you have five copies of retry logic, keys scattered across services, no idea which team spent $40k last month, and a week of work to try a new model. **Why a model gateway**: it is the API gateway pattern from the System Design track, applied to model calls. Put one service in the middle and solve these problems once.' },
        {
          type: 'list',
          items: [
            '**One API in front of many models**: services send one request format (often the widely-copied OpenAI-style chat format) with a *model alias* such as `chat-default` or `summarise-cheap`. The gateway maps the alias to a real provider and model, and translates the request into that provider’s format.',
            '**Keys, auth & usage accounting**: provider keys live only in the gateway (loaded from a secret store). Services authenticate to the gateway with their own internal identity, so you always know *which service, team and tenant* made each call, and can bill and limit them.',
            '**A reverse proxy that speaks tokens**: like Nginx or Envoy, it forwards requests and streams responses. Unlike them, it understands the payload: it counts input and output tokens, knows prices, and can make decisions (route, cache, reject) based on token counts.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Before and after a model gateway',
            caption: 'The same API-gateway pattern as for microservices, with tokens as the unit of accounting.',
            nodes: [
              { id: 'sa', kind: 'server', x: 0, y: 0, label: 'Support bot', desc: 'A product service that needs a chat model.' },
              { id: 'sb', kind: 'server', x: 0, y: 2.5, label: 'Search svc', desc: 'Needs embeddings and a reranker.' },
              { id: 'sc', kind: 'server', x: 0, y: 5, label: 'Batch jobs', desc: 'Nightly summarisation of millions of records.' },
              { id: 'mg', kind: 'gateway', x: 5, y: 2.5, label: 'Model gateway', sub: 'one API', color: 'purple', appear: 1, desc: 'The single entry point for all model traffic. Stateless and horizontally scaled behind a load balancer, like any proxy.' },
              { id: 'vault', kind: 'lock', x: 5, y: 0, label: 'Key vault', sub: 'provider keys', appear: 3, desc: 'Secret store holding provider API keys. Only the gateway can read them; services never see them.' },
              { id: 'ledger', kind: 'db', x: 5, y: 5, label: 'Usage ledger', sub: 'tokens · $', appear: 4, desc: 'One row per call: service, team, tenant, model, input/output tokens, cost, latency. The source of truth for chargeback and budgets.' },
              { id: 'pa', kind: 'cloud', x: 7.5, y: 0, label: 'Provider A', desc: 'A hosted model API.' },
              { id: 'pb', kind: 'cloud', x: 7.5, y: 2.5, label: 'Provider B', desc: 'Another hosted model API with a different request format and different limits.' },
              { id: 'self', kind: 'gpu', x: 7.5, y: 5, label: 'Self-hosted', sub: 'vLLM', desc: 'Your own open-weight model fleet exposing an OpenAI-compatible endpoint.' },
            ],
            edges: [
              { from: 'sa', to: 'mg', appear: 1 }, { from: 'sb', to: 'mg', appear: 1 }, { from: 'sc', to: 'mg', appear: 1 },
              { from: 'mg', to: 'pa' }, { from: 'mg', to: 'pb' }, { from: 'mg', to: 'self' }, { from: 'mg', to: 'vault', dashed: true }, { from: 'mg', to: 'ledger', dashed: true },
            ],
            steps: [
              { title: 'Before: everyone for themselves', text: 'Each service embeds a provider SDK and an API key. Retry logic, logging and cost tracking are copy-pasted (or missing). Nobody can answer “what did we spend on AI yesterday, by team?”.', flows: [{ from: 'sa', to: 'pa', label: 'key #1', color: 'red' }, { from: 'sb', to: 'pb', label: 'key #2', color: 'red' }, { from: 'sc', to: 'pa', label: 'key #1', color: 'red' }], badges: [{ node: 'sc', text: 'key in env var', tone: 'bad' }] },
              { title: 'Insert one gateway', text: 'All services now call the model gateway instead. Swapping a provider, adding retries or adding a cache is done in one place.', focus: ['sa', 'sb', 'sc', 'mg'], flows: [{ from: 'sa', to: 'mg' }, { from: 'sb', to: 'mg' }, { from: 'sc', to: 'mg' }] },
              { title: 'One API, many backends', text: 'The support bot asks for `model: "chat-default"`. The gateway resolves the alias to a concrete model on Provider A and translates the request into Provider A’s format.', focus: ['sa', 'mg', 'pa'], flows: [{ from: 'sa', to: 'mg', label: 'chat-default' }, { from: 'mg', to: 'pa', label: 'translated' }], badges: [{ node: 'mg', text: 'alias → model', tone: 'info' }] },
              { title: 'Keys stay in the vault', text: 'The gateway loads provider keys from the vault and rotates them without touching any service. Services authenticate to the gateway with internal service tokens or mTLS.', focus: ['mg', 'vault'], flows: [{ from: 'vault', to: 'mg', label: 'keys', color: 'yellow' }], badges: [{ node: 'vault', text: 'rotated', tone: 'good' }] },
              { title: 'Every call is accounted', text: 'After each response the gateway writes tokens, cost and latency to the usage ledger, tagged with service, team and tenant.', focus: ['mg', 'ledger', 'sc'], flows: [{ from: 'sc', to: 'mg', label: 'batch' }, { from: 'mg', to: 'ledger', label: 'usage row' }], badges: [{ node: 'ledger', text: 'batch jobs: $812/day', tone: 'warn' }] },
              { title: 'Switch a backend with config', text: 'Batch summarisation is moved to the self-hosted model by changing one alias in the gateway config. No service is redeployed.', focus: ['sc', 'mg', 'self'], flows: [{ from: 'sc', to: 'mg', label: 'summarise-cheap' }, { from: 'mg', to: 'self', label: 'rerouted', color: 'green' }], badges: [{ node: 'self', text: 'cost -85%', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'gateway config: aliases decouple services from vendors', code: `
models:
  chat-default:                 # what services ask for
    primary:  { provider: provider-a, model: large-2026-06 }
    fallback: [{ provider: provider-b, model: large-compatible }]
  summarise-cheap:
    primary:  { provider: self-hosted, model: open-8b-instruct }
  embed-v3:
    primary:  { provider: provider-a, model: embedding-3 }   # never silently swap embeddings!
limits:
  default_tenant_tpm: 200000     # tokens per minute
` },
        { type: 'code', lang: 'python', title: 'services only change the base URL', code: `
from openai import OpenAI   # any OpenAI-compatible client works against most gateways

client = OpenAI(base_url="https://llm-gateway.internal/v1", api_key=SERVICE_TOKEN)
resp = client.chat.completions.create(
    model="chat-default",                       # an alias, not a vendor model
    messages=[{"role": "user", "content": "Hi"}],
    extra_headers={"x-tenant-id": "acme", "x-feature": "support-bot"},  # for quotas & billing
)` },
        { type: 'callout', tone: 'key', text: 'The gateway is on the critical path of every AI feature. Run it like any tier-0 proxy: stateless, several replicas across zones, behind a load balancer, with its own SLOs. Keep its hot path thin; push heavy work (usage writes) onto async queues.' },
      ],
    },
    {
      title: 'Model routing & fallbacks',
      subtopics: ['Routing by task, cost & latency', 'Cascades (cheap model first)', 'Fallback chains', 'Canary & A/B model rollouts'],
      blocks: [
        { type: 'p', text: 'Models differ by 10–100× in price and several × in speed. Sending every request to the biggest model is like shipping every letter by courier. **Routing by task, cost & latency** means choosing the cheapest model that is good enough for *this* request, using simple signals: which feature is calling, the tenant’s plan, prompt length, whether tools or images are involved, or a tiny classifier that labels the request “easy” or “hard”. This is the load balancer idea, but choosing by capability and price rather than by server load alone.' },
        { type: 'p', text: '**Cascades** try a cheap model first and escalate only when a check fails: the output is not valid JSON, a verifier rejects it, or the small model reports low confidence. **Fallback chains** are about availability: if the primary model errors or times out, try an equivalent model on another provider or region. **Canary & A/B rollouts** send a small slice of traffic to a new model and compare evals, latency, cost and user feedback before shifting more, exactly like a canary deploy of code.' },
        {
          type: 'iso',
          scene: {
            title: 'Routing, cascading, failing over and canarying',
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 2.5, label: 'App', desc: 'Calls the gateway with a feature name and an alias.' },
              { id: 'rt', kind: 'gateway', x: 2.5, y: 2.5, label: 'Router', sub: 'in the gateway', color: 'purple', desc: 'Routing logic inside the model gateway: rules plus a small classifier that predicts how hard the request is.' },
              { id: 'small', kind: 'llm', x: 5, y: 0, label: 'Small model', sub: 'cheap · fast', color: 'teal', desc: 'A small model: ~20× cheaper and faster. Handles the majority of easy requests well.' },
              { id: 'chk', kind: 'cpu', x: 5, y: 2.5, label: 'Checker', sub: 'schema · score', desc: 'Validates the small model’s output: JSON schema, a verifier model, or a confidence threshold. Fails → escalate.' },
              { id: 'large', kind: 'llm', x: 5, y: 5, label: 'Large model', sub: 'provider A', color: 'purple', desc: 'The strong, expensive model for hard requests.' },
              { id: 'backup', kind: 'llm', x: 7.5, y: 2.5, label: 'Large backup', sub: 'provider B', color: 'indigo', desc: 'An equivalent-tier model on a different provider, used when provider A is failing. Your evals must confirm it is good enough for each feature.' },
              { id: 'canary', kind: 'llm', x: 7.5, y: 5, label: 'Next model', sub: 'canary 5%', color: 'orange', appear: 4, desc: 'A new model version receiving a small slice of traffic while its metrics are compared with the current one.' },
            ],
            edges: [
              { from: 'app', to: 'rt' }, { from: 'rt', to: 'small' }, { from: 'small', to: 'chk' }, { from: 'rt', to: 'large' }, { from: 'rt', to: 'backup', dashed: true }, { from: 'rt', to: 'canary', dashed: true },
            ],
            steps: [
              { title: 'Route by task', text: '“What are your opening hours?” is classified as easy. The router sends it to the small model.', focus: ['app', 'rt', 'small'], flows: [{ from: 'app', to: 'rt', label: 'faq' }, { from: 'rt', to: 'small', label: 'easy' }], badges: [{ node: 'rt', text: 'easy (0.92)', tone: 'info' }] },
              { title: 'Cascade: check passes', text: 'The checker validates the answer. It passes, so the user gets it at a fraction of the cost.', focus: ['small', 'chk', 'rt'], flows: [{ from: 'small', to: 'chk', label: 'answer' }], badges: [{ node: 'chk', text: 'pass', tone: 'good' }, { node: 'small', text: '$0.0003', tone: 'good' }] },
              { title: 'Cascade: escalate', text: 'A tricky multi-step billing question: the small model’s JSON fails validation. The router re-asks the large model. You pay for both calls, so cascades only win if most requests stop at step one.', focus: ['chk', 'rt', 'large'], flows: [{ from: 'chk', to: 'rt', label: 'fail', color: 'red' }, { from: 'rt', to: 'large', label: 'escalate', color: 'orange' }], badges: [{ node: 'chk', text: 'invalid JSON', tone: 'bad' }] },
              { title: 'Fallback chain', text: 'Provider A starts returning 503s. The router moves down the chain to the backup model on provider B. Users see a slightly different style, not an error page.', focus: ['rt', 'large', 'backup'], down: ['large'], flows: [{ from: 'rt', to: 'backup', label: 'fallback', color: 'orange' }], badges: [{ node: 'large', text: '503', tone: 'bad' }, { node: 'backup', text: 'serving', tone: 'good' }] },
              { title: 'Canary a new model', text: 'A new model version gets 5% of traffic, chosen by a stable hash of the conversation id so each user sees consistent behaviour.', focus: ['rt', 'canary', 'large'], flows: [{ from: 'rt', to: 'large', label: '95%' }, { from: 'rt', to: 'canary', label: '5%', color: 'orange' }], badges: [{ node: 'canary', text: 'canary', tone: 'info' }] },
              { title: 'Compare, then promote or roll back', text: 'Online metrics (thumbs-down rate, escalations, latency, cost) and offline evals are compared per feature. Here refunds got worse, so the canary is set back to 0% with a config change.', focus: ['rt', 'canary'], badges: [{ node: 'canary', text: 'thumbs-down +40%', tone: 'bad' }, { node: 'rt', text: 'canary → 0%', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'cascade + fallback chain in a few lines', code: `
CHAIN = {"easy": ["small@self", "large@provA", "large@provB"],
         "hard": ["large@provA", "large@provB"]}

async def route(req):
    tier = "easy" if classify(req) < 0.5 else "hard"
    for target in CHAIN[tier]:
        if breaker[target].is_open():       # skip providers known to be failing
            continue
        try:
            out = await call(target, req, timeout=ttft_budget(target))
        except (Timeout, ProviderError):
            continue                       # availability fallback
        if passes_checks(out, req):        # cascade: good enough? stop here
            return out
    raise AllModelsFailed()` },
        { type: 'callout', tone: 'warn', text: 'A fallback model is only a fallback if your evals say it can do the job. Prompts tuned for one model often degrade on another (different tool-calling quirks, formatting, refusals). Keep a per-feature eval run for each model in the chain.' },
      ],
    },
    {
      title: 'Token-based rate limiting & quotas',
      subtopics: ['Why requests per second is not enough', 'Token buckets measured in tokens', 'Per-tenant quotas & budgets', 'Provider limits (RPM / TPM)', 'Priority & load shedding'],
      blocks: [
        { type: 'p', text: '**Why requests per second is not enough**: one request with a 150,000-token document costs as much GPU time and money as 300 small chat messages. A classic “100 requests/minute” limit lets one tenant with huge prompts eat the whole capacity. So AI rate limits are measured in **tokens**.' },
        { type: 'p', text: '**Token buckets measured in tokens** reuse the token-bucket algorithm from the Rate Limiting chapter: a bucket refills at N tokens per minute up to a capacity, and each request removes tokens. The twist is you do not know the true cost until the response finishes. So the gateway **reserves** an estimate up front (counted prompt tokens + `max_tokens`) and **reconciles** afterwards, refunding what was not used.' },
        {
          type: 'list',
          items: [
            '**Per-tenant quotas & budgets**: short-window limits (tokens per minute) protect capacity; long-window budgets (dollars per day or month) protect money. Enterprise tenants get bigger buckets; free tiers get small ones.',
            '**Provider limits (RPM / TPM)**: providers limit *your account* in requests per minute and tokens per minute. The gateway keeps a global bucket per provider and model so it slows down *before* the provider starts returning 429s.',
            '**Priority & load shedding**: when the global bucket runs low, interactive traffic keeps flowing and low-priority work (batch jobs, background enrichment) is pushed to a queue or rejected first. This is the load-shedding pattern: drop the least valuable work to keep the most valuable work fast.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Reserve, reconcile, reject, shed',
            caption: 'A token bucket per tenant plus one per provider, stored in Redis so every gateway replica sees the same numbers.',
            zones: [{ id: 'gwz', x: 1.5, y: -0.9, w: 4.8, d: 7.2, label: 'Gateway tier', color: 'purple' }],
            nodes: [
              { id: 'ta', kind: 'user', x: 0, y: 0, label: 'Tenant A', sub: 'free tier', desc: 'A free-tier customer with a 20k tokens/minute bucket.' },
              { id: 'tb', kind: 'user', x: 0, y: 5, label: 'Tenant B', sub: 'enterprise', desc: 'An enterprise customer with a 500k tokens/minute bucket and a monthly dollar budget.' },
              { id: 'mg', kind: 'gateway', x: 2.5, y: 2.5, label: 'Model gateway', color: 'purple', desc: 'Every replica runs the same limiter logic against the shared Redis buckets.' },
              { id: 'rd', kind: 'cache', x: 2.5, y: 0, label: 'Quota store', sub: 'Redis', desc: 'Holds token buckets per tenant and per provider. Updates are atomic Lua scripts so concurrent replicas cannot double-spend.' },
              { id: 'q', kind: 'queue', x: 5, y: 5, label: 'Deferred queue', sub: 'low priority', desc: 'Batch requests that were shed are parked here and replayed when the provider bucket refills.' },
              { id: 'prov', kind: 'cloud', x: 7.5, y: 2.5, label: 'Provider', sub: 'TPM 2M limit', desc: 'The upstream model API with an account-level tokens-per-minute limit.' },
            ],
            edges: [{ from: 'ta', to: 'mg' }, { from: 'tb', to: 'mg' }, { from: 'mg', to: 'rd' }, { from: 'mg', to: 'prov' }, { from: 'mg', to: 'q' }, { from: 'q', to: 'prov', dashed: true }],
            steps: [
              { title: 'Requests are not equal', text: 'Tenant A sends 5 requests with 30k-token PDFs. Tenant B sends 200 short chats. By request count A looks tiny; by tokens A is using far more.', focus: ['ta', 'tb', 'mg'], flows: [{ from: 'ta', to: 'mg', label: '30k tok' }, { from: 'tb', to: 'mg', label: '400 tok' }], badges: [{ node: 'ta', text: '5 req · 150k tok', tone: 'warn' }] },
              { title: 'Reserve an estimate', text: 'Before calling the model, the gateway counts prompt tokens, adds `max_tokens`, and atomically deducts that from the tenant’s bucket and the provider’s bucket.', focus: ['mg', 'rd'], flows: [{ from: 'mg', to: 'rd', label: 'reserve 1.2k' }], badges: [{ node: 'rd', text: 'B: 498k left', tone: 'good' }] },
              { title: 'Reconcile actual usage', text: 'The response used only 300 output tokens instead of the 800 reserved. The gateway refunds the difference and records the real cost.', focus: ['mg', 'rd', 'prov'], flows: [{ from: 'prov', to: 'mg', label: 'usage: 700', color: 'green' }, { from: 'mg', to: 'rd', label: 'refund 500', color: 'green' }] },
              { title: 'Tenant hits its quota', text: 'Tenant A’s bucket is empty. The gateway returns `429 Too Many Requests` with a `Retry-After` header **before** spending any money on a model call.', focus: ['ta', 'mg', 'rd'], flows: [{ from: 'mg', to: 'ta', label: '429 Retry-After: 40', color: 'red' }], badges: [{ node: 'rd', text: 'A: 0 left', tone: 'bad' }] },
              { title: 'Provider limit approaching', text: 'Overall usage reaches 90% of the provider’s TPM. Rather than let the provider start rejecting everyone, the gateway sheds low-priority batch calls into a queue.', focus: ['mg', 'q', 'prov'], flows: [{ from: 'mg', to: 'q', label: 'shed batch', color: 'orange' }, { from: 'tb', to: 'mg', label: 'chat' }, { from: 'mg', to: 'prov', label: 'interactive' }], badges: [{ node: 'prov', text: 'TPM 90%', tone: 'warn' }] },
              { title: 'Drain when capacity returns', text: 'When the minute rolls over and the bucket refills, deferred work is replayed at a controlled rate. Interactive users never noticed.', focus: ['q', 'prov'], flows: [{ from: 'q', to: 'prov', label: 'replay', color: 'green' }], badges: [{ node: 'q', text: 'draining', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'atomic token bucket in Redis (reserve step)', code: `
BUCKET = """
-- KEYS[1]=bucket  ARGV: capacity, refill_per_sec, now, cost
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local cap, rate, now, cost = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3]), tonumber(ARGV[4])
local tokens = math.min(cap, (tonumber(b[1]) or cap) + (now - (tonumber(b[2]) or now)) * rate)
if tokens < cost then return 0 end
redis.call('HSET', KEYS[1], 'tokens', tokens - cost, 'ts', now)
return 1
"""
reserve = redis.register_script(BUCKET)

estimate = count_tokens(messages) + req.max_tokens
ok = reserve(keys=[f"tpm:{tenant}"], args=[200_000, 200_000 / 60, time.time(), estimate])
if not ok:
    raise TooManyRequests(retry_after=30)
# after the response: refund (estimate - actual) with HINCRBYFLOAT` },
        {
          type: 'table',
          head: ['Limit', 'Window', 'Protects', 'Response when hit'],
          rows: [
            ['Tenant TPM / RPM', 'Seconds–minutes', 'Shared capacity, fairness', '`429` + `Retry-After`'],
            ['Tenant budget ($)', 'Day / month', 'Your margin', 'Block, downgrade to a cheaper model, or alert'],
            ['Concurrent streams', 'Instant', 'Connections, GPU slots', 'Queue or `429`'],
            ['Provider TPM / RPM', 'Minute', 'Avoid upstream 429 storms', 'Shed low priority, route to another provider'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Return useful headers (`x-ratelimit-remaining-tokens`, `retry-after`) so client teams can back off gracefully instead of hammering the gateway with retries.' },
      ],
    },
    {
      title: 'Caching LLM calls',
      subtopics: ['Exact-match response cache', 'Semantic cache', 'Provider prompt caching (prefix caching)', 'What not to cache'],
      blocks: [
        { type: 'p', text: 'Model calls are slow and expensive, so caching pays off even more than in normal web systems. There are three very different caches, and they answer different questions.' },
        {
          type: 'list',
          items: [
            '**Exact-match response cache**: hash the full request (model, parameters, messages) and store the response. This is the cache-aside pattern from the Caching chapter: look up first, call the model on a miss, then store. Great for repeated identical calls (the same product description, the same classification).',
            '**Semantic cache**: embed the user’s question and look for a *similar* previous question in a vector index; if similarity is above a threshold, return that answer. Catches “how do I reset my password” vs “password reset how?”. The risk is **false hits**: “cancel my order” and “don’t cancel my order” can look very similar.',
            '**Provider prompt caching (prefix caching)**: the model server keeps the internal attention state (the KV cache) for a prompt *prefix* it has recently seen. If your next request starts with the exact same tokens (system prompt, tool definitions, a long document), it skips recomputing them: lower TTFT and discounted input tokens. Some APIs do this automatically; others need explicit cache markers. Self-hosted servers like vLLM offer automatic prefix caching too.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Three caches in front of one model',
            caption: 'Exact and semantic caches skip the model entirely; prefix caching makes the model call itself cheaper.',
            zones: [{ id: 'pz', x: 6.4, y: 1.4, w: 2.2, d: 4.8, label: 'Model provider', color: 'purple' }],
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 2.5, label: 'App', desc: 'Sends chat requests through the gateway.' },
              { id: 'mg', kind: 'gateway', x: 2.5, y: 2.5, label: 'Model gateway', color: 'purple', desc: 'Checks caches before calling the model; writes to them after.' },
              { id: 'ex', kind: 'cache', x: 2.5, y: 0, label: 'Exact cache', sub: 'hash → answer', desc: 'Redis keyed by SHA-256 of (tenant, model, params, messages). Microseconds to check, zero false hits.' },
              { id: 'sem', kind: 'vector', x: 5, y: 0, label: 'Semantic cache', sub: 'similar Qs', desc: 'Vector index of past questions (scoped per tenant) with their answers. A hit needs similarity above a tuned threshold, e.g. 0.95.' },
              { id: 'llm', kind: 'llm', x: 7.5, y: 2.5, label: 'LLM', color: 'purple', desc: 'The model. Every miss costs real money and seconds.' },
              { id: 'kv', kind: 'cache', x: 7.5, y: 5, label: 'Prefix KV cache', sub: 'inside provider', color: 'orange', desc: 'The provider (or vLLM) keeps attention state for recently seen prompt prefixes, so identical leading tokens are not recomputed.' },
            ],
            edges: [{ from: 'app', to: 'mg' }, { from: 'mg', to: 'ex' }, { from: 'mg', to: 'sem' }, { from: 'mg', to: 'llm' }, { from: 'llm', to: 'kv' }],
            steps: [
              { title: 'Exact hit', text: 'A product page asks for the same “summarise this spec” request it asked an hour ago. The hash matches, the answer returns in 1 ms for $0.', focus: ['app', 'mg', 'ex'], flows: [{ from: 'app', to: 'mg', label: 'summarise #81' }, { from: 'mg', to: 'ex', label: 'GET sha256' }], badges: [{ node: 'ex', text: 'HIT · 1 ms', tone: 'good' }] },
              { title: 'Exact miss, try semantic', text: 'A user asks “how can I change my password?”. No exact match. The gateway embeds the question and searches the semantic cache.', focus: ['mg', 'ex', 'sem'], flows: [{ from: 'mg', to: 'ex', label: 'GET' }, { from: 'mg', to: 'sem', label: 'nearest' }], badges: [{ node: 'ex', text: 'MISS', tone: 'bad' }] },
              { title: 'Semantic hit', text: 'A stored question “how do I reset my password” scores 0.97, above the threshold. Its answer is returned. Cheap, but a wrong threshold would return answers to different questions.', focus: ['mg', 'sem'], flows: [{ from: 'sem', to: 'mg', label: 'answer', color: 'green' }], badges: [{ node: 'sem', text: 'HIT · sim 0.97', tone: 'good' }] },
              { title: 'Full miss: call and fill', text: 'A new question misses both caches. The gateway calls the model, then stores the answer in both caches (cache-aside).', focus: ['mg', 'llm', 'ex', 'sem'], flows: [{ from: 'mg', to: 'llm', label: 'prompt' }, { from: 'mg', to: 'ex', label: 'SET', color: 'green' }, { from: 'mg', to: 'sem', label: 'UPSERT', color: 'green' }] },
              { title: 'Prefix caching on the model side', text: 'Most prompts start with the same 9k tokens of system prompt and tool definitions. The provider finds that prefix in its KV cache and only processes the new 1k tokens: faster TTFT, cheaper input.', focus: ['llm', 'kv', 'mg'], flows: [{ from: 'mg', to: 'llm', label: '10k tok' }, { from: 'llm', to: 'kv', label: 'prefix lookup' }], badges: [{ node: 'kv', text: '9k cached', tone: 'good' }, { node: 'llm', text: 'TTFT -60%', tone: 'good' }] },
              { title: 'Prefix accidentally broken', text: 'Someone adds the current timestamp to the first line of the system prompt. Every prompt now differs from token one, so the prefix cache never hits and costs jump.', focus: ['llm', 'kv'], badges: [{ node: 'kv', text: '0% hit rate', tone: 'bad' }, { node: 'llm', text: 'cost +3x', tone: 'bad' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'semantic cache, scoped per tenant', code: `
THRESHOLD = 0.95   # tune on real traffic; too low = wrong answers

async def cached_chat(tenant, question, call_model):
    vec = await embed(question)
    hit = await sem_index.search(vec, k=1, filter={"tenant": tenant})  # never share across tenants
    if hit and hit.score >= THRESHOLD:
        return hit.answer
    answer = await call_model(question)
    await sem_index.upsert(vec, {"tenant": tenant, "answer": answer}, ttl_days=7)
    return answer` },
        { type: 'code', lang: 'python', title: 'prompt layout that keeps prefix caching working', code: `
messages = [
    {"role": "system", "content": STATIC_INSTRUCTIONS},   # 1. never changes
    {"role": "system", "content": TOOL_DOCS},             # 2. changes on deploy only
    *conversation_history,                                # 3. grows turn by turn (prefix still stable)
    {"role": "user", "content": f"(today is {today})\\n{question}"},  # 4. volatile bits LAST
]` },
        {
          type: 'compare',
          items: [
            { title: 'Exact cache', points: ['Zero false hits', 'Low hit rate for free-form chat', 'Best for deterministic, repeated calls'] },
            { title: 'Semantic cache', points: ['Higher hit rate on FAQ-style traffic', 'Risk of wrong answers on near-duplicates', 'Needs a threshold, TTLs and per-tenant scoping'] },
            { title: 'Prefix (prompt) cache', points: ['Still calls the model: answer is always fresh', 'Cuts TTFT and input cost for long shared prefixes', 'Only works if the prefix is byte-for-byte identical'] },
          ],
        },
        { type: 'callout', tone: 'warn', title: 'What not to cache', text: 'Do not response-cache: personalised answers (unless keyed by user), anything that depends on live data (order status), agent steps that cause side effects, or high-temperature creative output where variety is the point. **Always include the tenant in the cache key**: a shared cache that returns tenant A’s answer to tenant B is a data leak.' },
      ],
    },
    {
      title: 'Retries, timeouts & circuit breakers',
      subtopics: ['Timeouts for streaming calls (TTFT vs total)', 'Retries with backoff & jitter', 'Circuit breakers per provider', 'Hedged requests'],
      blocks: [
        { type: 'p', text: 'Model providers have bad days: overloaded errors, regional outages, latency spikes. The resilience patterns from the System Design track all apply, with a few twists because calls are long and streamed.' },
        {
          type: 'list',
          items: [
            '**Timeouts for streaming calls (TTFT vs total)**: a single “30 s timeout” is wrong for a stream that legitimately runs 90 s. Use three: a **TTFT timeout** (no first token in 10 s → give up), an **idle timeout** between tokens (no token for 20 s → stalled), and a generous **total** cap.',
            '**Retries with backoff & jitter**: retry only retryable errors (429, 5xx, connection reset, TTFT timeout), wait `base × 2^attempt` plus random jitter so thousands of clients don’t retry in sync, honour `Retry-After`, and cap attempts. Never retry after tokens have already been streamed to the user unless the UI can restart cleanly.',
            '**Circuit breakers per provider**: track failure rate per provider (or provider + model + region). Above a threshold the breaker **opens**: calls fail instantly and the router uses the fallback chain. After a cooldown it goes **half-open** and lets a few probes through; success closes it.',
            '**Hedged requests**: for short, latency-critical calls, if the first token hasn’t arrived by the p95 TTFT, send a duplicate to a second provider and use whichever answers first, cancelling the other. Lower tail latency, paid for with a few % extra tokens.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Provider outage: retry → circuit opens → fallback → recover',
            nodes: [
              { id: 'mon', kind: 'monitor', x: 0, y: 0, label: 'Alerts', sub: 'on-call', desc: 'Pages the on-call engineer when a breaker opens, and shows per-provider error rates.' },
              { id: 'app', kind: 'server', x: 0, y: 2.5, label: 'App', desc: 'Calls the gateway; unaware of which provider serves it.' },
              { id: 'cb', kind: 'cpu', x: 2.5, y: 0, label: 'Breaker', sub: 'per provider', desc: 'Sliding-window failure counter per provider. States: CLOSED (normal), OPEN (skip), HALF-OPEN (probe).' },
              { id: 'mg', kind: 'gateway', x: 2.5, y: 2.5, label: 'Model gateway', color: 'purple', desc: 'Applies timeouts, retries and breaker decisions to every model call.' },
              { id: 'pa', kind: 'llm', x: 5, y: 0, label: 'Provider A', sub: 'primary', color: 'purple', desc: 'Primary provider for this feature.' },
              { id: 'pb', kind: 'llm', x: 5, y: 5, label: 'Provider B', sub: 'fallback', color: 'indigo', desc: 'Secondary provider with an eval-approved equivalent model.' },
            ],
            edges: [{ from: 'app', to: 'mg' }, { from: 'mg', to: 'cb' }, { from: 'mg', to: 'pa' }, { from: 'mg', to: 'pb', dashed: true }, { from: 'cb', to: 'mon', dashed: true }],
            steps: [
              { title: 'Normal operation', text: 'Calls go to provider A with a 10 s TTFT timeout, 20 s idle timeout and 120 s total cap. Breaker is closed.', focus: ['app', 'mg', 'pa', 'cb'], flows: [{ from: 'app', to: 'mg' }, { from: 'mg', to: 'pa', label: 'stream' }, { from: 'pa', to: 'mg', label: 'tokens', color: 'green' }], badges: [{ node: 'cb', text: 'CLOSED', tone: 'good' }] },
              { title: 'Errors start: retry with backoff', text: 'Provider A returns `529 overloaded`. The gateway waits 400 ms + jitter and retries once. Some retries succeed; many don’t.', focus: ['mg', 'pa'], flows: [{ from: 'mg', to: 'pa', label: 'retry #1', color: 'orange' }], badges: [{ node: 'pa', text: '529', tone: 'bad' }, { node: 'mg', text: 'backoff 400ms', tone: 'warn' }] },
              { title: 'Breaker opens', text: 'Failure rate passes 50% over the last 30 s. The breaker opens and alerts on-call. Retrying a dead provider would only add latency and load.', focus: ['cb', 'pa', 'mon'], down: ['pa'], flows: [{ from: 'cb', to: 'mon', label: 'page', color: 'red' }], badges: [{ node: 'cb', text: 'OPEN', tone: 'bad' }] },
              { title: 'Fail fast to the fallback', text: 'New requests skip provider A instantly (no timeout wait) and go to provider B. Users see normal answers with ~0 added latency.', focus: ['app', 'mg', 'pb'], down: ['pa'], flows: [{ from: 'app', to: 'mg' }, { from: 'mg', to: 'pb', label: 'fallback', color: 'green' }], badges: [{ node: 'pb', text: 'serving 100%', tone: 'good' }] },
              { title: 'Half-open probe', text: 'After a 60 s cooldown, the breaker lets 5 real requests through to provider A. All succeed, so it closes and traffic shifts back gradually.', focus: ['cb', 'mg', 'pa'], flows: [{ from: 'mg', to: 'pa', label: 'probe ×5' }], badges: [{ node: 'cb', text: 'HALF-OPEN', tone: 'warn' }, { node: 'pa', text: 'ok', tone: 'good' }] },
              { title: 'Hedging the tail', text: 'For a latency-critical autocomplete call, no first token arrives within 800 ms (its p95). The gateway fires a hedge to provider B, uses the first stream to respond and cancels the other.', focus: ['mg', 'pa', 'pb'], flows: [{ from: 'mg', to: 'pa', label: 'slow…' }, { from: 'mg', to: 'pb', label: 'hedge', color: 'orange' }, { from: 'pb', to: 'mg', label: 'first!', color: 'green' }], badges: [{ node: 'cb', text: 'CLOSED', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'a minimal circuit breaker', code: `
class Breaker {
  private fails = 0; private total = 0; private openedAt = 0;
  constructor(private threshold = 0.5, private minCalls = 20, private coolMs = 60_000) {}

  state(): 'closed' | 'open' | 'half-open' {
    if (!this.openedAt) return 'closed';
    return Date.now() - this.openedAt > this.coolMs ? 'half-open' : 'open';
  }
  record(ok: boolean) {
    if (this.state() === 'half-open') {            // probe result decides
      if (ok) { this.openedAt = 0; this.fails = this.total = 0; } else this.openedAt = Date.now();
      return;
    }
    this.total++; if (!ok) this.fails++;
    if (this.total >= this.minCalls && this.fails / this.total >= this.threshold) this.openedAt = Date.now();
  }
}` },
        { type: 'callout', tone: 'warn', text: 'Retries multiply load. If 10 services each retry 3× and the gateway also retries 3×, one user click can become 30+ calls to an already-struggling provider. Retry in **one** layer (the gateway) and make every other layer pass errors through.' },
      ],
    },
    {
      title: 'Multi-provider & multi-tenant concerns',
      subtopics: ['Normalizing APIs & tool schemas', 'Data residency & zero-retention', 'Per-tenant keys & isolation', 'Cost attribution & chargeback', 'Observability at the gateway'],
      blocks: [
        { type: 'p', text: 'Once a gateway serves many providers and many customers, the hard problems are less about speed and more about **correctness and trust**: is this tenant’s data going where their contract says, is one tenant hurting another, and who pays for what?' },
        {
          type: 'list',
          items: [
            '**Normalizing APIs & tool schemas**: providers differ in message formats, how tool calls and tool results are represented, streaming event formats, stop reasons, token counting and error codes. The gateway translates to and from one internal format, and maps errors to a common set (rate-limited, overloaded, invalid request, content filtered).',
            '**Data residency & zero-retention**: some tenants require that prompts are processed only in a given region, or only by providers contractually bound not to store or train on them. The gateway enforces this as a routing *constraint*, never as a best-effort preference.',
            '**Per-tenant keys & isolation**: enterprise tenants may “bring your own key” (BYOK) so usage bills to their own provider account. Per-tenant concurrency limits act as **bulkheads** (from the Resilience chapter): one tenant’s spike cannot use up every connection.',
            '**Cost attribution & chargeback**: every call emits a usage event (tenant, feature, team, model, tokens, cost) onto a queue. A consumer aggregates them for invoices, internal chargeback and budget alerts. Keeping this off the hot path keeps the gateway fast.',
            '**Observability at the gateway**: the gateway sees every call, so it is the best place for per-provider error rates, p50/p95 TTFT, tokens per second, cache hit rates and spend, all labelled by tenant and feature.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Residency, BYOK, bulkheads and chargeback',
            zones: [
              { id: 'eu', x: 6.4, y: 0, w: 2.2, d: 2.2, label: 'EU region', color: 'blue' },
              { id: 'us', x: 6.4, y: 4.9, w: 2.2, d: 2.2, label: 'US region', color: 'orange' },
            ],
            nodes: [
              { id: 'teu', kind: 'user', x: 0, y: 1, label: 'EU tenant', sub: 'residency: EU', desc: 'A European customer whose contract requires EU-only processing with zero data retention.' },
              { id: 'vault', kind: 'lock', x: 0, y: 3.5, label: 'Key vault', sub: 'BYOK keys', desc: 'Stores your provider keys and tenant-supplied keys, encrypted, readable only by the gateway.' },
              { id: 'tus', kind: 'user', x: 0, y: 6, label: 'US tenant', sub: 'BYOK', desc: 'An enterprise customer that supplied its own provider key.' },
              { id: 'mg', kind: 'gateway', x: 2.5, y: 3.5, label: 'Model gateway', color: 'purple', desc: 'Applies per-tenant policy: allowed regions and providers, keys, limits, labels.' },
              { id: 'mon', kind: 'monitor', x: 5, y: 1, label: 'Gateway traces', desc: 'Per-tenant, per-provider dashboards: errors, TTFT, tokens/s, cache hits, spend.' },
              { id: 'eu', kind: 'llm', x: 7.5, y: 1, label: 'EU endpoint', sub: 'zero retention', color: 'blue', desc: 'A provider endpoint pinned to an EU region with a no-retention agreement.' },
              { id: 'q', kind: 'queue', x: 5, y: 6, label: 'Usage events', desc: 'Kafka/SQS topic of usage records, consumed asynchronously.' },
              { id: 'us', kind: 'llm', x: 7.5, y: 6, label: 'US endpoint', color: 'orange', desc: 'A provider endpoint in a US region.' },
              { id: 'bill', kind: 'db', x: 5, y: 8.5, label: 'Billing', sub: 'chargeback', desc: 'Aggregated usage per tenant and team for invoices, internal chargeback and budget alerts.' },
            ],
            edges: [
              { from: 'teu', to: 'mg' }, { from: 'tus', to: 'mg' }, { from: 'vault', to: 'mg', dashed: true }, { from: 'mg', to: 'eu' }, { from: 'mg', to: 'us' },
              { from: 'mg', to: 'q' }, { from: 'q', to: 'bill' }, { from: 'mg', to: 'mon', dashed: true },
            ],
            steps: [
              { title: 'One format in, many formats out', text: 'Both tenants send the gateway’s internal format, including tool definitions. The gateway translates messages, tool schemas and streaming events for whichever provider it picks.', focus: ['teu', 'tus', 'mg'], flows: [{ from: 'teu', to: 'mg', label: 'chat + tools' }, { from: 'tus', to: 'mg', label: 'chat + tools' }] },
              { title: 'Residency is a hard constraint', text: 'The EU tenant’s policy allows only EU, zero-retention endpoints. If that endpoint is down, the request fails over to *another EU endpoint* or errors; it never silently goes to the US.', focus: ['teu', 'mg', 'eu'], flows: [{ from: 'mg', to: 'eu', label: 'eu only', color: 'blue' }], badges: [{ node: 'eu', text: 'region: eu ✓', tone: 'good' }] },
              { title: 'Bring your own key', text: 'The US tenant’s requests use its own provider key from the vault. Its usage bills to its account and hits its own provider limits, not yours.', focus: ['tus', 'mg', 'vault', 'us'], flows: [{ from: 'vault', to: 'mg', label: 'tenant key', color: 'yellow' }, { from: 'mg', to: 'us', label: 'BYOK' }] },
              { title: 'Bulkhead a noisy neighbour', text: 'The US tenant launches a 5,000-request script. Its per-tenant concurrency limit (50 streams) caps it; the EU tenant’s latency is unchanged.', focus: ['tus', 'mg', 'teu'], flows: [{ from: 'tus', to: 'mg', label: '×5000', color: 'red' }, { from: 'teu', to: 'mg', label: 'chat', color: 'green' }], badges: [{ node: 'tus', text: 'capped at 50', tone: 'warn' }, { node: 'teu', text: 'p95 unchanged', tone: 'good' }] },
              { title: 'Usage events for chargeback', text: 'Each call emits an event to a queue. A consumer aggregates spend per tenant, feature and team, off the hot path.', focus: ['mg', 'q', 'bill'], flows: [{ from: 'mg', to: 'q', label: 'usage' }, { from: 'q', to: 'bill', label: 'aggregate' }], badges: [{ node: 'bill', text: 'acme: $1,204 MTD', tone: 'info' }] },
              { title: 'One place to observe', text: 'Gateway traces carry tenant, feature, provider and model labels, so “is provider B slow for EU tenants?” is a single dashboard query.', focus: ['mg', 'mon'], flows: [{ from: 'mg', to: 'mon', label: 'spans' }], badges: [{ node: 'mon', text: 'p95 TTFT 0.9s', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'json', title: 'one usage event per model call', code: `
{
  "ts": "2026-12-12T10:42:07Z",
  "tenant": "acme", "feature": "support-bot", "team": "cx",
  "alias": "chat-default", "provider": "provider-a", "model": "large-2026-06", "region": "eu",
  "input_tokens": 8120, "cached_input_tokens": 7400, "output_tokens": 412,
  "cost_usd": 0.0129, "ttft_ms": 640, "duration_ms": 7900,
  "cache": "miss", "fallback_used": false, "status": "ok"
}` },
        {
          type: 'table',
          head: ['Difference between providers', 'What the gateway normalises'],
          rows: [
            ['Message & tool-call format', 'One internal schema; translate both ways'],
            ['Streaming event format', 'One event stream (text delta, tool-call delta, done, usage)'],
            ['Error codes', 'Common classes: rate_limited, overloaded, invalid, filtered'],
            ['Token counting', 'Use the provider’s reported usage for billing, not your estimate'],
            ['Features (vision, JSON mode, caching)', 'Capability flags per model; route only to capable models'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'When adding a new feature that calls a model, the first questions in review are: which alias, which tenant and feature labels, what token limits, is it cacheable, and does any tenant have residency constraints? If the gateway handles these, the feature code stays tiny.' },
      ],
    },
  ],
  sde: [
    'Never call a provider SDK directly from product code; call the internal model gateway with an alias plus tenant and feature headers.',
    'When a feature’s AI bill spikes, query the usage ledger by feature, model and tenant before guessing; it is usually one tenant, one prompt change, or a broken prefix cache.',
    'Design prompts cache-first: static instructions and tool definitions first, volatile data (timestamps, user input) last.',
    'Put token-based limits and budgets on every new tenant tier at launch; adding them after a runaway tenant is a painful incident.',
    'Configure three timeouts for streaming calls (TTFT, idle, total) and retry in exactly one layer.',
    'Keep a per-feature eval run for every model in a fallback chain; re-run it when a provider announces a model update.',
    'In on-call, check the gateway’s breaker states and per-provider error rates first when “the AI is broken”.',
  ],
  project: 'Build a small model gateway (or configure an open-source one) in front of two providers: model aliases, per-tenant token buckets in Redis, an exact + semantic cache, per-provider circuit breakers with a fallback chain, and a usage-events topic feeding a cost dashboard. Kill one provider and watch traffic fail over.',
  tools: 'LiteLLM, Envoy AI Gateway, Kong / APISIX AI plugins, Redis, Kafka / SQS, OpenTelemetry, Prometheus + Grafana',
};

export default chapter;
