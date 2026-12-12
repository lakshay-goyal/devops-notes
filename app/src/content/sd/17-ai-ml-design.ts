import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'ai-ml-design',
  track: 'sd',
  order: 17,
  title: 'AI / ML system design',
  why: 'Most new products in 2026 include an AI component.',
  level: 'Advanced',
  duration: '2–3 weeks',
  tldr:
    'An AI feature is still a normal distributed system: requests, caches, queues, databases and GPUs. What is new is a **model** in the middle that is slow, expensive, probabilistic and sometimes wrong. This chapter covers the fundamentals every SDE needs to reason about it: how models are trained and served, how recommendations and vector search work, what actually happens inside an LLM call, and how RAG, agents, serving and evaluation fit together. The dedicated AI System Design track goes much deeper on production architecture.',
  analogy:
    'Think of the model as a brilliant but expensive consultant billed by the word. Good system design means briefing them well (retrieval, prompts), not calling them for things a clerk can answer (caching, routing to smaller models), keeping them from saying something dangerous (guardrails), and checking their work (evaluation).',
  topics: [
    {
      title: 'ML system basics',
      subtopics: ['Training vs inference', 'Online vs batch inference', 'Feature store', 'Model registry', 'A/B testing models'],
      blocks: [
        { type: 'p', text: 'A machine-learning model is a function learned from data instead of written by hand. Its life has two very different halves. **Training** is the expensive, offline part: feed millions of labelled examples through the model and slowly adjust its numbers (weights) until predictions match the labels. It runs for hours or days on GPUs, a few times a week. **Inference** is the cheap, live part: take one new input and run it through the frozen weights to get a prediction, in milliseconds, millions of times a day. Training is like writing a textbook; inference is like looking something up in it.' },
        {
          type: 'iso',
          scene: {
            title: 'From training data to a live prediction',
            caption: 'Training happens offline and produces a versioned artefact. Inference serves it online or in batch, and A/B tests decide which version wins.',
            zones: [
              { id: 'off', x: -0.8, y: -0.6, w: 10, d: 4.6, label: 'Offline (hours)', color: 'slate' },
              { id: 'on', x: -0.8, y: 4.2, w: 7.4, d: 4.4, label: 'Online (milliseconds)', color: 'blue' },
            ],
            nodes: [
              { id: 'lake', kind: 'bucket', x: 0, y: 0.5, label: 'Data lake', sub: 'events + labels', desc: 'Raw history: clicks, purchases, and the outcome we want to predict (did the user click?). Usually Parquet files in S3.' },
              { id: 'train', kind: 'gpu', x: 2.6, y: 0.5, label: 'Training job', sub: 'GPUs, hours', color: 'purple', desc: 'Reads historical features + labels and fits the model weights. Runs on a schedule (e.g. nightly) or when data drifts.' },
              { id: 'reg', kind: 'box', x: 5.2, y: 0.5, label: 'Model registry', sub: 'v7 prod · v8 new', color: 'indigo', desc: 'Versioned store of trained models plus metadata: training data snapshot, metrics, who approved it, and which stage (staging / production) it is in. MLflow, SageMaker, Vertex.' },
              { id: 'fs', kind: 'db', x: 2.0, y: 3.4, label: 'Feature store', sub: 'offline + online', color: 'teal', desc: 'One definition of each feature (e.g. "orders in last 7 days"), computed once and served two ways: a big offline table for training and a low-latency key-value store (Redis/DynamoDB) for live inference.' },
              { id: 'batch', kind: 'pipeline', x: 7.8, y: 0.5, label: 'Batch scoring', sub: 'nightly', desc: 'Batch inference: score every user (or item) in one big job and write the results to a table. Cheap and simple when predictions can be a few hours old.' },
              { id: 'pred', kind: 'cache', x: 7.8, y: 3.0, label: 'Predictions', sub: 'precomputed', desc: 'Key-value table of batch results, e.g. `churn_risk:user42 = 0.81`. The app just reads it; no model in the request path.' },
              { id: 'user', kind: 'phone', x: 0, y: 6.2, label: 'Mobile app', desc: 'Asks for a live prediction, e.g. "is this payment fraud?" or "rank this feed".' },
              { id: 'ab', kind: 'gateway', x: 2.4, y: 6.2, label: 'A/B router', sub: 'hash(user) % 100', desc: 'Assigns each user deterministically to a model variant so the same user always sees the same model during the experiment.' },
              { id: 'mA', kind: 'server', x: 5.6, y: 4.6, label: 'Model v7', sub: 'control · 90%', color: 'green', desc: 'Current production model behind an inference server (TorchServe, Triton, a FastAPI app).' },
              { id: 'mB', kind: 'server', x: 5.6, y: 7.2, label: 'Model v8', sub: 'treatment · 10%', color: 'orange', appear: 3, desc: 'Candidate model pulled from the registry, serving a small slice of real traffic.' },
            ],
            edges: [
              { from: 'lake', to: 'train' }, { from: 'fs', to: 'train', dashed: true }, { from: 'train', to: 'reg' }, { from: 'reg', to: 'batch' }, { from: 'batch', to: 'pred' },
              { from: 'user', to: 'ab' }, { from: 'ab', to: 'mA' }, { from: 'ab', to: 'mB' }, { from: 'mA', to: 'fs', dashed: true }, { from: 'reg', to: 'mA', dashed: true },
            ],
            steps: [
              { title: 'Training (offline)', text: 'The training job reads months of history from the lake plus feature values from the offline feature store, fits the weights, and saves the result to the registry as **v8**.', focus: ['lake', 'train', 'fs', 'reg'], flows: [{ from: 'lake', to: 'train', label: 'rows' }, { from: 'fs', to: 'train', label: 'features' }, { from: 'train', to: 'reg', label: 'v8', color: 'purple' }], badges: [{ node: 'train', text: '6 h', tone: 'info' }] },
              { title: 'Batch inference', text: 'For predictions that can be a few hours stale (churn risk, "you may also like" emails), a nightly job scores **every** user and writes the answers to a table. The live app just does a key lookup.', focus: ['reg', 'batch', 'pred'], flows: [{ from: 'reg', to: 'batch', label: 'load v7' }, { from: 'batch', to: 'pred', label: '10M scores', speed: 2.2 }] },
              { title: 'Online inference', text: 'For predictions that depend on *right now* (fraud check on this payment), the app calls a model server. It fetches fresh features for user 42 from the **online** feature store and answers in ~20 ms.', focus: ['user', 'ab', 'mA', 'fs'], flows: [{ from: 'user', to: 'ab', label: 'score' }, { from: 'ab', to: 'mA' }, { from: 'mA', to: 'fs', label: 'GET user:42' }], badges: [{ node: 'mA', text: 'p99 20 ms', tone: 'good' }] },
              { title: 'Start an A/B test', text: 'v8 looked better offline, but offline metrics lie. The router sends 10% of users to v8, chosen by a hash of user ID so each person stays in one group.', focus: ['ab', 'mA', 'mB'], flows: [{ from: 'ab', to: 'mA', label: '90%' }, { from: 'ab', to: 'mB', label: '10%', color: 'orange' }] },
              { title: 'Compare business metrics', text: 'After a week, compare what matters (click-through, fraud caught, revenue) and guardrail metrics (latency, complaints). v8 wins by a statistically significant margin.', focus: ['mA', 'mB'], badges: [{ node: 'mA', text: 'CTR 4.1%', tone: 'info' }, { node: 'mB', text: 'CTR 4.4%', tone: 'good' }] },
              { title: 'Promote in the registry', text: 'v8 is marked **production** in the registry and rolled out to 100%. v7 stays in the registry, so rollback is one click.', focus: ['reg', 'mB'], flows: [{ from: 'reg', to: 'mB', label: 'promote', color: 'green' }], badges: [{ node: 'reg', text: 'prod = v8', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Online (real-time) inference', points: ['Model called inside the request', 'Uses fresh context: this cart, this payment', 'Needs low latency and always-on servers', 'Examples: fraud check, search ranking, LLM chat'] },
            { title: 'Batch inference', points: ['Model scores everything on a schedule', 'Results stored, app does a key lookup', 'Cheap, simple, easy to debug', 'Examples: churn scores, weekly email recs'] },
          ],
        },
        { type: 'p', text: 'The **feature store** fixes the most common ML bug in production: *training-serving skew*. If the data scientist computes "orders in the last 7 days" in SQL for training and an engineer re-implements it in Java for serving, the two will quietly differ and the model will underperform for no visible reason. A feature store defines the feature once and serves it from both an offline table and an online key-value store. The **model registry** is to models what a container registry is to images: versioned, immutable artefacts with metadata, so you always know which model is live and can roll back.' },
        { type: 'code', lang: 'python', title: 'deterministic A/B assignment', code: `
import hashlib

def variant(user_id: str, experiment: str, treatment_pct: int = 10) -> str:
    # Same user + same experiment -> same bucket every time, on every server
    h = int(hashlib.sha256(f"{experiment}:{user_id}".encode()).hexdigest(), 16)
    return "v8" if h % 100 < treatment_pct else "v7"

model = MODELS[variant("user-42", "ranker-2026-12")]
score = model.predict(features_for("user-42"))` },
        { type: 'callout', tone: 'key', text: 'Training is a batch job that produces a file; inference is a service that loads that file. Treat models like any other deployable artefact: versioned, tested, canaried and roll-back-able.' },
      ],
    },
    {
      title: 'Recommendation systems',
      subtopics: ['Candidate generation & ranking', 'Collaborative filtering', 'Embeddings'],
      blocks: [
        { type: 'p', text: 'A recommender answers "what should this user see next?" out of millions of items in about 100 ms. You cannot run a heavy model on 10 million items per request, so every large recommender is a **funnel**: a cheap **candidate generation** stage narrows millions to about a thousand, then an expensive **ranking** model scores those thousand carefully, and a final **re-ranking** pass applies business rules (diversity, no duplicates, no already-watched items).' },
        {
          type: 'iso',
          scene: {
            title: 'The recommendation funnel: millions to 20',
            caption: 'Cheap retrieval casts a wide net; an expensive model orders the catch.',
            nodes: [
              { id: 'u', kind: 'phone', x: 0, y: 3, label: 'Home screen', desc: 'The user opens the app; the client asks for a personalised feed.' },
              { id: 'api', kind: 'server', x: 2.4, y: 3, label: 'Rec service', desc: 'Orchestrates the funnel: calls candidate sources in parallel, merges, ranks, filters.' },
              { id: 'ann', kind: 'vector', x: 4.8, y: 0.6, label: 'Embedding ANN', sub: '~500 candidates', color: 'purple', desc: 'Finds items whose embedding is closest to the user’s embedding (two-tower model). Fast approximate nearest-neighbour search.' },
              { id: 'cf', kind: 'db', x: 4.8, y: 3, label: 'Co-occurrence', sub: 'people also liked', color: 'teal', desc: 'Collaborative filtering table: for each item, the items most often liked by the same users. Precomputed offline.' },
              { id: 'tr', kind: 'cache', x: 4.8, y: 5.4, label: 'Trending', sub: 'by region', desc: 'Popular-right-now items. Also the fallback for brand-new users with no history (cold start).' },
              { id: 'rank', kind: 'gpu', x: 7.2, y: 3, label: 'Ranker', sub: 'heavy model', color: 'orange', desc: 'A large model (gradient-boosted trees or a deep net) using hundreds of features per (user, item) pair to predict probability of click / watch / buy.' },
              { id: 'rr', kind: 'box', x: 9.6, y: 3, label: 'Re-rank', sub: 'rules + diversity', desc: 'Removes seen items, enforces variety (not 10 cat videos in a row), boosts fresh content, applies policy filters.' },
            ],
            edges: [
              { from: 'u', to: 'api' }, { from: 'api', to: 'ann' }, { from: 'api', to: 'cf' }, { from: 'api', to: 'tr' },
              { from: 'ann', to: 'rank' }, { from: 'cf', to: 'rank' }, { from: 'tr', to: 'rank' }, { from: 'rank', to: 'rr' },
            ],
            steps: [
              { title: 'Request', text: 'User 42 opens the home screen. The rec service has ~100 ms to pick 20 items out of 10 million.', focus: ['u', 'api'], flows: [{ from: 'u', to: 'api', label: 'GET /feed' }] },
              { title: 'Candidate generation (parallel)', text: 'Three cheap sources run at once: nearest neighbours of the user’s embedding, "people who liked X also liked Y", and trending items. Each returns a few hundred IDs in a few ms.', focus: ['api', 'ann', 'cf', 'tr'], flows: [{ from: 'api', to: 'ann', label: 'user vec' }, { from: 'api', to: 'cf', label: 'recent likes' }, { from: 'api', to: 'tr', label: 'region=IN' }] },
              { title: 'Merge ~1,000 candidates', text: 'Candidates are merged and de-duplicated. Recall matters here: if a great item is not in this set, no ranker can save it.', focus: ['ann', 'cf', 'tr', 'rank'], flows: [{ from: 'ann', to: 'rank' }, { from: 'cf', to: 'rank' }, { from: 'tr', to: 'rank' }], badges: [{ node: 'rank', text: '1,000 items', tone: 'info' }] },
              { title: 'Ranking', text: 'The heavy model scores each of the 1,000 with rich features (user history, item stats, time of day) and predicts P(watch). Precision matters here.', focus: ['rank'], badges: [{ node: 'rank', text: '~40 ms', tone: 'warn' }] },
              { title: 'Re-rank and return', text: 'Business rules shape the top 20: remove already-watched, add diversity, mix in a little exploration so new items get a chance.', focus: ['rank', 'rr', 'u'], flows: [{ from: 'rank', to: 'rr', label: 'top 100' }, { from: 'rr', to: 'u', label: '20 items', color: 'green' }], badges: [{ node: 'rr', text: 'top 20', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Collaborative filtering** recommends from *behaviour*, not content: "users similar to you liked this", or "items liked by the same people as this item". It needs no understanding of what an item is, which is its strength (it finds surprising links) and its weakness (it knows nothing about brand-new items or users, the *cold start* problem).' },
        { type: 'p', text: 'An **embedding** is a list of numbers (a vector, e.g. 128 floats) that places a thing in a "meaning space" where similar things sit close together. A *two-tower* model learns one tower that turns a user into a vector and another that turns an item into a vector, trained so that a user’s vector is close to items they engaged with. At serving time, "recommend" becomes "find the nearest item vectors to this user vector", which is exactly the vector search problem below.' },
        { type: 'code', lang: 'python', title: 'similarity between embeddings', code: `
import numpy as np

user  = np.array([0.9, 0.1, 0.4])   # learned: likes action, a bit of comedy
movie_a = np.array([0.8, 0.0, 0.5]) # action-comedy
movie_b = np.array([0.0, 0.9, 0.1]) # romance

def cosine(a, b):
    return a @ b / (np.linalg.norm(a) * np.linalg.norm(b))

print(cosine(user, movie_a))  # ~0.98 -> recommend
print(cosine(user, movie_b))  # ~0.15 -> skip` },
        { type: 'callout', tone: 'sde', text: 'When product asks for "personalised X", sketch the funnel first: which candidate sources, what ranking signal, which rules. Most of the engineering is in candidate sources, feature freshness and logging impressions correctly so the next model can learn.' },
      ],
    },
    {
      title: 'LLM fundamentals',
      subtopics: ['How LLMs work (tokens, attention, Q/K/V)', 'How LLM inference works (prefill, decode, KV cache)', 'Structure of an LLM chat'],
      blocks: [
        { type: 'p', text: 'A large language model does one thing: **given some text, predict the next token**. A *token* is a chunk of text, roughly ¾ of an English word (`"unbelievable"` might be `un` + `believ` + `able`). Text is split into token IDs, each ID is turned into an embedding vector, the vectors flow through dozens of transformer layers, and the last layer outputs a probability for every token in the vocabulary. Pick one, append it, repeat. Everything an LLM does, from chat to code, is this loop.' },
        { type: 'p', text: 'The key ingredient in each layer is **attention**: every token looks at the earlier tokens and decides which ones matter for understanding it. Each token produces three vectors. **Q (query)** is "what am I looking for?", **K (key)** is "what do I contain?", and **V (value)** is "what information do I pass on if you pick me". A token compares its Q with every earlier token’s K (a dot product = relevance score), turns the scores into weights, and takes the weighted sum of their Vs. In "The trophy didn’t fit in the suitcase because **it** was too big", attention is how `it` learns to point at `trophy`.' },
        { type: 'code', lang: 'python', title: 'attention for one token, in 6 lines', code: `
import numpy as np

def attend(q, K, V):
    # q: (d,)  K, V: (n_prev_tokens, d)
    scores  = K @ q / np.sqrt(len(q))        # how relevant is each earlier token?
    weights = np.exp(scores) / np.exp(scores).sum()   # softmax -> sums to 1
    return weights @ V                       # blend their values` },
        {
          type: 'iso',
          scene: {
            title: 'One LLM call: prefill, decode and the KV cache',
            caption: 'Prefill reads your whole prompt in one parallel pass; decode then writes one token at a time, reusing cached keys and values.',
            zones: [{ id: 'g', x: 3.6, y: 0.8, w: 2.6, d: 5.2, label: 'GPU', color: 'purple' }],
            nodes: [
              { id: 'prompt', kind: 'doc', x: 0, y: 2, label: 'Prompt', sub: '2,000 tokens', desc: 'System prompt + conversation + retrieved documents + the user’s question. All of it is input tokens you pay for.' },
              { id: 'tok', kind: 'cpu', x: 2.2, y: 2, label: 'Tokenizer', sub: 'text → IDs', desc: 'Splits text into token IDs using a fixed vocabulary (e.g. BPE with ~100k tokens). Runs on CPU, very fast.' },
              { id: 'gpu', kind: 'gpu', x: 4.8, y: 2, label: 'Transformer', sub: '80 layers', color: 'purple', desc: 'The model weights (e.g. 70B parameters ≈ 140 GB in 16-bit) sit in GPU memory. Every token passes through every layer.' },
              { id: 'kv', kind: 'cache', x: 4.8, y: 4.6, label: 'KV cache', sub: 'per request', color: 'orange', desc: 'Stores the K and V vectors of every token seen so far, for every layer, so they are not recomputed for each new token. Grows linearly with context length.' },
              { id: 'out', kind: 'doc', x: 7.4, y: 2, label: 'Output', sub: 'streamed', color: 'green', desc: 'Generated tokens are streamed back to the client one by one (server-sent events).' },
              { id: 'user', kind: 'browser', x: 9.6, y: 2, label: 'Chat UI', desc: 'Shows tokens as they arrive, which is why answers appear to type themselves.' },
            ],
            edges: [{ from: 'prompt', to: 'tok' }, { from: 'tok', to: 'gpu' }, { from: 'gpu', to: 'kv' }, { from: 'gpu', to: 'out' }, { from: 'out', to: 'user' }],
            steps: [
              { title: 'Tokenize', text: 'The 2,000-token prompt is turned into a list of integer IDs. Pricing, context limits and rate limits are all counted in these tokens.', focus: ['prompt', 'tok'], flows: [{ from: 'prompt', to: 'tok', label: 'text' }, { from: 'tok', to: 'gpu', label: '[791, 9341, ...]' }] },
              { title: 'Prefill: read the whole prompt at once', text: 'All 2,000 tokens go through the layers **in parallel** in one big matrix multiply. This is compute-bound and fast per token. Its duration is the **time to first token (TTFT)**.', focus: ['gpu', 'kv'], flows: [{ from: 'gpu', to: 'kv', label: 'K,V × 2,000', color: 'orange' }], badges: [{ node: 'gpu', text: 'prefill ~200 ms', tone: 'info' }] },
              { title: 'First token', text: 'The last position’s output gives probabilities for the next token; one is sampled (temperature controls how adventurous). It is streamed out immediately.', focus: ['gpu', 'out', 'user'], flows: [{ from: 'gpu', to: 'out', label: '"Sure"' }, { from: 'out', to: 'user' }] },
              { title: 'Decode: one token at a time', text: 'Each new token only computes its own Q, K, V and attends to the **cached** K/V of all previous tokens. Without the cache, every step would redo the whole prompt. Decode is limited by memory bandwidth, not compute.', focus: ['gpu', 'kv', 'out'], flows: [{ from: 'kv', to: 'gpu', label: 'read cache' }, { from: 'gpu', to: 'kv', label: '+1 K,V', color: 'orange' }, { from: 'gpu', to: 'out', label: '","' }], badges: [{ node: 'gpu', text: '~30 ms / token', tone: 'warn' }] },
              { title: 'The cache is the bottleneck', text: 'For a 70B model the KV cache is roughly 0.3 MB per token, so a 4k-token chat holds ~1.3 GB of GPU memory. GPU memory, not compute, caps how many chats one GPU can serve at once.', focus: ['kv'], badges: [{ node: 'kv', text: '1.3 GB / chat', tone: 'bad' }] },
              { title: 'Stop and free', text: 'Generation ends at an end-of-sequence token or `max_tokens`. The request’s KV cache is freed (or kept briefly for prompt caching) and the slot goes to the next request.', focus: ['out', 'user', 'kv'], flows: [{ from: 'out', to: 'user', label: '<eos>', color: 'green' }], badges: [{ node: 'kv', text: 'freed', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Phase', 'What it does', 'Bound by', 'Shows up as'],
          rows: [
            ['Prefill', 'Processes all input tokens in parallel, fills KV cache', 'GPU compute (FLOPs)', 'Time to first token; grows with prompt length'],
            ['Decode', 'Generates output tokens one by one', 'GPU memory bandwidth', 'Tokens/second while streaming; grows with output length'],
            ['KV cache', 'Remembers K/V of past tokens', 'GPU memory size', 'How many concurrent requests a GPU can hold'],
          ],
        },
        { type: 'p', text: 'A **chat** is not a special mode; it is just one long text with role markers. The API takes a list of messages, and the server formats them with a *chat template* into a single token sequence. The model is stateless: every turn you resend the whole conversation, which is why long chats get slower and more expensive, and why prompt caching (below) matters so much.' },
        { type: 'code', lang: 'python', title: 'structure of an LLM chat request', code: `
messages = [
  {"role": "system",    "content": "You are a support bot for Acme. Answer only from the docs."},
  {"role": "user",      "content": "How do I reset my password?"},
  {"role": "assistant", "content": "Go to Settings > Security > Reset."},   # earlier turn, resent
  {"role": "user",      "content": "And if I lost my email access?"},       # new turn
]
# Server renders this into ONE token stream, roughly:
# <|system|>You are...<|user|>How do I...<|assistant|>Go to...<|user|>And if...<|assistant|>
# ...and the model simply continues the text after the last <|assistant|> marker.` },
        { type: 'callout', tone: 'analogy', text: 'Prefill is a speed-reader swallowing the whole brief in one glance; decode is the same person writing the reply one word at a time while glancing back at sticky notes (the KV cache) instead of re-reading the brief.' },
      ],
    },
    {
      title: 'Vector search',
      subtopics: ['Embeddings & embedding model choice', 'ANN indexes: HNSW, IVF', 'Product quantization', 'Curse of dimensionality', 'Hybrid search (BM25 + vectors)'],
      blocks: [
        { type: 'p', text: 'Vector search finds the stored vectors closest to a query vector. Text, images and products are turned into **embeddings** by an *embedding model*, so "closest vector" means "most similar meaning": a search for "forgot my login" finds a doc titled "Resetting your password" even though no words match. Choosing the embedding model is a real design decision: **dimension** (384–3,072; bigger is more accurate but more memory), **domain** (general vs code vs legal vs multilingual), **max input length**, **cost and latency**, and whether you can self-host it. Use public benchmarks like MTEB as a starting point, then test on your own queries. Changing models later means re-embedding everything.' },
        { type: 'p', text: 'Comparing a query against 100 million vectors one by one (exact k-NN) is too slow, so we use **approximate nearest neighbour (ANN)** indexes that check a small fraction of vectors and accept missing a few true neighbours. *Recall@10* (how many of the true top 10 we found) is the quality metric you trade against speed.' },
        {
          type: 'iso',
          scene: {
            title: 'IVF + product quantization: search a few clusters, not everything',
            caption: 'Vectors are grouped into clusters offline. A query only scans the clusters nearest to it, using compressed codes, then re-scores the best few exactly.',
            zones: [{ id: 'idx', x: 6.2, y: -0.4, w: 2.2, d: 7, label: 'IVF index (1,024 clusters)', color: 'purple' }],
            nodes: [
              { id: 'q', kind: 'doc', x: 0, y: 3, label: 'Query', sub: '"forgot my login"', desc: 'The user’s search text.' },
              { id: 'emb', kind: 'llm', x: 2.4, y: 3, label: 'Embedding model', sub: '→ 768 floats', color: 'teal', desc: 'Turns the query into a 768-dimensional vector using the same model that embedded the documents (it must be the same model!).' },
              { id: 'cent', kind: 'box', x: 4.8, y: 3, label: 'Centroids', sub: '1,024 centres', color: 'indigo', desc: 'The centre point of each cluster, learned with k-means when the index was built. Small enough to compare against all of them.' },
              { id: 'c1', kind: 'vector', x: 7.2, y: 0.6, label: 'Cluster 17', sub: '~100k vectors', color: 'purple', desc: 'Vectors whose nearest centroid is #17, stored as compact PQ codes.' },
              { id: 'c2', kind: 'vector', x: 7.2, y: 3, label: 'Cluster 42', sub: '~100k vectors', color: 'purple', desc: 'Another nearby cluster: probed because nprobe=2.' },
              { id: 'c3', kind: 'vector', x: 7.2, y: 5.4, label: 'Cluster 903', sub: 'far away', color: 'slate', desc: 'Far from the query, never scanned. This is where the speed comes from, and where recall can be lost.' },
              { id: 'top', kind: 'server', x: 10.2, y: 1.6, label: 'Top-k', sub: 'exact re-score', desc: 'Takes the best few hundred approximate hits and re-scores them with full-precision vectors to return the final top 10.' },
            ],
            edges: [{ from: 'q', to: 'emb' }, { from: 'emb', to: 'cent' }, { from: 'cent', to: 'c1' }, { from: 'cent', to: 'c2' }, { from: 'cent', to: 'c3', dashed: true }, { from: 'c1', to: 'top' }, { from: 'c2', to: 'top' }],
            steps: [
              { title: 'Embed the query', text: 'The text becomes a 768-number vector using the same embedding model as the indexed documents.', focus: ['q', 'emb'], flows: [{ from: 'q', to: 'emb', label: 'text' }, { from: 'emb', to: 'cent', label: 'vec' }] },
              { title: 'Find nearest centroids', text: 'Compare the query to just 1,024 centroids (instead of 100M vectors) and pick the closest `nprobe` = 2 clusters.', focus: ['cent'], badges: [{ node: 'cent', text: '1,024 compares', tone: 'good' }] },
              { title: 'Scan only those clusters', text: 'Only clusters 17 and 42 are scanned: ~200k vectors, about 0.2% of the data. Cluster 903 is skipped entirely.', focus: ['cent', 'c1', 'c2', 'c3'], flows: [{ from: 'cent', to: 'c1', label: 'probe' }, { from: 'cent', to: 'c2', label: 'probe' }], badges: [{ node: 'c3', text: 'skipped', tone: 'info' }] },
              { title: 'Distances on compressed codes', text: 'With **product quantization**, each vector is stored as e.g. 96 bytes instead of 3 KB, and distances are computed from small lookup tables. 30× less memory, so the index fits in RAM.', focus: ['c1', 'c2'], badges: [{ node: 'c1', text: '3 KB → 96 B', tone: 'good' }, { node: 'c2', text: 'PQ codes', tone: 'info' }] },
              { title: 'Re-score and return', text: 'The best ~200 candidates are re-scored with full vectors to fix PQ’s rounding errors, and the top 10 are returned in a few ms.', focus: ['c1', 'c2', 'top'], flows: [{ from: 'c1', to: 'top' }, { from: 'c2', to: 'top' }], badges: [{ node: 'top', text: 'recall@10 ≈ 0.95', tone: 'good' }] },
              { title: 'The trade-off', text: 'If the true best match sits in a cluster just outside the probed ones, it is missed. Raise `nprobe` for better recall and slower queries; lower it for speed.', focus: ['c3', 'cent'], badges: [{ node: 'c3', text: 'missed match?', tone: 'warn' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'HNSW (graph)', points: ['Each vector links to a few close neighbours, in several layers like a skip list', 'Search starts at a sparse top layer, greedily hops closer, drops a layer, repeats', 'Best recall/latency; the default in pgvector, Qdrant, Weaviate', 'Memory-hungry (vectors + links), slower to build'] },
            { title: 'IVF (clusters)', points: ['k-means splits vectors into clusters; query probes the nearest few', 'Cheaper memory, fast to build, pairs well with PQ', 'Tune `nlist` (clusters) and `nprobe` (clusters scanned)', 'Recall drops near cluster boundaries'] },
            { title: 'Product quantization', points: ['Split a vector into e.g. 96 chunks, replace each chunk with the ID of its nearest "codebook" entry (1 byte)', '10–60× compression', 'Approximate distances, so re-rank the top results exactly', 'How billion-scale indexes (FAISS IVF-PQ) fit in RAM'] },
          ],
        },
        { type: 'p', text: 'The **curse of dimensionality** is why approximation is needed at all. In high dimensions, space is so vast that points spread out and the distance to your nearest and farthest neighbour become nearly equal, so tree-based tricks that work in 2-D or 3-D (k-d trees) stop pruning anything and degrade to a full scan. ANN indexes win by exploiting the fact that real embeddings are not uniformly random: they cluster around meaningful regions.' },
        { type: 'p', text: '**Hybrid search** combines vectors with classic keyword search (**BM25**, the ranking formula behind Elasticsearch/Lucene, which scores documents by how often rare query words appear). Vectors are great at meaning but bad at exact strings: error codes (`ERR_4012`), SKUs, names. BM25 is the opposite. Run both, then merge the two ranked lists, typically with **Reciprocal Rank Fusion** (RRF).' },
        { type: 'code', lang: 'python', title: 'reciprocal rank fusion: merge keyword + vector results', code: `
def rrf(*ranked_lists, k=60):
    scores = {}
    for results in ranked_lists:
        for rank, doc_id in enumerate(results):
            scores[doc_id] = scores.get(doc_id, 0) + 1 / (k + rank + 1)
    return sorted(scores, key=scores.get, reverse=True)

bm25_hits   = ["doc7", "doc2", "doc9"]   # exact match on "ERR_4012"
vector_hits = ["doc2", "doc5", "doc7"]   # similar meaning
print(rrf(bm25_hits, vector_hits))       # ['doc2', 'doc7', 'doc5', 'doc9']` },
        { type: 'callout', tone: 'tip', text: 'Under ~10 million vectors, `pgvector` with an HNSW index inside the Postgres you already run is usually enough. Reach for a dedicated vector DB when you need billions of vectors, heavy filtering at scale, or independent scaling.' },
      ],
    },
    {
      title: 'RAG',
      subtopics: ['Classic RAG', 'GraphRAG', 'Agentic RAG', 'Chunking strategies', 'RAG over millions of docs, reducing hallucinations'],
      blocks: [
        { type: 'p', text: '**Retrieval-Augmented Generation (RAG)** means: before asking the LLM, *look up* relevant passages from your own data and paste them into the prompt. The model did not see your company wiki during training and its knowledge has a cut-off date, so RAG is how you give it fresh, private, citable facts without retraining. **Classic RAG** is a fixed pipeline: chunk and embed documents offline; at query time embed the question, retrieve the top chunks, and ask the LLM to answer *using only those chunks*.' },
        {
          type: 'iso',
          scene: {
            title: 'Classic RAG: ingest once, retrieve on every question',
            caption: 'The top lane runs offline when documents change. The bottom lane runs on every user question.',
            zones: [
              { id: 'ing', x: -0.8, y: -0.6, w: 10.2, d: 4.4, label: 'Ingestion (offline)', color: 'slate' },
              { id: 'qry', x: -0.8, y: 4.0, w: 10.2, d: 3.4, label: 'Query path (~2 s)', color: 'blue' },
            ],
            nodes: [
              { id: 'docs', kind: 'doc', x: 0, y: 0.4, label: 'Company docs', sub: 'PDF, wiki', desc: 'Source documents. A sync job notices new or edited docs and re-ingests only those.' },
              { id: 'chunk', kind: 'pipeline', x: 2.4, y: 0.4, label: 'Chunker', sub: '~500 tokens', desc: 'Splits documents into passages small enough to retrieve precisely, keeping title and section headings as metadata.' },
              { id: 'emb', kind: 'llm', x: 4.8, y: 0.4, label: 'Embedder', color: 'teal', desc: 'Turns each chunk (and later, each question) into a vector.' },
              { id: 'vdb', kind: 'vector', x: 7.2, y: 0.4, label: 'Vector index', sub: 'pgvector HNSW', color: 'purple', desc: 'Stores chunk vectors + text + metadata (doc ID, permissions, updated_at).' },
              { id: 'kw', kind: 'db', x: 7.2, y: 2.8, label: 'BM25 index', sub: 'keywords', color: 'teal', desc: 'Keyword index for exact terms (product names, error codes). Used for hybrid retrieval.' },
              { id: 'user', kind: 'user', x: 0, y: 5.4, label: 'Customer', desc: 'Asks a support question in natural language.' },
              { id: 'app', kind: 'server', x: 2.4, y: 5.4, label: 'RAG service', desc: 'Orchestrates retrieval, re-ranking, prompt assembly and the LLM call. Enforces per-user document permissions.' },
              { id: 'rr', kind: 'box', x: 4.8, y: 5.4, label: 'Re-ranker', sub: 'cross-encoder', color: 'orange', desc: 'A small model that reads (question, chunk) pairs together and scores true relevance. Slower but much more accurate than vector distance alone.' },
              { id: 'llm', kind: 'llm', x: 7.2, y: 5.4, label: 'LLM', color: 'indigo', desc: 'Generates the answer from the question plus the top chunks, with citations.' },
            ],
            edges: [
              { from: 'docs', to: 'chunk' }, { from: 'chunk', to: 'emb' }, { from: 'emb', to: 'vdb' }, { from: 'chunk', to: 'kw', dashed: true },
              { from: 'user', to: 'app' }, { from: 'app', to: 'emb', dashed: true }, { from: 'app', to: 'vdb' }, { from: 'app', to: 'kw' }, { from: 'app', to: 'rr' }, { from: 'app', to: 'llm' },
            ],
            steps: [
              { title: 'Ingest', text: 'Each document is split into chunks, each chunk is embedded, and vectors land in the index along with the text and metadata like permissions and source URL.', focus: ['docs', 'chunk', 'emb', 'vdb', 'kw'], flows: [{ from: 'docs', to: 'chunk' }, { from: 'chunk', to: 'emb', label: 'chunks' }, { from: 'emb', to: 'vdb', label: 'vectors' }, { from: 'chunk', to: 'kw', label: 'terms' }] },
              { title: 'Question arrives', text: '"Why does my export fail with ERR_4012?" The service embeds the question with the same embedding model.', focus: ['user', 'app', 'emb'], flows: [{ from: 'user', to: 'app', label: 'question' }, { from: 'app', to: 'emb', label: 'embed' }] },
              { title: 'Hybrid retrieve', text: 'Fetch top 20 by vector similarity **and** top 20 by BM25 (which nails the literal `ERR_4012`), filtered to docs this customer may see, then merge with RRF.', focus: ['app', 'vdb', 'kw'], flows: [{ from: 'app', to: 'vdb', label: 'kNN 20' }, { from: 'app', to: 'kw', label: 'BM25 20' }], badges: [{ node: 'app', text: '~35 candidates', tone: 'info' }] },
              { title: 'Re-rank to the best 5', text: 'A cross-encoder reads each (question, chunk) pair and keeps the 5 truly relevant ones. Fewer, better chunks = cheaper prompt and fewer distractions.', focus: ['app', 'rr'], flows: [{ from: 'app', to: 'rr', label: '35 pairs' }, { from: 'rr', to: 'app', label: 'top 5', color: 'green' }] },
              { title: 'Generate with citations', text: 'The prompt says: answer only from these sources, cite them as [1]..[5], and say "I don’t know" if they don’t contain the answer.', focus: ['app', 'llm', 'user'], flows: [{ from: 'app', to: 'llm', label: 'prompt + 5 chunks' }, { from: 'llm', to: 'app', label: 'answer [2][4]' }, { from: 'app', to: 'user', color: 'green' }], badges: [{ node: 'llm', text: 'grounded', tone: 'good' }] },
              { title: 'Low confidence = refuse', text: 'If no chunk passes a relevance threshold, the service skips the LLM and says it could not find an answer (or hands off to a human). This one rule prevents many hallucinations.', focus: ['app', 'rr'], badges: [{ node: 'rr', text: 'max score 0.21', tone: 'warn' }, { node: 'app', text: 'escalate', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'the whole classic RAG loop', code: `
def answer(question, user):
    q_vec  = embed(question)
    hits   = rrf(vector_search(q_vec, k=20, acl=user.groups),
                 bm25_search(question, k=20, acl=user.groups))
    top    = rerank(question, hits)[:5]
    if not top or top[0].score < 0.3:
        return "I couldn't find this in our docs. Connecting you to support."
    sources = "\\n".join(f"[{i+1}] {c.text}" for i, c in enumerate(top))
    prompt = f"Answer ONLY from the sources and cite them.\\n{sources}\\n\\nQ: {question}"
    return llm(prompt)` },
        {
          type: 'table',
          head: ['Chunking strategy', 'How', 'Good for', 'Watch out'],
          rows: [
            ['Fixed size + overlap', 'Every 500 tokens, 50 overlap', 'Quick start, uniform text', 'Cuts sentences and tables in half'],
            ['Recursive / structural', 'Split by headings → paragraphs → sentences', 'Docs, wikis, Markdown', 'Uneven chunk sizes'],
            ['Semantic', 'Split where embedding similarity between sentences drops', 'Long flowing text', 'Slower ingestion'],
            ['Document-aware', 'Keep tables, code blocks, Q&A pairs intact', 'Manuals, API docs, FAQs', 'Needs per-format parsers'],
            ['Small-to-big (parent-child)', 'Retrieve small chunks, send their parent section to the LLM', 'Precise retrieval + enough context', 'More storage, more prompt tokens'],
          ],
        },
        {
          type: 'compare',
          items: [
            { title: 'GraphRAG', points: ['An LLM extracts entities and relations ("Service A depends on DB B") into a knowledge graph at ingest time', 'Communities of related entities get pre-written summaries', 'Answers "big picture" or multi-hop questions ("what are the main themes across all incidents?") that top-k chunks cannot', 'Expensive to build and keep updated'] },
            { title: 'Agentic RAG', points: ['An LLM agent decides *whether*, *where* and *how many times* to retrieve', 'Can rewrite the query, search several sources, read results, search again', 'Handles complex, multi-step questions', 'Slower, costlier, less predictable than a fixed pipeline'] },
          ],
        },
        { type: 'h', text: 'RAG over millions of documents' },
        {
          type: 'list',
          items: [
            '**Filter before you search**: tenant, product, language and permissions as metadata filters shrink the search space and prevent leaks between customers.',
            '**Shard the index** by tenant or by hash; use HNSW or IVF-PQ so it fits in memory; keep raw text in cheap storage and only vectors + IDs in the hot index.',
            '**Incremental ingestion**: process only changed docs from a change feed or queue, with idempotent upserts keyed by `doc_id + chunk_no`.',
            '**Two-stage retrieval** (cheap hybrid recall → expensive re-ranker) keeps quality high as the corpus grows and near-duplicates multiply.',
            '**Reduce hallucinations**: retrieve fewer but better chunks, instruct "answer only from sources", require citations and verify they exist, refuse on low retrieval scores, and measure *faithfulness* in evaluation.',
          ],
        },
        { type: 'callout', tone: 'key', text: 'Most bad RAG answers are **retrieval** failures, not LLM failures. When an answer is wrong, first look at which chunks were retrieved.' },
      ],
    },
    {
      title: 'Agents',
      subtopics: ['What an AI agent is', 'Tool use', 'Designing a deep-research agent at scale', 'Workflows vs agents'],
      blocks: [
        { type: 'p', text: 'An **AI agent** is an LLM running in a loop: it looks at the goal and what it has learned so far, decides the next action, calls a **tool** to perform it, reads the result, and repeats until it decides it is done. The LLM is the brain; tools are its hands. **Tool use** (function calling) works like this: you describe each tool with a name and a JSON schema, the model replies with a structured request like `search_docs({"query": "refund policy"})` instead of text, *your code* executes it and sends the result back as a new message. The model never runs anything itself, which is where you enforce permissions, timeouts and budgets.' },
        { type: 'code', lang: 'python', title: 'the agent loop', code: `
tools = [{"name": "web_search", "input_schema": {"query": "string"}},
         {"name": "fetch_url",  "input_schema": {"url": "string"}}]

messages = [{"role": "user", "content": "Compare pgvector and Qdrant for 50M vectors"}]
for step in range(20):                       # hard step budget: agents must stop
    reply = llm(messages, tools=tools)
    if reply.tool_call is None:
        return reply.text                    # model decided it is done
    result = run_tool(reply.tool_call)       # YOUR code runs it: auth, timeout, sandbox
    messages += [reply.as_message(), {"role": "tool", "content": result[:4000]}]
raise BudgetExceeded()` },
        {
          type: 'iso',
          scene: {
            title: 'A deep-research agent at scale',
            caption: 'A lead agent plans and delegates; many sub-agents research in parallel through a queue; results are stored outside the context window.',
            zones: [{ id: 'pool', x: 6.2, y: -0.2, w: 2.2, d: 7, label: 'Worker pool (autoscaled)', color: 'purple' }],
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 3, label: 'Analyst', desc: 'Asks a broad question that needs dozens of sources, e.g. "state of EU battery regulation in 2026".' },
              { id: 'lead', kind: 'agent', x: 2.4, y: 3, label: 'Lead agent', sub: 'plans + writes', color: 'indigo', desc: 'A strong model that breaks the question into sub-questions, tracks progress and writes the final report. Holds the budget.' },
              { id: 'q', kind: 'queue', x: 4.8, y: 3, label: 'Task queue', desc: 'Durable queue of research tasks, so work survives crashes and can be retried, rate-limited and scaled.' },
              { id: 'w1', kind: 'agent', x: 7.2, y: 0.6, label: 'Sub-agent 1', sub: 'regulations', color: 'purple', desc: 'A cheaper, faster model with its own small context, focused on one sub-question.' },
              { id: 'w2', kind: 'agent', x: 7.2, y: 3, label: 'Sub-agent 2', sub: 'market data', color: 'purple', desc: 'Researches a different sub-question in parallel.' },
              { id: 'w3', kind: 'agent', x: 7.2, y: 5.4, label: 'Sub-agent 3', sub: 'news', color: 'purple', desc: 'Another parallel worker.' },
              { id: 'web', kind: 'tool', x: 9.6, y: 1.8, label: 'Search + fetch', sub: 'tools', color: 'orange', desc: 'Web search and page-fetch tools, behind a rate limiter and a cache so repeated URLs are not fetched twice.' },
              { id: 'notes', kind: 'db', x: 4.8, y: 5.8, label: 'Findings store', sub: 'notes + sources', color: 'teal', desc: 'Sub-agents write compressed findings with source URLs here. The lead reads summaries, not raw pages, so its context window stays small.' },
            ],
            edges: [
              { from: 'u', to: 'lead' }, { from: 'lead', to: 'q' }, { from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }, { from: 'q', to: 'w3' },
              { from: 'w1', to: 'web' }, { from: 'w2', to: 'web' }, { from: 'w3', to: 'notes' }, { from: 'w2', to: 'notes', dashed: true }, { from: 'lead', to: 'notes', dashed: true },
            ],
            steps: [
              { title: 'Plan', text: 'The lead agent turns one vague question into 3–10 focused sub-questions and sets a budget (tokens, tool calls, wall-clock time).', focus: ['u', 'lead'], flows: [{ from: 'u', to: 'lead', label: 'question' }], badges: [{ node: 'lead', text: 'budget $2 · 10 min', tone: 'info' }] },
              { title: 'Fan out through a queue', text: 'Sub-questions become tasks on a durable queue. Workers pick them up in parallel, so 10 sub-questions take the time of 1.', focus: ['lead', 'q', 'w1', 'w2', 'w3'], flows: [{ from: 'lead', to: 'q', label: '3 tasks' }, { from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }, { from: 'q', to: 'w3' }] },
              { title: 'Each sub-agent loops on tools', text: 'Each worker runs its own agent loop: search, read pages, search again, until its sub-question is answered or its step budget runs out.', focus: ['w1', 'w2', 'web'], flows: [{ from: 'w1', to: 'web', label: 'search' }, { from: 'w2', to: 'web', label: 'fetch' }] },
              { title: 'Write findings, not raw pages', text: 'Workers store short summaries with citations in the findings store. Raw pages never reach the lead, keeping its context small and cheap.', focus: ['w2', 'w3', 'notes'], flows: [{ from: 'w3', to: 'notes', label: 'summary + URLs' }, { from: 'w2', to: 'notes', label: 'summary' }] },
              { title: 'A worker fails', text: 'Sub-agent 1 hits a timeout. Because the task lives in the queue, it is retried on another worker; the others are not affected.', focus: ['w1', 'q'], down: ['w1'], flows: [{ from: 'q', to: 'w2', label: 'retry task 1', color: 'orange' }], badges: [{ node: 'q', text: 'retry 1/3', tone: 'warn' }] },
              { title: 'Synthesise the report', text: 'The lead reads all findings, notices a gap, may dispatch one more task, then writes the report with citations and checks every claim maps to a source.', focus: ['lead', 'notes', 'u'], flows: [{ from: 'notes', to: 'lead', label: 'findings' }, { from: 'lead', to: 'u', label: 'report', color: 'green' }], badges: [{ node: 'lead', text: 'spent $1.40', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Workflow', points: ['**You** write the steps in code; the LLM fills in specific steps (classify, extract, summarise)', 'Predictable cost, latency and behaviour', 'Easy to test and debug', 'Use when the path is known: most production features'] },
            { title: 'Agent', points: ['The **LLM** decides the steps and when to stop', 'Handles open-ended tasks with unknown paths', 'Costlier, slower, can loop or go off-track', 'Use when flexibility is worth the unpredictability: research, coding, ops triage'] },
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Start with a workflow. Upgrade a step to an agent only when a fixed path really cannot handle the variety. Always give agents a step budget, a cost budget, tool allow-lists and human approval for irreversible actions (payments, deletes, emails).' },
      ],
    },
    {
      title: 'LLM serving at scale',
      subtopics: ['GPU capacity planning', 'Batching', 'Token-based rate limiting', 'Prompt caching', 'Model routing & fallbacks', 'Guardrails', 'Cost & latency trade-offs'],
      blocks: [
        { type: 'p', text: 'Whether you self-host models with vLLM or call a hosted API, production LLM traffic goes through an **LLM gateway**: one internal service that every team calls, which handles auth, token budgets, caching, routing, fallbacks, guardrails and cost tracking. It is the same idea as an API gateway, specialised for slow, expensive, token-metered calls.' },
        {
          type: 'iso',
          scene: {
            title: 'An LLM gateway in front of GPU pools',
            caption: 'Cheap checks first, cache second, the smallest capable model third, and a fallback for when a pool is unhealthy.',
            zones: [{ id: 'gpu', x: 6.2, y: -0.2, w: 2.2, d: 4.8, label: 'Self-hosted (vLLM)', color: 'purple' }],
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 3, label: 'Product service', desc: 'Any internal service that needs an LLM: support bot, summariser, search.' },
              { id: 'gw', kind: 'gateway', x: 2.4, y: 3, label: 'LLM gateway', sub: 'auth · budgets', color: 'blue', desc: 'Checks API key, counts tokens per team/user per minute, logs cost, and decides where the request goes.' },
              { id: 'cache', kind: 'cache', x: 2.4, y: 0.6, label: 'Response cache', sub: 'exact / semantic', desc: 'Returns a stored answer for an identical (or near-identical, by embedding) prompt. Great for FAQs; dangerous for personalised prompts.' },
              { id: 'guard', kind: 'firewall', x: 2.4, y: 5.6, label: 'Guardrails', sub: 'in + out', color: 'red', desc: 'Input checks (PII, prompt injection, banned topics) and output checks (toxicity, leaking secrets, schema validation).' },
              { id: 'router', kind: 'lb', x: 4.8, y: 3, label: 'Model router', desc: 'Sends easy requests to a small cheap model and hard ones to a large model; switches to a fallback on errors or overload.' },
              { id: 'small', kind: 'gpu', x: 7.2, y: 0.8, label: 'Small model', sub: '8B · pool A', color: 'green', desc: 'Fast and ~20× cheaper per token. Handles classification, extraction, simple Q&A.' },
              { id: 'big', kind: 'gpu', x: 7.2, y: 3.4, label: 'Large model', sub: '70B · pool B', color: 'purple', desc: 'Better reasoning, slower and expensive. Uses continuous batching and prefix caching.' },
              { id: 'ext', kind: 'cloud', x: 7.2, y: 6, label: 'Fallback API', sub: 'other provider', color: 'slate', desc: 'A hosted model from another provider, used when a self-hosted pool is down or saturated.' },
            ],
            edges: [
              { from: 'app', to: 'gw' }, { from: 'gw', to: 'cache' }, { from: 'gw', to: 'guard' }, { from: 'gw', to: 'router' },
              { from: 'router', to: 'small' }, { from: 'router', to: 'big' }, { from: 'router', to: 'ext', dashed: true },
            ],
            steps: [
              { title: 'Token-based rate limit', text: 'LLM cost scales with tokens, not requests, so the gateway limits **tokens per minute** per team. A 50k-token request uses 50× the budget of a 1k one. Over budget → `429`.', focus: ['app', 'gw'], flows: [{ from: 'app', to: 'gw', label: '~3k tokens' }], badges: [{ node: 'gw', text: 'team: 41k / 100k TPM', tone: 'info' }] },
              { title: 'Input guardrails', text: 'Before spending GPU time, cheap checks scan for PII to redact, prompt-injection patterns and disallowed topics.', focus: ['gw', 'guard'], flows: [{ from: 'gw', to: 'guard', label: 'check' }, { from: 'guard', to: 'gw', label: 'ok', color: 'green' }] },
              { title: 'Cache lookup', text: 'Identical prompt seen 2 minutes ago? Return the stored answer for $0 in 5 ms. Separately, **prompt (prefix) caching** reuses the KV cache of a shared system prompt so only the new suffix is prefilled.', focus: ['gw', 'cache'], flows: [{ from: 'gw', to: 'cache', label: 'GET hash' }], badges: [{ node: 'cache', text: 'MISS', tone: 'bad' }] },
              { title: 'Route by difficulty', text: 'A classifier (or a simple rule) says this is a short extraction task → small model. Most traffic can go to small models, saving most of the bill.', focus: ['router', 'small', 'big'], flows: [{ from: 'gw', to: 'router' }, { from: 'router', to: 'small', label: 'easy', color: 'green' }], badges: [{ node: 'small', text: 'batch 64', tone: 'good' }] },
              { title: 'Fallback when a pool fails', text: 'A hard request goes to the large pool, but it is overloaded and timing out. The router retries once, then falls back to the external provider.', focus: ['router', 'big', 'ext'], down: ['big'], flows: [{ from: 'router', to: 'ext', label: 'fallback', color: 'orange' }], badges: [{ node: 'ext', text: 'served', tone: 'good' }] },
              { title: 'Output guardrails + stream', text: 'The response is checked (valid JSON? no leaked secrets?), streamed back, and its tokens and cost are logged per team.', focus: ['gw', 'guard', 'app'], flows: [{ from: 'gw', to: 'guard', label: 'output' }, { from: 'gw', to: 'app', label: 'stream', color: 'green' }], badges: [{ node: 'gw', text: '$0.004 logged', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Batching** is the biggest lever for GPU efficiency. During decode, a GPU spends most of its time reading weights from memory; processing 64 requests in the same pass costs barely more than processing 1, because the weights are read once. Old-style *static batching* waits for a full batch and for the slowest request to finish. **Continuous batching** (vLLM, TGI) adds new requests and removes finished ones at every decode step, and *PagedAttention* stores KV caches in small pages like OS virtual memory so many requests fit without fragmentation.' },
        { type: 'h', text: 'GPU capacity planning, back of the envelope' },
        { type: 'code', lang: 'python', title: 'how many GPUs for a support bot?', code: `
daily_users     = 1_000_000
req_per_user    = 5
peak_factor     = 3
out_tokens      = 300            # per answer
peak_rps        = daily_users * req_per_user / 86_400 * peak_factor   # ~174 req/s
peak_out_tok_s  = peak_rps * out_tokens                                # ~52k tokens/s

# Measure this on your model + GPU with a load test; ballpark for an 8B model
# on one modern GPU with continuous batching:
tok_s_per_gpu   = 2_500
gpus = peak_out_tok_s / tok_s_per_gpu * 1.3   # 30% headroom -> ~27 GPUs
# Also check memory: weights + KV cache for (concurrent requests x context length) must fit.` },
        {
          type: 'table',
          head: ['Lever', 'Lowers cost?', 'Lowers latency?', 'Costs you'],
          rows: [
            ['Smaller / distilled model', 'Yes, a lot', 'Yes', 'Some quality'],
            ['Bigger batches', 'Yes', 'No (each request waits a bit more)', 'Higher per-token latency'],
            ['Prompt (prefix) caching', 'Yes (cached input tokens are cheaper)', 'Yes (shorter prefill)', 'Keep the stable part of the prompt first'],
            ['Response cache', 'Yes', 'Yes', 'Stale or wrong-user answers if keyed badly'],
            ['Shorter prompts / fewer RAG chunks', 'Yes', 'Yes (faster prefill)', 'Risk of missing context'],
            ['Streaming', 'No', 'Perceived latency, yes', 'Harder to apply output guardrails'],
            ['Quantization (8-bit / 4-bit)', 'Yes (fewer GPUs)', 'Often yes', 'Small quality loss'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'Put every LLM call in your company behind one gateway client. It gives you per-feature cost dashboards, one place to add fallbacks and guardrails, and the ability to swap models without touching product code.' },
      ],
    },
    {
      title: 'Evaluation',
      subtopics: ['Offline eval sets', 'LLM-as-judge (G-Eval)', 'Monitoring LLM apps in production'],
      blocks: [
        { type: 'p', text: 'LLM outputs are free text and non-deterministic, so `assertEquals` does not work. Yet a one-word prompt change can quietly break 10% of answers. **Evaluation** is the unit-test suite of AI features. An **offline eval set** (golden set) is a few hundred real questions with expected answers or grading criteria, covering common cases, tricky edge cases and past failures. Every prompt, model or retrieval change runs against it before shipping, and the score is compared with the current version.' },
        { type: 'p', text: '**LLM-as-judge** uses a strong model to grade outputs against a rubric, because humans are too slow to grade thousands of answers per change. **G-Eval** is a well-known recipe: give the judge clear criteria (e.g. *faithfulness*: is every claim supported by the sources?), ask it to reason step by step, and output a score from 1 to 5. Judges have biases (favouring longer answers, their own style, the first option shown), so calibrate them against a few dozen human-graded examples and use simple code checks where possible (valid JSON, citation exists, contains the order ID).' },
        {
          type: 'iso',
          scene: {
            title: 'Eval gate before shipping, monitoring after',
            caption: 'Offline: a golden set and a judge block bad changes. Online: traces and user feedback catch what the golden set missed, and feed back into it.',
            zones: [
              { id: 'ci', x: -0.8, y: -1, w: 10, d: 4.6, label: 'CI: offline eval', color: 'slate' },
              { id: 'prod', x: 1.4, y: 3.8, w: 7.8, d: 3.2, label: 'Production', color: 'green' },
            ],
            nodes: [
              { id: 'pr', kind: 'code', x: 0, y: 2.2, label: 'Prompt change', sub: 'PR #812', desc: 'Someone tweaks the system prompt or swaps the model to a cheaper one.' },
              { id: 'set', kind: 'doc', x: 2.2, y: -0.6, label: 'Golden set', sub: '400 cases', desc: 'Versioned file of real questions, expected facts and rubrics. Grows every time production finds a new failure.' },
              { id: 'run', kind: 'pipeline', x: 2.4, y: 2.2, label: 'Eval runner', desc: 'Runs the candidate version on every case in the golden set, in parallel, and collects outputs.' },
              { id: 'cand', kind: 'llm', x: 4.8, y: 2.2, label: 'Candidate app', sub: 'new prompt', color: 'indigo', desc: 'The full RAG/agent pipeline with the proposed change.' },
              { id: 'judge', kind: 'llm', x: 7.2, y: 2.2, label: 'Judge LLM', sub: 'G-Eval rubric', color: 'orange', desc: 'Scores each answer for faithfulness, relevance and tone (1–5) with a written reason.' },
              { id: 'live', kind: 'server', x: 2.6, y: 5.2, label: 'Live app', desc: 'The version real users talk to. Every request is traced: prompt, retrieved chunks, output, latency, tokens, cost.' },
              { id: 'mon', kind: 'monitor', x: 5.4, y: 5.2, label: 'Traces + metrics', sub: 'Langfuse / OTel', desc: 'Dashboards for latency, cost, error rate, thumbs-down rate, refusal rate and online judge scores on a sample.' },
            ],
            edges: [
              { from: 'pr', to: 'run' }, { from: 'set', to: 'run' }, { from: 'run', to: 'cand' }, { from: 'cand', to: 'judge' },
              { from: 'live', to: 'mon' }, { from: 'mon', to: 'judge', dashed: true }, { from: 'mon', to: 'set', dashed: true },
            ],
            steps: [
              { title: 'A change is proposed', text: 'A PR shortens the system prompt to save tokens. CI triggers the eval runner, which loads the 400-case golden set.', focus: ['pr', 'run', 'set'], flows: [{ from: 'pr', to: 'run', label: 'trigger' }, { from: 'set', to: 'run', label: '400 cases' }] },
              { title: 'Run the candidate', text: 'Every case is sent through the candidate pipeline, exactly as production would run it.', focus: ['run', 'cand'], flows: [{ from: 'run', to: 'cand', label: 'x400' }] },
              { title: 'Judge scores each answer', text: 'The judge grades each answer against its rubric. Code checks run too: are citations real, is JSON valid?', focus: ['cand', 'judge'], flows: [{ from: 'cand', to: 'judge', label: 'answers' }], badges: [{ node: 'judge', text: 'faithfulness 4.1 → 3.6', tone: 'bad' }] },
              { title: 'Gate: block the regression', text: 'Faithfulness dropped beyond the allowed threshold, so the PR is blocked with the 30 worst examples attached. Fixed, re-run, it passes.', focus: ['pr', 'judge'], badges: [{ node: 'pr', text: 'blocked', tone: 'bad' }] },
              { title: 'Monitor in production', text: 'After release, every request is traced. Dashboards track latency, cost per request, thumbs-down rate, and judge scores on a 1% sample of live traffic.', focus: ['live', 'mon', 'judge'], flows: [{ from: 'live', to: 'mon', label: 'traces' }, { from: 'mon', to: 'judge', label: '1% sample' }], badges: [{ node: 'mon', text: '👎 2.1%', tone: 'info' }] },
              { title: 'Close the loop', text: 'Thumbs-down conversations are reviewed; real failures become new golden-set cases, so the same bug can never ship twice.', focus: ['mon', 'set'], flows: [{ from: 'mon', to: 'set', label: 'new cases', color: 'green' }], badges: [{ node: 'set', text: '412 cases', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a tiny G-Eval style judge', code: `
RUBRIC = """Faithfulness: is every claim in ANSWER supported by SOURCES?
Think step by step, list unsupported claims, then output JSON:
{"reason": "...", "score": 1-5}"""

def judge(question, sources, answer):
    out = strong_llm(f"{RUBRIC}\\nSOURCES:\\n{sources}\\nQUESTION: {question}\\nANSWER: {answer}")
    return json.loads(out)["score"]

scores = [judge(c.q, c.sources, app(c.q)) for c in golden_set]
assert mean(scores) >= baseline - 0.1, "faithfulness regressed"` },
        { type: 'callout', tone: 'key', text: 'No eval set, no prompt changes. Even 50 hand-written cases turn "it feels better" into a number you can review in a PR.' },
      ],
    },
  ],
  sde: [
    'When a feature needs a model, decide first: **batch** (precompute into a table) or **online** (call a model in the request)? Batch is cheaper and simpler whenever a few hours of staleness is fine.',
    'Route every LLM call through one internal gateway client so you get token budgets, retries, fallbacks, cost per feature and a single place to change models.',
    'Debug bad RAG answers by logging and inspecting the **retrieved chunks** first; most issues are chunking, missing metadata filters or missing keyword search, not the LLM.',
    'Use `pgvector` + HNSW in your existing Postgres for the first version of semantic search; add hybrid BM25 + RRF when users search for codes, names or IDs.',
    'In design reviews for AI features, ask: what is the eval set, what is p95 latency (TTFT and total), what is cost per request at peak, what happens when the model provider is down, and what are the guardrails?',
    'Estimate GPU or API cost with tokens: requests/s × (input + output tokens) × price. Keep the stable part of prompts first so prompt caching cuts the bill.',
    'Prefer explicit workflows over autonomous agents in production; when you do build an agent, give it step and cost budgets, tool allow-lists, and human approval for irreversible actions.',
  ],
  project: 'Design a RAG-based support chatbot over company docs for 1M users.',
  tools: 'pgvector, vLLM',
};

export default chapter;
