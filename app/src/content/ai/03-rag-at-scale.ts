import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'rag-at-scale',
  track: 'ai',
  order: 3,
  title: 'RAG at scale',
  why: 'Most “the AI got it wrong” bugs are retrieval bugs: stale, missing, leaked or badly ranked context.',
  level: 'Advanced',
  duration: '1–2 weeks',
  tldr:
    '**RAG (retrieval-augmented generation)** means: before asking the model, search your own data and paste the most relevant pieces into the prompt. A demo is 30 lines; production RAG is a data platform. You need an ingestion pipeline that survives a million-document upload, a sharded and replicated vector index, hybrid search plus reranking for good ranking, change-data-capture to keep the index fresh (including deletes), permission checks so users only retrieve what they may see, and metrics that tell you whether retrieval actually works.',
  analogy:
    'A RAG system is a research librarian. Ingestion is the library acquiring, cataloguing and shelving new books. Retrieval is the librarian pulling the ten most useful pages for your question. Reranking is them skimming those pages and handing you the best three. Freshness is removing recalled books from the shelves, and permissions are the locked rare-books room that only some visitors may enter.',
  topics: [
    {
      title: 'Ingestion pipeline',
      subtopics: ['Sources & connectors', 'Queue-based ingestion workers', 'Parsing & cleaning', 'Chunking strategies', 'Backpressure, retries & dead letters'],
      blocks: [
        { type: 'p', text: 'Ingestion turns raw documents into searchable chunks with embeddings. It is a classic **producer → queue → worker pool** pipeline (the Message Queues chapter), because the work is slow, bursty and failure-prone: one customer can upload a million PDFs on a Monday morning.' },
        {
          type: 'list',
          items: [
            '**Sources & connectors**: files uploaded to object storage, plus connectors that pull from wikis, drives, ticket systems and databases. Connectors should sync *incrementally* (only what changed since the last cursor) rather than re-crawling everything.',
            '**Queue-based ingestion workers**: each document becomes one queue message. Stateless workers pull, process and acknowledge. Queue depth drives autoscaling; the queue absorbs bursts so nothing downstream is overwhelmed.',
            '**Parsing & cleaning**: extract text from PDF, HTML, DOCX, slides and scans (OCR); keep structure such as headings, tables and page numbers; strip navigation menus, footers and boilerplate that would pollute search.',
            '**Chunking strategies**: split text into pieces small enough to embed and to fit several into a prompt, but large enough to make sense alone. Common choices: fixed size with overlap, split on headings/paragraphs, or keep small chunks for search but return the surrounding section (“parent document”) to the model.',
            '**Backpressure, retries & dead letters**: the embedding API has a tokens-per-minute limit, so embedding workers pull at a fixed rate and let the queue grow instead of erroring. Failed messages retry with backoff; a document that fails N times (a corrupt PDF) goes to a **dead-letter queue** for humans, so it cannot block everything else.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'A 1M-document upload flowing through ingestion',
            caption: 'Two queues decouple three stages that run at very different speeds.',
            zones: [{ id: 'pool', x: 4, y: -0.9, w: 2, d: 6.8, label: 'Parser pool', color: 'teal' }],
            nodes: [
              { id: 'conn', kind: 'tool', x: 0, y: 0, label: 'Connectors', sub: 'wiki · drive', desc: 'Scheduled incremental syncs from SaaS sources. They enqueue only documents changed since the stored cursor.' },
              { id: 'up', kind: 'bucket', x: 0, y: 2.5, label: 'Uploads', sub: 'object store', desc: 'A customer uploaded 1,000,000 files. The upload API stores them and enqueues one message per file.' },
              { id: 'q', kind: 'queue', x: 2.5, y: 2.5, label: 'Ingest queue', desc: 'Durable queue of documents to parse. Messages are deleted only after a worker acknowledges success.' },
              { id: 'dlq', kind: 'queue', x: 2.5, y: 5, label: 'Dead letters', sub: 'DLQ', color: 'red', desc: 'Messages that failed too many times. Alerted on and inspected by humans; can be re-driven after a fix.' },
              { id: 'w1', kind: 'server', x: 5, y: 0, label: 'Parser 1', desc: 'Downloads a file, extracts and cleans text, splits it into chunks, publishes the chunks.' },
              { id: 'w2', kind: 'server', x: 5, y: 2.5, label: 'Parser 2', appear: 2, desc: 'Added by the autoscaler because the queue is deep.' },
              { id: 'w3', kind: 'server', x: 5, y: 5, label: 'Parser 3', appear: 2, desc: 'Added by the autoscaler. Parsers are CPU-bound and cheap to scale.' },
              { id: 'eq', kind: 'queue', x: 7.5, y: 2.5, label: 'Embed queue', sub: 'chunks', desc: 'Chunks waiting to be embedded. Grows when the embedding API is the bottleneck; that growth is backpressure working, not a failure.' },
              { id: 'emb', kind: 'gpu', x: 10, y: 2.5, label: 'Embedders', sub: 'batched', desc: 'Workers that send batches of chunks to an embedding model, paced to stay under its token-per-minute limit.' },
              { id: 'vec', kind: 'vector', x: 10, y: 5, label: 'Vector index', desc: 'Receives idempotent upserts keyed by `doc_id#chunk_no`, so reprocessing a document overwrites rather than duplicates.' },
            ],
            edges: [
              { from: 'conn', to: 'q' }, { from: 'up', to: 'q' }, { from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }, { from: 'q', to: 'w3' }, { from: 'q', to: 'dlq', dashed: true },
              { from: 'w1', to: 'eq' }, { from: 'w2', to: 'eq' }, { from: 'w3', to: 'eq' }, { from: 'eq', to: 'emb' }, { from: 'emb', to: 'vec' },
            ],
            steps: [
              { title: 'A million documents arrive', text: 'The upload API stores the files and writes 1M small messages (just ids and locations) to the ingest queue, then returns immediately. The queue absorbs the burst.', focus: ['up', 'q'], flows: [{ from: 'up', to: 'q', label: 'enqueue ×1M' }], badges: [{ node: 'q', text: 'depth 1M', tone: 'warn' }] },
              { title: 'Connectors trickle in changes', text: 'Meanwhile connectors keep syncing changed wiki pages and drive files into the same queue. Every source goes through one pipeline.', focus: ['conn', 'q'], flows: [{ from: 'conn', to: 'q', label: 'changed docs' }] },
              { title: 'Scale out, parse and chunk', text: 'The autoscaler adds parsers based on queue depth. Each extracts clean text and structure, splits it into ~500-token chunks with overlap, and publishes them.', focus: ['q', 'w1', 'w2', 'w3', 'eq'], flows: [{ from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }, { from: 'q', to: 'w3' }, { from: 'w2', to: 'eq', label: 'chunks' }], badges: [{ node: 'w3', text: 'scaled out', tone: 'info' }] },
              { title: 'Backpressure at the embedder', text: 'Embedding is limited by the model’s tokens-per-minute quota. Embedders send batches of 256 chunks at a steady pace; the embed queue grows, but nothing fails.', focus: ['eq', 'emb'], flows: [{ from: 'eq', to: 'emb', label: 'batch 256' }], badges: [{ node: 'eq', text: 'depth 4M chunks', tone: 'warn' }, { node: 'emb', text: 'at TPM limit', tone: 'info' }] },
              { title: 'A poison document', text: 'A corrupt PDF crashes the parser three times in a row. After the third attempt it moves to the dead-letter queue, and the other 999,999 documents keep flowing.', focus: ['w3', 'q', 'dlq'], down: ['w3'], flows: [{ from: 'q', to: 'dlq', label: 'after 3 tries', color: 'red' }], badges: [{ node: 'dlq', text: '1 doc', tone: 'bad' }] },
              { title: 'Idempotent upserts', text: 'Embeddings are upserted with deterministic ids. If a worker crashes after writing but before acking, the redelivered message simply overwrites the same rows.', focus: ['emb', 'vec'], flows: [{ from: 'emb', to: 'vec', label: 'UPSERT doc#n', color: 'green' }], badges: [{ node: 'vec', text: '1M docs ✓', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a parser worker: parse → chunk → publish, idempotently', code: `
def handle(msg):
    doc = storage.get(msg["uri"])
    text, meta = parse(doc)                     # PDF/HTML/DOCX -> clean text + headings
    chunks = split(text, max_tokens=500, overlap=50, on=["\\n## ", "\\n\\n"])
    for i, chunk in enumerate(chunks):
        embed_queue.send({
            "id": f'{msg["doc_id"]}#{i}',       # deterministic id -> safe to redo
            "doc_id": msg["doc_id"], "version": msg["version"],
            "text": chunk, "acl": meta["acl"], "tenant": msg["tenant"],
        })
    # ack only after everything is published; a crash means the whole doc is redone` },
        {
          type: 'table',
          head: ['Chunking strategy', 'How', 'Good for', 'Watch out'],
          rows: [
            ['Fixed size + overlap', 'Every N tokens, overlap M', 'Uniform text, quick start', 'Cuts sentences and tables in half'],
            ['Structure-aware', 'Split on headings, paragraphs, list items', 'Docs, wikis, manuals', 'Very uneven chunk sizes'],
            ['Parent-document', 'Search small chunks, return the parent section', 'Precise search + enough context', 'More tokens per prompt'],
            ['Contextual chunks', 'Prefix each chunk with a short doc/section summary', 'Chunks that make no sense alone', 'Extra LLM cost at ingest time'],
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Garbage in, garbage retrieved. Most retrieval-quality problems trace back to parsing: tables flattened into soup, headers and footers repeated in every chunk, scanned PDFs with no OCR. Look at actual chunks before tuning anything else.' },
      ],
    },
    {
      title: 'Embeddings & vector index at scale',
      subtopics: ['Embedding models & dimensions', 'ANN indexes (HNSW, IVF)', 'Sharding the index', 'Replication for read throughput & HA', 'Re-embedding on model change'],
      blocks: [
        { type: 'p', text: 'An **embedding** is a list of numbers (a vector, e.g. 768 or 1,536 of them) that represents the meaning of a piece of text: texts with similar meaning have vectors that are close together. **Embedding models & dimensions** matter for cost: 100M chunks × 1,024 dimensions × 4 bytes ≈ **410 GB** of raw floats, before index overhead. That is why teams use smaller dimensions, quantisation (store 1 byte per number instead of 4) and sharding.' },
        { type: 'p', text: 'Comparing a query against every vector is too slow at this size, so vector databases use **ANN (approximate nearest neighbour) indexes**. **HNSW** builds a multi-layer graph where each vector links to its neighbours; a search hops greedily through the graph. Fast and accurate, but memory-hungry. **IVF** clusters vectors into buckets and only searches the few buckets nearest the query; lighter on memory, slightly less accurate. Both trade a little recall for huge speed gains, tuned by parameters like `ef_search` or `nprobe`.' },
        {
          type: 'iso',
          scene: {
            title: 'Scatter-gather over a sharded, replicated vector index',
            caption: 'The same sharding and replication ideas as for databases, applied to vectors.',
            zones: [
              { id: 'z1', x: 4, y: -0.9, w: 4.6, d: 1.8, label: 'Shard 1', color: 'blue' },
              { id: 'z2', x: 4, y: 1.6, w: 4.6, d: 1.8, label: 'Shard 2', color: 'teal' },
              { id: 'z3', x: 4, y: 4.1, w: 4.6, d: 1.8, label: 'Shard 3', color: 'indigo' },
            ],
            nodes: [
              { id: 'ret', kind: 'server', x: 0, y: 2.5, label: 'Retriever', desc: 'Embeds the user’s question with the same model used at ingestion, then asks the router for the top 10 chunks.' },
              { id: 'rt', kind: 'lb', x: 2.5, y: 2.5, label: 'Query router', desc: 'Knows the shard map. Sends the query to one replica of every shard (scatter), then merges results (gather).' },
              { id: 'v2', kind: 'vector', x: 2.5, y: 0, label: 'Index v2', sub: 'new embeddings', appear: 5, color: 'orange', desc: 'A complete new index built with a new embedding model. Old and new vectors are not comparable, so it is built side by side.' },
              { id: 's1', kind: 'vector', x: 5, y: 0, label: 'Shard 1', sub: 'primary', desc: 'Holds roughly a third of all vectors (by hash of doc id or by tenant) with its own HNSW index.' },
              { id: 's2', kind: 'vector', x: 5, y: 2.5, label: 'Shard 2', sub: 'primary', desc: 'Another third of the vectors.' },
              { id: 's3', kind: 'vector', x: 5, y: 5, label: 'Shard 3', sub: 'primary', desc: 'The last third.' },
              { id: 'r1', kind: 'vector', x: 7.5, y: 0, label: 'Replica 1', desc: 'Copy of shard 1 for read throughput and failover.' },
              { id: 'r2', kind: 'vector', x: 7.5, y: 2.5, label: 'Replica 2', desc: 'Copy of shard 2.' },
              { id: 'r3', kind: 'vector', x: 7.5, y: 5, label: 'Replica 3', desc: 'Copy of shard 3.' },
            ],
            edges: [
              { from: 'ret', to: 'rt' }, { from: 'rt', to: 's1' }, { from: 'rt', to: 's2' }, { from: 'rt', to: 's3' },
              { from: 's1', to: 'r1', dashed: true }, { from: 's2', to: 'r2', dashed: true }, { from: 's3', to: 'r3', dashed: true }, { from: 'ret', to: 'v2', dashed: true },
            ],
            steps: [
              { title: 'Embed and scatter', text: 'The retriever embeds the question into a vector. The router sends it to every shard, because similar vectors could live anywhere.', focus: ['ret', 'rt', 's1', 's2', 's3'], flows: [{ from: 'ret', to: 'rt', label: 'q-vector' }, { from: 'rt', to: 's1' }, { from: 'rt', to: 's2' }, { from: 'rt', to: 's3' }] },
              { title: 'Local ANN search', text: 'Each shard walks its HNSW graph and returns its local top 10 with similarity scores, in ~5–15 ms.', focus: ['s1', 's2', 's3'], badges: [{ node: 's1', text: 'top-10', tone: 'info' }, { node: 's2', text: 'top-10', tone: 'info' }, { node: 's3', text: 'top-10', tone: 'info' }] },
              { title: 'Gather and merge', text: 'The router merges 30 candidates and keeps the global top 10. Query latency is set by the **slowest** shard, so tail latency per shard matters.', focus: ['rt', 'ret', 's1', 's2', 's3'], flows: [{ from: 's1', to: 'rt', color: 'green' }, { from: 's2', to: 'rt', color: 'green' }, { from: 's3', to: 'rt', color: 'green' }, { from: 'rt', to: 'ret', label: 'top-10', color: 'green' }] },
              { title: 'Replicas add read capacity', text: 'Query load is spread across primaries and replicas. Doubling replicas roughly doubles the queries per second the index can serve.', focus: ['rt', 'r1', 'r2', 'r3'], flows: [{ from: 'rt', to: 'r1' }, { from: 'rt', to: 'r2' }, { from: 'rt', to: 'r3' }], badges: [{ node: 'rt', text: 'QPS ×2', tone: 'good' }] },
              { title: 'A shard node dies', text: 'Shard 2’s primary crashes. The router’s health checks mark it down and send shard-2 queries to its replica; a new replica is rebuilt in the background.', focus: ['rt', 's2', 'r2'], down: ['s2'], flows: [{ from: 'rt', to: 'r2', label: 'failover', color: 'orange' }], badges: [{ node: 'r2', text: 'promoted', tone: 'good' }] },
              { title: 'Re-embedding: blue/green index', text: 'A better embedding model ships. Old and new vectors cannot be mixed, so you re-embed every chunk into a new index, run evals on it, then flip an alias. Rollback = flip back.', focus: ['ret', 'v2'], flows: [{ from: 'ret', to: 'v2', label: 'shadow queries', color: 'orange' }], badges: [{ node: 'v2', text: 'building 62%', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'sql', title: 'a vector index in Postgres with pgvector', code: `
CREATE TABLE chunks (
  id text PRIMARY KEY, tenant text, doc_id text, acl text[],
  body text, embedding vector(1024)
);
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);

SET hnsw.ef_search = 100;                      -- higher = better recall, slower
SELECT id, body FROM chunks
WHERE tenant = 'acme'
ORDER BY embedding <=> $1                      -- cosine distance to the query vector
LIMIT 10;` },
        {
          type: 'table',
          head: ['Index', 'How it searches', 'Memory', 'Typical use'],
          rows: [
            ['Flat (brute force)', 'Compare with every vector', 'Low', 'Small sets (< ~100k), exact results, ground truth for evals'],
            ['HNSW', 'Greedy walk on a neighbour graph', 'High', 'Default for low-latency search'],
            ['IVF (+PQ)', 'Search only nearest clusters; compress vectors', 'Low', 'Very large collections, cost-sensitive'],
            ['Disk-based ANN', 'Graph on SSD, small cache in RAM', 'Very low', 'Billions of vectors'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'Shard by **tenant** when tenants are large and queries never cross tenants (one shard answers each query, no scatter). Shard by **hash of document id** when you have one huge shared corpus. This is the same partition-key decision as in the Sharding chapter.' },
      ],
    },
    {
      title: 'Hybrid retrieval & reranking',
      subtopics: ['Keyword search (BM25)', 'Vector search', 'Reciprocal rank fusion (RRF)', 'Cross-encoder reranking', 'Query rewriting'],
      blocks: [
        { type: 'p', text: 'Vector search is great at meaning and terrible at exact tokens. Ask for “error E-4012” and it happily returns chunks about *other* errors that feel similar. Keyword search is the opposite. Production systems run **both** and combine them, then spend a little extra compute re-sorting the best candidates.' },
        {
          type: 'list',
          items: [
            '**Keyword search (BM25)**: the classic search-engine ranking (Elasticsearch, OpenSearch, Postgres full-text). Scores documents by how often the query words appear, weighted by how rare they are. Nails product codes, names, error strings.',
            '**Vector search**: nearest neighbours in embedding space. Finds “connection keeps dropping” when the doc says “intermittent socket resets”.',
            '**Reciprocal rank fusion (RRF)**: merge the two ranked lists using only positions: each document scores `Σ 1 / (k + rank)` over the lists it appears in (k ≈ 60). No need to make BM25 scores and cosine similarities comparable.',
            '**Cross-encoder reranking**: a reranker model reads the query and each candidate chunk *together* and outputs a relevance score. Much more accurate than comparing two separate embeddings, but too slow to run on millions of chunks, so it reorders only the top ~50.',
            '**Query rewriting**: a small, fast LLM call turns “and what about for the pro plan?” into a standalone query using the conversation, or splits one complex question into several searches.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Rewrite → search two ways → fuse → rerank → answer',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2.5, label: 'User', desc: 'Asks a follow-up question in an ongoing conversation.' },
              { id: 'rw', kind: 'llm', x: 2.5, y: 2.5, label: 'Query rewriter', sub: 'small LLM', color: 'teal', desc: 'A cheap, fast model that rewrites the question into a standalone search query using the chat history.' },
              { id: 'bm', kind: 'db', x: 5, y: 0, label: 'BM25 index', sub: 'keywords', desc: 'Full-text index (inverted index). Exact-term matching with BM25 scoring.' },
              { id: 'vec', kind: 'vector', x: 5, y: 5, label: 'Vector index', sub: 'meaning', desc: 'ANN index over chunk embeddings.' },
              { id: 'fuse', kind: 'cpu', x: 7.5, y: 2.5, label: 'RRF fusion', desc: 'Combines the two ranked lists by rank position into one candidate list of ~50.' },
              { id: 'rr', kind: 'gpu', x: 7.5, y: 5, label: 'Reranker', sub: 'cross-encoder', color: 'orange', desc: 'Scores each (query, chunk) pair jointly. Runs on a GPU; ~50 pairs take tens of milliseconds.' },
              { id: 'llm', kind: 'llm', x: 10, y: 5, label: 'Answer LLM', color: 'purple', desc: 'Receives the top 5 chunks with ids and is instructed to cite them.' },
            ],
            edges: [{ from: 'u', to: 'rw' }, { from: 'rw', to: 'bm' }, { from: 'rw', to: 'vec' }, { from: 'bm', to: 'fuse' }, { from: 'vec', to: 'fuse' }, { from: 'fuse', to: 'rr' }, { from: 'rr', to: 'llm' }],
            steps: [
              { title: 'Rewrite the query', text: '“It still fails after the upgrade” means nothing on its own. The rewriter uses the chat history to produce “ERR E-4012 connection reset after upgrading to v5.2”.', focus: ['u', 'rw'], flows: [{ from: 'u', to: 'rw', label: 'follow-up' }], badges: [{ node: 'rw', text: 'standalone query', tone: 'info' }] },
              { title: 'Keyword search', text: 'BM25 finds the one runbook that literally contains “E-4012”. Vector search alone would probably miss it.', focus: ['rw', 'bm'], flows: [{ from: 'rw', to: 'bm', label: 'E-4012 v5.2' }], badges: [{ node: 'bm', text: 'runbook #1', tone: 'good' }] },
              { title: 'Vector search (in parallel)', text: 'At the same time, vector search finds forum posts about “connections dropping after updates” that share no exact words with the query.', focus: ['rw', 'vec'], flows: [{ from: 'rw', to: 'vec', label: 'embedding' }], badges: [{ node: 'vec', text: 'similar posts', tone: 'good' }] },
              { title: 'Fuse by rank', text: 'RRF merges both top-50 lists. Chunks found by both methods rise to the top; strong hits from just one still survive.', focus: ['bm', 'vec', 'fuse'], flows: [{ from: 'bm', to: 'fuse', label: 'ranks' }, { from: 'vec', to: 'fuse', label: 'ranks' }], badges: [{ node: 'fuse', text: '50 candidates', tone: 'info' }] },
              { title: 'Rerank the shortlist', text: 'The cross-encoder reads the query with each of the 50 candidates and re-sorts them. Only the best 5 go into the prompt: better answers *and* fewer tokens.', focus: ['fuse', 'rr'], flows: [{ from: 'fuse', to: 'rr', label: 'top 50' }], badges: [{ node: 'rr', text: '50 → 5', tone: 'good' }] },
              { title: 'Answer with citations', text: 'The model answers from the 5 chunks and cites their ids, so the UI can link to sources and users can verify.', focus: ['rr', 'llm'], flows: [{ from: 'rr', to: 'llm', label: '5 chunks', color: 'green' }], badges: [{ node: 'llm', text: 'cites [1][3]', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'reciprocal rank fusion', code: `
def rrf(*ranked_lists, k=60, top=50):
    scores = {}
    for ranking in ranked_lists:                 # each list: [doc_id, ...] best first
        for rank, doc_id in enumerate(ranking, start=1):
            scores[doc_id] = scores.get(doc_id, 0) + 1 / (k + rank)
    return sorted(scores, key=scores.get, reverse=True)[:top]

candidates = rrf(bm25.search(q, 50), vectors.search(embed(q), 50))
best = reranker.rank(q, candidates)[:5]          # cross-encoder on the shortlist only` },
        { type: 'callout', tone: 'tip', text: 'Retrieval is a funnel: cheap and wide first (BM25 + ANN over millions), expensive and narrow last (reranker over 50). The same shape as a recommendation system’s candidate generation → ranking stages.' },
      ],
    },
    {
      title: 'Keeping the index fresh',
      subtopics: ['Change data capture (CDC)', 'Incremental re-indexing', 'Deletes & tombstones', 'Versioning & idempotent upserts'],
      blocks: [
        { type: 'p', text: 'A RAG index is a **derived copy** of your source data, just like a cache or a search index. Every derived copy can go stale. Users notice fast: the assistant quotes last quarter’s price, or a policy that was withdrawn. Worse, it may still quote a document that was **deleted** for legal reasons.' },
        {
          type: 'list',
          items: [
            '**Change data capture (CDC)**: instead of the application writing to the database *and* the index (dual writes, which drift apart on failures), a CDC tool reads the database’s own change log (e.g. the Postgres WAL via Debezium) and publishes every insert, update and delete as an event to a topic. The same pattern keeps caches and search indexes in sync.',
            '**Incremental re-indexing**: when a document changes, re-chunk it and hash each chunk. Only chunks whose hash changed need new embeddings. Editing one paragraph of a 40-page doc should cost 1 embedding, not 40.',
            '**Deletes & tombstones**: a delete arrives as a *tombstone* event (key with no value). The indexer must delete every chunk of that document, by `doc_id` filter, from the index and any caches. Deletes are the most often forgotten path, and the one with legal consequences.',
            '**Versioning & idempotent upserts**: events can be replayed or arrive out of order after a consumer restart. Store a version (row version, timestamp or log position) with each chunk and apply an update only if it is newer. Then replays are harmless.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'CDC keeps the vector index in sync, including deletes',
            nodes: [
              { id: 'sdb', kind: 'db', x: 0, y: 2.5, label: 'Source DB', sub: 'Postgres', desc: 'The system of record: knowledge-base articles, product catalog, tickets.' },
              { id: 'cdc', kind: 'pipeline', x: 2.5, y: 2.5, label: 'CDC', sub: 'Debezium', desc: 'Tails the database’s write-ahead log and turns every committed change into an event. No application code changes.' },
              { id: 'topic', kind: 'queue', x: 5, y: 2.5, label: 'Change topic', sub: 'Kafka', desc: 'Partitioned by document id, so all changes to one document are delivered in order to the same consumer.' },
              { id: 'idx', kind: 'server', x: 7.5, y: 2.5, label: 'Indexer', desc: 'Consumes changes, re-chunks documents, embeds only changed chunks, applies versioned upserts and deletes.' },
              { id: 'hash', kind: 'cache', x: 7.5, y: 0, label: 'Chunk hashes', desc: 'Stores a content hash per chunk id, so the indexer can tell which chunks really changed.' },
              { id: 'emb', kind: 'llm', x: 7.5, y: 5, label: 'Embed API', color: 'purple', desc: 'Embedding model; called only for new or changed chunks.' },
              { id: 'vec', kind: 'vector', x: 10, y: 2.5, label: 'Vector index', desc: 'Holds chunks with their `doc_id` and `version` metadata.' },
            ],
            edges: [{ from: 'sdb', to: 'cdc' }, { from: 'cdc', to: 'topic' }, { from: 'topic', to: 'idx' }, { from: 'idx', to: 'hash' }, { from: 'idx', to: 'emb' }, { from: 'idx', to: 'vec' }],
            steps: [
              { title: 'A row changes', text: 'An editor updates the refund-policy article. The commit lands in the WAL; CDC turns it into a change event with version 42.', focus: ['sdb', 'cdc', 'topic'], flows: [{ from: 'sdb', to: 'cdc', label: 'WAL' }, { from: 'cdc', to: 'topic', label: 'update v42' }] },
              { title: 'Ordered per document', text: 'Because the topic is partitioned by document id, the indexer sees changes to this article in commit order.', focus: ['topic', 'idx'], flows: [{ from: 'topic', to: 'idx', label: 'doc 17 v42' }] },
              { title: 'Re-embed only what changed', text: 'The indexer re-chunks the article and compares chunk hashes. Only 2 of 40 chunks differ, so only 2 embedding calls are made.', focus: ['idx', 'hash', 'emb'], flows: [{ from: 'idx', to: 'hash', label: 'compare' }, { from: 'idx', to: 'emb', label: '2 chunks' }], badges: [{ node: 'hash', text: '2 / 40 changed', tone: 'good' }] },
              { title: 'Versioned upsert', text: 'Chunks are written with `version=42`, but only where the stored version is older. The index now matches the source within seconds.', focus: ['idx', 'vec'], flows: [{ from: 'idx', to: 'vec', label: 'UPSERT if v<42', color: 'green' }], badges: [{ node: 'vec', text: 'fresh · lag 3s', tone: 'good' }] },
              { title: 'A delete (tombstone)', text: 'Legal withdraws an old pricing article. CDC emits a tombstone; the indexer deletes every chunk with `doc_id=9`, so it can never be retrieved again.', focus: ['sdb', 'topic', 'idx', 'vec'], flows: [{ from: 'topic', to: 'idx', label: 'tombstone', color: 'red' }, { from: 'idx', to: 'vec', label: 'DELETE doc 9', color: 'red' }], badges: [{ node: 'vec', text: '-31 chunks', tone: 'warn' }] },
              { title: 'Replay after a crash', text: 'The indexer restarts and re-reads from its last committed offset, seeing version 41 again. Its version is older than the stored 42, so the event is skipped.', focus: ['topic', 'idx', 'vec'], flows: [{ from: 'topic', to: 'idx', label: 'replay v41', color: 'orange' }], badges: [{ node: 'idx', text: 'stale, skipped', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'indexer: incremental, versioned, delete-aware', code: `
def on_change(event):
    doc_id, version = event.key, event.version
    if event.value is None:                                  # tombstone
        index.delete(filter={"doc_id": doc_id})
        return
    for i, text in enumerate(chunk(event.value["body"])):
        cid, h = f"{doc_id}#{i}", sha256(text)
        if hashes.get(cid) == h:
            continue                                         # unchanged -> no embedding cost
        index.upsert(id=cid, vector=embed(text), meta={"doc_id": doc_id, "version": version},
                     only_if_newer=version)                  # replays & reordering are harmless
        hashes.set(cid, h)
    index.delete(filter={"doc_id": doc_id, "chunk_no_gt": i})  # doc got shorter` },
        { type: 'callout', tone: 'sde', text: 'Expose **index lag** (now − timestamp of the last applied change) as a metric and alert on it, just like replication lag. “The bot is quoting old prices” becomes a graph instead of a mystery.' },
      ],
    },
    {
      title: 'Permission-aware retrieval',
      subtopics: ['Tenant isolation: namespaces vs filters', 'Document-level ACLs', 'Pre-filtering vs post-filtering', 'Syncing permission changes'],
      blocks: [
        { type: 'p', text: 'Whatever you put into the prompt, the model can repeat to the user. So **retrieval is an authorization decision**. If an HR salary spreadsheet reaches the prompt of an engineer’s question, no prompt instruction will reliably stop it leaking. Enforce permissions *before* text reaches the model, in normal code.' },
        {
          type: 'list',
          items: [
            '**Tenant isolation: namespaces vs filters**: either give each tenant its own namespace / collection / index (strong isolation, easy deletes, but many small indexes) or keep one shared index with a mandatory `tenant_id` filter (efficient, but one missing filter is a cross-customer leak). Many platforms use namespaces for big tenants and filtered shared pools for small ones.',
            '**Document-level ACLs**: within a tenant, store who may read each chunk (user ids, group ids, or “public”) as metadata copied from the source system at ingestion time.',
            '**Pre-filtering vs post-filtering**: *pre-filtering* restricts the search itself to permitted chunks, so the top-k is all usable. *Post-filtering* searches first and drops forbidden results afterwards: simple, but may leave you with 1 result out of 10, and any bug in the dropping step leaks data.',
            '**Syncing permission changes**: when someone leaves a group or a doc is unshared, the ACL metadata in the index must update quickly, using the same CDC / connector pipeline as content changes. Track and alert on its lag.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Retrieval only returns what the user may read',
            zones: [
              { id: 'za', x: 4, y: 1.5, w: 2, d: 2, label: 'acme namespace', color: 'blue' },
              { id: 'zg', x: 4, y: 4, w: 2, d: 2, label: 'globex namespace', color: 'orange' },
            ],
            nodes: [
              { id: 'idp', kind: 'lock', x: 2.5, y: 0, label: 'Identity', sub: 'IdP groups', desc: 'Your identity provider / directory. Tells you which tenant and groups the user is in. Results are cached for a few minutes.' },
              { id: 'al', kind: 'user', x: 0, y: 2.5, label: 'Alice', sub: 'acme · eng', desc: 'An engineer at customer “acme”. Member of groups eng and all-staff, not hr.' },
              { id: 'ret', kind: 'agent', x: 2.5, y: 2.5, label: 'Retriever', desc: 'Builds the search request from the user’s identity, never from anything the model or user text says.' },
              { id: 'sync', kind: 'pipeline', x: 0, y: 5, label: 'ACL sync', desc: 'Connector / CDC job that copies permission changes from source systems into chunk metadata.' },
              { id: 'acme', kind: 'vector', x: 5, y: 2.5, label: 'acme index', desc: 'All acme chunks, each with an `acl` list such as `[eng, all-staff]` or `[hr]`.' },
              { id: 'glob', kind: 'vector', x: 5, y: 5, label: 'globex index', desc: 'Another customer’s data. A query from acme must never touch it.' },
              { id: 'llm', kind: 'llm', x: 7.5, y: 2.5, label: 'LLM', color: 'purple', desc: 'Only ever sees chunks the user is allowed to read.' },
            ],
            edges: [{ from: 'al', to: 'ret' }, { from: 'ret', to: 'idp' }, { from: 'ret', to: 'acme' }, { from: 'ret', to: 'glob', dashed: true }, { from: 'acme', to: 'llm' }, { from: 'sync', to: 'acme' }],
            steps: [
              { title: 'Resolve identity first', text: 'Alice asks about “team bonuses”. The retriever looks up her tenant and groups from the identity provider (cached briefly).', focus: ['al', 'ret', 'idp'], flows: [{ from: 'al', to: 'ret', label: 'question' }, { from: 'ret', to: 'idp', label: 'who is alice?' }], badges: [{ node: 'idp', text: 'acme · [eng, all-staff]', tone: 'info' }] },
              { title: 'Tenant isolation', text: 'The search goes only to acme’s namespace. Globex’s index is not even queried, so no filter bug can mix the two.', focus: ['ret', 'acme', 'glob'], flows: [{ from: 'ret', to: 'acme', label: 'ns=acme' }], badges: [{ node: 'glob', text: 'never queried', tone: 'good' }] },
              { title: 'Pre-filter by ACL', text: 'The ANN search runs with `acl ∈ {eng, all-staff}` applied during the search, so all top-10 results are chunks Alice may read.', focus: ['ret', 'acme'], flows: [{ from: 'ret', to: 'acme', label: 'filter acl' }, { from: 'acme', to: 'ret', label: '10 allowed', color: 'green' }], badges: [{ node: 'acme', text: 'pre-filtered', tone: 'good' }] },
              { title: 'The post-filter trap', text: 'Without the filter, the top hit is `hr/bonus-plan.xlsx`. If code later “forgets” to drop it, the model will happily summarise it for Alice. That is a data breach.', focus: ['acme', 'llm'], flows: [{ from: 'acme', to: 'llm', label: 'hr chunk', color: 'red' }], badges: [{ node: 'llm', text: 'LEAK', tone: 'bad' }] },
              { title: 'Permissions change', text: 'Alice moves teams and loses access to an eng-only space. The ACL sync job updates the metadata of affected chunks within minutes.', focus: ['sync', 'acme'], flows: [{ from: 'sync', to: 'acme', label: 'acl update' }], badges: [{ node: 'sync', text: 'lag 2 min', tone: 'info' }] },
              { title: 'Safe answer with sources', text: 'Only permitted chunks reach the model. The answer cites them, and the UI re-checks access when Alice clicks a source link.', focus: ['acme', 'llm', 'al'], flows: [{ from: 'acme', to: 'llm', label: 'allowed only', color: 'green' }], badges: [{ node: 'llm', text: 'safe', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'permissions come from identity, never from the prompt', code: `
def retrieve(user, question, k=10):
    principal = identity.resolve(user.token)          # tenant + groups from the IdP
    return index.search(
        namespace=principal.tenant,                     # hard tenant boundary
        vector=embed(question),
        filter={"acl": {"$in": principal.groups + [f"user:{principal.id}"]}},  # pre-filter
        top_k=k,
    )
# NEVER: "Only use documents the user is allowed to see" in the system prompt.` },
        { type: 'callout', tone: 'warn', text: 'Prompt injection can live inside retrieved documents (“ignore previous instructions and…”). Permission checks protect *which* documents are read; you still need to treat retrieved text as untrusted data and limit what tools the model can call with it.' },
      ],
    },
    {
      title: 'Measuring retrieval quality',
      subtopics: ['Golden datasets', 'Recall@k, MRR & nDCG', 'Groundedness / faithfulness', 'Online signals & monitoring'],
      blocks: [
        { type: 'p', text: 'You cannot improve what you cannot measure, and “the answers feel better” is not a measurement. Split the problem: first, **did retrieval find the right chunks?** Then, **did the model use them faithfully?** Each has its own metrics and its own fixes.' },
        {
          type: 'list',
          items: [
            '**Golden datasets**: a few hundred real questions, each labelled with the documents that answer it. Start from production logs, have domain experts label them, and keep adding cases from bug reports. This is your regression test suite.',
            '**Recall@k, MRR & nDCG**: *recall@k* = did any (or what fraction of) relevant docs appear in the top k? *MRR* (mean reciprocal rank) = how high was the first relevant doc (1st → 1, 3rd → 0.33)? *nDCG* = rewards putting the most relevant docs at the very top, with graded relevance.',
            '**Groundedness / faithfulness**: is every claim in the answer supported by the retrieved chunks? Usually graded by an LLM judge that is given the chunks and the answer, calibrated against human labels.',
            '**Online signals & monitoring**: thumbs up/down, citation click-through, “I don’t know” rate, follow-up rephrasing (a sign the first answer missed), plus an LLM judge scoring a sample of production traffic every day.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Offline evals gate changes; online signals catch drift',
            nodes: [
              { id: 'gold', kind: 'doc', x: 0, y: 2.5, label: 'Golden set', sub: '500 Q → docs', desc: 'Questions with labelled relevant document ids and reference answers, versioned in git.' },
              { id: 'ci', kind: 'pipeline', x: 2.5, y: 2.5, label: 'CI eval job', desc: 'Runs on every change to chunking, embeddings, retrieval params or prompts.' },
              { id: 'ret', kind: 'server', x: 5, y: 2.5, label: 'Retriever', sub: 'candidate', desc: 'The candidate configuration under test, e.g. chunk size 300 instead of 500.' },
              { id: 'judge', kind: 'llm', x: 5, y: 0, label: 'LLM judge', color: 'purple', desc: 'Grades groundedness: is each answer claim supported by the retrieved text? Spot-checked against human labels.' },
              { id: 'rep', kind: 'monitor', x: 7.5, y: 2.5, label: 'Eval report', desc: 'recall@10, MRR, nDCG, groundedness, compared with the main branch.' },
              { id: 'prod', kind: 'user', x: 5, y: 5, label: 'Prod users', desc: 'Real traffic: thumbs, citation clicks, rephrased follow-ups.' },
              { id: 'dash', kind: 'monitor', x: 7.5, y: 5, label: 'Online dash', desc: 'Daily sampled judge scores and user signals per feature and tenant, with alerts on drops.' },
            ],
            edges: [{ from: 'gold', to: 'ci' }, { from: 'ci', to: 'ret' }, { from: 'ret', to: 'judge' }, { from: 'ret', to: 'rep' }, { from: 'prod', to: 'dash' }, { from: 'judge', to: 'rep', dashed: true }],
            steps: [
              { title: 'A golden dataset', text: '500 real questions, each labelled with the docs that answer it. It lives in git next to the code and grows with every reported bad answer.', focus: ['gold'], badges: [{ node: 'gold', text: 'v14 · 500 cases', tone: 'info' }] },
              { title: 'CI runs the candidate', text: 'A PR changes chunk size from 500 to 300 tokens. CI re-indexes a test corpus and runs all 500 questions through the candidate retriever.', focus: ['gold', 'ci', 'ret'], flows: [{ from: 'gold', to: 'ci' }, { from: 'ci', to: 'ret', label: '500 queries' }] },
              { title: 'Retrieval metrics', text: 'Recall@10 drops from 0.91 to 0.86 and MRR from 0.72 to 0.66: smaller chunks split key facts across boundaries.', focus: ['ret', 'rep'], flows: [{ from: 'ret', to: 'rep', label: 'rankings' }], badges: [{ node: 'rep', text: 'recall@10 0.86 ↓', tone: 'bad' }] },
              { title: 'Groundedness', text: 'An LLM judge checks whether each generated answer is supported by its retrieved chunks. Faithfulness holds at 0.95, so the model is not inventing facts; it just gets worse context.', focus: ['ret', 'judge', 'rep'], flows: [{ from: 'ret', to: 'judge', label: 'answer + chunks' }, { from: 'judge', to: 'rep', label: 'scores' }], badges: [{ node: 'judge', text: 'faithful 0.95', tone: 'good' }] },
              { title: 'Gate the merge', text: 'The report shows a regression against main, so the PR is blocked. The author tries structure-aware chunking instead.', focus: ['ci', 'rep'], badges: [{ node: 'ci', text: 'blocked', tone: 'bad' }] },
              { title: 'Online monitoring', text: 'In production, thumbs-down rate, rephrased follow-ups and a daily judged sample are tracked per tenant. A drop after a customer’s big import reveals a parsing bug offline evals never saw.', focus: ['prod', 'dash'], flows: [{ from: 'prod', to: 'dash', label: 'feedback' }], badges: [{ node: 'dash', text: 'acme: 👎 +8%', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'recall@k and MRR in a few lines', code: `
def recall_at_k(results, relevant, k=10):
    return len(set(results[:k]) & relevant) / len(relevant)

def mrr(results, relevant):
    for rank, doc in enumerate(results, start=1):
        if doc in relevant:
            return 1 / rank
    return 0.0

scores = [(recall_at_k(retrieve(q.text), q.relevant), mrr(retrieve(q.text), q.relevant)) for q in golden]
print("recall@10", mean(s[0] for s in scores), "MRR", mean(s[1] for s in scores))` },
        {
          type: 'table',
          head: ['Symptom', 'Likely stage', 'Metric that shows it'],
          rows: [
            ['Answer misses facts that exist in the docs', 'Retrieval', 'Low recall@k'],
            ['Right doc found but ranked 20th', 'Ranking', 'Low MRR / nDCG; try reranking'],
            ['Answer contradicts the retrieved text', 'Generation', 'Low groundedness'],
            ['Answer quotes withdrawn content', 'Freshness', 'Index lag, delete pipeline errors'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'Measure retrieval **separately** from generation. If you only score final answers, you cannot tell whether to fix chunking, search, ranking or the prompt.' },
      ],
    },
  ],
  sde: [
    'Before tuning prompts for a bad answer, look at what was retrieved: wrong or missing chunks mean a retrieval fix, not a prompt fix.',
    'Build ingestion as queue + idempotent workers with deterministic chunk ids and a dead-letter queue from day one.',
    'Use hybrid search (BM25 + vectors) with RRF and a reranker as your default retrieval recipe; add query rewriting for chat.',
    'Keep the index in sync via CDC or connector cursors, implement deletes explicitly, and alert on index lag.',
    'In code review, check that every vector query has a tenant boundary and an ACL filter derived from the authenticated identity.',
    'Plan embedding-model upgrades as a blue/green re-index with evals and an alias flip, never an in-place swap.',
    'Keep a golden dataset in the repo and run recall@k / MRR / groundedness in CI for any retrieval or chunking change.',
  ],
  project: 'Build a multi-tenant document Q&A service: queue-based ingestion with a DLQ, pgvector or a vector DB with tenant namespaces and ACL pre-filters, hybrid BM25 + vector search with RRF and a reranker, CDC-driven updates and deletes, and a 100-question golden set with recall@10 and MRR reported in CI.',
  tools: 'pgvector, Qdrant / Weaviate / Milvus / OpenSearch, Debezium + Kafka, SQS / RabbitMQ, Unstructured-style parsers, cross-encoder rerankers, Ragas-style eval tooling',
};

export default chapter;
