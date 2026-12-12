import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'building-blocks',
  track: 'sd',
  order: 15,
  title: 'Specialised building blocks',
  why: 'Recurring components inside big designs.',
  level: 'Advanced',
  duration: '2–3 weeks',
  tldr:
    'Big products are assembled from a surprisingly small set of recurring sub-systems: search, “what is near me”, feeds, notifications, presence, crawlers, schedulers, payments, video pipelines, flash sales. Each has one or two **core tricks** (an inverted index, a geohash, fan-out on write, an idempotency key, a double-entry ledger, adaptive bitrate) plus well-known failure modes. Learn the trick and the failure mode for each, and most “design X” problems turn into “combine these blocks”.',
  analogy:
    'Think of LEGO kits. A castle and a spaceship look nothing alike, but both are built from the same hinges, wheels and window pieces. Once you know what each special piece does, you stop seeing a giant system and start seeing which pieces it is made of.',
  topics: [
    {
      title: 'Search',
      subtopics: ['How search engines work', 'Full-text search & inverted index', 'Ranking (TF-IDF, BM25)', 'Typeahead / autocomplete (trie)', 'Elasticsearch internals & use cases'],
      blocks: [
        { type: 'p', text: '**How search engines work**, in one line: do the expensive work **ahead of time** (indexing), so that query time is just looking things up and sorting. There are two pipelines. The **indexing pipeline** takes each document, breaks its text into normalised words (*tokens*), and records which documents contain each word. The **query pipeline** breaks the search text the same way, looks up each word, combines the matching document lists, scores each match for relevance, and returns the top few.' },
        { type: 'p', text: '**Full-text search & inverted index.** A normal index maps a document to its words (like a book). An **inverted index** flips that: it maps each word to the list of documents containing it (like the index at the back of a book). That list is called a *posting list* and usually also stores how often and where the word appears. Before indexing, an *analyzer* lowercases, removes stop words (“the”, “a”), and *stems* words (“running” → “run”) so different forms match. `LIKE \'%fox%\'` in SQL must read every row; an inverted index jumps straight to the answer.' },
        {
          type: 'iso',
          scene: {
            title: 'Indexing a document, then answering a query',
            caption: 'Write path builds posting lists; read path scatters to shards and merges the best hits.',
            nodes: [
              { id: 'doc', kind: 'doc', x: 0, y: 0.6, label: 'New document', sub: '“Quick brown foxes”', desc: 'A product, article or log line to be made searchable. Usually arrives via an event or CDC from the main database.' },
              { id: 'an', kind: 'server', x: 2.6, y: 0.6, label: 'Analyzer', sub: 'tokenize · stem', color: 'teal', desc: 'Lowercases, splits on spaces/punctuation, drops stop words and stems: “Quick brown foxes” → `quick`, `brown`, `fox`.' },
              { id: 's1', kind: 'db', x: 5.2, y: 0.2, label: 'Shard 1', sub: 'inverted index', color: 'blue', desc: 'Holds a slice of the documents and their posting lists: `fox → [doc7, doc42, ...]`.' },
              { id: 's2', kind: 'db', x: 5.2, y: 2.8, label: 'Shard 2', sub: 'inverted index', color: 'blue', desc: 'Another slice of documents. Each shard indexes and searches independently.' },
              { id: 'co', kind: 'gateway', x: 8, y: 2.2, label: 'Coordinator', sub: 'scatter / gather', desc: 'Receives the query, sends it to every shard, merges each shard’s top results into a global top-N.' },
              { id: 'u', kind: 'browser', x: 10, y: 0.4, label: 'Search box', desc: 'The user typing “brown fox”.' },
            ],
            edges: [{ from: 'doc', to: 'an' }, { from: 'an', to: 's1' }, { from: 'an', to: 's2', dashed: true }, { from: 'co', to: 's1' }, { from: 'co', to: 's2' }, { from: 'u', to: 'co' }],
            steps: [
              { title: 'A document arrives', text: 'A new product is saved in the main DB; an event sends its text to the search cluster.', focus: ['doc', 'an'], flows: [{ from: 'doc', to: 'an', label: 'index doc42' }] },
              { title: 'Analyze into tokens', text: 'The analyzer normalises the text so “Foxes”, “fox” and “FOX” all become the same token `fox`.', focus: ['an'], badges: [{ node: 'an', text: 'quick · brown · fox', tone: 'info' }] },
              { title: 'Append to posting lists', text: 'The document is routed to one shard (hash of its ID) and added to the posting list of each token. Writes land in a new small segment, so they are searchable within about a second.', focus: ['an', 's1'], flows: [{ from: 'an', to: 's1', label: 'fox += doc42' }], badges: [{ node: 's1', text: 'fox → 7, 42, 90', tone: 'info' }] },
              { title: 'Query: scatter', text: 'The user searches “brown fox”. The coordinator analyzes it the same way and sends it to every shard in parallel.', focus: ['u', 'co', 's1', 's2'], flows: [{ from: 'u', to: 'co', label: 'brown fox' }, { from: 'co', to: 's1' }, { from: 'co', to: 's2' }] },
              { title: 'Score with BM25', text: 'Each shard intersects the posting lists and scores each matching doc by how rare the words are and how often they appear, then returns only its top 10.', focus: ['s1', 's2'], badges: [{ node: 's1', text: 'doc42: 7.1', tone: 'good' }, { node: 's2', text: 'doc8: 5.4', tone: 'good' }] },
              { title: 'Gather and merge', text: 'The coordinator merges the per-shard top 10s into a global top 10 and fetches their titles. Typical end-to-end: tens of milliseconds over millions of docs.', focus: ['co', 'u'], flows: [{ from: 's1', to: 'co', label: 'top 10' }, { from: 's2', to: 'co', label: 'top 10' }, { from: 'co', to: 'u', label: 'results', color: 'green' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a toy inverted index', code: `
from collections import defaultdict
index = defaultdict(set)                     # token -> set of doc ids

def analyze(text):
    stop = {"the", "a", "of"}
    return [w.rstrip("es").rstrip("s") for w in text.lower().split() if w not in stop]

def add(doc_id, text):
    for tok in analyze(text):
        index[tok].add(doc_id)               # posting list

def search(q):
    lists = [index[t] for t in analyze(q)]
    return set.intersection(*lists) if lists else set()   # AND query

add(42, "Quick brown foxes"); add(7, "A brown dog")
print(search("brown fox"))                   # {42}` },
        { type: 'p', text: '**Ranking (TF-IDF, BM25).** Finding matches is easy; putting the best one first is the real product. **TF** (term frequency): a doc that mentions “fox” 5 times is probably more about foxes than one that mentions it once. **IDF** (inverse document frequency): a word that appears in few documents (“kubernetes”) tells you more than one that appears everywhere (“good”). TF-IDF multiplies the two. **BM25**, the default in Elasticsearch and Lucene, improves it in two ways: term frequency *saturates* (the 20th mention adds little), and long documents are penalised so a 50-page doc does not win just by containing every word.' },
        { type: 'code', lang: 'text', title: 'BM25 in words', code: `
score(doc, query) = sum over each query word w of:
    IDF(w)                                   # rare words count more
  * tf * (k1 + 1) / (tf + k1 * (1 - b + b * docLen / avgDocLen))
                                             # tf saturates (k1 ≈ 1.2),
                                             # long docs penalised (b ≈ 0.75)` },
        { type: 'p', text: '**Typeahead / autocomplete (trie)** suggests completions as you type. A **trie** (prefix tree) stores strings letter by letter, so all words starting with “ca” live under the same node. Walking to that node takes as many steps as the prefix has letters, regardless of how many words exist. The trick that makes it fast at scale: **precompute the top-K suggestions at every node**, so a lookup is “walk the prefix, return the stored list”, with no searching of the subtree at query time.' },
        {
          type: 'iso',
          scene: {
            title: 'Typeahead: walk the trie, return precomputed top-K',
            nodes: [
              { id: 'ph', kind: 'phone', x: 0, y: 2, label: 'User types', sub: '“ca”', desc: 'The client debounces keystrokes (e.g. waits 100 ms) and sends the current prefix.' },
              { id: 'api', kind: 'gateway', x: 2.4, y: 2, label: 'Typeahead API', desc: 'Stateless service that holds the trie in memory (or reads a sharded copy).' },
              { id: 'c', kind: 'box', x: 4.8, y: 2, label: 'node “c”', color: 'slate', desc: 'Trie node for prefix “c”. Stores its own precomputed top-K list.' },
              { id: 'ca', kind: 'box', x: 7.2, y: 2, label: 'node “ca”', color: 'teal', desc: 'Trie node for “ca”. Top-K stored here: car, cat, cake (ranked by search frequency).' },
              { id: 'cat', kind: 'box', x: 9.6, y: 0.4, label: 'node “cat”', color: 'slate', desc: 'Child node. Not visited for prefix “ca” thanks to the precomputed list.' },
              { id: 'car', kind: 'box', x: 9.6, y: 3.6, label: 'node “car”', color: 'slate', desc: 'Child node, also skipped at query time.' },
              { id: 'logs', kind: 'queue', x: 2.4, y: 4.8, label: 'Search logs', desc: 'Every completed search is logged; these are the frequencies the ranking is built from.' },
              { id: 'bld', kind: 'pipeline', x: 5.4, y: 4.8, label: 'Trie builder', sub: 'hourly batch', desc: 'Offline job: counts queries, builds a new trie with top-K at each node, ships a snapshot to API servers.' },
            ],
            edges: [{ from: 'ph', to: 'api' }, { from: 'api', to: 'c' }, { from: 'c', to: 'ca' }, { from: 'ca', to: 'cat' }, { from: 'ca', to: 'car' }, { from: 'logs', to: 'bld' }, { from: 'bld', to: 'api', dashed: true }],
            steps: [
              { title: 'Prefix arrives', text: 'After a short debounce the phone sends `q=ca`. Browsers and CDNs can cache popular prefixes for a few minutes.', focus: ['ph', 'api'], flows: [{ from: 'ph', to: 'api', label: 'GET ?q=ca' }] },
              { title: 'Walk the prefix', text: 'The API follows one child pointer per character: root → c → ca. Two hops, whether the trie holds a thousand words or a billion.', focus: ['api', 'c', 'ca'], flows: [{ from: 'api', to: 'c', label: 'c' }, { from: 'c', to: 'ca', label: 'a' }] },
              { title: 'Return the stored top-K', text: 'Node “ca” already holds its best 5 completions, so the subtree below it is never explored.', focus: ['ca', 'api', 'ph'], badges: [{ node: 'ca', text: 'car · cat · cake', tone: 'good' }], flows: [{ from: 'api', to: 'ph', label: 'suggestions', color: 'green' }] },
              { title: 'Learn from searches', text: 'Completed searches are logged. Frequencies change all the time (“cat videos” spikes on Caturday).', focus: ['logs', 'bld'], flows: [{ from: 'logs', to: 'bld', label: 'counts' }] },
              { title: 'Rebuild and swap', text: 'Hourly, the builder creates a fresh trie with updated top-K lists and the API servers atomically swap to it. Reads never wait on writes.', focus: ['bld', 'api'], flows: [{ from: 'bld', to: 'api', label: 'new snapshot' }], badges: [{ node: 'api', text: 'swap', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Elasticsearch internals & use cases.** Elasticsearch (and its fork OpenSearch) wraps the Lucene library in a distributed cluster. An **index** is split into **primary shards**, each with **replicas** on other nodes. Each shard is a Lucene index made of immutable **segments**: new docs go to an in-memory buffer, a *refresh* (default every 1 s) turns it into a searchable segment, and background *merges* combine small segments. That is why ES is **near-real-time**, not instantly consistent. A *translog* protects recent writes from crashes. Common uses: product and site search, log search (the ELK stack), autocomplete, geo queries and analytics on semi-structured data.' },
        { type: 'callout', tone: 'warn', text: 'Elasticsearch is a **secondary index**, not a source of truth. Keep the real data in your database and sync to ES via events or CDC; you must be able to rebuild the index from scratch. Also, you cannot change the number of primary shards without reindexing, so size them up front (aim for 10–50 GB per shard).' },
      ],
    },
    {
      title: 'Geospatial',
      subtopics: ['Geohash', 'Quadtree', 'Google S2 / Uber H3', 'Proximity search', 'Location updates at scale'],
      blocks: [
        { type: 'p', text: 'The core problem: “find things near this point” with millions of points. Comparing distance to every point is too slow, and a normal index on `lat` and `lng` separately does not help much (it finds a stripe, not a circle). All geo indexes solve this the same way: **divide the map into cells with IDs**, so “near me” becomes “look in my cell and its neighbours”, which is a cheap index lookup.' },
        { type: 'p', text: '**Geohash** recursively splits the world into a grid and encodes a cell as a short string. Each extra character makes the cell ~32× smaller: 5 chars ≈ 5 km, 6 chars ≈ 1.2 km, 7 chars ≈ 150 m. Its superpower: **nearby points share a prefix**, so `WHERE geohash LIKE \'tdr1y%\'` finds a neighbourhood using an ordinary B-tree index. Its weakness: two points a metre apart on opposite sides of a cell border can have completely different hashes, so you always search the cell **plus its 8 neighbours**.' },
        { type: 'code', lang: 'python', title: 'geohash proximity: my cell + 8 neighbours', code: `
import geohash2 as gh   # pip install geohash2

me = gh.encode(12.9716, 77.5946, precision=6)   # 'tdr1yr' ~1.2 km cell (Bangalore)
cells = [me] + gh.neighbors(me)                  # 9 cells covering the area around me

# SQL with a normal B-tree index on restaurants.geohash6
# SELECT * FROM restaurants WHERE geohash6 IN (...9 cells...)
# then compute exact distance in code and keep those within 1 km` },
        { type: 'p', text: '**Quadtree** is a tree where each node is a square region; when a square holds too many points (say, 100), it splits into four children. Dense cities end up with tiny cells and empty oceans with huge ones, so every leaf has a similar number of points. It usually lives **in memory** in a service and is rebuilt periodically, which suits slow-changing data like restaurants. Geohash is fixed-size and easy to store in any database; quadtree adapts to density.' },
        { type: 'p', text: '**Google S2 / Uber H3** are industrial-strength cell systems. **S2** projects the sphere onto a cube and walks each face with a Hilbert curve, giving 64-bit cell IDs where nearby cells have nearby numbers; it is great for covering arbitrary shapes (“all cells inside this delivery zone”). **H3** (Uber) tiles the earth with **hexagons** at 16 resolutions. Hexagons have one big advantage: all 6 neighbours are the same distance from the centre, which makes “rings around me”, surge-pricing areas and smoothing much cleaner than squares.' },
        {
          type: 'table',
          head: ['Scheme', 'Cell shape', 'Best for', 'Used by'],
          rows: [
            ['Geohash', 'Rectangles, string IDs', 'Simple prefix search in any DB', 'Redis GEO, Elasticsearch, many apps'],
            ['Quadtree', 'Squares that split by density', 'In-memory index of uneven data', 'Map tiles, game engines, Yelp-style designs'],
            ['S2', 'Curved squares on a sphere, 64-bit IDs', 'Region covering, precise spherical maths', 'Google Maps, MongoDB, Foursquare'],
            ['H3', 'Hexagons, 16 resolutions', 'Equal-distance neighbours, analytics, pricing zones', 'Uber, ride-hailing and delivery apps'],
          ],
        },
        { type: 'p', text: '**Proximity search** is then a two-phase query: (1) **coarse filter** by cell IDs (my cell + neighbours, or a k-ring of hexagons) using an index, (2) **exact filter** by true distance (haversine formula) and sort by distance, rating or ETA. **Location updates at scale** are the opposite problem: a million drivers each send a position every 4 seconds, which is 250k writes per second of data that is only useful for a few seconds. You do not put that in Postgres; you keep the latest position in memory (Redis GEO or an in-memory grid), overwrite it, let it expire, and stream the history to Kafka for analytics.' },
        {
          type: 'iso',
          scene: {
            title: 'Ride-hailing: drivers stream locations, a rider finds the nearest',
            caption: 'Hot, short-lived location data lives in memory keyed by cell; history goes to a log.',
            nodes: [
              { id: 'd1', kind: 'phone', x: 0, y: 0.2, label: 'Driver A', desc: 'Sends latitude/longitude every 4 seconds over a persistent connection.' },
              { id: 'd2', kind: 'phone', x: 0, y: 3.2, label: 'Driver B', desc: 'Another active driver. If it stops sending, it must disappear from search quickly.' },
              { id: 'loc', kind: 'gateway', x: 2.6, y: 1.7, label: 'Location svc', sub: 'WebSocket', desc: 'Accepts location pings, computes the H3/geohash cell and updates the in-memory index. Horizontally scaled.' },
              { id: 'geo', kind: 'cache', x: 5.2, y: 1.7, label: 'Geo index', sub: 'Redis · cell → drivers', color: 'red', desc: 'Latest position per driver, indexed by cell. Each entry has a short TTL so silent drivers vanish.' },
              { id: 'k', kind: 'queue', x: 5.2, y: 4.6, label: 'Kafka', sub: 'location history', desc: 'Every ping is also appended here for trip replay, ETA model training and fraud checks.' },
              { id: 'm', kind: 'server', x: 7.8, y: 1.7, label: 'Matching svc', color: 'orange', desc: 'Given a rider location, finds candidate drivers in nearby cells, ranks them by ETA and sends offers.' },
              { id: 'r', kind: 'phone', x: 10, y: 1.7, label: 'Rider', desc: 'Requests a ride from a pickup point.' },
            ],
            edges: [{ from: 'd1', to: 'loc' }, { from: 'd2', to: 'loc' }, { from: 'loc', to: 'geo' }, { from: 'loc', to: 'k' }, { from: 'm', to: 'geo' }, { from: 'r', to: 'm' }],
            steps: [
              { title: 'Drivers ping every 4 s', text: 'A million drivers × one ping per 4 s ≈ 250k writes/s. Each ping is tiny and only valuable until the next one.', focus: ['d1', 'd2', 'loc'], flows: [{ from: 'd1', to: 'loc', label: 'lat,lng' }, { from: 'd2', to: 'loc', label: 'lat,lng' }], badges: [{ node: 'loc', text: '250k/s', tone: 'info' }] },
              { title: 'Index by cell, overwrite', text: 'The service converts the point to a cell ID and overwrites the driver’s entry in memory. No history, no disk on the hot path.', focus: ['loc', 'geo'], flows: [{ from: 'loc', to: 'geo', label: 'GEOADD · TTL 30s' }], badges: [{ node: 'geo', text: 'cell 8928… → A, B', tone: 'info' }] },
              { title: 'History to the log', text: 'In parallel, pings are appended to Kafka so trips can be replayed and models trained, without slowing the live path.', focus: ['loc', 'k'], flows: [{ from: 'loc', to: 'k', label: 'append' }] },
              { title: 'Rider asks for a car', text: 'The matching service computes the rider’s cell and the ring of neighbouring cells, then reads the drivers in those cells.', focus: ['r', 'm', 'geo'], flows: [{ from: 'r', to: 'm', label: 'request ride' }, { from: 'm', to: 'geo', label: 'cells: me + ring' }], badges: [{ node: 'm', text: '7 cells → 14 drivers', tone: 'info' }] },
              { title: 'Exact filter and rank', text: 'Candidates are filtered by true distance, ranked by road ETA, and the best one gets an offer.', focus: ['m', 'd1', 'r'], flows: [{ from: 'm', to: 'r', label: 'Driver A · 3 min', color: 'green' }], badges: [{ node: 'd1', text: 'offer sent', tone: 'good' }] },
              { title: 'Silent drivers vanish', text: 'Driver B loses signal. No more pings means its entry expires after 30 s, so riders are never matched to a ghost car.', focus: ['d2', 'geo'], down: ['d2'], badges: [{ node: 'geo', text: 'B expired', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'sql', title: 'PostGIS: restaurants within 1 km, nearest first', code: `
-- GiST spatial index makes ST_DWithin use the index instead of scanning
CREATE INDEX ON restaurants USING GIST (location);

SELECT id, name, ST_Distance(location, me) AS meters
FROM restaurants, ST_MakePoint(77.5946, 12.9716)::geography AS me
WHERE ST_DWithin(location, me, 1000)
ORDER BY meters
LIMIT 20;` },
        { type: 'callout', tone: 'key', text: 'Static places (restaurants, shops): store in PostGIS / Elasticsearch with a geo index and cache popular areas. Moving things (drivers, couriers): keep only the latest position in memory with a TTL, and stream the history elsewhere.' },
      ],
    },
    {
      title: 'Real-time features',
      subtopics: ['Presence / online-offline indicator', 'Fan-out on write vs read', 'Notification systems (push, SMS, email)', 'Feed generation & ranking', 'Live text commentary / live updates'],
      blocks: [
        { type: 'p', text: '**Presence / online-offline indicator** (the green dot) looks trivial but the hard part is noticing when someone **leaves**: phones die, tunnels drop connections, apps get killed, and nobody sends a “goodbye”. So presence is built on **heartbeats**: while connected, the client pings every N seconds, the server stores `online:user` with a TTL slightly longer than N, and if pings stop the key simply expires and the user becomes offline. Friends who are viewing that user subscribe to changes through pub/sub and get pushed updates over their own WebSocket.' },
        {
          type: 'iso',
          scene: {
            title: 'Presence with heartbeats, TTLs and pub/sub',
            nodes: [
              { id: 'a', kind: 'phone', x: 0, y: 2, label: 'Alice', desc: 'Has the app open; keeps a WebSocket to the gateway and sends a heartbeat every 30 s.' },
              { id: 'gw', kind: 'gateway', x: 2.6, y: 2, label: 'WS gateway', desc: 'Holds millions of long-lived WebSocket connections and forwards messages to backend services.' },
              { id: 'ps', kind: 'server', x: 5.2, y: 2, label: 'Presence svc', color: 'green', desc: 'Turns heartbeats into TTL keys and publishes online/offline transitions.' },
              { id: 'rd', kind: 'cache', x: 5.2, y: 4.6, label: 'Redis', sub: 'online:* with TTL', desc: 'One key per online user: `SET online:alice 1 EX 60`. Expiry is the offline signal.' },
              { id: 'pub', kind: 'queue', x: 7.8, y: 2, label: 'Pub/Sub', sub: 'presence:alice', desc: 'Channel per user (or per chat). Subscribers get status changes pushed to them.' },
              { id: 'b', kind: 'phone', x: 7.8, y: 4.6, label: 'Bob', sub: 'viewing Alice', desc: 'Has Alice’s chat open, so his gateway is subscribed to her presence channel.' },
            ],
            edges: [{ from: 'a', to: 'gw' }, { from: 'gw', to: 'ps' }, { from: 'ps', to: 'rd' }, { from: 'ps', to: 'pub' }, { from: 'pub', to: 'b' }],
            steps: [
              { title: 'Heartbeat', text: 'Every 30 s Alice’s app sends a tiny ping. The presence service refreshes a key that expires in 60 s.', focus: ['a', 'gw', 'ps', 'rd'], flows: [{ from: 'a', to: 'gw', label: 'ping' }, { from: 'gw', to: 'ps' }, { from: 'ps', to: 'rd', label: 'SET EX 60' }], badges: [{ node: 'rd', text: 'alice: online', tone: 'good' }] },
              { title: 'Bob opens the chat', text: 'Bob’s app reads Alice’s current status once, then subscribes to her channel for changes instead of polling.', focus: ['b', 'pub', 'rd'], flows: [{ from: 'b', to: 'pub', label: 'SUBSCRIBE' }], badges: [{ node: 'b', text: 'green dot', tone: 'good' }] },
              { title: 'Alice vanishes', text: 'Alice walks into a lift. No goodbye message is ever sent; heartbeats just stop.', focus: ['a', 'rd'], down: ['a'], badges: [{ node: 'rd', text: 'TTL 12 s left', tone: 'warn' }] },
              { title: 'Expiry means offline', text: 'The key expires. The service gets the expiry event, records `last_seen`, and publishes the change.', focus: ['rd', 'ps', 'pub'], flows: [{ from: 'rd', to: 'ps', label: 'expired' }, { from: 'ps', to: 'pub', label: 'alice: offline' }] },
              { title: 'Push to subscribers', text: 'Bob gets the update over his WebSocket: “last seen 2 minutes ago”. Debouncing (wait a few seconds before announcing offline) stops flapping on bad networks.', focus: ['pub', 'b'], flows: [{ from: 'pub', to: 'b', label: 'offline' }], badges: [{ node: 'b', text: 'last seen 12:04', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Fan-out on write vs read** is the central decision for any feed or inbox. **Fan-out on write (push)**: when someone posts, immediately copy the post ID into every follower’s precomputed feed. Reading is then a single fast lookup, but writing costs one operation per follower. **Fan-out on read (pull)**: store the post once; when someone opens their feed, fetch recent posts from everyone they follow and merge. Writing is cheap, reading is expensive. Real systems use a **hybrid**: push for normal users, pull for celebrities with millions of followers.' },
        {
          type: 'iso',
          scene: {
            title: 'Feeds: push for normal users, pull for celebrities',
            caption: 'Precompute what is cheap to precompute; merge the rest at read time.',
            nodes: [
              { id: 'al', kind: 'user', x: 0, y: 1.6, label: 'Alice', sub: '300 followers', desc: 'A normal user. Her posts are pushed to followers’ feeds.' },
              { id: 'post', kind: 'server', x: 2.4, y: 1.6, label: 'Post svc', desc: 'Saves the post and emits a “new post” event.' },
              { id: 'fan', kind: 'server', x: 4.8, y: 1.6, label: 'Fan-out workers', color: 'orange', desc: 'Read the follower list and append the post ID to each follower’s feed list. Run asynchronously from a queue.' },
              { id: 'fb', kind: 'cache', x: 7.2, y: 0.2, label: 'Bob’s feed', sub: 'Redis list', desc: 'Precomputed list of the latest ~800 post IDs for Bob.' },
              { id: 'fc', kind: 'cache', x: 7.2, y: 2.8, label: 'Carol’s feed', sub: 'Redis list', desc: 'Same for Carol. Millions of these lists exist.' },
              { id: 'pdb', kind: 'db', x: 4.8, y: 4.4, label: 'Posts DB', desc: 'Source of truth for post content, indexed by author and time.' },
              { id: 'cel', kind: 'user', x: 2, y: 4.6, label: 'Celebrity', sub: '50M followers', color: 'yellow', appear: 3, desc: 'Pushing one post to 50M feeds would take minutes and huge write capacity.' },
              { id: 'fs', kind: 'gateway', x: 9.8, y: 2.2, label: 'Feed svc', sub: 'merge + rank', desc: 'Builds the feed a user actually sees: reads the precomputed list, merges celebrity posts, ranks, hydrates content.' },
              { id: 'bob', kind: 'phone', x: 9.8, y: 4.8, label: 'Bob', desc: 'Opens the app and pulls to refresh.' },
            ],
            edges: [{ from: 'al', to: 'post' }, { from: 'post', to: 'fan' }, { from: 'post', to: 'pdb' }, { from: 'fan', to: 'fb' }, { from: 'fan', to: 'fc' }, { from: 'cel', to: 'post' }, { from: 'fs', to: 'fb' }, { from: 'fs', to: 'pdb', dashed: true }, { from: 'bob', to: 'fs' }],
            steps: [
              { title: 'Alice posts', text: 'The post is saved once in the posts database.', focus: ['al', 'post', 'pdb'], flows: [{ from: 'al', to: 'post', label: 'POST' }, { from: 'post', to: 'pdb', label: 'save' }] },
              { title: 'Fan-out on write', text: 'Workers push the new post ID into each of Alice’s 300 followers’ feed lists. Writes are multiplied, but done in the background.', focus: ['post', 'fan', 'fb', 'fc'], flows: [{ from: 'post', to: 'fan', label: 'event' }, { from: 'fan', to: 'fb', label: 'LPUSH' }, { from: 'fan', to: 'fc', label: 'LPUSH' }], badges: [{ node: 'fan', text: '×300', tone: 'info' }] },
              { title: 'Reading is instant', text: 'When Bob opens the app, his feed is already built: one list read and a batch fetch of post content.', focus: ['bob', 'fs', 'fb'], flows: [{ from: 'bob', to: 'fs', label: 'GET /feed' }, { from: 'fs', to: 'fb', label: 'LRANGE 0 50' }], badges: [{ node: 'fs', text: '10 ms', tone: 'good' }] },
              { title: 'The celebrity problem', text: 'A celebrity posts. Pushing to 50M lists would take minutes, delay everyone else’s fan-out, and most of those followers will never look.', focus: ['cel', 'post', 'fan'], flows: [{ from: 'cel', to: 'post', label: 'POST' }, { from: 'post', to: 'fan', color: 'red' }], badges: [{ node: 'fan', text: '50M writes', tone: 'bad' }] },
              { title: 'Hybrid: pull celebrities at read time', text: 'Accounts above a follower threshold skip fan-out. When Bob reads, the feed service fetches recent posts from the few celebrities he follows and merges them in.', focus: ['fs', 'fb', 'pdb'], flows: [{ from: 'fs', to: 'fb', label: 'pushed ids' }, { from: 'fs', to: 'pdb', label: 'celeb posts', color: 'yellow' }], badges: [{ node: 'pdb', text: 'pull', tone: 'info' }] },
              { title: 'Rank and return', text: 'Candidates are scored (recency, closeness to author, predicted engagement) and the top 20 go back to Bob.', focus: ['fs', 'bob'], flows: [{ from: 'fs', to: 'bob', label: 'top 20', color: 'green' }], badges: [{ node: 'fs', text: 'ranked', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Fan-out on write (push)', points: ['Fast reads (precomputed)', 'Write cost = number of followers', 'Wasted work for inactive followers', 'Good for most users'] },
            { title: 'Fan-out on read (pull)', points: ['Cheap writes (store once)', 'Slow reads: merge N authors at request time', 'Always fresh, no wasted precompute', 'Good for celebrities and rarely-active readers'] },
          ],
        },
        { type: 'p', text: '**Feed generation & ranking.** Old feeds were reverse-chronological; modern ones are ranked. The pipeline is: **candidate generation** (gather a few hundred posts from fan-out lists, celebrities, groups, recommendations), **ranking** (a model predicts how likely you are to like, comment or dwell on each), **re-ranking / filtering** (remove seen posts, enforce diversity so one author does not fill the screen, apply policy), then **hydration** (fetch text, images, counts). Cursor-based pagination keeps scrolling stable while new posts arrive.' },
        { type: 'p', text: '**Notification systems (push, SMS, email)** turn “something happened” into a message on the right channel without spamming or losing it. The service receives events, checks the user’s **preferences** and quiet hours, **deduplicates**, applies **rate limits**, renders a **template** in the user’s language, then puts the message on a **separate queue per channel**. Separate queues matter: if the SMS provider is slow, push and email keep flowing. Workers call third-party providers (APNs / FCM for push, Twilio for SMS, SES / SendGrid for email), retry with backoff, and park permanent failures in a dead-letter queue.' },
        {
          type: 'iso',
          scene: {
            title: 'One event, three channels, isolated failures',
            nodes: [
              { id: 'src', kind: 'server', x: 0, y: 2.4, label: 'Order svc', desc: 'Emits business events such as `order.shipped`. It does not know about channels or templates.' },
              { id: 'ns', kind: 'gateway', x: 2.6, y: 2.4, label: 'Notification svc', color: 'purple', desc: 'Checks preferences, dedupes by event ID, rate-limits, renders templates and routes to channels.' },
              { id: 'pref', kind: 'db', x: 2.6, y: 5.2, label: 'Prefs & tokens', desc: 'Per user: allowed channels, quiet hours, language, device tokens, verified phone and email.' },
              { id: 'qp', kind: 'queue', x: 5.6, y: 0, label: 'Push queue', desc: 'Messages waiting for the push worker.' },
              { id: 'qs', kind: 'queue', x: 5.6, y: 2.4, label: 'SMS queue', desc: 'Messages waiting for the SMS worker. Can back up without affecting other channels.' },
              { id: 'qe', kind: 'queue', x: 5.6, y: 4.8, label: 'Email queue', desc: 'Messages waiting for the email worker.' },
              { id: 'apns', kind: 'tool', x: 8.4, y: 0, label: 'APNs / FCM', desc: 'Apple and Google push gateways. Need a device token per install.' },
              { id: 'tw', kind: 'tool', x: 8.4, y: 2.4, label: 'Twilio', sub: 'SMS', desc: 'SMS provider. Costs money per message, so rate limits matter.' },
              { id: 'ses', kind: 'tool', x: 8.4, y: 4.8, label: 'SES', sub: 'email', desc: 'Email provider. Bounces and complaints come back as events.' },
            ],
            edges: [{ from: 'src', to: 'ns' }, { from: 'ns', to: 'pref' }, { from: 'ns', to: 'qp' }, { from: 'ns', to: 'qs' }, { from: 'ns', to: 'qe' }, { from: 'qp', to: 'apns' }, { from: 'qs', to: 'tw' }, { from: 'qe', to: 'ses' }],
            steps: [
              { title: 'Business event', text: 'The order service just emits `order.shipped` with an event ID. Notifications are someone else’s job.', focus: ['src', 'ns'], flows: [{ from: 'src', to: 'ns', label: 'order.shipped' }] },
              { title: 'Decide what to send', text: 'The service loads preferences: this user wants push and email, no SMS at night. It drops the event if it has already processed that event ID.', focus: ['ns', 'pref'], flows: [{ from: 'ns', to: 'pref', label: 'prefs?' }], badges: [{ node: 'ns', text: 'dedupe ✓ · rate ✓', tone: 'good' }] },
              { title: 'Route per channel', text: 'Rendered messages go onto separate queues, one per channel.', focus: ['ns', 'qp', 'qs', 'qe'], flows: [{ from: 'ns', to: 'qp', label: 'push' }, { from: 'ns', to: 'qs', label: 'sms' }, { from: 'ns', to: 'qe', label: 'email' }] },
              { title: 'Deliver via providers', text: 'Channel workers call the providers. Push and email succeed within a second.', focus: ['qp', 'apns', 'qe', 'ses'], flows: [{ from: 'qp', to: 'apns', label: 'send' }, { from: 'qe', to: 'ses', label: 'send' }], badges: [{ node: 'apns', text: 'delivered', tone: 'good' }, { node: 'ses', text: 'delivered', tone: 'good' }] },
              { title: 'One provider fails', text: 'Twilio is down. The SMS worker retries with exponential backoff; the SMS queue grows, but push and email are unaffected.', focus: ['qs', 'tw'], down: ['tw'], flows: [{ from: 'qs', to: 'tw', label: 'retry', color: 'red' }], badges: [{ node: 'qs', text: 'backlog 40k', tone: 'warn' }] },
              { title: 'Recover or dead-letter', text: 'When Twilio returns the backlog drains. Messages that fail permanently (invalid number) go to a dead-letter queue for inspection, never retried forever.', focus: ['qs', 'tw'], flows: [{ from: 'qs', to: 'tw', label: 'drain', color: 'green' }], badges: [{ node: 'tw', text: 'recovered', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Live text commentary / live updates** (cricket scores, live blogs, stock tickers) is a broadcast problem: one writer, millions of readers who all want the same update within a second or two. Polling every few seconds is simple and CDN-cacheable (good up to a surprising scale). For true push, clients hold a **Server-Sent Events** or **WebSocket** connection to edge servers; a commentator’s update is published once to a pub/sub topic, every edge server subscribed to it pushes to its own connected clients. The fan-out tree (1 → hundreds of edge servers → millions of clients) is what makes it scale.' },
        {
          type: 'table',
          head: ['Technique', 'How', 'Use when'],
          rows: [
            ['Short polling + CDN', 'GET `/match/42/latest` every 5 s, cached 2 s at CDN', 'Huge audiences, a few seconds of delay is fine'],
            ['Long polling', 'Server holds the request until there is news', 'Simple push without WebSocket support'],
            ['Server-Sent Events', 'One-way HTTP stream from server to client', 'Live scores, tickers, notifications (server → client only)'],
            ['WebSocket', 'Two-way persistent connection', 'Chat, presence, collaborative editing, games'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'For any “X happened, tell people” feature, ask three questions in design review: push or pull (who pays, writer or reader)? what happens for the user with 50M followers? and what happens when the downstream provider is down?' },
      ],
    },
    {
      title: 'Ranking & quality',
      subtopics: ['Bayesian averages for ratings', 'Recommendation basics', 'Fraud detection basics', 'Real-time content / abuse masking'],
      blocks: [
        { type: 'p', text: '**Bayesian averages for ratings.** Should a product with one 5-star review rank above one with 4.8 stars from 2,000 reviews? A plain average says yes, which is obviously wrong. A Bayesian average pretends every item starts with *C* imaginary votes at the site-wide average *m*. Items with few real reviews stay close to *m*; items with many reviews move towards their true average. It is one line of maths and fixes most “top rated” lists.' },
        { type: 'code', lang: 'python', title: 'Bayesian average', code: `
def bayes_avg(sum_ratings, n, m=3.9, C=50):
    # m = average rating across all products, C = how many "prior" votes to pretend
    return (C * m + sum_ratings) / (C + n)

bayes_avg(5 * 1, 1)          # one 5-star review   -> 3.92
bayes_avg(4.8 * 2000, 2000)  # 2000 reviews at 4.8 -> 4.78  (correctly ranks higher)` },
        { type: 'p', text: '**Recommendation basics.** Recommenders answer “what will this user like next?” in two stages. **Candidate generation** cheaply narrows millions of items to a few hundred, using *collaborative filtering* (“people who liked what you liked also liked…”), *content-based* similarity (same genre, same author), embeddings and nearest-neighbour search, or simple popularity. **Ranking** then scores those few hundred with a heavier model using many features (user history, item stats, time of day) and picks the top. Business rules (diversity, freshness, no repeats) are applied last. Cold start (new user or new item) falls back to popularity and content features.' },
        { type: 'p', text: '**Fraud detection basics.** Fraud checks run **inline** on risky actions (payment, signup, withdrawal) with a tight latency budget (tens of milliseconds). They combine **rules** (hard limits a human can read: “more than 5 cards on one device in an hour → block”) with an **ML score** trained on past fraud, fed by **velocity features** kept in a fast store (counts per card, device, IP over sliding windows). The output is not just yes/no: allow, **step-up** (ask for OTP / 3-D Secure), send to **manual review**, or block. Chargebacks and reviewer decisions flow back as labels to retrain the model.' },
        {
          type: 'iso',
          scene: {
            title: 'Real-time risk scoring on checkout',
            nodes: [
              { id: 'u', kind: 'phone', x: 0, y: 2, label: 'Buyer', desc: 'Places an order. Could be a real customer or someone testing stolen cards.' },
              { id: 'api', kind: 'server', x: 2.4, y: 2, label: 'Checkout API', desc: 'Calls the risk engine synchronously before charging the card.' },
              { id: 'risk', kind: 'firewall', x: 4.8, y: 2, label: 'Risk engine', sub: 'rules + model', color: 'red', desc: 'Evaluates rules and an ML model within a latency budget, returns a decision and reasons.' },
              { id: 'fs', kind: 'cache', x: 4.8, y: 4.6, label: 'Feature store', sub: 'velocity counters', desc: 'Precomputed features: orders per card in 1 h, device age, distance between IP and billing address.' },
              { id: 'ml', kind: 'cpu', x: 7.4, y: 2, label: 'ML model', sub: 'fraud score', desc: 'Gradient-boosted trees or a neural net returning a probability that this order is fraud.' },
              { id: 'rev', kind: 'queue', x: 7.4, y: 4.6, label: 'Review queue', desc: 'Medium-risk orders held for a human analyst. Their decisions become training labels.' },
            ],
            edges: [{ from: 'u', to: 'api' }, { from: 'api', to: 'risk' }, { from: 'risk', to: 'fs' }, { from: 'risk', to: 'ml' }, { from: 'risk', to: 'rev' }],
            steps: [
              { title: 'Inline check', text: 'Before charging, checkout asks the risk engine for a decision. Budget: 50 ms, or it fails open/closed by policy.', focus: ['u', 'api', 'risk'], flows: [{ from: 'u', to: 'api', label: 'pay ₹9,999' }, { from: 'api', to: 'risk', label: 'score?' }] },
              { title: 'Fetch features', text: 'Velocity counters are read from memory: this card was used 7 times in 10 minutes on 3 devices.', focus: ['risk', 'fs'], flows: [{ from: 'risk', to: 'fs', label: 'card, device, ip' }], badges: [{ node: 'fs', text: '7 tx / 10 min', tone: 'warn' }] },
              { title: 'Rules then model', text: 'No hard rule fires, so the model scores the order using ~200 features.', focus: ['risk', 'ml'], flows: [{ from: 'risk', to: 'ml', label: 'features' }], badges: [{ node: 'ml', text: 'p(fraud) = 0.62', tone: 'warn' }] },
              { title: 'Decide by threshold', text: 'Below 0.2 → allow. Above 0.9 → block. In between → step-up with OTP or hold for review. This one goes to review.', focus: ['risk', 'rev'], flows: [{ from: 'risk', to: 'rev', label: 'hold' }], badges: [{ node: 'risk', text: 'REVIEW', tone: 'warn' }] },
              { title: 'Feedback loop', text: 'An analyst confirms fraud. That label (and later chargebacks) retrains the model, and the counters update so the next attempt is blocked instantly.', focus: ['rev', 'ml', 'fs'], flows: [{ from: 'rev', to: 'ml', label: 'label: fraud' }], badges: [{ node: 'risk', text: 'next: BLOCK', tone: 'bad' }] },
            ],
          },
        },
        { type: 'p', text: '**Real-time content / abuse masking** keeps slurs, spam, phone numbers or personal data out of chat, comments and live streams *before* other users see them. Fast, cheap checks run inline (word lists with normalisation for tricks like `h4te`, regexes for phone numbers and emails, a Bloom filter or Aho-Corasick automaton for thousands of banned terms) and **mask** matches (`****`) rather than block the whole message. Slower ML classifiers (toxicity, spam, nudity for images) run asynchronously and can hide content after the fact, plus user reports feed a human review queue. Shadow-banning (the spammer sees their own message, nobody else does) reduces the incentive to probe the filter.' },
        { type: 'code', lang: 'python', title: 'inline masking: normalise, then match', code: `
import re
LEET = str.maketrans("4301!$", "aeoiis")
BANNED = {"idiot", "scam"}
PHONE = re.compile(r"\\b\\d{10}\\b")

def mask(msg: str) -> str:
    words = []
    for w in msg.split():
        norm = w.lower().translate(LEET)          # "1d10t" -> "idiot"
        words.append("*" * len(w) if norm in BANNED else w)
    return PHONE.sub("[hidden]", " ".join(words)) # hide phone numbers

mask("call 9876543210 you 1d10t")   # 'call [hidden] you *****'` },
        { type: 'callout', tone: 'tip', text: 'Every quality system needs a **feedback loop** and an **appeal path**. Measure false positives as carefully as misses: blocking good customers costs real money too.' },
      ],
    },
    {
      title: 'Crawling & dedup',
      subtopics: ['URL frontier & politeness', 'Duplicate URL / content detection at scale (bloom filters, SimHash)'],
      blocks: [
        { type: 'p', text: 'A web crawler is a loop: take a URL, download the page, extract links, add new links to the to-do list, repeat, billions of times. The to-do list is the **URL frontier**, and it does two jobs. **Priority**: important or frequently-changing pages (news homepages) are fetched before obscure ones. **Politeness**: never hammer one website; respect `robots.txt`, keep at most one connection per host, and wait between requests. The classic design uses *front queues* by priority and *back queues* per host, so a fetcher can only take from a host whose timer has expired.' },
        {
          type: 'iso',
          scene: {
            title: 'Crawler loop: frontier, politeness, dedup',
            nodes: [
              { id: 'fr', kind: 'queue', x: 0, y: 2, label: 'URL frontier', sub: 'priority queues', color: 'purple', desc: 'All URLs waiting to be crawled, ordered by priority (PageRank-ish importance, change frequency).' },
              { id: 'h1', kind: 'queue', x: 2.4, y: 0.6, label: 'Host queue', sub: 'news.com', desc: 'Back queue holding only URLs for one host, so fetches to that host can be spaced out.' },
              { id: 'h2', kind: 'queue', x: 2.6, y: 3.6, label: 'Host queue', sub: 'wiki.org', desc: 'Another host’s back queue with its own politeness timer.' },
              { id: 'fe', kind: 'server', x: 5.4, y: 1.4, label: 'Fetchers', sub: '1 req/s/host', color: 'blue', desc: 'Download pages. Check `robots.txt` (cached per host), obey crawl-delay, use a DNS cache.' },
              { id: 'web', kind: 'cloud', x: 7.8, y: 0.2, label: 'The web', desc: 'Billions of pages on millions of hosts, many slow, some hostile (infinite calendars, spider traps).' },
              { id: 'pa', kind: 'server', x: 8.4, y: 2.4, label: 'Parser', sub: 'extract links', desc: 'Parses HTML, normalises links (lowercase host, strip `#fragment`, sort query params) and computes a content fingerprint.' },
              { id: 'bf', kind: 'box', x: 5.4, y: 5.4, label: 'Seen URLs', sub: 'Bloom filter', color: 'teal', desc: 'Bit array answering “have we seen this URL?” in ~10 bits per URL. No false negatives, rare false positives.' },
              { id: 'st', kind: 'bucket', x: 10.4, y: 1.6, label: 'Page store', sub: '+ SimHash', desc: 'Stored pages plus a 64-bit SimHash per page for near-duplicate detection.' },
            ],
            edges: [{ from: 'fr', to: 'h1' }, { from: 'fr', to: 'h2' }, { from: 'h1', to: 'fe' }, { from: 'h2', to: 'fe' }, { from: 'fe', to: 'web' }, { from: 'web', to: 'pa', dashed: true }, { from: 'pa', to: 'bf' }, { from: 'bf', to: 'fr', dashed: true }, { from: 'pa', to: 'st' }],
            steps: [
              { title: 'Prioritise and split by host', text: 'The frontier hands out high-priority URLs, sorted into one back queue per host.', focus: ['fr', 'h1', 'h2'], flows: [{ from: 'fr', to: 'h1', label: 'news.com/a' }, { from: 'fr', to: 'h2', label: 'wiki.org/b' }] },
              { title: 'Politeness', text: 'A fetcher may take from a host queue only after that host’s delay has passed, and only for paths `robots.txt` allows. Many hosts are crawled in parallel; each one gently.', focus: ['h1', 'h2', 'fe'], flows: [{ from: 'h2', to: 'fe', label: 'next URL' }], badges: [{ node: 'h1', text: 'wait 1 s', tone: 'warn' }, { node: 'h2', text: 'ready', tone: 'good' }] },
              { title: 'Fetch and parse', text: 'The page is downloaded and parsed; links are extracted and normalised so trivial variants collapse into one URL.', focus: ['fe', 'web', 'pa'], flows: [{ from: 'fe', to: 'web', label: 'GET' }, { from: 'web', to: 'pa', label: 'HTML' }] },
              { title: 'Have we seen this URL?', text: 'Each link is checked against a Bloom filter of billions of URLs held in a few GB of RAM. “Definitely not seen” → new. “Maybe seen” → skip (a rare miss is acceptable).', focus: ['pa', 'bf'], flows: [{ from: 'pa', to: 'bf', label: '42 links' }], badges: [{ node: 'bf', text: '39 seen · 3 new', tone: 'info' }] },
              { title: 'New URLs loop back', text: 'Only genuinely new URLs enter the frontier, so the crawler does not revisit the same pages endlessly.', focus: ['bf', 'fr'], flows: [{ from: 'bf', to: 'fr', label: '3 new URLs' }] },
              { title: 'Near-duplicate content', text: 'Different URLs often serve almost the same page (print versions, tracking params). SimHash fingerprints that differ in only a few bits flag a near-duplicate, which is not stored again.', focus: ['pa', 'st'], flows: [{ from: 'pa', to: 'st', label: 'simhash' }], badges: [{ node: 'st', text: '3 bits from #8812 → dup', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Duplicate URL / content detection at scale (bloom filters, SimHash).** There are two kinds of duplicate. **Duplicate URLs**: storing every seen URL in a hash set would need hundreds of GB; a **Bloom filter** (a bit array plus k hash functions) answers “seen before?” using about 10 bits per URL with ~1% false positives and *no* false negatives. **Duplicate content**: exact duplicates are caught by hashing the page body (MD5/SHA). **Near-duplicates** (same article, different ads or timestamps) need **SimHash**: a fingerprint where similar documents produce fingerprints differing in only a few bits, so “Hamming distance ≤ 3” means near-duplicate.' },
        { type: 'code', lang: 'python', title: 'a Bloom filter in 10 lines', code: `
import mmh3
class Bloom:
    def __init__(self, m_bits=10_000_000, k=7):
        self.m, self.k, self.bits = m_bits, k, bytearray(m_bits // 8)
    def _pos(self, s):
        return [mmh3.hash(s, i) % self.m for i in range(self.k)]
    def add(self, s):
        for p in self._pos(s): self.bits[p // 8] |= 1 << (p % 8)
    def might_contain(self, s):          # False = definitely new, True = probably seen
        return all(self.bits[p // 8] >> (p % 8) & 1 for p in self._pos(s))` },
        { type: 'callout', tone: 'warn', text: 'Crawler traps (infinite calendars, session IDs in URLs, auto-generated pages) can swallow a crawler. Cap URLs per host, cap path depth, and normalise aggressively.' },
      ],
    },
    {
      title: 'Collaboration',
      optional: true,
      subtopics: ['Operational Transform (OT)', 'CRDTs'],
      blocks: [
        { type: 'p', text: 'Google Docs, Figma and Notion let many people edit the same thing at once. Locking (“Bob is editing, wait”) feels terrible, so every client applies its own edits immediately and syncs later. The challenge: two people edit concurrently based on the same old version, and everyone must still end up with **the same document** that preserves both intents. There are two families of solutions.' },
        { type: 'p', text: '**Operational Transform (OT)** sends *operations* (“insert X at position 0”, “delete position 2”) to a central server that orders them. When an operation arrives that was made against an older version, the server **transforms** it against the operations that happened in between, adjusting positions so it still means what the user intended. Google Docs uses OT. It needs a central server and the transform rules are notoriously tricky to get right.' },
        {
          type: 'iso',
          scene: {
            title: 'OT: two concurrent edits to “cat”',
            nodes: [
              { id: 'a', kind: 'browser', x: 0, y: 0.6, label: 'Alice', sub: 'sees “cat”', desc: 'Alice’s editor. Applies her own edits instantly, then sends them to the server.' },
              { id: 'b', kind: 'browser', x: 0, y: 4, label: 'Bob', sub: 'sees “cat”', desc: 'Bob’s editor, also at version 7.' },
              { id: 's', kind: 'server', x: 3.4, y: 2.0, label: 'Doc server', sub: 'orders ops', color: 'purple', desc: 'Single authority per document. Assigns a version number to each operation and transforms late ones.' },
              { id: 'log', kind: 'db', x: 6.4, y: 2.0, label: 'Op log', sub: 'v7, v8, v9…', desc: 'Ordered history of operations. The document is the result of replaying it; snapshots speed up loading.' },
            ],
            edges: [{ from: 'a', to: 's' }, { from: 'b', to: 's' }, { from: 's', to: 'log' }],
            steps: [
              { title: 'Same starting point', text: 'Both users see “cat” at version 7.', badges: [{ node: 'a', text: 'v7 “cat”', tone: 'info' }, { node: 'b', text: 'v7 “cat”', tone: 'info' }] },
              { title: 'Concurrent edits', text: 'Alice inserts “X” at position 0 (“Xcat”). At the same moment Bob deletes the “t” at position 2 (“ca”). Both apply locally and send.', focus: ['a', 'b', 's'], flows: [{ from: 'a', to: 's', label: 'ins(0,"X")@v7' }, { from: 'b', to: 's', label: 'del(2)@v7' }] },
              { title: 'Server orders Alice first', text: 'Alice’s op arrives first and becomes v8. The document is now “Xcat”.', focus: ['s', 'log'], flows: [{ from: 's', to: 'log', label: 'v8' }], badges: [{ node: 's', text: '“Xcat”', tone: 'info' }] },
              { title: 'Transform Bob’s op', text: 'Bob’s `del(2)` was made against v7. Since Alice inserted before position 2, the server shifts it to `del(3)`, which still deletes the “t”.', focus: ['s'], badges: [{ node: 's', text: 'del(2) → del(3)', tone: 'warn' }] },
              { title: 'Everyone converges', text: 'Transformed ops are broadcast. Alice applies `del(3)`, Bob applies `ins(0,"X")`: both now see “Xca”, with both intents preserved.', focus: ['s', 'a', 'b'], flows: [{ from: 's', to: 'a', label: 'del(3)' }, { from: 's', to: 'b', label: 'ins(0,"X")' }], badges: [{ node: 'a', text: '“Xca”', tone: 'good' }, { node: 'b', text: '“Xca”', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**CRDTs** (Conflict-free Replicated Data Types) take a different approach: design the data structure so that merging is always safe, in any order, without a central referee. For text, every character gets a **unique, ordered ID** (e.g. based on the author and a counter) instead of a position number, so “insert after character a1” never needs transforming. Any two replicas that have received the same set of operations show the same result. This allows offline editing and peer-to-peer sync. Libraries such as **Yjs** and **Automerge** implement them; Figma uses CRDT-inspired ideas.' },
        {
          type: 'compare',
          items: [
            { title: 'OT', points: ['Ops reference positions, server transforms them', 'Needs a central ordering server', 'Small metadata, mature (Google Docs)', 'Complex transform functions, hard to prove correct'] },
            { title: 'CRDT', points: ['Elements have unique IDs, merges commute', 'Works peer-to-peer and offline', 'More metadata per character (tombstones for deletes)', 'Easier to reason about convergence'] },
          ],
        },
        { type: 'code', lang: 'python', title: 'the simplest CRDT: a grow-only counter', code: `
# each replica only increments its OWN slot; merge = element-wise max
class GCounter:
    def __init__(self, me): self.me, self.c = me, {}
    def inc(self):          self.c[self.me] = self.c.get(self.me, 0) + 1
    def value(self):        return sum(self.c.values())
    def merge(self, other):
        for k, v in other.c.items():
            self.c[k] = max(self.c.get(k, 0), v)   # order of merges never matters` },
      ],
    },
    {
      title: 'Scheduling',
      subtopics: ['Distributed cron / task scheduler', 'Delayed queues'],
      blocks: [
        { type: 'p', text: '**Distributed cron / task scheduler.** A cron entry on one server is a single point of failure, and running the same crontab on two servers runs every job twice. A distributed scheduler stores jobs (with their next run time) in a durable database, runs **several scheduler instances** that each poll for due jobs, makes sure **exactly one** instance claims each due job (row lock, `SKIP LOCKED`, or a leader election), pushes the claimed job onto a work queue, and lets a pool of workers execute it. Because any step can crash, jobs must be **idempotent** and retried with a run ID.' },
        {
          type: 'iso',
          scene: {
            title: 'A distributed scheduler that survives crashes',
            nodes: [
              { id: 'api', kind: 'server', x: 0, y: 2, label: 'Scheduler API', desc: 'Clients create jobs: “send report every Monday 09:00” or “charge subscription on the 1st”.' },
              { id: 'db', kind: 'db', x: 2.6, y: 2, label: 'Jobs table', sub: 'index: next_run_at', desc: 'Durable list of jobs with cron expression, next_run_at, status. Survives any process crash.' },
              { id: 's1', kind: 'cpu', x: 5.2, y: 0.4, label: 'Scheduler 1', desc: 'Polls every second for due jobs and claims a batch.' },
              { id: 's2', kind: 'cpu', x: 5.2, y: 3.6, label: 'Scheduler 2', desc: 'Same code, running in another zone. Claims different rows thanks to `SKIP LOCKED`.' },
              { id: 'q', kind: 'queue', x: 7.8, y: 2, label: 'Task queue', sub: 'visibility timeout', desc: 'Holds claimed runs. A message taken by a worker becomes invisible; if not acknowledged in time, it reappears.' },
              { id: 'w', kind: 'container', x: 10, y: 2, label: 'Workers', desc: 'Execute the job code. Must be idempotent because a run can be delivered more than once.' },
            ],
            edges: [{ from: 'api', to: 'db' }, { from: 's1', to: 'db' }, { from: 's2', to: 'db' }, { from: 's1', to: 'q' }, { from: 's2', to: 'q' }, { from: 'q', to: 'w' }],
            steps: [
              { title: 'Register a job', text: 'A job is stored with its cron expression and the computed `next_run_at`.', focus: ['api', 'db'], flows: [{ from: 'api', to: 'db', label: 'INSERT cron=0 9 * * 1' }] },
              { title: 'Poll and claim', text: 'Both schedulers poll for due jobs. Row locks with `SKIP LOCKED` mean each due row is claimed by exactly one of them.', focus: ['s1', 's2', 'db'], flows: [{ from: 's1', to: 'db', label: 'claim due' }, { from: 's2', to: 'db', label: 'claim due' }], badges: [{ node: 's1', text: 'jobs 1–50', tone: 'info' }, { node: 's2', text: 'jobs 51–90', tone: 'info' }] },
              { title: 'Enqueue and advance', text: 'In the same transaction the scheduler enqueues a run (with a run ID) and moves `next_run_at` to next Monday.', focus: ['s1', 'q', 'db'], flows: [{ from: 's1', to: 'q', label: 'run #881' }] },
              { title: 'Workers execute', text: 'A worker takes the run, does the work and acknowledges. Adding workers scales throughput.', focus: ['q', 'w'], flows: [{ from: 'q', to: 'w', label: 'run #881' }], badges: [{ node: 'w', text: 'ACK', tone: 'good' }] },
              { title: 'A scheduler dies', text: 'Scheduler 1 crashes. Its locks are released, and Scheduler 2 simply claims those rows on its next poll. No job is missed.', focus: ['s1', 's2', 'db'], down: ['s1'], flows: [{ from: 's2', to: 'db', label: 'claims all' }], badges: [{ node: 's2', text: 'covering', tone: 'good' }] },
              { title: 'A worker dies mid-run', text: 'No ACK arrives within the visibility timeout, so the run reappears and another worker retries it. The run ID lets the job skip work already done.', focus: ['q', 'w'], down: ['w'], badges: [{ node: 'q', text: 'redeliver #881', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'sql', title: 'claim due jobs without double-running', code: `
-- run by every scheduler instance every second
WITH due AS (
  SELECT id FROM jobs
  WHERE next_run_at <= now() AND status = 'active'
  ORDER BY next_run_at
  LIMIT 50
  FOR UPDATE SKIP LOCKED          -- rows locked by another scheduler are skipped
)
UPDATE jobs SET next_run_at = next_cron_time(cron)   -- your helper
FROM due WHERE jobs.id = due.id
RETURNING jobs.id;                -- enqueue these, in the same transaction` },
        { type: 'p', text: '**Delayed queues** handle “do this once, later”: cancel an unpaid order after 15 minutes, send a reminder in 24 hours, retry a webhook in 5 minutes. Options: a queue with built-in delay (SQS `DelaySeconds` up to 15 min, RabbitMQ delayed-message plugin), a **Redis sorted set** where the score is the due timestamp and a poller moves due items to a work queue, or **timer wheels** inside the process for very short delays. For long delays (days), store the task in a database and let the scheduler above pick it up.' },
        { type: 'code', lang: 'python', title: 'a delayed queue on a Redis sorted set', code: `
import time, json

def schedule(task, delay_s):
    redis.zadd("delayed", {json.dumps(task): time.time() + delay_s})   # score = due time

def poll():                                  # run in a loop by a small poller
    now = time.time()
    for raw in redis.zrangebyscore("delayed", 0, now, start=0, num=100):
        if redis.zrem("delayed", raw):       # only the poller that removes it wins
            redis.lpush("work", raw)         # hand off to normal workers

schedule({"type": "cancel_unpaid", "order": 42}, delay_s=15 * 60)` },
        { type: 'callout', tone: 'key', text: 'Schedulers deliver **at least once**. Give every run an ID and make the job idempotent (“cancel order 42 if still unpaid”), and duplicates become harmless.' },
      ],
    },
    {
      title: 'Payments & fintech',
      subtopics: ['Payment system flow & ecosystem', 'Idempotency / avoiding double payment', 'Double-entry ledger', 'Reconciliation', 'Hotspot accounts', 'Card networks (Visa), ACH, SWIFT, UPI', 'QR / scan-to-pay', 'Foreign exchange payments'],
      blocks: [
        { type: 'p', text: '**Payment system flow & ecosystem.** When you tap “Pay” on a shop’s site, many parties are involved. The **merchant** (the shop) uses a **payment service provider (PSP)** such as Stripe, Adyen or Razorpay. The PSP talks to an **acquiring bank** (the merchant’s bank), which sends the request through a **card network** (Visa, Mastercard, RuPay) to the **issuing bank** (the customer’s bank) which approves or declines. That is **authorisation** (seconds). Money actually moves later in **clearing and settlement** (usually next day), when banks exchange batch files and the PSP pays the merchant minus fees.' },
        {
          type: 'iso',
          scene: {
            title: 'A card payment with idempotency, a ledger and reconciliation',
            caption: 'Most payment bugs are double charges or missing money; each box here prevents one of them.',
            nodes: [
              { id: 'u', kind: 'phone', x: 0, y: 2, label: 'Buyer', desc: 'Taps Pay. Might tap twice, or the app might retry after a timeout.' },
              { id: 'ps', kind: 'server', x: 2.4, y: 2, label: 'Payment svc', color: 'green', desc: 'Your service. Creates a payment record, calls the PSP, writes the ledger.' },
              { id: 'ik', kind: 'lock', x: 2.4, y: 4.6, label: 'Idempotency', sub: 'key → result', desc: 'Table of idempotency keys with status and the stored response. A unique constraint guarantees one payment per key.' },
              { id: 'psp', kind: 'tool', x: 4.8, y: 0.2, label: 'PSP', sub: 'Stripe / Adyen', desc: 'Payment service provider. Handles card data (PCI), talks to banks and networks.' },
              { id: 'net', kind: 'cloud', x: 7.4, y: 0.2, label: 'Card network', sub: 'Visa → issuer', desc: 'Routes the authorisation request to the customer’s issuing bank, which checks funds and fraud.' },
              { id: 'led', kind: 'db', x: 5.2, y: 3.4, label: 'Ledger', sub: 'double-entry', color: 'indigo', desc: 'Append-only table of entries. Every transaction has debits and credits that sum to zero.' },
              { id: 'rec', kind: 'pipeline', x: 7.8, y: 3.4, label: 'Reconciliation', sub: 'nightly', color: 'orange', desc: 'Compares the ledger with the PSP’s and bank’s settlement reports, line by line.' },
              { id: 'set', kind: 'doc', x: 10, y: 1.4, label: 'Settlement file', sub: 'from PSP / bank', desc: 'The PSP’s report of what actually settled: amounts, fees, refunds, chargebacks.' },
            ],
            edges: [{ from: 'u', to: 'ps' }, { from: 'ps', to: 'ik' }, { from: 'ps', to: 'psp' }, { from: 'psp', to: 'net' }, { from: 'ps', to: 'led' }, { from: 'led', to: 'rec' }, { from: 'set', to: 'rec' }],
            steps: [
              { title: 'Pay with an idempotency key', text: 'The app generates a unique key per checkout attempt and sends it with the request. The service inserts the key as `PENDING` (unique constraint).', focus: ['u', 'ps', 'ik'], flows: [{ from: 'u', to: 'ps', label: 'pay · key=abc' }, { from: 'ps', to: 'ik', label: 'INSERT abc' }], badges: [{ node: 'ik', text: 'abc: PENDING', tone: 'info' }] },
              { title: 'Authorise through the network', text: 'The service calls the PSP, passing the same key. The PSP routes it via the card network to the issuing bank, which approves.', focus: ['ps', 'psp', 'net'], flows: [{ from: 'ps', to: 'psp', label: 'charge ₹500' }, { from: 'psp', to: 'net', label: 'auth' }], badges: [{ node: 'net', text: 'approved', tone: 'good' }] },
              { title: 'Timeout and retry: no double charge', text: 'The response is slow, the app times out and retries with key `abc`. The service finds the key and returns the original result instead of charging again.', focus: ['u', 'ps', 'ik'], flows: [{ from: 'u', to: 'ps', label: 'retry · key=abc', color: 'orange' }, { from: 'ik', to: 'ps', label: 'stored result' }], badges: [{ node: 'ps', text: 'charged once', tone: 'good' }] },
              { title: 'Write the ledger', text: 'One transaction, two entries: debit “customer receivable” ₹500, credit “merchant payable” ₹500. Entries are only ever appended; a refund is a new pair of entries.', focus: ['ps', 'led'], flows: [{ from: 'ps', to: 'led', label: 'DR 500 / CR 500' }], badges: [{ node: 'led', text: 'Σ = 0', tone: 'good' }] },
              { title: 'Reconcile with the outside world', text: 'Each night the PSP’s settlement file is matched against the ledger by payment ID and amount.', focus: ['set', 'rec', 'led'], flows: [{ from: 'set', to: 'rec', label: 'settled rows' }, { from: 'led', to: 'rec', label: 'our rows' }] },
              { title: 'Mismatch caught', text: 'One payment shows as captured in our ledger but missing from the PSP file (a lost webhook). It is flagged for a fix before money goes missing silently.', focus: ['rec'], badges: [{ node: 'rec', text: '1 mismatch', tone: 'bad' }] },
            ],
          },
        },
        { type: 'p', text: '**Idempotency / avoiding double payment.** Networks fail *after* the money moved but *before* you got the answer, so clients must retry, and retries must not charge twice. An **idempotency key** is a unique ID for “this one intended payment”, generated by the client and sent on every retry. The server stores key → result with a unique constraint; the first request does the work, later ones return the saved result. Pass the same key to the PSP (Stripe supports `Idempotency-Key`) so the protection extends end to end.' },
        { type: 'code', lang: 'python', title: 'idempotent payment endpoint', code: `
def pay(idem_key, amount, card):
    try:
        db.execute("INSERT INTO idem(key, status) VALUES (%s, 'PENDING')", idem_key)
    except UniqueViolation:                       # we have seen this key before
        row = db.one("SELECT status, response FROM idem WHERE key=%s", idem_key)
        if row.status == "DONE":
            return row.response                   # same answer, no second charge
        raise Conflict("payment in progress, retry later")

    resp = psp.charge(amount, card, idempotency_key=idem_key)   # PSP dedupes too
    db.execute("UPDATE idem SET status='DONE', response=%s WHERE key=%s", resp, idem_key)
    return resp` },
        { type: 'p', text: '**Double-entry ledger.** Never store a balance as a single number you overwrite. Instead record **entries**: every transaction debits one or more accounts and credits others by the same total, so the sum over all entries is always zero. Balances are derived by summing entries (and cached). Benefits: money can never appear or vanish without a matching entry, history is complete for audits, and bugs show up as books that do not balance.' },
        {
          type: 'table',
          head: ['txn', 'account', 'debit', 'credit'],
          rows: [
            ['t1 (pay)', 'customer_receivable', '500', ''],
            ['t1 (pay)', 'merchant_payable', '', '500'],
            ['t2 (fee)', 'merchant_payable', '15', ''],
            ['t2 (fee)', 'platform_revenue', '', '15'],
            ['', '**total**', '**515**', '**515**'],
          ],
        },
        { type: 'p', text: '**Reconciliation** is checking that your records agree with everyone else’s: your ledger vs the PSP’s settlement report vs the bank statement. It runs daily as a batch job matching rows by reference ID and amount, and classifies differences (missing on their side, missing on ours, amount mismatch, timing difference that will resolve tomorrow). It is how you catch lost webhooks, bugs, and fraud. In fintech, an unreconciled system is not considered correct, no matter how good the code looks.' },
        { type: 'p', text: '**Hotspot accounts.** Some accounts take part in a huge share of transactions: the platform’s fee account, a popular merchant during a sale. If every payment locks and updates that one balance row, they all queue behind the lock. Fixes: don’t update a balance at all on the hot path (append entries, compute balance asynchronously); **split** the account into N sub-accounts and pick one at random, summing them for reporting; or **batch** credits to it every second.' },
        {
          type: 'table',
          head: ['Rail', 'What it is', 'Speed', 'Typical use'],
          rows: [
            ['Card networks (Visa, Mastercard, RuPay)', 'Four-party network between issuer and acquirer banks', 'Authorise in seconds, settle T+1/T+2', 'Online and in-store card payments, global'],
            ['ACH', 'US batch bank-to-bank transfer network', '1–3 days (same-day option)', 'Payroll, bills, subscriptions in the US'],
            ['SWIFT', 'Messaging network between banks worldwide (the money moves through correspondent banks)', 'Hours to days', 'International wire transfers'],
            ['UPI', 'India’s real-time bank-to-bank system via virtual IDs like `name@bank`', 'Seconds, 24×7', 'P2P and merchant payments in India, QR codes'],
          ],
        },
        { type: 'p', text: '**QR / scan-to-pay.** A QR code just encodes payment instructions. A **static QR** (printed at a tea stall) holds the merchant’s ID, e.g. `upi://pay?pa=shop@bank&pn=Shop`; the customer types the amount. A **dynamic QR** is generated per order and includes the amount and an order reference, so the payment can be matched to the order automatically. The customer’s app does the payment through its rail (UPI, Alipay, PayNow), and the merchant learns about it via a webhook or callback, which must be verified and processed idempotently.' },
        { type: 'p', text: '**Foreign exchange payments.** Paying across currencies adds a **conversion** step: the system fetches an FX rate, **locks a quote** for a short time (say, 60 s) so the customer sees a fixed price, and records both currency amounts in the ledger (each currency is its own set of accounts; never add rupees to dollars). The provider earns a spread on the rate. Settlement often happens in a different currency and on a different day, so reconciliation must handle rate differences, and amounts are stored as integers in minor units (paise, cents) to avoid floating-point errors.' },
        { type: 'callout', tone: 'warn', text: 'Never use floats for money (`0.1 + 0.2 != 0.3`). Store integer minor units plus a currency code, e.g. `{amount: 50000, currency: "INR"}` for ₹500.' },
      ],
    },
    {
      title: 'Video & media',
      subtopics: ['Transcoding pipelines', 'Adaptive bitrate streaming (HLS/DASH)', 'Live streaming (RTMP ingest → transcode → CDN)', 'Chunked upload'],
      blocks: [
        { type: 'p', text: '**Chunked upload.** A 2 GB video over a phone connection will fail halfway at least once. So the client splits it into parts (5–100 MB), uploads each part separately (in parallel), retries only failed parts, and finally asks the server to stitch them. Object stores support this natively (S3 multipart upload). The app server only hands out **pre-signed URLs**, so bytes go straight from the phone to storage without passing through your servers.' },
        { type: 'p', text: '**Transcoding pipelines.** Raw uploads come in every format, resolution and bitrate. Transcoding converts each video into a standard **bitrate ladder** (1080p, 720p, 480p, 240p, in modern codecs like H.264/H.265/AV1) plus thumbnails and captions. It is CPU/GPU heavy, so the video is cut into short segments that are encoded **in parallel** across many workers, orchestrated as a DAG (split → encode each rendition → package → publish), with retries per segment.' },
        {
          type: 'iso',
          scene: {
            title: 'Upload → transcode → HLS on a CDN → adaptive playback',
            nodes: [
              { id: 'cr', kind: 'phone', x: 0, y: 1, label: 'Creator', desc: 'Uploads a 2 GB video from a phone on a shaky connection.' },
              { id: 'up', kind: 'gateway', x: 2.4, y: 1, label: 'Upload svc', sub: 'pre-signed URLs', desc: 'Starts a multipart upload and returns one pre-signed URL per part. Never touches the bytes itself.' },
              { id: 'raw', kind: 'bucket', x: 4.8, y: 1, label: 'Raw bucket', sub: 'S3 multipart', desc: 'Receives the parts directly and assembles the original file.' },
              { id: 'dag', kind: 'pipeline', x: 4.8, y: 3.8, label: 'Transcode DAG', sub: 'split → encode', color: 'orange', desc: 'Workflow: split into segments, encode each segment into every rendition in parallel, package, publish.' },
              { id: 'enc', kind: 'gpu', x: 7.4, y: 1, label: 'Encoders', sub: '1080/720/480/240', color: 'purple', desc: 'Pool of CPU/GPU workers, autoscaled on queue depth. Each encodes one segment at one resolution.' },
              { id: 'out', kind: 'bucket', x: 7.4, y: 3.8, label: 'HLS output', sub: '.m3u8 + segments', desc: 'A master playlist listing renditions, a playlist per rendition, and thousands of 4-second segment files.' },
              { id: 'cdn', kind: 'cdn', x: 7.4, y: 6.6, label: 'CDN', desc: 'Caches segments near viewers. Popular videos are served almost entirely from the edge.' },
              { id: 'v', kind: 'phone', x: 4.6, y: 6.6, label: 'Viewer', sub: 'ABR player', desc: 'Measures its own download speed and picks the best rendition for each next segment.' },
            ],
            edges: [{ from: 'cr', to: 'up' }, { from: 'cr', to: 'raw', dashed: true }, { from: 'raw', to: 'dag' }, { from: 'dag', to: 'enc' }, { from: 'enc', to: 'out' }, { from: 'out', to: 'cdn' }, { from: 'v', to: 'cdn' }],
            steps: [
              { title: 'Chunked, resumable upload', text: 'The phone gets pre-signed URLs and uploads 10 MB parts straight to storage, several in parallel. A failed part is retried alone.', focus: ['cr', 'up', 'raw'], flows: [{ from: 'cr', to: 'up', label: 'start upload' }, { from: 'cr', to: 'raw', label: 'part 1..200' }], badges: [{ node: 'raw', text: 'part 37 retried', tone: 'warn' }] },
              { title: 'Kick off the pipeline', text: 'When the last part lands, a “video uploaded” event starts the transcode workflow.', focus: ['raw', 'dag'], flows: [{ from: 'raw', to: 'dag', label: 'uploaded' }] },
              { title: 'Encode in parallel', text: 'The video is split into 4-second segments; each segment × each resolution is an independent task, so a 1-hour video finishes in minutes on many workers.', focus: ['dag', 'enc'], flows: [{ from: 'dag', to: 'enc', label: '900 seg × 4' }], badges: [{ node: 'enc', text: '3,600 tasks', tone: 'info' }] },
              { title: 'Package as HLS', text: 'Encoded segments plus playlists are written to the output bucket. The master playlist lists all renditions and their bitrates.', focus: ['enc', 'out'], flows: [{ from: 'enc', to: 'out', label: 'segments' }], badges: [{ node: 'out', text: 'master.m3u8', tone: 'good' }] },
              { title: 'Play from the edge', text: 'The viewer fetches the master playlist and segments from the nearest CDN node; on a miss the CDN pulls from the bucket once.', focus: ['v', 'cdn', 'out'], flows: [{ from: 'v', to: 'cdn', label: 'GET 720p/seg12.ts' }, { from: 'out', to: 'cdn', label: 'fill' }], badges: [{ node: 'cdn', text: 'HIT 98%', tone: 'good' }] },
              { title: 'Adaptive bitrate', text: 'The viewer’s train enters a tunnel and bandwidth drops. The player switches to the 480p playlist for the next segment instead of buffering.', focus: ['v', 'cdn'], flows: [{ from: 'v', to: 'cdn', label: 'GET 480p/seg13.ts', color: 'orange' }], badges: [{ node: 'v', text: '720p → 480p', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Adaptive bitrate streaming (HLS/DASH).** Instead of one big file, the video is served as many small segments (2–6 s) in several qualities, listed in a **manifest** (`.m3u8` for Apple’s HLS, `.mpd` for MPEG-DASH). The player downloads the manifest, then picks a quality for **each next segment** based on measured bandwidth and buffer size. Because segments are just ordinary files over HTTP, any CDN can cache them, which is why video scales so well.' },
        { type: 'code', lang: 'text', title: 'an HLS master playlist', code: `
#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080
1080p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720
720p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1200000,RESOLUTION=854x480
480p/index.m3u8
# the player measures bandwidth and switches playlists between segments` },
        { type: 'p', text: '**Live streaming (RTMP ingest → transcode → CDN).** The broadcaster’s software (OBS, a phone app) pushes a continuous stream over **RTMP** (or newer SRT / WebRTC) to an **ingest server** near them. A live transcoder encodes it into the bitrate ladder in real time and cuts it into short HLS/DASH segments, which are published to the CDN while the playlist keeps growing. Viewers are typically 5–30 s behind; **low-latency HLS** uses smaller parts to get to 2–5 s, and WebRTC is used when sub-second latency matters (auctions, calls). Unlike on-demand, you cannot reprocess later, so ingest and transcode need redundancy.' },
        { type: 'callout', tone: 'key', text: 'Video at scale = **upload directly to object storage**, **transcode in parallel segments**, **serve small HTTP segments through a CDN**, and let the **player** choose quality. Your servers handle metadata, not bytes.' },
      ],
    },
    {
      title: 'Product platforms',
      optional: true,
      subtopics: ['Experimentation / A/B testing platform', 'Internationalization (i18n)', 'Flash-sale inventory handling'],
      blocks: [
        { type: 'p', text: '**Experimentation / A/B testing platform.** To know whether a change helps, show it to a random subset (treatment) and compare with everyone else (control). The platform has three parts. **Assignment**: deterministically hash `user_id + experiment_id` into a bucket, so a user always sees the same variant without storing anything. **Exposure logging**: record when a user actually saw the variant. **Analysis**: join exposures with metric events and compute the difference and its statistical significance. Pitfalls: peeking at results early, running too many metrics (some will “win” by chance), and experiments interfering with each other.' },
        { type: 'code', lang: 'python', title: 'deterministic assignment', code: `
import hashlib

def variant(user_id: str, exp: str, split=(("control", 50), ("new_checkout", 50))):
    h = int(hashlib.md5(f"{exp}:{user_id}".encode()).hexdigest(), 16) % 100
    for name, pct in split:              # same user + experiment -> same bucket forever
        if h < pct: return name
        h -= pct

log_exposure(user, "checkout_v2", variant(user, "checkout_v2"))` },
        { type: 'p', text: '**Internationalization (i18n)** means building the product so it *can* be adapted to any language and region; **localization (l10n)** is doing the adapting. In practice: never hard-code user-facing text (use message keys and translation files), use ICU message format for plurals and gender (“1 item” vs “2 items” differ across languages), format dates, numbers and currency with locale-aware libraries, store times in UTC and convert at display, support right-to-left layouts, use UTF-8 everywhere, and leave room in the UI because German text is ~30% longer than English.' },
        { type: 'p', text: '**Flash-sale inventory handling.** 1,000 discounted phones, 1,000,000 people pressing Buy at 10:00:00. A plain `SELECT stock … UPDATE stock = stock - 1` on one database row either oversells (race condition) or melts under lock contention. The standard design keeps the **counter in Redis** and decrements it **atomically**, turns the winners into orders **asynchronously** through a queue at a pace the database can handle, rejects everyone else instantly, and returns stock when a reserved order is not paid in time.' },
        {
          type: 'iso',
          scene: {
            title: 'Flash sale: atomic decrement in Redis, orders via a queue',
            caption: 'The database only ever sees the 1,000 winners, at a steady pace.',
            nodes: [
              { id: 'u1', kind: 'user', x: 0, y: -0.2, label: 'Buyers', sub: '1M at 10:00', desc: 'A huge burst of users all pressing Buy in the same second.' },
              { id: 'u2', kind: 'user', x: 0, y: 3.2, label: 'Late buyers', desc: 'Arrive after stock runs out.' },
              { id: 'gw', kind: 'gateway', x: 2.6, y: 1.7, label: 'Gateway', sub: 'rate limit · queue', desc: 'Static page from CDN, per-user rate limit, bot checks, optional virtual waiting room that admits users gradually.' },
              { id: 'rd', kind: 'cache', x: 5.2, y: 1.7, label: 'Redis stock', sub: 'DECR stock:sku1', color: 'red', desc: 'Holds the stock counter. A Lua script checks and decrements atomically, so it can never go below zero.' },
              { id: 'q', kind: 'queue', x: 7.8, y: 1.7, label: 'Order queue', desc: 'Buffers winners so order creation happens at a steady rate the database can handle.' },
              { id: 'w', kind: 'server', x: 7.8, y: 4.4, label: 'Order workers', desc: 'Create orders and reservations in the database, idempotently by reservation ID.' },
              { id: 'db', kind: 'db', x: 10, y: 4.4, label: 'Orders DB', desc: 'Source of truth for orders and payments. Never sees the full million-user spike.' },
            ],
            edges: [{ from: 'u1', to: 'gw' }, { from: 'u2', to: 'gw' }, { from: 'gw', to: 'rd' }, { from: 'rd', to: 'q' }, { from: 'q', to: 'w' }, { from: 'w', to: 'db' }],
            steps: [
              { title: 'The spike', text: 'A million requests arrive in seconds for 1,000 units. The gateway serves the page from cache, blocks bots and rate-limits each user to one attempt.', focus: ['u1', 'gw'], flows: [{ from: 'u1', to: 'gw', label: 'BUY ×1M', speed: 0.8 }], badges: [{ node: 'gw', text: '1M req/s', tone: 'warn' }] },
              { title: 'Atomic decrement', text: 'Each attempt runs one Lua script in Redis: if stock > 0, decrement and return OK. Redis runs scripts one at a time, so there is no race and no oversell.', focus: ['gw', 'rd'], flows: [{ from: 'gw', to: 'rd', label: 'EVAL decr_if_pos' }], badges: [{ node: 'rd', text: 'stock 999', tone: 'good' }] },
              { title: 'Winners go to a queue', text: 'Successful users immediately see “Reserved, pay within 10 minutes”. Their order request is queued, not written synchronously.', focus: ['rd', 'q'], flows: [{ from: 'rd', to: 'q', label: 'reservation r123' }] },
              { title: 'Steady writes to the DB', text: 'Workers drain the queue at a pace the database can handle, creating orders idempotently by reservation ID.', focus: ['q', 'w', 'db'], flows: [{ from: 'q', to: 'w' }, { from: 'w', to: 'db', label: 'INSERT order' }], badges: [{ node: 'db', text: '500 writes/s', tone: 'good' }] },
              { title: 'Sold out, instantly', text: 'Stock hits zero. Every later request is rejected by Redis in under a millisecond; the database is never touched.', focus: ['u2', 'gw', 'rd'], flows: [{ from: 'u2', to: 'gw', label: 'BUY' }, { from: 'gw', to: 'rd', color: 'red' }], badges: [{ node: 'rd', text: 'SOLD OUT', tone: 'bad' }] },
              { title: 'Unpaid reservations return', text: 'A delayed job checks reservations after 10 minutes; unpaid ones are cancelled and the unit is returned with `INCR`, so a waiting buyer can get it.', focus: ['w', 'rd'], flows: [{ from: 'w', to: 'rd', label: 'INCR (expired)', color: 'green' }], badges: [{ node: 'rd', text: 'stock 1', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'lua', title: 'decrement only if stock remains (runs atomically in Redis)', code: `
-- KEYS[1] = "stock:sku1"
local left = tonumber(redis.call("GET", KEYS[1]) or "0")
if left <= 0 then
  return -1                     -- sold out, reject immediately
end
return redis.call("DECR", KEYS[1])   -- reserved; caller enqueues the order` },
        { type: 'callout', tone: 'sde', text: 'The flash-sale pattern (fast atomic counter in memory, async durable write, compensating release on timeout) also fits ticket booking, limited coupons and seat reservations.' },
      ],
    },
  ],
  sde: [
    'When a feature needs search, sync your DB to Elasticsearch/OpenSearch via events or CDC, keep the DB as source of truth, and make sure you can rebuild the index from scratch; never `LIKE \'%x%\'` a big table.',
    'For anything location-based, choose by data type: static places in PostGIS / ES geo queries; moving objects as latest-position-in-Redis with TTL plus a Kafka history stream.',
    'In feed, inbox or notification designs, state push vs pull explicitly, name the threshold for celebrity accounts, and use a separate queue per channel/provider so one outage does not block the rest.',
    'Every endpoint that moves money or creates something expensive should accept an **idempotency key**; every retry path (client, queue, scheduler) should be safe to run twice.',
    'Model money as integer minor units in a double-entry ledger; ask “how is this reconciled?” in any payment-related design review.',
    'Use the scheduler pattern (`FOR UPDATE SKIP LOCKED` or a Redis sorted set delayed queue) instead of a crontab on one box, and alert on jobs that did not run.',
    'For media, upload via pre-signed URLs straight to object storage and serve HLS through a CDN; your API should never proxy video bytes.',
    'For spiky limited-stock events, protect the database with an atomic Redis counter + queue, and load-test the sale path before the marketing email goes out.',
  ],
  project: 'Design \'find nearby restaurants\' with geohash and a cache layer.',
  tools: 'Elasticsearch, PostGIS, H3',
};

export default chapter;
