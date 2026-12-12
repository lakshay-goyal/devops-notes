import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'api-design',
  track: 'sd',
  order: 4,
  title: 'API design',
  why: 'APIs are the contracts between your systems.',
  level: 'Beginner → Intermediate',
  duration: '1–2 weeks',
  tldr:
    'An API is a promise: “send me this, and I will reply with that”. Once other teams, apps or customers depend on it, it is very expensive to change, so the design matters more than the code behind it. This chapter covers the main API styles, how to design clean REST endpoints (naming, pagination, versioning), how to make APIs safe to retry and hard to abuse (idempotency keys, rate limits, timeouts, auth, signing), how to evolve data formats without breaking consumers, and how gateways, docs and tests keep it all together.',
  analogy:
    'An API is a restaurant menu. Customers do not see the kitchen; they only see dish names, prices and what each dish contains. You can rebuild the kitchen whenever you like, but if you rename dishes or remove ingredients from the menu, regulars get angry. Good API design is writing a menu that is clear, stable and hard to order wrong from.',
  topics: [
    {
      title: 'API styles',
      subtopics: ['REST', 'GraphQL', 'gRPC', 'SOAP (legacy)', 'Webhooks', 'API vs SDK'],
      blocks: [
        { type: 'p', text: 'There is no single “best” API style; each fits a different relationship between caller and server. Most companies use two or three: REST or GraphQL for apps, gRPC between services, webhooks for partners.' },
        { type: 'p', text: '**REST** (representational state transfer) models the system as **resources** (nouns like `/orders/42`) manipulated with standard HTTP methods. It is simple, cacheable, works with every tool and is the default for public APIs. **GraphQL** exposes one endpoint and a typed schema; the client sends a query describing **exactly** the fields it wants, possibly across several related objects, and gets that shape back. It shines when many different clients (web, iOS, Android) need different slices of the same data. **gRPC** is binary RPC over HTTP/2 with generated clients, used mainly for fast internal service-to-service calls (see the networking chapter).' },
        {
          type: 'iso',
          scene: {
            title: 'REST vs GraphQL for one mobile screen',
            caption: 'The profile screen needs a name, the last 3 posts and the follower count.',
            nodes: [
              { id: 'app', kind: 'phone', x: 0, y: 3, label: 'Mobile app', sub: '150 ms RTT on 4G', desc: 'Every round trip over mobile data is expensive; payload size also costs battery and data.' },
              { id: 'api', kind: 'gateway', x: 3, y: 3, label: 'API server', sub: 'REST or GraphQL', desc: 'In REST it exposes many endpoints; in GraphQL one endpoint with a schema and resolvers.' },
              { id: 'users', kind: 'server', x: 6.2, y: 0.4, label: 'Users service', desc: 'Owns profile data (40 fields).' },
              { id: 'posts', kind: 'server', x: 6.2, y: 3, label: 'Posts service', desc: 'Owns posts.' },
              { id: 'graph', kind: 'server', x: 6.2, y: 5.6, label: 'Follows service', desc: 'Owns the follower graph and counts.' },
            ],
            edges: [{ from: 'app', to: 'api' }, { from: 'api', to: 'users' }, { from: 'api', to: 'posts' }, { from: 'api', to: 'graph' }],
            steps: [
              { title: 'REST: three round trips', text: 'The app calls `GET /users/7`, then `GET /users/7/posts?limit=3`, then `GET /users/7/followers/count`. Three trips over 4G ≈ 450 ms (more if they must be sequential).', flows: [{ from: 'app', to: 'api', label: '/users/7' }, { from: 'app', to: 'api', label: '/posts', speed: 2 }, { from: 'app', to: 'api', label: '/followers', speed: 2.6 }], badges: [{ node: 'app', text: '3 × 150 ms', tone: 'warn' }] },
              { title: 'REST: over-fetching', text: '`/users/7` returns all 40 profile fields; the screen needs 2. Wasted bytes on every load. (Fetching too little and needing more calls is *under-fetching*.)', focus: ['app', 'api', 'users'], flows: [{ from: 'users', to: 'api', label: '40 fields' }, { from: 'api', to: 'app', label: '8 KB', color: 'orange' }], badges: [{ node: 'app', text: 'uses 2 of 40', tone: 'warn' }] },
              { title: 'GraphQL: one query', text: 'The app sends one query: `{ user(id:7){ name posts(last:3){title} followerCount } }`. One round trip.', focus: ['app', 'api'], flows: [{ from: 'app', to: 'api', label: 'POST /graphql' }], badges: [{ node: 'app', text: '1 × 150 ms', tone: 'good' }] },
              { title: 'Resolvers fan out', text: 'Inside the datacenter, field resolvers call the three services in parallel (~5 ms each). Server-side round trips are cheap; mobile ones are not.', focus: ['api', 'users', 'posts', 'graph'], flows: [{ from: 'api', to: 'users', label: 'name' }, { from: 'api', to: 'posts', label: 'last 3' }, { from: 'api', to: 'graph', label: 'count' }] },
              { title: 'Exact shape back', text: 'The response contains exactly the requested fields (~400 bytes). Trade-offs: HTTP caching is harder (everything is POST to one URL), and naive resolvers cause N+1 queries, so use batching (DataLoader) and query cost limits.', flows: [{ from: 'api', to: 'app', label: '400 B', color: 'green' }], badges: [{ node: 'api', text: 'watch N+1', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**SOAP (legacy)** is an older XML-based protocol: every message is an XML *envelope*, contracts are described in WSDL files, and standards like WS-Security add signing and encryption. It is verbose and heavy but still common in banking, insurance, telecoms and government integrations, so you may need to call one; you would rarely design a new one.' },
        { type: 'p', text: '**Webhooks** flip the direction: instead of the client polling you, **you** call the client’s URL when an event happens (“payment succeeded”). They are the standard way to notify partners. Design them with signed payloads (HMAC), retries with backoff, unique event IDs so receivers can de-duplicate, and a way to replay missed events.' },
        { type: 'p', text: '**API vs SDK.** The **API** is the contract over the wire (endpoints, payloads, status codes). An **SDK** (software development kit) is a library in a specific language that wraps the API: `stripe.charges.create(...)` instead of hand-building HTTP requests. A good SDK adds types, authentication, retries with idempotency keys, pagination helpers and good errors. Publish SDKs for popular languages and generate them from your API spec to keep them in sync.' },
        {
          type: 'table',
          head: ['Style', 'Format', 'Best for', 'Watch out for'],
          rows: [
            ['REST', 'JSON over HTTP', 'Public APIs, CRUD, cacheable reads', 'Over/under-fetching, many round trips'],
            ['GraphQL', 'JSON, typed schema', 'Many clients with different data needs', 'Caching, N+1, expensive queries'],
            ['gRPC', 'Protobuf over HTTP/2', 'Internal service calls, streaming', 'No native browser support'],
            ['SOAP', 'XML envelopes', 'Legacy enterprise integrations', 'Verbose, heavy tooling'],
            ['Webhooks', 'JSON POST to client URL', 'Event notifications to partners', 'Retries, signing, duplicates'],
          ],
        },
      ],
    },
    {
      title: 'REST design',
      subtopics: ['Resource naming', 'HTTP verbs & idempotency', 'Status codes', 'Pagination (offset vs cursor/keyset, and why offset is slow)', 'Filtering & sorting', 'Versioning'],
      blocks: [
        { type: 'p', text: '**Resource naming.** URLs name **things** (plural nouns), and HTTP methods say what to do with them. Nest only for clear ownership, at most one or two levels. Use lowercase and hyphens, and never put verbs in the path except for genuine actions that do not fit CRUD (then use a sub-resource like `/orders/42/cancel`).' },
        { type: 'code', lang: 'bash', title: 'good vs bad resource names', code: `
GET    /orders                 # list orders           (not /getOrders)
POST   /orders                 # create an order       (not /createOrder)
GET    /orders/42              # one order
PATCH  /orders/42              # partial update
DELETE /orders/42              # delete
GET    /users/7/orders         # orders owned by user 7 (shallow nesting)
POST   /orders/42/cancel       # an action that is not plain CRUD` },
        { type: 'p', text: '**HTTP verbs & idempotency.** An operation is **idempotent** if doing it twice has the same effect as doing it once. `GET`, `PUT` (“set the order to this”) and `DELETE` are idempotent by definition, so clients and proxies may safely retry them. `POST` (“create a new order”) is not: retrying after a timeout can create a duplicate. That is why payments and orders need idempotency keys (next topic). `PATCH` is idempotent only if it sets values rather than incrementing them.' },
        { type: 'p', text: '**Status codes** tell the client what happened without parsing the body. Use them precisely: `200` OK, `201` Created (with a `Location` header), `202` Accepted (will be done async), `204` No Content, `400` invalid input, `401` not authenticated, `403` authenticated but not allowed, `404` not found, `409` conflict (e.g. version mismatch, duplicate), `422` validation failed, `429` rate limited, `500` server bug, `503` temporarily unavailable. Never return `200` with `{"error": ...}` in the body: monitoring, retries and caches all rely on the status code.' },
        { type: 'p', text: '**Pagination** stops a list endpoint from returning a million rows. **Offset** pagination (`?limit=20&offset=40`) is simple and allows jumping to page N, but the database must read and **throw away** all the skipped rows, so deep pages get slower and slower; and if rows are inserted while you page, items shift and you see duplicates or miss some. **Cursor (keyset)** pagination returns an opaque `next_cursor` encoding the last item’s sort key; the next query says “give me 20 items after this key”, which an index can jump to directly. Constant speed at any depth and stable under inserts, but no “jump to page 500”.' },
        {
          type: 'iso',
          scene: {
            title: 'Offset vs cursor pagination: why page 50,000 is slow',
            nodes: [
              { id: 'c', kind: 'browser', x: 0, y: 3, label: 'Client', desc: 'Scrolling an infinite feed, or a script exporting every order.' },
              { id: 'api', kind: 'server', x: 2.6, y: 3, label: 'Orders API', desc: 'Translates `?offset=` or `?cursor=` into SQL.' },
              { id: 'idx', kind: 'box', x: 5.4, y: 0.4, label: 'Index', sub: '(created_at, id)', desc: 'A B+ tree sorted by created_at, id. Can jump straight to any key in ~3 page reads.' },
              { id: 'db', kind: 'db', x: 5.4, y: 3, label: 'Postgres', sub: 'orders: 10M rows', desc: 'Executes the query. OFFSET forces it to walk past skipped rows one by one.' },
              { id: 'waste', kind: 'bucket', x: 8.2, y: 3, label: 'Discarded rows', desc: 'Rows the database read only to skip them. Pure wasted work.' },
            ],
            edges: [{ from: 'c', to: 'api' }, { from: 'api', to: 'db' }, { from: 'db', to: 'idx' }, { from: 'db', to: 'waste', dashed: true }],
            steps: [
              { title: 'Offset, page 1', text: '`LIMIT 20 OFFSET 0`: read 20 rows, return 20. Fast.', flows: [{ from: 'c', to: 'api', label: '?offset=0' }, { from: 'api', to: 'db', label: 'OFFSET 0' }, { from: 'db', to: 'c', label: '20 rows', color: 'green' }], badges: [{ node: 'db', text: '2 ms', tone: 'good' }] },
              { title: 'Offset, page 50,000', text: '`LIMIT 20 OFFSET 1000000`: the DB walks 1,000,020 rows in order and throws away the first million. Each page is slower than the last.', flows: [{ from: 'api', to: 'db', label: 'OFFSET 1M' }, { from: 'db', to: 'waste', label: '1,000,000 rows', color: 'red', speed: 2.6 }], badges: [{ node: 'db', text: '2.5 s', tone: 'bad' }] },
              { title: 'Offset drifts', text: 'While you read page 2, 3 new orders arrive at the top. Everything shifts down 3 places, so page 3 repeats 3 items you already saw (or skips some on delete).', focus: ['c', 'api', 'db'], badges: [{ node: 'c', text: 'duplicates', tone: 'warn' }] },
              { title: 'Cursor: seek, don’t skip', text: 'Page 1 returns `next_cursor = base64(2024-05-01T10:00, 981)`. Next query: `WHERE (created_at, id) < (:t, :id) ORDER BY created_at DESC, id DESC LIMIT 20`.', flows: [{ from: 'c', to: 'api', label: '?cursor=eyJ0Ijo…' }, { from: 'api', to: 'db', label: 'WHERE < cursor' }] },
              { title: 'Index jumps straight there', text: 'The index finds the cursor position in ~3 page reads and returns the next 20 rows. Page 50,000 costs the same as page 1, and new inserts above the cursor cannot shift it.', focus: ['db', 'idx', 'api', 'c'], flows: [{ from: 'db', to: 'idx', label: 'seek' }, { from: 'db', to: 'c', label: '20 rows + cursor', color: 'green' }], badges: [{ node: 'db', text: '2 ms at any depth', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'sql', title: 'offset vs keyset', code: `
-- Offset: reads and discards 1,000,000 rows
SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET 1000000;

-- Keyset / cursor: index seek, constant time
SELECT * FROM orders
WHERE (created_at, id) < ('2024-05-01 10:00', 981)   -- values decoded from the cursor
ORDER BY created_at DESC, id DESC
LIMIT 20;` },
        { type: 'p', text: '**Filtering & sorting** use query parameters: `GET /orders?status=paid&created_after=2024-01-01&sort=-created_at,id`. Allow-list which fields can be filtered and sorted (each needs index support, or one request can scan the whole table), validate values, always add a unique tie-breaker (like `id`) to the sort so pagination is deterministic, and cap `limit` (e.g. max 100).' },
        { type: 'p', text: '**Versioning** lets you make breaking changes without breaking existing clients. Options: in the URL (`/v1/orders`, most common and visible), in a header (`Accept: application/vnd.shop.v2+json`), or date-based versions pinned per API key (Stripe: `Stripe-Version: 2024-04-10`). The better habit is to **avoid needing new versions**: additive changes (new optional fields, new endpoints) are not breaking; only bump the version for removals, renames and changed meanings, and run old versions in parallel with a published deprecation date.' },
        { type: 'callout', tone: 'key', text: 'Nouns in URLs, verbs in methods, precise status codes, cursor pagination for anything that can grow, and additive-only changes. That covers 90% of good REST design.' },
      ],
    },
    {
      title: 'Robust APIs',
      subtopics: ['Idempotency keys', 'Rate limiting', 'Error format', 'Timeouts', 'Backward compatibility', 'Ways to improve API performance'],
      blocks: [
        { type: 'p', text: 'Networks fail in the worst possible way: a request can succeed on the server while the response is lost. The client cannot tell “never arrived” from “done but I did not hear back”, so it retries. A robust API makes retries safe, protects itself from overload, fails clearly and stays compatible as it evolves.' },
        { type: 'p', text: '**Idempotency keys** make non-idempotent operations (like `POST /payments`) safe to retry. The client generates a unique key per logical operation (a UUID) and sends it as a header. The server stores the key with the result; if the same key arrives again, it returns the stored result instead of doing the work twice.' },
        {
          type: 'iso',
          scene: {
            title: 'A payment retried safely with an idempotency key',
            caption: 'The response is lost, the client retries, and the customer is charged exactly once.',
            nodes: [
              { id: 'c', kind: 'phone', x: 0, y: 3, label: 'Checkout app', desc: 'Generates `Idempotency-Key: 7f3a…` once per purchase attempt and reuses it on every retry.' },
              { id: 'api', kind: 'server', x: 3, y: 3, label: 'Payments API', desc: 'Checks the key before doing any work, and saves the response under it afterwards.' },
              { id: 'store', kind: 'cache', x: 6, y: 0.4, label: 'Idempotency keys', sub: 'key → saved response', desc: 'A table or Redis: `INSERT key ... ON CONFLICT DO NOTHING` / `SET NX`. Keys expire after ~24 h.' },
              { id: 'psp', kind: 'tool', x: 6.2, y: 3, label: 'Card processor', sub: 'Stripe / Adyen', desc: 'Actually moves money. Calling it twice means charging twice.' },
            ],
            edges: [{ from: 'c', to: 'api' }, { from: 'api', to: 'store' }, { from: 'api', to: 'psp' }],
            steps: [
              { title: 'Request with a key', text: '`POST /payments` with `Idempotency-Key: 7f3a`. The API atomically inserts the key as `in_progress`. It is new, so it proceeds.', flows: [{ from: 'c', to: 'api', label: 'POST key=7f3a' }, { from: 'api', to: 'store', label: 'SET NX 7f3a' }], badges: [{ node: 'store', text: '7f3a: in_progress', tone: 'info' }] },
              { title: 'Charge once', text: 'The API charges the card and saves `201 {payment_id: p_91}` under the key.', focus: ['api', 'psp', 'store'], flows: [{ from: 'api', to: 'psp', label: 'charge $50' }, { from: 'psp', to: 'api', label: 'ok', color: 'green' }, { from: 'api', to: 'store', label: 'save 201' }], badges: [{ node: 'store', text: '7f3a: done', tone: 'good' }] },
              { title: 'Response lost', text: 'The 201 never reaches the phone (tunnel, timeout). The app does not know if the customer was charged.', flows: [{ from: 'api', to: 'c', label: '201', color: 'red' }], badges: [{ node: 'c', text: 'timeout?', tone: 'bad' }] },
              { title: 'Retry with the same key', text: 'The app retries with the **same** key. The API finds `7f3a: done` and returns the saved `201 p_91`. The processor is never called again.', focus: ['c', 'api', 'store'], flows: [{ from: 'c', to: 'api', label: 'POST key=7f3a' }, { from: 'api', to: 'store', label: 'lookup' }, { from: 'api', to: 'c', label: '201 p_91 (replay)', color: 'green' }], badges: [{ node: 'psp', text: 'charged once', tone: 'good' }] },
              { title: 'Concurrent duplicate', text: 'If a duplicate arrives while the first is still `in_progress`, return `409 Conflict` (retry later) rather than running both. A new purchase gets a new key.', focus: ['api', 'store'], badges: [{ node: 'store', text: 'in_progress → 409', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Rate limiting** caps how many requests a caller can make in a time window (e.g. 100/min per API key) to protect your service from abuse, runaway scripts and noisy neighbours. Common algorithms are token bucket (allows short bursts), sliding window and fixed window, usually implemented in the gateway with Redis counters. Reply with `429 Too Many Requests`, a `Retry-After` header, and ideally `RateLimit-Limit/Remaining/Reset` headers so well-behaved clients can slow down.' },
        { type: 'p', text: '**Error format.** Use one consistent JSON error shape everywhere, so clients can handle errors generically. The standard is RFC 9457 “Problem Details”: a `type` URL, a human `title`, the `status`, a `detail`, plus your own machine-readable `code` and per-field validation errors. Include a request/trace ID so support can find the logs. Never leak stack traces or SQL.' },
        { type: 'code', lang: 'json', title: 'a good error response (application/problem+json)', code: `
{
  "type": "https://api.shop.com/errors/validation",
  "title": "Invalid request",
  "status": 422,
  "code": "VALIDATION_FAILED",
  "detail": "2 fields are invalid",
  "errors": [
    { "field": "email", "message": "must be a valid email" },
    { "field": "qty",   "message": "must be between 1 and 99" }
  ],
  "trace_id": "4bf92f3577b34da6"
}` },
        { type: 'p', text: '**Timeouts.** Every call your API makes (DB, cache, other services) needs a timeout, or one slow dependency will exhaust your threads and take you down too. Give the whole request a **budget** (e.g. 1 s) and pass the remaining deadline downstream so inner calls do not keep working after the client has given up. Clients should time out too, and only retry idempotent operations (or ones with idempotency keys), with exponential backoff and jitter.' },
        { type: 'p', text: '**Backward compatibility** means old clients keep working after you deploy. Safe changes: adding endpoints, adding **optional** request fields, adding response fields. Breaking changes: removing or renaming fields, changing types or meaning, making an optional field required, changing error codes or default behaviour. Mobile apps stay installed for years, so treat every shipped response field as permanent. Clients should ignore unknown fields (tolerant reader).' },
        {
          type: 'list',
          items: [
            '**Pagination**: never return unbounded lists.',
            '**Caching**: `Cache-Control`/`ETag` for public reads; Redis for expensive per-user reads.',
            '**Payload compression**: gzip/Brotli responses; drop unused fields; support sparse fieldsets (`?fields=id,name`).',
            '**Connection pooling**: reuse DB and HTTP connections instead of reconnecting per request.',
            '**Async work**: return `202 Accepted` and process slow jobs (reports, video) in a queue.',
            '**Async logging**: write logs through a buffer so I/O does not sit on the request path.',
            '**Avoid N+1 queries**: batch lookups (`WHERE id IN (...)`), use joins or DataLoader.',
            '**Parallelise** independent downstream calls instead of making them one after another.',
          ],
        },
        { type: 'callout', tone: 'sde', text: 'In API reviews, ask four questions of every write endpoint: is it safe to retry, what is the rate limit, what is the timeout budget, and what breaks if we remove a field later?' },
      ],
    },
    {
      title: 'Serialization & schema evolution',
      subtopics: ['JSON vs Protobuf vs Avro vs Thrift vs MessagePack', 'Backward / forward compatibility', 'Schema registry', 'Data migration with Avro'],
      blocks: [
        { type: 'p', text: '**Serialization** turns in-memory objects into bytes to send or store; deserialization turns them back. The format decides size, speed, human-readability and, most importantly, **how safely the data shape can change over time**.' },
        {
          type: 'table',
          head: ['Format', 'Encoding', 'Schema', 'Strengths', 'Typical use'],
          rows: [
            ['JSON', 'Text', 'Optional (JSON Schema)', 'Human-readable, universal', 'Public REST APIs, configs'],
            ['Protobuf', 'Binary, numbered fields', 'Required (`.proto`)', 'Small, fast, codegen, good evolution rules', 'gRPC, internal services'],
            ['Avro', 'Binary, no field tags', 'Required (JSON schema), resolved writer vs reader', 'Very compact, great for evolving data files/streams', 'Kafka, Hadoop/data lakes'],
            ['Thrift', 'Binary/compact, numbered fields', 'Required (IDL)', 'Like Protobuf + RPC framework', 'Older large systems'],
            ['MessagePack', 'Binary JSON', 'None', 'Drop-in smaller/faster JSON', 'Caches, Redis values, internal RPC'],
          ],
        },
        { type: 'p', text: '**Backward / forward compatibility.** In a running system, producers and consumers are upgraded at different times, so old and new code must coexist. **Backward compatible**: new code can read data written by old code (e.g. a new field has a default). **Forward compatible**: old code can read data written by new code (it ignores fields it does not know). Rules of thumb: only add fields, give them defaults, never reuse or change the number/type of an existing field, and mark removed field numbers as `reserved` in Protobuf.' },
        { type: 'code', lang: 'protobuf', title: 'evolving a Protobuf message safely', code: `
message Order {
  string id = 1;
  int64 total_cents = 2;
  // string coupon = 3;      // removed in v3 ...
  reserved 3;                // ... so nobody can ever reuse number 3 with a new meaning
  string currency = 4;       // added in v2: old readers ignore it, new readers default to ""
}` },
        { type: 'p', text: '**Schema registry.** With Kafka and other streams, thousands of messages per second flow between teams. A schema registry (Confluent, Apicurio, AWS Glue) stores every version of every schema, assigns each an ID, and **rejects incompatible changes at publish time**. Messages carry only the small schema ID, not the schema itself, and consumers fetch (and cache) the schema they need.' },
        {
          type: 'iso',
          scene: {
            title: 'Schema registry: evolving an event without breaking consumers',
            nodes: [
              { id: 'p', kind: 'server', x: 0, y: 3, label: 'Order service', sub: 'writes schema v2', desc: 'Producer. Just added an optional `coupon` field (with default null) to `OrderPlaced`.' },
              { id: 'reg', kind: 'doc', x: 3, y: 0.4, label: 'Schema registry', sub: 'v1, v2 · BACKWARD', desc: 'Stores every schema version with an ID and enforces a compatibility rule per topic.' },
              { id: 'k', kind: 'queue', x: 3, y: 3, label: 'orders topic', sub: 'Kafka', desc: 'Each message = magic byte + schema ID + compact Avro binary (no field names).' },
              { id: 'cons', kind: 'server', x: 6.2, y: 3, label: 'Email service', sub: 'still reads v1', desc: 'Consumer that has not been upgraded yet. Its code only knows schema v1.' },
              { id: 'lake', kind: 'bucket', x: 6.2, y: 5.8, label: 'Data lake', sub: 'Avro files v1 + v2', desc: 'Years of events stored as Avro files written with many schema versions.' },
            ],
            edges: [{ from: 'p', to: 'reg' }, { from: 'p', to: 'k' }, { from: 'k', to: 'cons' }, { from: 'cons', to: 'reg', dashed: true }, { from: 'k', to: 'lake' }],
            steps: [
              { title: 'Register v2', text: 'At build/deploy time the producer registers schema v2. The registry checks it against v1: adding an optional field with a default is compatible → assigned ID 7.', focus: ['p', 'reg'], flows: [{ from: 'p', to: 'reg', label: 'register v2' }, { from: 'reg', to: 'p', label: 'id=7', color: 'green' }], badges: [{ node: 'reg', text: 'compatible', tone: 'good' }] },
              { title: 'Bad change rejected', text: 'Someone tries renaming `total` to `amount`. Old consumers would break, so the registry rejects it and the deploy fails in CI instead of in production.', focus: ['p', 'reg'], flows: [{ from: 'p', to: 'reg', label: 'rename field', color: 'red' }], badges: [{ node: 'reg', text: '409 incompatible', tone: 'bad' }] },
              { title: 'Small messages', text: 'Messages carry only `schema id 7` plus binary values. No repeated field names: often 3–5× smaller than JSON.', flows: [{ from: 'p', to: 'k', label: '[7][bytes]' }], focus: ['p', 'k'] },
              { title: 'Old consumer, new data', text: 'The email service fetches schema 7 (once, then cached) and resolves **writer v2 → reader v1**: the unknown `coupon` field is skipped. Forward compatibility, no code change needed.', focus: ['k', 'cons', 'reg'], flows: [{ from: 'k', to: 'cons', label: 'msg id=7' }, { from: 'cons', to: 'reg', label: 'GET schema 7' }], badges: [{ node: 'cons', text: 'ignores coupon', tone: 'good' }] },
              { title: 'Migrating old data', text: 'A new analytics job reads 3 years of v1 files with the v2 reader schema. Avro fills the missing `coupon` with its default (null). No need to rewrite petabytes of history.', focus: ['k', 'lake'], flows: [{ from: 'k', to: 'lake', label: 'archive' }], badges: [{ node: 'lake', text: 'v1 read as v2', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Data migration with Avro.** Because every Avro file stores (or references) the schema it was written with, a reader can always resolve old data against its new schema: fields added later get their defaults, fields removed are skipped, and compatible type promotions (int → long) happen automatically. So instead of a big-bang “rewrite all data” migration, you evolve the schema and let readers translate on the fly, optionally compacting old files into the new schema in the background.' },
        { type: 'callout', tone: 'warn', text: 'The most dangerous change is silently **changing the meaning** of a field (amount in dollars → cents) while keeping its name and type. No schema checker catches it. Add a new field instead.' },
      ],
    },
    {
      title: 'Authentication & authorisation',
      subtopics: ['Sessions & cookies', 'JWT', 'OAuth 2.0 flows', 'OpenID Connect', 'API keys', 'SSO / SAML', 'RBAC vs ABAC'],
      blocks: [
        { type: 'p', text: '**Authentication (authN)** answers “who are you?”. **Authorisation (authZ)** answers “what are you allowed to do?”. Mixing them up causes many security bugs: a valid login does not mean the user may see order 42.' },
        { type: 'p', text: '**Sessions & cookies.** Classic web login: after a correct password, the server creates a session record (in Redis or the DB) and sends the browser a random session ID in an `HttpOnly; Secure; SameSite` cookie. Every request carries the cookie; the server looks up the session. Simple and easy to revoke (delete the record), but every request needs a session-store lookup and it is awkward for mobile apps and third-party APIs.' },
        { type: 'p', text: '**JWT (JSON Web Token)** is a signed token: `header.payload.signature`, each part Base64URL-encoded. The payload holds *claims* (`sub` user ID, `exp` expiry, `scope`, roles). Any service with the public key can verify the signature **without a database lookup**, which is why JWTs are popular between microservices. The catch: you cannot easily revoke a JWT before it expires, so keep access tokens short-lived (5–15 min) and pair them with refresh tokens. The payload is readable by anyone; never put secrets in it.' },
        {
          type: 'compare',
          items: [
            { title: 'Session cookie', points: ['Opaque random ID; data on the server', 'Instant logout / revoke', 'Lookup per request (fast with Redis)', 'Best for first-party web apps'] },
            { title: 'JWT access token', points: ['Self-contained signed claims', 'Verified locally, no lookup', 'Hard to revoke before `exp`', 'Best for APIs, mobile, service-to-service'] },
          ],
        },
        { type: 'p', text: '**OAuth 2.0 flows.** OAuth 2.0 is a standard for **delegated authorisation**: letting an app act on your behalf at another service without giving it your password (“Allow PhotoPrint to read your Google Photos”). The main flows (*grants*): **Authorization Code + PKCE** for web, mobile and single-page apps (the one to use for users); **Client Credentials** for service-to-service with no user; **Device Code** for TVs and CLIs; **Refresh Token** to get new access tokens. The old Implicit and Password grants are deprecated.' },
        {
          type: 'iso',
          scene: {
            title: 'OAuth 2.0 authorization code flow (with PKCE)',
            caption: 'The app gets a scoped token; it never sees the user’s password.',
            nodes: [
              { id: 'u', kind: 'browser', x: 0, y: 3, label: 'User’s browser', desc: 'Carries the redirects between the app and the authorization server.' },
              { id: 'app', kind: 'server', x: 2.8, y: 3, label: 'PhotoPrint app', sub: 'OAuth client', desc: 'Wants to read the user’s photos. Registered with the auth server (client_id, redirect URI).' },
              { id: 'as', kind: 'lock', x: 6, y: 0.4, label: 'Auth server', sub: 'Google, Okta, Auth0', desc: 'Authenticates the user, shows the consent screen, issues codes and tokens, publishes its public keys (JWKS).' },
              { id: 'api', kind: 'server', x: 6, y: 5.4, label: 'Photos API', sub: 'resource server', desc: 'Accepts requests with a valid access token that has the `photos.read` scope.' },
            ],
            edges: [{ from: 'u', to: 'app' }, { from: 'u', to: 'as', dashed: true }, { from: 'app', to: 'as' }, { from: 'app', to: 'api' }],
            steps: [
              { title: '1. Redirect to authorize', text: 'User clicks “Connect Google Photos”. The app redirects the browser to `/authorize?client_id=…&scope=photos.read&redirect_uri=…&state=xyz&code_challenge=…`.', flows: [{ from: 'app', to: 'u', label: '302 /authorize' }, { from: 'u', to: 'as', label: 'GET /authorize' }], focus: ['u', 'app', 'as'] },
              { title: '2. Login & consent', text: 'The user logs in **on the auth server’s page** (with MFA) and approves “PhotoPrint can read your photos”. The app never sees the password.', focus: ['u', 'as'], badges: [{ node: 'as', text: 'consent: photos.read', tone: 'info' }] },
              { title: '3. Code comes back', text: 'The auth server redirects the browser to the app’s callback with a short-lived, one-time `code` (and the same `state`, which the app checks to block CSRF).', flows: [{ from: 'as', to: 'u', label: '302 ?code=abc' }, { from: 'u', to: 'app', label: '/callback?code=abc' }] },
              { title: '4. Exchange code for tokens', text: 'Server-to-server (back channel), the app sends the code + PKCE `code_verifier` (+ client secret). It gets an **access token** (15 min), a **refresh token** and, with OIDC, an **ID token**.', focus: ['app', 'as'], flows: [{ from: 'app', to: 'as', label: 'POST /token code+verifier' }, { from: 'as', to: 'app', label: 'access + refresh', color: 'green' }], badges: [{ node: 'app', text: 'tokens', tone: 'good' }] },
              { title: '5. Call the API', text: 'The app calls `GET /photos` with `Authorization: Bearer <token>`. The API verifies the JWT signature with the auth server’s cached public keys and checks `scope` and `exp`: no call to the auth server per request.', focus: ['app', 'api'], flows: [{ from: 'app', to: 'api', label: 'Bearer eyJ…' }, { from: 'api', to: 'app', label: 'photos', color: 'green' }], badges: [{ node: 'api', text: 'sig + scope OK', tone: 'good' }] },
              { title: '6. Refresh', text: 'When the access token expires, the app swaps the refresh token for a new one. If the user revokes access, the refresh fails and the app is cut off within minutes.', focus: ['app', 'as'], flows: [{ from: 'app', to: 'as', label: 'refresh_token' }, { from: 'as', to: 'app', label: 'new access', color: 'green' }] },
            ],
          },
        },
        { type: 'p', text: '**OpenID Connect (OIDC)** is a thin identity layer on top of OAuth 2.0. OAuth alone says “this token may read photos” but not *who* the user is. OIDC adds an **ID token** (a JWT with `sub`, `email`, `name`) and a `/userinfo` endpoint, which is what “Sign in with Google/Apple/Microsoft” actually uses. Rule: use OIDC for login, OAuth scopes for API permissions.' },
        { type: 'p', text: '**API keys** are long random secrets identifying a calling *application* (not a user), sent in a header (`Authorization: Bearer sk_live_…` or `X-API-Key`). They are simple and great for server-to-server and developer APIs, combined with per-key rate limits and scopes. Store only a hash of the key, show it once, support multiple keys per account for rotation, and never ship them in mobile or browser code.' },
        { type: 'p', text: '**SSO / SAML.** Single sign-on lets employees log in once with the company identity provider (Okta, Azure AD/Entra, Google Workspace) and access every app. **SAML 2.0** is the older XML-based enterprise SSO standard: the app (service provider) redirects to the IdP, which posts back a signed XML assertion. OIDC is the modern JSON-based alternative. B2B SaaS products typically must support both to sell to enterprises.' },
        { type: 'p', text: '**RBAC vs ABAC.** **Role-based access control (RBAC)** grants permissions to roles (`admin`, `editor`, `viewer`) and roles to users: easy to understand and audit, but coarse. **Attribute-based access control (ABAC)** decides with rules over attributes of the user, resource and context: “a doctor may read a record if they are in the same department and it is during their shift”. Flexible and fine-grained but harder to reason about. Many systems use RBAC plus a few ownership checks, or policy engines like OPA / Cedar for ABAC.' },
        { type: 'code', lang: 'python', title: 'authN then authZ, explicitly', code: `
def get_order(request, order_id):
    user = verify_jwt(request.headers["Authorization"])     # authN: who are you?
    order = db.get_order(order_id)
    if "admin" in user.roles:                               # RBAC: role grants access
        return order
    if order.owner_id != user.id:                           # ownership / ABAC-style check
        raise Forbidden()                                   # 403 (or 404 to hide existence)
    return order` },
      ],
    },
    {
      title: 'API gateway',
      subtopics: ['Routing', 'Auth at edge', 'Throttling', 'Request aggregation', 'BFF (Backend for Frontend)'],
      blocks: [
        { type: 'p', text: 'With dozens of microservices, you do not want every client to know every service’s address, or every service to re-implement auth and rate limiting. An **API gateway** is the single front door: one public hostname that handles cross-cutting concerns and forwards each request to the right service.' },
        { type: 'p', text: '**Routing**: map paths, hosts or headers to services (`/orders/*` → order service, `/v2/*` → new cluster), plus canary splits and retries. **Auth at edge**: validate the JWT or API key once at the gateway, reject bad requests before they consume backend capacity, and pass the verified identity downstream in a trusted header. **Throttling**: per-key and per-IP rate limits and quotas, returning `429`. **Request aggregation**: one client call fans out to several services and the gateway merges the results, saving the client round trips.' },
        { type: 'p', text: '**BFF (Backend for Frontend)** is a pattern where each client type gets its own thin backend: a web BFF and a mobile BFF. Each shapes responses for its screens (the mobile BFF returns smaller payloads and fewer fields; the web BFF can return richer data), and is owned by the frontend team, so UI changes do not require changes to core services. BFFs usually sit behind (or are built on) the gateway.' },
        {
          type: 'iso',
          scene: {
            title: 'API gateway + BFFs in front of microservices',
            nodes: [
              { id: 'web', kind: 'browser', x: 0, y: 0.8, label: 'Web app', desc: 'Large screen, fast network: can show rich data.' },
              { id: 'mob', kind: 'phone', x: 0, y: 5.2, label: 'Mobile app', desc: 'Small screen, slow network: wants tiny, pre-shaped responses.' },
              { id: 'gw', kind: 'gateway', x: 2.8, y: 3, label: 'API gateway', sub: 'auth · limits', desc: 'Single public entry point: TLS, JWT validation, rate limiting, routing, logging.' },
              { id: 'bw', kind: 'server', x: 5.8, y: 0.4, label: 'Web BFF', desc: 'Owned by the web team. Aggregates and shapes data for web pages.' },
              { id: 'bm', kind: 'server', x: 5.8, y: 5.6, label: 'Mobile BFF', desc: 'Owned by the mobile team. Returns compact, screen-shaped payloads.' },
              { id: 's1', kind: 'server', x: 9, y: -0.2, label: 'Users', desc: 'Core user service.' },
              { id: 's2', kind: 'server', x: 9.2, y: 2.6, label: 'Orders', desc: 'Core order service.' },
              { id: 's3', kind: 'server', x: 9.2, y: 5.4, label: 'Recs', desc: 'Recommendations service (sometimes slow).' },
            ],
            zones: [{ id: 'core', x: 8.2, y: -1, w: 2, d: 7.4, label: 'core services', color: 'slate' }],
            edges: [{ from: 'web', to: 'gw' }, { from: 'mob', to: 'gw' }, { from: 'gw', to: 'bw' }, { from: 'gw', to: 'bm' }, { from: 'bw', to: 's1' }, { from: 'bw', to: 's2' }, { from: 'bm', to: 's2' }, { from: 'bm', to: 's3' }],
            steps: [
              { title: 'One front door', text: 'Both apps talk only to `api.shop.com`. Internal services have no public address at all.', flows: [{ from: 'web', to: 'gw', label: 'GET /web/home' }, { from: 'mob', to: 'gw', label: 'GET /m/home' }], focus: ['web', 'mob', 'gw'] },
              { title: 'Auth at the edge', text: 'The gateway verifies the JWT once. Invalid or expired tokens get `401` here and never reach a service. Valid ones are forwarded with a trusted `X-User-Id` header.', focus: ['mob', 'gw'], flows: [{ from: 'mob', to: 'gw', label: 'Bearer expired', color: 'red' }, { from: 'gw', to: 'mob', label: '401', color: 'red' }], badges: [{ node: 'gw', text: 'JWT checked', tone: 'good' }] },
              { title: 'Throttling', text: 'A buggy script sends 5,000 req/min with one API key. The gateway’s token bucket allows 100/min and answers the rest with `429 Retry-After: 30`.', focus: ['web', 'gw'], flows: [{ from: 'web', to: 'gw', label: 'x5000', color: 'orange', speed: 0.6 }, { from: 'gw', to: 'web', label: '429', color: 'red' }], badges: [{ node: 'gw', text: '100/min', tone: 'warn' }] },
              { title: 'Routing to the right BFF', text: 'By path prefix, `/web/*` goes to the web BFF and `/m/*` to the mobile BFF.', focus: ['gw', 'bw', 'bm'], flows: [{ from: 'gw', to: 'bw', label: '/web/*' }, { from: 'gw', to: 'bm', label: '/m/*' }] },
              { title: 'Aggregation in the BFF', text: 'The mobile home screen needs orders and recommendations. The mobile BFF calls both in parallel and merges them into one small response: one round trip for the phone.', focus: ['bm', 's2', 's3'], flows: [{ from: 'bm', to: 's2', label: 'last orders' }, { from: 'bm', to: 's3', label: 'top 5 recs' }, { from: 'bm', to: 'mob', label: '3 KB', color: 'green' }] },
              { title: 'Degrade gracefully', text: 'Recs is slow today. The BFF waits at most 150 ms, then returns the screen without recommendations instead of failing the whole page.', focus: ['bm', 's3'], down: ['s3'], badges: [{ node: 'bm', text: 'partial OK', tone: 'good' }, { node: 's3', text: 'timeout 150 ms', tone: 'bad' }] },
            ],
          },
        },
        { type: 'callout', tone: 'warn', text: 'Keep business logic out of the gateway. It should route, authenticate, limit and observe. Once it starts computing prices, it becomes a shared bottleneck every team has to change.' },
      ],
    },
    {
      title: 'API security',
      subtopics: ['OWASP API Security Top 10', 'Input validation', 'HMAC request signing', 'Secure web API access'],
      blocks: [
        { type: 'p', text: 'APIs expose your data directly, without a UI to hide behind. Attackers call your endpoints with scripts, change IDs, add fields and send huge payloads. The **OWASP API Security Top 10** (2023) lists the most common real-world API flaws:' },
        {
          type: 'table',
          head: ['#', 'Risk', 'In plain words'],
          rows: [
            ['API1', 'Broken Object Level Authorization (BOLA)', 'Change `/orders/42` to `/orders/43` and see someone else’s order'],
            ['API2', 'Broken Authentication', 'Weak login, tokens not validated, no brute-force protection'],
            ['API3', 'Broken Object Property Level Authorization', 'Response leaks fields (password hash) or client can set `isAdmin: true` (mass assignment)'],
            ['API4', 'Unrestricted Resource Consumption', 'No rate limits, no max page size, huge uploads'],
            ['API5', 'Broken Function Level Authorization', 'Regular user can call `DELETE /admin/users/7`'],
            ['API6', 'Unrestricted Access to Sensitive Business Flows', 'Bots buy all tickets or mass-create accounts'],
            ['API7', 'Server-Side Request Forgery (SSRF)', 'API fetches a user-supplied URL like `http://169.254.169.254/` (cloud metadata)'],
            ['API8', 'Security Misconfiguration', 'Verbose errors, open CORS, missing TLS, default creds'],
            ['API9', 'Improper Inventory Management', 'Forgotten `/v1` or staging endpoints still exposed'],
            ['API10', 'Unsafe Consumption of APIs', 'Blindly trusting data from third-party APIs'],
          ],
        },
        { type: 'p', text: '**Input validation.** Treat every field as hostile. Validate type, length, range and format against a schema at the edge of your service; reject unknown fields to prevent mass assignment; use parameterised queries (never string-concatenate SQL); cap body size, array lengths and page sizes; and encode output correctly for its context. Validation libraries (Pydantic, Zod, JSON Schema via OpenAPI) make this declarative.' },
        { type: 'code', lang: 'typescript', title: 'schema validation with Zod', code: `
import { z } from 'zod';

const CreateOrder = z.object({
  sku: z.string().regex(/^[A-Z0-9-]{3,20}$/),
  qty: z.number().int().min(1).max(99),
  note: z.string().max(500).optional(),
}).strict();                       // unknown fields (e.g. "price", "isAdmin") are rejected

const body = CreateOrder.parse(await req.json());   // throws -> return 422` },
        { type: 'p', text: '**HMAC request signing** proves a request came from someone holding a shared secret **and** was not modified in transit. The sender computes `HMAC-SHA256(secret, method + path + timestamp + body)` and sends the signature in a header; the receiver recomputes it and compares. Including a timestamp (and optionally a nonce) blocks replay attacks. AWS SigV4, Stripe and GitHub webhooks all use this pattern.' },
        {
          type: 'iso',
          scene: {
            title: 'HMAC request signing: tampering and replay both fail',
            nodes: [
              { id: 'c', kind: 'server', x: 0, y: 3, label: 'Partner client', sub: 'holds secret k_123', desc: 'Signs every request with its shared secret. The secret itself is never sent.' },
              { id: 'm', kind: 'user', x: 3, y: 5.6, label: 'Attacker', sub: 'on the path', color: 'red', desc: 'Can see or capture requests (e.g. a compromised proxy or a leaked log), but does not know the secret.' },
              { id: 'api', kind: 'server', x: 6, y: 3, label: 'Your API', desc: 'Looks up the secret by key ID, recomputes the HMAC and compares in constant time.' },
              { id: 'ks', kind: 'lock', x: 6, y: 0.2, label: 'Key store', sub: 'key_id → secret', desc: 'Holds the shared secrets (encrypted). Supports two active secrets per partner for rotation.' },
            ],
            edges: [{ from: 'c', to: 'api' }, { from: 'api', to: 'ks' }, { from: 'm', to: 'api', dashed: true }],
            steps: [
              { title: 'Sign', text: 'The client builds `POST\\n/transfers\\n1718000000\\nsha256(body)` and computes `HMAC-SHA256(secret, …)`. It sends `X-Key-Id`, `X-Timestamp` and `X-Signature` headers.', focus: ['c'], badges: [{ node: 'c', text: 'sig = a91f…', tone: 'info' }] },
              { title: 'Verify', text: 'The API fetches the secret for `k_123`, recomputes the HMAC over the same fields and compares. Match + timestamp within 5 min → accepted.', flows: [{ from: 'c', to: 'api', label: 'amount=10, sig' }, { from: 'api', to: 'ks', label: 'k_123?' }], badges: [{ node: 'api', text: '200 valid', tone: 'good' }] },
              { title: 'Tampering fails', text: 'The attacker changes `amount=10` to `amount=1000` but cannot recompute the signature without the secret. The HMAC no longer matches → `401`.', focus: ['m', 'api'], flows: [{ from: 'm', to: 'api', label: 'amount=1000, old sig', color: 'red' }], badges: [{ node: 'api', text: '401 bad signature', tone: 'bad' }] },
              { title: 'Replay fails', text: 'The attacker resends the original, valid request an hour later. The signature matches but the timestamp is too old (and the nonce was already seen) → rejected.', focus: ['m', 'api'], flows: [{ from: 'm', to: 'api', label: 'replay (1 h old)', color: 'orange' }], badges: [{ node: 'api', text: '401 expired', tone: 'bad' }] },
              { title: 'Rotate keys', text: 'Secrets are rotated by allowing two active secrets per key ID for a while: the partner switches, then the old secret is deleted. No downtime.', focus: ['api', 'ks'], badges: [{ node: 'ks', text: 'old + new active', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'verifying an HMAC signature', code: `
import hmac, hashlib, time

def verify(req, secret: bytes) -> bool:
    ts = int(req.headers["X-Timestamp"])
    if abs(time.time() - ts) > 300:                       # reject replays older than 5 min
        return False
    body_hash = hashlib.sha256(req.body).hexdigest()
    msg = f"{req.method}\\n{req.path}\\n{ts}\\n{body_hash}".encode()
    expected = hmac.new(secret, msg, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, req.headers["X-Signature"])  # constant-time compare` },
        { type: 'p', text: '**Secure web API access** checklist: HTTPS everywhere (HSTS); short-lived tokens with least-privilege scopes; object-level authorisation checks on **every** request (the #1 API bug); rate limits and quotas; strict CORS (allow-list origins, never `*` with credentials); store tokens in `HttpOnly` cookies for browser apps rather than `localStorage`; never put secrets in URLs (they end up in logs); and keep an inventory of every exposed endpoint and version.' },
        { type: 'callout', tone: 'sde', text: 'In code review, for every endpoint that takes an ID, find the line that checks the current user may access **that** object. If you cannot find it, that is a BOLA bug.' },
      ],
    },
    {
      title: 'Documentation & testing',
      subtopics: ['OpenAPI / Swagger', 'API-first design', '9 types of API testing (unit, contract, load, fuzz, security…)'],
      blocks: [
        { type: 'p', text: '**OpenAPI / Swagger.** OpenAPI is a standard, machine-readable YAML/JSON description of a REST API: paths, parameters, request/response schemas, auth and errors. “Swagger” is the original name and the family of tools around it (Swagger UI renders interactive docs). One spec can generate docs, client SDKs, server stubs, mock servers and request validators, so it becomes the single source of truth.' },
        { type: 'code', lang: 'yaml', title: 'a slice of an OpenAPI spec', code: `
openapi: 3.1.0
info: { title: Bookstore API, version: 1.0.0 }
paths:
  /books:
    get:
      parameters:
        - { name: cursor, in: query, schema: { type: string } }
        - { name: limit,  in: query, schema: { type: integer, maximum: 100, default: 20 } }
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  items:       { type: array, items: { $ref: "#/components/schemas/Book" } }
                  next_cursor: { type: string, nullable: true }` },
        { type: 'p', text: '**API-first design** means writing and reviewing the API contract (the OpenAPI or `.proto` file) **before** writing the implementation. Frontend, mobile and partner teams review it like a design doc, start building against a mock server generated from the spec, and contract tests later ensure the implementation matches. It catches naming, pagination and error-format problems when they are cheap to fix, and lets teams work in parallel.' },
        { type: 'p', text: 'The **9 types of API testing** each catch a different class of bug. You do not need all of them on day one, but you should know which risk each one covers:' },
        {
          type: 'table',
          head: ['Type', 'What it checks', 'Example tool'],
          rows: [
            ['Unit', 'One handler/function in isolation, dependencies mocked', 'pytest, Jest, JUnit'],
            ['Contract', 'Provider still matches what consumers expect (and the spec)', 'Pact, Schemathesis, Dredd'],
            ['Functional', 'Each endpoint does what the spec says, happy + error paths', 'Postman, REST Assured'],
            ['Integration', 'The API works with its real DB, cache, queue, other services', 'Testcontainers'],
            ['Smoke', 'A few critical calls pass right after deploy', 'curl scripts, synthetic checks'],
            ['Regression', 'Old behaviour still works after changes', 'CI test suite'],
            ['Load / stress', 'Latency and errors at expected and beyond-peak traffic', 'k6, Gatling, Locust'],
            ['Security', 'Auth, BOLA, injection, misconfig', 'OWASP ZAP, Burp'],
            ['Fuzz', 'Random/malformed input does not crash or leak', 'Schemathesis, RESTler'],
          ],
        },
        { type: 'code', lang: 'javascript', title: 'a k6 load test in 10 lines', code: `
import http from 'k6/http';
import { check } from 'k6';

export const options = { vus: 50, duration: '1m', thresholds: { http_req_duration: ['p(99)<300'] } };

export default function () {
  const res = http.get('https://staging.api.shop.com/books?limit=20');
  check(res, { 'status 200': (r) => r.status === 200 });
}` },
        { type: 'callout', tone: 'tip', text: 'A cheap, high-value combo: OpenAPI spec in the repo → generated docs + request validation → contract tests and a fuzz run (Schemathesis) in CI → a k6 smoke/load test against staging.' },
      ],
    },
  ],
  sde: [
    'Write the OpenAPI (or `.proto`) contract first and get it reviewed by the consuming team before coding; generate docs, mocks and SDKs from it.',
    'Require an `Idempotency-Key` on every endpoint that creates or charges something, and only auto-retry idempotent calls, with backoff and jitter.',
    'Use cursor pagination for any list that can grow, cap `limit`, and add a unique tie-breaker to sorts so exports and infinite scroll stay correct.',
    'In code review, check every ID-taking endpoint for an object-level authorisation check (BOLA), validate input with a strict schema, and confirm errors use the shared problem-details format.',
    'Treat shipped response fields as permanent: make additive changes, mark removed Protobuf fields `reserved`, and run schema-registry compatibility checks in CI for event schemas.',
    'Put auth, rate limiting and routing in the API gateway and keep business logic in services; use a BFF when web and mobile need very different payloads.',
    'Pick the auth mechanism by caller: session cookies for your own web app, OIDC + OAuth tokens for user-delegated access, API keys or client-credentials for server-to-server, HMAC signing for webhooks.',
    'Add a k6 smoke/load test and contract tests to CI for critical APIs so latency regressions and breaking changes fail the build, not production.',
  ],
  project: 'Design and document (OpenAPI) a REST API for a bookstore with cursor pagination and idempotent payments.',
  tools: 'OpenAPI, Postman',
};

export default chapter;
