import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'caching',
  track: 'sd',
  order: 7,
  title: 'Caching',
  why: 'Cheapest way to make systems fast.',
  level: 'Intermediate',
  duration: '1–2 weeks',
  tldr:
    'A cache is a small, fast copy of data you read often, kept closer to whoever needs it. Reading from RAM takes ~100 ns, from a database across the network ~1–10 ms. Caching trades **freshness** for **speed**, so the hard parts are deciding what to cache, when to throw it away, and what happens when many requests miss at once.',
  analogy:
    'A chef keeps salt, oil and onions on the counter (cache) instead of walking to the store room (database) for every dish. The counter is small, so things you have not used in a while go back to the store room (eviction).',
  topics: [
    {
      title: 'Where to cache',
      subtopics: ['Client / browser', 'CDN', 'Load balancer / reverse proxy', 'Application (in-memory)', 'Distributed cache', 'Database cache'],
      blocks: [
        { type: 'p', text: 'A request passes through many layers on its way to the database. **Every layer can keep a copy of the answer.** The closer the cache is to the user, the faster the response and the less work the layers behind it do, but the harder it is to invalidate.' },
        {
          type: 'iso',
          scene: {
            title: 'One request, six places to cache',
            caption: 'Each layer that answers from cache protects every layer behind it.',
            nodes: [
              { id: 'u', kind: 'browser', x: 0, y: 2, label: 'Browser', sub: 'HTTP cache', desc: 'Browser keeps responses based on `Cache-Control` headers. Zero network cost on a hit.' },
              { id: 'cdn', kind: 'cdn', x: 2.6, y: 2, label: 'CDN edge', sub: 'near the user', desc: 'A server in a city near the user holding copies of static files and cacheable API responses.' },
              { id: 'lb', kind: 'lb', x: 5.2, y: 2, label: 'Reverse proxy', sub: 'Nginx / Varnish', desc: 'Can cache whole HTTP responses for a few seconds: great for hot public pages.' },
              { id: 'app', kind: 'server', x: 7.8, y: 2, label: 'App server', sub: 'in-memory map', desc: 'A local in-process cache (e.g. a `Map` or Caffeine). Fastest after the browser, but each server has its own copy.' },
              { id: 'redis', kind: 'cache', x: 7.8, y: 4.6, label: 'Redis', sub: 'distributed cache', desc: 'Shared cache all app servers read from. One copy, so invalidation is simpler than per-server caches.' },
              { id: 'db', kind: 'db', x: 10.4, y: 2, label: 'Database', sub: 'buffer pool', desc: 'Even the DB caches hot pages in RAM (Postgres `shared_buffers`, MySQL buffer pool).' },
            ],
            edges: [
              { from: 'u', to: 'cdn' }, { from: 'cdn', to: 'lb' }, { from: 'lb', to: 'app' }, { from: 'app', to: 'redis' }, { from: 'app', to: 'db' },
            ],
            steps: [
              { title: 'The full trip', text: 'With no caching anywhere, every click travels all the way to the database and back: browser → CDN → proxy → app → DB.', flows: [{ from: 'u', to: 'cdn' }, { from: 'cdn', to: 'lb' }, { from: 'lb', to: 'app' }, { from: 'app', to: 'db', label: 'SELECT' }] },
              { title: 'Browser cache hit', text: 'If the response said `Cache-Control: max-age=60`, the browser reuses it for 60 s. No request leaves the laptop.', focus: ['u'], badges: [{ node: 'u', text: 'HIT · 0 ms', tone: 'good' }] },
              { title: 'CDN hit', text: 'A different user in the same city asks for the same image. The CDN edge has it, so the origin never sees the request.', focus: ['u', 'cdn'], flows: [{ from: 'u', to: 'cdn', label: 'GET /logo.png' }], badges: [{ node: 'cdn', text: 'HIT · 20 ms', tone: 'good' }] },
              { title: 'App-level cache', text: 'For personalised data the request reaches the app. The app first checks Redis (~0.5 ms) before the database (~5 ms).', focus: ['lb', 'app', 'redis'], flows: [{ from: 'lb', to: 'app' }, { from: 'app', to: 'redis', label: 'GET user:42' }], badges: [{ node: 'redis', text: 'HIT', tone: 'good' }] },
              { title: 'Miss: go to the DB', text: 'On a miss the app queries the database, then writes the answer into Redis so the next request is a hit.', focus: ['app', 'redis', 'db'], flows: [{ from: 'app', to: 'db', label: 'SELECT', color: 'red' }, { from: 'app', to: 'redis', label: 'SET', color: 'green' }], badges: [{ node: 'redis', text: 'MISS', tone: 'bad' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Layer', 'Typical latency', 'Good for', 'Invalidation'],
          rows: [
            ['Browser', '0 ms', 'Static assets, GET APIs', 'Hard: you cannot reach the user’s disk; use versioned URLs'],
            ['CDN', '10–40 ms', 'Images, JS/CSS, public pages', 'Purge API, short TTLs'],
            ['Reverse proxy', '1 ms', 'Hot public pages', 'Short TTL'],
            ['In-process', '<0.1 ms', 'Config, tiny hot lookups', 'Each server separately: tricky'],
            ['Redis / Memcached', '0.3–1 ms', 'Sessions, query results, counters', 'Delete key on write'],
            ['DB buffer pool', 'automatic', 'Hot rows/pages', 'Automatic'],
          ],
        },
        { type: 'code', lang: 'python', title: 'tell the browser & CDN how long to cache', code: `
# Flask example: cache this response for 5 minutes in browsers and CDNs
@app.get("/api/products/<id>")
def product(id):
    resp = jsonify(get_product(id))
    resp.headers["Cache-Control"] = "public, max-age=300"
    return resp` },
        { type: 'callout', tone: 'sde', text: 'Next time a page is slow, ask “which layer could have answered this?” before optimising SQL. Adding `Cache-Control` to a static-ish endpoint is often a one-line win.' },
      ],
    },
    {
      title: 'Caching strategies',
      subtopics: ['Cache-aside (lazy loading)', 'Read-through', 'Write-through', 'Write-behind (write-back)', 'Refresh-ahead', 'Populating & warming caches'],
      blocks: [
        { type: 'p', text: 'A strategy answers two questions: **who loads data into the cache on a read**, and **what happens to the cache on a write**.' },
        {
          type: 'iso',
          scene: {
            title: 'Cache-aside vs write-through vs write-behind',
            nodes: [
              { id: 'app', kind: 'server', x: 1, y: 2, label: 'App', desc: 'Your service code.' },
              { id: 'c', kind: 'cache', x: 4, y: 0.8, label: 'Cache', sub: 'Redis', desc: 'Fast, small, volatile.' },
              { id: 'db', kind: 'db', x: 4, y: 3.4, label: 'Database', desc: 'Source of truth.' },
              { id: 'q', kind: 'queue', x: 6.6, y: 2, label: 'Write buffer', sub: 'write-behind only', appear: 4, desc: 'Writes are batched here and flushed to the DB later.' },
            ],
            edges: [{ from: 'app', to: 'c' }, { from: 'app', to: 'db' }, { from: 'c', to: 'db', dashed: true }, { from: 'c', to: 'q' }, { from: 'q', to: 'db' }],
            steps: [
              { title: 'Cache-aside: read hit', text: 'The app asks the cache first. Hit → done. This is the most common pattern because the app is in control.', flows: [{ from: 'app', to: 'c', label: 'GET' }], badges: [{ node: 'c', text: 'HIT', tone: 'good' }], focus: ['app', 'c'] },
              { title: 'Cache-aside: read miss', text: 'Miss → the app reads the DB and then **puts** the value into the cache with a TTL. Only data that is actually read gets cached (lazy loading).', flows: [{ from: 'app', to: 'db', label: 'SELECT' }, { from: 'app', to: 'c', label: 'SET ttl=300', color: 'green' }], badges: [{ node: 'c', text: 'MISS', tone: 'bad' }] },
              { title: 'Cache-aside: write', text: 'On update, write the DB, then **delete** the cache key (not update it). The next read reloads fresh data. Deleting avoids races between two writers.', flows: [{ from: 'app', to: 'db', label: 'UPDATE' }, { from: 'app', to: 'c', label: 'DEL', color: 'red' }] },
              { title: 'Write-through', text: 'Every write goes to the cache **and** synchronously to the DB. Reads are always warm and consistent, writes are slower (two writes).', flows: [{ from: 'app', to: 'c', label: 'SET' }, { from: 'c', to: 'db', label: 'sync write' }], focus: ['app', 'c', 'db'] },
              { title: 'Write-behind', text: 'Writes go to the cache and return immediately. A background flusher batches them to the DB. Very fast writes, but if the cache dies before flushing, you lose data.', flows: [{ from: 'app', to: 'c', label: 'SET' }, { from: 'c', to: 'q', label: 'enqueue' }, { from: 'q', to: 'db', label: 'batch', speed: 2.6 }], focus: ['app', 'c', 'q', 'db'], badges: [{ node: 'q', text: 'risk: data loss', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'cache-aside in 10 lines', code: `
def get_user(user_id):
    key = f"user:{user_id}"
    cached = redis.get(key)
    if cached:                       # 1. hit -> return
        return json.loads(cached)
    user = db.query("SELECT * FROM users WHERE id=%s", user_id)  # 2. miss -> DB
    redis.set(key, json.dumps(user), ex=300)                      # 3. fill, 5 min TTL
    return user

def update_user(user_id, data):
    db.execute("UPDATE users SET ... WHERE id=%s", user_id)
    redis.delete(f"user:{user_id}")  # invalidate, next read reloads` },
        {
          type: 'compare',
          items: [
            { title: 'Read-through', points: ['Like cache-aside, but the **cache library** loads from DB on a miss', 'App code only talks to the cache', 'e.g. Caffeine `LoadingCache`, DAX for DynamoDB'] },
            { title: 'Refresh-ahead', points: ['Reload hot keys **before** they expire', 'No user ever waits on a miss for popular keys', 'Wastes work if the key is not read again'] },
            { title: 'Warming', points: ['Pre-load the cache on deploy / startup', 'Avoids a cold-cache spike after restarts', 'Script: read top-N keys from analytics, load them'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'Default to **cache-aside + delete-on-write + TTL**. Reach for the others only when you have a specific reason.' },
      ],
    },
    {
      title: 'Eviction policies',
      subtopics: ['LRU', 'LFU (and O(1) LFU)', 'FIFO', 'TTL', '2Q / ARC'],
      blocks: [
        { type: 'p', text: 'Caches are small. When full, something must go. The eviction policy picks the victim.' },
        {
          type: 'table',
          head: ['Policy', 'Evicts', 'Good when', 'Weakness'],
          rows: [
            ['LRU', 'Least recently used', 'Recent = likely again (most web traffic)', 'One big scan flushes everything'],
            ['LFU', 'Least frequently used', 'Stable popular items', 'Old-but-once-popular items stick around'],
            ['FIFO', 'Oldest inserted', 'Simple, predictable', 'Ignores popularity'],
            ['TTL', 'Expired items', 'Data that goes stale by time', 'Not a size limit by itself'],
            ['2Q / ARC', 'Mix of recency + frequency', 'Mixed workloads, scans', 'More complex'],
          ],
        },
        { type: 'p', text: 'LRU is a hash map (key → node) plus a doubly linked list ordered by recency. Both lookup and “move to front” are O(1). Python’s `OrderedDict` does the linked-list part for you:' },
        { type: 'code', lang: 'python', title: 'LRU cache', code: `
from collections import OrderedDict

class LRU:
    def __init__(self, cap):
        self.cap, self.d = cap, OrderedDict()

    def get(self, k):
        if k not in self.d: return None
        self.d.move_to_end(k)          # mark as most recent
        return self.d[k]

    def put(self, k, v):
        self.d[k] = v
        self.d.move_to_end(k)
        if len(self.d) > self.cap:
            self.d.popitem(last=False)  # evict least recent` },
        { type: 'callout', tone: 'tip', text: '**O(1) LFU** keeps buckets of keys per frequency (a linked list of frequency lists) and a pointer to the minimum frequency, so eviction never scans. Redis implements approximate LRU/LFU by sampling a few keys instead of tracking all of them exactly (`maxmemory-policy allkeys-lfu`).' },
      ],
    },
    {
      title: 'Problems at scale',
      subtopics: ['Cache invalidation', 'Thundering herd / cache stampede', 'Request coalescing (single-flight)', 'Cache penetration / cache-miss attack & bloom filters', 'Cache avalanche', 'Hot keys & big keys', 'Cache consistency'],
      blocks: [
        { type: 'p', text: '“There are only two hard things in computer science: cache invalidation and naming things.” Most caching incidents fall into a handful of named failure modes.' },
        {
          type: 'iso',
          scene: {
            title: 'Cache stampede and how single-flight fixes it',
            nodes: [
              { id: 'u1', kind: 'user', x: -0.4, y: 0.2, label: 'Req 1', desc: 'One of many concurrent requests for the same hot key.' },
              { id: 'u2', kind: 'user', x: 0, y: 2, label: 'Req 2', desc: 'Arrives a millisecond later, wants the same key.' },
              { id: 'u3', kind: 'user', x: 0, y: 3.8, label: 'Req 1000', desc: 'Popular pages get thousands of these per second.' },
              { id: 'app', kind: 'server', x: 2.6, y: 2, label: 'App servers', desc: 'Stateless API servers; each runs the cache-aside code.' },
              { id: 'c', kind: 'cache', x: 5.4, y: -0.4, label: 'Redis', sub: 'key: homepage', desc: 'Holds the rendered homepage with a TTL.' },
              { id: 'lock', kind: 'lock', x: 5, y: 3.6, label: 'Lock', sub: 'SET NX', appear: 3, desc: 'A short-lived Redis key acting as a mutex: `SET lock:homepage 1 NX EX 5`. Only the first caller gets it.' },
              { id: 'db', kind: 'db', x: 7.8, y: 2, label: 'Database', desc: 'Can handle maybe a few hundred of these heavy queries per second, not thousands.' },
            ],
            edges: [{ from: 'u1', to: 'app' }, { from: 'u2', to: 'app' }, { from: 'u3', to: 'app' }, { from: 'app', to: 'c' }, { from: 'app', to: 'db' }, { from: 'app', to: 'lock' }],
            steps: [
              { title: 'Hot key, happy path', text: 'The homepage key is read 1000×/s. All hits; the DB is idle.', flows: [{ from: 'u1', to: 'app' }, { from: 'u2', to: 'app' }, { from: 'u3', to: 'app' }, { from: 'app', to: 'c', label: 'GET' }], badges: [{ node: 'c', text: 'HIT', tone: 'good' }] },
              { title: 'The key expires', text: 'TTL ends. For the next few ms every request misses at the same time.', badges: [{ node: 'c', text: 'EXPIRED', tone: 'warn' }], focus: ['c'] },
              { title: 'Stampede', text: '1000 requests all query the DB for the same row. The DB slows down, timeouts trigger retries, and it can fall over. This is the **thundering herd**.', flows: [{ from: 'app', to: 'db', label: 'x1000', color: 'red', speed: 0.7 }], down: ['db'], badges: [{ node: 'db', text: 'CPU 100%', tone: 'bad' }] },
              { title: 'Fix: one rebuilder', text: 'Requests try to take a lock. Only the winner goes to the DB; the others wait briefly or serve the stale value.', flows: [{ from: 'app', to: 'lock', label: 'SET NX' }], badges: [{ node: 'lock', text: 'winner: Req 1', tone: 'good' }], focus: ['app', 'lock'] },
              { title: 'Single DB query', text: 'The winner rebuilds the value once and refills the cache. Everyone else now hits.', flows: [{ from: 'app', to: 'db', label: 'x1', color: 'green' }, { from: 'app', to: 'c', label: 'SET', color: 'green' }], badges: [{ node: 'db', text: '1 query', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Problem', 'What happens', 'Fix'],
          rows: [
            ['Stampede / thundering herd', 'Hot key expires, everyone hits DB', 'Lock / single-flight, stale-while-revalidate, refresh-ahead'],
            ['Penetration', 'Requests for keys that **don’t exist** always miss (often an attack)', 'Cache “not found” with short TTL; bloom filter of valid IDs'],
            ['Avalanche', 'Many keys expire at the **same moment** (e.g. all set at deploy)', 'Add random jitter to TTLs'],
            ['Hot key', 'One key gets so much traffic one Redis node melts', 'Local in-process copy, replicate key as `key#1..#N`'],
            ['Big key', 'A 10 MB value blocks Redis while being sent', 'Split into smaller keys, compress, use hashes'],
            ['Inconsistency', 'Cache shows old data after a write', 'Delete-on-write, short TTL, CDC-driven invalidation'],
          ],
        },
        { type: 'code', lang: 'go', title: 'request coalescing with singleflight', code: `
import "golang.org/x/sync/singleflight"

var g singleflight.Group

func GetHomepage() ([]byte, error) {
    // 1000 concurrent callers -> only ONE runs loadFromDB, the rest share its result
    v, err, _ := g.Do("homepage", func() (any, error) {
        return loadFromDB()
    })
    return v.([]byte), err
}` },
        { type: 'code', lang: 'python', title: 'TTL jitter to avoid avalanche', code: `
import random
redis.set(key, value, ex=300 + random.randint(0, 60))  # expire somewhere in 5–6 min` },
        { type: 'callout', tone: 'warn', text: 'Never update the cache with the new value on write in a multi-writer system: writer A and B can interleave and leave the older value in cache forever. Delete instead.' },
      ],
    },
    {
      title: 'Redis deep dive',
      subtopics: ['Data structures & use cases', 'Why Redis is fast (single-threaded event loop)', 'Persistence: RDB vs AOF', 'Replication, Sentinel & Cluster', 'How Redis architecture evolved'],
      blocks: [
        { type: 'p', text: 'Redis is an in-memory data-structure server. It is not just a key-value cache: each value can be a list, set, hash, sorted set, stream and more, each with atomic commands.' },
        {
          type: 'table',
          head: ['Structure', 'Command example', 'Use case'],
          rows: [
            ['String', '`INCR page:views`', 'Counters, cached JSON, locks'],
            ['Hash', '`HSET user:42 name Ann`', 'Objects with fields'],
            ['List', '`LPUSH jobs ...` / `BRPOP`', 'Simple queues'],
            ['Set', '`SADD online 42`', 'Unique members, tags'],
            ['Sorted set', '`ZINCRBY leaderboard 10 ann`', 'Leaderboards, rate-limit windows'],
            ['Stream', '`XADD events * ...`', 'Append-only event log with consumer groups'],
            ['HyperLogLog', '`PFADD uv 42`', 'Approximate unique counts in 12 KB'],
          ],
        },
        { type: 'code', lang: 'bash', title: 'a leaderboard in 3 commands', code: `
redis-cli ZINCRBY game:lb 50 alice
redis-cli ZINCRBY game:lb 80 bob
redis-cli ZREVRANGE game:lb 0 9 WITHSCORES   # top 10` },
        {
          type: 'iso',
          scene: {
            title: 'Why one thread is enough: the event loop',
            nodes: [
              { id: 'c1', kind: 'server', x: 0, y: 0.2, label: 'Client A', scale: 0.7, desc: 'An app server holding an open TCP connection to Redis.' },
              { id: 'c2', kind: 'server', x: 0, y: 2, label: 'Client B', scale: 0.7, desc: 'An app server holding an open TCP connection to Redis.' },
              { id: 'c3', kind: 'server', x: 0, y: 3.8, label: 'Client C', scale: 0.7, desc: 'An app server holding an open TCP connection to Redis.' },
              { id: 'ep', kind: 'queue', x: 3, y: 2, label: 'epoll', sub: 'ready sockets', desc: 'The OS tells Redis which sockets have data ready, so it never blocks waiting on one client.' },
              { id: 'cpu', kind: 'cpu', x: 5.4, y: 2, label: 'Main thread', desc: 'Executes one command at a time. Each takes microseconds because data is in RAM, so no locks are needed and commands are naturally atomic.' },
              { id: 'ram', kind: 'cache', x: 7.6, y: 2, label: 'RAM', sub: 'all data', desc: 'Everything lives in memory: no disk seek on the hot path.' },
              { id: 'disk', kind: 'disk', x: 7.6, y: 4.2, label: 'Disk', sub: 'RDB / AOF', appear: 3, desc: 'Persistence happens in the background (fork for RDB, fsync policy for AOF).' },
            ],
            edges: [{ from: 'c1', to: 'ep' }, { from: 'c2', to: 'ep' }, { from: 'c3', to: 'ep' }, { from: 'ep', to: 'cpu' }, { from: 'cpu', to: 'ram' }, { from: 'ram', to: 'disk', dashed: true }],
            steps: [
              { title: 'Thousands of connections', text: 'Many clients send commands at once over TCP.', flows: [{ from: 'c1', to: 'ep', label: 'GET' }, { from: 'c2', to: 'ep', label: 'INCR' }, { from: 'c3', to: 'ep', label: 'ZADD' }] },
              { title: 'epoll multiplexing', text: 'Instead of a thread per client, Redis asks the kernel “which sockets are ready?” and handles them in a loop.', focus: ['ep', 'cpu'], flows: [{ from: 'ep', to: 'cpu' }] },
              { title: 'Execute in RAM', text: 'Each command touches memory only: ~1 µs. One thread can do 100k+ ops/s with **no locks**, and every command is atomic.', focus: ['cpu', 'ram'], flows: [{ from: 'cpu', to: 'ram' }], badges: [{ node: 'cpu', text: '~1 µs / op', tone: 'good' }] },
              { title: 'Persistence off the hot path', text: '**RDB**: periodic snapshot via `fork()` (compact, may lose last minutes). **AOF**: append every write to a log (`appendfsync everysec` ≈ lose ≤1 s). Many use both.', focus: ['ram', 'disk'], flows: [{ from: 'ram', to: 'disk', label: 'snapshot', speed: 2.4 }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Replication', points: ['One primary, N replicas (async)', 'Replicas serve reads', 'Failover is manual without Sentinel'] },
            { title: 'Sentinel', points: ['Separate processes watch the primary', 'Quorum agrees it is down, promotes a replica', 'Clients ask Sentinel “who is primary?”'] },
            { title: 'Cluster', points: ['Data sharded across **16384 hash slots**', 'Each shard has its own primary + replicas', 'Scales memory and writes horizontally'] },
          ],
        },
        { type: 'callout', tone: 'tip', title: 'How it evolved', text: 'Single node (2009) → master-replica → Sentinel for HA (2012) → Redis Cluster for sharding (2015) → Redis 6 added I/O threads for network reads/writes while command execution stays single-threaded.' },
      ],
    },
    {
      title: 'Other tools',
      subtopics: ['Memcached (vs Redis)', 'Varnish'],
      blocks: [
        { type: 'p', text: 'Redis is the default today, but two older tools are still common. **Memcached** is a dead-simple, multi-threaded key → blob cache: nothing to configure, nothing persisted. **Varnish** sits in front of a web server and caches whole HTTP responses, so it is a different layer entirely (the reverse-proxy layer from the first diagram).' },
        {
          type: 'compare',
          items: [
            { title: 'Memcached', points: ['Pure string key → blob cache', 'Multi-threaded, very simple', 'No persistence, no replication', 'Pick it for a plain, huge, throwaway cache'] },
            { title: 'Redis', points: ['Rich data structures & atomic ops', 'Persistence, replication, cluster', 'Pub/sub, streams, Lua scripts', 'Pick it by default'] },
            { title: 'Varnish', points: ['HTTP reverse-proxy cache in front of web servers', 'Caches full pages by URL + headers', 'Configured with VCL', 'Pick it to shield a slow CMS/web origin'] },
          ],
        },
      ],
    },
    {
      title: 'Latency reduction',
      subtopics: ['Top strategies to reduce latency', 'Data locality & co-location'],
      blocks: [
        { type: 'p', text: 'Caching is one tool in a bigger kit. Latency comes from four places: **distance**, **disk**, **serial work**, and **waiting in queues**. Attack whichever dominates.' },
        {
          type: 'list',
          items: [
            '**Cache** hot reads (this chapter).',
            '**Move data closer**: CDN, edge compute, regional replicas, putting the app in the same AZ as its DB (co-location).',
            '**Do less**: indexes, smaller payloads, compression, pagination.',
            '**Do it in parallel**: fan out independent calls with `Promise.all` / goroutines instead of one after another.',
            '**Do it later**: push slow work (emails, thumbnails) to a queue and respond immediately.',
            '**Keep connections warm**: connection pools, HTTP keep-alive, avoid TLS handshake per call.',
          ],
        },
        { type: 'code', lang: 'typescript', title: 'serial vs parallel calls', code: `
// 3 × 100 ms = 300 ms
const user = await getUser(id);
const orders = await getOrders(id);
const recs = await getRecs(id);

// max(100, 100, 100) = 100 ms
const [user2, orders2, recs2] = await Promise.all([getUser(id), getOrders(id), getRecs(id)]);` },
        { type: 'callout', tone: 'analogy', text: 'Data locality is why a library puts reference books next to the reading desks. Same idea as CPU cache lines: keep things that are used together, stored together.' },
      ],
    },
  ],
  sde: [
    'Before optimising a slow endpoint, check which layer could answer it: add `Cache-Control` for public GETs, Redis cache-aside for expensive per-user reads.',
    'Use **delete-on-write + TTL + jitter** as your default recipe; write it once as a small helper (`cached(key, ttl, loader)`) and reuse it across services.',
    'Wrap expensive loaders with **single-flight** (Go `singleflight`, a Redis `SET NX` lock, or a per-key promise map in Node) to survive traffic spikes and deploys.',
    'Use Redis sorted sets for leaderboards, `INCR` with `EXPIRE` for simple rate limits, and `SET NX EX` for short-lived locks instead of building those features in SQL.',
    'In code review, ask: what is the TTL, who invalidates this key, what happens on a cold start, and what is the cache hit ratio we expect?',
    'Monitor **hit ratio, evictions, memory, and p99 latency** of your cache. A falling hit ratio is often the first sign of a bug or a traffic shift.',
  ],
  project: 'Add Redis cache-aside to an API, measure p99 latency before/after, handle stampede with locking.',
  tools: 'Redis, Memcached',
};

export default chapter;
