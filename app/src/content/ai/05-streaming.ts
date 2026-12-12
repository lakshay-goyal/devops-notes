import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'streaming',
  track: 'ai',
  order: 5,
  title: 'Streaming & real-time AI UX',
  why: 'Users judge AI by how fast it *starts* talking, and long-lived streams break every assumption of request/response infrastructure.',
  level: 'Advanced',
  duration: '1 week',
  tldr:
    'A model produces its answer one token at a time over many seconds, so good AI products **stream**: the first words appear in under a second and the rest flows in. Streaming changes the infrastructure: connections stay open for a minute instead of 50 ms, proxies must not buffer, deploys must drain connections, a Stop button must actually stop the GPU, slow clients must not stall generation, and a dropped Wi-Fi connection should resume where it left off. Voice assistants push this to the extreme, with a whole speech → text → model → speech pipeline under a one-second budget.',
  analogy:
    'Non-streaming is a waiter who disappears for 15 minutes and returns with all five courses at once. Streaming is a tasting menu: the first plate arrives quickly and the rest keeps coming. The kitchen now has to track every table’s progress, stop cooking when a table leaves, and remember which course table 12 was on when they step outside for a phone call.',
  topics: [
    {
      title: 'Token streaming: SSE vs WebSockets',
      subtopics: ['Why stream tokens', 'Server-Sent Events (SSE)', 'WebSockets', 'Choosing between them', 'Proxy & buffering gotchas'],
      blocks: [
        { type: 'p', text: '**Why stream tokens**: a 500-token answer at 50 tokens/s takes 10 s to generate. Without streaming the user stares at a spinner for 10 s; with streaming they start reading at the time-to-first-token, often under a second. Perceived latency drops by 10× without the model getting any faster.' },
        {
          type: 'list',
          items: [
            '**Server-Sent Events (SSE)**: a normal HTTP response with `Content-Type: text/event-stream` that the server keeps open and writes small `data:` events into. One direction only (server → client), plain HTTP, works through most proxies, and has a built-in resume mechanism (event ids). Most model provider APIs stream to you this way.',
            '**WebSockets**: an HTTP connection upgraded into a full-duplex, message-based channel. Both sides can send at any time: good for voice (audio up and down), collaborative editing, or sending “interrupt” mid-generation. You design your own message protocol, reconnect logic and heartbeats.',
            '**Choosing between them**: for chat-style text streaming, SSE (or a streamed `fetch` response) is simpler and plays nicely with HTTP infrastructure, auth and caching layers. Pick WebSockets when the client must also stream data *up* continuously.',
            '**Proxy & buffering gotchas**: reverse proxies, CDNs and compression middleware love to buffer responses until they are complete, which silently turns your stream back into one big blob. Disable buffering for streaming routes, send periodic heartbeats so idle timeouts don’t kill quiet streams, and make sure every hop’s timeout exceeds your longest stream.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'One streamed answer through the edge, and how it breaks',
            nodes: [
              { id: 'b', kind: 'browser', x: 0, y: 2.5, label: 'Browser', desc: 'Reads the response body as a stream and renders tokens as they arrive.' },
              { id: 'mob', kind: 'phone', x: 0, y: 5, label: 'Voice app', sub: 'WebSocket', desc: 'A mobile app that streams microphone audio up and receives audio and text down over one WebSocket.' },
              { id: 'cdn', kind: 'cdn', x: 2.5, y: 2.5, label: 'CDN / edge', desc: 'Terminates TLS near the user. Must pass streaming responses through without buffering or compressing them whole.' },
              { id: 'lb', kind: 'lb', x: 5, y: 2.5, label: 'Load balancer', desc: 'L7 balancer. Its idle timeout must be longer than the longest silence in a stream.' },
              { id: 'api', kind: 'server', x: 7.5, y: 2.5, label: 'Chat API', desc: 'Calls the model with `stream: true` and re-emits each chunk as an SSE event.' },
              { id: 'llm', kind: 'llm', x: 10, y: 2.5, label: 'LLM', color: 'purple', desc: 'Emits tokens one at a time.' },
            ],
            edges: [{ from: 'b', to: 'cdn' }, { from: 'mob', to: 'cdn' }, { from: 'cdn', to: 'lb' }, { from: 'lb', to: 'api' }, { from: 'api', to: 'llm' }],
            steps: [
              { title: 'Without streaming', text: 'The API waits for the full 500-token answer and returns it at once. The user stares at a spinner for 10 seconds.', focus: ['b', 'api', 'llm'], flows: [{ from: 'b', to: 'cdn', label: 'POST /chat' }, { from: 'cdn', to: 'lb' }, { from: 'lb', to: 'api' }, { from: 'api', to: 'llm' }], badges: [{ node: 'b', text: 'spinner 10s', tone: 'bad' }] },
              { title: 'SSE: tokens as events', text: 'With `stream: true` the API writes each chunk as `data: {...}\\n\\n` into an open `text/event-stream` response. The first words appear at ~0.6 s.', focus: ['b', 'cdn', 'lb', 'api', 'llm'], flows: [{ from: 'llm', to: 'api', label: 'tok', color: 'green' }, { from: 'api', to: 'lb', label: 'data:', color: 'green' }, { from: 'lb', to: 'cdn', color: 'green' }, { from: 'cdn', to: 'b', label: 'data:', color: 'green' }], badges: [{ node: 'b', text: 'first words 0.6s', tone: 'good' }] },
              { title: 'Gotcha: a buffering proxy', text: 'A new edge rule enables response compression with buffering. The edge now waits for the end of the response, and users see everything appear at once after 10 s, as if streaming were off.', focus: ['cdn', 'b'], flows: [{ from: 'lb', to: 'cdn', label: 'tokens', color: 'green' }], badges: [{ node: 'cdn', text: 'buffering!', tone: 'bad' }] },
              { title: 'Gotcha: idle timeouts', text: 'During a 70 s tool call no tokens flow. The load balancer’s 60 s idle timeout closes the connection. Fix: send an SSE comment line (`: ping`) every 15 s.', focus: ['lb', 'api'], flows: [{ from: 'api', to: 'lb', label: ': ping', color: 'yellow' }], badges: [{ node: 'lb', text: 'idle 60s', tone: 'warn' }] },
              { title: 'WebSockets for two-way streams', text: 'The voice app needs to send audio *up* while receiving audio *down*, and to send “stop” at any moment. It upgrades to a WebSocket through the same edge.', focus: ['mob', 'cdn', 'lb', 'api'], flows: [{ from: 'mob', to: 'cdn', label: 'audio ↑' }, { from: 'cdn', to: 'mob', label: 'audio ↓', color: 'green' }], badges: [{ node: 'mob', text: 'full duplex', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'SSE from the server (Node/Express)', code: `
app.post('/chat', async (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'X-Accel-Buffering': 'no',             // tell Nginx-style proxies not to buffer
  });
  const ping = setInterval(() => res.write(': ping\\n\\n'), 15_000);   // keep idle timeouts happy
  let id = 0;
  for await (const chunk of llm.stream(req.body.messages)) {
    res.write(\`id: \${++id}\\ndata: \${JSON.stringify({ text: chunk.text })}\\n\\n\`);
  }
  res.write('event: done\\ndata: {}\\n\\n');
  clearInterval(ping);
  res.end();
});` },
        { type: 'code', lang: 'typescript', title: 'reading it in the browser (fetch, because EventSource is GET-only)', code: `
const res = await fetch('/chat', { method: 'POST', body: JSON.stringify({ messages }) });
const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
let buf = '';
while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  buf += value;
  const events = buf.split('\\n\\n'); buf = events.pop()!;   // keep the partial event
  for (const ev of events) render(parseSse(ev));             // append tokens to the UI
}` },
        {
          type: 'compare',
          items: [
            { title: 'SSE', points: ['Server → client only', 'Plain HTTP: works with existing auth, proxies, HTTP/2', 'Built-in event ids for resume', 'Default for text chat streaming'] },
            { title: 'WebSockets', points: ['Full duplex, low overhead per message', 'Needs upgrade support at every hop', 'You build reconnect, resume and heartbeats', 'Default for voice and collaborative apps'] },
          ],
        },
        { type: 'callout', tone: 'sde', text: 'If “streaming works locally but not in staging”, it is almost always a buffering hop: a proxy, a CDN rule, compression middleware, or a serverless platform that buffers responses. Test with `curl -N` at each hop.' },
      ],
    },
    {
      title: 'Scaling long-lived streaming connections',
      subtopics: ['Connections, not requests', 'Load balancer & idle timeouts', 'Graceful draining on deploy', 'Decoupling generation from delivery (pub/sub)'],
      blocks: [
        { type: 'p', text: '**Connections, not requests**: a normal API request holds a connection for ~50 ms. An AI stream holds it for 10 s to several minutes. At the same request rate you have 100–1000× more *concurrent* connections, so capacity is measured in open connections and memory per connection. Use async I/O servers (Node, Go, Python asyncio), not one thread per connection.' },
        { type: 'p', text: '**Load balancer & idle timeouts**: use least-connections balancing (round-robin piles long streams onto unlucky servers) and set idle timeouts above your heartbeat interval at every hop. **Graceful draining on deploy**: a rolling deploy cannot just kill a server holding 5,000 live streams. Mark it not-ready so no new streams arrive, let existing ones finish within a grace period, and tell the rest to reconnect.' },
        { type: 'p', text: '**Decoupling generation from delivery (pub/sub)**: the most robust design separates the process that *runs the model* from the process that *holds the client connection*. Generation workers publish tokens to a per-response channel (Redis Streams, NATS, Kafka); thin edge servers subscribe and forward. This is the publish/subscribe pattern from the Message Queues chapter, and it makes deploys, reconnects and multi-device viewing straightforward.' },
        {
          type: 'iso',
          scene: {
            title: 'Edge servers hold connections; workers generate; a bus connects them',
            caption: 'An edge deploy no longer interrupts generation.',
            zones: [{ id: 'ez', x: 4, y: -0.9, w: 2, d: 7.4, label: 'Stream edge tier', color: 'blue' }],
            nodes: [
              { id: 'users', kind: 'browser', x: 0, y: 2.5, label: 'Clients', sub: '200k streams', desc: 'Hundreds of thousands of open SSE connections at peak.' },
              { id: 'lb', kind: 'lb', x: 2.5, y: 2.5, label: 'L7 LB', sub: 'least-conn', desc: 'Balances by open connections, with a 120 s idle timeout and health checks that respect draining.' },
              { id: 'e1', kind: 'server', x: 5, y: 0, label: 'Edge 1', desc: 'Async server holding ~50k connections. Subscribes to the bus for each stream it serves.' },
              { id: 'e2', kind: 'server', x: 5, y: 2.5, label: 'Edge 2', desc: 'Identical edge server; about to be replaced by a rolling deploy.' },
              { id: 'e3', kind: 'server', x: 5, y: 5.4, label: 'Edge 3', sub: 'new version', appear: 3, desc: 'The replacement started by the deploy.' },
              { id: 'bus', kind: 'queue', x: 7.5, y: 2.5, label: 'Token bus', sub: 'Redis Streams', desc: 'One stream per response id. Workers append chunks; any edge can read them, from the start or from any id.' },
              { id: 'llm', kind: 'llm', x: 10, y: 0, label: 'LLM', color: 'purple', desc: 'Model provider or self-hosted fleet.' },
              { id: 'gen', kind: 'server', x: 10, y: 2.5, label: 'Gen workers', desc: 'Run the orchestration and model calls. Scaled on model concurrency, completely separate from connection count.' },
            ],
            edges: [{ from: 'users', to: 'lb' }, { from: 'lb', to: 'e1' }, { from: 'lb', to: 'e2' }, { from: 'lb', to: 'e3' }, { from: 'e1', to: 'bus' }, { from: 'e2', to: 'bus' }, { from: 'e3', to: 'bus' }, { from: 'gen', to: 'bus' }, { from: 'gen', to: 'llm' }],
            steps: [
              { title: 'Connections, not requests', text: '200k users each hold a stream open for ~30 s. The edge tier is sized for open connections and memory, not requests per second.', focus: ['users', 'lb', 'e1', 'e2'], flows: [{ from: 'users', to: 'lb', label: 'SSE' }, { from: 'lb', to: 'e1' }, { from: 'lb', to: 'e2' }], badges: [{ node: 'e1', text: '50k conns', tone: 'info' }, { node: 'e2', text: '50k conns', tone: 'info' }] },
              { title: 'Generate once, publish to the bus', text: 'A generation worker calls the model and appends each chunk to stream `resp:77`. The edge serving that user reads it and forwards it as SSE events.', focus: ['gen', 'llm', 'bus', 'e2'], flows: [{ from: 'llm', to: 'gen', label: 'tokens', color: 'green' }, { from: 'gen', to: 'bus', label: 'XADD resp:77' }, { from: 'bus', to: 'e2', label: 'XREAD', color: 'green' }] },
              { title: 'Timeouts and balancing', text: 'Least-connections balancing keeps edges even. Heartbeats every 15 s keep every hop’s idle timer from expiring during long tool calls.', focus: ['lb', 'e1', 'e2'], badges: [{ node: 'lb', text: 'idle 120s · least-conn', tone: 'good' }] },
              { title: 'Deploy: drain Edge 2', text: 'The deploy marks Edge 2 not-ready. The LB stops sending new streams there; Edge 3 (new version) starts taking them. Edge 2 gets 2 minutes to let its streams finish.', focus: ['lb', 'e2', 'e3'], flows: [{ from: 'lb', to: 'e3', label: 'new streams' }], badges: [{ node: 'e2', text: 'draining', tone: 'warn' }, { node: 'e3', text: 'ready', tone: 'good' }] },
              { title: 'Stragglers reconnect elsewhere', text: 'Edge 2 shuts down; its remaining clients reconnect and land on Edge 3, which resumes each response from the bus at the last event id they saw.', focus: ['users', 'lb', 'e2', 'e3', 'bus'], down: ['e2'], flows: [{ from: 'users', to: 'lb', label: 'reconnect' }, { from: 'lb', to: 'e3' }, { from: 'bus', to: 'e3', label: 'resume', color: 'green' }] },
              { title: 'Generation never noticed', text: 'The workers kept generating throughout; no model call was cancelled or repeated. Edges and workers scale and deploy independently.', focus: ['gen', 'bus', 'llm'], down: ['e2'], flows: [{ from: 'gen', to: 'bus', label: 'XADD' }], badges: [{ node: 'gen', text: '0 restarts', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'give streaming pods time to drain (Kubernetes)', code: `
spec:
  terminationGracePeriodSeconds: 150        # longer than a typical stream
  containers:
    - name: stream-edge
      readinessProbe:                        # fails as soon as draining starts
        httpGet: { path: /ready, port: 8080 }
        periodSeconds: 2
      lifecycle:
        preStop:                             # stop taking new streams, let LB notice, then drain
          exec: { command: ["sh", "-c", "curl -s -XPOST localhost:8080/drain; sleep 120"] }` },
        { type: 'callout', tone: 'key', text: 'Separate **who generates** from **who delivers**. Once tokens go through a bus keyed by response id, reconnects, deploys, multi-device viewing and stop buttons all become simple operations on that stream.' },
      ],
    },
    {
      title: 'Cancellation & backpressure',
      subtopics: ['Propagating cancellation to the model', 'Stop buttons & abort signals', 'Backpressure on slow clients', 'Billing for partial output'],
      blocks: [
        { type: 'p', text: 'In normal APIs, a client disconnect wastes a few milliseconds of work. In AI APIs, it can waste **minutes of GPU time and real money**: if nothing tells the model to stop, it keeps generating 2,000 tokens for a closed browser tab. Cancellation must travel all the way down the chain.' },
        {
          type: 'list',
          items: [
            '**Stop buttons & abort signals**: the browser aborts its `fetch` with an `AbortController` (or sends a `stop` message over WebSocket / calls `POST /responses/:id/cancel` in a decoupled design).',
            '**Propagating cancellation to the model**: the server notices the closed connection (or cancel message) and aborts its upstream call; the gateway closes the provider stream; the inference server frees the sequence’s batch slot and KV cache. Every hop must pass the cancel on, like context cancellation in Go.',
            '**Backpressure on slow clients**: a phone on a weak network may read slower than tokens arrive. Each connection has a send buffer; if it grows without limit you run out of memory. Coalesce tokens into fewer, larger writes, cap the buffer, and if a client falls too far behind, close it and let it resume from the last event id. Never let one slow reader slow down generation.',
            '**Billing for partial output**: providers typically bill the input tokens plus the output tokens actually generated before cancellation. Record usage on cancel too, or your cost dashboards will under-count.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Stop means stop: cancel propagates to the GPU',
            nodes: [
              { id: 'buf', kind: 'cache', x: 2.5, y: 0, label: 'Send buffer', sub: 'per connection', desc: 'Bytes waiting to be written to a client socket. Must be capped.' },
              { id: 'meter', kind: 'cpu', x: 5, y: 0, label: 'Usage meter', desc: 'Records the tokens actually generated, including for cancelled streams.' },
              { id: 'b', kind: 'browser', x: 0, y: 2.5, label: 'Browser', desc: 'Has a Stop button wired to an AbortController.' },
              { id: 'api', kind: 'server', x: 2.5, y: 2.5, label: 'Chat API', desc: 'Watches for client disconnects and passes cancellation upstream.' },
              { id: 'mg', kind: 'gateway', x: 5, y: 2.5, label: 'Model gateway', color: 'purple', desc: 'Closes the provider stream when its caller cancels, and emits a usage record.' },
              { id: 'gpu', kind: 'gpu', x: 7.5, y: 2.5, label: 'Inference GPU', desc: 'Generating this sequence in a continuous batch. Freeing it lets a waiting request start.' },
              { id: 'slow', kind: 'phone', x: 0, y: 5, label: 'Slow client', sub: 'weak network', desc: 'Reads 20 tokens/s while the model produces 80 tokens/s.' },
            ],
            edges: [{ from: 'b', to: 'api' }, { from: 'slow', to: 'api' }, { from: 'api', to: 'mg' }, { from: 'mg', to: 'gpu' }, { from: 'api', to: 'buf', dashed: true }, { from: 'mg', to: 'meter', dashed: true }],
            steps: [
              { title: 'Streaming normally', text: 'Tokens flow from the GPU through the gateway and API to the browser at ~60 tokens/s.', focus: ['b', 'api', 'mg', 'gpu'], flows: [{ from: 'gpu', to: 'mg', label: 'tok', color: 'green' }, { from: 'mg', to: 'api', color: 'green' }, { from: 'api', to: 'b', color: 'green' }] },
              { title: 'User presses Stop', text: 'After reading two sentences the user has their answer and clicks Stop. The browser aborts the fetch and the connection closes.', focus: ['b', 'api'], flows: [{ from: 'b', to: 'api', label: 'abort', color: 'red' }], badges: [{ node: 'b', text: 'Stop', tone: 'warn' }] },
              { title: 'Cancel travels down', text: 'The API sees the close and aborts its upstream call; the gateway closes the provider stream; the inference server drops the sequence and frees its KV cache.', focus: ['api', 'mg', 'gpu'], flows: [{ from: 'api', to: 'mg', label: 'cancel', color: 'red' }, { from: 'mg', to: 'gpu', label: 'cancel', color: 'red' }], badges: [{ node: 'gpu', text: 'slot freed', tone: 'good' }] },
              { title: 'Bill what was generated', text: 'The gateway records the 140 output tokens generated before the cancel (not the 2,000 it would have produced).', focus: ['mg', 'meter'], flows: [{ from: 'mg', to: 'meter', label: 'out=140 · cancelled' }], badges: [{ node: 'meter', text: 'saved ~1.8k tok', tone: 'good' }] },
              { title: 'A slow reader', text: 'A phone on a weak network reads slower than tokens arrive. Its send buffer keeps growing, and with thousands of such clients the server would run out of memory.', focus: ['slow', 'api', 'buf'], flows: [{ from: 'api', to: 'slow', label: 'tok tok tok', color: 'orange' }], badges: [{ node: 'buf', text: '2 MB and rising', tone: 'bad' }] },
              { title: 'Backpressure policy', text: 'The server coalesces tokens into one write every 50 ms and caps the buffer. If the cap is hit it closes the connection; the client resumes from its last event id. Generation is never slowed for one reader.', focus: ['api', 'buf', 'slow'], flows: [{ from: 'api', to: 'slow', label: 'batched 50 ms' }], badges: [{ node: 'buf', text: 'cap 256 KB', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'cancel end-to-end', code: `
// browser
const ctrl = new AbortController();
stopButton.onclick = () => ctrl.abort();
await fetch('/chat', { method: 'POST', body, signal: ctrl.signal });

// server: tie the upstream call to the client connection
app.post('/chat', async (req, res) => {
  const upstream = new AbortController();
  req.on('close', () => upstream.abort());               // client gone -> stop the model
  try {
    for await (const chunk of modelGateway.stream(req.body, { signal: upstream.signal })) {
      if (!res.write(sse(chunk))) await once(res, 'drain');  // respect socket backpressure
    }
  } catch (e) { if (!upstream.signal.aborted) throw e; }
  res.end();
});` },
        { type: 'callout', tone: 'warn', text: 'In agent workflows, decide what “stop” means. Stopping text generation is easy; stopping an agent that is halfway through a multi-step task should cancel the *workflow* (so no further tools run), not just the stream the user is watching.' },
      ],
    },
    {
      title: 'Resumable streams',
      subtopics: ['Event IDs & Last-Event-ID', 'Buffering streams in a log (Redis Streams)', 'Reconnect & replay', 'Continuing on another device'],
      blocks: [
        { type: 'p', text: 'Mobile networks drop, laptops sleep, trains enter tunnels. If a disconnect means “your 90-second answer is gone, please ask again”, users pay twice in time and you pay twice in tokens. Resumable streams make a disconnect a hiccup.' },
        {
          type: 'list',
          items: [
            '**Event IDs & Last-Event-ID**: every SSE event carries an `id:`. When a browser `EventSource` reconnects, it automatically sends a `Last-Event-ID` header; with a custom `fetch` client you send it yourself. The server then knows exactly where the client stopped.',
            '**Buffering streams in a log (Redis Streams)**: generation appends each chunk to a per-response append-only log with a TTL (Redis Streams `XADD`, or Kafka / NATS JetStream). This is the same log-as-source-of-truth idea as event sourcing: delivery is just reading the log.',
            '**Reconnect & replay**: on reconnect, *any* edge server reads the log from the client’s last id (`XRANGE` / `XREAD`), sends the missed chunks quickly, then tails new ones. No sticky sessions needed.',
            '**Continuing on another device**: because the response lives in the log under a response id, a phone can open the same conversation and attach to the in-progress answer. When generation completes, the final message is persisted to the database and the log can expire.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Disconnect mid-answer, reconnect with Last-Event-ID',
            nodes: [
              { id: 'b', kind: 'browser', x: 0, y: 2.5, label: 'Laptop', desc: 'Reading a long answer when the Wi-Fi drops.' },
              { id: 'ph', kind: 'phone', x: 0, y: 5, label: 'Phone', sub: 'same account', desc: 'The same user opening the conversation on another device.' },
              { id: 'lb', kind: 'lb', x: 2.5, y: 2.5, label: 'Load balancer', desc: 'No sticky sessions: any edge can serve any stream.' },
              { id: 'ea', kind: 'server', x: 5, y: 0, label: 'Edge A', desc: 'Served the original connection.' },
              { id: 'eb', kind: 'server', x: 5, y: 5.4, label: 'Edge B', desc: 'A different edge that picks up the reconnect.' },
              { id: 'log', kind: 'queue', x: 7.5, y: 2.5, label: 'Response log', sub: 'Redis Stream', desc: 'Stream `resp:77`: every chunk with a monotonically increasing id, kept for an hour after completion.' },
              { id: 'gen', kind: 'server', x: 10, y: 2.5, label: 'Generator', desc: 'Keeps generating regardless of who is connected, and writes the final answer to the database at the end.' },
            ],
            edges: [{ from: 'b', to: 'lb' }, { from: 'ph', to: 'lb' }, { from: 'lb', to: 'ea' }, { from: 'lb', to: 'eb' }, { from: 'ea', to: 'log' }, { from: 'eb', to: 'log' }, { from: 'gen', to: 'log' }],
            steps: [
              { title: 'Every chunk has an id', text: 'The generator appends chunks to `resp:77`. Edge A tails the log and sends each as an SSE event with `id: 118`, `id: 119`, `id: 120`…', focus: ['gen', 'log', 'ea', 'lb', 'b'], flows: [{ from: 'gen', to: 'log', label: 'XADD' }, { from: 'log', to: 'ea', color: 'green' }, { from: 'ea', to: 'lb', color: 'green' }, { from: 'lb', to: 'b', label: 'id: 120', color: 'green' }] },
              { title: 'The connection drops', text: 'The laptop’s Wi-Fi drops after event 120. The browser’s connection is gone; Edge A notices and releases it.', focus: ['b', 'lb'], flows: [{ from: 'lb', to: 'b', label: 'lost', color: 'red' }], badges: [{ node: 'b', text: 'offline at id 120', tone: 'bad' }] },
              { title: 'Generation continues', text: 'Nothing upstream depends on the client connection. The generator keeps appending events 121…260 to the log.', focus: ['gen', 'log'], flows: [{ from: 'gen', to: 'log', label: 'XADD 121…' }], badges: [{ node: 'log', text: 'id 260', tone: 'info' }] },
              { title: 'Reconnect with Last-Event-ID', text: 'Back online, the browser reconnects with `Last-Event-ID: 120`. The load balancer routes it to Edge B; no stickiness needed.', focus: ['b', 'lb', 'eb'], flows: [{ from: 'b', to: 'lb', label: 'Last-Event-ID: 120' }, { from: 'lb', to: 'eb' }] },
              { title: 'Replay, then tail', text: 'Edge B reads the log after id 120, sends the 140 missed events in one burst, then keeps tailing live. The user sees the answer “catch up” instantly.', focus: ['eb', 'log', 'lb', 'b'], flows: [{ from: 'log', to: 'eb', label: 'XRANGE 121-', color: 'green' }, { from: 'eb', to: 'lb', color: 'green' }, { from: 'lb', to: 'b', label: 'replay 140', color: 'green' }], badges: [{ node: 'b', text: 'caught up', tone: 'good' }] },
              { title: 'Same answer on another device', text: 'The user opens the chat on their phone. It attaches to `resp:77` from id 0 and shows the same answer still streaming. When done, the final message is saved to the DB and the log expires.', focus: ['ph', 'lb', 'eb', 'log'], flows: [{ from: 'ph', to: 'lb', label: 'attach resp:77' }, { from: 'log', to: 'eb', label: 'from 0', color: 'green' }], badges: [{ node: 'ph', text: 'live', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'resume from Last-Event-ID using Redis Streams', code: `
app.get('/responses/:id/stream', async (req, res) => {
  startSse(res);
  const key = \`resp:\${req.params.id}\`;
  let last = req.header('Last-Event-ID') ?? '0';          // '0' = from the beginning
  while (!res.writableEnded) {
    // block up to 15 s for entries after 'last'; returns the backlog immediately if any
    const batch = await redis.xread('BLOCK', 15000, 'STREAMS', key, last);
    if (!batch) { res.write(': ping\\n\\n'); continue; }
    for (const [entryId, fields] of batch[0][1]) {
      res.write(\`id: \${entryId}\\ndata: \${fields[1]}\\n\\n\`);
      last = entryId;
      if (fields[0] === 'done') return res.end();
    }
  }
});` },
        { type: 'callout', tone: 'tip', text: 'Give each response log a TTL (e.g. 1 hour after completion) and cap its length. It is a delivery buffer, not the system of record; the finished message belongs in your database.' },
      ],
    },
    {
      title: 'Real-time voice pipelines',
      subtopics: ['Cascaded pipeline: STT → LLM → TTS', 'Speech-to-speech models', 'Voice activity detection & turn-taking', 'Barge-in (interruptions)', 'The voice latency budget'],
      blocks: [
        { type: 'p', text: 'In a voice conversation, silence feels broken after about a second. A voice agent must hear, think and speak inside that window, while the user may interrupt at any time. It is streaming at every stage at once.' },
        {
          type: 'list',
          items: [
            '**Cascaded pipeline: STT → LLM → TTS**: audio streams to a speech-to-text model that emits partial transcripts; the final transcript goes to the LLM; the LLM’s streamed text is cut into sentences and each sentence is sent to text-to-speech, whose audio streams back. Each stage starts before the previous one finishes. Every stage is swappable and the text in the middle is easy to log, moderate and evaluate.',
            '**Speech-to-speech models**: a single model takes audio in and produces audio out directly (often over WebRTC or WebSocket “realtime” APIs). Lower latency and it keeps tone and emotion, but less control: harder to insert text guardrails, swap components or debug.',
            '**Voice activity detection & turn-taking**: a small VAD model tells speech from silence; an end-of-turn detector decides when the user has *finished* (not just paused to think). Too eager and you interrupt people; too slow and the bot feels sluggish.',
            '**Barge-in (interruptions)**: when the user starts speaking while the bot is talking, stop audio playback immediately, cancel the in-flight LLM and TTS work (cancellation propagation again), and trim the conversation history to what the user actually heard.',
            '**The voice latency budget**: from the user stopping speaking to the first bot audio, aim for under ~800 ms. Every stage gets a slice of that budget.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'A cascaded voice agent with barge-in',
            nodes: [
              { id: 'vad', kind: 'cpu', x: 2.5, y: 0, label: 'VAD + turn', sub: 'end-of-turn', desc: 'Detects speech vs silence and predicts when the user has finished their turn.' },
              { id: 'stt', kind: 'gpu', x: 5, y: 0, label: 'Streaming STT', desc: 'Speech-to-text that emits partial transcripts every ~100 ms and a final one at end of turn.' },
              { id: 'ph', kind: 'phone', x: 0, y: 2.5, label: 'Caller', desc: 'A customer on a phone call or in a mobile app.' },
              { id: 'ms', kind: 'server', x: 2.5, y: 2.5, label: 'Media server', sub: 'WebRTC', desc: 'Terminates WebRTC / telephony, handles jitter and echo cancellation, and routes 20 ms audio frames to and from the pipeline.' },
              { id: 'llm', kind: 'llm', x: 5, y: 2.5, label: 'LLM', color: 'purple', desc: 'Streams the reply text; may call tools (e.g. look up the booking).' },
              { id: 's2s', kind: 'llm', x: 7.5, y: 2.5, label: 'Speech-to-speech', sub: 'alternative', color: 'orange', appear: 5, desc: 'A single model that replaces STT + LLM + TTS: audio in, audio out.' },
              { id: 'tts', kind: 'gpu', x: 5, y: 5.4, label: 'Streaming TTS', desc: 'Text-to-speech that starts producing audio from the first sentence while the LLM is still writing the rest.' },
            ],
            edges: [{ from: 'ph', to: 'ms' }, { from: 'ms', to: 'vad' }, { from: 'vad', to: 'stt' }, { from: 'stt', to: 'llm' }, { from: 'llm', to: 'tts' }, { from: 'tts', to: 'ms' }, { from: 'ms', to: 's2s', dashed: true }],
            steps: [
              { title: 'Audio streams in', text: 'The caller speaks. 20 ms audio frames flow over WebRTC to the media server and on to streaming STT, which emits partial transcripts as they speak.', focus: ['ph', 'ms', 'vad', 'stt'], flows: [{ from: 'ph', to: 'ms', label: 'audio' }, { from: 'ms', to: 'vad' }, { from: 'vad', to: 'stt', label: 'frames' }], badges: [{ node: 'stt', text: '“I need to move my…”', tone: 'info' }] },
              { title: 'End of turn', text: 'The caller stops. After ~300 ms of silence the turn detector decides they are done, and the final transcript goes to the LLM.', focus: ['vad', 'stt', 'llm'], flows: [{ from: 'stt', to: 'llm', label: 'final text' }], badges: [{ node: 'vad', text: 'turn end +300ms', tone: 'good' }] },
              { title: 'Think in a stream', text: 'The LLM streams its reply. As soon as the first sentence is complete, it is handed to TTS while the rest is still being generated.', focus: ['llm', 'tts'], flows: [{ from: 'llm', to: 'tts', label: 'sentence 1' }], badges: [{ node: 'llm', text: 'TTFT 350ms', tone: 'good' }] },
              { title: 'Speak in a stream', text: 'TTS streams audio for sentence 1 back through the media server. The caller hears the bot about 0.8 s after they stopped talking.', focus: ['tts', 'ms', 'ph'], flows: [{ from: 'tts', to: 'ms', label: 'audio', color: 'green' }, { from: 'ms', to: 'ph', color: 'green' }], badges: [{ node: 'ph', text: 'reply at ~0.8s', tone: 'good' }] },
              { title: 'Barge-in', text: 'Mid-sentence the caller says “no, Thursday”. VAD detects speech: playback stops at once, the LLM and TTS work in flight is cancelled, and history is trimmed to what the caller actually heard.', focus: ['ph', 'ms', 'vad', 'llm', 'tts'], flows: [{ from: 'ph', to: 'ms', label: '“no, Thursday”', color: 'orange' }, { from: 'ms', to: 'tts', label: 'stop', color: 'red' }, { from: 'ms', to: 'llm', label: 'cancel', color: 'red' }], badges: [{ node: 'tts', text: 'cut at word 7', tone: 'warn' }] },
              { title: 'Alternative: speech-to-speech', text: 'A speech-to-speech model collapses the three stages into one, cutting latency and keeping tone of voice, at the cost of less control over guardrails, logging and component choice.', focus: ['ms', 's2s'], flows: [{ from: 'ms', to: 's2s', label: 'audio', color: 'orange' }, { from: 's2s', to: 'ms', label: 'audio', color: 'green' }], badges: [{ node: 's2s', text: 'one hop', tone: 'info' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Stage', 'Typical budget', 'How to shrink it'],
          rows: [
            ['End-of-turn detection', '200–500 ms', 'Smarter turn models instead of fixed silence timeouts'],
            ['STT final transcript', '100–300 ms', 'Streaming STT; partials already processed during speech'],
            ['LLM time to first sentence', '300–600 ms', 'Small/fast model, short prompts, prompt caching, co-location'],
            ['TTS time to first audio', '100–300 ms', 'Streaming TTS, start on first sentence'],
            ['Network & media', '50–150 ms', 'WebRTC (UDP), servers close to users'],
          ],
        },
        { type: 'code', lang: 'python', title: 'barge-in = cancel the in-flight turn', code: `
async def conversation(audio_in, audio_out):
    speaking: asyncio.Task | None = None
    async for event in turn_detector(audio_in):          # VAD + STT events
        if event.type == "user_started_speaking" and speaking:
            speaking.cancel()                            # stop LLM + TTS for this turn
            audio_out.flush()                            # stop playback NOW
            history.trim_to(audio_out.played_text())     # only keep what was heard
        elif event.type == "user_turn_ended":
            speaking = asyncio.create_task(respond(event.transcript, audio_out))

async def respond(text, audio_out):
    async for sentence in sentences(llm.stream(history.add_user(text))):
        async for chunk in tts.stream(sentence):         # audio starts after sentence 1
            await audio_out.write(chunk)` },
        { type: 'callout', tone: 'sde', text: 'Instrument voice agents per stage: turn-end delay, STT latency, LLM TTFT, TTS first-audio, and barge-in count. “The bot feels slow” is always one of those five numbers.' },
      ],
    },
  ],
  sde: [
    'Stream every user-facing generation; measure and alert on TTFT as the primary latency SLO for chat features.',
    'When streaming breaks in a new environment, test each hop with `curl -N` to find the buffering proxy, CDN rule or compression middleware.',
    'Size streaming tiers by concurrent connections and memory, use least-connections balancing, heartbeats, and drain-on-deploy with a long grace period.',
    'Decouple generation from delivery with a per-response log (Redis Streams / NATS) so reconnects, deploys and multi-device viewing are easy.',
    'Wire Stop buttons and client disconnects all the way to the model call; check in code review that the upstream call receives an abort signal.',
    'Add event ids to every SSE event and support `Last-Event-ID` so dropped connections resume instead of re-generating.',
    'For voice, keep a per-stage latency budget and handle barge-in by cancelling the in-flight turn and trimming history.',
  ],
  project: 'Build a chat backend where generation workers write tokens to Redis Streams and stateless SSE edge servers deliver them: support `Last-Event-ID` resume, a Stop button that cancels the upstream model call, heartbeats, and graceful draining. Kill an edge mid-answer and show the client resuming on another edge without re-generating.',
  tools: 'SSE / fetch streams, WebSockets, WebRTC, Redis Streams / NATS, Nginx / Envoy, Kubernetes, streaming STT and TTS APIs, OpenTelemetry',
};

export default chapter;
