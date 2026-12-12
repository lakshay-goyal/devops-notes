import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'async-jobs',
  track: 'ai',
  order: 6,
  title: 'Async pipelines & batch AI jobs',
  why: 'Most AI work is too slow, too expensive and too flaky to do inside one HTTP request.',
  level: 'Intermediate',
  duration: '1–2 weeks',
  tldr:
    'An LLM call can take 30 seconds, fail with a 429, and cost real money every time you retry it. So production AI systems push most work onto **queues**, run it in **workers**, and track it as **jobs** with ids, status and results. This chapter reuses the classic async toolkit from system design (job queues, idempotency keys, retries with backoff, priority and fair scheduling, batch processing, workflow engines, webhooks and dead-letter queues) and shows what changes when every job is a slow, pricey, non-deterministic model call.',
  analogy:
    'A busy print shop does not make you stand at the counter while your 500-page job prints. You get a ticket number (job id), the job goes into a tray (queue), printers pick jobs from the tray (workers), and you get a text when it is done (webhook). If a job jams the printer three times, it goes into a “problem jobs” box (dead-letter queue) instead of blocking everyone else.',
  topics: [
    {
      title: 'Job queues for AI work',
      subtopics: ['Why AI work goes async (the 30-second request)', 'Producer, broker and worker', 'Job ids, status and polling', 'Scaling workers on queue depth', 'Visibility timeouts & leases'],
      blocks: [
        { type: 'p', text: 'A normal API call answers in 50–200 ms. An LLM call that summarises a 40-page contract can take **20–60 seconds**, an agent run can take minutes, and a document ingestion job can take an hour. Holding an HTTP connection open that long is fragile: load balancers time out (often at 60 s), mobile clients drop, and a deploy kills every in-flight request. The fix is the oldest trick in system design: **accept the work, give back a ticket, do it later**.' },
        { type: 'p', text: 'The pieces are the same as any async system (see *Asynchronous processing & messaging* in the SD track). A **producer** (your API) writes a job onto a **broker** (SQS, RabbitMQ, Redis Streams, Kafka, or a Postgres table). **Workers** pull jobs, call the model, and write the result somewhere durable. The client gets a **job id** right away (HTTP `202 Accepted`) and either **polls** `GET /jobs/{id}` or waits for a webhook.' },
        {
          type: 'iso',
          scene: {
            title: 'An AI job queue that scales on backlog and survives a worker crash',
            caption: 'The API never waits on the model. Workers scale with the queue, and leases make crashes harmless.',
            zones: [
              { id: 'z1', x: 6.2, y: -0.4, w: 2.2, d: 6.2, label: 'worker pool', color: 'teal' },
            ],
            nodes: [
              { id: 'c', kind: 'browser', x: 0, y: 2, label: 'Client app', sub: 'uploads a PDF', desc: 'A web app asking for a contract summary. It only needs a job id back, not the summary itself.' },
              { id: 'api', kind: 'server', x: 2.4, y: 2, label: 'Jobs API', sub: 'POST /summaries', desc: 'Validates input, writes a job row, enqueues a message and returns `202` + `job_id` in a few milliseconds.' },
              { id: 'db', kind: 'db', x: 2.4, y: 4.6, label: 'Jobs table', sub: 'status + result', desc: 'Source of truth for job status: `queued → running → done / failed`. Clients poll this through the API.' },
              { id: 'q', kind: 'queue', x: 4.8, y: 2, label: 'Job queue', sub: 'SQS / Redis', desc: 'Holds pending jobs. Its **depth** (messages waiting) and **age of oldest message** are the two numbers to watch.' },
              { id: 'scale', kind: 'k8s', x: 4.8, y: 4.6, label: 'KEDA scaler', sub: 'scale on depth', desc: 'Reads queue depth every few seconds and changes the worker Deployment’s replica count. CPU is useless here: workers mostly wait on the network.' },
              { id: 'w1', kind: 'container', x: 7.2, y: 0.2, label: 'Worker 1', desc: 'Pulls a job, holds a lease on it, calls the model, writes the result, then deletes (acks) the message.' },
              { id: 'w2', kind: 'container', x: 7.2, y: 2.6, label: 'Worker 2', appear: 3, desc: 'Added by the autoscaler when the backlog grew.' },
              { id: 'w3', kind: 'container', x: 7.2, y: 5, label: 'Worker 3', appear: 3, desc: 'Added by the autoscaler when the backlog grew.' },
              { id: 'llm', kind: 'llm', x: 9.8, y: 2.6, label: 'LLM API', sub: '20–60 s / call', desc: 'A hosted model or your own inference cluster (next chapter). Slow, rate-limited and billed per token.' },
            ],
            edges: [
              { from: 'c', to: 'api' }, { from: 'api', to: 'db' }, { from: 'api', to: 'q' }, { from: 'scale', to: 'q', dashed: true },
              { from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }, { from: 'q', to: 'w3' },
              { from: 'w1', to: 'llm' }, { from: 'w2', to: 'llm' }, { from: 'w3', to: 'llm' },
            ],
            steps: [
              { title: 'Accept and return a ticket', text: 'The client posts the PDF. The API stores a job row as `queued`, puts `{job_id}` on the queue and returns `202 Accepted` in ~20 ms. Nobody holds a connection open for a minute.', focus: ['c', 'api', 'db', 'q'], flows: [{ from: 'c', to: 'api', label: 'POST' }, { from: 'api', to: 'db', label: 'INSERT' }, { from: 'api', to: 'q', label: 'enqueue' }], badges: [{ node: 'api', text: '202 · job_42', tone: 'good' }] },
              { title: 'A worker leases the job', text: 'Worker 1 receives the message. The queue hides it for a **visibility timeout** (say 5 min) instead of deleting it: the worker holds a lease, not ownership.', focus: ['q', 'w1', 'llm'], flows: [{ from: 'q', to: 'w1', label: 'lease 5m' }, { from: 'w1', to: 'llm', label: 'summarise', speed: 2.4 }], badges: [{ node: 'w1', text: 'running', tone: 'info' }] },
              { title: 'Backlog builds up', text: 'Monday 9 am: 5,000 contracts arrive. One worker does ~2 jobs a minute, so the oldest job is already 20 minutes old. CPU on the worker is 3%: it is just waiting on the model.', focus: ['q', 'w1'], badges: [{ node: 'q', text: 'depth 5000', tone: 'bad' }, { node: 'w1', text: 'CPU 3%', tone: 'warn' }] },
              { title: 'Scale on queue depth', text: 'KEDA sees depth / target-per-worker is far above 1 and adds replicas. More workers drain the queue in parallel, up to the **rate limit** of the model provider.', focus: ['scale', 'q', 'w1', 'w2', 'w3'], flows: [{ from: 'scale', to: 'q', label: 'read depth' }, { from: 'q', to: 'w2' }, { from: 'q', to: 'w3' }], badges: [{ node: 'scale', text: '1 → 3 pods', tone: 'good' }] },
              { title: 'A worker dies mid-job', text: 'Worker 2 is killed by a node drain halfway through a call. It never acks, so when its lease expires the message becomes visible again and Worker 3 picks it up. No job is lost; the price is that it may run **twice**.', down: ['w2'], focus: ['q', 'w2', 'w3'], flows: [{ from: 'q', to: 'w3', label: 'redeliver', color: 'orange' }], badges: [{ node: 'q', text: 'lease expired', tone: 'warn' }] },
              { title: 'Done: write result, then ack', text: 'The worker writes the summary and `status=done` to the jobs table **before** deleting the message. The client’s next poll of `GET /jobs/42` returns the result.', focus: ['w3', 'db', 'api', 'c'], flows: [{ from: 'w3', to: 'db', label: 'status=done', color: 'green' }, { from: 'c', to: 'api', label: 'GET /jobs/42' }], badges: [{ node: 'db', text: 'done', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'accept now, work later (FastAPI + SQS)', code: `
@app.post("/summaries", status_code=202)
def create_summary(req: SummaryRequest, tenant=Depends(auth)):
    job_id = str(uuid4())
    db.execute("INSERT INTO jobs (id, tenant, status, input_uri) VALUES (%s,%s,'queued',%s)",
               job_id, tenant.id, req.document_uri)
    sqs.send_message(QueueUrl=JOBS_Q, MessageBody=json.dumps({"job_id": job_id}))
    return {"job_id": job_id, "status_url": f"/jobs/{job_id}"}   # client polls this

@app.get("/jobs/{job_id}")
def get_job(job_id: str):
    return db.fetch_one("SELECT status, result, error FROM jobs WHERE id=%s", job_id)` },
        {
          type: 'table',
          head: ['Signal', 'Good for autoscaling AI workers?', 'Why'],
          rows: [
            ['CPU %', 'No', 'Workers are I/O-bound: they wait on the model API for seconds'],
            ['Queue depth', 'Yes', 'Directly measures pending work; KEDA has scalers for SQS, Kafka, Redis, RabbitMQ'],
            ['Age of oldest message', 'Yes (for alerts)', 'Tells you how late you are against your promise to users'],
            ['Provider rate limit headroom', 'Cap', 'Scaling past the model’s tokens/min limit just creates more 429s'],
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Set the **visibility timeout longer than the slowest job** (or extend the lease with a heartbeat). If a 4-minute agent run has a 60-second timeout, the queue hands the same job to a second worker while the first is still working, and you pay twice.' },
        { type: 'callout', tone: 'key', text: 'Treat any AI call longer than a couple of seconds as a **job**: id, status, durable result, and a queue in front of it. Streaming (chapter 5) is for showing tokens to a waiting human; queues are for work nobody should wait on.' },
      ],
    },
    {
      title: 'Idempotency & retries for expensive calls',
      subtopics: ['At-least-once delivery means duplicates', 'Idempotency keys for AI jobs', 'Retryable vs non-retryable errors (429, 5xx, 400)', 'Exponential backoff with jitter & Retry-After', 'Save results before ack (don’t pay twice)'],
      blocks: [
        { type: 'p', text: 'Queues give you **at-least-once** delivery: every job runs one or more times. For a normal job, running twice costs a few milliseconds. For an AI job it can cost dollars (a long agent run), send two emails, or post two different answers, because the model is **non-deterministic**: the second run may not even produce the same output. So the classic SD rule, *make consumers idempotent*, matters more here, not less.' },
        { type: 'p', text: 'An **idempotency key** is a stable id for “this unit of work”. For AI jobs, build it from everything that defines the output: tenant, input id or content hash, prompt version and model. Before calling the model, a worker checks a result store for that key. If the answer is already there, it returns it and skips the call. This doubles as a cheap **result cache** for identical requests.' },
        {
          type: 'iso',
          scene: {
            title: 'Retrying a rate-limited call without paying twice',
            caption: 'Backoff handles transient errors; the idempotency key handles duplicate deliveries.',
            nodes: [
              { id: 'q', kind: 'queue', x: 0, y: 2.2, label: 'Job queue', desc: 'Delivers each job at least once. Duplicates happen on lease expiry, lost acks and redeploys.' },
              { id: 'w1', kind: 'container', x: 2.8, y: 0.6, label: 'Worker A', desc: 'Runs the job: check result store → call model → save result → ack.' },
              { id: 'w2', kind: 'container', x: 2.8, y: 3.8, label: 'Worker B', appear: 4, desc: 'Gets a duplicate delivery of the same job because Worker A’s ack was lost.' },
              { id: 'llm', kind: 'llm', x: 5.6, y: 0.6, label: 'Model API', sub: 'rate limited', desc: 'Returns `429 Too Many Requests` (often with `Retry-After`) when you exceed tokens or requests per minute, and `5xx` / `529` when overloaded.' },
              { id: 'rs', kind: 'cache', x: 5.6, y: 3.8, label: 'Result store', sub: 'key → output', desc: 'Redis or a DB table keyed by idempotency key. Written **before** the queue message is acked.' },
              { id: 'dlq', kind: 'queue', x: 8.2, y: 2.2, label: 'Failed jobs', sub: 'no retry', color: 'red', appear: 5, desc: 'Errors that will never succeed on retry (bad input, context too long) go here immediately instead of burning retries.' },
            ],
            edges: [{ from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }, { from: 'w1', to: 'llm' }, { from: 'w1', to: 'rs' }, { from: 'w2', to: 'rs' }, { from: 'w1', to: 'dlq', dashed: true }],
            steps: [
              { title: 'Compute the key, check the store', text: 'Worker A builds `key = sha256(tenant, doc_hash, prompt_v7, model)` and looks it up. Miss: this work has never been done.', focus: ['q', 'w1', 'rs'], flows: [{ from: 'q', to: 'w1', label: 'job_42' }, { from: 'w1', to: 'rs', label: 'GET key' }], badges: [{ node: 'rs', text: 'MISS', tone: 'info' }] },
              { title: '429: back off', text: 'The provider is at its tokens-per-minute limit and returns `429` with `Retry-After: 4`. This is **transient**, so the worker waits and tries again rather than failing the job.', focus: ['w1', 'llm'], flows: [{ from: 'w1', to: 'llm', label: 'call' }, { from: 'llm', to: 'w1', label: '429', color: 'red' }], badges: [{ node: 'llm', text: '429', tone: 'bad' }] },
              { title: 'Retry with jitter', text: 'Waits are exponential with random jitter (≈1 s, 2 s, 4 s ± random) so a thousand workers do not retry in lockstep. The third try succeeds.', focus: ['w1', 'llm'], flows: [{ from: 'w1', to: 'llm', label: 'retry #3' }, { from: 'llm', to: 'w1', label: '200', color: 'green' }], badges: [{ node: 'w1', text: 'backoff 4.3s', tone: 'warn' }] },
              { title: 'Save, then ack', text: 'The output is written to the result store under the key **first**, then the message is acked. If the worker dies between the two steps, the result is already safe.', focus: ['w1', 'rs', 'q'], flows: [{ from: 'w1', to: 'rs', label: 'SET key', color: 'green' }, { from: 'w1', to: 'q', label: 'ack' }], badges: [{ node: 'rs', text: 'saved', tone: 'good' }] },
              { title: 'Duplicate delivery is free', text: 'The ack got lost, so the queue redelivers job_42 to Worker B. B computes the same key, finds the stored result and returns it: no second model call, no second bill, no second (different) answer.', focus: ['q', 'w2', 'rs'], flows: [{ from: 'q', to: 'w2', label: 'job_42 again', color: 'orange' }, { from: 'w2', to: 'rs', label: 'GET key' }], badges: [{ node: 'rs', text: 'HIT · $0', tone: 'good' }] },
              { title: 'Non-retryable errors fail fast', text: 'A different job gets `400 context_length_exceeded`. Retrying will never fix that, so the worker marks it failed and parks it right away instead of burning 5 retries.', focus: ['w1', 'llm', 'dlq'], flows: [{ from: 'llm', to: 'w1', label: '400', color: 'red' }, { from: 'w1', to: 'dlq', label: 'park' }], badges: [{ node: 'dlq', text: 'no retry', tone: 'bad' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Response', 'Meaning', 'Retry?'],
          rows: [
            ['`429` rate limited', 'You exceeded requests/tokens per minute', 'Yes, honour `Retry-After`, then exponential backoff'],
            ['`500` / `502` / `503`, overloaded (`529` on some APIs)', 'Provider trouble', 'Yes, with backoff; consider a fallback model'],
            ['Timeout', 'No answer in time; the call may still be running and billing', 'Yes, but with the **same** idempotency key'],
            ['`400` bad request, context too long', 'Your input is wrong', 'No: fix the input or fail the job'],
            ['`401` / `403`', 'Auth or permission problem', 'No: page someone'],
            ['Content filtered / refusal', 'Model declined', 'Usually no; maybe route to a human'],
          ],
        },
        { type: 'code', lang: 'python', title: 'idempotent worker with backoff', code: `
RETRYABLE = {429, 500, 502, 503, 529}

def handle(job):
    key = sha256(f"{job.tenant}|{job.doc_hash}|{PROMPT_VERSION}|{MODEL}".encode()).hexdigest()
    if (cached := results.get(key)):          # duplicate delivery or identical request
        return cached

    for attempt in range(6):
        resp = llm.call(model=MODEL, prompt=build_prompt(job))
        if resp.status == 200:
            results.set(key, resp.text)       # 1. persist result ...
            return resp.text                  # 2. ... caller acks the message after this
        if resp.status not in RETRYABLE:
            raise PermanentError(resp.status) # -> failed / DLQ, no more retries
        wait = resp.retry_after or min(60, 2 ** attempt)
        time.sleep(wait + random.uniform(0, wait))   # backoff + jitter
    raise TransientError("gave up")           # queue will redeliver later` },
        { type: 'callout', tone: 'tip', title: 'Checkpoint multi-call jobs', text: 'If a job makes 8 model calls, save each step’s output under `key + step`. A retry after step 6 fails then resumes at step 6 instead of re-paying for steps 1–5. That idea, grown up, is a **durable workflow** (later in this chapter).' },
        { type: 'callout', tone: 'warn', text: 'Retries multiply load. If every layer retries 3 times (client, API, worker), one failing request becomes 27 calls to an already overloaded provider. Retry in **one** place, and cap total retries with a **retry budget** (e.g. retries may be at most 10% of calls).' },
      ],
    },
    {
      title: 'Priority queues & fairness across tenants',
      subtopics: ['Interactive vs batch priority lanes', 'The noisy-neighbour problem', 'Per-tenant queues & weighted fair scheduling', 'Token budgets and concurrency limits per tenant', 'Backpressure & load shedding'],
      blocks: [
        { type: 'p', text: 'In a multi-tenant AI product the scarce resource is not CPU, it is **model capacity**: tokens per minute from your provider, or GPU-seconds on your own cluster. One customer who uploads 50,000 documents can eat all of it, and the 1-message chat request from another customer waits behind them for hours. This is the classic **noisy-neighbour** problem from multi-tenant system design, with a very expensive neighbour.' },
        { type: 'p', text: 'The fixes are borrowed from OS and network schedulers. Put work in **separate lanes by priority** (interactive chat > user-triggered job > nightly batch). Inside a lane, keep **one logical queue per tenant** and let a **fair scheduler** take turns between them (round-robin, or weighted by plan). Then enforce **per-tenant budgets** in tokens per minute and max concurrent jobs, and push back at the front door (HTTP `429` + `Retry-After`) when a tenant is over budget.' },
        {
          type: 'iso',
          scene: {
            title: 'One giant tenant, one tiny tenant, one shared model budget',
            caption: 'A shared FIFO lets the biggest tenant starve everyone. Per-tenant queues plus a fair scheduler fix it.',
            zones: [
              { id: 'zq', x: 3.8, y: -0.4, w: 2, d: 5.6, label: 'per-tenant queues', color: 'indigo', appear: 2 },
            ],
            nodes: [
              { id: 'ta', kind: 'user', x: 0, y: 0, label: 'Tenant A', sub: '50k doc import', desc: 'A big customer running a bulk import. Not urgent, but huge.' },
              { id: 'tb', kind: 'user', x: 0, y: 4, label: 'Tenant B', sub: '1 chat question', desc: 'A small customer whose user is waiting on screen.' },
              { id: 'api', kind: 'gateway', x: 2.2, y: 2.2, label: 'AI gateway', sub: 'quotas', desc: 'Authenticates the tenant, checks its token budget and concurrency limit, then enqueues. Over budget → `429 Retry-After`.' },
              { id: 'fifo', kind: 'queue', x: 4.8, y: 2.2, label: 'Shared FIFO', vanish: 2, color: 'slate', desc: 'One queue for everybody. First in, first out, so B’s job sits behind 50,000 of A’s.' },
              { id: 'qa', kind: 'queue', x: 4.8, y: 0.2, label: 'Queue A', sub: 'batch lane', appear: 2, desc: 'Tenant A’s own backlog. Can be as long as it likes without hurting anyone else.' },
              { id: 'qb', kind: 'queue', x: 4.8, y: 4.2, label: 'Queue B', sub: 'interactive', appear: 2, desc: 'Tenant B’s queue, in the high-priority interactive lane.' },
              { id: 'sch', kind: 'lb', x: 7.2, y: 2.2, label: 'Fair scheduler', sub: 'weighted DRR', appear: 3, desc: 'Picks the next job: strict priority between lanes, weighted round-robin (deficit round-robin) between tenants inside a lane.' },
              { id: 'gpu', kind: 'gpu', x: 9.6, y: 2.2, label: 'Model capacity', sub: '2M tokens/min', desc: 'Your provider quota or your GPU pool. Fixed in the short term, so it must be shared deliberately.' },
            ],
            edges: [
              { from: 'ta', to: 'api' }, { from: 'tb', to: 'api' }, { from: 'api', to: 'fifo' }, { from: 'fifo', to: 'gpu' },
              { from: 'api', to: 'qa' }, { from: 'api', to: 'qb' }, { from: 'qa', to: 'sch' }, { from: 'qb', to: 'sch' }, { from: 'sch', to: 'gpu' },
            ],
            steps: [
              { title: 'Everyone in one line', text: 'Tenant A enqueues 50,000 jobs. A second later Tenant B asks one question. With one shared FIFO, B is job number 50,001.', focus: ['ta', 'tb', 'api', 'fifo'], flows: [{ from: 'ta', to: 'api', label: '50k jobs', speed: 0.8 }, { from: 'api', to: 'fifo', label: 'x50k', speed: 0.8 }, { from: 'tb', to: 'api', label: '1 job' }], badges: [{ node: 'fifo', text: 'depth 50,001', tone: 'bad' }] },
              { title: 'Noisy neighbour', text: 'All model capacity is busy on A’s import. B’s user stares at a spinner; the estimated wait is 3 hours. B’s SLO is broken by somebody else’s traffic.', focus: ['fifo', 'gpu', 'tb'], flows: [{ from: 'fifo', to: 'gpu', label: 'A, A, A…', color: 'orange' }], badges: [{ node: 'tb', text: 'wait ~3h', tone: 'bad' }, { node: 'gpu', text: '100% tenant A', tone: 'warn' }] },
              { title: 'Split by tenant and lane', text: 'The gateway now enqueues into a per-tenant queue, tagged with a lane: A’s import is **batch**, B’s chat is **interactive**.', focus: ['api', 'qa', 'qb'], flows: [{ from: 'api', to: 'qa', label: 'batch' }, { from: 'api', to: 'qb', label: 'interactive' }], badges: [{ node: 'qa', text: '50k', tone: 'info' }, { node: 'qb', text: '1', tone: 'info' }] },
              { title: 'Fair scheduler takes turns', text: 'The scheduler always serves the interactive lane first, then round-robins between tenants in the batch lane, weighted by plan. B’s job runs within seconds; A’s import still makes steady progress.', focus: ['qa', 'qb', 'sch', 'gpu'], flows: [{ from: 'qb', to: 'sch', label: 'B first', color: 'green' }, { from: 'qa', to: 'sch', label: 'A next' }, { from: 'sch', to: 'gpu' }], badges: [{ node: 'tb', text: 'answered in 4s', tone: 'good' }] },
              { title: 'Per-tenant token budget', text: 'Fairness of **jobs** is not fairness of **cost**: one job may be 500 tokens, another 200,000. The gateway meters each tenant’s tokens per minute and caps concurrent jobs (e.g. A may use at most 40% of capacity).', focus: ['api', 'sch'], badges: [{ node: 'api', text: 'A: 800k/800k tpm', tone: 'warn' }, { node: 'sch', text: 'A ≤ 40%', tone: 'info' }] },
              { title: 'Backpressure at the front door', text: 'When A’s queue passes its cap, the gateway answers new A requests with `429 Retry-After: 60` instead of accepting unbounded work. B is unaffected. Rejecting early is kinder than timing out late.', focus: ['ta', 'api', 'tb'], flows: [{ from: 'api', to: 'ta', label: '429', color: 'red' }, { from: 'tb', to: 'api', label: 'chat' }], badges: [{ node: 'ta', text: 'slow down', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'weighted round-robin between tenant queues', code: `
# Deficit round-robin: each tenant earns "credit" per round, spends it on jobs (cost = est. tokens)
WEIGHT = {"enterprise": 3, "pro": 2, "free": 1}
QUANTUM = 10_000  # tokens of credit per weight unit per round

def next_job():
    for lane in ("interactive", "batch"):            # strict priority between lanes
        for tenant in active_tenants(lane):          # rotate through tenants that have work
            deficit[tenant] += QUANTUM * WEIGHT[tenant.plan]
            job = peek(lane, tenant)
            if job and job.est_tokens <= deficit[tenant]:
                deficit[tenant] -= job.est_tokens
                return pop(lane, tenant)
    return None` },
        {
          type: 'compare',
          items: [
            { title: 'Priority lanes', points: ['Separate queues per urgency', 'Interactive always beats batch', 'Risk: batch starves if interactive never empties; reserve a small share for batch'] },
            { title: 'Per-tenant fairness', points: ['One logical queue per tenant', 'Round-robin or weighted (by plan) between them', 'Big tenants slow down only themselves'] },
            { title: 'Budgets & backpressure', points: ['Tokens/min and max concurrency per tenant', 'Enforced at the gateway, before work is queued', '`429 Retry-After` instead of unbounded queues'] },
          ],
        },
        { type: 'callout', tone: 'sde', text: 'Thousands of tenants means thousands of queues, which most brokers dislike. A common trick: one physical queue per lane, plus a small Redis structure (a sorted set per lane of “tenants with work”, and a list per tenant) that the scheduler reads. Same fairness, a handful of real queues.' },
      ],
    },
    {
      title: 'Batch inference',
      subtopics: ['When batch beats real-time', 'Provider batch APIs (cheaper, slower)', 'Self-hosted offline batch on GPUs', 'Sharding, manifests & checkpointing big jobs', 'Throughput vs latency trade-off'],
      blocks: [
        { type: 'p', text: 'Many AI workloads have no human waiting: classify last night’s 1 million support tickets, re-embed a document corpus after changing the embedding model, generate product descriptions for a catalogue, run an eval suite. For these, **throughput and cost matter, latency does not**. That is exactly the batch-processing trade-off from data-intensive system design (think MapReduce or Spark): give up fast answers to get cheap, efficient bulk work.' },
        { type: 'p', text: 'You have two ways to run it. **Provider batch APIs**: upload a file of requests (usually JSONL, one request per line) and collect results later. Major providers price these at roughly **half** the normal per-token cost, in exchange for a completion window of up to about 24 hours. **Self-hosted offline batch**: run an engine like vLLM in offline mode over your own GPUs with very large batches; with no latency target the GPU can be kept near 100% busy, which is where self-hosting is cheapest.' },
        {
          type: 'iso',
          scene: {
            title: 'Classifying 1M tickets overnight, with a shard that fails',
            caption: 'Split, track every shard in a manifest, run cheaply, retry only what failed, merge.',
            nodes: [
              { id: 'src', kind: 'bucket', x: 0, y: 2.4, label: 'Raw tickets', sub: '1M rows', desc: 'Yesterday’s support tickets exported to object storage (S3 / GCS).' },
              { id: 'split', kind: 'pipeline', x: 2.4, y: 2.4, label: 'Splitter', sub: 'Spark / script', desc: 'Turns the export into shards of ~10k requests each, written as JSONL files with a `custom_id` per line so results can be joined back.' },
              { id: 'man', kind: 'db', x: 2.4, y: 5, label: 'Manifest', sub: 'shard → state', desc: 'A small table: one row per shard with state `pending / submitted / done / failed`, attempt count and output location. This is your checkpoint.' },
              { id: 's1', kind: 'doc', x: 4.8, y: 0.4, label: 'Shard 001', desc: '10,000 JSONL lines like `{"custom_id": "t-81", "body": {...}}`.' },
              { id: 's2', kind: 'doc', x: 4.8, y: 2.6, label: 'Shard 002', desc: 'Another 10k requests.' },
              { id: 's3', kind: 'doc', x: 4.8, y: 4.8, label: 'Shard 100', desc: '…and so on, 100 shards in total.' },
              { id: 'bapi', kind: 'llm', x: 7.4, y: 1, label: 'Batch API', sub: '~50% price', desc: 'Provider batch endpoint: upload a file, poll the batch status, download a results file. Results may arrive out of order, hence `custom_id`.' },
              { id: 'gpu', kind: 'gpu', x: 7.4, y: 4, label: 'Offline vLLM', sub: 'own GPUs', desc: 'Alternative path: your own GPUs running an engine in offline mode with huge batches. No latency target, so utilisation can sit at 90%+.' },
              { id: 'out', kind: 'bucket', x: 10, y: 3, label: 'Results', sub: 'labels table', desc: 'Per-shard result files merged into a table (e.g. Parquet) keyed by ticket id.' },
            ],
            edges: [
              { from: 'src', to: 'split' }, { from: 'split', to: 'man', dashed: true }, { from: 'split', to: 's1' }, { from: 'split', to: 's2' }, { from: 'split', to: 's3' },
              { from: 's1', to: 'bapi' }, { from: 's2', to: 'bapi' }, { from: 's3', to: 'gpu' }, { from: 'bapi', to: 'out' }, { from: 'gpu', to: 'out' },
            ],
            steps: [
              { title: 'Nobody is waiting', text: 'A nightly job must label 1M tickets by topic and urgency by 9 am. Done in real time this would cost full price and hammer the shared rate limit that chat users need.', focus: ['src'], badges: [{ node: 'src', text: '1M · 400M tokens', tone: 'info' }] },
              { title: 'Split into shards', text: 'The splitter writes 100 shard files of 10k requests and a manifest row per shard. Small shards mean a failure only costs one shard, not the whole night.', focus: ['src', 'split', 'man', 's1', 's2', 's3'], flows: [{ from: 'src', to: 'split' }, { from: 'split', to: 's1' }, { from: 'split', to: 's2' }, { from: 'split', to: 's3' }, { from: 'split', to: 'man', label: '100 × pending' }] },
              { title: 'Path A: provider batch API', text: 'Shards are uploaded as batch jobs. They run on the provider’s spare capacity at about half price, do not count against your real-time rate limit, and finish within hours.', focus: ['s1', 's2', 'bapi'], flows: [{ from: 's1', to: 'bapi', label: 'upload' }, { from: 's2', to: 'bapi', label: 'upload' }], badges: [{ node: 'bapi', text: '−50% cost', tone: 'good' }] },
              { title: 'Path B: your own GPUs, flat out', text: 'If you self-host, offline mode packs hundreds of sequences per batch. Per-token cost falls dramatically because the GPU is never idle waiting for traffic.', focus: ['s3', 'gpu'], flows: [{ from: 's3', to: 'gpu', label: 'batch 512' }], badges: [{ node: 'gpu', text: 'util 95%', tone: 'good' }] },
              { title: 'One shard fails', text: 'Shard 002’s batch expires with 300 errored lines (malformed input, a few timeouts). The manifest marks it `partial`; the other 99 shards are untouched.', focus: ['s2', 'bapi', 'man'], down: ['s2'], badges: [{ node: 'man', text: '002: partial', tone: 'bad' }, { node: 's2', text: '300 errors', tone: 'bad' }] },
              { title: 'Retry only what failed, then merge', text: 'A re-run picks only the failed `custom_id`s from shard 002 into a small new shard. When every manifest row is `done`, results are merged into one labels table and the job reports success.', focus: ['man', 'bapi', 'gpu', 'out'], flows: [{ from: 'bapi', to: 'out', label: 'results', color: 'green' }, { from: 'gpu', to: 'out', label: 'results', color: 'green' }], badges: [{ node: 'out', text: '1M labelled', tone: 'good' }, { node: 'man', text: '100/100 done', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'one line per request, joined back by custom_id', code: `
# shard_002.jsonl : the request file uploaded to a batch API
{"custom_id": "ticket-81", "body": {"model": "small-model", "messages": [{"role": "user", "content": "Classify: My invoice is wrong..."}]}}
{"custom_id": "ticket-82", "body": {"model": "small-model", "messages": [{"role": "user", "content": "Classify: App crashes on login..."}]}}

# later: results arrive in any order, so join on custom_id, never on line number
for line in open("shard_002_results.jsonl"):
    r = json.loads(line)
    if r.get("error"):
        failed.append(r["custom_id"])        # -> small retry shard
    else:
        labels[r["custom_id"]] = parse_label(r["response"])` },
        {
          type: 'table',
          head: ['', 'Real-time', 'Provider batch', 'Self-hosted offline'],
          rows: [
            ['Latency', 'Seconds', 'Minutes to ~24 h', 'As long as the run takes'],
            ['Cost per token', 'Full price', '≈ half price', 'Lowest at high utilisation (you pay for GPUs)'],
            ['Rate-limit impact', 'Uses your shared quota', 'Separate pool', 'None (your hardware)'],
            ['Use for', 'Chat, agents, user-facing', 'Nightly classification, evals, backfills', 'Huge recurring jobs, re-embedding, synthetic data'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Ask “does a human wait for this?” for every AI feature. A surprising amount of traffic (summaries of yesterday’s meetings, weekly reports, tagging) can move to batch for an instant ~50% saving and less pressure on interactive rate limits.' },
      ],
    },
    {
      title: 'Workflow DAGs for multi-step AI pipelines',
      subtopics: ['Pipelines as DAGs (parse → chunk → embed → index)', 'Durable execution vs plain queues', 'Fan-out / fan-in', 'Resuming from the last completed step', 'Human-in-the-loop steps'],
      blocks: [
        { type: 'p', text: 'Real AI pipelines are not one call. Ingesting a document is *parse PDF → split into chunks → embed every chunk → write to the vector index → update search metadata*. Some steps fan out (300 chunks embedded in parallel) and fan back in. Some wait for a human. Wiring this up with raw queues means hand-coding state machines, retries and “where was I?” logic in every worker. A **workflow engine** gives you that for free.' },
        { type: 'p', text: 'A workflow is a **DAG** (directed acyclic graph) of steps. **Durable execution** engines such as Temporal (or AWS Step Functions, or Airflow / Dagster for scheduled data pipelines) record every completed step in an **event history**. If a worker dies, another worker replays the history, skips the steps that already finished, and continues from the exact point of failure. Your code looks like a normal function with `await`s; the engine makes it survive crashes, deploys and week-long waits. This is the *Workflows & durable execution* concept from the SD track applied to AI.' },
        {
          type: 'iso',
          scene: {
            title: 'A durable ingestion workflow: fan-out, crash, resume, human approval',
            caption: 'The event history is the checkpoint. Finished steps are never paid for twice.',
            zones: [
              { id: 'zw', x: 6.4, y: -0.6, w: 2.2, d: 4.6, label: 'embedding workers', color: 'purple' },
            ],
            nodes: [
              { id: 'up', kind: 'doc', x: 0, y: 2, label: 'New document', sub: 'policy.pdf', desc: 'A file uploaded by a tenant; its arrival starts a workflow run `ingest(doc_77)`.' },
              { id: 'eng', kind: 'pipeline', x: 2.4, y: 2, label: 'Workflow engine', sub: 'Temporal-style', desc: 'Schedules each step (an **activity**), applies retries and timeouts, and appends every result to the history.' },
              { id: 'hist', kind: 'db', x: 2.4, y: 4.6, label: 'Event history', sub: 'append-only', desc: 'Durable log: `parse completed`, `chunk 1..300 scheduled`, `embed 1..180 completed`... Replaying it rebuilds the workflow state after any crash.' },
              { id: 'parse', kind: 'server', x: 4.8, y: 0, label: 'Parse & chunk', desc: 'CPU worker: extracts text from the PDF (OCR if needed) and splits it into ~300 chunks.' },
              { id: 'e1', kind: 'gpu', x: 7.4, y: 0.2, label: 'Embed worker 1', desc: 'Calls the embedding model for a batch of chunks.' },
              { id: 'e2', kind: 'gpu', x: 7.4, y: 2.8, label: 'Embed worker 2', desc: 'Another embedding worker; activities are spread across both.' },
              { id: 'vec', kind: 'vector', x: 9.8, y: 1.6, label: 'Vector index', desc: 'Receives all chunk vectors once the fan-in completes (see chapter 3 for retrieval).' },
              { id: 'rev', kind: 'user', x: 4.8, y: 4.8, label: 'Reviewer', sub: 'compliance', appear: 5, desc: 'For sensitive document types the workflow pauses until a human approves publishing.' },
            ],
            edges: [
              { from: 'up', to: 'eng' }, { from: 'eng', to: 'hist' }, { from: 'eng', to: 'parse' }, { from: 'eng', to: 'e1' }, { from: 'eng', to: 'e2' },
              { from: 'e1', to: 'vec' }, { from: 'e2', to: 'vec' }, { from: 'eng', to: 'rev', dashed: true },
            ],
            steps: [
              { title: 'Start a run', text: 'The upload triggers `ingest(doc_77)`. The engine writes `WorkflowStarted` to the history. The run id is also the idempotency key: uploading twice does not start two runs.', focus: ['up', 'eng', 'hist'], flows: [{ from: 'up', to: 'eng', label: 'start' }, { from: 'eng', to: 'hist', label: 'started' }] },
              { title: 'Step 1: parse and chunk', text: 'The engine schedules the parse activity. When it returns 300 chunks, the result is appended to the history.', focus: ['eng', 'parse', 'hist'], flows: [{ from: 'eng', to: 'parse', label: 'parse' }, { from: 'parse', to: 'eng', label: '300 chunks' }, { from: 'eng', to: 'hist', label: 'completed' }], badges: [{ node: 'parse', text: 'done ✓', tone: 'good' }] },
              { title: 'Fan-out', text: 'The workflow starts 30 embedding activities of 10 chunks each, in parallel across both workers, each with its own retry policy.', focus: ['eng', 'e1', 'e2'], flows: [{ from: 'eng', to: 'e1', label: '15 batches' }, { from: 'eng', to: 'e2', label: '15 batches' }], badges: [{ node: 'eng', text: '30 in flight', tone: 'info' }] },
              { title: 'A worker crashes', text: 'Embed worker 2 dies halfway. Its activities hit their heartbeat timeout, and the engine reschedules just those batches on worker 1. Parsing is **not** re-run: the history says it is done.', focus: ['e2', 'e1', 'eng', 'hist'], down: ['e2'], flows: [{ from: 'eng', to: 'e1', label: 'retry 7 batches', color: 'orange' }], badges: [{ node: 'hist', text: 'parse ✓ skip', tone: 'good' }] },
              { title: 'Fan-in and index', text: 'When all 30 activities have completed, the workflow continues past its `await gather(...)` and upserts 300 vectors into the index.', focus: ['e1', 'vec', 'eng'], flows: [{ from: 'e1', to: 'vec', label: 'upsert 300', color: 'green' }], badges: [{ node: 'vec', text: '300 vectors', tone: 'good' }] },
              { title: 'Wait for a human, for days', text: 'The document is tagged “legal”, so the workflow waits for an `approve` **signal**. Waiting costs nothing: no thread or pod is held. Two days later the reviewer clicks approve and the run finishes.', focus: ['eng', 'rev', 'hist'], flows: [{ from: 'rev', to: 'eng', label: 'signal: approve', color: 'green' }], badges: [{ node: 'eng', text: 'waiting 2d', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'the whole pipeline as one durable function (Temporal Python SDK)', code: `
@workflow.defn
class IngestDocument:
    @workflow.run
    async def run(self, doc_id: str) -> None:
        retry = RetryPolicy(maximum_attempts=5, backoff_coefficient=2.0)
        chunks = await workflow.execute_activity(parse_and_chunk, doc_id,
                    start_to_close_timeout=timedelta(minutes=10), retry_policy=retry)

        # fan-out: one activity per batch of 10 chunks, fan-in with gather
        batches = [chunks[i:i + 10] for i in range(0, len(chunks), 10)]
        vectors = await asyncio.gather(*[
            workflow.execute_activity(embed_batch, b, start_to_close_timeout=timedelta(minutes=2),
                                      retry_policy=retry) for b in batches])

        await workflow.execute_activity(upsert_vectors, (doc_id, vectors),
                    start_to_close_timeout=timedelta(minutes=5))
        if await workflow.execute_activity(needs_review, doc_id, start_to_close_timeout=timedelta(seconds=30)):
            await workflow.wait_condition(lambda: self.approved)   # may wait for days

    @workflow.signal
    def approve(self) -> None:
        self.approved = True` },
        {
          type: 'compare',
          items: [
            { title: 'Plain queues + workers', points: ['Simple, everyone knows them', 'You hand-code state, retries, “resume from step N”', 'Fine for one-step jobs'] },
            { title: 'Durable execution (Temporal, Step Functions)', points: ['Workflow code = the DAG', 'Event history makes every step resumable', 'Built-in timers, signals, human waits', 'Great for agent runs and ingestion'] },
            { title: 'Scheduled DAGs (Airflow, Dagster)', points: ['Time- or data-triggered batch pipelines', 'Strong at backfills and data lineage', 'Less suited to per-request, low-latency runs'] },
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Workflow code must be **deterministic** because it is replayed. Never call the LLM, read the clock or use `random` directly inside the workflow function; do it inside an activity, whose result is recorded. A model call in workflow code would produce a different answer on every replay.' },
      ],
    },
    {
      title: 'Webhooks & callbacks',
      subtopics: ['Polling vs webhooks vs streaming', 'Signing payloads (HMAC) & verifying them', 'Delivery retries & receiver idempotency', 'Transactional outbox for reliable events', 'Pub/sub fan-out of job events'],
      blocks: [
        { type: 'p', text: 'When an async job finishes, someone needs to know. **Polling** (`GET /jobs/{id}` every few seconds) is simple and robust but wasteful. **Streaming** (SSE, chapter 5) suits a user watching a screen. For server-to-server integrations, the standard is a **webhook**: your platform sends an HTTP `POST` to a URL the customer registered, saying “job 42 is done, here is the result link”.' },
        { type: 'p', text: 'Webhooks are deceptively hard to get right. The customer’s endpoint will sometimes be down, slow, or return 500. You might send the event twice. Someone might forge a call to their endpoint pretending to be you. The solutions are textbook messaging patterns: a **transactional outbox** so the event is never lost, **retries with backoff** for delivery, an **event id** so the receiver can dedupe, and an **HMAC signature** so the receiver can verify it came from you.' },
        {
          type: 'iso',
          scene: {
            title: 'Reliable job-done webhooks with a customer outage',
            caption: 'Outbox in the same transaction, signed delivery, retries, dedupe on the receiver, and pub/sub for internal consumers.',
            zones: [
              { id: 'zc', x: 6.6, y: -0.4, w: 4, d: 2.6, label: 'customer’s system', color: 'orange' },
            ],
            nodes: [
              { id: 'w', kind: 'container', x: 0, y: 2.2, label: 'AI worker', desc: 'Finishes job_42 and must record the result and announce it.' },
              { id: 'db', kind: 'db', x: 2.4, y: 2.2, label: 'Jobs + outbox', sub: 'one transaction', desc: 'The job row update and an `outbox` row (`event_id`, type `job.completed`, payload) are written in the **same** DB transaction: both or neither.' },
              { id: 'disp', kind: 'server', x: 4.8, y: 2.2, label: 'Dispatcher', sub: 'signs & retries', desc: 'Reads unsent outbox rows, signs each payload with the tenant’s secret (HMAC-SHA256), POSTs it, and schedules retries on failure.' },
              { id: 'ep', kind: 'server', x: 7.4, y: 0.6, label: 'Customer URL', sub: '/hooks/ai', desc: 'The customer’s endpoint. Must verify the signature, dedupe by `event_id`, and reply `2xx` fast (do heavy work async).' },
              { id: 'seen', kind: 'cache', x: 9.8, y: 0.6, label: 'Seen event ids', desc: 'Customer-side store of processed `event_id`s so a duplicate delivery is ignored.' },
              { id: 'bus', kind: 'queue', x: 4.8, y: 4.8, label: 'Event bus', sub: 'job.completed', appear: 5, desc: 'Internal pub/sub topic (Kafka, SNS, Pub/Sub). Many internal services subscribe without the worker knowing about them.' },
              { id: 'mail', kind: 'server', x: 7.6, y: 5.2, label: 'Email notifier', appear: 5, desc: 'Subscribes to `job.completed` and emails the user.' },
              { id: 'bill', kind: 'server', x: 10, y: 3.8, label: 'Usage billing', appear: 5, desc: 'Subscribes to the same event to record tokens used for invoicing.' },
            ],
            edges: [
              { from: 'w', to: 'db' }, { from: 'db', to: 'disp' }, { from: 'disp', to: 'ep' }, { from: 'ep', to: 'seen' },
              { from: 'disp', to: 'bus' }, { from: 'bus', to: 'mail' }, { from: 'bus', to: 'bill' },
            ],
            steps: [
              { title: 'Result and event, atomically', text: 'The worker updates `jobs` and inserts an outbox row in one transaction. There is no moment where the job is done but the event is forgotten (or the event sent for a job that rolled back).', focus: ['w', 'db'], flows: [{ from: 'w', to: 'db', label: 'COMMIT' }], badges: [{ node: 'db', text: 'outbox: evt_9', tone: 'info' }] },
              { title: 'Sign and send', text: 'The dispatcher picks up `evt_9`, computes `HMAC(secret, timestamp + body)`, and POSTs it with headers `X-Signature` and `X-Timestamp`.', focus: ['db', 'disp', 'ep'], flows: [{ from: 'db', to: 'disp', label: 'evt_9' }, { from: 'disp', to: 'ep', label: 'POST signed' }] },
              { title: 'Customer is down', text: 'The endpoint returns `503`. The dispatcher keeps the outbox row unsent and schedules retries with growing gaps: 1 min, 5 min, 30 min, 2 h… for up to a day or two.', focus: ['disp', 'ep'], down: ['ep'], flows: [{ from: 'ep', to: 'disp', label: '503', color: 'red' }], badges: [{ node: 'disp', text: 'retry in 5m', tone: 'warn' }] },
              { title: 'Delivered, verified, deduped', text: 'The endpoint is back. It recomputes the HMAC, rejects timestamps older than 5 minutes (replay protection), checks `evt_9` is new, processes it and returns `200`.', focus: ['disp', 'ep', 'seen'], flows: [{ from: 'disp', to: 'ep', label: 'POST evt_9' }, { from: 'ep', to: 'seen', label: 'SETNX evt_9' }, { from: 'ep', to: 'disp', label: '200', color: 'green' }], badges: [{ node: 'ep', text: 'sig ✓', tone: 'good' }] },
              { title: 'Duplicate? Ignored.', text: 'A network blip means the dispatcher never saw the `200`, so it sends `evt_9` again. The receiver finds it in its seen-set and returns `200` without doing anything.', focus: ['disp', 'ep', 'seen'], flows: [{ from: 'disp', to: 'ep', label: 'evt_9 again', color: 'orange' }], badges: [{ node: 'seen', text: 'dup → skip', tone: 'good' }] },
              { title: 'Internal fan-out with pub/sub', text: 'The same event also goes to an internal topic. Email and billing subscribe independently; adding a new consumer tomorrow needs no change to the worker.', focus: ['disp', 'bus', 'mail', 'bill'], flows: [{ from: 'disp', to: 'bus', label: 'publish' }, { from: 'bus', to: 'mail' }, { from: 'bus', to: 'bill' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'verifying a webhook on the receiving side', code: `
import hmac, hashlib, time

def verify(body: bytes, sig_header: str, ts_header: str, secret: bytes) -> bool:
    if abs(time.time() - int(ts_header)) > 300:          # reject replays older than 5 min
        return False
    expected = hmac.new(secret, ts_header.encode() + b"." + body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig_header)    # constant-time compare

@app.post("/hooks/ai")
def on_event(req):
    if not verify(req.body, req.headers["X-Signature"], req.headers["X-Timestamp"], SECRET):
        return 401
    evt = json.loads(req.body)
    if not redis.set(f"evt:{evt['id']}", 1, nx=True, ex=7 * 86400):
        return 200                                       # already processed: ack and ignore
    enqueue(process_event, evt)                          # do the heavy work async, reply fast
    return 200` },
        { type: 'callout', tone: 'sde', text: 'Always offer **both** webhooks and a polling endpoint. Webhooks give low latency; polling is the safety net when a customer’s endpoint was down longer than your retry window. Also give customers a “replay events since X” API: support tickets about missed webhooks go away.' },
      ],
    },
    {
      title: 'Dead letters & poison prompts',
      subtopics: ['Poison messages in AI systems', 'Max attempts & dead-letter queues (DLQ)', 'Classifying failures (input, model, infra)', 'Inspecting, fixing & redriving', 'Alerting on DLQ depth and age'],
      blocks: [
        { type: 'p', text: 'A **poison message** is a job that fails every time it runs. In classic systems it is a malformed record. In AI systems there are new kinds: a 900-page PDF that blows past the context window, an input that makes the model loop until it hits max tokens, an image the vision model cannot decode, a prompt that reliably triggers a content-filter refusal, or output that never passes your JSON schema. Retrying these forever wastes money and, on an ordered queue, blocks everything behind them.' },
        { type: 'p', text: 'The standard answer is a **dead-letter queue (DLQ)**: after N failed attempts (say 3), the broker moves the message to a separate queue instead of retrying it again. The main queue keeps flowing; the DLQ becomes a to-do list for engineers. Store the **reason** with each dead letter (error code, attempt count, prompt version, model) so you can group them, fix the root cause, and **redrive** them back to the main queue.' },
        {
          type: 'iso',
          scene: {
            title: 'A poison prompt gets parked, alerted on, fixed and redriven',
            caption: 'Fail a few times, then step aside. Never let one bad job hold the line.',
            nodes: [
              { id: 'q', kind: 'queue', x: 0, y: 2, label: 'Main queue', desc: 'Normal jobs plus one poison job: a 900-page scanned PDF (~400k tokens).' },
              { id: 'w', kind: 'container', x: 2.6, y: 2, label: 'Worker', desc: 'Builds the prompt and calls the model. Increments the attempt count on every failure.' },
              { id: 'llm', kind: 'llm', x: 5.2, y: 0.2, label: 'Model', sub: '128k context', desc: 'Rejects any prompt larger than its context window with a `400` error.' },
              { id: 'dlq', kind: 'queue', x: 5.2, y: 3.8, label: 'Dead letters', sub: 'reason attached', color: 'red', desc: 'Holds failed jobs with metadata: `error=context_length_exceeded`, `attempts=3`, `prompt=v7`, `model=...`.' },
              { id: 'mon', kind: 'monitor', x: 7.8, y: 3.8, label: 'Alerts', sub: 'DLQ depth > 0', desc: 'Alerts on DLQ depth and on the age of the oldest dead letter, plus a dashboard grouping DLQ items by error type.' },
              { id: 'eng', kind: 'user', x: 7.8, y: 1, label: 'On-call engineer', desc: 'Inspects the dead letters, finds the root cause, ships a fix and redrives.' },
            ],
            edges: [{ from: 'q', to: 'w' }, { from: 'w', to: 'llm' }, { from: 'w', to: 'dlq' }, { from: 'dlq', to: 'mon' }, { from: 'mon', to: 'eng' }, { from: 'dlq', to: 'q', dashed: true }],
            steps: [
              { title: 'A poison job arrives', text: 'Among thousands of normal jobs is a 900-page scan. Nothing about it looks special at enqueue time.', focus: ['q'], badges: [{ node: 'q', text: '400k-token doc', tone: 'warn' }] },
              { title: 'Attempt 1 fails', text: 'The worker sends the whole document; the model answers `400 context_length_exceeded`. In other versions of this story the worker runs out of memory or the call times out after 10 minutes.', focus: ['w', 'llm'], flows: [{ from: 'q', to: 'w', label: 'job_13' }, { from: 'w', to: 'llm', label: '400k tokens' }, { from: 'llm', to: 'w', label: '400', color: 'red' }], badges: [{ node: 'w', text: 'attempt 1/3', tone: 'bad' }] },
              { title: 'Same failure, again and again', text: 'Retries 2 and 3 fail identically. Without a limit this job would loop forever and, on a FIFO or Kafka partition, stall every job behind it.', focus: ['q', 'w', 'llm'], flows: [{ from: 'q', to: 'w', label: 'redeliver', color: 'orange' }, { from: 'llm', to: 'w', label: '400', color: 'red' }], badges: [{ node: 'w', text: 'attempt 3/3', tone: 'bad' }] },
              { title: 'Parked in the DLQ', text: 'Max attempts reached: the job moves to the dead-letter queue with its error reason. The main queue immediately carries on with the next job.', focus: ['w', 'dlq', 'q'], flows: [{ from: 'w', to: 'dlq', label: 'dead-letter' }, { from: 'q', to: 'w', label: 'next job', color: 'green' }], badges: [{ node: 'dlq', text: '1 · context_len', tone: 'bad' }] },
              { title: 'Alert and inspect', text: 'An alert fires on DLQ depth. The dashboard groups dead letters by error: 37 jobs, all `context_length_exceeded`, all huge PDFs. That is a bug, not bad luck.', focus: ['dlq', 'mon', 'eng'], flows: [{ from: 'dlq', to: 'mon' }, { from: 'mon', to: 'eng', label: 'page' }], badges: [{ node: 'mon', text: 'DLQ = 37', tone: 'warn' }] },
              { title: 'Fix and redrive', text: 'The team ships map-reduce summarisation (summarise chunks, then summarise the summaries) for large docs, then **redrives** the 37 jobs to the main queue. All succeed; the DLQ is empty.', focus: ['eng', 'dlq', 'q', 'w'], flows: [{ from: 'dlq', to: 'q', label: 'redrive 37', color: 'green' }, { from: 'q', to: 'w' }], badges: [{ node: 'dlq', text: '0', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'SQS: move to DLQ after 3 receives', code: `
# CloudFormation-style: main queue with a redrive policy
JobsQueue:
  Type: AWS::SQS::Queue
  Properties:
    VisibilityTimeout: 900          # longer than the slowest job (15 min)
    RedrivePolicy:
      deadLetterTargetArn: !GetAtt JobsDLQ.Arn
      maxReceiveCount: 3            # 3 failed attempts -> dead letter
JobsDLQ:
  Type: AWS::SQS::Queue
  Properties:
    MessageRetentionPeriod: 1209600 # keep dead letters 14 days` },
        {
          type: 'table',
          head: ['Failure class', 'AI examples', 'What to do'],
          rows: [
            ['Bad input', 'Too many tokens, corrupt file, unsupported language', 'Fail fast (no retries), tell the user, or pre-process (chunk, OCR)'],
            ['Model behaviour', 'Invalid JSON after repair attempts, refusal, endless output', 'Retry once with a stricter prompt or another model, then DLQ'],
            ['Transient infra', '429, 503, timeouts', 'Backoff and retry; DLQ only after the retry budget is spent'],
            ['Bug in your code', 'Prompt template crash, parser exception', 'DLQ, alert, fix, redrive'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'A DLQ nobody looks at is just a slower trash can. Alert on it, group it by reason, and make **redrive** a one-click (or one-command) operation.' },
      ],
    },
  ],
  sde: [
    'Any AI endpoint that can take more than a few seconds should return `202` + a job id; design the job table (status, result URI, error, attempts, prompt/model version) before writing the prompt.',
    'Build every AI job’s idempotency key from tenant + input hash + prompt version + model, and write results before acking, so redeliveries and retries never pay twice.',
    'Autoscale AI workers on **queue depth** (KEDA) and cap them at your provider’s rate limit; alert on the **age of the oldest message**, not CPU.',
    'In design reviews, ask “what happens when one tenant submits 100× normal volume?” and point to the per-tenant queue, fair scheduler and token budget that answer it.',
    'Move non-interactive AI work (nightly tagging, backfills, eval runs) to provider batch APIs or offline GPU batch for roughly half the cost.',
    'Use a durable workflow engine for multi-step pipelines and agent runs, and keep LLM calls inside activities so replays stay deterministic.',
    'Ship webhooks with an outbox, HMAC signatures, retries and event ids, plus a polling endpoint as a fallback.',
    'Configure a DLQ with max attempts on every queue, alert on its depth, and record the error reason with each dead letter.',
  ],
  project: 'Build a “summarise this PDF” service: FastAPI returns 202 + job id, SQS (or Redis Streams) feeds workers that call an LLM with idempotency keys and backoff, KEDA scales workers on queue depth, a DLQ catches oversized documents, and a signed webhook announces completion.',
  tools: 'SQS / RabbitMQ / Redis Streams / Kafka, Celery or BullMQ, KEDA, Temporal / AWS Step Functions, Airflow / Dagster, provider batch APIs, vLLM offline mode',
};

export default chapter;
