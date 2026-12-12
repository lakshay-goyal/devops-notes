import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'anatomy',
  track: 'ai',
  order: 1,
  title: 'Anatomy of a production AI system',
  why: 'Every AI feature is a distributed system with a very slow, very expensive, slightly unpredictable dependency in the middle.',
  level: 'Intermediate',
  duration: '1 week',
  tldr:
    'A production AI product is not “an app that calls an LLM”. It is a normal distributed system (gateway, services, caches, queues, databases, observability) built around a dependency that takes **seconds** to answer, bills you **per token**, and can give a different answer every time. This chapter draws the reference architecture, follows one request through it, sorts workloads into sync / streaming / async, defines the numbers you must measure (TTFT, tokens per second, cost, quality, safety), and helps you decide between hosted APIs and running models yourself.',
  analogy:
    'Think of a busy restaurant. The host at the door checks reservations (API gateway). The head chef reads each order and decides what to do (orchestrator). The pantry holds ingredients (retrieval and memory). Specialist cooks do the expensive work (the models), and the ticket rail holds big catering orders for later (queues). A food critic samples dishes every night (evals). The cooks are the slowest, most expensive part, so the whole kitchen is designed around keeping them busy and never wasting their time.',
  topics: [
    {
      title: 'The reference architecture',
      subtopics: ['Client & API gateway', 'AI orchestrator', 'Model gateway & LLMs', 'Retrieval, tools & memory', 'Queues, evals & observability'],
      blocks: [
        { type: 'p', text: 'Almost every serious AI product (a support assistant, a coding agent, a document Q&A tool) converges on the same shape. The boxes have different names at different companies, but the jobs are the same. If you have read the System Design track, you will recognise most of them: the new parts are the **orchestrator**, the **model gateway** and the **eval loop**.' },
        {
          type: 'list',
          items: [
            '**Client & API gateway**: the browser or mobile app talks to an ordinary API gateway that does TLS, authentication, request size limits and rate limiting. This is exactly the gateway from the System Design track; nothing AI-specific yet.',
            '**AI orchestrator**: your application service that owns the “AI logic”. It loads conversation history, retrieves documents, builds the prompt, calls the model, runs tool calls, and decides when it is done. For agents, this is the agent loop.',
            '**Model gateway & LLMs**: an internal proxy that every model call goes through. It hides which provider or self-hosted model answers, and adds routing, fallbacks, token quotas, caching and cost tracking (chapter 2).',
            '**Retrieval, tools & memory**: a vector / search index for your documents (RAG, chapter 3), tools the model can call (your internal APIs, search, code execution), and memory stores (session history, long-term user facts).',
            '**Queues, evals & observability**: queues for long or bulk work, an eval pipeline that scores answer quality offline and in production, and tracing that records every prompt, token count, latency and cost.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'The reference architecture, built up layer by layer',
            caption: 'The LLM is one box. Everything around it is classic system design.',
            zones: [
              { id: 'plat', x: 1.4, y: 1.4, w: 7.3, d: 7.3, label: 'Your platform (VPC)', color: 'blue' },
              { id: 'prov', x: 9, y: 1.4, w: 2, d: 7.3, label: 'Models', color: 'purple' },
            ],
            nodes: [
              { id: 'u', kind: 'browser', x: 0, y: 5, label: 'Chat UI', sub: 'web / mobile', desc: 'The client. Sends a user message and renders the streamed answer token by token.' },
              { id: 'gw', kind: 'gateway', x: 2.5, y: 5, label: 'API gateway', sub: 'auth · rate limit', desc: 'A normal API gateway: TLS termination, JWT/session auth, request limits, per-user rate limits. Same component as in any web system.' },
              { id: 'orch', kind: 'agent', x: 5, y: 5, label: 'Orchestrator', sub: 'AI app service', desc: 'Stateless service that runs the AI workflow: load context, retrieve, build prompt, call model, run tools, post-process. Scales horizontally like any API service.' },
              { id: 'mg', kind: 'gateway', x: 7.5, y: 5, label: 'Model gateway', sub: 'route · quota', color: 'purple', desc: 'Internal proxy in front of every model. Picks which model answers, enforces token quotas, caches, retries and records cost.' },
              { id: 'llm1', kind: 'llm', x: 10, y: 2.5, label: 'Hosted LLM', sub: 'provider API', color: 'purple', desc: 'A frontier model behind a provider’s HTTPS API. You pay per input and output token.' },
              { id: 'llm2', kind: 'gpu', x: 10, y: 7.5, label: 'Self-hosted', sub: 'open weights', color: 'purple', desc: 'An open-weight model you run on your own GPUs with an inference server such as vLLM.' },
              { id: 'vec', kind: 'vector', x: 5, y: 2.2, label: 'Vector index', sub: 'RAG', appear: 1, desc: 'Holds embeddings of your documents so the orchestrator can fetch the most relevant chunks for a question.' },
              { id: 'mem', kind: 'cache', x: 2.5, y: 2.2, label: 'Memory', sub: 'sessions · facts', appear: 2, desc: 'Short-term conversation history (often Redis) and long-term memory (user preferences, past decisions) in a database.' },
              { id: 'tools', kind: 'tool', x: 7.5, y: 2.2, label: 'Tools', sub: 'internal APIs', appear: 2, desc: 'Functions the model may ask to call: order lookup, search, ticket creation, code execution. Each is a normal API with its own auth and limits.' },
              { id: 'q', kind: 'queue', x: 5, y: 7.5, label: 'Job queue', sub: 'long / bulk work', appear: 3, desc: 'Absorbs work that is too slow for a request: summarise 5,000 files, run a 20-minute agent task, nightly batch classification.' },
              { id: 'mon', kind: 'monitor', x: 2.5, y: 7.5, label: 'Tracing', sub: 'tokens · cost', appear: 4, desc: 'OpenTelemetry-style traces with one span per step: retrieval, each model call, each tool call, with token counts and cost attached.' },
              { id: 'ev', kind: 'pipeline', x: 7.5, y: 7.5, label: 'Eval pipeline', sub: 'quality scores', appear: 4, desc: 'Runs test sets and samples of real traffic through graders (code checks, LLM-as-judge, human review) to score quality continuously.' },
            ],
            edges: [
              { from: 'u', to: 'gw' }, { from: 'gw', to: 'orch' }, { from: 'orch', to: 'mg' }, { from: 'mg', to: 'llm1' }, { from: 'mg', to: 'llm2' },
              { from: 'orch', to: 'vec' }, { from: 'orch', to: 'mem' }, { from: 'orch', to: 'tools' }, { from: 'orch', to: 'q' },
              { from: 'orch', to: 'mon', dashed: true }, { from: 'mon', to: 'ev', dashed: true },
            ],
            steps: [
              { title: 'Front door', text: 'The chat UI sends a message. The API gateway authenticates the user and applies normal per-user rate limits, exactly as it would for any REST call.', focus: ['u', 'gw', 'orch'], flows: [{ from: 'u', to: 'gw', label: 'POST /chat' }, { from: 'gw', to: 'orch' }], badges: [{ node: 'gw', text: 'auth ✓', tone: 'good' }] },
              { title: 'Retrieve knowledge', text: 'The orchestrator does not send the question straight to the model. It first fetches relevant document chunks from the vector index so the model answers from **your** data.', focus: ['orch', 'vec'], flows: [{ from: 'orch', to: 'vec', label: 'top-k search' }, { from: 'vec', to: 'orch', label: '5 chunks', color: 'green' }] },
              { title: 'Memory and tools', text: 'It also loads conversation history from memory. Later, if the model asks for live data (an order status), the orchestrator calls a tool on its behalf.', focus: ['orch', 'mem', 'tools'], flows: [{ from: 'orch', to: 'mem', label: 'history' }, { from: 'orch', to: 'tools', label: 'get_order(42)' }] },
              { title: 'Through the model gateway', text: 'Every model call goes through one model gateway. It picks a model, checks the tenant’s token quota, may answer from cache, and records cost. Swapping providers becomes a config change.', focus: ['orch', 'mg', 'llm1', 'llm2'], flows: [{ from: 'orch', to: 'mg', label: 'prompt 6k tok' }, { from: 'mg', to: 'llm1', label: 'route' }, { from: 'llm1', to: 'mg', label: 'tokens', color: 'green' }], badges: [{ node: 'mg', text: 'quota ✓', tone: 'good' }] },
              { title: 'Long work goes to a queue', text: '“Summarise all 5,000 contracts” cannot run inside an HTTP request. The orchestrator enqueues a job and returns a job id; workers process it in the background.', focus: ['orch', 'q'], flows: [{ from: 'orch', to: 'q', label: 'enqueue job' }], badges: [{ node: 'q', text: 'depth 5k', tone: 'info' }] },
              { title: 'Watch and grade everything', text: 'Each step emits a trace span with tokens, latency and cost. Samples of real conversations flow into the eval pipeline, which scores quality so you notice regressions before users do.', focus: ['orch', 'mon', 'ev'], flows: [{ from: 'orch', to: 'mon', label: 'spans' }, { from: 'mon', to: 'ev', label: 'sampled traces' }], badges: [{ node: 'ev', text: 'quality 92%', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Component', 'Classic system-design concept it reuses', 'AI-specific twist'],
          rows: [
            ['API gateway', 'API gateway / reverse proxy', 'Larger request bodies, long-lived streaming responses'],
            ['Orchestrator', 'Stateless application service', 'Runs loops of model + tool calls; can take minutes'],
            ['Model gateway', 'Gateway, load balancer, circuit breaker, cache', 'Limits and costs measured in **tokens**, not requests'],
            ['Vector index', 'Search index, sharding, replication', 'Approximate nearest-neighbour search over embeddings'],
            ['Memory', 'Session store, database', 'Must fit within a model’s context window'],
            ['Job queue', 'Message queue, worker pool', 'Jobs are long and expensive; retries cost money'],
            ['Eval pipeline', 'Testing + monitoring', 'Outputs are non-deterministic; graded, not asserted'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'The model is only one box. Most of the engineering in an AI product, and most of its outages, live in the boxes around it.' },
      ],
    },
    {
      title: 'Life of an AI request',
      subtopics: ['Authenticate & admit', 'Build the prompt (context assembly)', 'Call the model & stream tokens', 'Tool-call round trips', 'Post-processing, guardrails & logging'],
      blocks: [
        { type: 'p', text: 'Let’s follow one message, “Where is my order #42?”, through a support assistant. Each stage is a normal piece of backend code. Knowing the stages lets you answer the most common production question: **“why was this answer slow / wrong / expensive?”** The answer is always in one specific stage.' },
        {
          type: 'list',
          ordered: true,
          items: [
            '**Authenticate & admit**: the gateway verifies who the user is, which tenant they belong to, and whether they still have budget (request rate *and* token quota). Rejecting early is cheap; rejecting after a 30-second model call is not.',
            '**Build the prompt (context assembly)**: the orchestrator gathers everything the model needs: system instructions, recent conversation turns, retrieved document chunks, tool definitions, and the user’s message. This text **is** the model’s entire world: it has no other memory.',
            '**Call the model & stream tokens**: the prompt goes through the model gateway. The model reads the whole prompt (the *prefill* phase), then generates the answer one token at a time (the *decode* phase). Tokens are streamed back as they are produced.',
            '**Tool-call round trips**: instead of text, the model may reply with a structured request like `get_order(id=42)`. The orchestrator runs the real API call, appends the result to the conversation, and calls the model again. A single user question can involve several round trips.',
            '**Post-processing, guardrails & logging**: the answer is checked (PII leaks, unsafe content, valid JSON), saved to conversation history, and a trace with tokens, cost and latency is recorded.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'One support question, end to end',
            caption: 'Two model calls and one tool call hide behind a single chat bubble.',
            nodes: [
              { id: 'u', kind: 'browser', x: 0, y: 2.5, label: 'Chat UI', desc: 'User typed “Where is my order #42?”.' },
              { id: 'gw', kind: 'gateway', x: 2.5, y: 2.5, label: 'API gateway', desc: 'Checks the session token, resolves the tenant, and asks the quota service whether this tenant still has token budget today.' },
              { id: 'orch', kind: 'agent', x: 5, y: 2.5, label: 'Orchestrator', desc: 'Runs the pipeline for this request. Holds no state between requests: everything it needs is loaded from stores.' },
              { id: 'hist', kind: 'cache', x: 5, y: 0, label: 'Session store', sub: 'Redis', desc: 'Recent turns of this conversation, keyed by conversation id, with a TTL.' },
              { id: 'vec', kind: 'vector', x: 7.5, y: 0, label: 'Help-center index', sub: 'vector DB', desc: 'Embedded chunks of help articles, e.g. the shipping policy.' },
              { id: 'mg', kind: 'gateway', x: 7.5, y: 2.5, label: 'Model gateway', color: 'purple', desc: 'Routes the call to a model, counts tokens, enforces quota, records cost.' },
              { id: 'llm', kind: 'llm', x: 10, y: 2.5, label: 'LLM', color: 'purple', desc: 'Reads the assembled prompt, then either writes an answer or asks for a tool call.' },
              { id: 'tool', kind: 'tool', x: 7.5, y: 5, label: 'Orders API', sub: 'tool', desc: 'Your existing internal service. The model never calls it directly; the orchestrator does, with the user’s permissions.' },
              { id: 'guard', kind: 'firewall', x: 5, y: 5, label: 'Guardrails', sub: 'PII · policy', desc: 'Checks input and output: prompt-injection patterns, leaked personal data, policy violations, schema validity.' },
              { id: 'mon', kind: 'monitor', x: 2.5, y: 5, label: 'Traces', sub: 'cost · latency', desc: 'One trace per request with a span per stage. This is where you debug “why was this slow / expensive / wrong?”.' },
            ],
            edges: [
              { from: 'u', to: 'gw' }, { from: 'gw', to: 'orch' }, { from: 'orch', to: 'hist' }, { from: 'orch', to: 'vec' }, { from: 'orch', to: 'mg' },
              { from: 'mg', to: 'llm' }, { from: 'orch', to: 'tool' }, { from: 'orch', to: 'guard' }, { from: 'orch', to: 'mon', dashed: true },
            ],
            steps: [
              { title: 'Authenticate & admit', text: 'The gateway authenticates the user and checks both the request rate and the tenant’s remaining token budget before any expensive work starts.', focus: ['u', 'gw'], flows: [{ from: 'u', to: 'gw', label: 'POST /chat' }], badges: [{ node: 'gw', text: 'tenant acme · budget ok', tone: 'good' }] },
              { title: 'Assemble the context', text: 'The orchestrator loads the last 10 turns from Redis and retrieves the 4 most relevant help-center chunks. Together with system instructions and tool definitions, the prompt is ~6,000 tokens.', focus: ['orch', 'hist', 'vec'], flows: [{ from: 'orch', to: 'hist', label: 'GET history' }, { from: 'orch', to: 'vec', label: 'search' }], badges: [{ node: 'orch', text: 'prompt 6k tok', tone: 'info' }] },
              { title: 'First model call', text: 'The model reads the prompt (prefill) and decides it needs live data. Instead of text it returns a structured tool call.', focus: ['orch', 'mg', 'llm'], flows: [{ from: 'orch', to: 'mg', label: 'prompt' }, { from: 'mg', to: 'llm' }, { from: 'llm', to: 'mg', label: 'tool_call', color: 'orange' }], badges: [{ node: 'llm', text: 'get_order(42)', tone: 'warn' }] },
              { title: 'Tool round trip', text: 'The orchestrator validates the arguments, calls the Orders API **with the user’s permissions**, and appends the JSON result to the conversation.', focus: ['orch', 'tool'], flows: [{ from: 'orch', to: 'tool', label: 'GET /orders/42' }, { from: 'tool', to: 'orch', label: 'shipped', color: 'green' }] },
              { title: 'Second call streams the answer', text: 'A second model call (prompt + tool result) produces the final text. Tokens stream back through every hop to the browser as they are generated.', focus: ['u', 'gw', 'orch', 'mg', 'llm'], flows: [{ from: 'llm', to: 'mg', label: 'tokens', color: 'green' }, { from: 'mg', to: 'orch', color: 'green' }, { from: 'orch', to: 'gw', color: 'green' }, { from: 'gw', to: 'u', label: 'stream', color: 'green' }], badges: [{ node: 'llm', text: 'TTFT 0.5s', tone: 'good' }] },
              { title: 'Check, save, record', text: 'Guardrails scan the final text, the new turn is written to the session store, and a trace records 2 model calls, 1 tool call, 7.2k tokens, $0.011 and 3.1 s total.', focus: ['orch', 'guard', 'hist', 'mon'], flows: [{ from: 'orch', to: 'guard', label: 'scan' }, { from: 'orch', to: 'hist', label: 'save turn' }, { from: 'orch', to: 'mon', label: 'trace' }], badges: [{ node: 'mon', text: '$0.011 · 3.1s', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'the whole request as one function (simplified)', code: `
async def handle_chat(user, conv_id, message):
    admit(user)                                    # 1. auth + rate + token quota
    history = await sessions.get(conv_id)          # 2. context assembly
    chunks = await index.search(message, k=4)
    msgs = build_prompt(SYSTEM, history, chunks, message)

    for _ in range(MAX_STEPS):                     # 3–4. model + tool loop
        reply = await model_gateway.chat(msgs, tools=TOOLS, tenant=user.tenant)
        if not reply.tool_calls:
            break
        for call in reply.tool_calls:
            result = await run_tool(call, as_user=user)   # user's permissions!
            msgs.append(tool_result(call.id, result))

    answer = guardrails.check(reply.text)          # 5. post-process
    await sessions.append(conv_id, message, answer)
    return answer` },
        { type: 'callout', tone: 'warn', text: 'The model never “has” your data or your API keys. Your orchestrator decides what goes into the prompt and executes tools on the user’s behalf. Treat tool arguments from the model like **untrusted user input**: validate them and enforce the user’s own permissions.' },
      ],
    },
    {
      title: 'Sync, streaming and async workloads',
      subtopics: ['Synchronous request/response', 'Streaming responses', 'Async jobs & batch inference', 'Choosing per use case'],
      blocks: [
        { type: 'p', text: 'Model calls take anywhere from 200 ms to many minutes. You cannot treat them all the same way. Every AI feature falls into one of three shapes, and picking the right one is the first design decision.' },
        {
          type: 'list',
          items: [
            '**Synchronous request/response**: the caller waits for the full answer. Fine when the output is short and fast: classify a ticket, extract 5 fields as JSON, pick a category. Same as any blocking API call, with a strict timeout.',
            '**Streaming responses**: the caller receives tokens as they are generated. Used for chat and long text, because the user starts reading after ~0.5 s instead of staring at a spinner for 15 s. Needs SSE or WebSockets (chapter 5).',
            '**Async jobs & batch inference**: the caller gets a job id immediately (`202 Accepted`) and the work happens in background workers that pull from a queue. Used for long agent tasks, bulk document processing, nightly enrichment. Many providers also offer **batch APIs** that process large files of requests within hours at a significant discount.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Three shapes of AI work, one platform',
            caption: 'The async path is the classic queue + worker pool from the Message Queues chapter.',
            zones: [
              { id: 'wk', x: 6.5, y: 1.5, w: 2, d: 4.5, label: 'Worker pool', color: 'teal', appear: 2 },
            ],
            nodes: [
              { id: 'c', kind: 'browser', x: 0, y: 2.5, label: 'Client', desc: 'A web app making three different kinds of AI requests.' },
              { id: 'api', kind: 'server', x: 2.5, y: 2.5, label: 'API service', desc: 'Your orchestrator. Decides per endpoint whether to answer sync, stream, or enqueue.' },
              { id: 'llm', kind: 'llm', x: 5, y: 0, label: 'LLM API', color: 'purple', desc: 'The model behind the model gateway (gateway omitted for clarity).' },
              { id: 'q', kind: 'queue', x: 5, y: 5, label: 'Job queue', sub: 'SQS / Kafka', appear: 2, desc: 'Durable queue of jobs. Each message is one unit of work (e.g. one document). Messages are only deleted after a worker acknowledges success.' },
              { id: 'w1', kind: 'server', x: 7.5, y: 2.5, label: 'Worker 1', appear: 2, desc: 'Pulls a job, calls the model, writes the result, then acks the message.' },
              { id: 'w2', kind: 'server', x: 7.5, y: 5, label: 'Worker 2', appear: 3, desc: 'Added by the autoscaler when queue depth grows. Workers are stateless, so scaling out is just running more copies.' },
              { id: 'res', kind: 'db', x: 10, y: 2.5, label: 'Job results', sub: 'Postgres / S3', appear: 2, desc: 'Stores job status and output. The client polls it via the API or gets a webhook when the job finishes.' },
            ],
            edges: [
              { from: 'c', to: 'api' }, { from: 'api', to: 'llm' }, { from: 'api', to: 'q' }, { from: 'q', to: 'w1' }, { from: 'q', to: 'w2' },
              { from: 'w1', to: 'llm', dashed: true }, { from: 'w1', to: 'res' }, { from: 'w2', to: 'res' },
            ],
            steps: [
              { title: 'Sync: short and bounded', text: '“Classify this ticket” returns one word. The API calls the model with a tight timeout (say 5 s) and returns the result in the same HTTP response.', focus: ['c', 'api', 'llm'], flows: [{ from: 'c', to: 'api', label: 'POST /classify' }, { from: 'api', to: 'llm', label: 'max_tokens=5' }, { from: 'llm', to: 'api', label: '"billing"', color: 'green' }], badges: [{ node: 'llm', text: '300 ms', tone: 'good' }] },
              { title: 'Streaming: long but interactive', text: 'A chat answer may take 15 s to finish, but the first token arrives in ~0.5 s. Tokens are forwarded to the client as they arrive, so perceived latency is the time to first token.', focus: ['c', 'api', 'llm'], flows: [{ from: 'api', to: 'llm', label: 'stream=true' }, { from: 'llm', to: 'api', label: 'tok tok tok', color: 'green' }, { from: 'api', to: 'c', label: 'SSE', color: 'green' }], badges: [{ node: 'c', text: 'reading at 0.5s', tone: 'good' }] },
              { title: 'Async: accept, enqueue, return', text: 'A user uploads 10,000 contracts to summarise. The API writes 10,000 messages to the queue and immediately returns `202 Accepted` with a job id. Nobody holds an HTTP connection open for an hour.', focus: ['c', 'api', 'q'], flows: [{ from: 'c', to: 'api', label: 'upload' }, { from: 'api', to: 'q', label: 'enqueue ×10k' }, { from: 'api', to: 'c', label: '202 job_id', color: 'green' }], badges: [{ node: 'q', text: 'depth 10k', tone: 'warn' }] },
              { title: 'Scale workers on queue depth', text: 'The autoscaler sees a deep queue and adds workers. Each pulls jobs at its own pace, so the model provider sees a steady stream instead of a 10,000-request spike.', focus: ['q', 'w1', 'w2', 'llm'], flows: [{ from: 'q', to: 'w1', label: 'job' }, { from: 'q', to: 'w2', label: 'job' }, { from: 'w1', to: 'llm', label: 'summarise' }], badges: [{ node: 'w2', text: 'scaled out', tone: 'info' }] },
              { title: 'A worker crashes mid-job', text: 'Worker 1 dies before acking. After the visibility timeout the message reappears in the queue and Worker 2 picks it up. This is **at-least-once delivery**, so jobs must be idempotent (writing the same summary twice is harmless).', focus: ['q', 'w1', 'w2'], down: ['w1'], flows: [{ from: 'q', to: 'w2', label: 'redelivered', color: 'orange' }], badges: [{ node: 'q', text: 'visibility timeout', tone: 'warn' }] },
              { title: 'Results and completion', text: 'Workers write results keyed by job and document id (an upsert, so duplicates overwrite). The client polls `GET /jobs/123` or receives a webhook when all 10,000 are done.', focus: ['w2', 'res', 'c', 'api'], flows: [{ from: 'w2', to: 'res', label: 'UPSERT' }, { from: 'c', to: 'api', label: 'GET /jobs/123' }], badges: [{ node: 'res', text: '10k / 10k ✓', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'the async job pattern', code: `
// POST /summaries  -> enqueue, don't wait
app.post('/summaries', async (req, res) => {
  const jobId = crypto.randomUUID();
  await db.jobs.insert({ id: jobId, status: 'queued', total: req.body.docIds.length });
  for (const docId of req.body.docIds) {
    await queue.send({ jobId, docId });   // one message per document
  }
  res.status(202).json({ jobId });         // client polls GET /summaries/:jobId
});

// worker: idempotent, because the queue may deliver a message twice
queue.consume(async ({ jobId, docId }) => {
  const summary = await modelGateway.chat(summarisePrompt(await loadDoc(docId)));
  await db.summaries.upsert({ jobId, docId, summary }); // same key -> overwrite, no dupes
});` },
        {
          type: 'table',
          head: ['Use case', 'Shape', 'Why'],
          rows: [
            ['Classify / extract / route', 'Sync', 'Short output, < 2 s, caller needs the answer to continue'],
            ['Chat, writing assistant', 'Streaming', 'Long output, a human is reading as it arrives'],
            ['Agent doing a 10-minute task', 'Async + progress stream', 'Too long for one HTTP request; must survive restarts'],
            ['Embed / summarise 1M documents', 'Async batch', 'Throughput matters, latency does not; use batch APIs for discounts'],
            ['Nightly tagging of new tickets', 'Scheduled batch', 'Cheap off-peak capacity, no user waiting'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'In a design review, ask for each AI endpoint: “What is the p99 duration, and what happens if the client disconnects halfway?” If the honest answer is “minutes” or “we lose the work”, it should be an async job, not a request.' },
      ],
    },
    {
      title: 'Non-functional requirements for AI',
      subtopics: ['Latency: TTFT & tokens per second', 'Throughput & capacity', 'Cost per request', 'Quality (evals)', 'Safety & compliance'],
      blocks: [
        { type: 'p', text: 'Classic services are judged on latency, availability and throughput. AI services add three more axes: **cost per request** (every token is billed), **quality** (an answer can be fast and wrong), and **safety** (an answer can be fast, correct and still unacceptable). You need a number for each, or you cannot make trade-offs.' },
        { type: 'h', text: 'Latency has two parts' },
        { type: 'p', text: '**TTFT (time to first token)** is how long until the first word appears. It is dominated by queueing, network and the *prefill* phase, where the model reads the whole prompt, so long prompts mean slower TTFT. **Tokens per second (TPS)** is the decode speed after that. Total time ≈ TTFT + output tokens ÷ TPS. A 600-token answer at 60 tokens/s takes 10 s after the first token, which is why short outputs and streaming both matter.' },
        { type: 'p', text: '**Throughput & capacity** are measured in tokens, not requests: provider accounts have limits like requests per minute (RPM) and tokens per minute (TPM), and a self-hosted GPU has a fixed number of tokens per second it can produce across all users. One request with a 100k-token prompt can use as much capacity as a hundred small ones.' },
        {
          type: 'iso',
          scene: {
            title: 'Measuring the five AI NFRs on one request path',
            caption: 'Every number on this dashboard comes from a span, a counter, or an eval run.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2.5, label: 'User', desc: 'Experiences TTFT and TPS directly; never sees cost or eval scores.' },
              { id: 'gw', kind: 'gateway', x: 2.5, y: 2.5, label: 'Model gateway', color: 'purple', desc: 'The single choke point where TTFT, token counts and cost are measured for every call.' },
              { id: 'llm', kind: 'llm', x: 5, y: 2.5, label: 'LLM', color: 'purple', desc: 'Produces tokens. Its speed depends on model size, prompt length and how busy the provider is.' },
              { id: 'guard', kind: 'firewall', x: 2.5, y: 0, label: 'Safety filter', desc: 'Classifies inputs and outputs for policy violations, PII and prompt-injection attempts.' },
              { id: 'meter', kind: 'cpu', x: 2.5, y: 5, label: 'Usage meter', sub: 'tokens → $', desc: 'Converts input and output token counts into dollars using the price of the model that served the call, tagged by tenant and feature.' },
              { id: 'ev', kind: 'pipeline', x: 7.5, y: 2.5, label: 'Eval suite', sub: 'golden set', desc: 'A fixed set of representative questions with expected behaviour, scored by code checks and LLM-as-judge graders.' },
              { id: 'pv2', kind: 'code', x: 7.5, y: 0, label: 'Prompt v2', sub: 'pending deploy', appear: 4, desc: 'A changed system prompt. Prompt changes are code changes: they go through CI and evals before production.' },
              { id: 'dash', kind: 'monitor', x: 5, y: 5, label: 'SLO dashboard', desc: 'Shows p50/p95 TTFT, TPS, cost per request, eval score and safety-flag rate per feature.' },
            ],
            edges: [
              { from: 'u', to: 'gw' }, { from: 'gw', to: 'llm' }, { from: 'gw', to: 'guard' }, { from: 'gw', to: 'meter' }, { from: 'llm', to: 'ev', dashed: true },
              { from: 'pv2', to: 'ev' }, { from: 'meter', to: 'dash' }, { from: 'ev', to: 'dash' },
            ],
            steps: [
              { title: 'TTFT', text: 'The gateway starts a timer when the request arrives and stops it at the first streamed token. Long prompts and busy providers push this up.', focus: ['u', 'gw', 'llm'], flows: [{ from: 'u', to: 'gw', label: 'ask' }, { from: 'gw', to: 'llm', label: 'prompt 8k' }], badges: [{ node: 'llm', text: 'TTFT 650 ms', tone: 'good' }] },
              { title: 'Tokens per second', text: 'After the first token, decode speed decides how long the answer takes. 500 tokens at 50 tok/s = 10 s of streaming.', focus: ['u', 'gw', 'llm'], flows: [{ from: 'llm', to: 'gw', label: 'tokens', color: 'green' }, { from: 'gw', to: 'u', color: 'green' }], badges: [{ node: 'llm', text: '50 tok/s', tone: 'info' }] },
              { title: 'Cost per request', text: 'The meter multiplies input and output tokens by the model’s prices. Output tokens usually cost several times more than input tokens.', focus: ['gw', 'meter'], flows: [{ from: 'gw', to: 'meter', label: 'in 8k · out 500' }], badges: [{ node: 'meter', text: '$0.017', tone: 'info' }] },
              { title: 'Quality via evals', text: 'Quality is not visible in latency graphs. A golden set of 500 questions is run against the system and graded; the score is tracked like any other metric.', focus: ['llm', 'ev'], flows: [{ from: 'ev', to: 'llm', label: '500 cases' }], badges: [{ node: 'ev', text: 'score 91%', tone: 'good' }] },
              { title: 'Catch a regression before deploy', text: 'Someone shortens the system prompt to save tokens. Evals drop to 84% on refund questions, so CI blocks the deploy: cheaper, but worse.', focus: ['pv2', 'ev'], flows: [{ from: 'pv2', to: 'ev', label: 'test v2' }], badges: [{ node: 'ev', text: '84% ✗ blocked', tone: 'bad' }, { node: 'pv2', text: '-12% tokens', tone: 'warn' }] },
              { title: 'Safety in the path', text: 'Inputs and outputs pass a safety filter. Flag rates are tracked: a spike can mean a jailbreak campaign or a bad prompt change.', focus: ['gw', 'guard'], flows: [{ from: 'gw', to: 'guard', label: 'scan output' }], badges: [{ node: 'guard', text: 'PII redacted', tone: 'warn' }] },
              { title: 'One dashboard, five SLOs', text: 'Latency, throughput, cost, quality and safety are tracked per feature, so a product owner can trade one for another deliberately.', focus: ['dash', 'meter', 'ev'], flows: [{ from: 'meter', to: 'dash' }, { from: 'ev', to: 'dash' }], badges: [{ node: 'dash', text: 'p95 TTFT 1.2s ✓', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['NFR', 'Metric', 'Typical target (chat)', 'Main levers'],
          rows: [
            ['Latency', 'p95 TTFT, TPS, total time', 'TTFT < 1–2 s', 'Shorter prompts, prompt caching, smaller model, streaming'],
            ['Throughput', 'Tokens/min, concurrent streams', 'Headroom under provider TPM', 'Quotas, queues, more GPUs / providers'],
            ['Cost', '$ per request, $ per active user', 'Fits the business model', 'Model routing, caching, output limits'],
            ['Quality', 'Eval score, thumbs-up rate, task success', 'No drop vs last release', 'Better retrieval, prompts, bigger model'],
            ['Safety', 'Flag rate, leaked-PII incidents', 'Zero critical incidents', 'Guardrails, permissions, human approval'],
          ],
        },
        { type: 'code', lang: 'python', title: 'cost per request is just arithmetic (prices are illustrative)', code: `
PRICE_PER_M = {                      # $ per million tokens: (input, output)
    "large-model": (3.00, 15.00),
    "small-model": (0.15, 0.60),
}

def cost(model, input_tokens, output_tokens, cached_input=0):
    p_in, p_out = PRICE_PER_M[model]
    fresh = input_tokens - cached_input
    return (fresh * p_in + cached_input * p_in * 0.1 + output_tokens * p_out) / 1_000_000

cost("large-model", 8_000, 500)   # ≈ $0.0315
cost("small-model", 8_000, 500)   # ≈ $0.0015  -> 20x cheaper. Route easy questions here.` },
        { type: 'callout', tone: 'key', text: '**Compliance** is an NFR too: where prompts are processed (data residency), whether the provider retains or trains on them, and how long you keep logs that contain user data. Decide these before launch; retrofitting them is painful.' },
      ],
    },
    {
      title: 'Build vs buy',
      subtopics: ['Hosted model APIs', 'Self-hosted open-weight models', 'Inference servers (vLLM, continuous batching)', 'Hybrid strategies', 'Decision checklist'],
      blocks: [
        { type: 'p', text: '**Hosted model APIs** (a provider runs the model; you send HTTPS requests and pay per token) give you the strongest models with zero GPU operations. **Self-hosted open-weight models** (you download the weights and run them on your own GPUs) give you control over data, latency and unit cost at high volume, at the price of running a GPU fleet. Most mature platforms end up **hybrid**.' },
        { type: 'p', text: 'If you self-host, you do not run the model with a plain Python loop. You use an **inference server** such as vLLM, SGLang or TGI. Their key trick is **continuous batching**: instead of waiting to collect a fixed batch, the server adds new requests into the running batch at every decode step and removes finished ones, so the GPU always works on as many sequences as fit. Memory for each sequence’s attention state, the **KV cache**, is the real limit: when it is full, new requests wait in a queue. vLLM’s PagedAttention stores the KV cache in small pages (like virtual memory) so little is wasted.' },
        {
          type: 'iso',
          scene: {
            title: 'A self-hosted inference fleet under load',
            caption: 'Load balancing and autoscaling, with GPUs and KV-cache memory as the scarce resources.',
            zones: [
              { id: 'gpuz', x: 4, y: 0, w: 4.6, d: 7, label: 'GPU node pool (Kubernetes)', color: 'green' },
            ],
            nodes: [
              { id: 'mg', kind: 'gateway', x: 0, y: 3.5, label: 'Model gateway', color: 'purple', desc: 'Sends each request either to your own fleet or to a hosted provider, based on model, load and policy.' },
              { id: 'lb', kind: 'lb', x: 2.5, y: 3.5, label: 'Inference LB', sub: 'least-loaded', desc: 'Routes to the replica with the fewest queued requests (or best prefix-cache match), not plain round-robin, because requests vary wildly in size.' },
              { id: 'g1', kind: 'gpu', x: 5, y: 1, label: 'vLLM replica 1', sub: '1× GPU', desc: 'An inference server holding a full copy of the model weights in GPU memory. The rest of the memory is KV cache.' },
              { id: 'g2', kind: 'gpu', x: 5, y: 3.5, label: 'vLLM replica 2', sub: '1× GPU', desc: 'Identical replica. Replicas are stateless apart from their in-memory KV cache.' },
              { id: 'g3', kind: 'gpu', x: 5, y: 6, label: 'vLLM replica 3', sub: 'new', appear: 3, desc: 'Added by the autoscaler. Cold start is minutes, not seconds: the node must boot, pull a large image and load tens of GB of weights onto the GPU.' },
              { id: 'as', kind: 'monitor', x: 7.5, y: 3.5, label: 'Autoscaler', sub: 'queue · KV usage', desc: 'Scales on inference-specific signals: waiting requests and KV-cache utilisation, not CPU %.' },
              { id: 'host', kind: 'cloud', x: 0, y: 1, label: 'Hosted API', sub: 'overflow', appear: 5, desc: 'A hosted provider used as overflow or fallback when your fleet is saturated or down.' },
            ],
            edges: [
              { from: 'mg', to: 'lb' }, { from: 'lb', to: 'g1' }, { from: 'lb', to: 'g2' }, { from: 'lb', to: 'g3' },
              { from: 'g1', to: 'as', dashed: true }, { from: 'g2', to: 'as', dashed: true }, { from: 'mg', to: 'host', dashed: true },
            ],
            steps: [
              { title: 'Requests arrive', text: 'The model gateway sends traffic for the open-weight model to your inference load balancer, which spreads it over two replicas.', focus: ['mg', 'lb', 'g1', 'g2'], flows: [{ from: 'mg', to: 'lb', label: 'chat' }, { from: 'lb', to: 'g1' }, { from: 'lb', to: 'g2' }] },
              { title: 'Continuous batching', text: 'Each replica decodes dozens of sequences together. Every step, finished sequences leave the batch and waiting ones join, so the GPU stays near full utilisation.', focus: ['g1', 'g2'], badges: [{ node: 'g1', text: 'batch 48 seqs', tone: 'good' }, { node: 'g2', text: 'batch 52 seqs', tone: 'good' }] },
              { title: 'KV cache fills up', text: 'A wave of long-prompt requests arrives. KV-cache memory is nearly full, so new requests queue inside the server and TTFT climbs. The autoscaler sees it.', focus: ['g1', 'g2', 'as'], flows: [{ from: 'g2', to: 'as', label: 'metrics' }], badges: [{ node: 'g2', text: 'KV 96%', tone: 'bad' }, { node: 'as', text: '120 waiting', tone: 'warn' }] },
              { title: 'Scale out (slowly)', text: 'A third replica is added. It takes a few minutes to load weights, so autoscaling must trigger early, and you keep warm headroom for spikes.', focus: ['as', 'g3', 'lb'], flows: [{ from: 'as', to: 'g3', label: 'scale +1' }, { from: 'lb', to: 'g3', label: 'traffic' }], badges: [{ node: 'g3', text: 'loading weights', tone: 'warn' }] },
              { title: 'A GPU node fails', text: 'Replica 1’s GPU throws an error and the pod dies. Its in-flight generations are lost; the gateway retries them on healthy replicas, and readiness checks keep new traffic away.', focus: ['lb', 'g1', 'g2', 'g3'], down: ['g1'], flows: [{ from: 'lb', to: 'g2', label: 'retry', color: 'orange' }, { from: 'lb', to: 'g3', label: 'retry', color: 'orange' }], badges: [{ node: 'lb', text: 'replica 1 ejected', tone: 'bad' }] },
              { title: 'Hybrid overflow', text: 'With capacity still short, the model gateway sends lower-priority traffic to a hosted API. You pay more per token for an hour instead of failing requests.', focus: ['mg', 'host', 'lb'], down: ['g1'], flows: [{ from: 'mg', to: 'host', label: 'overflow', color: 'purple' }], badges: [{ node: 'host', text: 'burst capacity', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'self-hosting speaks the same API as hosted providers', code: `
# start an OpenAI-compatible inference server on one GPU
vllm serve <open-weight-model> \\
  --max-model-len 16384 \\
  --gpu-memory-utilization 0.90      # the rest of GPU memory becomes KV cache

# clients just change the base URL
curl http://vllm:8000/v1/chat/completions \\
  -H 'Content-Type: application/json' \\
  -d '{"model":"<open-weight-model>","messages":[{"role":"user","content":"hi"}],"stream":true}'` },
        {
          type: 'compare',
          items: [
            { title: 'Hosted APIs (buy)', points: ['Best models, day one', 'No GPUs to run; scale is someone else’s problem', 'Pay per token: great at low/medium volume', 'Shared rate limits, provider outages, data leaves your network'] },
            { title: 'Self-hosted (build)', points: ['Full control of data, versions and latency', 'Cheaper per token at high, steady utilisation', 'You run GPUs, inference servers, autoscaling, on-call', 'Open-weight models may trail the frontier on hard tasks'] },
            { title: 'Hybrid', points: ['Small self-hosted model for high-volume easy work', 'Hosted frontier model for hard tasks', 'Each side is the other’s fallback', 'Needs a model gateway to hide the difference'] },
          ],
        },
        {
          type: 'list',
          items: [
            '**Volume**: below a few million tokens a day, hosted is almost always cheaper once you count engineer time. GPUs only pay off when kept busy.',
            '**Quality bar**: run your evals on candidate open models. If they pass for your task, self-hosting is an option; if not, it is not.',
            '**Data constraints**: regulated data that cannot leave your network (or a specific region) pushes towards self-hosting or region-pinned provider endpoints.',
            '**Latency**: a small model on your own GPU next to your service can beat a remote frontier model on TTFT.',
            '**Team**: do you have people who can run GPU nodes, driver upgrades and capacity planning at 3 a.m.?',
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Start hosted, behind a model gateway, with good token-level metrics. Those metrics tell you exactly which high-volume, easy traffic is worth moving to a self-hosted model later, and the gateway makes that move a config change.' },
      ],
    },
  ],
  sde: [
    'Sketch the reference architecture for any AI feature you work on and mark which boxes exist today; missing ones (model gateway, eval pipeline, tracing) are your roadmap.',
    'When an answer is slow, read the trace stage by stage: admission, retrieval, prefill (TTFT), decode (TPS), tool calls. Fix the stage that dominates rather than “switching models”.',
    'Classify each new AI endpoint as sync, streaming or async in the design doc, with its expected p99 duration and what happens on client disconnect.',
    'Put **cost per request** and **eval score** next to latency on the team dashboard; review them in the same meeting as error rates.',
    'Treat prompt and model changes like code: versioned, reviewed, and gated by evals in CI.',
    'In code review of tool integrations, check that tools run with the **end user’s** permissions and that model-generated arguments are validated.',
    'Before proposing self-hosting, collect a month of token volume per feature from the gateway and run your evals on the candidate open model.',
  ],
  project: 'Build a minimal production chat service: API gateway → orchestrator → model gateway → one hosted LLM, with SSE streaming, a queue + worker for a bulk “summarise all files” job, and OpenTelemetry traces that show TTFT, token counts and cost per request.',
  tools: 'Provider LLM APIs, vLLM / SGLang, FastAPI or Node, Redis, Postgres + pgvector, SQS / Kafka, OpenTelemetry',
};

export default chapter;
