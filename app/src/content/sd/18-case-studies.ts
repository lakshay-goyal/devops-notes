import type { Chapter } from '../../types';

const HEAD = ['Case', 'Key requirements', 'Core components', 'The trick / deep dive'];

const chapter: Chapter = {
  slug: 'case-studies',
  track: 'sd',
  order: 18,
  title: 'Classic HLD case studies (practice)',
  why: 'Apply everything. Do 2–3 per week.',
  level: 'Practice',
  duration: '8–10 weeks',
  tldr:
    'About 70 classic high-level design (HLD) problems, grouped by family. Problems in the same family share one or two core **tricks**: fan-out for feeds, persistent connections for chat, chunk-and-transcode for media, geohash for location, locks and idempotency for money, partitioned logs for infrastructure. For every case you get a compact design note; for the most instructive case in each family, a full step-by-step diagram that walks requirements → request path → storage → scaling → failure handling. Learn the tricks, and the other 60 problems become variations.',
  analogy:
    'Like learning chess openings: you do not memorise every game, you learn a dozen patterns and recognise which one the position calls for.',
  topics: [
    {
      title: 'Warm-up',
      subtopics: ['URL shortener (TinyURL)', 'Pastebin / GitHub Gists', 'Rate limiter', 'Unique ID generator', 'Key-value store', 'Consistent hashing', 'Word dictionary without a DB'],
      blocks: [
        { type: 'p', text: 'Warm-up problems are small enough to finish in 45 minutes yet touch every core idea: unique IDs, key-value storage, caching, partitioning and limits. Most of them reappear as *building blocks* inside the bigger designs later (every big system has a rate limiter, an ID generator and a KV store somewhere).' },
        {
          type: 'table',
          head: HEAD,
          rows: [
            ['URL shortener (TinyURL)', 'Create short code for a long URL; redirect fast; ~100 reads per write; codes never collide', 'API, ID allocator, Base62 encoder, KV store, Redis, CDN', 'Use a counter (pre-allocated ranges) + Base62 instead of hashing, so codes never collide. `302` keeps analytics; `301` lets browsers cache. See walkthrough below.'],
            ['Pastebin / GitHub Gists', 'Store text up to a few MB; public or secret links; optional expiry', 'API, metadata DB, object storage (S3), CDN, cleanup job', 'Put the **content in object storage** and only metadata (owner, expiry, S3 key) in the DB. Secret pastes need long *random* IDs so they cannot be guessed. Gists add git: every edit is a commit.'],
            ['Rate limiter', 'Allow N requests per user per window, across many servers, adding < 1 ms', 'Middleware in gateway, Redis counters, rules config', 'Token bucket or sliding-window counter stored in Redis and updated atomically (Lua script or `INCR` + `EXPIRE`). Decide **fail-open vs fail-closed** if Redis is down. Return `429` + `Retry-After`.'],
            ['Unique ID generator', 'Unique 64-bit IDs, roughly sorted by time, no central bottleneck', 'Snowflake-style library in each service; worker-ID assignment (ZooKeeper / config)', '`41 bits ms timestamp | 10 bits machine | 12 bits sequence` = 4,096 IDs per ms per machine, no coordination. Danger: clocks moving backwards. Alternatives: UUIDv7, DB ticket servers, range allocation.'],
            ['Key-value store', 'get/put at TB scale, always writable, tunable consistency', 'Partitioning ring, N replicas, gossip membership, LSM-tree storage engine', 'The Dynamo recipe: consistent hashing to place keys, replicate to N nodes, quorums `R + W > N` for consistency, hinted handoff when a node is down, Merkle trees to repair divergence.'],
            ['Consistent hashing', 'Add or remove a server while moving as few keys as possible', 'Hash ring, virtual nodes', 'Servers and keys are hashed onto a ring; a key belongs to the next server clockwise. Adding a node moves only ~1/N of keys (vs almost all with `hash % N`). Each server gets ~100 *virtual nodes* to even out the load.'],
            ['Word dictionary without a DB', 'Look up a word’s meaning fast; data is a few GB; updated rarely', 'Static sorted files, small in-memory index, CDN / object storage', 'Data is read-only, so build it **offline**: sort words, split into files of ~1 MB, keep an in-memory index of the first word in each file, binary-search. Updates = rebuild and atomically swap a version pointer.'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Walkthrough: URL shortener',
            caption: 'A write path that never collides and a read path that rarely touches the database.',
            zones: [{ id: 'data', x: 6.2, y: -0.8, w: 4.6, d: 5.8, label: 'Data tier', color: 'teal' }],
            nodes: [
              { id: 'u', kind: 'browser', x: 0, y: 2.4, label: 'Browser', desc: 'Either creates a short link (POST) or clicks one (GET /2crtgef).' },
              { id: 'lb', kind: 'lb', x: 2.4, y: 2.4, label: 'Load balancer', desc: 'Spreads requests over stateless API servers.' },
              { id: 'api', kind: 'server', x: 4.8, y: 2.4, label: 'Shortener API', desc: 'Stateless. Creates codes and serves redirects. Holds a block of pre-allocated IDs in memory.' },
              { id: 'idg', kind: 'cpu', x: 4.8, y: 0, label: 'ID allocator', sub: 'hands out ranges', color: 'indigo', desc: 'Gives each API server a range of 1M IDs at a time (e.g. 125,000,000,000–125,000,999,999). Servers then generate IDs locally with no coordination.' },
              { id: 'cache', kind: 'cache', x: 7.6, y: 0.6, label: 'Redis', sub: 'hot codes', desc: 'Caches code → long URL for popular links. 20% of links get 80% of clicks.' },
              { id: 'db', kind: 'db', x: 7.6, y: 4.2, label: 'KV store', sub: 'code → URL', color: 'teal', desc: 'DynamoDB/Cassandra-style table keyed by short code. Simple lookups, no joins, easy to shard.' },
              { id: 'db2', kind: 'db', x: 10, y: 4.2, label: 'KV shard 2', sub: 'code → URL', color: 'teal', appear: 5, desc: 'A second partition added as data grows. Codes are spread by hash(code).' },
              { id: 'q', kind: 'queue', x: 4.8, y: 5, label: 'Click events', color: 'orange', appear: 4, desc: 'Analytics are written asynchronously so they never slow the redirect.' },
            ],
            edges: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 'api' }, { from: 'api', to: 'idg', dashed: true }, { from: 'api', to: 'cache' }, { from: 'api', to: 'db' }, { from: 'api', to: 'db2' }, { from: 'api', to: 'q' }],
            steps: [
              { title: 'Requirements & estimates', text: '100M new links/month ≈ 40 writes/s; 100:1 read ratio ≈ 4,000 redirects/s. 7 Base62 characters give 62⁷ ≈ 3.5 trillion codes: plenty. 5 years × 1.2B links × 500 B ≈ 3 TB.', focus: ['u', 'api', 'db'], badges: [{ node: 'api', text: '4k reads/s · 40 writes/s', tone: 'info' }] },
              { title: 'Create: counter + Base62', text: '`POST /urls` → the API takes the next number from its local range (no DB round trip), Base62-encodes it (125,000,000,123 → `2crtgef`) and writes the mapping. No hashing, so no collision checks.', focus: ['u', 'lb', 'api', 'idg', 'db'], flows: [{ from: 'u', to: 'lb', label: 'POST' }, { from: 'lb', to: 'api' }, { from: 'idg', to: 'api', label: 'range of 1M' }, { from: 'api', to: 'db', label: 'PUT 2crtgef' }] },
              { title: 'Redirect: cache hit', text: '`GET /2crtgef` → Redis has it → respond `302 Location: https://…`. The DB is never touched for popular links.', focus: ['u', 'lb', 'api', 'cache'], flows: [{ from: 'u', to: 'lb', label: 'GET /2crtgef' }, { from: 'lb', to: 'api' }, { from: 'api', to: 'cache', label: 'GET' }], badges: [{ node: 'cache', text: 'HIT', tone: 'good' }] },
              { title: 'Redirect: cache miss', text: 'A cold link misses Redis, is read from the KV store and written back to the cache with a TTL.', focus: ['api', 'cache', 'db'], flows: [{ from: 'api', to: 'db', label: 'GET', color: 'red' }, { from: 'api', to: 'cache', label: 'SET', color: 'green' }], badges: [{ node: 'cache', text: 'MISS', tone: 'bad' }] },
              { title: 'Analytics off the hot path', text: 'Each redirect drops a click event on a queue; a separate consumer aggregates counts. With `301` the browser would cache the redirect and you would lose these clicks; that is the 301 vs 302 trade-off.', focus: ['api', 'q'], flows: [{ from: 'api', to: 'q', label: 'click', color: 'orange' }] },
              { title: 'Scale the data tier', text: 'At billions of rows, shard the KV store by `hash(code)`. Lookups always know their shard, so there are no cross-shard queries.', focus: ['api', 'db', 'db2'], flows: [{ from: 'api', to: 'db2', label: 'hash → shard 2' }], badges: [{ node: 'db2', text: 'new shard', tone: 'good' }] },
              { title: 'Failure handling', text: 'Redis node dies → requests fall through to the KV store (which must be sized for it) while a replica takes over. ID allocator down → servers keep issuing from their current range for hours.', focus: ['cache', 'db', 'idg', 'api'], down: ['cache'], badges: [{ node: 'db', text: 'load ↑ but OK', tone: 'warn' }, { node: 'api', text: '900k IDs left', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'Base62 encode a counter', code: `
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"

def base62(n: int) -> str:
    s = ""
    while n:
        n, r = divmod(n, 62)
        s = ALPHABET[r] + s
    return s or "0"

print(base62(125_000_000_123))   # '2crtgef' -> short, unique, no collision check needed` },
        { type: 'callout', tone: 'tip', text: 'Interviewers love "how do you avoid collisions?" The clean answer is: don’t hash, count. A counter can’t collide; ranges remove the counter as a bottleneck.' },
      ],
    },
    {
      title: 'Social & content',
      subtopics: ['News feed (Twitter / Facebook)', 'Instagram & photo upload at scale', 'Private photos & Gravatar', 'Reddit / comments system', 'Stack Overflow', 'Twitter trends / hashtag counter', 'Tinder feed', 'Search autocomplete', 'Web crawler', 'Notification system'],
      blocks: [
        { type: 'p', text: 'Social products are overwhelmingly **read-heavy**: one post is read thousands of times. The recurring tricks are precomputing what people will read (feeds, suggestions, decks), pushing media to object storage + CDN, and counting approximately when exact counts are too expensive.' },
        {
          type: 'table',
          head: HEAD,
          rows: [
            ['News feed (Twitter / Facebook)', 'Feed loads in < 200 ms; new posts visible within seconds; reads ≫ writes', 'Post service, fan-out workers, feed cache, follower graph, posts store', '**Hybrid fan-out**: push post IDs into followers’ feed lists on write, but pull celebrity posts at read time. See walkthrough.'],
            ['Instagram & photo upload at scale', 'Billions of photos, several sizes each, fast viewing worldwide', 'Pre-signed upload to S3, resize workers, CDN, metadata DB sharded by user', 'Clients upload **directly to object storage** with a pre-signed URL (API servers never touch bytes); an async pipeline makes thumbnails; the CDN serves them. Instagram generates shard-aware 64-bit IDs inside Postgres.'],
            ['Private photos & Gravatar', 'Only allowed viewers see private photos; Gravatar serves an avatar for any email, everywhere', 'Signed URLs, CDN token auth; hash(email) → image key', 'Private: never use guessable public URLs; issue **short-lived signed CDN URLs** after an auth check. Gravatar: key the image by a hash of the normalised email, so any site can build the URL without an API call; heavy CDN caching plus a default image.'],
            ['Reddit / comments system', 'Deeply nested threads, votes, sort by best/hot, huge threads', 'Comments DB, vote counters, ranking jobs, thread cache', 'Store `parent_id` (or a materialised path like `1/7/42`) to build trees; votes update counters asynchronously; precompute rank scores; load the top N branches and "load more" lazily.'],
            ['Stack Overflow', 'Q&A, tags, search, reputation at top-50 web scale', 'A few big SQL Server boxes, Redis, Elasticsearch, aggressive caching', 'The lesson is restraint: a well-tuned **monolith** with vertical scaling and caching served billions of page views on a handful of servers. Do not distribute what you can cache.'],
            ['Twitter trends / hashtag counter', 'Top-K hashtags per region over a sliding window, updated every minute', 'Kafka, stream processor, count-min sketch, top-K heap', 'Count per time bucket with a **count-min sketch** (fixed memory, small over-count); a trend is a high *rate vs. its usual baseline*, not a high raw count; keep a min-heap of the top K.'],
            ['Tinder feed', 'Show nearby people matching preferences, never repeat, detect mutual likes', 'Geo-sharded user index, per-user candidate deck, swipe store', 'Precompute a **deck** of ranked candidates per user (geo + preferences + score) and serve from cache; record right-swipes; a match is when the reverse swipe exists; a seen-set (or Bloom filter) prevents repeats.'],
            ['Search autocomplete', 'Top 5 suggestions per keystroke in < 50 ms', 'Trie with top-K per node, offline aggregation of query logs, cache/CDN', 'Store the **top-K completions at every trie node**, rebuilt periodically from query logs, so a lookup is one walk down the prefix. Clients debounce keystrokes and cache results.'],
            ['Web crawler', 'Crawl billions of pages politely; avoid duplicates and traps; prioritise important pages', 'URL frontier, fetchers, DNS cache, parser, dedupe, content store', 'The frontier has **per-host queues** to enforce politeness and robots.txt; seen-URL Bloom filter; near-duplicate pages detected with SimHash; depth limits avoid infinite calendar-style traps.'],
            ['Notification system', 'Push / SMS / email reliably; user preferences; no duplicates; rate limits', 'Notification API, preference DB, queue per channel, workers, APNs/FCM/Twilio/SES', 'Queue per channel with retries and **idempotency keys** so a retry never double-sends; per-user rate limits and quiet hours; track delivery status from provider callbacks.'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Walkthrough: news feed with hybrid fan-out',
            caption: 'Normal users’ posts are pushed into followers’ feeds at write time; celebrities’ posts are pulled at read time.',
            zones: [
              { id: 'w', x: -0.8, y: -0.6, w: 11.2, d: 2.8, label: 'Write path', color: 'orange' },
              { id: 'r', x: 3.6, y: 4.8, w: 5, d: 2.6, label: 'Read path', color: 'blue' },
            ],
            nodes: [
              { id: 'alice', kind: 'phone', x: 0, y: 0.8, label: 'Alice posts', sub: '300 followers', desc: 'A normal user publishing a post.' },
              { id: 'post', kind: 'server', x: 2.4, y: 0.8, label: 'Post service', desc: 'Validates and stores the post, then emits a "new post" event.' },
              { id: 'pdb', kind: 'db', x: 2.4, y: 3.6, label: 'Posts store', sub: 'sharded by id', desc: 'Source of truth for post content, keyed by post ID.' },
              { id: 'q', kind: 'queue', x: 4.8, y: 0.8, label: 'Fan-out queue', desc: 'Decouples posting from the (possibly large) fan-out work.' },
              { id: 'fw', kind: 'server', x: 7.2, y: 0.8, label: 'Fan-out workers', desc: 'For each follower, push the new post ID into that follower’s feed list.' },
              { id: 'graph', kind: 'db', x: 9.6, y: 0.8, label: 'Follower graph', color: 'indigo', desc: 'Who follows whom. Answers "list followers of Alice".' },
              { id: 'fc', kind: 'cache', x: 7.2, y: 3.6, label: 'Feed cache', sub: 'list of IDs/user', color: 'teal', desc: 'Redis list per user: the latest ~800 post IDs for their home feed. IDs only; content is fetched separately.' },
              { id: 'bob', kind: 'phone', x: 4.4, y: 6.2, label: 'Bob opens app', desc: 'A follower loading his home feed.' },
              { id: 'fsvc', kind: 'server', x: 7.2, y: 6.2, label: 'Feed service', desc: 'Reads Bob’s precomputed list, merges in celebrity posts, hydrates content and ranks.' },
            ],
            edges: [
              { from: 'alice', to: 'post' }, { from: 'post', to: 'pdb' }, { from: 'post', to: 'q' }, { from: 'q', to: 'fw' }, { from: 'fw', to: 'graph' }, { from: 'fw', to: 'fc' },
              { from: 'bob', to: 'fsvc' }, { from: 'fsvc', to: 'fc' }, { from: 'fsvc', to: 'pdb', dashed: true },
            ],
            steps: [
              { title: 'Requirements', text: '300M daily users, each opens the feed ~10×/day ≈ 35k feed reads/s, but only ~6k posts/s. Reads dominate, so do the work at write time and make reads cheap.', focus: ['bob', 'fsvc', 'alice'], badges: [{ node: 'fsvc', text: '35k reads/s', tone: 'info' }, { node: 'alice', text: '6k posts/s', tone: 'info' }] },
              { title: 'Write path', text: 'Alice posts. The post service stores it and drops an event on the fan-out queue, then immediately returns success to Alice.', focus: ['alice', 'post', 'pdb', 'q'], flows: [{ from: 'alice', to: 'post', label: 'POST' }, { from: 'post', to: 'pdb', label: 'save' }, { from: 'post', to: 'q', label: 'event' }] },
              { title: 'Fan-out on write', text: 'Workers load Alice’s 300 followers and `LPUSH` her post ID onto each follower’s feed list (trimmed to 800). 300 small writes: cheap.', focus: ['q', 'fw', 'graph', 'fc'], flows: [{ from: 'q', to: 'fw' }, { from: 'fw', to: 'graph', label: 'followers?' }, { from: 'fw', to: 'fc', label: 'LPUSH ×300', color: 'green' }] },
              { title: 'Read path', text: 'Bob opens the app. The feed service reads his ready-made ID list (one Redis call), then fetches post content in a batch from cache / posts store.', focus: ['bob', 'fsvc', 'fc', 'pdb'], flows: [{ from: 'bob', to: 'fsvc', label: 'GET /feed' }, { from: 'fsvc', to: 'fc', label: 'LRANGE 0 50' }, { from: 'fsvc', to: 'pdb', label: 'hydrate' }], badges: [{ node: 'fsvc', text: 'p99 80 ms', tone: 'good' }] },
              { title: 'The celebrity problem', text: 'A star with 50M followers would trigger 50M writes per post. So accounts above a threshold are **not** fanned out; at read time the feed service pulls their recent posts and merges them in.', focus: ['fw', 'fsvc', 'pdb'], flows: [{ from: 'fsvc', to: 'pdb', label: 'pull celeb posts', color: 'orange' }], badges: [{ node: 'fw', text: 'skip > 1M followers', tone: 'warn' }] },
              { title: 'Failure: feed cache lost', text: 'A cache node dies and some users’ lists are gone. The feed service rebuilds a list on demand (pull from followees’ recent posts), slower once, then cached again.', focus: ['fc', 'fsvc', 'pdb'], down: ['fc'], flows: [{ from: 'fsvc', to: 'pdb', label: 'rebuild', color: 'orange' }], badges: [{ node: 'fsvc', text: 'degraded, not down', tone: 'warn' }] },
            ],
          },
        },
        { type: 'callout', tone: 'key', text: 'Push (fan-out on write) makes reads cheap; pull (fan-out on read) makes writes cheap. Real feeds use both, switched by follower count.' },
      ],
    },
    {
      title: 'Messaging & real-time',
      subtopics: ['Chat app (WhatsApp)', 'Slack real-time messaging', 'Online/offline indicator', 'Video conferencing (Zoom)', 'Live text commentary (Cricbuzz)', 'Real-time gaming leaderboard', 'Google Docs (collaborative editor)', 'Deployment log streamer'],
      blocks: [
        { type: 'p', text: 'Real-time systems keep a **persistent connection** (WebSocket, SSE or UDP for media) open to each client, so the server can push the moment something happens. The recurring problems: knowing which server holds which user’s connection, delivering in order exactly once to the user, handling users who are offline, and fanning out to many viewers.' },
        {
          type: 'table',
          head: HEAD,
          rows: [
            ['Chat app (WhatsApp)', '1:1 and group chats, ordered, offline delivery, sent/delivered/read ticks', 'WebSocket chat servers, session registry, message store, push service', 'Persist first, then route via a user → server registry; store-and-forward for offline users. See walkthrough.'],
            ['Slack real-time messaging', 'Channels with up to 100k members, history, search, many devices per user', 'WebSocket gateways, channel servers, MySQL (Vitess), job queue, search', 'Write the message to the DB first, then channel servers (consistent-hashed by channel) fan it out to gateways holding members’ sockets. Reconnecting clients catch up from their last-seen timestamp.'],
            ['Online/offline indicator', 'Show presence of millions of users quickly and cheaply', 'Client heartbeats, presence service (Redis with TTL), pub/sub', 'Heartbeat every ~30 s refreshes a key with TTL; expiry means offline (no explicit logout needed). Push changes only to users **currently viewing** that contact, and debounce flapping connections.'],
            ['Video conferencing (Zoom)', 'Low-latency audio/video for 2–1,000 people over bad networks', 'Signalling server, SFU media servers, TURN relays, WebRTC/UDP', 'An **SFU** (selective forwarding unit) forwards streams without mixing them; senders send *simulcast* (several qualities) and each receiver gets the one its bandwidth can handle. UDP, because late video is useless.'],
            ['Live text commentary (Cricbuzz)', 'Millions follow the same match; few writers; 1–3 s delay is fine', 'Commentator CMS, pub/sub, SSE or polling, CDN with tiny TTL', 'A pure broadcast: cache the latest updates at the **CDN with a 1–2 s TTL** so millions of polls collapse into a few origin hits, or push via SSE through a fan-out tier.'],
            ['Real-time gaming leaderboard', 'Update scores live; show top 100 and *my* rank among millions', 'Redis sorted sets, sharding by game/region', '`ZINCRBY` to update and `ZREVRANK` to get rank in O(log N). For hundreds of millions of players, shard by score range or show exact ranks only near the top and approximate percentiles below.'],
            ['Google Docs (collaborative editor)', 'Many people type in one doc at once; everyone converges; instant local echo', 'WebSocket collab servers, operation log, snapshots', 'Concurrent edits are merged with **Operational Transformation** (server re-bases each op against ones it has not seen) or **CRDTs** (data types that merge in any order). One server session owns each doc; periodic snapshots + op log.'],
            ['Deployment log streamer', 'Stream live build/deploy logs to many viewers, keep them afterwards', 'Log agents, Redis Streams / Kafka, SSE gateway, object storage', 'Append each job’s lines to a stream; viewers tail it from an offset over SSE (late joiners replay from 0); when the job ends, compact the stream into a file in S3.'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Walkthrough: WhatsApp message delivery and offline storage',
            caption: 'Persist, look up where the recipient is connected, deliver, acknowledge, and store-and-forward when they are offline.',
            nodes: [
              { id: 'a', kind: 'phone', x: 0, y: 3, label: 'Alice', desc: 'Holds a persistent WebSocket to chat server 1.' },
              { id: 'cs1', kind: 'server', x: 2.4, y: 3, label: 'Chat server 1', sub: 'WebSockets', desc: 'Holds ~1M open connections. Stateless apart from the sockets it holds.' },
              { id: 'reg', kind: 'cache', x: 4.4, y: 0, label: 'Session registry', sub: 'user → server', color: 'indigo', desc: 'Redis map of which chat server each online user is connected to, refreshed by heartbeats with a TTL.' },
              { id: 'store', kind: 'db', x: 4.8, y: 5.6, label: 'Message store', sub: 'per-user inbox', color: 'teal', desc: 'Cassandra/HBase-style store keyed by (recipient, sequence). Holds messages until delivered (WhatsApp deletes them after delivery).' },
              { id: 'cs2', kind: 'server', x: 7.2, y: 3, label: 'Chat server 2', sub: 'WebSockets', desc: 'The server Bob is connected to.' },
              { id: 'b', kind: 'phone', x: 9.6, y: 3, label: 'Bob', desc: 'The recipient. Sometimes online, sometimes not.' },
              { id: 'push', kind: 'cloud', x: 9.6, y: 6.2, label: 'APNs / FCM', sub: 'push', color: 'slate', desc: 'Apple / Google push services, used to wake Bob’s phone when he has no open connection.' },
            ],
            edges: [{ from: 'a', to: 'cs1' }, { from: 'cs1', to: 'reg' }, { from: 'cs1', to: 'store' }, { from: 'cs1', to: 'cs2' }, { from: 'cs2', to: 'b' }, { from: 'cs2', to: 'store' }, { from: 'cs1', to: 'push', dashed: true }, { from: 'push', to: 'b', dashed: true }],
            steps: [
              { title: 'Requirements', text: '2B users, ~100B messages/day (~1M/s), per-chat ordering, delivery even if the recipient is offline for weeks, ✓ / ✓✓ / blue ticks, end-to-end encryption (servers only see ciphertext).', focus: ['a', 'b'], badges: [{ node: 'cs1', text: '~1M msgs/s', tone: 'info' }] },
              { title: 'Persistent connections', text: 'Each phone keeps a WebSocket open to some chat server. On connect, the server records `bob → cs2` in the registry with a TTL refreshed by heartbeats.', focus: ['a', 'cs1', 'cs2', 'b', 'reg'], flows: [{ from: 'cs2', to: 'reg', label: 'bob → cs2' }, { from: 'cs1', to: 'reg', label: 'alice → cs1' }] },
              { title: 'Send: persist first', text: 'Alice sends a message with a client-generated ID (for dedupe on retry). cs1 writes it to Bob’s inbox in the store, then acks: Alice sees one tick ✓.', focus: ['a', 'cs1', 'store'], flows: [{ from: 'a', to: 'cs1', label: 'msg #c81' }, { from: 'cs1', to: 'store', label: 'append' }, { from: 'cs1', to: 'a', label: '✓ sent', color: 'green' }] },
              { title: 'Route and deliver', text: 'cs1 asks the registry where Bob is (cs2) and forwards the message. Bob’s phone acks; the ack flows back so Alice sees ✓✓ and the stored copy is deleted.', focus: ['cs1', 'reg', 'cs2', 'b'], flows: [{ from: 'cs1', to: 'reg', label: 'where is bob?' }, { from: 'cs1', to: 'cs2', label: 'msg' }, { from: 'cs2', to: 'b', label: 'msg' }, { from: 'b', to: 'cs2', label: '✓✓ ack', color: 'green' }] },
              { title: 'Bob is offline', text: 'No registry entry for Bob. The message simply stays in his inbox in the store, and a push notification (content-free, it is encrypted) wakes his phone.', focus: ['cs1', 'store', 'push', 'b'], down: ['b'], flows: [{ from: 'cs1', to: 'push', label: 'notify', color: 'orange' }], badges: [{ node: 'store', text: '3 pending', tone: 'warn' }] },
              { title: 'Reconnect and drain', text: 'Bob comes online on cs2, sends his last received sequence number, and cs2 delivers everything after it, in order. Each ack deletes the stored copy.', focus: ['b', 'cs2', 'store'], flows: [{ from: 'b', to: 'cs2', label: 'since seq 41' }, { from: 'store', to: 'cs2', label: '3 msgs' }, { from: 'cs2', to: 'b', label: 'deliver', color: 'green' }], badges: [{ node: 'store', text: '0 pending', tone: 'good' }] },
              { title: 'Failure: a chat server dies', text: 'cs2 crashes. Bob’s app reconnects through the load balancer to another server, which re-registers him. Nothing is lost: un-acked messages are still in the store, and duplicates are dropped by message ID.', focus: ['cs2', 'store', 'reg'], down: ['cs2'], badges: [{ node: 'reg', text: 'bob → cs7', tone: 'good' }, { node: 'store', text: 'safe', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'key', text: 'Write the message durably **before** acknowledging the sender, and delete it only **after** the recipient acknowledges. Everything else (routing, push, reconnect) can then fail safely.' },
      ],
    },
    {
      title: 'Media & storage',
      subtopics: ['YouTube / Netflix', 'Live streaming', 'Spotify', 'Dropbox / Google Drive', 'S3-like object storage', 'CDN'],
      blocks: [
        { type: 'p', text: 'Media systems move huge bytes, so the rule is: **keep bytes away from your app servers**. Clients upload straight to object storage, background workers process the bytes, and a CDN delivers them. App servers only handle small metadata. The other recurring trick is chunking: split big things into pieces you can process, dedupe, retry and stream independently.' },
        {
          type: 'table',
          head: HEAD,
          rows: [
            ['YouTube / Netflix', 'Upload once, watch on any device and bandwidth; start in < 2 s; billions of hours/day', 'Upload service, object storage, transcode pipeline, metadata DB, CDN', 'Chunked transcoding into many resolutions + adaptive bitrate streaming via CDN. Netflix places its own CDN boxes (Open Connect) inside ISPs and pre-fills them at night. See walkthrough.'],
            ['Live streaming', 'Ingest from a streamer, deliver to millions with a few seconds of delay', 'RTMP/SRT ingest, live transcoders, HLS/LL-HLS packager, CDN, chat', 'Same as VOD but with no time to spare: 1–2 s segments transcoded in real time, CDN fan-out tree. Smaller segments = lower latency but more overhead and rebuffering risk.'],
            ['Spotify', '100M+ tracks, instant playback, offline downloads, personalisation', 'Catalog/metadata services, audio files in object storage + CDN, client cache, recommendation pipeline', 'Tracks are small (3–10 MB), so the client **prefetches the next track** and caches aggressively; playback starts from local cache. Recommendations (Discover Weekly) are computed in batch.'],
            ['Dropbox / Google Drive', 'Sync files across devices, versions, large files, sharing', 'Client sync engine, block service, metadata DB, object storage, notification (long-poll)', 'Split files into ~4 MB **blocks named by content hash**: upload only blocks that changed, and identical blocks are stored once (dedupe). Metadata is a journal of file → block lists; devices long-poll for changes.'],
            ['S3-like object storage', 'Trillions of objects, 11 nines durability, simple PUT/GET by key', 'API front end, metadata service (bucket + key → placement), storage nodes, repair service', 'Separate **metadata** from **data**. Store data with erasure coding (e.g. 8 data + 4 parity chunks across racks/AZs): survives 4 lost chunks at 1.5× storage instead of 3×. Background scrubbers repair silently.'],
            ['CDN', 'Serve content from near the user; absorb spikes; shield the origin', 'Edge POPs, Anycast/GeoDNS routing, tiered caches (edge → shield → origin), purge API', 'Route users to the nearest healthy POP; a **shield tier** collapses misses from many edges into one origin request; cache keys and TTLs decide hit ratio; versioned URLs avoid purges.'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Walkthrough: YouTube upload → transcode → CDN',
            caption: 'Bytes go straight to storage, a queue of small jobs turns one upload into dozens of renditions, and the CDN serves them.',
            zones: [{ id: 'proc', x: 3.8, y: 3.6, w: 4.6, d: 2.2, label: 'Processing (async)', color: 'purple' }],
            nodes: [
              { id: 'cr', kind: 'browser', x: 0, y: 2, label: 'Creator', desc: 'Uploads a 2 GB, 20-minute 4K video.' },
              { id: 'up', kind: 'server', x: 2.4, y: 2, label: 'Upload service', desc: 'Authenticates, creates the video record, and hands out pre-signed URLs for chunked, resumable upload. Never touches video bytes.' },
              { id: 'meta', kind: 'db', x: 2.4, y: 4.6, label: 'Metadata DB', sub: 'status, titles', desc: 'Video records: owner, title, status (uploading → processing → ready), renditions. YouTube scaled MySQL with Vitess.' },
              { id: 'raw', kind: 'bucket', x: 4.8, y: 2, label: 'Raw bucket', desc: 'Original uploads, kept for re-encoding with better codecs later.' },
              { id: 'q', kind: 'queue', x: 4.8, y: 4.6, label: 'Transcode jobs', color: 'orange', desc: 'One job per (segment, rendition). Hundreds of small jobs per video instead of one giant one.' },
              { id: 'tw', kind: 'server', x: 7.2, y: 4.6, label: 'Transcoders', sub: 'autoscaled', color: 'purple', desc: 'Workers that encode a 10 s segment into one resolution/codec (H.264, VP9, AV1), then write the output.' },
              { id: 'out', kind: 'bucket', x: 7.2, y: 2, label: 'Segments', sub: '240p … 4K', color: 'green', desc: 'Encoded segments plus HLS/DASH manifests listing every quality level.' },
              { id: 'cdn', kind: 'cdn', x: 9.6, y: 2, label: 'CDN edge', desc: 'Caches popular segments near viewers. The long tail is fetched from origin on demand.' },
              { id: 'v', kind: 'phone', x: 9.8, y: 4.8, label: 'Viewer', desc: 'Plays the video, switching quality segment by segment as bandwidth changes.' },
            ],
            edges: [{ from: 'cr', to: 'up' }, { from: 'up', to: 'meta' }, { from: 'cr', to: 'raw', dashed: true }, { from: 'raw', to: 'q' }, { from: 'q', to: 'tw' }, { from: 'tw', to: 'out' }, { from: 'out', to: 'cdn' }, { from: 'cdn', to: 'v' }],
            steps: [
              { title: 'Requirements', text: '500 hours uploaded per minute, ~1B hours watched per day, playback starts in < 2 s on any device and network. Watching ≫ uploading, so optimise delivery; processing can be async.', focus: ['cr', 'v'], badges: [{ node: 'v', text: '1B h/day', tone: 'info' }] },
              { title: 'Upload directly to storage', text: 'The upload service creates a `processing` record and returns pre-signed URLs. The client uploads 8 MB chunks straight to the raw bucket; a dropped connection resumes from the last chunk.', focus: ['cr', 'up', 'meta', 'raw'], flows: [{ from: 'cr', to: 'up', label: 'init' }, { from: 'up', to: 'meta', label: 'status=uploading' }, { from: 'cr', to: 'raw', label: 'chunks', speed: 2.4 }] },
              { title: 'Split into many small jobs', text: 'When the upload completes, the video is split into ~10 s segments and a job is queued for every (segment, rendition): 120 segments × 8 qualities = 960 jobs.', focus: ['raw', 'q'], flows: [{ from: 'raw', to: 'q', label: '960 jobs' }], badges: [{ node: 'q', text: '960 queued', tone: 'info' }] },
              { title: 'Transcode in parallel', text: 'Hundreds of workers encode segments in parallel, so a 20-minute video is ready in about a minute. Outputs go to the segments bucket; when all are done, status becomes `ready`.', focus: ['q', 'tw', 'out', 'meta'], flows: [{ from: 'q', to: 'tw' }, { from: 'tw', to: 'out', label: '1080p seg 37' }, { from: 'up', to: 'meta', label: 'ready', color: 'green' }], badges: [{ node: 'tw', text: '400 workers', tone: 'good' }] },
              { title: 'Playback via CDN', text: 'The player fetches a manifest, then segments from the nearest edge. Adaptive bitrate: if bandwidth drops, the next segment is fetched at 480p instead of 1080p, with no rebuffering.', focus: ['out', 'cdn', 'v'], flows: [{ from: 'out', to: 'cdn', label: 'fill' }, { from: 'cdn', to: 'v', label: 'seg 1080p → 480p', color: 'green' }], badges: [{ node: 'cdn', text: 'HIT 97%', tone: 'good' }] },
              { title: 'Failure: a worker dies', text: 'A transcoder crashes mid-job. The job was never acknowledged, so it becomes visible again on the queue and another worker redoes just that segment. Output paths are deterministic, so a retry simply overwrites.', focus: ['q', 'tw'], down: ['tw'], flows: [{ from: 'q', to: 'tw', label: 'retry seg 37', color: 'orange' }], badges: [{ node: 'q', text: 'visibility timeout', tone: 'warn' }] },
            ],
          },
        },
        { type: 'callout', tone: 'tip', text: 'Saying "client uploads to S3 with a pre-signed URL, an event triggers a queue of chunked jobs, results go to a CDN" covers 80% of every media question.' },
      ],
    },
    {
      title: 'Location-based',
      subtopics: ['Uber / Ola ride-hailing', 'Yelp / proximity service', 'Nearby friends', 'Google Maps', 'Food delivery (Swiggy / DoorDash)'],
      blocks: [
        { type: 'p', text: 'Location problems all ask "what is near this point?" efficiently. Databases cannot index 2-D distance well with normal B-trees, so we turn 2-D positions into 1-D keys. A **geohash** encodes latitude/longitude into a string where a shared prefix means nearby (`tdr1y` ⊂ `tdr1`); each extra character shrinks the cell. A **quadtree** recursively splits busy areas into four. Search the user’s cell plus its 8 neighbours (so you don’t miss someone just across a border), then filter by exact distance.' },
        {
          type: 'table',
          head: HEAD,
          rows: [
            ['Uber / Ola ride-hailing', 'Track millions of moving drivers; match a rider in seconds; never double-assign', 'Location service, in-memory geo index, matcher, trip service, push gateway', 'Locations live in an **in-memory geohash index** (overwritten every few seconds, never a DB row per ping); a short lock prevents two matchers grabbing one driver. See walkthrough.'],
            ['Yelp / proximity service', 'Find businesses within a radius; read-heavy; businesses rarely move', 'Business DB, geo index (geohash column or quadtree), cache', 'Data is nearly static, so precompute: store a geohash per business with an index, or build an **in-memory quadtree** at startup. Query cell + neighbours, then sort by distance and rating.'],
            ['Nearby friends', 'Show opted-in friends within 5 km, updating every ~30 s', 'WebSocket servers, location cache with TTL, Redis pub/sub channel per user', 'Each user publishes their location to their own channel; online friends subscribe and compute distance themselves. The challenge is pub/sub fan-out volume, not geo-indexing.'],
            ['Google Maps', 'Render maps at every zoom; fastest routes on a planet-sized road graph; live ETAs', 'Tile servers + CDN, routing engine, traffic ingestion, ETA models', 'Pre-rendered **map tiles** per zoom level served from CDN; routing on precomputed hierarchies (contraction hierarchies / graph partitions) instead of plain Dijkstra; ETAs from ML on live speed data from phones.'],
            ['Food delivery (Swiggy / DoorDash)', 'Browse nearby restaurants, order, assign a courier, track live', 'Restaurant search (geo), order service (state machine), dispatch, location tracking', 'A three-sided marketplace. Orders move through a **state machine** (placed → accepted → picked up → delivered); dispatch runs every few seconds to optimise *batches* of orders and couriers together, using predicted food-ready time.'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Walkthrough: Uber matching with geohash',
            caption: 'Driver pings update an in-memory geo index; the matcher searches nearby cells and locks a driver before offering the ride.',
            zones: [{ id: 'cell', x: 3.8, y: -0.8, w: 2.2, d: 2, label: 'geohash cells', color: 'teal' }],
            nodes: [
              { id: 'drv', kind: 'phone', x: 0, y: 0.2, label: 'Drivers', sub: 'GPS every 4 s', desc: 'Millions of driver apps sending location pings.' },
              { id: 'loc', kind: 'server', x: 2.4, y: 0, label: 'Location svc', desc: 'Receives pings, computes the geohash and updates the index. Stateless and horizontally scaled.' },
              { id: 'geo', kind: 'cache', x: 4.8, y: 0.2, label: 'Geo index', sub: 'cell → drivers', color: 'teal', desc: 'Redis (or in-memory service) mapping geohash cell → set of available drivers, with TTLs so silent drivers disappear.' },
              { id: 'rider', kind: 'phone', x: 0, y: 3.8, label: 'Rider', desc: 'Requests a ride from a pickup point.' },
              { id: 'ride', kind: 'server', x: 2.4, y: 3.8, label: 'Ride service', desc: 'Creates the ride request, prices it, and asks the matcher for a driver.' },
              { id: 'match', kind: 'server', x: 5.2, y: 3.6, label: 'Matcher', color: 'indigo', desc: 'Finds candidate drivers near the pickup, ranks by ETA, and offers the ride to the best one.' },
              { id: 'trip', kind: 'db', x: 4.8, y: 6.4, label: 'Trips DB', desc: 'Durable record of the trip and its state transitions (requested → accepted → started → completed).' },
              { id: 'lockk', kind: 'lock', x: 8, y: 1.6, label: 'Driver lock', sub: 'SET NX EX 15', color: 'red', desc: 'Short-lived lock on a driver so two matchers cannot offer them two rides at once.' },
              { id: 'd1', kind: 'phone', x: 8, y: 4.4, label: 'Driver Raj', color: 'green', desc: 'The best-ranked nearby driver who receives the offer.' },
            ],
            edges: [{ from: 'drv', to: 'loc' }, { from: 'loc', to: 'geo' }, { from: 'rider', to: 'ride' }, { from: 'ride', to: 'match' }, { from: 'match', to: 'geo' }, { from: 'match', to: 'lockk' }, { from: 'match', to: 'd1' }, { from: 'ride', to: 'trip' }],
            steps: [
              { title: 'Requirements', text: '5M active drivers × 1 ping / 4 s ≈ 1.25M location writes/s. 20M rides/day. Match in < 5 s and never give one driver two rides.', focus: ['drv', 'rider'], badges: [{ node: 'loc', text: '1.25M writes/s', tone: 'info' }] },
              { title: 'Location ingestion', text: 'Each ping is turned into a geohash (6 chars ≈ 1.2 km cell) and the driver is moved to that cell in the in-memory index. No database write per ping; history goes to a log asynchronously.', focus: ['drv', 'loc', 'geo'], flows: [{ from: 'drv', to: 'loc', label: 'lat,lng' }, { from: 'loc', to: 'geo', label: 'tdr1y7 += raj' }] },
              { title: 'Ride request', text: 'The rider asks for a ride. The ride service records it and calls the matcher with the pickup point.', focus: ['rider', 'ride', 'match', 'trip'], flows: [{ from: 'rider', to: 'ride', label: 'request' }, { from: 'ride', to: 'trip', label: 'requested' }, { from: 'ride', to: 'match' }] },
              { title: 'Search nearby cells', text: 'The matcher computes the pickup’s cell plus its 8 neighbours, reads the available drivers in those 9 cells, and ranks them by road ETA (not straight-line distance).', focus: ['match', 'geo'], flows: [{ from: 'match', to: 'geo', label: '9 cells' }], badges: [{ node: 'match', text: '14 candidates', tone: 'info' }] },
              { title: 'Lock, then offer', text: 'Before offering, the matcher takes a 15 s lock on Raj (`SET driver:raj ride:123 NX EX 15`). Another matcher trying Raj at the same instant fails and moves on. Raj accepts; the trip is updated.', focus: ['match', 'lockk', 'd1'], flows: [{ from: 'match', to: 'lockk', label: 'SET NX' }, { from: 'match', to: 'd1', label: 'offer' }, { from: 'd1', to: 'match', label: 'accept', color: 'green' }], badges: [{ node: 'lockk', text: 'raj → ride 123', tone: 'good' }] },
              { title: 'Failure: no answer', text: 'If Raj ignores the offer, the lock expires after 15 s and the matcher offers the next driver. Drivers whose app dies stop pinging, their index entries expire, and they vanish from search.', focus: ['d1', 'lockk', 'match'], down: ['d1'], badges: [{ node: 'lockk', text: 'expired', tone: 'warn' }, { node: 'match', text: 'next driver', tone: 'info' }] },
              { title: 'Scale by region', text: 'Rides are local, so shard the geo index and matchers **by city / region**. A spike in Mumbai never affects São Paulo, and each shard fits in memory.', focus: ['geo', 'match', 'loc'], badges: [{ node: 'geo', text: 'shard: mumbai', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'geohash: nearby = shared prefix', code: `
import geohash2 as gh          # pip install geohash2

pickup = gh.encode(19.0760, 72.8777, precision=6)   # 'te7ud2'  (~1.2 km cell)
cells  = [pickup] + list(gh.neighbors(pickup).values())  # 9 cells to search
drivers = set().union(*(redis.smembers(f"cell:{c}") for c in cells))` },
      ],
    },
    {
      title: 'Commerce & money',
      subtopics: ['E-commerce product listing', 'Multi-tiered orders (Amazon)', 'Flash sale', 'Ticket booking (BookMyShow)', 'Hotel reservation', 'Payment system', 'Digital wallet', 'Stock exchange', 'Fraud detection'],
      blocks: [
        { type: 'p', text: 'When money or limited inventory is involved, **correctness beats availability**. Two people must not get the same seat, a retried request must not charge twice, and every cent must be accounted for. The recurring tools: atomic conditional updates and locks, idempotency keys, double-entry ledgers, sagas for multi-step workflows, and reconciliation jobs that double-check everything.' },
        {
          type: 'table',
          head: HEAD,
          rows: [
            ['E-commerce product listing', '100M products, search with filters, fast product pages', 'Catalog DB, search index (Elasticsearch), CDN, image CDN, cache', 'Read-optimised: denormalise products into a **search index** via change data capture; faceted filters (brand, price); cache whole product pages; fetch price and stock live because they change.'],
            ['Multi-tiered orders (Amazon)', 'One order spans many sellers and warehouses; payment, inventory, shipping must agree', 'Order service, saga orchestrator, inventory, payment, fulfilment services', 'Split into sub-orders per seller/warehouse; run a **saga** (sequence of local transactions, each with a compensating undo: release stock, refund) instead of a distributed transaction; every step idempotent.'],
            ['Flash sale', '1M users chase 1,000 items at 12:00:00; never oversell; survive bots', 'CDN for static page, waiting room, Redis stock counter, order queue', 'Pre-load stock into Redis and **decrement atomically** (Lua: check > 0 then DECR); losers are rejected in microseconds; winners are queued for async order creation; rate-limit and captcha bots.'],
            ['Ticket booking (BookMyShow)', 'Exact seat selection, temporary hold during payment, zero double booking', 'Waiting room, booking API, Redis seat holds, bookings DB, payment gateway', 'A **hold with TTL** on each seat, then a conditional DB update as the final guard. See walkthrough.'],
            ['Hotel reservation', 'Book room types for date ranges; allow a controlled overbooking %', 'Reservation service, inventory table (hotel, room_type, date), payment', 'Track **counts per (room type, date)**, not individual rooms; reserve with a conditional update `SET reserved = reserved + 1 WHERE reserved < total * 1.05`; idempotency key on the reservation request.'],
            ['Payment system', 'Charge exactly once, integrate card networks/PSPs, reconcile every cent', 'Payment service, PSP adapters, idempotency store, double-entry ledger, reconciliation', '**Idempotency keys** on every call so retries are safe; record money movement in a **double-entry ledger** (every debit has a matching credit); handle async results via webhooks plus polling; reconcile daily with PSP reports.'],
            ['Digital wallet', 'Transfer between users instantly, never lose or create money, full audit', 'Ledger DB, transfer service, event log', 'Balance = sum of ledger entries. A transfer is one atomic transaction writing two entries. Across shards use a saga or 2PC; **event sourcing** gives a replayable audit trail.'],
            ['Stock exchange', 'Match buy/sell orders in microseconds, strictly fair ordering, replayable', 'Gateway, sequencer, matching engine per symbol, market-data publisher', 'A **sequencer** stamps every order with a global sequence number; a single-threaded, in-memory matching engine per symbol processes them deterministically; replicas replay the same log to stay identical. No database in the hot path.'],
            ['Fraud detection', 'Score each payment in < 100 ms, adapt to new fraud patterns', 'Stream processor, feature store (velocity counters), rules engine, ML model, review queue', 'Real-time features like "cards used on this device in the last hour" from a stream; rules + model produce a score → allow / challenge (3-D Secure) / block; chargebacks feed back as labels.'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Walkthrough: ticket booking with seat holds',
            caption: 'A waiting room smooths the spike, a TTL lock holds the seat during payment, and a conditional DB update is the final word.',
            nodes: [
              { id: 'ua', kind: 'user', x: 0, y: 0.6, label: 'User A', desc: 'Wants seat A12 for the opening-night show.' },
              { id: 'ub', kind: 'user', x: 0, y: 3.2, label: 'User B', desc: 'Wants the very same seat at the same moment.' },
              { id: 'wr', kind: 'gateway', x: 2.4, y: 1.6, label: 'Waiting room', sub: 'admits 2k/s', color: 'slate', desc: 'Virtual queue: users get a position and are admitted at a rate the backend can handle, instead of everyone hammering it at once.' },
              { id: 'api', kind: 'server', x: 4.8, y: 1.6, label: 'Booking API', desc: 'Stateless service handling seat maps, holds and confirmations.' },
              { id: 'hold', kind: 'lock', x: 7.2, y: 0, label: 'Seat holds', sub: 'Redis NX + TTL', color: 'red', desc: 'One key per seat: `hold:show9:A12 = userA`, set with NX (only if absent) and a 10-minute expiry.' },
              { id: 'db', kind: 'db', x: 7.4, y: 4, label: 'Bookings DB', sub: 'source of truth', color: 'teal', desc: 'Relational DB with a row per seat per show and a status column. The only place a booking is final.' },
              { id: 'pay', kind: 'tool', x: 9.8, y: 3, label: 'Payment gateway', color: 'orange', desc: 'External PSP. Calls carry an idempotency key so a retried charge is never applied twice.' },
            ],
            edges: [{ from: 'ua', to: 'wr' }, { from: 'ub', to: 'wr' }, { from: 'wr', to: 'api' }, { from: 'api', to: 'hold' }, { from: 'api', to: 'db' }, { from: 'api', to: 'pay' }],
            steps: [
              { title: 'Requirements', text: 'A popular show opens: 1M users in 5 minutes for 10k seats. Users pick exact seats, get 10 minutes to pay, and the system must **never** sell a seat twice. Consistency over availability.', focus: ['ua', 'ub', 'db'], badges: [{ node: 'db', text: '10k seats', tone: 'info' }, { node: 'wr', text: '1M users', tone: 'warn' }] },
              { title: 'Waiting room', text: 'Instead of letting 1M people hit the API at once, users get a queue position and are admitted at 2k/s. The backend sees steady load; users see an honest progress bar.', focus: ['ua', 'ub', 'wr'], flows: [{ from: 'ua', to: 'wr', label: 'join' }, { from: 'ub', to: 'wr', label: 'join' }, { from: 'wr', to: 'api', label: 'admit', color: 'green' }] },
              { title: 'Hold the seat', text: 'A selects A12. The API runs `SET hold:show9:A12 userA NX EX 600`. It succeeds because no one holds it; A has 10 minutes to pay.', focus: ['api', 'hold'], flows: [{ from: 'api', to: 'hold', label: 'SET NX EX 600' }], badges: [{ node: 'hold', text: 'A12 → A (10 min)', tone: 'good' }] },
              { title: 'Contention', text: 'B clicks A12 a millisecond later. The same `SET NX` fails because the key exists. B instantly sees "seat just taken" and picks another seat. No row locks, no waiting.', focus: ['ub', 'api', 'hold'], flows: [{ from: 'api', to: 'hold', label: 'SET NX', color: 'red' }], badges: [{ node: 'hold', text: 'B rejected', tone: 'bad' }] },
              { title: 'Pay and confirm', text: 'A pays with an idempotency key. On success the API runs `UPDATE seats SET status=\'BOOKED\', user=A WHERE id=A12 AND status=\'AVAILABLE\'`. One row updated = booked; zero = someone beat us, refund.', focus: ['api', 'pay', 'db'], flows: [{ from: 'api', to: 'pay', label: 'charge (idem key)' }, { from: 'api', to: 'db', label: 'conditional UPDATE', color: 'green' }], badges: [{ node: 'db', text: 'A12 BOOKED', tone: 'good' }] },
              { title: 'Failure: abandon or crash', text: 'If A closes the tab or the payment times out, the hold simply **expires** and A12 is free again: no cleanup job. If Redis loses the hold, the conditional update in the DB still prevents a double booking.', focus: ['hold', 'db'], down: ['hold'], badges: [{ node: 'db', text: 'final guard', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'sql', title: 'the final guard: a conditional update', code: `
-- Succeeds for exactly one buyer, no matter how many race here
UPDATE seats
   SET status = 'BOOKED', user_id = 42, booking_id = 'bk_9f2'
 WHERE show_id = 9 AND seat = 'A12' AND status = 'AVAILABLE';
-- rows_affected = 1 -> booked;  0 -> already taken, refund / pick another` },
        { type: 'callout', tone: 'warn', text: 'A distributed lock alone is never the final word for money or inventory (locks can expire mid-operation). Always back it with a check the database enforces atomically: a conditional update, a unique constraint or a version column.' },
      ],
    },
    {
      title: 'Infrastructure',
      subtopics: ['Distributed message queue (Kafka)', 'Distributed cache', 'Horizontally scalable load balancer', 'Metrics & monitoring system', 'Distributed task scheduler', 'Event ingestion at scale', 'Ad click aggregation', 'Impressions counting', 'Distributed email service (Gmail)', 'Search engine', 'Real-time abuse masker', 'Recommendation engine'],
      blocks: [
        { type: 'p', text: 'Infrastructure questions ask you to build the tools other systems rely on. The shared ideas: **partitioned append-only logs** for throughput and replay, **consistent hashing** for placement, **stream processing with windows** for counting, and accepting writes fast while doing heavy work asynchronously.' },
        {
          type: 'table',
          head: HEAD,
          rows: [
            ['Distributed message queue (Kafka)', 'Millions of msgs/s, durable, ordered per key, consumers can replay', 'Brokers, topics split into partitions, replication (ISR), consumer groups, controller (KRaft)', 'Each partition is an **append-only log** on disk: sequential writes + OS page cache + zero-copy sends make it fast. Order is per partition; consumers track offsets, so replay is just rewinding. Shown in the walkthrough.'],
            ['Distributed cache', 'TBs of hot data, sub-ms reads, survive node loss', 'Redis Cluster / Memcached fleet, consistent hashing, client library, replicas', 'Partition keys over nodes (hash slots or a hash ring), replicate for failover, and handle hot keys with local copies. (Deep dive in the Caching chapter.)'],
            ['Horizontally scalable load balancer', 'Millions of connections, no single box as bottleneck or failure point', 'Anycast/DNS → L4 load balancers (ECMP) → L7 proxies → backends', 'Routers spread packets over many L4 LBs with ECMP; each LB picks a backend with **consistent hashing** (Google Maglev) so a connection stays on the same backend even when LBs are added or fail.'],
            ['Metrics & monitoring system', 'Ingest millions of data points/s, fast dashboards, reliable alerts', 'Agents/scrapers, ingestion, time-series DB, downsampling, alert manager', 'Time-series DBs compress points heavily (delta-of-delta timestamps, XOR floats: ~1.4 bytes/point); **label cardinality** (e.g. user_id as a label) is what kills them; downsample old data.'],
            ['Distributed task scheduler', 'Run millions of cron and delayed jobs on time, each once', 'Task DB indexed by `next_run_at`, partitioned pollers, queue, workers', 'Pollers claim due tasks with a lease (`SELECT … FOR UPDATE SKIP LOCKED`, or a partition per poller), push them to a queue, and workers run them. Delivery is at-least-once, so tasks must be idempotent.'],
            ['Event ingestion at scale', 'Collect billions of client events/day without losing them', 'Edge collectors, Kafka, schema registry, stream processors, data lake', 'Clients batch events; collectors validate and **return 202 immediately**; Kafka buffers spikes; consumers enforce schemas and land data in S3/warehouse. Bad events go to a dead-letter topic.'],
            ['Ad click aggregation', 'Count clicks per ad per minute for billing; exact; queryable within seconds', 'Kafka, stream processor (Flink), OLAP store, raw archive, batch reconciliation', 'Windowed aggregation with checkpoints for exactly-once, plus a raw log for reconciliation. See walkthrough.'],
            ['Impressions counting', 'Count views per post/ad at billions/day, including unique viewers', 'Stream, counters, HyperLogLog, OLAP', 'Totals come from stream aggregation; **unique** viewers use **HyperLogLog** (about 12 KB per counter, ~1% error) instead of storing every viewer ID; mergeable across shards and time windows.'],
            ['Distributed email service (Gmail)', 'Send/receive via SMTP, store mailboxes for billions, search, spam', 'SMTP gateways, spam filter, mailbox store sharded by user, search index, blob store', 'Shard everything **by user**; keep message metadata separate from bodies and attachments (blob store, deduped); per-user search index; spam classification at ingest.'],
            ['Search engine', 'Crawl, index and rank billions of pages; answer in ~100 ms', 'Crawler, indexer (inverted index), sharded index servers, ranker, query front end', 'An **inverted index** maps word → list of documents; shard by document, so each query is scattered to all shards and their top results merged; ranking uses links (PageRank) and ML.'],
            ['Real-time abuse masker', 'Mask profanity/PII/abuse in chat before delivery with < 10 ms added', 'Inline filter service, Aho-Corasick matcher, ML classifier, rules config', 'Run a fast **Aho-Corasick** multi-pattern matcher inline (matches thousands of words in one pass), regexes for PII, and an ML classifier asynchronously or only for borderline cases; hot-reload word lists.'],
            ['Recommendation engine', 'Personalised items in ~100 ms from millions of candidates', 'Candidate generators (ANN, co-occurrence, trending), feature store, ranker, re-ranker', 'The retrieval → ranking → re-ranking **funnel** (see the AI / ML system design chapter). Log every impression and click: that is the training data for the next model.'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Walkthrough: ad click aggregation on a Kafka-like log',
            caption: 'An append-only partitioned log decouples ingestion from counting; checkpoints make counts exactly-once; a raw archive allows reconciliation.',
            zones: [{ id: 'k', x: 3.8, y: 1.2, w: 2.2, d: 2.4, label: 'Kafka (3 replicas)', color: 'orange' }],
            nodes: [
              { id: 'clk', kind: 'browser', x: 0, y: 2.4, label: 'Ad clicks', sub: '50k/s at peak', desc: 'Click beacons from browsers and apps, each with a unique click_id.' },
              { id: 'ing', kind: 'server', x: 2.4, y: 2.4, label: 'Click ingest', desc: 'Validates, drops bots, and appends to Kafka with key = ad_id. Returns immediately.' },
              { id: 'kf', kind: 'queue', x: 4.8, y: 2.4, label: 'clicks topic', sub: '64 partitions', color: 'orange', desc: 'Partitioned, replicated, append-only log. All clicks for one ad land in the same partition, in order.' },
              { id: 'agg', kind: 'server', x: 7.2, y: 0.8, label: 'Aggregator', sub: 'Flink · 1-min', color: 'purple', desc: 'Stream processor keeping per-(ad, minute) counts in state; checkpoints state + Kafka offsets together.' },
              { id: 'olap', kind: 'db', x: 10, y: 0.8, label: 'OLAP store', sub: 'ad × minute', color: 'teal', desc: 'Column store (ClickHouse / Druid / Pinot) for dashboards and billing queries.' },
              { id: 'raw', kind: 'bucket', x: 7.2, y: 4.6, label: 'Raw archive', sub: 'S3, hourly', desc: 'Every raw click, kept for audits, disputes and reprocessing.' },
              { id: 'rec', kind: 'pipeline', x: 10, y: 4.6, label: 'Reconcile', sub: 'nightly batch', desc: 'Recomputes yesterday’s counts from raw data and corrects any drift in the OLAP store.' },
            ],
            edges: [{ from: 'clk', to: 'ing' }, { from: 'ing', to: 'kf' }, { from: 'kf', to: 'agg' }, { from: 'agg', to: 'olap' }, { from: 'kf', to: 'raw' }, { from: 'raw', to: 'rec' }, { from: 'rec', to: 'olap', dashed: true }],
            steps: [
              { title: 'Requirements', text: '1B clicks/day (~12k/s, 50k/s peak). Advertisers pay per click, so counts must be **exactly** right; dashboards must update within a minute; we must be able to re-count history.', focus: ['clk', 'olap'], badges: [{ node: 'clk', text: '50k/s peak', tone: 'info' }] },
              { title: 'Ingest into the log', text: 'Ingest validates each click and appends it to the `clicks` topic keyed by `ad_id`. Kafka writes sequentially to disk and replicates to 2 other brokers before acking (`acks=all`).', focus: ['clk', 'ing', 'kf'], flows: [{ from: 'clk', to: 'ing', label: 'click' }, { from: 'ing', to: 'kf', label: 'append key=ad_7' }], badges: [{ node: 'kf', text: 'offset 9,182,331', tone: 'info' }] },
              { title: 'How the log scales', text: 'A topic is split into partitions; each partition is an ordered log on one leader broker. More partitions = more parallel consumers. Consumers just remember an **offset**, so the log can be re-read any time.', focus: ['kf'], badges: [{ node: 'kf', text: '64 partitions', tone: 'good' }] },
              { title: 'Windowed aggregation', text: 'The aggregator counts clicks per (ad, minute) in memory. When the watermark says a minute is complete (allowing for late events), it emits counts to the OLAP store.', focus: ['kf', 'agg', 'olap'], flows: [{ from: 'kf', to: 'agg', label: 'consume' }, { from: 'agg', to: 'olap', label: 'ad_7 12:01 = 418', color: 'green' }] },
              { title: 'Archive raw events', text: 'A second consumer group reads the same topic independently and writes raw clicks to S3 every hour. Kafka lets many consumers read one log without interfering.', focus: ['kf', 'raw'], flows: [{ from: 'kf', to: 'raw', label: 'hourly files' }] },
              { title: 'Failure: aggregator crashes', text: 'The aggregator dies mid-minute. It restarts from its last checkpoint (state + offsets saved together) and replays from that offset. Writes to OLAP are upserts on (ad, minute), so replays never double-count.', focus: ['agg', 'kf'], down: ['agg'], flows: [{ from: 'kf', to: 'agg', label: 'replay from ckpt', color: 'orange' }], badges: [{ node: 'agg', text: 'exactly-once', tone: 'good' }] },
              { title: 'Reconcile nightly', text: 'A batch job recounts yesterday from the raw archive and fixes any differences (late events, bugs). Real-time for dashboards, batch for billing truth: the classic *lambda* split.', focus: ['raw', 'rec', 'olap'], flows: [{ from: 'raw', to: 'rec' }, { from: 'rec', to: 'olap', label: 'corrections' }], badges: [{ node: 'rec', text: 'diff 0.01%', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'tip', text: 'Hot partition? One viral ad can overload its partition. Salt the key (`ad_7#0..#9`) to spread it over 10 partitions and add the 10 partial counts together downstream.' },
      ],
    },
    {
      title: 'AI systems',
      subtopics: ['RAG over 10M docs', 'Deep-research agent', 'LLM-powered search'],
      blocks: [
        { type: 'p', text: 'AI case studies are ordinary distributed systems with a slow, expensive, probabilistic component in the middle. Interviewers look for the same things as always (ingestion pipelines, sharding, caching, failure handling) plus AI-specific ones: retrieval quality, permission filtering, cost per request and evaluation. The AI / ML system design chapter covers the fundamentals; the dedicated AI System Design track goes deeper.' },
        {
          type: 'table',
          head: HEAD,
          rows: [
            ['RAG over 10M docs', 'Answer questions over 10M docs in < 3 s; respect permissions; fresh within minutes', 'Change feed, ingest workers, sharded vector + BM25 index, re-ranker, LLM gateway', 'Incremental ingestion, **permission filters inside retrieval**, sharded index with replicas, two-stage retrieval. See walkthrough.'],
            ['Deep-research agent', 'Answer broad questions using dozens of sources in minutes, within a cost budget', 'Lead agent, task queue, parallel sub-agents, search/fetch tools, findings store', 'A lead agent plans and fans sub-questions out to **parallel sub-agents** via a durable queue; findings (not raw pages) are stored outside the context window; strict step and cost budgets.'],
            ['LLM-powered search', 'Classic results instantly plus an AI summary answer with citations', 'Search engine, re-ranker, LLM, answer cache, streaming', 'Retrieve with the normal search stack first and **stream links immediately**; generate the summary from the top results in parallel; cache answers for popular queries; show citations so users can verify.'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Walkthrough: RAG over 10M documents',
            caption: 'A change-driven ingestion lane keeps a sharded index fresh; the query lane retrieves with permission filters, re-ranks and generates.',
            zones: [
              { id: 'ing', x: -0.8, y: -1, w: 10.6, d: 2.4, label: 'Ingestion', color: 'slate' },
              { id: 'ix', x: 7, y: 0.4, w: 2, d: 4.6, label: 'Index shards', color: 'purple' },
            ],
            nodes: [
              { id: 'src', kind: 'doc', x: 0, y: 0.2, label: 'Sources', sub: '10M docs', desc: 'Wiki, drive, tickets, code. Each with an owner and access list.' },
              { id: 'cdc', kind: 'queue', x: 2.4, y: 0.2, label: 'Change feed', desc: 'Events for created / edited / deleted / permission-changed documents.' },
              { id: 'wk', kind: 'server', x: 4.8, y: 0, label: 'Ingest workers', sub: 'chunk + embed', desc: 'Parse, chunk, embed on GPUs in batches, and upsert by `doc_id:chunk_no` (idempotent). Deleted docs are removed.' },
              { id: 's1', kind: 'vector', x: 8, y: 1.2, label: 'Shard 1', sub: 'HNSW + BM25', color: 'purple', desc: 'One of N index shards (docs hashed by doc_id), each with replicas. Holds vectors, keyword index and ACL metadata.' },
              { id: 's2', kind: 'vector', x: 8, y: 4, label: 'Shard 2', sub: 'HNSW + BM25', color: 'purple', desc: 'Another shard. Queries go to all shards in parallel (scatter-gather).' },
              { id: 'user', kind: 'user', x: 0, y: 4.4, label: 'Employee', desc: 'Asks a question; belongs to groups that determine which docs they may see.' },
              { id: 'api', kind: 'server', x: 2.4, y: 4.4, label: 'Query service', desc: 'Embeds the query, scatters to shards with ACL filters, merges, re-ranks, builds the prompt.' },
              { id: 'rr', kind: 'box', x: 5.2, y: 2.6, label: 'Re-ranker', color: 'orange', desc: 'Cross-encoder that re-scores the top ~100 merged chunks and keeps the best 8.' },
              { id: 'llm', kind: 'llm', x: 6, y: 5.8, label: 'LLM gateway', color: 'indigo', desc: 'Routes to a model, applies token limits and fallbacks, streams the cited answer.' },
            ],
            edges: [
              { from: 'src', to: 'cdc' }, { from: 'cdc', to: 'wk' }, { from: 'wk', to: 's1' }, { from: 'wk', to: 's2' },
              { from: 'user', to: 'api' }, { from: 'api', to: 's1' }, { from: 'api', to: 's2' }, { from: 'api', to: 'rr' }, { from: 'api', to: 'llm' },
            ],
            steps: [
              { title: 'Requirements & size', text: '10M docs ≈ 200M chunks. 200M × 768 floats × 4 B ≈ 600 GB of raw vectors, too much for one box, so shard (and compress with PQ). 50k employees, answers in < 3 s, never leak a doc to someone without access.', focus: ['src', 's1', 's2'], badges: [{ node: 'src', text: '200M chunks', tone: 'info' }] },
              { title: 'Incremental ingestion', text: 'Only changed documents flow through the change feed. Workers chunk and embed in GPU batches and upsert into the shard that owns `hash(doc_id)`. A permission change re-tags chunks without re-embedding.', focus: ['src', 'cdc', 'wk', 's1', 's2'], flows: [{ from: 'src', to: 'cdc', label: 'doc edited' }, { from: 'cdc', to: 'wk' }, { from: 'wk', to: 's2', label: 'upsert 14 chunks' }] },
              { title: 'Scatter with ACL filter', text: 'The query service embeds the question and asks **every** shard for its top 50 by vector and BM25, filtered to `acl ∩ user.groups`. Filtering inside the index (not after) keeps results complete and safe.', focus: ['user', 'api', 's1', 's2'], flows: [{ from: 'user', to: 'api', label: 'question' }, { from: 'api', to: 's1', label: 'top50 + ACL' }, { from: 'api', to: 's2', label: 'top50 + ACL' }] },
              { title: 'Gather and re-rank', text: 'Results are merged (RRF) and the re-ranker reads the best ~100 chunks with the question, keeping 8. Quality stays high even as near-duplicates multiply at this scale.', focus: ['api', 'rr'], flows: [{ from: 'api', to: 'rr', label: '100 chunks' }, { from: 'rr', to: 'api', label: 'best 8', color: 'green' }] },
              { title: 'Generate with citations', text: 'The gateway sends question + 8 chunks to the model and streams back an answer that cites `[doc, section]`. Low retrieval scores → "I could not find this" instead of a guess.', focus: ['api', 'llm', 'user'], flows: [{ from: 'api', to: 'llm', label: 'prompt' }, { from: 'llm', to: 'api', label: 'stream' }, { from: 'api', to: 'user', color: 'green' }], badges: [{ node: 'llm', text: 'p95 2.4 s', tone: 'good' }] },
              { title: 'Failure: shard or model down', text: 'Shard 2’s primary dies: queries go to its replica. If all replicas were down, answer from the other shards and flag "results may be incomplete". If the model provider fails, the gateway falls back to another model.', focus: ['s2', 'api', 'llm'], down: ['s2'], badges: [{ node: 'api', text: 'use replica', tone: 'warn' }] },
            ],
          },
        },
      ],
    },
    {
      title: 'Learn from real architectures',
      optional: true,
      subtopics: ['How Discord stores trillions of messages', "Figma's 100x Postgres scaling", 'Netflix architecture & caching', 'Uber API layer evolution', 'Airbnb architecture evolution', 'Journey of a Slack message', "Twitter 'For You' timeline", 'How YouTube handles uploads'],
      blocks: [
        { type: 'p', text: 'Engineering blogs show how real systems evolved under real constraints, which is exactly the judgement interviews test. The recurring lesson: nobody starts with the final architecture. Teams start simple, measure, hit a specific wall, and fix that wall.' },
        {
          type: 'table',
          head: ['Story', 'The problem they hit', 'What they did', 'Lesson'],
          rows: [
            ['How Discord stores trillions of messages', 'MongoDB → Cassandra; then hot partitions and JVM garbage-collection pauses caused latency spikes on a 177-node cluster', 'Partition by (channel, time bucket); a Rust data-service layer that coalesces identical reads; migrated to ScyllaDB (C++, no GC) on 72 nodes', 'Model data around the dominant query; protect the DB from hot keys with request coalescing. See walkthrough.'],
            ["Figma's 100x Postgres scaling", 'One huge Postgres was running out of CPU and IO headroom as usage grew ~100×', 'First **vertical partitioning** (move groups of tables to their own databases), then **horizontal sharding** behind a query-routing proxy, grouping related tables to share a shard key', 'Squeeze the simple setup first; shard last and keep the application mostly unaware via a proxy.'],
            ['Netflix architecture & caching', 'Serve a global audience reliably from the cloud with huge bandwidth', 'Control plane on AWS microservices; video from **Open Connect** CDN boxes placed inside ISPs; EVCache (memcached-based) replicated across regions; chaos engineering', 'Separate control plane from data plane; push bytes to the edge; practise failure on purpose.'],
            ['Uber API layer evolution', 'A monolith became thousands of microservices that were hard to navigate', 'Moved to an edge API gateway and then **domain-oriented microservice architecture** (DOMA): services grouped into domains with one gateway each', 'Microservices need structure on top: domains, clear interfaces and layers.'],
            ['Airbnb architecture evolution', 'A Rails monolith ("Monorail") slowed hundreds of engineers down', 'Gradual migration to a service-oriented architecture with layers (data services, derived data, middle tier, presentation), using strangler patterns', 'Migrate incrementally behind stable interfaces; never big-bang rewrite.'],
            ['Journey of a Slack message', 'Deliver every message to every connected member quickly and in order', 'Web app persists to MySQL (Vitess) → job queue → **channel servers** (consistent hash by channel) → gateway servers holding WebSockets → clients', 'Persist first, then fan out through a layer that owns each channel.'],
            ["Twitter 'For You' timeline", 'Pick the best ~50 tweets for each user from hundreds of millions, on demand', 'Candidate sources (in-network via a social graph model, out-of-network via embeddings / SimClusters) ≈ 1,500 candidates → heavy neural ranker → filters and mixing', 'The retrieval → ranking funnel at massive scale, open-sourced in 2023.'],
            ['How YouTube handles uploads', 'Hundreds of hours of video per minute, playable everywhere', 'Resumable chunked uploads, parallel transcoding into many formats, MySQL scaled with **Vitess**, CDN delivery', 'Same pattern as the media walkthrough above: direct-to-storage, queue, parallel workers, CDN.'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Walkthrough: how Discord stores trillions of messages',
            caption: 'A partition key built for the main query, a coalescing layer that shields the database from hot channels, and a migration to a GC-free engine.',
            zones: [{ id: 'cl', x: 6.2, y: -0.6, w: 4.6, d: 4.6, label: 'Database cluster', color: 'teal' }],
            nodes: [
              { id: 'cli', kind: 'browser', x: 0, y: 2.4, label: 'Discord client', desc: 'Opens a channel and asks for the latest 50 messages.' },
              { id: 'api', kind: 'server', x: 2.4, y: 2.4, label: 'API monolith', desc: 'Handles the request; originally queried the database directly.' },
              { id: 'ds', kind: 'server', x: 4.8, y: 2.8, label: 'Data services', sub: 'Rust, coalescing', color: 'orange', appear: 3, desc: 'Intermediary layer routed by consistent hash of channel_id. Identical concurrent queries for one channel share a single DB read.' },
              { id: 'c1', kind: 'db', x: 7.2, y: 0.4, label: 'Cassandra 1', color: 'slate', vanish: 4, desc: 'JVM-based node. Under hot partitions, garbage-collection pauses stall it and latency spikes.' },
              { id: 'c2', kind: 'db', x: 7.2, y: 3, label: 'Cassandra 2', color: 'slate', vanish: 4, desc: 'Another Cassandra node holding replicas of other partitions.' },
              { id: 'c3', kind: 'db', x: 10, y: 1.2, label: 'Cassandra 3', color: 'slate', vanish: 4, desc: 'Another Cassandra node.' },
              { id: 's1', kind: 'db', x: 7.2, y: 0.4, label: 'ScyllaDB 1', color: 'teal', appear: 4, desc: 'C++ reimplementation of Cassandra: no garbage collector, one shard per CPU core.' },
              { id: 's2', kind: 'db', x: 7.2, y: 3, label: 'ScyllaDB 2', color: 'teal', appear: 4, desc: 'Same data model and queries as before, far steadier tail latency.' },
              { id: 's3', kind: 'db', x: 10, y: 1.2, label: 'ScyllaDB 3', color: 'teal', appear: 4, desc: 'The new cluster used about 72 nodes instead of 177.' },
            ],
            edges: [
              { from: 'cli', to: 'api' }, { from: 'api', to: 'c1' }, { from: 'api', to: 'ds' }, { from: 'ds', to: 'c1' }, { from: 'ds', to: 'c2' }, { from: 'ds', to: 's1' }, { from: 'ds', to: 's2' }, { from: 'ds', to: 's3' },
            ],
            steps: [
              { title: 'Requirements & data model', text: 'Trillions of messages; the dominant query is "latest messages in channel X". So the partition key is `(channel_id, bucket)` where a bucket is a ~10-day window, clustered by `message_id` (a time-sortable Snowflake) descending.', focus: ['c1', 'c2', 'c3'], badges: [{ node: 'c1', text: 'PK (channel, bucket)', tone: 'info' }] },
              { title: 'Read path', text: 'Opening a channel reads one partition, newest first: a single sequential read on the replicas that own it. Fast while load is spread evenly.', focus: ['cli', 'api', 'c1'], flows: [{ from: 'cli', to: 'api', label: 'GET /channels/9/messages' }, { from: 'api', to: 'c1', label: 'LIMIT 50' }], badges: [{ node: 'c1', text: '5 ms', tone: 'good' }] },
              { title: 'Hot partition + GC pauses', text: 'A huge server posts an announcement; millions of clients read the same partition at once. Its nodes fall behind, JVM garbage collection pauses add seconds, and slow nodes cascade into timeouts.', focus: ['api', 'c1'], down: ['c1'], flows: [{ from: 'api', to: 'c1', label: '×1M', color: 'red', speed: 0.7 }], badges: [{ node: 'c1', text: 'p99 seconds', tone: 'bad' }] },
              { title: 'Fix 1: coalesce requests', text: 'A Rust data-services layer sits in front, routed by channel. If 10,000 requests ask for the same channel at once, only **one** query goes to the database and all share the answer.', focus: ['api', 'ds', 'c1'], flows: [{ from: 'api', to: 'ds', label: '×10,000' }, { from: 'ds', to: 'c1', label: '×1', color: 'green' }], badges: [{ node: 'ds', text: 'coalesced', tone: 'good' }] },
              { title: 'Fix 2: migrate to ScyllaDB', text: 'Same data model, no JVM: ScyllaDB has no garbage collector and pins a shard per CPU core. The cluster shrank from 177 to 72 nodes and p99 reads dropped from ~40–125 ms to ~15 ms.', focus: ['ds', 's1', 's2', 's3'], flows: [{ from: 'ds', to: 's1' }, { from: 'ds', to: 's2' }], badges: [{ node: 's1', text: 'p99 15 ms', tone: 'good' }] },
              { title: 'Failure handling', text: 'Data is replicated 3× with quorum reads, so a lost node is invisible to users; the data-services layer retries on another replica. The migration itself ran new writes to both clusters while a fast migrator back-filled history, then cut reads over.', focus: ['ds', 's2', 's3'], down: ['s2'], flows: [{ from: 'ds', to: 's3', label: 'replica read', color: 'orange' }], badges: [{ node: 's3', text: 'quorum OK', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'sde', text: 'Pick one engineering blog post a week and redraw its "before" and "after" diagrams from memory. Naming the specific wall they hit (GC pauses, hot partitions, one DB’s CPU) is what makes your own design docs convincing.' },
      ],
    },
  ],
  sde: [
    'Before writing a design doc, find the closest case study family (feed, chat, media, geo, money, pipeline) and start from its known trick instead of a blank page.',
    'In design reviews, ask the questions these cases teach: what is the read/write ratio, where is the hot key or hot partition, what happens on retry, and which component is the final guard for correctness?',
    'Use **pre-signed uploads to object storage + async workers + CDN** whenever a feature handles files; keep bytes out of your API servers.',
    'For anything involving money or limited stock, insist on idempotency keys and a database-enforced final check (conditional update or unique constraint), even if a lock exists.',
    'For high-volume counters and analytics, reach for a log (Kafka/Kinesis) plus windowed aggregation and a raw archive, instead of `UPDATE counters SET n = n + 1` on a hot row.',
    'When on-call for a real-time service, check the connection registry, reconnect storms and pending-message backlog first; most incidents live there.',
    'Practise by writing each design as a one-page note (requirements, estimates, API, data model, diagram, deep dives, trade-offs) and compare it with the walkthroughs here.',
  ],
  project: 'Write each design as a note in this repo: requirements, estimates, API, data model, diagram, deep dives, trade-offs.',
  tools: 'Excalidraw, draw.io, Mermaid',
};

export default chapter;
