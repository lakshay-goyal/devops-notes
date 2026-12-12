import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'inference-serving',
  track: 'ai',
  order: 7,
  title: 'Inference serving & GPU scaling',
  why: 'GPUs are the most expensive servers you will ever run, and they behave nothing like CPUs.',
  level: 'Advanced',
  duration: '2 weeks',
  tldr:
    'Serving your own model means running an inference engine (vLLM, SGLang, TensorRT-LLM, TGI) on GPUs. Generation has two phases, **prefill** (read the prompt) and **decode** (write one token at a time), and everything revolves around the **KV cache**, the model’s working memory per request. Engines use **continuous batching** and **paged attention** to keep the GPU busy; you autoscale on **waiting requests and KV usage**, not CPU; and you fight **cold starts**, plan GPU memory with arithmetic, and trade quality for speed with **quantization** and **speculative decoding**. Under the hood these are classic ideas: batching, paging, queue-based autoscaling, warm pools and capacity planning.',
  analogy:
    'A GPU serving an LLM is like a typist who must re-read the entire reference binder before typing each single letter. Reading the binder (model weights) is the slow part, so you hand the typist many letters at once: they re-read the binder once and type one letter for each of 64 customers (batching). Each customer’s half-written page sits on the desk (the KV cache), and the desk is only so big.',
  topics: [
    {
      title: 'Prefill vs decode & the KV cache',
      subtopics: ['Generation is one token at a time', 'Prefill: compute-bound, parallel', 'Decode: memory-bandwidth-bound, sequential', 'What the KV cache stores & how big it gets', 'TTFT, inter-token latency & prefix caching'],
      blocks: [
        { type: 'p', text: 'An LLM produces text one **token** (≈ ¾ of an English word) at a time. Each new token needs a full forward pass through the model. That gives two very different phases. **Prefill**: the engine processes all prompt tokens in one big parallel pass. The GPU’s math units are fully busy, so prefill is **compute-bound**, and it decides the **time to first token (TTFT)**. **Decode**: every later step produces exactly one token per request. To do so the GPU must stream all the model weights from its memory (HBM) through its cores, so decode is **memory-bandwidth-bound**, and it decides the **inter-token latency (ITL)**, also called time per output token (TPOT).' },
        { type: 'p', text: 'Attention lets each new token look back at every earlier token. Recomputing that history every step would be wasteful, so the engine stores each token’s attention **keys and values** per layer: the **KV cache**. It is the request’s working memory, it grows with every token, and it lives in scarce GPU memory. Its size is simple arithmetic: `2 (K and V) × layers × kv_heads × head_dim × bytes_per_value × tokens`. For a Llama-3-8B-class model in FP16 that is about **128 KB per token**, so one 8k-token conversation holds ~1 GB of GPU memory.' },
        {
          type: 'iso',
          scene: {
            title: 'One request through a GPU: prefill, decode and a growing KV cache',
            caption: 'Prefill reads the whole prompt at once; decode writes one token per pass; the KV cache remembers everything in between.',
            zones: [
              { id: 'zg', x: 4, y: 0.8, w: 4.8, d: 5, label: 'GPU · 80 GB HBM', color: 'green' },
            ],
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2, label: 'Request 1', sub: '2,000-token prompt', desc: 'A chat turn: 1,800 tokens of system prompt + tool definitions, plus a 200-token user question.' },
              { id: 'u2', kind: 'user', x: 0, y: 4.6, label: 'Request 2', sub: 'same system prompt', appear: 4, desc: 'A different user, but the same 1,800-token system prompt and tool list.' },
              { id: 'srv', kind: 'server', x: 2.4, y: 2, label: 'vLLM server', sub: 'tokenise + schedule', desc: 'The inference engine: tokenises input, schedules it onto the GPU, streams tokens back.' },
              { id: 'gpu', kind: 'gpu', x: 5, y: 2, label: 'GPU cores', sub: 'tensor cores', desc: 'Does the matrix math. Very fast at math, comparatively slow at fetching data from memory.' },
              { id: 'w', kind: 'disk', x: 5, y: 4.6, label: 'Model weights', sub: '16 GB (8B, FP16)', desc: 'Every decode step must read all of these from HBM. At ~3 TB/s that alone caps a single request near a couple of hundred tokens per second.' },
              { id: 'kv', kind: 'cache', x: 7.6, y: 4.6, label: 'KV cache', sub: '~128 KB / token', desc: 'Keys and values for every token so far, for every layer. Grows by one token’s worth per decode step, freed when the request ends.' },
              { id: 'out', kind: 'browser', x: 7.6, y: 0.6, label: 'Token stream', desc: 'Tokens are streamed back to the client as they are produced (chapter 5).' },
            ],
            edges: [
              { from: 'u', to: 'srv' }, { from: 'u2', to: 'srv' }, { from: 'srv', to: 'gpu' }, { from: 'w', to: 'gpu' }, { from: 'gpu', to: 'kv' }, { from: 'gpu', to: 'out' },
            ],
            steps: [
              { title: 'Prompt arrives', text: 'The server tokenises 2,000 tokens of input and schedules the request. Nothing has been generated yet; the clock for TTFT is running.', focus: ['u', 'srv'], flows: [{ from: 'u', to: 'srv', label: '2,000 tok' }] },
              { title: 'Prefill: the whole prompt in one pass', text: 'All 2,000 tokens go through the model **in parallel**. The tensor cores are saturated (compute-bound). The pass writes K/V for all 2,000 tokens into the KV cache and yields the first output token.', focus: ['srv', 'gpu', 'w', 'kv'], flows: [{ from: 'srv', to: 'gpu', label: 'prefill' }, { from: 'w', to: 'gpu', label: 'weights' }, { from: 'gpu', to: 'kv', label: 'K/V × 2000', color: 'green' }], badges: [{ node: 'gpu', text: 'compute-bound', tone: 'info' }, { node: 'kv', text: '250 MB', tone: 'info' }] },
              { title: 'First token: TTFT', text: 'The first token streams out about 150 ms after arrival. That number, **time to first token**, is what users feel as “it started answering”.', focus: ['gpu', 'out'], flows: [{ from: 'gpu', to: 'out', label: 'token 1', color: 'green' }], badges: [{ node: 'out', text: 'TTFT 150 ms', tone: 'good' }] },
              { title: 'Decode: one token per pass', text: 'Each step reads **all 16 GB of weights** plus this request’s KV cache to produce **one** token, then appends that token’s K/V. The cores are mostly idle waiting on memory: decode is bandwidth-bound. Steps repeat until a stop token or `max_tokens`.', focus: ['w', 'gpu', 'kv', 'out'], flows: [{ from: 'w', to: 'gpu', label: '16 GB read' }, { from: 'kv', to: 'gpu', label: 'history' }, { from: 'gpu', to: 'out', label: '1 token' }], badges: [{ node: 'gpu', text: 'cores ~idle', tone: 'warn' }, { node: 'out', text: 'ITL ~20 ms', tone: 'info' }] },
              { title: 'Prefix caching for shared prompts', text: 'Request 2 shares the same 1,800-token prefix. With prefix caching on, the engine finds those KV blocks already in memory (keyed by a hash of the tokens) and only prefills the 200 new ones.', focus: ['u2', 'srv', 'kv', 'gpu'], flows: [{ from: 'u2', to: 'srv', label: '2,000 tok' }, { from: 'kv', to: 'gpu', label: 'reuse 1,800', color: 'green' }], badges: [{ node: 'kv', text: 'prefix HIT', tone: 'good' }, { node: 'u2', text: 'TTFT 40 ms', tone: 'good' }] },
              { title: 'The cache keeps growing', text: 'After 500 output tokens request 1 holds ~2,500 tokens × 128 KB ≈ 310 MB of KV cache. Multiply by hundreds of concurrent chats and KV memory, not compute, becomes the limit on how many requests a GPU can serve.', focus: ['kv'], badges: [{ node: 'kv', text: '310 MB · growing', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'how big is the KV cache?', code: `
def kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per_val=2):   # FP16 = 2 bytes
    return 2 * layers * kv_heads * head_dim * bytes_per_val           # 2 = keys + values

small = kv_bytes_per_token(layers=32, kv_heads=8, head_dim=128)   # 8B-class (GQA)
big   = kv_bytes_per_token(layers=80, kv_heads=8, head_dim=128)   # 70B-class (GQA)
print(small // 1024, "KB/token")         # 128 KB/token
print(big // 1024, "KB/token")           # 320 KB/token
print(big * 8192 / 2**30, "GB for one 8k-token chat on the 70B")   # ~2.5 GB` },
        {
          type: 'compare',
          items: [
            { title: 'Prefill', points: ['Processes the prompt, all tokens in parallel', 'Compute-bound (GPU math units busy)', 'Cost grows with prompt length', 'Sets **TTFT**'] },
            { title: 'Decode', points: ['Generates output, one token per step', 'Memory-bandwidth-bound (reading weights + KV)', 'Cost grows with output length', 'Sets **inter-token latency**'] },
          ],
        },
        { type: 'callout', tone: 'sde', text: 'This is why providers price input and output tokens differently, why long system prompts hurt TTFT, and why **putting the stable part of your prompt first** (system prompt, tool specs, then the variable user part) makes prefix caching, both in your own engine and in providers’ prompt-caching features, actually hit.' },
      ],
    },
    {
      title: 'Continuous batching & paged attention',
      subtopics: ['Why batching is the main lever for GPU throughput', 'Static batching and its waste', 'Continuous (in-flight) batching', 'PagedAttention: the KV cache in fixed-size blocks', 'Preemption when KV memory runs out'],
      blocks: [
        { type: 'p', text: 'Because decode is memory-bound, reading the weights once and producing a token for **64 requests** costs barely more than producing one token for one request. **Batching** is therefore the single biggest lever on GPU cost: it is the same idea as batching database writes or network packets, amortising a fixed cost over many items.' },
        { type: 'p', text: 'Naive **static batching** waits to collect N requests, runs them together until **all** finish, then takes the next batch. Requests finish at very different lengths, so slots sit idle and newcomers wait. **Continuous batching** (also called in-flight or iteration-level batching) re-forms the batch at **every decode step**: finished sequences leave, waiting ones join immediately. **PagedAttention**, introduced by vLLM, stores the KV cache in small fixed-size **blocks** (e.g. 16 tokens) allocated on demand from a shared pool, exactly like an operating system’s virtual memory pages. No request reserves memory for its maximum length up front, so far more requests fit, and identical prefixes can share blocks.' },
        {
          type: 'iso',
          scene: {
            title: 'Continuous batching with a paged KV cache that fills up',
            caption: 'The scheduler re-forms the batch every step; the KV block pool decides how many requests can be in it.',
            nodes: [
              { id: 'wq', kind: 'queue', x: 0, y: 2, label: 'Waiting queue', desc: 'Requests admitted to the server but not yet running on the GPU. Its length is the best saturation signal you have.' },
              { id: 'sch', kind: 'cpu', x: 2.6, y: 2, label: 'Scheduler', sub: 'runs every step', desc: 'Each iteration decides which sequences run: keeps running ones, admits waiting ones if KV blocks are free, preempts if memory is short.' },
              { id: 'gpu', kind: 'gpu', x: 5.2, y: 2, label: 'GPU batch', sub: 'N sequences / step', desc: 'One forward pass produces one token for every sequence in the batch.' },
              { id: 'kv', kind: 'cache', x: 5.2, y: 4.6, label: 'KV block pool', sub: '16-token blocks', desc: 'All free GPU memory after weights, cut into fixed-size blocks. A block table per sequence maps logical token positions to physical blocks, like a page table.' },
              { id: 'done', kind: 'browser', x: 7.8, y: 2, label: 'Finished', desc: 'Sequences that hit a stop token leave the batch and free their KV blocks immediately.' },
              { id: 'swap', kind: 'disk', x: 7.8, y: 4.6, label: 'Preempted', sub: 'recompute / CPU', appear: 4, desc: 'When blocks run out, the scheduler evicts some sequences: drop their KV and recompute later, or swap it to CPU memory.' },
            ],
            edges: [{ from: 'wq', to: 'sch' }, { from: 'sch', to: 'gpu' }, { from: 'gpu', to: 'kv' }, { from: 'gpu', to: 'done' }, { from: 'kv', to: 'swap', dashed: true }],
            steps: [
              { title: 'Static batching wastes the GPU', text: 'A batch of 8 starts together. Five answers are 20 tokens long, one is 800. For 780 steps, 5 of 8 slots do nothing while new requests queue outside.', focus: ['wq', 'gpu'], badges: [{ node: 'gpu', text: '5/8 slots idle', tone: 'bad' }, { node: 'wq', text: 'waiting 40', tone: 'warn' }] },
              { title: 'Continuous batching', text: 'Now the scheduler runs every iteration. The moment a sequence finishes, it leaves and a waiting request joins at the next step. The batch stays full; throughput rises several-fold at the same latency.', focus: ['wq', 'sch', 'gpu', 'done'], flows: [{ from: 'gpu', to: 'done', label: 'finished' }, { from: 'wq', to: 'sch', label: 'admit' }, { from: 'sch', to: 'gpu', label: 'join next step', color: 'green' }], badges: [{ node: 'gpu', text: 'batch 8 → 48', tone: 'good' }] },
              { title: 'Paged KV: memory on demand', text: 'Each sequence gets KV blocks only as it grows, one 16-token block at a time. Without paging, engines reserved `max_len` per request and wasted most of it; with paging, waste is under one block per sequence.', focus: ['gpu', 'kv'], flows: [{ from: 'gpu', to: 'kv', label: 'alloc block' }], badges: [{ node: 'kv', text: 'used 55%', tone: 'good' }] },
              { title: 'The pool fills up', text: 'Lunchtime: many long conversations at once. KV usage hits 98%. The scheduler can no longer admit new sequences, so they wait: TTFT for new users climbs even though the GPU is “busy”.', focus: ['wq', 'sch', 'kv'], badges: [{ node: 'kv', text: 'used 98%', tone: 'bad' }, { node: 'wq', text: 'waiting 120', tone: 'bad' }, { node: 'sch', text: 'admit 0', tone: 'warn' }] },
              { title: 'Preemption', text: 'A running sequence needs a new block and none is free. The scheduler preempts the most recent arrivals: frees their blocks, puts them back in the queue, and later **recomputes** their KV (or swaps it to CPU RAM). Correct, but wasted work.', focus: ['kv', 'swap', 'sch'], flows: [{ from: 'kv', to: 'swap', label: 'evict seq 91', color: 'orange' }], badges: [{ node: 'swap', text: '3 preempted', tone: 'warn' }] },
              { title: 'The signal to scale', text: 'High KV usage + a growing waiting queue + preemptions = this replica is full. That, not CPU or “GPU utilisation”, is what should trigger more replicas (next topic).', focus: ['wq', 'kv', 'swap'], badges: [{ node: 'wq', text: 'scale me', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'the knobs that control batching and KV memory (vLLM)', code: `
vllm serve meta-llama/Llama-3.1-8B-Instruct \\
  --gpu-memory-utilization 0.90 \\   # share of GPU memory for weights + KV pool
  --max-num-seqs 256 \\              # max sequences in one batch
  --max-model-len 16384 \\           # longest context you allow (bounds KV per request)
  --enable-prefix-caching            # reuse KV blocks for identical prompt prefixes` },
        { type: 'callout', tone: 'analogy', text: 'PagedAttention is to the KV cache what virtual memory is to RAM. A program does not get one giant contiguous chunk “just in case”; it gets pages as it touches them, and a page table hides the fact that they are scattered.' },
        { type: 'callout', tone: 'tip', text: 'Prefill and decode compete for the same GPU: a long prompt arriving can stall every running stream. Engines mitigate this with **chunked prefill** (split long prompts into pieces interleaved with decode steps). Large deployments go further with **disaggregated serving**: separate prefill and decode pools that hand off the KV cache.' },
      ],
    },
    {
      title: 'Autoscaling on queue depth & KV utilisation',
      subtopics: ['Why CPU and “GPU utilisation” are the wrong signals', 'Right signals: waiting requests, KV usage, TTFT', 'KEDA / HPA on custom metrics', 'Routing: least-outstanding-requests & prefix-aware', 'Scale-down & draining'],
      blocks: [
        { type: 'p', text: 'The SD rule “scale on the metric that measures saturation” still holds; only the metric changes. CPU on a GPU server is nearly idle. **GPU utilisation** (as reported by `nvidia-smi`) only says “a kernel was running”, so it reads ~100% at both light and crushing load. The honest saturation signals come from the engine itself: **requests waiting** (queue depth), **KV cache usage**, and the latency users feel (**TTFT**). Export them to Prometheus and scale on them with KEDA or an HPA on custom metrics.' },
        { type: 'p', text: 'Load balancing changes too. Round-robin ignores that one request may run for 2 seconds and another for 2 minutes. Prefer **least outstanding requests** (or least KV usage). Smarter LLM routers add **prefix-aware routing**: send requests that share a system prompt (or a conversation) to the replica that already has those KV blocks cached, which is consistent hashing applied to prompts.' },
        {
          type: 'iso',
          scene: {
            title: 'Scaling a vLLM fleet on waiting requests, not CPU',
            caption: 'Metrics from the engine drive replicas; new GPU pods take minutes, so scale early and drain gently.',
            zones: [
              { id: 'zp', x: 4, y: -0.6, w: 2.2, d: 7, label: 'GPU node pool', color: 'green' },
            ],
            nodes: [
              { id: 't', kind: 'user', x: -0.2, y: 2.8, label: 'Chat traffic', desc: 'Interactive requests from the AI gateway.' },
              { id: 'r', kind: 'lb', x: 2.2, y: 2.4, label: 'LLM router', sub: 'least-outstanding', desc: 'Routes to the replica with the fewest in-flight requests, and prefers the replica with a warm prefix cache for this system prompt.' },
              { id: 'p1', kind: 'gpu', x: 5, y: 0.4, label: 'vLLM pod 1', desc: 'One replica: a full copy of the model on 1+ GPUs, exposing `/metrics`.' },
              { id: 'p2', kind: 'gpu', x: 5, y: 2.8, label: 'vLLM pod 2', desc: 'Second replica.' },
              { id: 'p3', kind: 'gpu', x: 5, y: 5.2, label: 'vLLM pod 3', appear: 3, desc: 'Added by the autoscaler. Needs a GPU node and a model load before it is Ready.' },
              { id: 'prom', kind: 'monitor', x: 7.8, y: 1.2, label: 'Prometheus', desc: 'Scrapes engine metrics such as `vllm:num_requests_waiting`, `vllm:num_requests_running` and the KV-cache usage gauge.' },
              { id: 'keda', kind: 'k8s', x: 8.2, y: 4.2, label: 'KEDA', sub: 'ScaledObject', desc: 'Turns a Prometheus query into a replica count for the Deployment; the node autoscaler (Karpenter / Cluster Autoscaler) then adds GPU nodes for pending pods.' },
            ],
            edges: [
              { from: 't', to: 'r' }, { from: 'r', to: 'p1' }, { from: 'r', to: 'p2' }, { from: 'r', to: 'p3' },
              { from: 'p1', to: 'prom', dashed: true }, { from: 'p2', to: 'prom', dashed: true }, { from: 'prom', to: 'keda' }, { from: 'keda', to: 'p3', dashed: true },
            ],
            steps: [
              { title: 'Normal load', text: 'Two replicas. The router sends each request to the pod with fewer requests in flight. Nothing is waiting; TTFT p95 is 400 ms.', focus: ['t', 'r', 'p1', 'p2'], flows: [{ from: 't', to: 'r' }, { from: 'r', to: 'p1' }, { from: 'r', to: 'p2' }], badges: [{ node: 'p1', text: 'waiting 0', tone: 'good' }, { node: 'p2', text: 'waiting 0', tone: 'good' }] },
              { title: 'Spike: the wrong metrics stay calm', text: 'A product launch doubles traffic. CPU on the pods is 8%. `nvidia-smi` utilisation was already ~95% before the spike. Neither changes, so a CPU-based HPA would do nothing.', focus: ['t', 'r', 'p1', 'p2'], flows: [{ from: 't', to: 'r', label: '2× traffic', speed: 0.8 }, { from: 'r', to: 'p1', speed: 0.8 }, { from: 'r', to: 'p2', speed: 0.8 }], badges: [{ node: 'p1', text: 'CPU 8%', tone: 'warn' }, { node: 'p2', text: 'GPU util 97%', tone: 'warn' }] },
              { title: 'The right metrics scream', text: 'Requests waiting jumps to 60 per pod, KV usage hits 97%, TTFT p95 goes from 0.4 s to 9 s. Prometheus scrapes it all from the engines’ `/metrics`.', focus: ['p1', 'p2', 'prom'], flows: [{ from: 'p1', to: 'prom', label: 'waiting=60' }, { from: 'p2', to: 'prom', label: 'kv=97%' }], badges: [{ node: 'prom', text: 'TTFT p95 9s', tone: 'bad' }] },
              { title: 'Scale out (slowly)', text: 'KEDA’s query `avg(vllm:num_requests_waiting) > 5` raises replicas 2 → 3. Pod 3 is Pending until a GPU node joins and the model loads: often **several minutes**. GPU scale-out is slow, so trigger early.', focus: ['prom', 'keda', 'p3'], flows: [{ from: 'prom', to: 'keda', label: 'waiting avg 60' }, { from: 'keda', to: 'p3', label: 'replicas=3' }], badges: [{ node: 'p3', text: 'Pending 4 min', tone: 'warn' }] },
              { title: 'Ready: load spreads', text: 'Pod 3 passes its readiness probe (model loaded and warmed up). The router starts sending it traffic; queues drain and TTFT returns under target.', focus: ['r', 'p1', 'p2', 'p3'], flows: [{ from: 'r', to: 'p3', label: 'new load', color: 'green' }, { from: 'r', to: 'p1' }, { from: 'r', to: 'p2' }], badges: [{ node: 'p3', text: 'Ready', tone: 'good' }, { node: 'p1', text: 'waiting 2', tone: 'good' }] },
              { title: 'Scale in gently', text: 'Evening: traffic drops. After a cooldown (say 15 min, to avoid flapping), KEDA removes a replica. The pod is first taken out of routing, finishes its in-flight streams during a long termination grace period, then exits.', focus: ['keda', 'p3', 'r'], flows: [{ from: 'keda', to: 'p3', label: 'replicas=2' }], badges: [{ node: 'p3', text: 'draining', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'KEDA: scale vLLM on waiting requests', code: `
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata: { name: llm-chat }
spec:
  scaleTargetRef: { name: vllm-llama-8b }      # the Deployment
  minReplicaCount: 2                            # never zero for interactive traffic
  maxReplicaCount: 12                           # also bounded by your GPU quota
  cooldownPeriod: 900                           # 15 min before scaling in
  triggers:
    - type: prometheus
      metadata:
        serverAddress: http://prometheus:9090
        query: avg(vllm:num_requests_waiting{model="llama-8b"})
        threshold: "5"                          # target: ≤ 5 waiting per replica` },
        {
          type: 'table',
          head: ['Signal', 'Use it for', 'Caveat'],
          rows: [
            ['Requests waiting (queue depth)', 'Primary scale-out trigger', 'Zero until saturated, then rises fast'],
            ['KV cache usage %', 'Early warning, routing decisions', 'Long-context traffic fills it with few requests'],
            ['TTFT / ITL p95', 'SLO and alerts', 'Lagging; it is the symptom, not the cause'],
            ['GPU util (`nvidia-smi`)', 'Spotting totally idle GPUs', 'Near 100% at almost any load'],
            ['CPU %', 'Nothing useful here', 'Serving is GPU-bound'],
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Default Kubernetes termination gives a pod 30 seconds. A 3-minute generation would be cut off mid-stream on every scale-in or deploy. Set `terminationGracePeriodSeconds` above your longest request and remove the pod from routing first (readiness off / `preStop`).' },
      ],
    },
    {
      title: 'Cold starts & model loading',
      subtopics: ['Where the minutes go: node, image, weights, warm-up', 'Fast weight loading (safetensors, local NVMe, streaming)', 'Warm pools & minimum replicas', 'Pre-pulled images & weight caches', 'Scale-to-zero trade-offs'],
      blocks: [
        { type: 'p', text: 'A web server cold-starts in seconds. A large-model replica can take **5–15 minutes**: get a GPU machine, pull a container image that bundles CUDA and PyTorch (often 10+ GB), download tens or hundreds of GB of weights, copy them into GPU memory, then warm up (compile kernels, capture CUDA graphs, allocate the KV pool). If your autoscaler reacts to a spike only when it starts, the spike is over before help arrives.' },
        { type: 'p', text: 'The fixes are the warm-pool and pre-warming ideas you know from caching and serverless, applied to GPUs: keep a **minimum** number of replicas warm, keep **spare GPU nodes** with images already pulled, keep **weights close** (local NVMe, a node-level cache or a fast shared filesystem rather than a cross-region bucket download), store weights as **safetensors** so they can be memory-mapped and loaded quickly, and only call a pod Ready after warm-up.' },
        {
          type: 'iso',
          scene: {
            title: 'Where nine minutes of cold start go, and how to cut them',
            caption: 'Each stage is a separate bottleneck. Warm pools and local weight caches remove most of them.',
            nodes: [
              { id: 'k', kind: 'k8s', x: 0, y: 2, label: 'Scheduler', sub: 'pod Pending', desc: 'Kubernetes wants to place a new vLLM pod but no node has a free GPU.' },
              { id: 'node', kind: 'server', x: 2.6, y: 2, label: 'New GPU node', sub: 'cloud VM', desc: 'Provisioned by Karpenter / Cluster Autoscaler. GPU instances are often scarce, so this can take minutes or fail.' },
              { id: 'reg', kind: 'container', x: 2.6, y: 4.6, label: 'Image registry', sub: '12 GB image', desc: 'CUDA + PyTorch + engine image. Pulled layer by layer on first use of a node.' },
              { id: 'ssd', kind: 'disk', x: 5.2, y: 2, label: 'Local NVMe', sub: 'weight cache', desc: 'Fast local disk on the node. If weights are already here, loading takes seconds instead of minutes.' },
              { id: 's3', kind: 'bucket', x: 5.2, y: 4.6, label: 'Weights bucket', sub: '140 GB (70B)', desc: 'Model weights in object storage. Download speed (often ~1 GB/s or less) dominates load time for big models.' },
              { id: 'gpu', kind: 'gpu', x: 7.8, y: 2, label: 'GPU memory', sub: 'load + warm-up', desc: 'Weights copied into HBM across tensor-parallel GPUs, kernels compiled, CUDA graphs captured, KV pool allocated.' },
              { id: 'warm', kind: 'container', x: 5.2, y: -0.6, label: 'Warm pool', sub: 'standby nodes', appear: 5, desc: 'Pre-provisioned GPU nodes with the image pre-pulled and weights already on local disk, waiting for a pod.' },
            ],
            edges: [{ from: 'k', to: 'node' }, { from: 'reg', to: 'node' }, { from: 's3', to: 'ssd' }, { from: 'node', to: 'ssd' }, { from: 'ssd', to: 'gpu' }, { from: 'warm', to: 'gpu', dashed: true }],
            steps: [
              { title: 'No GPU available', text: 'The autoscaler wants a new replica, but every GPU is taken. The node autoscaler asks the cloud for a GPU VM. **2–5 minutes**, if capacity exists at all.', focus: ['k', 'node'], flows: [{ from: 'k', to: 'node', label: 'provision' }], badges: [{ node: 'k', text: 'Pending', tone: 'warn' }, { node: 'node', text: '+3 min', tone: 'warn' }] },
              { title: 'Pull the image', text: 'The new node has an empty image cache. Pulling 12 GB of CUDA and Python layers takes **1–3 minutes**.', focus: ['reg', 'node'], flows: [{ from: 'reg', to: 'node', label: '12 GB', speed: 2.4 }], badges: [{ node: 'node', text: '+2 min', tone: 'warn' }] },
              { title: 'Download weights', text: '140 GB of FP16 weights for a 70B model come from the bucket. At ~1 GB/s that is **2–3 minutes**; across regions or with throttling, much longer.', focus: ['s3', 'ssd'], flows: [{ from: 's3', to: 'ssd', label: '140 GB', speed: 2.6 }], badges: [{ node: 's3', text: '+2.5 min', tone: 'warn' }] },
              { title: 'Load and warm up', text: 'Weights are memory-mapped from safetensors into 4 GPUs, then CUDA graphs are captured and the KV pool allocated: **~1 minute**. Only now should the readiness probe pass.', focus: ['ssd', 'gpu'], flows: [{ from: 'ssd', to: 'gpu', label: 'load' }], badges: [{ node: 'gpu', text: '+1 min', tone: 'warn' }] },
              { title: 'Nine minutes later', text: 'The replica is Ready about **9 minutes** after the decision to scale. The traffic spike lasted 6. Users already saw timeouts; the new pod now idles.', focus: ['k', 'node', 'gpu'], badges: [{ node: 'gpu', text: 'Ready @ 9 min', tone: 'bad' }] },
              { title: 'Fix: warm pool + local weights', text: 'Keep 1–2 standby GPU nodes with the image pre-pulled and weights on local NVMe, plus `minReplicas` for steady traffic. New replicas now start in about a minute. You pay for idle GPUs; compare that with the cost of an outage.', focus: ['warm', 'gpu', 'ssd'], flows: [{ from: 'warm', to: 'gpu', label: 'ready node', color: 'green' }], badges: [{ node: 'warm', text: '~60 s to Ready', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'only Ready after the model is loaded; never killed mid-stream', code: `
containers:
  - name: vllm
    image: registry.local/vllm:0.x-cu12        # pinned and pre-pulled on GPU nodes
    args: ["--model", "/models/llama-70b", "--tensor-parallel-size", "4"]
    volumeMounts: [{ name: weights, mountPath: /models }]   # local NVMe cache, not a bucket
    startupProbe:                     # allow up to 20 min for first load
      httpGet: { path: /health, port: 8000 }
      failureThreshold: 120
      periodSeconds: 10
    readinessProbe:
      httpGet: { path: /health, port: 8000 }
terminationGracePeriodSeconds: 600   # let long generations finish on scale-in` },
        {
          type: 'compare',
          items: [
            { title: 'Always warm (min replicas)', points: ['Instant capacity', 'You pay for idle GPUs 24/7', 'Right for interactive, steady traffic'] },
            { title: 'Warm pool of nodes', points: ['~1 min to add a replica', 'Pay for a few standby nodes', 'Good middle ground for spiky load'] },
            { title: 'Scale to zero', points: ['No cost when idle', 'Minutes of cold start on first request', 'OK for internal tools, batch, rarely used fine-tunes'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'Scale-out latency for GPUs is minutes, not seconds. Plan **headroom** (run at 60–70% of capacity), scale on leading signals (waiting requests), and keep something warm.' },
      ],
    },
    {
      title: 'Multi-model & LoRA serving',
      subtopics: ['One model per deployment vs multi-model', 'LoRA adapters: small deltas on a shared base', 'Multi-LoRA serving: many adapters in one batch', 'Routing by model and adapter name', 'Model & adapter registry, versions and aliases'],
      blocks: [
        { type: 'p', text: 'Real platforms serve many models: a big one for hard reasoning, a small one for classification, an embedding model, plus fine-tuned variants per customer or task. Giving each its own GPU deployment wastes money: most of them sit idle most of the day. This is the classic **bin-packing** and **multi-tenancy** problem, and LLMs have a neat answer for fine-tunes.' },
        { type: 'p', text: '**LoRA** (low-rank adaptation) fine-tunes a model by training small extra matrices instead of changing the base weights. An adapter is typically tens to a few hundred MB, versus 16 GB for an 8B base. With **multi-LoRA serving** (supported by vLLM and others) one replica loads the base once and keeps many adapters in GPU memory; a single batch can even mix requests for different adapters. Requests name what they want (`model: "base-8b:acme-legal"`), a router maps that to the right pool, and adapters are loaded on demand and evicted LRU, which is just a cache.' },
        {
          type: 'iso',
          scene: {
            title: 'Hundreds of fine-tunes on one shared base model',
            caption: 'Route by model name; share the base; cache adapters in GPU memory like any other hot data.',
            nodes: [
              { id: 'ta', kind: 'user', x: 0, y: 0, label: 'Tenant A', sub: 'legal LoRA', desc: 'Calls `model=base-8b:acme-legal`, a LoRA fine-tuned on Acme’s contracts.' },
              { id: 'tb', kind: 'user', x: 0, y: 3.6, label: 'Tenant B', sub: 'support LoRA', desc: 'Calls `model=base-8b:globex-support`.' },
              { id: 'r', kind: 'gateway', x: 2.6, y: 2.2, label: 'Model router', sub: 'name → pool', desc: 'Maps a requested model name to a serving pool: large models to the big pool, base-8b and its adapters to the LoRA pool.' },
              { id: 'big', kind: 'gpu', x: 5.4, y: 0, label: 'Large model pool', sub: '70B · TP=4', desc: 'A separate pool for the expensive general model. Different hardware, different scaling.' },
              { id: 'base', kind: 'gpu', x: 5.4, y: 2.6, label: 'Base 8B + LoRAs', sub: 'one copy of base', desc: 'Each replica holds one copy of the 8B base weights and a set of adapters in GPU memory.' },
              { id: 'slots', kind: 'cache', x: 7.8, y: 2.6, label: 'Adapter slots', sub: 'LRU in GPU mem', desc: 'A bounded number of adapters kept resident (e.g. `--max-loras`). Least-recently used adapters are evicted when a new one is needed.' },
              { id: 'reg', kind: 'bucket', x: 5.4, y: 5.2, label: 'Adapter registry', sub: '~50 MB each', desc: 'Versioned adapters (`acme-legal@v3`) plus aliases (`acme-legal → v3`) so rollouts and rollbacks are a pointer change.' },
            ],
            edges: [{ from: 'ta', to: 'r' }, { from: 'tb', to: 'r' }, { from: 'r', to: 'big' }, { from: 'r', to: 'base' }, { from: 'base', to: 'slots' }, { from: 'reg', to: 'base', dashed: true }],
            steps: [
              { title: 'The naive way', text: '200 tenants each want a fine-tuned 8B. Full fine-tunes mean 200 × 16 GB of weights and roughly a GPU each, mostly idle. That is a lot of money for 200 nearly identical models.', focus: ['ta', 'tb'], badges: [{ node: 'ta', text: '200 × 16 GB?', tone: 'bad' }] },
              { title: 'LoRA: share the base', text: 'Each tenant instead gets a small LoRA adapter (~50 MB). One replica loads the 8B base once and can serve every adapter on top of it.', focus: ['base', 'reg'], badges: [{ node: 'base', text: '1 base, N adapters', tone: 'good' }] },
              { title: 'Route by model name', text: 'Tenant A’s request names `base-8b:acme-legal`; the router sends it to the LoRA pool. A request for the 70B model goes to the large pool instead.', focus: ['ta', 'r', 'base', 'big'], flows: [{ from: 'ta', to: 'r', label: 'acme-legal' }, { from: 'r', to: 'base' }, { from: 'r', to: 'big', label: '70B req' }] },
              { title: 'Adapter miss: load on demand', text: 'Tenant B’s adapter is not resident. The replica fetches `globex-support@v2` from the registry and loads it into a free slot. That first request pays a small delay.', focus: ['tb', 'r', 'base', 'reg', 'slots'], flows: [{ from: 'tb', to: 'r', label: 'globex-support' }, { from: 'r', to: 'base' }, { from: 'reg', to: 'base', label: 'load v2' }, { from: 'base', to: 'slots', label: 'insert' }], badges: [{ node: 'slots', text: 'MISS', tone: 'warn' }] },
              { title: 'Mixed batch, LRU eviction', text: 'A and B now run **in the same batch**; specialised kernels apply each request’s own adapter. When all slots are full, the least-recently-used adapter is evicted, exactly like a cache.', focus: ['base', 'slots'], badges: [{ node: 'slots', text: '8/8 · evict LRU', tone: 'info' }, { node: 'base', text: 'A + B in 1 batch', tone: 'good' }] },
              { title: 'Versioned rollouts', text: 'A new `acme-legal@v4` passes evals (chapter 9). Flip the alias to v4 for 10% of traffic, then 100%; roll back by pointing the alias at v3. No redeploy of the GPU pool.', focus: ['reg', 'r'], badges: [{ node: 'reg', text: 'alias → v4', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'multi-LoRA serving (vLLM)', code: `
vllm serve meta-llama/Llama-3.1-8B-Instruct \\
  --enable-lora \\
  --max-loras 8 \\              # adapters resident in GPU memory at once
  --max-lora-rank 64 \\
  --lora-modules acme-legal=/adapters/acme-legal/v3 globex-support=/adapters/globex/v2

# clients just pick the adapter by name through the OpenAI-compatible API
curl localhost:8000/v1/chat/completions -d '{"model": "acme-legal", "messages": [...]}'` },
        { type: 'callout', tone: 'tip', text: 'Treat models and adapters like any deployable artifact: immutable versions in a registry, human-friendly aliases for routing, and a changelog of which eval results each version passed.' },
      ],
    },
    {
      title: 'GPU capacity planning',
      subtopics: ['Memory budget: weights + KV cache + overhead', 'Tensor parallelism when a model doesn’t fit', 'Throughput per replica, measured at your SLO', 'Sizing the fleet: peak, headroom, N+1', 'Reserved vs on-demand vs spot; self-host vs API'],
      blocks: [
        { type: 'p', text: 'Capacity planning for GPUs is the same back-of-envelope discipline as for any service: estimate demand, measure what one unit can do **at your latency target**, divide, then add headroom and redundancy. The difference is the price tag: a mistake of a few replicas is a five- or six-figure monthly bill.' },
        { type: 'p', text: '**Memory first.** Weights take roughly `parameters × bytes per parameter` (FP16/BF16 = 2 bytes, FP8 = 1, INT4 ≈ 0.5). Leave ~10% for activations and runtime overhead. Everything else is KV cache, which sets how many tokens can be in flight. If the weights do not fit on one GPU, split each layer across several GPUs with **tensor parallelism** (they talk over fast links like NVLink), or across stages with pipeline parallelism. **Then throughput:** do not trust spec sheets; run a load test with your real prompt and output lengths and find the tokens per second one replica sustains while still meeting your TTFT and ITL targets.' },
        {
          type: 'iso',
          scene: {
            title: 'Fitting a 70B model and sizing the fleet',
            caption: 'Memory decides the replica shape; a load test at your SLO decides the replica count.',
            nodes: [
              { id: 'm', kind: 'llm', x: 0, y: 1.4, label: '70B model', sub: '140 GB in FP16', desc: '70 billion parameters × 2 bytes = 140 GB of weights before any KV cache.' },
              { id: 'g0', kind: 'gpu', x: 2.6, y: 0, label: 'GPU 0', sub: '80 GB', desc: 'One 80 GB data-centre GPU. On its own it cannot even hold the weights.' },
              { id: 'g1', kind: 'gpu', x: 5, y: 0, label: 'GPU 1', sub: '80 GB', appear: 1, desc: 'Tensor-parallel peer: holds a quarter of every layer.' },
              { id: 'g2', kind: 'gpu', x: 2.6, y: 2.6, label: 'GPU 2', sub: '80 GB', appear: 1, desc: 'Tensor-parallel peer.' },
              { id: 'g3', kind: 'gpu', x: 5, y: 2.6, label: 'GPU 3', sub: '80 GB', appear: 1, desc: 'Tensor-parallel peer. The 4 GPUs exchange activations every layer over NVLink, so they must sit in the same machine.' },
              { id: 'kv', kind: 'cache', x: 7.6, y: 1.3, label: 'KV budget', sub: '~150 GB', appear: 2, desc: '320 GB total − 140 GB weights − ~30 GB overhead ≈ 150 GB for KV cache across the 4 GPUs.' },
              { id: 'lt', kind: 'pipeline', x: 2.6, y: 5.2, label: 'Load test', sub: 'real prompts @ SLO', appear: 3, desc: 'Replays production-like traffic (prompt and output length distribution) and finds the highest throughput that still meets TTFT and ITL targets.' },
              { id: 'fleet', kind: 'k8s', x: 8, y: 4.4, label: 'Fleet plan', sub: 'replicas × GPUs', appear: 4, desc: 'Peak demand ÷ per-replica throughput, plus headroom and N+1, per region.' },
            ],
            edges: [{ from: 'm', to: 'g0' }, { from: 'g0', to: 'g1' }, { from: 'g0', to: 'g2' }, { from: 'g1', to: 'g3' }, { from: 'g2', to: 'g3' }, { from: 'g3', to: 'kv' }, { from: 'lt', to: 'fleet' }],
            steps: [
              { title: 'It does not fit', text: '140 GB of weights into an 80 GB GPU: out of memory before serving a single token.', focus: ['m', 'g0'], flows: [{ from: 'm', to: 'g0', label: '140 GB' }], badges: [{ node: 'g0', text: 'OOM', tone: 'bad' }] },
              { title: 'Tensor parallel × 4', text: 'Split every layer across 4 GPUs in one server (TP=4). Each holds 35 GB of weights and computes a quarter of each matrix multiply, syncing over NVLink.', focus: ['g0', 'g1', 'g2', 'g3'], flows: [{ from: 'g0', to: 'g1', label: 'NVLink' }, { from: 'g2', to: 'g3', label: 'NVLink' }], badges: [{ node: 'g0', text: '35 GB', tone: 'good' }, { node: 'g3', text: '35 GB', tone: 'good' }] },
              { title: 'What is left is KV cache', text: '≈150 GB of KV at ~320 KB per token ≈ 470k tokens in flight, e.g. ~115 concurrent conversations of 4k tokens. That ceiling, not FLOPs, usually limits concurrency.', focus: ['g3', 'kv'], badges: [{ node: 'kv', text: '~470k tokens', tone: 'info' }] },
              { title: 'Measure, don’t guess', text: 'A load test with real traffic shapes finds one TP=4 replica sustains, say, **2,500 output tokens/s** while keeping TTFT p95 < 1 s and ITL p95 < 50 ms. Past that, latency explodes.', focus: ['lt'], badges: [{ node: 'lt', text: '2.5k tok/s @ SLO', tone: 'good' }] },
              { title: 'Size the fleet', text: 'Peak demand 30k output tok/s ÷ 2.5k = 12 replicas. Add 30% headroom (16) and +1 for failures and deploys = **17 replicas × 4 GPUs = 68 GPUs** per region.', focus: ['lt', 'fleet'], flows: [{ from: 'lt', to: 'fleet', label: '12 → 17' }], badges: [{ node: 'fleet', text: '68 GPUs', tone: 'info' }] },
              { title: 'Buy it wisely', text: 'Cover the always-on baseline with reserved or committed capacity, bursts with on-demand, and batch jobs with cheap, interruptible spot GPUs. Then compare the total with simply paying an API per token.', focus: ['fleet'], badges: [{ node: 'fleet', text: 'reserved + spot', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a capacity estimate you can paste into a design doc', code: `
params_b, bytes_per_param = 70, 2            # 70B in BF16
gpu_mem_gb, tp = 80, 4                       # 4 × 80 GB GPUs per replica
weights_gb = params_b * bytes_per_param      # 140
kv_gb = gpu_mem_gb * tp * 0.9 - weights_gb   # ~148 left for KV after ~10% overhead

peak_out_tok_s = 30_000                      # from traffic estimate
per_replica_tok_s = 2_500                    # from YOUR load test at YOUR SLO
replicas = math.ceil(peak_out_tok_s / per_replica_tok_s * 1.3) + 1   # headroom + N+1
print(weights_gb, round(kv_gb), replicas, replicas * tp, "GPUs")    # 140 148 17 68 GPUs` },
        {
          type: 'table',
          head: ['Option', 'Good when', 'Watch out for'],
          rows: [
            ['Hosted API (per token)', 'Spiky or small volume, need frontier quality, no GPU team', 'Rate limits, data residency, cost at very high volume'],
            ['Dedicated / reserved GPUs', 'Steady high volume, open models are good enough', 'Paying for idle time; ops burden'],
            ['On-demand GPUs', 'Bursts above the baseline', 'Availability: GPU capacity can simply be unavailable'],
            ['Spot / preemptible', 'Batch inference, evals, re-embedding', 'Can be reclaimed at short notice: checkpoint work'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'Self-hosting usually only wins when utilisation stays high. A GPU that is 15% busy costs the same per hour as one that is 90% busy, while an API bills only what you use. Do the break-even with your real traffic curve, and include the people cost of running GPUs.' },
      ],
    },
    {
      title: 'Quantization & speculative decoding trade-offs',
      subtopics: ['Quantization: FP16 → FP8 / INT8 / INT4', 'Quality vs memory vs speed', 'KV cache quantization', 'Speculative decoding: draft, then verify', 'When the tricks backfire'],
      blocks: [
        { type: 'p', text: '**Quantization** stores weights (and sometimes activations or the KV cache) with fewer bits: FP16 → FP8 or INT8 halves memory, INT4 roughly quarters it. Because decode is memory-bound, reading half the bytes makes it faster too, and the freed memory becomes KV cache, i.e. more concurrent users. The price is some quality loss, usually tiny for FP8/INT8 on modern hardware and more noticeable for aggressive 4-bit schemes on reasoning, maths and code. The only way to know is to run **your** evals (chapter 9) on the quantized model.' },
        { type: 'p', text: '**Speculative decoding** attacks decode latency differently. A small, fast **draft** model (or extra prediction heads, or n-gram lookup) guesses the next few tokens. The big **target** model then checks all of them in **one** forward pass, which costs about the same as generating one token because decode is memory-bound. It keeps the longest prefix it agrees with plus one token of its own. With a good draft you get 2–3 tokens per expensive pass, and the output distribution is the same as the target model alone.' },
        {
          type: 'iso',
          scene: {
            title: 'Quantize to fit, then draft-and-verify to go faster',
            caption: 'Both trade something (a little quality, or extra compute) for memory and latency. Measure before you ship.',
            nodes: [
              { id: 'p', kind: 'doc', x: 0, y: 2, label: 'Context so far', sub: '“The cat”', desc: 'The tokens generated so far in this request.' },
              { id: 'd', kind: 'llm', x: 2.6, y: 0, label: 'Draft model', sub: '1B · very fast', color: 'teal', desc: 'A small model from the same family (same tokenizer) that is cheap to run and usually right on easy tokens.' },
              { id: 'q', kind: 'disk', x: 3.2, y: 3.6, label: 'FP8 weights', sub: '140 → 70 GB', desc: 'The target model quantized from BF16 to FP8: half the memory, half the bytes read per decode step.' },
              { id: 't', kind: 'llm', x: 6, y: 2.4, label: 'Target model', sub: '70B', color: 'purple', desc: 'The model whose quality you actually want. Verifies the draft’s guesses in a single forward pass.' },
              { id: 'o', kind: 'browser', x: 8.6, y: 2.4, label: 'Output', desc: 'The tokens actually emitted to the user.' },
            ],
            edges: [{ from: 'p', to: 'd' }, { from: 'd', to: 't' }, { from: 'q', to: 't' }, { from: 'p', to: 't' }, { from: 't', to: 'o' }],
            steps: [
              { title: 'Quantize the target', text: 'Converting the 70B from BF16 to FP8 halves its weights to 70 GB. It now fits on 2 GPUs instead of 4, or keeps 4 GPUs with far more room for KV cache.', focus: ['q', 't'], flows: [{ from: 'q', to: 't', label: '70 GB' }], badges: [{ node: 'q', text: '−50% memory', tone: 'good' }] },
              { title: 'Check quality on your evals', text: 'FP8 scores within noise of BF16 on the team’s eval suite. An INT4 version is smaller still but loses a few points on the code-generation set, so it is rejected for that feature.', focus: ['t'], badges: [{ node: 't', text: 'FP8 ✓ · INT4 ✗ code', tone: 'info' }] },
              { title: 'Draft guesses ahead', text: 'Instead of the 70B producing one token, the cheap draft model proposes the next 4: “sat on the mat”. That takes a fraction of a big-model step.', focus: ['p', 'd'], flows: [{ from: 'p', to: 'd' }, { from: 'd', to: 't', label: 'sat on the mat' }], badges: [{ node: 'd', text: '4 guesses', tone: 'info' }] },
              { title: 'Verify in one pass', text: 'The target runs **one** forward pass over context + 4 guesses and compares each guess with what it would have produced. It agrees with “sat on the”, disagrees at “mat” and picks “sofa”.', focus: ['p', 'd', 't'], flows: [{ from: 'p', to: 't', label: 'context' }], badges: [{ node: 't', text: '3/4 accepted', tone: 'good' }] },
              { title: 'Four tokens for one big step', text: 'Output gets “sat on the sofa”: 3 accepted + 1 correction from a single expensive pass. The text is exactly what the target would have produced on its own; only faster.', focus: ['t', 'o'], flows: [{ from: 't', to: 'o', label: '4 tokens', color: 'green' }], badges: [{ node: 'o', text: '~2–3× faster ITL', tone: 'good' }] },
              { title: 'When it backfires', text: 'At very large batch sizes the GPU is already compute-bound, so verifying guesses is no longer free. On creative or unusual text the draft is often wrong, and rejected guesses are pure waste. Benchmark at your real batch sizes.', focus: ['d', 't'], badges: [{ node: 'd', text: 'acceptance 30%', tone: 'bad' }, { node: 't', text: 'busy batch: slower', tone: 'warn' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Technique', 'Saves', 'Costs', 'Typical use'],
          rows: [
            ['FP8 / INT8 weights', '~50% memory, faster decode', 'Small, usually negligible quality loss', 'Default on hardware that supports FP8'],
            ['INT4 (AWQ, GPTQ…)', '~75% memory', 'Noticeable loss on hard tasks; check evals', 'Fitting big models on few / small GPUs'],
            ['FP8 KV cache', '~50% KV memory → more users', 'Slight accuracy risk on long contexts', 'Long-context or high-concurrency serving'],
            ['Speculative decoding', 'Lower per-token latency', 'Extra compute; gains drop at high batch', 'Latency-sensitive, low/medium load'],
            ['Smaller model + distillation', 'Everything', 'Training effort, lower ceiling', 'High-volume narrow tasks'],
          ],
        },
        { type: 'code', lang: 'bash', title: 'turning them on (flags vary by engine version)', code: `
vllm serve meta-llama/Llama-3.1-70B-Instruct \\
  --tensor-parallel-size 2 \\
  --quantization fp8 \\                 # quantize weights to FP8 at load time
  --kv-cache-dtype fp8 \\               # store KV cache in FP8: more room for users
  --speculative-config '{"model": "meta-llama/Llama-3.2-1B-Instruct", "num_speculative_tokens": 4}'` },
        { type: 'callout', tone: 'key', text: 'Every serving optimisation is a trade: memory, latency, throughput or quality. Change one thing at a time, and gate it on the same eval suite and load test you use for any other release.' },
      ],
    },
  ],
  sde: [
    'Read TTFT and inter-token latency separately when an AI feature feels slow: high TTFT points at long prompts or queueing; high ITL points at overloaded decode or huge batches.',
    'Put stable prompt parts (system prompt, tool schemas, few-shot examples) first and keep them byte-identical so prefix caching and provider prompt caching actually hit.',
    'Autoscale model servers on engine metrics (requests waiting, KV usage) with KEDA, never on CPU, and set a termination grace period longer than your longest generation.',
    'Use the KV-cache formula and a load test at your SLO to size GPU fleets in design docs; show weights, KV budget, per-replica throughput, headroom and N+1.',
    'Serve per-customer fine-tunes as LoRA adapters on a shared base, with versioned adapters and aliases in a registry.',
    'Budget for GPU cold starts of minutes: keep min replicas or a warm node pool, pre-pull images and cache weights on local disk.',
    'Treat quantization, speculative decoding and engine upgrades as releases: gate them on evals and a load test, and roll them out like any other change.',
  ],
  project: 'Deploy vLLM with a small open model on a single GPU (or a cloud GPU instance), expose Prometheus metrics, load-test it with a realistic prompt mix to find throughput at a TTFT/ITL target, then add a KEDA ScaledObject on `num_requests_waiting` and compare FP16 vs FP8 on a small eval set.',
  tools: 'vLLM, SGLang, TensorRT-LLM, Hugging Face TGI, NVIDIA Triton, KServe, Ray Serve, KEDA, Karpenter, Prometheus + DCGM exporter, GuideLLM / load-testing tools',
};

export default chapter;
