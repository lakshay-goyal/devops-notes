import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'interview-framework',
  track: 'sd',
  order: 19,
  title: 'Interview framework & review',
  why: 'Structure beats knowledge in a 45-minute interview.',
  level: 'Practice',
  duration: 'Ongoing',
  tldr:
    'A system design interview is not a quiz with one right answer; it is a 45-minute simulation of designing something with a colleague. Interviewers score **how** you think: do you clarify before building, size the problem, make choices and explain their trade-offs, and find your own design’s weak spots? A fixed 7-step framework keeps you from rambling or freezing, and the same habits make your real design docs and reviews better.',
  analogy:
    'Like a doctor’s consultation: ask about symptoms (requirements), take measurements (estimates), form a diagnosis (high-level design), run specific tests (deep dives) and explain the risks of the treatment (trade-offs). Jumping straight to surgery is how you fail.',
  topics: [
    {
      title: 'The framework',
      subtopics: ['1. Clarify requirements (5 min)', '2. Estimate scale', '3. Define APIs', '4. Data model', '5. High-level diagram', '6. Deep dive 1–2 components', '7. Bottlenecks, failures, trade-offs'],
      blocks: [
        { type: 'p', text: 'The prompt is deliberately vague ("design a notification system") because the interviewer wants to see you turn ambiguity into a plan. The framework below is a checklist that fits in 45 minutes. You will not always do every step at the same depth, but walking through them in order shows structure, and structure is most of the score.' },
        {
          type: 'table',
          head: ['Step', 'Time', 'What you produce', 'Typical questions'],
          rows: [
            ['1. Clarify requirements (5 min)', '~5 min', 'A short list of functional + non-functional requirements, and what is out of scope', 'Who are the users? Core features? Read or write heavy? Latency, availability, consistency needs?'],
            ['2. Estimate scale', '~3 min', 'Requests/s (avg + peak), storage per year, bandwidth', 'How many daily users? Actions per user? Object size? Retention?'],
            ['3. Define APIs', '~4 min', '3–5 endpoints with inputs and outputs', 'What does the client call? Sync or async? Pagination? Idempotency?'],
            ['4. Data model', '~4 min', 'Main entities, keys, and the database choice', 'Which queries dominate? What is the partition key? SQL or NoSQL?'],
            ['5. High-level diagram', '~8 min', 'Boxes and arrows covering every requirement end to end', 'Does every feature have a path? Where is state? What is stateless?'],
            ['6. Deep dive 1–2 components', '~12 min', 'Detailed design of the hardest / most interesting parts', 'How exactly does fan-out / matching / dedupe work? What algorithm?'],
            ['7. Bottlenecks, failures, trade-offs', '~6 min', 'What breaks at 10×, what happens when X dies, what you would change', 'Single points of failure? Hot keys? What did you trade away?'],
          ],
        },
        { type: 'p', text: '**1. Clarify requirements.** Split them into *functional* (what it does: "send push, SMS and email; users can opt out per channel") and *non-functional* (how well: "10M notifications/day, no duplicates, delivered within 30 s, highly available"). Also say what you will **not** design ("analytics dashboards are out of scope"). Five minutes here saves you from designing the wrong system for 40.' },
        { type: 'p', text: '**2. Estimate scale.** Rough numbers decide the architecture: 50 requests/s fits on one Postgres; 500k/s needs sharding and caching. Round aggressively (a day ≈ 100k seconds), state assumptions out loud, and only compute numbers that will change a decision.' },
        { type: 'code', lang: 'python', title: 'back-of-the-envelope in 30 seconds', code: `
daily = 10_000_000                  # notifications per day (stated assumption)
avg_rps  = daily / 100_000          # ~100/s   (1 day ≈ 86,400 s, round to 100k)
peak_rps = avg_rps * 10             # ~1,000/s (marketing blasts are spiky)
log_row  = 500                      # bytes per delivery-log row
storage_per_year = daily * 365 * log_row   # ~1.8 TB/year -> one DB is fine, partition by month
# Decision: a queue absorbs peaks; storage is NOT the hard part; duplicates and provider failures are.` },
        { type: 'p', text: '**3. Define APIs.** A few endpoints make the scope concrete and expose hidden questions (is this sync or async? who generates IDs?). **4. Data model.** List the main entities and, more importantly, the access pattern each must serve; that decides keys and database type.' },
        { type: 'code', lang: 'bash', title: 'APIs and data model, as you would write them on the board', code: `
POST /v1/notifications            # async: returns 202 + notification_id
  { user_id, template_id, params, channels: ["push","email"], idempotency_key }
GET  /v1/notifications/{id}       # status per channel: queued | sent | delivered | failed
PUT  /v1/users/{id}/preferences   # { push: true, sms: false, quiet_hours: "22-07" }

# Tables
preferences (user_id PK, channel flags, quiet_hours)          -- read on every send, cache it
templates   (template_id PK, channel, body, version)
delivery_log(notification_id, channel, status, provider_msg_id, updated_at)
             PARTITION BY month                                 -- write-heavy, time-ordered` },
        { type: 'p', text: '**5. High-level diagram.** Draw the simplest set of boxes that satisfies every requirement end to end, then walk one request through it. **6. Deep dive.** Pick the 1–2 components that are hardest or that the interviewer cares about (ask: "should I go deeper on dedupe or on provider failover?") and go to algorithm level. **7. Bottlenecks, failures, trade-offs.** Attack your own design: what is the single point of failure, what breaks at 10× load, what did you sacrifice and why. The scene below runs all seven steps on one problem.' },
        {
          type: 'iso',
          scene: {
            title: 'The 7 steps on one problem: a notification system',
            caption: 'Watch the diagram grow one framework step at a time. Each step adds only what the previous step justified.',
            nodes: [
              { id: 'svc', kind: 'server', x: 0, y: 2.4, label: 'Order service', sub: 'a caller', desc: 'Any internal service that needs to notify a user, e.g. "your order shipped".' },
              { id: 'user', kind: 'phone', x: 10, y: 3.6, label: 'User’s phone', desc: 'Receives push, SMS or email depending on preferences.' },
              { id: 'api', kind: 'gateway', x: 2.4, y: 2.4, label: 'Notify API', appear: 2, desc: '`POST /v1/notifications` validates, checks idempotency, and enqueues. Returns 202 immediately.' },
              { id: 'db', kind: 'db', x: 2.4, y: 5, label: 'Prefs DB', sub: 'prefs + templates', color: 'teal', appear: 3, desc: 'User channel preferences, quiet hours and message templates. Read on every send, so heavily cached.' },
              { id: 'q', kind: 'queue', x: 4.8, y: 2.4, label: 'Queues', sub: 'push / sms / email', color: 'orange', appear: 4, desc: 'One queue per channel, so a slow SMS provider never delays push notifications.' },
              { id: 'wk', kind: 'server', x: 7.2, y: 2.4, label: 'Channel workers', appear: 4, desc: 'Pull from their channel’s queue, render the template, call the provider, record the result.' },
              { id: 'prov', kind: 'cloud', x: 9.6, y: 0.8, label: 'Providers', sub: 'APNs·Twilio·SES', color: 'slate', appear: 4, desc: 'Third-party delivery services. Rate-limited, sometimes slow, sometimes down.' },
              { id: 'ded', kind: 'cache', x: 4.8, y: 5, label: 'Dedupe keys', color: 'indigo', appear: 5, desc: 'Redis `SET idem:{key} NX EX 86400`: the first attempt wins, retries are recognised and skipped.' },
              { id: 'dlq', kind: 'queue', x: 7.4, y: 5.2, label: 'Retry / DLQ', color: 'red', appear: 6, desc: 'Failed sends are retried with exponential backoff; after N tries they land in a dead-letter queue for inspection.' },
            ],
            edges: [
              { from: 'svc', to: 'api' }, { from: 'api', to: 'db' }, { from: 'api', to: 'q' }, { from: 'q', to: 'wk' }, { from: 'wk', to: 'prov' }, { from: 'prov', to: 'user' },
              { from: 'api', to: 'ded' }, { from: 'wk', to: 'dlq' }, { from: 'dlq', to: 'q', dashed: true },
            ],
            steps: [
              { title: '1. Clarify requirements', text: 'Only the caller and the user exist so far. You ask and write down: push + SMS + email, per-user opt-outs, no duplicates, delivered within 30 s, analytics out of scope.', focus: ['svc', 'user'], badges: [{ node: 'svc', text: 'functional ✓', tone: 'info' }, { node: 'user', text: 'no dupes · < 30 s', tone: 'info' }] },
              { title: '2. Estimate scale', text: '10M/day ≈ 100/s average, ~1,000/s at peak during marketing blasts, ~2 TB/year of logs. Conclusion out loud: throughput is modest; reliability and dedupe are the hard parts.', focus: ['svc'], badges: [{ node: 'svc', text: 'peak 1k/s', tone: 'warn' }] },
              { title: '3. Define APIs', text: 'A Notify API appears with `POST /v1/notifications` returning 202 (async) and taking an `idempotency_key`, plus status and preferences endpoints.', focus: ['svc', 'api'], flows: [{ from: 'svc', to: 'api', label: 'POST /notifications' }], badges: [{ node: 'api', text: '202 Accepted', tone: 'good' }] },
              { title: '4. Data model', text: 'Preferences and templates (read-heavy, cache them) and a delivery log partitioned by month (write-heavy). The API reads preferences to decide which channels to use.', focus: ['api', 'db'], flows: [{ from: 'api', to: 'db', label: 'prefs(user 42)' }] },
              { title: '5. High-level diagram', text: 'Per-channel queues absorb peaks and isolate channels; workers call the providers. Walk one notification end to end to prove every requirement has a path.', focus: ['api', 'q', 'wk', 'prov', 'user'], flows: [{ from: 'api', to: 'q', label: 'enqueue' }, { from: 'q', to: 'wk' }, { from: 'wk', to: 'prov', label: 'send' }, { from: 'prov', to: 'user', color: 'green' }] },
              { title: '6. Deep dive: no duplicates', text: 'Callers retry, queues redeliver. The API records `idempotency_key` with `SET NX`, and workers keep a per-(notification, channel) key before calling the provider. A replay is detected and skipped.', focus: ['api', 'ded', 'wk'], flows: [{ from: 'api', to: 'ded', label: 'SET NX' }], badges: [{ node: 'ded', text: 'duplicate skipped', tone: 'good' }] },
              { title: '7. Failures & trade-offs', text: 'The SMS provider goes down: workers retry with exponential backoff, then dead-letter. Trade-off stated: at-least-once delivery + dedupe instead of (impossible) exactly-once; per-channel queues cost more infra but isolate failures.', focus: ['wk', 'prov', 'dlq', 'q'], down: ['prov'], flows: [{ from: 'wk', to: 'dlq', label: 'retry later', color: 'orange' }], badges: [{ node: 'dlq', text: 'backoff 2ⁿ s', tone: 'warn' }] },
            ],
          },
        },
        { type: 'callout', tone: 'key', text: 'Never draw a box before you have requirements and rough numbers. The single most common failure is designing for 1 billion users when the interviewer had 10,000 in mind, or vice versa.' },
      ],
    },
    {
      title: 'Communication',
      subtopics: ['Think aloud', 'State assumptions', 'Justify every choice with a trade-off', 'Turn the interview into a discussion', 'Drive the conversation'],
      blocks: [
        { type: 'p', text: 'The interviewer can only score what they hear. **Think aloud**: narrate your reasoning, including options you reject ("I considered fan-out on read, but reads are 100× writes, so I’ll precompute"). Silence for two minutes looks like being stuck even when you are not. **State assumptions** explicitly whenever information is missing ("I’ll assume 100M daily users and that a few seconds of feed delay is fine; tell me if that’s wrong"). It shows judgement and lets the interviewer correct you early.' },
        { type: 'p', text: '**Justify every choice with a trade-off.** There are no free choices in system design, so "I’ll use Kafka" is weak and "I’ll use Kafka because we need replay and multiple consumers; the cost is operational complexity, which is acceptable at this scale" is strong. **Turn the interview into a discussion**: check in at natural points ("does this level of detail work, or should I go deeper on storage?") and treat hints as gifts, not criticism. **Drive the conversation**: you own the clock and the agenda; announce what is next ("requirements are done, let me do quick estimates"), and if you get stuck on a detail, park it ("I’ll come back to ID generation") and keep moving.' },
        {
          type: 'compare',
          items: [
            { title: 'Sounds weak', points: ['"I’ll use MongoDB." (no reason)', 'Long silence, then a finished diagram', '"It depends." (and stopping there)', 'Waiting for the interviewer to ask the next question', 'Defending a choice after a good counter-argument'] },
            { title: 'Sounds strong', points: ['"Document store, because each order is read whole and the schema varies by seller; we lose joins, which we don’t need here."', 'Narrating options as you draw', '"It depends on X: if X, then A; otherwise B. Given our numbers, A."', '"Next I’ll walk a request through, then deep dive on fan-out. OK?"', '"Good point, that breaks under hot keys; let me add a cache tier."'] },
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Evolving a design out loud: photo app, 1k → 10M users',
            caption: 'Each step names the assumption that changed, the bottleneck it causes, the fix, and what the fix costs. That narration is what interviewers score.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2.4, label: 'Users', desc: 'Mobile and web clients uploading and viewing photos.' },
              { id: 'lb', kind: 'lb', x: 2.4, y: 2.4, label: 'LB', appear: 1, desc: 'Load balancer spreading requests across stateless app servers and removing unhealthy ones.' },
              { id: 'app', kind: 'server', x: 4.8, y: 1.2, label: 'App server 1', desc: 'Runs the application. In v1 it does everything, including storing photos on its own disk.' },
              { id: 'app2', kind: 'server', x: 4.8, y: 3.6, label: 'App server 2', appear: 1, desc: 'Identical stateless copy. Sessions moved to cookies / Redis so any server can handle any user.' },
              { id: 'db', kind: 'db', x: 7.6, y: 2, label: 'Postgres', sub: 'primary', color: 'teal', desc: 'Users, photo metadata, follows. Later split into shards by user_id.' },
              { id: 'cache', kind: 'cache', x: 7.2, y: -0.4, label: 'Redis cache', appear: 2, desc: 'Caches hot reads (profiles, feed pages) so the database handles mostly writes.' },
              { id: 'cdn', kind: 'cdn', x: 0, y: 4.8, label: 'CDN', appear: 3, desc: 'Serves photos from edge locations near users.' },
              { id: 's3', kind: 'bucket', x: 7.6, y: 4.4, label: 'S3 photos', appear: 3, desc: 'Object storage for the image bytes: cheap, durable, effectively unlimited.' },
              { id: 'q', kind: 'queue', x: 4.8, y: 6.4, label: 'Upload queue', color: 'orange', appear: 4, desc: 'Upload events waiting for background processing.' },
              { id: 'wk', kind: 'server', x: 7.4, y: 6.6, label: 'Thumbnailer', color: 'purple', appear: 4, desc: 'Background worker that creates thumbnails and strips metadata after upload.' },
              { id: 'db2', kind: 'db', x: 10, y: 2, label: 'Postgres 2', sub: 'shard B', color: 'teal', appear: 5, desc: 'Second shard. Users are assigned by hash(user_id), so all of one user’s data lives together.' },
            ],
            edges: [
              { from: 'u', to: 'app' }, { from: 'u', to: 'lb' }, { from: 'lb', to: 'app' }, { from: 'lb', to: 'app2' }, { from: 'app', to: 'db' }, { from: 'app2', to: 'db' },
              { from: 'app', to: 'cache' }, { from: 'app2', to: 's3' }, { from: 's3', to: 'cdn' }, { from: 'cdn', to: 'u' }, { from: 'app2', to: 'q' }, { from: 'q', to: 'wk' }, { from: 'wk', to: 's3' }, { from: 'app', to: 'db2' },
            ],
            steps: [
              { title: 'v1: 1k users, one server', text: '"Assume 1k users. One app server and one Postgres are enough; simplest thing that works, easy to change." Trade-off named: a single point of failure, acceptable for now.', focus: ['u', 'app', 'db'], flows: [{ from: 'u', to: 'app', label: 'GET /feed' }, { from: 'app', to: 'db', label: 'SELECT' }], badges: [{ node: 'app', text: 'SPOF', tone: 'warn' }] },
              { title: '10k users: scale out the app', text: '"CPU is the bottleneck. I’ll make app servers stateless and put them behind a load balancer." Cost: sessions must move out of server memory.', focus: ['u', 'lb', 'app', 'app2'], flows: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 'app' }, { from: 'lb', to: 'app2' }], badges: [{ node: 'lb', text: 'health checks', tone: 'good' }] },
              { title: '100k users: protect the DB', text: '"Reads are ~95% of traffic and hit the same hot rows. Add a Redis cache (cache-aside, TTL)." Cost: slightly stale data and an invalidation strategy to own.', focus: ['app', 'cache', 'db'], flows: [{ from: 'app', to: 'cache', label: 'GET' }, { from: 'app', to: 'db', label: 'on miss' }], badges: [{ node: 'cache', text: 'hit 92%', tone: 'good' }] },
              { title: '1M users: move bytes out', text: '"Photos dominate bandwidth and disk. Store them in S3 and serve through a CDN; app servers handle only metadata." Cost: CDN bills and cache-invalidation on delete.', focus: ['app2', 's3', 'cdn', 'u'], flows: [{ from: 'app2', to: 's3', label: 'PUT photo' }, { from: 's3', to: 'cdn' }, { from: 'cdn', to: 'u', label: 'image', color: 'green' }] },
              { title: 'Slow uploads: go async', text: '"Thumbnailing inside the request makes uploads take 3 s. Enqueue it and return immediately." Cost: eventual consistency; the thumbnail appears a second later.', focus: ['app2', 'q', 'wk', 's3'], flows: [{ from: 'app2', to: 'q', label: 'uploaded' }, { from: 'q', to: 'wk' }, { from: 'wk', to: 's3', label: 'thumbs' }], badges: [{ node: 'app2', text: 'upload 200 ms', tone: 'good' }] },
              { title: '10M users: shard, and plan for failure', text: '"Writes now exceed one primary. Shard by `user_id`." Cost: cross-user queries get harder. And if an app server dies, the LB routes around it; nothing is lost because servers hold no state.', focus: ['db', 'db2', 'lb', 'app2'], down: ['app2'], flows: [{ from: 'app', to: 'db2', label: 'hash(user) → B' }, { from: 'lb', to: 'app', label: 'reroute', color: 'orange' }], badges: [{ node: 'db2', text: 'shard B', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'tip', text: 'A handy sentence template: **"Because [requirement / number], I’ll use [choice]. The cost is [trade-off], which is fine here because [reason]. If [condition changes], I’d switch to [alternative]."**' },
      ],
    },
    {
      title: 'Practice',
      subtopics: ['Mock interviews', 'Timed whiteboard sessions', 'Read engineering blogs (Netflix, Uber, Discord, Stripe)', 'Common system design problems & solutions cheat sheet'],
      blocks: [
        { type: 'p', text: 'Knowing the concepts and performing under a clock with someone watching are different skills, and only practice builds the second. **Mock interviews** with peers or on platforms like Pramp and interviewing.io expose habits you can’t see yourself (rambling, skipping requirements, never mentioning failures); swap roles too, because playing the interviewer teaches you what good answers sound like. **Timed whiteboard sessions** alone, with a 45-minute timer and the framework’s time budget, build pacing; record yourself and review where the minutes went.' },
        { type: 'p', text: '**Read engineering blogs** (Netflix, Uber, Discord, Stripe and others) to collect real stories: what broke, what they measured, what they chose and why. Stripe’s posts on idempotency and rate limiting, Discord’s on message storage and Netflix’s on caching and chaos engineering give you concrete, credible examples to cite. After each post, summarise it in three lines: problem, fix, trade-off.' },
        {
          type: 'list',
          ordered: true,
          items: [
            'Pick a case study from the previous chapter; set a 45-minute timer.',
            'Follow the 7 steps out loud, drawing in Excalidraw or on paper.',
            'Stop at 45 minutes even if unfinished; that is real data about your pacing.',
            'Compare with the walkthrough or a reference design; list 3 gaps.',
            'Redo the same problem a week later and check the gaps are closed.',
          ],
        },
        { type: 'h', text: 'Common problems & solutions cheat sheet' },
        {
          type: 'table',
          head: ['When you hear…', 'Reach for…', 'Watch out for…'],
          rows: [
            ['Read-heavy, same data read often', 'Cache (cache-aside + TTL), read replicas, CDN', 'Stale data, stampedes on hot keys'],
            ['Write-heavy / spiky writes', 'Queue to absorb bursts, batching, LSM-based stores (Cassandra)', 'Consumer lag, ordering'],
            ['Huge dataset, one DB too small', 'Sharding by the key of the dominant query', 'Hot shards, cross-shard queries'],
            ['Slow work inside a request', 'Async: queue + workers, return 202', 'Retries → make work idempotent'],
            ['Large files (images, video)', 'Pre-signed upload to object storage + CDN', 'Keep bytes off app servers'],
            ['Real-time push to clients', 'WebSocket / SSE + connection registry + pub/sub', 'Reconnect storms, offline users'],
            ['"Nearby" queries', 'Geohash / quadtree, search cell + neighbours', 'Cell boundaries, dense cities'],
            ['Money, inventory, no double-spend', 'Idempotency keys, conditional updates, ledgers, sagas', 'Locks expiring mid-operation'],
            ['Counting at huge scale', 'Stream aggregation, HyperLogLog, count-min sketch', 'Exact vs approximate requirement'],
            ['Search / text matching', 'Inverted index (Elasticsearch), tries for autocomplete', 'Index freshness'],
            ['Unique IDs across servers', 'Snowflake / UUIDv7 / range allocation', 'Clock skew'],
            ['Protect a service from abuse', 'Rate limiter (token bucket in Redis), WAF', 'Fail-open vs fail-closed'],
            ['High availability', 'Replication, multi-AZ, health checks + failover', 'Split brain, replication lag'],
            ['AI features', 'RAG, LLM gateway, model routing, eval set', 'Cost per request, hallucinations'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'The same framework works for real design docs: requirements, estimates, API, data model, diagram, deep dives, risks. Reviewers will notice the difference in your next RFC.' },
      ],
    },
  ],
  sde: [
    'Use the 7 steps as the outline for every design doc or RFC you write: requirements, estimates, API, data model, diagram, deep dives, risks and trade-offs.',
    'In design reviews, ask the step-1 and step-7 questions others skip: "what are the non-functional requirements?" and "what happens when this component is down?"',
    'Do a 2-minute back-of-the-envelope estimate before choosing infrastructure; it often shows that a single Postgres is enough, or that it clearly is not.',
    'When proposing a technology in Slack or a meeting, phrase it as choice + reason + cost + when you would switch; it ends bike-shedding faster.',
    'Practise thinking aloud during incident calls and pairing sessions; narrating hypotheses ("I suspect the cache, checking hit rate now") helps the whole team.',
    'Keep a personal cheat sheet of problem signals → patterns and grow it every time you read an engineering blog post or finish an incident review.',
  ],
  project: 'Record yourself solving one case study in 45 minutes; review gaps.',
  tools: 'Pramp, interviewing.io, peers',
};

export default chapter;
