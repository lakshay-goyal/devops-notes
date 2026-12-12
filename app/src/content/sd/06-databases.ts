import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'databases',
  track: 'sd',
  order: 6,
  title: 'Databases & data modelling',
  why: 'Database choice is the most important design decision.',
  level: 'Intermediate',
  duration: '4 weeks',
  tldr:
    'Almost every system is “some code in front of a database”, and the database is the part that is hardest to change later. This chapter explains how to pick a database for an access pattern, how to shape data and indexes, what really happens inside a query and a transaction, and how databases are copied (**replication**) and split (**sharding**) to survive failures and grow. It ends with the storage engines underneath and how to change schemas without downtime.',
  analogy:
    'A database is a library. The schema is how shelves are organised, indexes are the card catalogue, transactions are the checkout desk rules, replicas are branch libraries with copies of popular books, and sharding is splitting the collection across buildings because one building is full.',
  topics: [
    {
      title: 'SQL vs NoSQL',
      subtopics: ['When to choose which', 'ACID (atomicity, consistency, isolation, durability in depth)', 'BASE', 'Choosing the right database (decision tree)'],
      blocks: [
        { type: 'p', text: '**SQL (relational) databases** store data in tables with a fixed schema, connect tables with foreign keys, and answer arbitrary questions with joins. **NoSQL** is an umbrella for everything else: key-value, document, wide-column, graph. NoSQL systems usually give up joins and some transactional guarantees in exchange for a flexible schema, simpler horizontal scaling, or a data model that fits one access pattern perfectly.' },
        {
          type: 'compare',
          items: [
            { title: 'Choose SQL when…', points: ['Data is relational (users, orders, payments that reference each other)', 'You need multi-row transactions and constraints', 'Questions are not all known up front (ad-hoc queries, reporting)', 'Scale fits one primary plus replicas (this covers most companies)'] },
            { title: 'Choose NoSQL when…', points: ['Access patterns are few and known (“get cart by user id”)', 'Massive write volume or data size needing easy sharding', 'Schema varies per record or changes very often', 'A special shape: graph traversals, full-text search, time-series'] },
          ],
        },
        { type: 'p', text: '**ACID** is the promise a transactional database makes about a group of operations (a transaction):' },
        {
          type: 'list',
          items: [
            '**Atomicity**: all or nothing. If a transfer debits Alice but crashes before crediting Bob, the debit is undone. Implemented with a log of changes that can be rolled back (undo) or replayed (redo).',
            '**Consistency**: every transaction moves the database from one valid state to another, respecting constraints (`CHECK balance >= 0`, foreign keys, unique keys). Partly the DB’s job, partly your app’s.',
            '**Isolation**: concurrent transactions do not see each other’s half-finished work. How strictly this holds is tunable via *isolation levels* (see Transactions & locking).',
            '**Durability**: once the DB says “committed”, the data survives a crash or power loss. Implemented by flushing the write-ahead log to disk (`fsync`) before acknowledging, and often by replicating to another machine.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'ACID in one bank transfer: crash halfway, recover cleanly',
            caption: 'Every change is written to the write-ahead log (WAL) before it is considered done.',
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 3.6, label: 'Bank API', desc: 'Runs `BEGIN; UPDATE … -30; UPDATE … +30; COMMIT;`' },
              { id: 'db', kind: 'cpu', x: 3, y: 3.6, label: 'Postgres', sub: 'engine', desc: 'The database engine. Applies changes to in-memory pages and records each one in the WAL.' },
              { id: 'a', kind: 'doc', x: 6.2, y: 1.4, label: 'Alice', sub: 'balance $100', desc: 'Row for Alice’s account.' },
              { id: 'b', kind: 'doc', x: 6.2, y: 5.8, label: 'Bob', sub: 'balance $50', desc: 'Row for Bob’s account.' },
              { id: 'wal', kind: 'disk', x: 3, y: 7, label: 'WAL', sub: 'append-only log', desc: 'Write-ahead log on disk. Records every change plus a COMMIT marker. Replayed after a crash.' },
            ],
            edges: [{ from: 'app', to: 'db' }, { from: 'db', to: 'a' }, { from: 'db', to: 'b' }, { from: 'db', to: 'wal' }],
            steps: [
              { title: 'BEGIN and debit', text: 'The API starts a transaction and subtracts $30 from Alice.', flows: [{ from: 'app', to: 'db', label: 'BEGIN' }, { from: 'db', to: 'a', label: '-30' }], badges: [{ node: 'a', text: '$70 (uncommitted)', tone: 'warn' }] },
              { title: 'Log first', text: 'Before the change counts, the engine appends a record “tx 17: Alice 100→70” to the WAL. Sequential appends are fast.', focus: ['db', 'wal'], flows: [{ from: 'db', to: 'wal', label: 'tx17 debit' }] },
              { title: 'Crash!', text: 'Power fails before Bob is credited. In memory, $30 has vanished from the world.', down: ['db'], badges: [{ node: 'b', text: 'still $50', tone: 'bad' }, { node: 'a', text: '$70?', tone: 'bad' }] },
              { title: 'Recovery = Atomicity', text: 'On restart the engine replays the WAL, sees tx 17 never wrote COMMIT, and undoes it. Alice is back to $100. All or nothing.', focus: ['db', 'wal', 'a'], flows: [{ from: 'wal', to: 'db', label: 'replay' }, { from: 'db', to: 'a', label: 'undo', color: 'green' }], badges: [{ node: 'a', text: '$100', tone: 'good' }] },
              { title: 'Retry and COMMIT = Durability', text: 'The retry debits and credits, then writes COMMIT and `fsync`s the WAL. Only then does the API get “OK”. A crash now cannot lose it.', flows: [{ from: 'db', to: 'a', label: '-30' }, { from: 'db', to: 'b', label: '+30' }, { from: 'db', to: 'wal', label: 'COMMIT', color: 'green' }], badges: [{ node: 'wal', text: 'fsync', tone: 'good' }, { node: 'a', text: '$70', tone: 'good' }, { node: 'b', text: '$80', tone: 'good' }] },
              { title: 'Consistency and Isolation', text: 'A `CHECK (balance >= 0)` constraint rejects overdrafts (consistency). Another session reading during the transfer sees either before or after, never “$30 missing” (isolation).', focus: ['a', 'b', 'db'], badges: [{ node: 'db', text: 'CHECK balance ≥ 0', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**BASE** describes the looser promise of many distributed NoSQL stores: **B**asically **A**vailable (always answers, even during partitions), **S**oft state (data may be changing in the background as replicas sync), **E**ventually consistent (if writes stop, all replicas converge). It is not “worse”: a shopping-cart or a like-counter is fine being a second stale, and in return it can accept writes in every region even when the network between them is broken.' },
        {
          type: 'list',
          ordered: true,
          items: [
            'Do you need multi-row transactions, joins, or ad-hoc queries? → **Postgres / MySQL**. Stop here unless a later rule clearly applies.',
            'Is it a simple lookup by key at huge scale with predictable latency? → **DynamoDB / Redis / Cassandra**.',
            'Heavy writes of time-stamped data (metrics, IoT)? → **Timescale / InfluxDB**.',
            'Analytics over billions of rows (sums, group-bys)? → **ClickHouse / BigQuery / Snowflake** (columnar).',
            'Full-text search, fuzzy matching, facets? → **Elasticsearch / OpenSearch**, fed from your main DB.',
            'Relationships are the data (friends-of-friends, fraud rings)? → **Neo4j** or another graph DB.',
            'Semantic similarity for AI features? → **pgvector** first, a dedicated vector DB at large scale.',
            'Need SQL *and* global horizontal write scale with strong consistency? → **Spanner / CockroachDB**.',
          ],
        },
        { type: 'callout', tone: 'key', text: 'Default to Postgres. Add a specialised store only for a specific access pattern it handles badly, and keep Postgres as the source of truth.' },
      ],
    },
    {
      title: 'Database types',
      subtopics: ['Relational (Postgres, MySQL)', 'Key-value (Redis, DynamoDB)', 'Document (MongoDB)', 'Wide-column (Cassandra, HBase)', 'Columnar (ClickHouse)', 'Graph (Neo4j)', 'Time-series (InfluxDB, Timescale)', 'Search (Elasticsearch)', 'Vector DBs (pgvector, Pinecone)', 'NewSQL (Spanner, CockroachDB)', 'Serverless DBs'],
      blocks: [
        { type: 'p', text: 'Each database type is optimised around one data shape and one set of questions. Knowing the shapes lets you match a feature to a store in seconds.' },
        {
          type: 'table',
          head: ['Type', 'Data shape', 'Great at', 'Weak at', 'Examples'],
          rows: [
            ['Relational', 'Tables, rows, foreign keys', 'Transactions, joins, ad-hoc SQL', 'Sharding writes across many machines', 'Postgres, MySQL'],
            ['Key-value', 'key → opaque value', 'Sub-ms get/put at any scale', 'Any query not by key', 'Redis, DynamoDB'],
            ['Document', 'JSON documents in collections', 'Nested objects read together, flexible schema', 'Joins across collections', 'MongoDB, Firestore'],
            ['Wide-column', 'Partition key → sorted rows of columns', 'Huge write throughput, multi-DC', 'Ad-hoc queries; must model per query', 'Cassandra, HBase, ScyllaDB'],
            ['Columnar (OLAP)', 'Each column stored separately', 'Scanning billions of rows for aggregates', 'Single-row updates, point lookups', 'ClickHouse, BigQuery, Snowflake'],
            ['Graph', 'Nodes and edges', 'Multi-hop traversals', 'Bulk analytics, sharding', 'Neo4j, Neptune'],
            ['Time-series', '(timestamp, tags, value)', 'High-rate inserts, time windows, downsampling', 'General queries', 'InfluxDB, TimescaleDB'],
            ['Search', 'Inverted index of terms', 'Full-text, relevance, facets', 'Being a source of truth', 'Elasticsearch, OpenSearch'],
            ['Vector', 'Embeddings (float arrays)', 'Nearest-neighbour similarity', 'Exact filters at scale (improving)', 'pgvector, Pinecone, Qdrant'],
            ['NewSQL', 'Tables, SQL, auto-sharded', 'SQL + ACID + horizontal scale', 'Latency of cross-region consensus, cost', 'Spanner, CockroachDB, TiDB'],
            ['Serverless', 'Any of the above', 'Scale to zero, pay per request', 'Cold starts, per-request cost at high load', 'Aurora Serverless, Neon, DynamoDB on-demand'],
          ],
        },
        { type: 'p', text: '**Relational** stores normalise data into tables and join them at read time; **key-value** stores know nothing about the value, which is why they are so fast. **Document** stores keep a whole object (an order with its line items) together, so one read gets everything. **Wide-column** stores like Cassandra group rows by a partition key and keep them sorted inside it: perfect for “last 50 messages in chat 9”. **Columnar** stores keep each column in its own file, so `SUM(amount)` reads only the amount column, compressed. **Graph** stores keep edges as direct pointers so “friends of friends” does not need repeated joins. **Time-series** stores partition by time and compress similar consecutive values. **Search** engines build an inverted index from words to documents. **Vector** databases index embeddings so you can find the nearest meaning, not the exact text.' },
        { type: 'p', text: '**NewSQL** systems (Spanner, CockroachDB) look like Postgres to your code but split tables into ranges automatically and replicate each range with Raft/Paxos consensus, so you get transactions across machines and regions. **Serverless DBs** separate storage from compute: compute spins up per request or scales to zero when idle (Neon, Aurora Serverless v2, DynamoDB on-demand, PlanetScale). Great for spiky or small workloads; watch cold-start latency and the per-request bill at steady high load.' },
        {
          type: 'iso',
          scene: {
            title: 'Polyglot persistence: one product, several stores',
            caption: 'Postgres is the source of truth; other stores are fed from it for one job each.',
            nodes: [
              { id: 'app', kind: 'server', x: 4.5, y: 4.5, label: 'Shop API', desc: 'One e-commerce backend talking to several specialised stores.' },
              { id: 'pg', kind: 'db', x: 0.4, y: 3, label: 'Postgres', sub: 'orders, payments', color: 'blue', desc: 'Relational source of truth. Orders and payments need transactions and constraints.' },
              { id: 'redis', kind: 'cache', x: 3, y: 0.4, label: 'Redis', sub: 'sessions, carts', color: 'red', desc: 'Key-value store for sessions and carts: tiny values read by key, constantly.' },
              { id: 'es', kind: 'box', x: 7.1, y: 1.9, label: 'Elasticsearch', sub: 'product search', color: 'yellow', desc: 'Inverted index for “red running shoes size 10” with typo tolerance and facets. Rebuilt from Postgres if lost.' },
              { id: 'ch', kind: 'db', x: 8.6, y: 6, label: 'ClickHouse', sub: 'analytics', color: 'orange', desc: 'Columnar store for dashboards: revenue per day per category over two years in a second.' },
              { id: 'vec', kind: 'vector', x: 6, y: 8.6, label: 'pgvector', sub: 'similar items', color: 'purple', desc: 'Embeddings of product images and text for “customers also liked”.' },
              { id: 'ts', kind: 'db', x: 1.9, y: 7.1, label: 'Timescale', sub: 'metrics', color: 'teal', desc: 'Time-series store for per-second business and system metrics.' },
            ],
            edges: [
              { from: 'app', to: 'pg' }, { from: 'app', to: 'redis' }, { from: 'app', to: 'es' }, { from: 'app', to: 'ch' }, { from: 'app', to: 'vec' }, { from: 'app', to: 'ts' },
              { from: 'pg', to: 'es', dashed: true }, { from: 'pg', to: 'ch', dashed: true },
            ],
            steps: [
              { title: 'Checkout: relational', text: 'Placing an order inserts an order, line items and a payment in one ACID transaction in Postgres.', focus: ['app', 'pg'], flows: [{ from: 'app', to: 'pg', label: 'BEGIN…COMMIT' }] },
              { title: 'Sessions and carts: key-value', text: 'Every page view reads the session and cart by key. Redis answers in ~0.3 ms and never needs a join.', focus: ['app', 'redis'], flows: [{ from: 'app', to: 'redis', label: 'GET cart:42' }] },
              { title: 'Search: inverted index', text: 'Product changes stream from Postgres to Elasticsearch (change data capture). The search box queries Elasticsearch, never Postgres.', focus: ['pg', 'es', 'app'], flows: [{ from: 'pg', to: 'es', label: 'CDC' }, { from: 'app', to: 'es', label: 'search' }] },
              { title: 'Analytics: columnar', text: 'A nightly or streaming ETL copies orders into ClickHouse so heavy dashboard queries never slow down checkout.', focus: ['pg', 'ch'], flows: [{ from: 'pg', to: 'ch', label: 'ETL' }], badges: [{ node: 'ch', text: '2B rows, 0.8 s', tone: 'good' }] },
              { title: 'Recommendations: vector', text: '“Similar items” embeds the product and asks for the 20 nearest vectors.', focus: ['app', 'vec'], flows: [{ from: 'app', to: 'vec', label: 'k-NN' }] },
              { title: 'Metrics: time-series', text: 'Request counts and order rates are written every second into a time-series store with automatic downsampling.', focus: ['app', 'ts'], flows: [{ from: 'app', to: 'ts', label: 'INSERT' }] },
            ],
          },
        },
        { type: 'callout', tone: 'warn', text: 'Every extra store is another thing to secure, back up, monitor and keep in sync. Only one of them should be the source of truth; the rest must be rebuildable from it.' },
      ],
    },
    {
      title: 'Data modelling',
      subtopics: ['Normalisation', 'Denormalisation', 'Schema design for access patterns', 'Single-table design (DynamoDB)', 'Modelling hierarchies (e.g. categories) in SQL'],
      blocks: [
        { type: 'p', text: '**Normalisation** means storing each fact exactly once and referencing it by id. A product’s name lives only in `products`; orders point to `product_id`. Updates are easy and data cannot disagree with itself, but reads need joins. The normal forms (1NF: atomic columns; 2NF/3NF: every non-key column depends on the whole key and only the key) are just formal rules for “no repeated facts”.' },
        { type: 'p', text: '**Denormalisation** deliberately copies data to make reads cheap: store `product_name` on each order row, or embed line items inside an order document. Reads become one lookup; writes must update every copy, and copies can drift. Read-heavy systems denormalise the hottest paths and keep the normalised data as the source of truth.' },
        {
          type: 'iso',
          scene: {
            title: 'Normalised joins vs a denormalised read model',
            nodes: [
              { id: 'users', kind: 'box', x: 1, y: 1, label: 'users', sub: 'id, name', color: 'blue', desc: 'One row per user. The user’s name is stored here and nowhere else.' },
              { id: 'orders', kind: 'box', x: 1, y: 4.2, label: 'orders', sub: 'user_id, product_id', color: 'blue', desc: 'Orders reference users and products by id instead of copying their data.' },
              { id: 'prods', kind: 'box', x: 1, y: 7.4, label: 'products', sub: 'id, name, price', color: 'blue', desc: 'One row per product.' },
              { id: 'app', kind: 'server', x: 5, y: 4.2, label: 'Order page', desc: 'Shows “Ann bought Blue Mug for $12”.' },
              { id: 'view', kind: 'db', x: 8.6, y: 4.2, label: 'order_view', sub: 'denormalised', color: 'orange', appear: 3, desc: 'One wide record per order with user name and product name copied in. Built for exactly one screen.' },
            ],
            edges: [{ from: 'users', to: 'app' }, { from: 'orders', to: 'app' }, { from: 'prods', to: 'app' }, { from: 'app', to: 'view' }],
            steps: [
              { title: 'Normalised: each fact once', text: 'Users, orders and products are separate tables linked by ids. Nothing is duplicated.', focus: ['users', 'orders', 'prods'] },
              { title: 'Reads need joins', text: 'To render one order the database joins three tables. Fine with indexes at small scale; costly when this page is hit 50k times a second.', flows: [{ from: 'users', to: 'app', label: 'JOIN' }, { from: 'orders', to: 'app', label: 'JOIN' }, { from: 'prods', to: 'app', label: 'JOIN' }], badges: [{ node: 'app', text: '3-table join', tone: 'warn' }] },
              { title: 'Writes are trivial', text: 'Renaming a product touches exactly one row. Every order instantly shows the new name.', focus: ['app', 'prods'], flows: [{ from: 'app', to: 'prods', label: 'UPDATE 1 row', color: 'green' }] },
              { title: 'Denormalise the hot read', text: 'Build `order_view` with names copied in. The order page is now a single key lookup.', focus: ['app', 'view'], flows: [{ from: 'app', to: 'view', label: 'GET order 9' }], badges: [{ node: 'view', text: '1 read', tone: 'good' }] },
              { title: 'The price: write fan-out', text: 'Renaming a popular product now means updating 50k copies, usually by an async job. Until it finishes, pages disagree.', focus: ['app', 'view', 'prods'], flows: [{ from: 'app', to: 'prods', label: 'UPDATE' }, { from: 'app', to: 'view', label: 'UPDATE ×50k', color: 'red' }], badges: [{ node: 'view', text: 'stale copies', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Schema design for access patterns**: in SQL you model the *data* and add indexes for queries later. In NoSQL you must model the *queries* first, because there are no joins to save you. Write down every access pattern (“get user by email”, “list a user’s orders newest first”, “orders by status for the admin page”) with its expected rate, then shape keys and indexes so each one is a single lookup or range scan.' },
        { type: 'p', text: '**Single-table design (DynamoDB)** takes this to the extreme: many entity types share one table, distinguished by generic keys `PK` and `SK`. Items that are read together share a partition key, so one `Query` returns a user and all their orders in one round trip.' },
        {
          type: 'table',
          head: ['PK', 'SK', 'Attributes', 'Serves'],
          rows: [
            ['`USER#42`', '`PROFILE`', 'name, email', 'Get user'],
            ['`USER#42`', '`ORDER#2026-05-01#981`', 'total, status', 'User’s orders, newest first (`begins_with ORDER#`)'],
            ['`USER#42`', '`ORDER#2026-04-12#977`', 'total, status', ''],
            ['`ORDER#981`', '`ITEM#1`', 'sku, qty', 'Line items of one order'],
          ],
        },
        { type: 'p', text: '**Modelling hierarchies in SQL** (categories, org charts, comment threads) has four classic patterns. **Adjacency list**: each row has `parent_id`; simple, and recursive CTEs make subtree queries possible. **Materialised path**: store `/electronics/phones/android`; subtree = prefix match. **Nested sets**: store left/right numbers; super-fast reads, painful inserts. **Closure table**: a separate table with every (ancestor, descendant) pair; flexible and fast, more storage.' },
        { type: 'code', lang: 'sql', title: 'adjacency list + recursive CTE: all subcategories of Electronics', code: `
CREATE TABLE category (id INT PRIMARY KEY, name TEXT, parent_id INT REFERENCES category(id));

WITH RECURSIVE tree AS (
  SELECT id, name, 1 AS depth FROM category WHERE name = 'Electronics'
  UNION ALL
  SELECT c.id, c.name, t.depth + 1
  FROM category c JOIN tree t ON c.parent_id = t.id   -- walk down one level per loop
)
SELECT * FROM tree ORDER BY depth;` },
        { type: 'callout', tone: 'tip', text: 'Start normalised. Denormalise one specific read path when you can point at a slow query or a hot page, and write down who keeps the copy in sync.' },
      ],
    },
    {
      title: 'Indexing',
      subtopics: ['B-tree / B+ tree', 'LSM tree & SSTables', 'Hash index', 'Inverted index', 'Composite & covering indexes', 'Local vs global secondary indexes (partitioned DBs)', 'Index trade-offs'],
      blocks: [
        { type: 'p', text: 'An **index** is an extra data structure that maps a column value to where the matching rows live, so the database does not have to read the whole table. It is the back-of-book index: find “replication” → pages 152, 310, instead of reading 600 pages.' },
        { type: 'p', text: 'The **B+ tree** is the default index in Postgres, MySQL and almost every relational DB. It is a short, wide tree of fixed-size pages (8–16 KB). Inner pages hold only keys that guide the search; leaf pages hold the keys plus pointers to rows (or the rows themselves in MySQL’s clustered index), and leaves are linked left-to-right so range scans just walk sideways. With hundreds of keys per page, a billion rows is only 3–4 levels deep: 3–4 page reads per lookup.' },
        {
          type: 'iso',
          scene: {
            title: 'B+ tree: find id = 42, then scan 42..60',
            caption: 'Each box is one disk page. Lookups go root → leaf; ranges walk along the leaf chain.',
            nodes: [
              { id: 'root', kind: 'box', x: 1, y: 1, label: 'Root page', sub: '[ 50 ]', color: 'indigo', desc: 'Keys < 50 go left, ≥ 50 go right. Always cached in memory.' },
              { id: 'i1', kind: 'box', x: 2, y: 5, label: 'Inner page', sub: '[ 25 ]', color: 'blue', desc: 'Splits keys 1–49 into < 25 and ≥ 25.' },
              { id: 'i2', kind: 'box', x: 5, y: 2, label: 'Inner page', sub: '[ 75 ]', color: 'blue', desc: 'Splits keys 50–99 into < 75 and ≥ 75.' },
              { id: 'l1', kind: 'doc', x: 3.5, y: 9.5, label: 'Leaf', sub: '1 … 24', color: 'teal', desc: 'Leaf page with sorted keys and row pointers (TIDs).' },
              { id: 'l2', kind: 'doc', x: 5.5, y: 7.5, label: 'Leaf', sub: '25 … 49', color: 'teal', desc: 'Contains key 42 and a pointer to its row in the table heap.' },
              { id: 'l3', kind: 'doc', x: 7.5, y: 5.5, label: 'Leaf', sub: '50 … 74', color: 'teal', desc: 'Next leaf to the right; reached by the sibling pointer during range scans.' },
              { id: 'l4', kind: 'doc', x: 9.5, y: 3.5, label: 'Leaf', sub: '75 … 99', color: 'teal', desc: 'Rightmost leaf.' },
            ],
            edges: [
              { from: 'root', to: 'i1' }, { from: 'root', to: 'i2' }, { from: 'i1', to: 'l1' }, { from: 'i1', to: 'l2' }, { from: 'i2', to: 'l3' }, { from: 'i2', to: 'l4' },
              { from: 'l1', to: 'l2', dashed: true }, { from: 'l2', to: 'l3', dashed: true }, { from: 'l3', to: 'l4', dashed: true },
            ],
            steps: [
              { title: 'A sorted tree of pages', text: 'The tree keeps keys sorted. Every leaf is the same distance from the root, so every lookup costs the same few page reads.', focus: ['root', 'i1', 'i2', 'l1', 'l2', 'l3', 'l4'] },
              { title: 'Root: 42 < 50', text: '`WHERE id = 42`. The root page says keys below 50 are in the left subtree.', focus: ['root', 'i1'], flows: [{ from: 'root', to: 'i1', label: '42 < 50' }], badges: [{ node: 'root', text: 'read 1', tone: 'info' }] },
              { title: 'Inner: 42 ≥ 25', text: 'The inner page sends us to the leaf covering 25–49.', focus: ['i1', 'l2'], flows: [{ from: 'i1', to: 'l2', label: '42 ≥ 25' }], badges: [{ node: 'i1', text: 'read 2', tone: 'info' }] },
              { title: 'Leaf: found', text: 'The leaf holds key 42 with a pointer to the row. Three page reads instead of scanning a million rows.', focus: ['l2'], badges: [{ node: 'l2', text: 'id 42 → row', tone: 'good' }] },
              { title: 'Range scan', text: '`WHERE id BETWEEN 42 AND 60`: find 42 as before, then follow the sibling pointer to the next leaf. No need to go back up the tree.', focus: ['l2', 'l3'], flows: [{ from: 'l2', to: 'l3', label: 'next leaf' }], badges: [{ node: 'l3', text: '50 … 60', tone: 'good' }] },
              { title: 'Inserts split pages', text: 'Inserting into a full leaf splits it in two and adds a key to the parent. This random write work is why B-trees are slower to write than LSM trees.', focus: ['l3', 'i2'], badges: [{ node: 'l3', text: 'page full → split', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: 'The **LSM tree** (log-structured merge tree) is the other big family, used by Cassandra, RocksDB, ScyllaDB and LevelDB. Instead of updating pages in place, writes go to an in-memory sorted buffer that is flushed to disk as immutable sorted files called **SSTables** (sorted string tables). Writes are pure sequential appends, so they are very fast; reads may have to check several SSTables (helped by bloom filters). Full walkthrough in *Storage engine internals* below.' },
        {
          type: 'table',
          head: ['Index type', 'Structure', 'Answers', 'Used by'],
          rows: [
            ['B+ tree', 'Balanced tree of sorted pages', 'Equality, ranges, ORDER BY, prefix', 'Postgres, MySQL, SQLite (default)'],
            ['LSM tree / SSTables', 'Memtable + sorted immutable files', 'Equality, ranges; write-heavy loads', 'Cassandra, RocksDB, HBase'],
            ['Hash index', 'Hash table key → location', 'Equality only, O(1)', 'Redis, Bitcask, Postgres `USING hash`, Memory engine'],
            ['Inverted index', 'Term → list of document ids', 'Full-text: which docs contain “red” AND “shoe”', 'Elasticsearch, Postgres GIN'],
          ],
        },
        { type: 'p', text: 'A **hash index** hashes the key to a bucket: one step to find an exact match, but useless for `<`, `>` or sorting. An **inverted index** flips documents into a dictionary: for every word, the sorted list of documents containing it (a *posting list*). A search intersects posting lists, which is why search engines can answer multi-word queries over billions of documents in milliseconds.' },
        { type: 'p', text: 'A **composite index** covers several columns in order, e.g. `(user_id, created_at)`. It is sorted by the first column, then the second within it, so it serves `WHERE user_id = ?` and `WHERE user_id = ? ORDER BY created_at`, but **not** `WHERE created_at > ?` alone (leftmost-prefix rule). A **covering index** contains every column the query needs, so the DB answers from the index alone without touching the table (an *index-only scan*).' },
        { type: 'code', lang: 'sql', title: 'composite + covering index for “my latest orders”', code: `
-- Query run on every page load:
SELECT id, total, status FROM orders
WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;

-- Sorted by user, then time: finds the user's slice and reads it already ordered.
-- INCLUDE adds the selected columns, so the table is never touched (covering).
CREATE INDEX idx_orders_user_time
  ON orders (user_id, created_at DESC) INCLUDE (total, status);` },
        {
          type: 'compare',
          items: [
            { title: 'Local secondary index', points: ['Each shard indexes only its own rows', 'Writes stay on one shard: cheap', 'Query by indexed column must ask **every** shard (scatter-gather)', 'Cassandra secondary indexes, DynamoDB LSI, Mongo per-shard indexes'] },
            { title: 'Global secondary index', points: ['The index is itself partitioned by the indexed value', 'Query by that column hits one index partition', 'A write may update an index on **another** shard, usually async', 'DynamoDB GSI (eventually consistent), Spanner, CockroachDB'] },
          ],
        },
        { type: 'p', text: '**Index trade-offs**: every index speeds up some reads and slows down every write (each `INSERT` updates every index), uses disk and RAM, and competes for the buffer pool. Unused indexes are pure cost. Low-selectivity columns (a boolean `is_active`) rarely help because the DB still reads half the table.' },
        { type: 'callout', tone: 'sde', text: 'Before adding an index, run `EXPLAIN ANALYZE` on the real query. After adding it, check `pg_stat_user_indexes` a week later; drop indexes with zero scans.' },
      ],
    },
    {
      title: 'Query processing',
      subtopics: ['SQL statement execution path (parser, planner, optimiser, executor)', 'JOIN algorithms: nested loop, hash join, sort-merge', 'Query plans & EXPLAIN', 'Avoiding full table scans', 'N+1 problem'],
      blocks: [
        { type: 'p', text: 'SQL is *declarative*: you say what you want, not how to get it. Between your string and the rows coming back, the database runs a small compiler. Understanding the stages explains why the same query can be fast one day and slow the next.' },
        {
          type: 'iso',
          scene: {
            title: 'The life of a SELECT',
            nodes: [
              { id: 'cl', kind: 'server', x: 0, y: 2, label: 'Your app', desc: 'Sends a SQL string over the wire protocol.' },
              { id: 'parse', kind: 'code', x: 2.4, y: 2, label: 'Parser', sub: 'SQL → tree', desc: 'Checks syntax, resolves table and column names against the catalog, builds a parse tree.' },
              { id: 'plan', kind: 'cpu', x: 4.8, y: 2, label: 'Optimiser', sub: 'cost-based', desc: 'Generates many equivalent plans (join orders, index vs scan, join algorithm) and estimates each one’s cost.' },
              { id: 'stats', kind: 'monitor', x: 4.8, y: 4.8, label: 'Statistics', sub: 'row counts, histograms', desc: 'Collected by `ANALYZE`: table sizes, distinct values, value distributions. Bad stats → bad plans.' },
              { id: 'exec', kind: 'server', x: 7.2, y: 2, label: 'Executor', sub: 'runs the plan', desc: 'Runs the plan tree. Each operator pulls rows from its children (the “volcano” iterator model).' },
              { id: 'store', kind: 'disk', x: 9.6, y: 2, label: 'Buffer pool', sub: '+ disk pages', desc: 'Pages come from RAM if cached, otherwise from disk.' },
            ],
            edges: [{ from: 'cl', to: 'parse' }, { from: 'parse', to: 'plan' }, { from: 'stats', to: 'plan' }, { from: 'plan', to: 'exec' }, { from: 'exec', to: 'store' }],
            steps: [
              { title: 'Send SQL', text: '`SELECT u.name, o.total FROM users u JOIN orders o ON o.user_id = u.id WHERE u.country = \'NL\'`', flows: [{ from: 'cl', to: 'parse', label: 'SQL text' }], focus: ['cl', 'parse'] },
              { title: 'Parse and bind', text: 'The parser checks grammar and that `users`, `orders` and their columns exist, then hands a query tree to the planner. Prepared statements skip this step on reuse.', flows: [{ from: 'parse', to: 'plan', label: 'query tree' }], focus: ['parse', 'plan'] },
              { title: 'Optimise with statistics', text: 'The optimiser asks: how many users are in NL (2%)? Is there an index on `orders.user_id`? It prices a few plans and picks the cheapest.', flows: [{ from: 'stats', to: 'plan', label: 'estimates' }], focus: ['plan', 'stats'], badges: [{ node: 'plan', text: 'hash join + index scan', tone: 'info' }] },
              { title: 'Execute', text: 'The executor runs the plan tree: scan `users` filtered by country, build a hash table, probe it with `orders` rows.', flows: [{ from: 'plan', to: 'exec', label: 'plan' }, { from: 'exec', to: 'store', label: 'read pages' }], focus: ['exec', 'store'] },
              { title: 'Stream results', text: 'Rows flow back as they are produced. `EXPLAIN ANALYZE` shows you exactly which plan was chosen and how long each step took.', flows: [{ from: 'exec', to: 'cl', label: 'rows', color: 'green' }], focus: ['cl', 'exec'] },
            ],
          },
        },
        {
          type: 'table',
          head: ['JOIN algorithm', 'How', 'Best when', 'Cost'],
          rows: [
            ['Nested loop', 'For each outer row, look up matches in the inner (ideally via index)', 'Outer side small, inner side indexed', 'O(N × log M) with index; O(N × M) without'],
            ['Hash join', 'Build a hash table on the smaller input, probe it with the larger', 'Large unsorted inputs, equality joins', 'O(N + M), needs memory for the hash table'],
            ['Sort-merge', 'Sort both inputs on the key, walk them together like a zipper', 'Inputs already sorted (index), huge inputs, range joins', 'O(N log N + M log M), or O(N + M) if presorted'],
          ],
        },
        { type: 'code', lang: 'sql', title: 'reading EXPLAIN', code: `
EXPLAIN ANALYZE SELECT * FROM orders WHERE customer_email = 'ann@x.com';

-- BEFORE: reads every row (6.1 s)
-- Seq Scan on orders (rows=1 loops=1) Filter: (customer_email = 'ann@x.com')
--   Rows Removed by Filter: 41203391

CREATE INDEX ON orders (customer_email);

-- AFTER: jumps straight to the row (0.04 ms)
-- Index Scan using orders_customer_email_idx on orders (rows=1)` },
        { type: 'p', text: '**Query plans & EXPLAIN**: `EXPLAIN` shows the plan the optimiser chose; `EXPLAIN ANALYZE` actually runs it and shows real row counts and timings. Look for `Seq Scan` on big tables, estimated rows wildly different from actual rows (stale statistics, fix with `ANALYZE`), and nested loops over large inputs.' },
        { type: 'p', text: '**Avoiding full table scans**: index the columns in `WHERE`, `JOIN` and `ORDER BY`; do not wrap indexed columns in functions (`WHERE lower(email) = …` needs an expression index); avoid leading wildcards (`LIKE \'%son\'`); always paginate with `LIMIT` and keyset pagination (`WHERE id > last_seen`) instead of large `OFFSET`s.' },
        { type: 'p', text: 'The **N+1 problem** is the most common ORM performance bug: one query loads N parents, then your loop fires one more query per parent. 100 posts → 101 round trips. It looks fine in development with 5 rows and melts in production.' },
        { type: 'code', lang: 'python', title: 'N+1 and the fix', code: `
# N+1: 1 query for posts + 1 query PER post for its author
posts = Post.objects.all()[:100]
for p in posts:
    print(p.author.name)          # hidden SELECT each time -> 101 queries

# Fix: fetch authors in the same query (JOIN) or in one batched IN (...) query
posts = Post.objects.select_related("author")[:100]   # 1 query with a JOIN
posts = Post.objects.prefetch_related("tags")[:100]    # 2 queries: posts + tags IN (...)` },
        { type: 'callout', tone: 'tip', text: 'Turn on query logging or an APM tool in development and count queries per request. Any request whose query count grows with the size of a list has an N+1.' },
      ],
    },
    {
      title: 'Transactions & locking',
      subtopics: ['Isolation levels (read uncommitted → serializable)', 'Dirty read, non-repeatable read, phantom read, write skew', 'MVCC', 'Pessimistic vs optimistic locking', 'Lock types: shared, exclusive, row, table, gap, intention', 'Deadlocks: detection & resolution'],
      blocks: [
        { type: 'p', text: 'Real databases run thousands of transactions at once. **Isolation** decides how much they can see of each other. Perfect isolation (as if they ran one at a time) is slow, so databases offer weaker levels that allow specific, named anomalies.' },
        {
          type: 'table',
          head: ['Anomaly', 'What goes wrong', 'Example'],
          rows: [
            ['Dirty read', 'You read another transaction’s *uncommitted* change, which may be rolled back', 'You see a balance of $0 from a transfer that later fails'],
            ['Non-repeatable read', 'Reading the same row twice gives different values because someone committed in between', 'Report reads price $10, then $12 in the same transaction'],
            ['Phantom read', 'Re-running a range query returns new rows inserted by someone else', '`COUNT(*) WHERE status=\'open\'` is 5, then 6'],
            ['Write skew', 'Two transactions read the same data, each makes a decision, and both write different rows; together they break a rule', 'Two doctors each see “2 on call”, both go off call, now 0 on call'],
          ],
        },
        {
          type: 'table',
          head: ['Isolation level', 'Dirty read', 'Non-repeatable', 'Phantom', 'Write skew', 'Default in'],
          rows: [
            ['Read uncommitted', 'possible', 'possible', 'possible', 'possible', 'almost nobody'],
            ['Read committed', 'no', 'possible', 'possible', 'possible', 'Postgres, Oracle, SQL Server'],
            ['Repeatable read', 'no', 'no', 'possible (no in Postgres/InnoDB)', 'possible', 'MySQL InnoDB'],
            ['Serializable', 'no', 'no', 'no', 'no', 'CockroachDB, Spanner'],
          ],
        },
        { type: 'p', text: '**MVCC** (multi-version concurrency control) is how Postgres, MySQL InnoDB, Oracle and most modern databases implement isolation without making readers wait. An update never overwrites a row in place: it writes a **new version** tagged with the id of the transaction that created it. Each transaction reads from a **snapshot**: it sees only versions committed before it started. Readers never block writers and writers never block readers.' },
        {
          type: 'iso',
          scene: {
            title: 'MVCC: two versions of one row, two different truths',
            nodes: [
              { id: 'ta', kind: 'user', x: 0, y: 1.4, label: 'Tx A', sub: 'reader, snapshot 100', color: 'blue', desc: 'A long report running at REPEATABLE READ. Its snapshot was taken when tx 100 was the latest.' },
              { id: 'tc', kind: 'user', x: 0, y: 3.7, label: 'Tx C', sub: 'starts later', color: 'teal', appear: 3, desc: 'A new transaction that begins after B commits.' },
              { id: 'tb', kind: 'user', x: 0, y: 6, label: 'Tx B', sub: 'writer, id 101', color: 'orange', desc: 'Updates the balance from 100 to 70.' },
              { id: 'v1', kind: 'doc', x: 4, y: 1.4, label: 'Row v1', sub: 'bal=100, xmin=90', desc: 'Old version. Created by tx 90. After B commits it gets `xmax=101` (deleted by 101) but stays readable for older snapshots.' },
              { id: 'v2', kind: 'doc', x: 4, y: 6, label: 'Row v2', sub: 'bal=70, xmin=101', color: 'orange', appear: 1, desc: 'New version written by tx 101. Invisible to snapshots taken before 101 committed.' },
              { id: 'vac', kind: 'pipeline', x: 7.6, y: 3.7, label: 'VACUUM', sub: 'garbage collector', appear: 4, desc: 'Background process that deletes versions no running transaction can see any more.' },
            ],
            edges: [{ from: 'ta', to: 'v1' }, { from: 'tb', to: 'v2' }, { from: 'tc', to: 'v2' }, { from: 'vac', to: 'v1', dashed: true }],
            steps: [
              { title: 'A reads', text: 'Tx A starts, takes a snapshot, and reads the balance: 100.', flows: [{ from: 'ta', to: 'v1', label: 'SELECT' }], badges: [{ node: 'ta', text: 'sees 100', tone: 'info' }], focus: ['ta', 'v1'] },
              { title: 'B writes a new version', text: 'Tx B updates the balance. Instead of overwriting, it adds version v2 and marks v1 as replaced. A is not blocked; B is not blocked.', flows: [{ from: 'tb', to: 'v2', label: 'UPDATE' }], focus: ['tb', 'v1', 'v2'], badges: [{ node: 'v1', text: 'xmax=101', tone: 'warn' }] },
              { title: 'A reads again: still 100', text: 'v2 was made by tx 101, which is not in A’s snapshot, so A ignores it and keeps reading v1. That is a repeatable read with zero locks.', flows: [{ from: 'ta', to: 'v1', label: 'SELECT' }], badges: [{ node: 'ta', text: 'still 100', tone: 'good' }], focus: ['ta', 'v1'] },
              { title: 'B commits; C sees 70', text: 'B commits. Tx C starts afterwards; its snapshot includes 101, so it reads v2 = 70. Two live transactions, two valid answers.', flows: [{ from: 'tc', to: 'v2', label: 'SELECT' }], badges: [{ node: 'tc', text: 'sees 70', tone: 'good' }, { node: 'tb', text: 'COMMIT', tone: 'good' }] },
              { title: 'Cleanup', text: 'Once A finishes, no snapshot can see v1. VACUUM reclaims it. Long-running transactions block this cleanup and cause table bloat.', flows: [{ from: 'vac', to: 'v1', label: 'reclaim' }], focus: ['vac', 'v1'], badges: [{ node: 'v1', text: 'dead tuple', tone: 'bad' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Pessimistic locking', points: ['Lock the row first, then work: `SELECT … FOR UPDATE`', 'Others wait until you commit', 'Best when conflicts are frequent (inventory of a hot item)', 'Risk: waiting, deadlocks, long-held locks'] },
            { title: 'Optimistic locking', points: ['No lock; remember a `version` and check it on write', 'If someone changed it, your update affects 0 rows → retry', 'Best when conflicts are rare (editing a profile)', 'Risk: many retries under contention'] },
          ],
        },
        { type: 'code', lang: 'sql', title: 'both styles', code: `
-- Pessimistic: hold the row lock until COMMIT
BEGIN;
SELECT stock FROM items WHERE id = 7 FOR UPDATE;   -- other buyers wait here
UPDATE items SET stock = stock - 1 WHERE id = 7;
COMMIT;

-- Optimistic: compare-and-set on a version column
UPDATE items SET stock = 4, version = version + 1
WHERE id = 7 AND version = 12;     -- 0 rows updated => someone beat us, re-read & retry` },
        {
          type: 'table',
          head: ['Lock type', 'Meaning'],
          rows: [
            ['Shared (S)', 'Read lock. Many holders at once; blocks exclusive locks.'],
            ['Exclusive (X)', 'Write lock. Only one holder; blocks S and X.'],
            ['Row lock', 'Locks one row: high concurrency. The default for `UPDATE` in InnoDB / Postgres.'],
            ['Table lock', 'Locks the whole table, e.g. some `ALTER TABLE`s. Blocks everyone: the cause of many migration outages.'],
            ['Gap lock', 'InnoDB locks the *gap* between index values so no one can insert into a range you scanned. Prevents phantoms at REPEATABLE READ.'],
            ['Intention lock (IS / IX)', 'A table-level marker saying “I hold row locks inside”, so a table lock request can see conflicts without checking every row.'],
          ],
        },
        { type: 'p', text: 'A **deadlock** happens when two transactions each hold a lock the other needs. Neither can proceed, forever. Databases **detect** this by periodically building a *wait-for graph* (who waits on whom) and looking for a cycle; they **resolve** it by aborting one transaction (the victim) with an error such as `deadlock detected`. Your code must catch that error and retry.' },
        {
          type: 'iso',
          scene: {
            title: 'A deadlock and how the database breaks it',
            nodes: [
              { id: 't1', kind: 'server', x: 0.6, y: 1.4, label: 'Tx 1', sub: 'transfer A → B', desc: 'Locks account A first, then B.' },
              { id: 't2', kind: 'server', x: 0.6, y: 6, label: 'Tx 2', sub: 'transfer B → A', desc: 'Locks account B first, then A: the opposite order.' },
              { id: 'ra', kind: 'lock', x: 5, y: 1.4, label: 'Row A', sub: 'account 1', desc: 'Row lock on account 1.' },
              { id: 'rb', kind: 'lock', x: 5, y: 6, label: 'Row B', sub: 'account 2', desc: 'Row lock on account 2.' },
              { id: 'det', kind: 'monitor', x: 8.4, y: 3.7, label: 'Detector', sub: 'wait-for graph', appear: 4, desc: 'Runs after `deadlock_timeout` (1 s in Postgres) and looks for cycles in who-waits-for-whom.' },
            ],
            edges: [{ from: 't1', to: 'ra' }, { from: 't1', to: 'rb', dashed: true }, { from: 't2', to: 'rb' }, { from: 't2', to: 'ra', dashed: true }, { from: 'det', to: 'ra', dashed: true }, { from: 'det', to: 'rb', dashed: true }],
            steps: [
              { title: 'Tx 1 locks A', text: '`UPDATE accounts … WHERE id = 1` takes an exclusive lock on row A.', flows: [{ from: 't1', to: 'ra', label: 'X lock' }], badges: [{ node: 'ra', text: 'held by Tx 1', tone: 'info' }], focus: ['t1', 'ra'] },
              { title: 'Tx 2 locks B', text: 'At the same moment, Tx 2 locks row B.', flows: [{ from: 't2', to: 'rb', label: 'X lock' }], badges: [{ node: 'rb', text: 'held by Tx 2', tone: 'info' }], focus: ['t2', 'rb'] },
              { title: 'Tx 1 wants B', text: 'Tx 1 now tries to update B and must wait for Tx 2.', flows: [{ from: 't1', to: 'rb', label: 'wait', color: 'yellow' }], badges: [{ node: 't1', text: 'waiting', tone: 'warn' }] },
              { title: 'Tx 2 wants A: cycle', text: 'Tx 2 tries to update A and waits for Tx 1. Each waits for the other. Without help, forever.', flows: [{ from: 't2', to: 'ra', label: 'wait', color: 'yellow' }], badges: [{ node: 't1', text: 'waiting', tone: 'warn' }, { node: 't2', text: 'waiting', tone: 'warn' }] },
              { title: 'Detect and abort a victim', text: 'The detector finds the cycle Tx 1 → Tx 2 → Tx 1 and aborts Tx 2 with `deadlock detected`. Its locks are released and Tx 1 finishes.', down: ['t2'], flows: [{ from: 'det', to: 'rb', label: 'abort Tx 2', color: 'red' }, { from: 't1', to: 'rb', label: 'X lock', color: 'green' }], badges: [{ node: 't1', text: 'COMMIT', tone: 'good' }] },
              { title: 'Prevent it', text: 'Always lock rows in the same order (e.g. lower account id first), keep transactions short, and retry on deadlock errors.', focus: ['t1', 't2', 'ra', 'rb'], badges: [{ node: 'ra', text: 'lock lower id first', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'warn', text: 'Write skew is not prevented by Read Committed or Repeatable Read in most databases. For “check then write” business rules (seat booking, on-call rosters), use `SERIALIZABLE`, `SELECT … FOR UPDATE` on the rows you checked, or a unique constraint that encodes the rule.' },
      ],
    },
    {
      title: 'Replication',
      subtopics: ['Leader–follower (master–replica)', 'Multi-leader (multi-master) & cross-region writes', 'Leaderless', 'Sync vs async vs semi-sync', 'Statement vs row-based replication (binlog)', 'Replication lag', 'What happens when master or replica fails', 'Multi-master conflict resolution (LWW, CRDT, app-level)'],
      blocks: [
        { type: 'p', text: '**Replication** keeps copies of the same data on several machines. Three reasons: **availability** (survive a machine or AZ dying), **read scaling** (spread reads over copies), and **latency** (a copy near users). The hard part is keeping copies in agreement while data changes.' },
        { type: 'p', text: '**Leader–follower** (also primary–replica, master–replica) is by far the most common setup. One node, the leader, accepts all writes and records them in its log (Postgres WAL, MySQL binlog). Followers stream that log and apply it in order, becoming read-only copies.' },
        {
          type: 'iso',
          scene: {
            title: 'Leader–follower: lag, failover, and what can be lost',
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 3.6, label: 'App', desc: 'Sends writes to the leader and many reads to followers.' },
              { id: 'L', kind: 'db', x: 3.4, y: 3.6, label: 'Leader', sub: 'primary', color: 'blue', desc: 'Accepts all writes and streams its WAL / binlog to followers.' },
              { id: 'f1', kind: 'db', x: 6.8, y: 1.2, label: 'Follower 1', sub: 'replica', color: 'teal', desc: 'Read-only copy, usually a few milliseconds behind.' },
              { id: 'f2', kind: 'db', x: 6.8, y: 6, label: 'Follower 2', sub: 'replica', color: 'teal', desc: 'Read-only copy in another AZ; sometimes falls seconds behind under heavy load.' },
              { id: 'orch', kind: 'monitor', x: 3.4, y: 7.2, label: 'Failover mgr', sub: 'Patroni / RDS', appear: 3, desc: 'Health-checks the leader, and on failure promotes the most up-to-date follower and repoints clients.' },
            ],
            zones: [
              { id: 'za', x: 2.3, y: 2.5, w: 2.2, d: 2.2, label: 'AZ a', color: 'blue' },
              { id: 'zb', x: 5.7, y: 0.1, w: 2.2, d: 2.2, label: 'AZ b', color: 'teal' },
              { id: 'zc', x: 5.7, y: 4.9, w: 2.2, d: 2.2, label: 'AZ c', color: 'teal' },
            ],
            edges: [{ from: 'app', to: 'L' }, { from: 'L', to: 'f1' }, { from: 'L', to: 'f2' }, { from: 'app', to: 'f1', dashed: true }, { from: 'app', to: 'f2', dashed: true }, { from: 'orch', to: 'L', dashed: true }, { from: 'orch', to: 'f1', dashed: true }],
            steps: [
              { title: 'Writes go to the leader', text: 'Every INSERT/UPDATE goes to the leader, which appends it to its log and streams the log to both followers.', flows: [{ from: 'app', to: 'L', label: 'INSERT' }, { from: 'L', to: 'f1', label: 'WAL' }, { from: 'L', to: 'f2', label: 'WAL' }], focus: ['app', 'L', 'f1', 'f2'] },
              { title: 'Reads scale out', text: 'Reads go to followers, so read capacity grows with each replica you add.', flows: [{ from: 'app', to: 'f1', label: 'SELECT' }, { from: 'app', to: 'f2', label: 'SELECT' }], focus: ['app', 'f1', 'f2'] },
              { title: 'Replication lag', text: 'A user changes their name, then reloads. The read lands on Follower 2, which is 3 s behind, and shows the old name. Fix: **read-your-writes**, i.e. read from the leader for a few seconds after a user writes.', flows: [{ from: 'app', to: 'L', label: 'UPDATE name' }, { from: 'app', to: 'f2', label: 'SELECT', color: 'red' }], badges: [{ node: 'f2', text: 'lag 3s: old name', tone: 'bad' }, { node: 'f1', text: 'lag 20ms', tone: 'good' }] },
              { title: 'Leader dies', text: 'The leader’s host fails. Reads still work on followers; writes fail.', down: ['L'], flows: [{ from: 'orch', to: 'L', label: 'health?', color: 'red' }], badges: [{ node: 'app', text: 'writes failing', tone: 'bad' }] },
              { title: 'Failover', text: 'The manager picks the most caught-up follower, promotes it, repoints Follower 2 to it, and moves the DNS name / VIP. Typically 10–60 s of write downtime.', down: ['L'], flows: [{ from: 'orch', to: 'f1', label: 'promote', color: 'green' }, { from: 'f1', to: 'f2', label: 'WAL' }, { from: 'app', to: 'f1', label: 'INSERT' }], badges: [{ node: 'f1', text: 'new leader', tone: 'good' }] },
              { title: 'The async catch', text: 'Writes the old leader acknowledged but had not yet shipped are lost. If the old leader comes back it must rejoin as a follower, never as a second leader (split brain), so it is fenced off.', down: ['L'], badges: [{ node: 'L', text: 'last 200 ms lost', tone: 'bad' }, { node: 'f1', text: 'leader', tone: 'good' }], focus: ['L', 'f1'] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Synchronous', points: ['Leader waits for the follower to confirm before saying “committed”', 'No data loss on failover', 'Every write pays the follower’s latency; a slow follower stalls writes'] },
            { title: 'Asynchronous', points: ['Leader commits locally and ships the log later', 'Fast writes, follower problems don’t block', 'Failover can lose the last few writes; replicas lag'] },
            { title: 'Semi-synchronous', points: ['Wait for **at least one** follower to receive it, others async', 'MySQL semi-sync, Postgres `synchronous_standby_names = ANY 1`', 'The usual production compromise'] },
          ],
        },
        {
          type: 'table',
          head: ['Log format', 'What is shipped', 'Pros', 'Cons'],
          rows: [
            ['Statement-based', 'The SQL text: `UPDATE … SET seen = NOW()`', 'Compact', 'Non-deterministic functions (`NOW()`, `RAND()`, auto-increment races) can produce different results on replicas'],
            ['Row-based', 'The changed rows: before/after images', 'Exact, deterministic; great for CDC (Debezium reads it)', 'Bigger: one `UPDATE` of 1M rows ships 1M row images'],
            ['Mixed / physical', 'MySQL mixed mode; Postgres ships physical WAL bytes', 'Best of both / byte-exact copies', 'Physical WAL needs identical major versions'],
          ],
        },
        { type: 'p', text: '**Replication lag** is the delay between a write on the leader and it being visible on a follower. Normally milliseconds; under heavy writes, long transactions or a slow replica disk it can grow to minutes. Monitor it (`pg_stat_replication`, `Seconds_Behind_Master`) and design for it: read-your-writes, *monotonic reads* (pin a user to one replica so time does not go backwards), and routing critical reads to the leader.' },
        { type: 'p', text: '**When things fail**: if a **replica** dies, the load balancer or proxy stops sending reads to it; when it returns it catches up from the leader’s log (or is rebuilt from a snapshot if the log was recycled). If the **leader** dies, a follower is promoted (failover, shown above). Risks: losing un-replicated writes, and **split brain** where two nodes both think they are leader; prevented with consensus-based failover managers and fencing (cutting the old leader off).' },
        { type: 'p', text: '**Multi-leader** replication lets several nodes accept writes, typically one leader per region, replicating to each other asynchronously. Users get local-latency writes everywhere and a region can keep working while cut off. The price is **write conflicts**: two regions can change the same record at the same time.' },
        {
          type: 'iso',
          scene: {
            title: 'Multi-leader across regions: a write conflict',
            nodes: [
              { id: 'ua', kind: 'user', x: 0, y: 1.4, label: 'Ann', sub: 'New York', desc: 'Edits a shared document title from the US.' },
              { id: 'lus', kind: 'db', x: 4, y: 1.4, label: 'Leader US', sub: 'us-east', color: 'blue', desc: 'Accepts writes from US users locally (~5 ms).' },
              { id: 'ub', kind: 'user', x: 0, y: 6.4, label: 'Ben', sub: 'Berlin', desc: 'Edits the same title from Europe at the same moment.' },
              { id: 'leu', kind: 'db', x: 4, y: 6.4, label: 'Leader EU', sub: 'eu-west', color: 'purple', desc: 'Accepts writes from EU users locally. Replicates to the US leader asynchronously (~80 ms away).' },
            ],
            zones: [
              { id: 'rus', x: -0.8, y: 0.2, w: 6, d: 2.6, label: 'region us-east', color: 'blue' },
              { id: 'reu', x: -0.8, y: 5.2, w: 6, d: 2.6, label: 'region eu-west', color: 'purple' },
            ],
            edges: [{ from: 'ua', to: 'lus' }, { from: 'ub', to: 'leu' }, { from: 'lus', to: 'leu', dashed: true }],
            steps: [
              { title: 'Local writes everywhere', text: 'Each region has its own leader. Users write locally, so writes are fast even though the regions are an ocean apart.', focus: ['ua', 'lus', 'ub', 'leu'] },
              { title: 'Concurrent edits', text: 'Ann sets the title to “Q3 plan” in the US. Ben sets it to “Q3 roadmap” in the EU. Both get OK.', flows: [{ from: 'ua', to: 'lus', label: 'title=Q3 plan' }, { from: 'ub', to: 'leu', label: 'title=Q3 roadmap' }], badges: [{ node: 'lus', text: 'Q3 plan', tone: 'info' }, { node: 'leu', text: 'Q3 roadmap', tone: 'info' }] },
              { title: 'Replicate and collide', text: 'Each leader ships its change to the other. Now each has a conflicting value for the same field and must decide which wins.', flows: [{ from: 'lus', to: 'leu', label: 'Q3 plan' }, { from: 'leu', to: 'lus', label: 'Q3 roadmap' }], badges: [{ node: 'lus', text: 'CONFLICT', tone: 'bad' }, { node: 'leu', text: 'CONFLICT', tone: 'bad' }] },
              { title: 'Last-write-wins', text: 'LWW: keep the value with the later timestamp (Ben’s, by 3 ms). Both regions converge, but Ann’s edit silently disappears, and clock skew can pick the “wrong” winner.', badges: [{ node: 'lus', text: 'Q3 roadmap', tone: 'warn' }, { node: 'leu', text: 'Q3 roadmap', tone: 'warn' }, { node: 'ua', text: 'edit lost', tone: 'bad' }] },
              { title: 'Better merges', text: '**CRDTs** are data types that merge automatically without loss (counters add, sets union, text editors merge characters). **App-level** resolution keeps both versions and lets code or the user decide, like a git merge.', focus: ['lus', 'leu'], badges: [{ node: 'lus', text: 'merge, no loss', tone: 'good' }, { node: 'leu', text: 'merge, no loss', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Leaderless** replication (Dynamo, Cassandra, Riak) has no leader at all. The client (or a coordinator) sends each write to all N replicas and waits for W acknowledgements; reads ask R replicas and take the newest value. If **W + R > N**, the read and write sets overlap, so a read always includes at least one up-to-date copy. Stale replicas are fixed by *read repair* and background *anti-entropy*.' },
        { type: 'code', lang: 'python', title: 'quorum maths for N = 3', code: `
N = 3
W, R = 2, 2     # W + R = 4 > 3  -> every read overlaps the latest write
# W=3, R=1: fast reads, but any one dead node blocks writes
# W=1, R=1: fastest, but reads may be stale (eventual consistency)

# Cassandra: choose per query
session.execute(stmt, consistency_level=ConsistencyLevel.QUORUM)` },
        { type: 'table', head: ['Conflict resolution', 'How', 'Good for'], rows: [
          ['LWW (last write wins)', 'Highest timestamp wins, others discarded', 'Caches, “current status” fields where loss is OK'],
          ['CRDT', 'Mathematically mergeable types (G-counter, OR-set, RGA text)', 'Counters, carts, collaborative editing (Figma, Riak, Redis CRDB)'],
          ['App-level', 'Store siblings / both versions, resolve in code or ask the user', 'Business data where silent loss is unacceptable'],
        ] },
        { type: 'callout', tone: 'key', text: 'Leader–follower with async or semi-sync replication and automated failover is the right default. Reach for multi-leader or leaderless only for multi-region writes or extreme availability, and decide up front how conflicts are resolved.' },
      ],
    },
    {
      title: 'Partitioning / sharding',
      subtopics: ['Horizontal vs vertical partitioning', 'Range, hash, directory-based', 'Consistent hashing', 'Hot shards & three ways to handle them (split, key salting, dedicated shard)', 'Rebalancing & resharding', 'Federation'],
      blocks: [
        { type: 'p', text: 'Replication copies all data to every node, which does not help when the data or the write load is too big for one machine. **Partitioning** splits the data so each node holds only a part. When the parts live on different servers it is usually called **sharding**; each part is a **shard**.' },
        {
          type: 'compare',
          items: [
            { title: 'Horizontal partitioning (sharding)', points: ['Split **rows**: users 1–1M on shard 1, 1M–2M on shard 2', 'Every shard has the same schema', 'Scales data size and writes', 'The usual meaning of “sharding”'] },
            { title: 'Vertical partitioning', points: ['Split **columns or tables**: big `bio`/`avatar` columns in a separate table or DB', 'Hot narrow rows stay small and cacheable', 'Also: move whole tables to different DBs', 'Limited by the biggest single table'] },
          ],
        },
        { type: 'p', text: 'The **shard key** decides which shard a row lives on. Three ways to map key → shard: **range** (A–H on shard 1; good for range scans, prone to hot spots), **hash** (`hash(key) % N`; even spread, range scans hit every shard), and **directory-based** (a lookup table says where each key or tenant lives; maximum flexibility, but the directory must be fast and highly available). **Consistent hashing** (see the Scalability chapter’s ring diagram) is the hash variant that moves only ~1/N of keys when a shard is added; Cassandra and DynamoDB use it.' },
        {
          type: 'iso',
          scene: {
            title: 'Sharding: routing, a hot shard, and a split',
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 4.2, label: 'App', desc: 'Issues queries that include the shard key (user name here).' },
              { id: 'router', kind: 'gateway', x: 2.8, y: 4.2, label: 'Shard router', sub: 'Vitess / app lib', desc: 'Looks up which shard owns a key and forwards the query there.' },
              { id: 'map', kind: 'doc', x: 2.8, y: 1.2, label: 'Shard map', sub: 'key range → shard', desc: 'Small, highly available config (etcd / ZooKeeper / a table) that routers cache.' },
              { id: 's1', kind: 'db', x: 6.4, y: 1.2, label: 'Shard 1', sub: 'A – H', color: 'blue', desc: 'Owns users whose name starts with A–H.' },
              { id: 's2', kind: 'db', x: 6.4, y: 4.2, label: 'Shard 2', sub: 'I – P', color: 'green', desc: 'Owns I–P. Will become hot.' },
              { id: 's3', kind: 'db', x: 6.4, y: 7.2, label: 'Shard 3', sub: 'Q – Z', color: 'orange', desc: 'Owns Q–Z.' },
              { id: 's2b', kind: 'db', x: 9.2, y: 4.2, label: 'Shard 4', sub: 'M – P (split)', color: 'teal', appear: 3, desc: 'New shard created by splitting Shard 2’s range in half.' },
            ],
            zones: [
              { id: 'z1', x: 5.4, y: 0.2, w: 2, d: 2, label: 'shard 1', color: 'blue' },
              { id: 'z2', x: 5.4, y: 3.2, w: 2, d: 2, label: 'shard 2', color: 'green' },
              { id: 'z3', x: 5.4, y: 6.2, w: 2, d: 2, label: 'shard 3', color: 'orange' },
              { id: 'z4', x: 8.2, y: 3.2, w: 2, d: 2, label: 'shard 4', color: 'teal', appear: 3 },
            ],
            edges: [{ from: 'app', to: 'router' }, { from: 'router', to: 'map', dashed: true }, { from: 'router', to: 's1' }, { from: 'router', to: 's2' }, { from: 'router', to: 's3' }, { from: 'router', to: 's2b' }],
            steps: [
              { title: 'Range sharding', text: 'Users are split by the first letter of their name. The router caches the shard map: A–H → 1, I–P → 2, Q–Z → 3.', flows: [{ from: 'router', to: 'map', label: 'load map' }], focus: ['router', 'map', 's1', 's2', 's3'] },
              { title: 'Single-shard query', text: '`WHERE name = \'maya\'` contains the shard key, so the router sends it straight to Shard 2. The other shards never see it.', flows: [{ from: 'app', to: 'router', label: 'user maya' }, { from: 'router', to: 's2', label: 'SELECT' }], focus: ['app', 'router', 's2'] },
              { title: 'Hot shard', text: 'M-names are popular and a celebrity “Maya” joins. Shard 2 runs at 95% CPU while the others idle. Adding replicas will not help write load.', flows: [{ from: 'router', to: 's2', label: '×10', color: 'red', speed: 0.7 }], badges: [{ node: 's2', text: 'CPU 95%', tone: 'bad' }, { node: 's1', text: '20%', tone: 'good' }, { node: 's3', text: '25%', tone: 'good' }] },
              { title: 'Fix 1: split the range', text: 'Copy M–P to a new Shard 4, then flip the shard map. Shard 2 keeps I–L. Load is halved.', flows: [{ from: 's2', to: 's2b', label: 'copy M–P' }, { from: 'router', to: 'map', label: 'update' }], badges: [{ node: 's2', text: 'I – L', tone: 'good' }, { node: 's2b', text: 'M – P', tone: 'good' }] },
              { title: 'Hash sharding instead', text: 'With `hash(user_id) % 4`, users spread evenly from day one. But “all users who signed up today” now has to ask every shard and merge (scatter-gather).', flows: [{ from: 'router', to: 's1' }, { from: 'router', to: 's2' }, { from: 'router', to: 's3' }, { from: 'router', to: 's2b' }], badges: [{ node: 'router', text: 'scatter-gather', tone: 'warn' }] },
              { title: 'Directory: a dedicated shard', text: 'With a directory, one huge tenant (BigCorp) can be mapped to its own shard while thousands of small tenants share the others.', flows: [{ from: 'router', to: 'map', label: 'tenant 42?' }, { from: 'router', to: 's3', label: 'BigCorp' }], badges: [{ node: 's3', text: 'dedicated: BigCorp', tone: 'info' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Hot shard fix', 'How', 'When'],
          rows: [
            ['Split', 'Divide the hot shard’s range into two shards', 'Many moderately hot keys in one range'],
            ['Key salting', 'Append a random suffix: `celebrity#0..#9`. Writes spread over 10 shards; reads fetch all 10 and combine', 'One single key is too hot (a viral post’s like counter)'],
            ['Dedicated shard', 'Move one big tenant / key to its own hardware via the directory', 'A few whale customers dominate load'],
          ],
        },
        { type: 'p', text: '**Rebalancing & resharding**: as data grows, shards must move between machines. Never use `hash % N` with N = number of machines, because changing N moves almost everything. Instead create many more **logical partitions** than machines (e.g. 1024 partitions on 8 nodes) and move whole partitions; or use consistent hashing. A safe move is: copy a snapshot, stream ongoing changes, briefly pause writes for that partition, flip the map, resume. Tools like Vitess, Citus and CockroachDB automate this.' },
        { type: 'p', text: '**Federation** (functional partitioning) splits databases by *feature* rather than by row: a users DB, a products DB, an orders DB. Each is smaller and can scale independently, and teams own their data. Cross-database joins disappear, so the application or an API has to combine data.' },
        { type: 'code', lang: 'python', title: 'logical partitions make resharding cheap', code: `
NUM_PARTITIONS = 1024                      # fixed forever

def partition_of(user_id: int) -> int:
    return hash(user_id) % NUM_PARTITIONS  # never changes when machines change

# The only thing that changes is this small map (stored in etcd / a config table)
partition_to_node = {p: f"db-{p % 8}" for p in range(NUM_PARTITIONS)}

def node_for(user_id):
    return partition_to_node[partition_of(user_id)]
# Adding db-8 = moving some partitions and updating the map; keys never rehash.` },
        { type: 'callout', tone: 'warn', text: 'Choose the shard key from your most important query, and make sure it has many distinct, evenly used values. A bad shard key (country, status, created_date) is extremely expensive to change later.' },
      ],
    },
    {
      title: 'Scaling databases',
      subtopics: ['Read replicas & read/write splitting', 'Connection pooling', 'Database proxies & middleware (PgBouncer, ProxySQL, Vitess)', 'Materialised views', '7 strategies to scale a DB'],
      blocks: [
        { type: 'p', text: '**Read replicas & read/write splitting**: add followers and send `SELECT`s to them, writes to the primary. The split can live in app code (two connection pools), in the ORM (Rails `connects_to`, Django database routers), or in a proxy. Remember replica lag: reads that must see the user’s own just-made write go to the primary.' },
        { type: 'p', text: '**Connection pooling**: opening a database connection costs a TCP + TLS handshake + authentication, and in Postgres each connection is a whole OS process using ~5–10 MB. Fifty app pods × 20 connections = 1000 backends, and the DB spends its RAM on idle connections. A pool keeps a small set of open connections and lends them out per transaction.' },
        {
          type: 'iso',
          scene: {
            title: 'A database proxy: pooling + read/write split',
            nodes: [
              { id: 'a1', kind: 'container', x: 0, y: 1.2, label: 'App pod 1', desc: 'Each pod thinks it has 100 connections. They are cheap client connections to the proxy.' },
              { id: 'a2', kind: 'container', x: 0, y: 3.8, label: 'App pod 2', desc: 'Another pod. Auto-scaling adds more of these.' },
              { id: 'a3', kind: 'container', x: 0, y: 6.4, label: 'App pod 3', desc: 'Another pod.' },
              { id: 'px', kind: 'gateway', x: 3.2, y: 3.8, label: 'DB proxy', sub: 'PgBouncer / ProxySQL', desc: 'Accepts thousands of client connections, multiplexes them onto a few real DB connections, and routes by query type.' },
              { id: 'pri', kind: 'db', x: 6.6, y: 1.6, label: 'Primary', sub: 'writes', color: 'blue', desc: 'Handles all writes. Now sees ~20 connections instead of 300.' },
              { id: 'rep', kind: 'db', x: 6.8, y: 6, label: 'Replica', sub: 'reads', color: 'teal', desc: 'Read-only follower serving SELECTs.' },
            ],
            edges: [{ from: 'a1', to: 'px' }, { from: 'a2', to: 'px' }, { from: 'a3', to: 'px' }, { from: 'px', to: 'pri' }, { from: 'px', to: 'rep' }, { from: 'pri', to: 'rep', dashed: true }],
            steps: [
              { title: 'Connection storm', text: 'Without a pooler, 3 pods × 100 connections = 300 Postgres processes, mostly idle, eating RAM. Scale to 30 pods and the DB hits `max_connections`.', flows: [{ from: 'a1', to: 'pri', color: 'red' }, { from: 'a2', to: 'pri', color: 'red' }, { from: 'a3', to: 'pri', color: 'red' }], badges: [{ node: 'pri', text: '300 conns', tone: 'bad' }], focus: ['a1', 'a2', 'a3', 'pri'] },
              { title: 'Pool through a proxy', text: 'Pods connect to the proxy instead. In *transaction pooling* mode a real DB connection is borrowed only for the length of one transaction.', flows: [{ from: 'a1', to: 'px' }, { from: 'a2', to: 'px' }, { from: 'a3', to: 'px' }, { from: 'px', to: 'pri', label: '20 conns', color: 'green' }], badges: [{ node: 'pri', text: '20 conns', tone: 'good' }] },
              { title: 'Writes → primary', text: 'The proxy (ProxySQL query rules, or pgpool / app routing for Postgres) sends `INSERT/UPDATE/DELETE` and anything inside a write transaction to the primary.', flows: [{ from: 'a2', to: 'px', label: 'UPDATE' }, { from: 'px', to: 'pri', label: 'UPDATE' }], focus: ['a2', 'px', 'pri'] },
              { title: 'Reads → replica', text: 'Plain `SELECT`s are routed to the replica, taking most of the load off the primary.', flows: [{ from: 'a3', to: 'px', label: 'SELECT' }, { from: 'px', to: 'rep', label: 'SELECT' }], focus: ['a3', 'px', 'rep'] },
              { title: 'Lag-aware routing', text: 'If the replica falls 10 s behind, a good proxy stops sending it reads (ProxySQL `max_replication_lag`) and falls back to the primary until it catches up.', flows: [{ from: 'px', to: 'pri', label: 'SELECT', color: 'yellow' }], badges: [{ node: 'rep', text: 'lag 10s: skipped', tone: 'warn' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Proxy / middleware', 'Database', 'What it does'],
          rows: [
            ['PgBouncer', 'Postgres', 'Lightweight connection pooler (session / transaction / statement modes). No query routing.'],
            ['ProxySQL', 'MySQL', 'Pooling, read/write split by regex rules, query caching, failover awareness.'],
            ['Vitess', 'MySQL', 'Full sharding middleware (YouTube, Slack): VTGate routes queries to shards, handles resharding and failover.'],
            ['RDS Proxy, Citus, pgcat', 'Postgres / MySQL', 'Managed pooling; Citus shards Postgres; pgcat adds pooling + sharding + load balancing.'],
          ],
        },
        { type: 'p', text: 'A **materialised view** is a query whose result is stored as a table and refreshed periodically (or incrementally). Expensive aggregations (“revenue per merchant per day”) are computed once and then read like a normal table. The catch is freshness: the data is only as current as the last refresh.' },
        { type: 'code', lang: 'sql', title: 'a materialised view for a dashboard', code: `
CREATE MATERIALIZED VIEW daily_revenue AS
SELECT merchant_id, date_trunc('day', created_at) AS day, SUM(total) AS revenue
FROM orders GROUP BY 1, 2;

CREATE UNIQUE INDEX ON daily_revenue (merchant_id, day);

-- every 5 minutes from a cron job; CONCURRENTLY lets reads continue meanwhile
REFRESH MATERIALIZED VIEW CONCURRENTLY daily_revenue;` },
        {
          type: 'list',
          ordered: true,
          items: [
            '**Indexes and query tuning**: fix the slow queries first. Often 10× for free.',
            '**Vertical scaling**: a bigger instance with more RAM so the working set fits in the buffer pool.',
            '**Caching**: Redis in front of hot reads.',
            '**Read replicas**: scale reads horizontally.',
            '**Connection pooling / proxies**: stop wasting the DB on connections.',
            '**Materialised views & denormalisation**: precompute expensive reads.',
            '**Sharding** (and federation): split data when writes or size outgrow one primary. The last resort, because it is the hardest to undo.',
          ],
        },
        { type: 'callout', tone: 'key', text: 'Climb the list in order. Each step is cheaper and more reversible than the next; most products never need step 7.' },
      ],
    },
    {
      title: 'Storage engine internals',
      subtopics: ['Write-ahead log (WAL)', 'Building an LSM tree from scratch', 'Memtable, SSTable, compaction (Cassandra write path)', 'Bitcask (log-structured KV store)', 'Buffer pool & pages', 'Read / write / space amplification & the RUM conjecture'],
      blocks: [
        { type: 'p', text: 'The **storage engine** is the part of a database that actually puts bytes on disk and gets them back. Almost every engine starts with the same trick: the **write-ahead log (WAL)**. Before changing any data structure, append a description of the change to a sequential log and `fsync` it. Appends are fast even on spinning disks, and after a crash the engine replays the log to redo committed work and undo the rest. Replication (shipping the WAL) and point-in-time recovery reuse the same log.' },
        { type: 'p', text: '**Buffer pool & pages**: B-tree engines (Postgres, InnoDB) store tables and indexes in fixed-size **pages** (8 KB Postgres, 16 KB InnoDB). Pages are read into an in-memory **buffer pool**, changed there, and written back lazily by a background writer or at checkpoints; the WAL makes this safe. The buffer pool uses an LRU-like policy, and the ratio of reads served from it (hit ratio) is one of the most important DB health metrics. If your working set does not fit, every query becomes a disk read.' },
        { type: 'p', text: 'The **LSM tree** takes a different approach: never modify files in place. Here is the Cassandra / RocksDB **write path** with **memtable, SSTables and compaction**:' },
        {
          type: 'iso',
          scene: {
            title: 'LSM tree: write path, read path, compaction',
            nodes: [
              { id: 'cl', kind: 'server', x: 0, y: 3.6, label: 'Client', desc: 'Sends `PUT user:42 = {...}` and later `GET user:42`.' },
              { id: 'mem', kind: 'cache', x: 3, y: 1.4, label: 'Memtable', sub: 'sorted, in RAM', desc: 'An in-memory sorted structure (skip list / red-black tree). New writes land here.' },
              { id: 'wal', kind: 'disk', x: 3, y: 6.6, label: 'Commit log', sub: 'WAL, append-only', desc: 'Sequential log on disk so the memtable can be rebuilt after a crash.' },
              { id: 'sst1', kind: 'doc', x: 6.2, y: 0.4, label: 'SSTable 1', sub: 'L0, immutable', appear: 2, desc: 'Sorted String Table: an immutable file of sorted key-value pairs with a sparse index and a bloom filter.' },
              { id: 'sst2', kind: 'doc', x: 6.2, y: 3.2, label: 'SSTable 2', sub: 'L0, newer', appear: 3, desc: 'A newer flush. May contain newer versions of keys that are also in SSTable 1.' },
              { id: 'l1', kind: 'doc', x: 9.2, y: 1.8, label: 'SSTable L1', sub: 'compacted', color: 'green', appear: 5, desc: 'Result of merging older files: one version per key, deletes (tombstones) dropped, no overlap.' },
            ],
            edges: [{ from: 'cl', to: 'wal' }, { from: 'cl', to: 'mem' }, { from: 'mem', to: 'sst1' }, { from: 'mem', to: 'sst2' }, { from: 'sst1', to: 'l1' }, { from: 'sst2', to: 'l1' }],
            steps: [
              { title: '1. Append to the log', text: 'A write is first appended to the commit log: one sequential write, no seeking.', flows: [{ from: 'cl', to: 'wal', label: 'PUT user:42' }], focus: ['cl', 'wal'] },
              { title: '2. Insert into memtable', text: 'Then it goes into the sorted memtable in RAM, and the client gets OK. No existing file was touched, which is why LSM writes are so fast.', flows: [{ from: 'cl', to: 'mem', label: 'insert' }], badges: [{ node: 'cl', text: 'ACK', tone: 'good' }], focus: ['cl', 'mem'] },
              { title: '3. Flush to SSTable', text: 'When the memtable reaches ~64 MB it is written out in one go as an immutable, sorted SSTable. The matching log segment can be deleted.', flows: [{ from: 'mem', to: 'sst1', label: 'flush' }], badges: [{ node: 'mem', text: 'full: 64 MB', tone: 'warn' }] },
              { title: '4. More flushes', text: 'Writes keep coming; another flush creates SSTable 2. An update to user:42 does not modify SSTable 1: it just appears again, newer, in SSTable 2.', flows: [{ from: 'mem', to: 'sst2', label: 'flush' }], focus: ['mem', 'sst2', 'sst1'] },
              { title: '5. Read path', text: '`GET user:42` checks the memtable, then SSTables newest first. Each SSTable’s bloom filter answers “definitely not here” in memory, so most files are skipped.', flows: [{ from: 'cl', to: 'mem', label: 'GET' }, { from: 'mem', to: 'sst2', label: 'bloom: maybe' }], badges: [{ node: 'sst2', text: 'found', tone: 'good' }, { node: 'sst1', text: 'bloom: no', tone: 'info' }] },
              { title: '6. Compaction', text: 'In the background, overlapping SSTables are merge-sorted into a bigger file: newest version of each key kept, tombstones dropped, old files deleted. This keeps reads fast and reclaims space.', flows: [{ from: 'sst1', to: 'l1', label: 'merge' }, { from: 'sst2', to: 'l1', label: 'merge' }], badges: [{ node: 'l1', text: '1 version/key', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'building an LSM tree from scratch (toy)', code: `
import json, os

class TinyLSM:
    def __init__(self, limit=3):
        self.mem, self.sstables, self.limit = {}, [], limit
        self.wal = open("wal.log", "a")

    def put(self, k, v):
        self.wal.write(json.dumps([k, v]) + "\\n"); self.wal.flush()  # 1. durable log
        self.mem[k] = v                                               # 2. memtable
        if len(self.mem) >= self.limit:
            self.flush()

    def flush(self):                                   # 3. write a sorted, immutable file
        name = f"sst_{len(self.sstables)}.json"
        json.dump(sorted(self.mem.items()), open(name, "w"))
        self.sstables.append(name); self.mem = {}
        self.wal.truncate(0)

    def get(self, k):
        if k in self.mem: return self.mem[k]           # newest data first
        for name in reversed(self.sstables):           # then newest file to oldest
            for key, v in json.load(open(name)):       # real engines binary-search + bloom filter
                if key == k: return v
        return None
# Missing piece: compaction = merge files, keep newest value per key, delete old files.` },
        { type: 'p', text: '**Bitcask** (the engine behind Riak) is the simplest log-structured store and a good mental model. All writes are appended to a single active data file. An in-memory **hash table** (the *keydir*) maps every key to the file, offset and size of its latest value. A read is one hash lookup plus one disk seek. Old files are periodically merged to drop overwritten values. The limitation: every key must fit in RAM, and there are no range queries because the hash table is unordered.' },
        { type: 'p', text: '**Read, write and space amplification** measure how much extra work an engine does. *Read amplification*: disk reads per logical read (an LSM may check several SSTables). *Write amplification*: bytes written to disk per byte of user data (an LSM rewrites data during each compaction; a B-tree rewrites a whole 8 KB page to change 100 bytes). *Space amplification*: disk used ÷ live data (an LSM holds obsolete versions until compaction). The **RUM conjecture** says you can optimise for at most two of **R**ead, **U**pdate (write) and **M**emory/space overhead; improving one costs another.' },
        {
          type: 'table',
          head: ['Engine', 'Read amp', 'Write amp', 'Space amp', 'Sweet spot'],
          rows: [
            ['B+ tree (InnoDB, Postgres)', 'Low (3–4 pages)', 'Medium–high (page rewrites)', 'Medium (half-full pages)', 'Read-heavy OLTP, ranges'],
            ['LSM, leveled compaction (RocksDB)', 'Low–medium', 'High (data rewritten per level)', 'Low', 'Balanced, space-sensitive'],
            ['LSM, size-tiered (Cassandra default)', 'Medium–high', 'Low', 'High (up to 2× during compaction)', 'Write-heavy'],
            ['Bitcask', 'Very low (1 seek)', 'Low', 'Medium until merge; keys must fit in RAM', 'Small keyspace, point lookups'],
          ],
        },
        { type: 'callout', tone: 'analogy', text: 'A B-tree is a filing cabinet: you find the right folder and edit the page in place. An LSM is a notebook: you always write on the next empty line, and occasionally you rewrite the notebook neatly to remove crossed-out entries (compaction).' },
      ],
    },
    {
      title: 'Zero-downtime data changes',
      subtopics: ['Online schema migrations', 'Dual writes & backfill', 'Database migration between engines'],
      blocks: [
        { type: 'p', text: 'Schemas change constantly, but production cannot stop. The danger is that some DDL (adding a column with a default on old MySQL, changing a column type, adding an index without `CONCURRENTLY`) takes a **table lock** and blocks every query for minutes. Zero-downtime changes follow the **expand → migrate → contract** pattern: add the new shape alongside the old, move data and traffic gradually, then remove the old shape.' },
        { type: 'p', text: '**Online schema migrations** for big tables use tools that avoid long locks. **gh-ost** and **pt-online-schema-change** (MySQL) create a shadow copy of the table with the new schema, copy rows in small batches, replay ongoing changes (gh-ost reads the binlog), then atomically rename the tables. In Postgres, many changes are already online: `ADD COLUMN` without a volatile default is instant, and `CREATE INDEX CONCURRENTLY` builds without blocking writes.' },
        {
          type: 'iso',
          scene: {
            title: 'Expand / migrate / contract with dual writes and backfill',
            caption: 'Example: splitting `users.name` into `first_name` and `last_name` in a new table.',
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 3.6, label: 'App', sub: 'feature flags', desc: 'Behaviour is controlled by flags so each phase can be rolled back instantly.' },
              { id: 'old', kind: 'db', x: 3.6, y: 1.2, label: 'users', sub: 'old schema', color: 'slate', desc: 'Existing table, still the source of truth at the start.' },
              { id: 'new', kind: 'db', x: 3.6, y: 6, label: 'users_v2', sub: 'new schema', color: 'green', appear: 1, desc: 'New table (or new columns) with the target shape.' },
              { id: 'bf', kind: 'pipeline', x: 7.2, y: 3.6, label: 'Backfill job', sub: 'batches of 1k', appear: 2, desc: 'Copies historic rows old → new in small throttled batches, idempotently (upsert), so it can be stopped and resumed.' },
              { id: 'ver', kind: 'monitor', x: 7.2, y: 7.4, label: 'Verifier', sub: 'diff old vs new', appear: 3, desc: 'Compares rows or shadow-read results between old and new and reports mismatches.' },
            ],
            edges: [{ from: 'app', to: 'old' }, { from: 'app', to: 'new' }, { from: 'old', to: 'bf' }, { from: 'bf', to: 'new' }, { from: 'ver', to: 'new', dashed: true }, { from: 'ver', to: 'old', dashed: true }],
            steps: [
              { title: 'Start', text: 'All reads and writes use the old table.', flows: [{ from: 'app', to: 'old', label: 'read/write' }], focus: ['app', 'old'] },
              { title: 'Expand + dual write', text: 'Create `users_v2`. Deploy code that writes every change to **both** tables (old stays the source of truth). New and updated rows now exist in both.', flows: [{ from: 'app', to: 'old', label: 'write' }, { from: 'app', to: 'new', label: 'write', color: 'green' }], badges: [{ node: 'app', text: 'dual-write ON', tone: 'info' }] },
              { title: 'Backfill', text: 'A job copies all older rows that were never touched since dual-write started. Batched and throttled so it does not overload the DB or the replicas.', flows: [{ from: 'old', to: 'bf', label: 'read batch' }, { from: 'bf', to: 'new', label: 'upsert' }], badges: [{ node: 'bf', text: '43% done', tone: 'info' }] },
              { title: 'Verify', text: 'Compare the tables and shadow-read: serve from old, also read from new, log any difference. Fix bugs until mismatches are zero.', flows: [{ from: 'ver', to: 'old', label: 'compare' }, { from: 'ver', to: 'new', label: 'compare' }], badges: [{ node: 'ver', text: '0 mismatches', tone: 'good' }] },
              { title: 'Switch reads', text: 'Flip the flag: reads come from `users_v2`, which becomes the source of truth. Still dual-writing, so rollback is just flipping back.', flows: [{ from: 'app', to: 'new', label: 'read/write', color: 'green' }, { from: 'app', to: 'old', label: 'write' }], badges: [{ node: 'new', text: 'source of truth', tone: 'good' }] },
              { title: 'Contract', text: 'After a safe period, stop writing the old table, then drop it. Each step was small and reversible; there was never a big-bang moment.', flows: [{ from: 'app', to: 'new', label: 'read/write' }], down: ['old'], badges: [{ node: 'old', text: 'dropped', tone: 'bad' }] },
            ],
          },
        },
        { type: 'p', text: '**Dual writes & backfill** in short: dual writes keep *new* changes flowing into both places; backfill copies *historic* data; verification proves they agree. Dual writes from application code can diverge if one write fails, so many teams instead write to the old store only and use **change data capture (CDC)** to stream every change into the new one.' },
        { type: 'p', text: '**Database migration between engines** (MySQL → Postgres, Mongo → DynamoDB, on-prem → Aurora) uses the same skeleton at a bigger scale: take a consistent snapshot and bulk-load it, start CDC from the snapshot’s log position (Debezium, AWS DMS) to keep the target in sync, run shadow reads and data diffs, move read traffic gradually, then cut writes over during a short window (or with a dual-write layer) and keep reverse replication ready for rollback.' },
        { type: 'code', lang: 'sql', title: 'Postgres: safe vs unsafe changes', code: `
-- Safe: instant metadata change (no table rewrite)
ALTER TABLE users ADD COLUMN first_name text;

-- Safe: builds without blocking writes (slower, cannot run inside a transaction)
CREATE INDEX CONCURRENTLY idx_users_first_name ON users (first_name);

-- Dangerous on a big table: rewrites every row under an exclusive lock
-- ALTER TABLE users ALTER COLUMN id TYPE bigint;

-- Always guard against waiting forever behind a long query
SET lock_timeout = '3s';` },
        { type: 'callout', tone: 'sde', text: 'In code review, every migration should answer: does it lock the table, how long on the production row count, is it backward compatible with the currently deployed code, and how do we roll it back?' },
      ],
    },
  ],
  sde: [
    'Start every design doc’s data section with the access patterns (query, rate, latency target) and pick the store and indexes from them; default to Postgres unless a pattern clearly needs something else.',
    'Run `EXPLAIN ANALYZE` on any new query touching a large table, add composite / covering indexes that match `WHERE` + `ORDER BY`, and drop indexes that show zero scans.',
    'Hunt N+1 queries in code review: any loop that touches a lazy-loaded relation needs `select_related` / `include` / a batched `IN (...)`.',
    'Choose isolation and locking on purpose: `SELECT … FOR UPDATE` or a unique constraint for check-then-write rules, a `version` column for optimistic edits, and always retry on serialization or deadlock errors.',
    'Design for replica lag: route read-your-own-write paths to the primary, and watch replication lag alongside error rates on dashboards.',
    'Put a pooler (PgBouncer, RDS Proxy, ProxySQL) in front of the DB before scaling app pods; count `pods × pool size` against `max_connections`.',
    'Ship schema changes as expand → migrate → contract, with `CONCURRENTLY` indexes, `lock_timeout`, batched backfills and a rollback plan.',
    'On-call: when the DB is slow, check in order: top queries by total time, lock waits, connection count, replica lag, buffer-pool hit ratio and disk IOPS.',
  ],
  project: 'Model a ride-sharing DB, choose SQL vs NoSQL per entity, design indexes and shard key.',
  tools: 'Read: Designing Data-Intensive Applications (DDIA) ch. 2–7, Database Internals (Petrov)',
};

export default chapter;
