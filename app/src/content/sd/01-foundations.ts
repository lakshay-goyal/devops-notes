import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'foundations',
  track: 'sd',
  order: 1,
  title: 'Foundations & thinking framework',
  why: 'Learn how to approach any design problem.',
  level: 'Beginner',
  duration: '1–2 weeks',
  tldr:
    'System design is deciding **which boxes** (servers, databases, caches, queues) a product needs, **how they talk**, and **what happens when traffic grows or something breaks**. There is no single right answer, only trade-offs you can justify. This chapter gives you the repeatable framework: clarify requirements, estimate the numbers, sketch the architecture, then reason about latency, failures and cost.',
  analogy:
    'Designing a system is like planning a restaurant. Before buying ovens you ask: how many guests per night, how fast must food arrive, what happens if a chef is sick? The menu is the functional requirement; “serve 300 guests in under 20 minutes” is the non-functional one; the kitchen layout is the architecture.',
  topics: [
    {
      title: 'What is system design',
      subtopics: ['High-level design (HLD) vs low-level design (LLD)', 'Trade-offs mindset', 'No perfect design', 'How to tell you built a good system'],
      blocks: [
        { type: 'p', text: 'Writing code answers “how does this function work?”. System design answers “how do many programs, machines and data stores work **together** to serve real users reliably?”. It is the blueprint you draw before (and while) writing code.' },
        { type: 'p', text: '**High-level design (HLD)** is the zoomed-out map: which services exist, which database each uses, where the cache and queue sit, and how requests flow between them. **Low-level design (LLD)** zooms into one box: classes, interfaces, database tables, API payloads, algorithms. A design doc usually starts with HLD and drills into LLD only for the risky parts.' },
        {
          type: 'iso',
          scene: {
            title: 'Zooming from HLD into LLD',
            caption: 'HLD decides the boxes and arrows; LLD decides what is inside one box.',
            nodes: [
              { id: 'u', kind: 'phone', x: 0, y: 3, label: 'Mobile app', desc: 'The client. In HLD it is just “the user”; we do not care about its screens yet.' },
              { id: 'api', kind: 'gateway', x: 2.6, y: 3, label: 'API', sub: 'REST', desc: 'Entry point. HLD says it exists and which services it routes to.' },
              { id: 'order', kind: 'server', x: 5.2, y: 1.6, label: 'Order service', desc: 'Creates and tracks orders. In LLD we would design its classes, table schema and endpoints.' },
              { id: 'pay', kind: 'server', x: 5.2, y: 4.4, label: 'Payment service', desc: 'Talks to the payment provider. A risky part, so it deserves an LLD section.' },
              { id: 'db', kind: 'db', x: 7.8, y: 1.6, label: 'Orders DB', sub: 'Postgres', desc: 'HLD picks “a relational DB”. LLD picks the tables, columns and indexes.' },
              { id: 'q', kind: 'queue', x: 7.8, y: 4.4, label: 'Events', sub: 'queue', desc: 'Decouples payment from email/notifications. HLD-level decision.' },
              { id: 'cls', kind: 'code', x: 5.2, y: 7, label: 'Order class', sub: 'LLD detail', appear: 3, desc: '`class Order { id, userId, status, total; pay(); cancel() }` plus a state machine CREATED → PAID → SHIPPED.' },
              { id: 'tbl', kind: 'doc', x: 7.8, y: 7, label: 'orders table', sub: 'LLD detail', appear: 3, desc: '`orders(id PK, user_id INDEX, status, total_cents, created_at)`.' },
            ],
            edges: [
              { from: 'u', to: 'api' }, { from: 'api', to: 'order' }, { from: 'api', to: 'pay' }, { from: 'order', to: 'db' }, { from: 'pay', to: 'q' },
              { from: 'order', to: 'cls', dashed: true }, { from: 'cls', to: 'tbl', dashed: true },
            ],
            steps: [
              { title: 'HLD: the boxes', text: 'Start with the big pieces: client, API, two services, a database and a queue. No code yet, just responsibilities.', focus: ['u', 'api', 'order', 'pay', 'db', 'q'] },
              { title: 'HLD: the request path', text: 'Trace one user action end to end. “Place order” goes app → API → order service → DB, then payment publishes an event.', flows: [{ from: 'u', to: 'api', label: 'POST /orders' }, { from: 'api', to: 'order' }, { from: 'order', to: 'db', label: 'INSERT' }, { from: 'pay', to: 'q', label: 'paid' }] },
              { title: 'HLD: trade-offs', text: 'Why a queue? So a slow email service never blocks checkout. Every arrow should have a reason you can say out loud.', focus: ['pay', 'q'], badges: [{ node: 'q', text: 'decouples', tone: 'info' }] },
              { title: 'LLD: inside one box', text: 'Now zoom into the order service: the class, its states and the table it writes. This is low-level design.', focus: ['order', 'cls', 'tbl'], badges: [{ node: 'cls', text: 'LLD', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Trade-offs mindset.** Every choice buys something and costs something. A cache buys speed and costs freshness. Replicas buy availability and cost consistency. Microservices buy team independence and cost operational complexity. A good engineer does not say “X is best”; they say “X is better **here** because we care more about A than B”.' },
        { type: 'p', text: '**No perfect design.** Requirements change, traffic grows, budgets shrink. The design that is right for 1,000 users (one server, one database) is wrong for 100 million, and the design for 100 million is wasteful for 1,000. Aim for the simplest design that meets today’s needs with a clear path to the next 10×.' },
        {
          type: 'list',
          items: [
            '**It meets the requirements**: the features work and the latency / availability targets are hit.',
            '**It scales**: you can handle 10× traffic by adding machines, not rewriting.',
            '**It fails gracefully**: one server dying is a non-event; a region dying is survivable.',
            '**It is observable**: when something breaks you can see where and why (metrics, logs, traces).',
            '**It is simple and cheap enough**: new engineers can understand it and the cloud bill is sane.',
            '**It is evolvable**: changing one part does not require changing everything.',
          ],
        },
        { type: 'callout', tone: 'key', text: 'A good design is not the one with the most boxes. It is the **simplest** design whose trade-offs you can explain against the requirements.' },
      ],
    },
    {
      title: 'Requirements',
      subtopics: ['Functional requirements', 'Non-functional requirements (scale, latency, availability, consistency, durability)', 'Constraints & assumptions'],
      blocks: [
        { type: 'p', text: 'The most common design mistake is building the wrong thing. Before drawing a single box, write down what the system must do and how well it must do it.' },
        { type: 'p', text: '**Functional requirements** are the features: “users can post a tweet”, “users see a home timeline”, “users can follow others”. They are verbs. Keep the list short (3–5 core features) and explicitly mark what is out of scope.' },
        { type: 'p', text: '**Non-functional requirements (NFRs)** are the qualities: how fast, how big, how reliable. They drive the architecture far more than features do. Two apps with identical features (a chat app for 10 people vs for 1 billion) have completely different designs because of NFRs.' },
        {
          type: 'table',
          head: ['NFR', 'Question to ask', 'Example target'],
          rows: [
            ['Scale', 'How many users, requests, bytes?', '100M DAU, 100k reads/s'],
            ['Latency', 'How fast must a response be, at which percentile?', 'Timeline p99 < 200 ms'],
            ['Availability', 'How much downtime is acceptable?', '99.9% = ~43 min/month'],
            ['Consistency', 'Must every reader see the latest write immediately?', 'Likes can lag 5 s; payments cannot'],
            ['Durability', 'Can we ever lose data once acknowledged?', 'Zero loss for posts; logs can drop'],
          ],
        },
        { type: 'p', text: '**Constraints & assumptions** are the boundaries you are designing inside: “must run on AWS”, “team of 4”, “launch in 3 months”, “reads outnumber writes 100:1”, “average tweet is 300 bytes”. Write assumptions down explicitly. If one turns out wrong, everyone can see which part of the design to revisit.' },
        { type: 'code', lang: 'yaml', title: 'requirements section of a design doc', code: `
functional:
  - post a tweet (text + optional image)
  - follow / unfollow a user
  - view home timeline (people I follow, newest first)
out_of_scope: [DMs, ads, search]
non_functional:
  scale: 100M DAU, read:write = 100:1
  latency: timeline p99 < 200ms
  availability: 99.9%
  consistency: eventual for timeline (a few seconds is fine)
  durability: never lose a posted tweet
assumptions:
  - avg tweet 300 bytes, 10% have a 1 MB image
  - peak traffic = 3x average` },
        { type: 'callout', tone: 'sde', text: 'In a design review, if nobody can state the latency and availability target, stop and agree on them first. Most “which database?” arguments disappear once the NFRs are written down.' },
      ],
    },
    {
      title: 'Back-of-the-envelope estimation',
      subtopics: ['Powers of two', 'Latency numbers every programmer should know', 'QPS, peak QPS', 'Storage & bandwidth estimates', 'DAU/MAU maths'],
      blocks: [
        { type: 'p', text: 'Back-of-the-envelope estimation is quick, rough arithmetic to find out **which order of magnitude** you are dealing with. Is it 10 requests per second (one small server) or 100,000 (a fleet plus caches)? Being off by 2× is fine; being off by 1000× leads to the wrong design.' },
        { type: 'p', text: '**Powers of two** let you convert sizes in your head. Memorise the ladder: 2¹⁰ ≈ 1 thousand (KB), 2²⁰ ≈ 1 million (MB), 2³⁰ ≈ 1 billion (GB), 2⁴⁰ ≈ 1 trillion (TB), 2⁵⁰ (PB). One ASCII character = 1 byte, a UUID = 16 bytes, an `int64` = 8 bytes.' },
        {
          type: 'table',
          head: ['Power', 'Approx value', 'Name'],
          rows: [
            ['2¹⁰', '1 thousand', '1 KB'],
            ['2²⁰', '1 million', '1 MB'],
            ['2³⁰', '1 billion', '1 GB'],
            ['2⁴⁰', '1 trillion', '1 TB'],
            ['2⁵⁰', '1 quadrillion', '1 PB'],
          ],
        },
        { type: 'p', text: '**Latency numbers every programmer should know** (originally from Jeff Dean) tell you what is cheap and what is expensive. The pattern matters more than the exact values: memory is ~100× faster than SSD, SSD is ~100× faster than spinning disk, and anything crossing an ocean costs ~100 ms no matter how fast your code is.' },
        {
          type: 'table',
          head: ['Operation', 'Time', 'Feels like (if 1 ns = 1 s)'],
          rows: [
            ['L1 cache reference', '~1 ns', '1 second'],
            ['Main memory (RAM) reference', '~100 ns', '~2 minutes'],
            ['Read 1 MB sequentially from RAM', '~10 µs', '~3 hours'],
            ['SSD random read', '~100 µs', '~1 day'],
            ['Round trip within a datacenter', '~500 µs', '~6 days'],
            ['Read 1 MB sequentially from SSD', '~1 ms', '~12 days'],
            ['HDD disk seek', '~10 ms', '~4 months'],
            ['Round trip US ↔ Europe', '~150 ms', '~5 years'],
          ],
        },
        { type: 'p', text: '**DAU/MAU maths.** DAU = daily active users, MAU = monthly active users. DAU/MAU (“stickiness”) is often 20–60%. Estimates start from DAU: requests per day = DAU × actions per user per day. A day has 86,400 seconds; round it to **~100,000 (10⁵)** for easy division.' },
        { type: 'p', text: '**QPS, peak QPS.** QPS = queries (requests) per second. Average QPS = requests per day ÷ 10⁵. Traffic is never flat (evenings, events, launches), so **peak QPS** is usually 2–5× average. You size capacity for the peak, not the average.' },
        { type: 'p', text: '**Storage & bandwidth estimates.** Storage per day = new items per day × size per item; multiply by retention (e.g. 5 years) and by replication factor (often 3). Bandwidth = QPS × response size, computed separately for ingress (uploads) and egress (downloads).' },
        {
          type: 'iso',
          scene: {
            title: 'From 100M users to hardware, in five lines of maths',
            caption: 'A Twitter-like app: every number comes from the step before it.',
            nodes: [
              { id: 'users', kind: 'user', x: 0, y: 4, label: 'Users', sub: '100M DAU', desc: '100 million daily active users. Each posts ~2 tweets and reads ~100 tweets per day.' },
              { id: 'lb', kind: 'lb', x: 2.6, y: 4, label: 'Load balancer', desc: 'Spreads requests over the app fleet. Sized for peak QPS.' },
              { id: 'app', kind: 'server', x: 5.2, y: 4, label: 'App fleet', sub: 'N servers', desc: 'If one server handles ~5k simple requests/s, peak 350k QPS needs ~70 servers (plus headroom).' },
              { id: 'db', kind: 'db', x: 7.8, y: 2.4, label: 'Tweet store', sub: 'text', desc: '200M tweets/day × 300 B = 60 GB/day ≈ 22 TB/year before replication.' },
              { id: 'media', kind: 'bucket', x: 8.2, y: 6, label: 'Media store', sub: 'images', desc: '10% of tweets carry a 1 MB image: 20M × 1 MB = 20 TB/day. Media dwarfs text.' },
            ],
            edges: [{ from: 'users', to: 'lb' }, { from: 'lb', to: 'app' }, { from: 'app', to: 'db' }, { from: 'app', to: 'media' }],
            steps: [
              { title: 'Start from DAU', text: '100M DAU × 2 posts = **200M writes/day**. 100M × 100 reads = **10B reads/day**. Reads outnumber writes 50:1, so this is a read-heavy system.', focus: ['users'], badges: [{ node: 'users', text: '10B reads/day', tone: 'info' }] },
              { title: 'Average QPS', text: 'Divide by ~10⁵ seconds/day: 200M / 10⁵ ≈ **2k writes/s**; 10B / 10⁵ ≈ **100k reads/s**.', flows: [{ from: 'users', to: 'lb', label: '100k/s' }], badges: [{ node: 'lb', text: 'avg 100k QPS', tone: 'info' }] },
              { title: 'Peak QPS', text: 'Assume peak = 3× average: **~300k reads/s**. This is the number you size servers, caches and databases for.', flows: [{ from: 'users', to: 'lb', label: 'peak', color: 'orange', speed: 0.8 }, { from: 'lb', to: 'app', color: 'orange', speed: 0.8 }], badges: [{ node: 'lb', text: 'peak 300k QPS', tone: 'warn' }] },
              { title: 'Servers', text: 'At ~5k req/s per server, 300k needs ~60 servers. Add 30% headroom for failures and deploys: **~80 app servers**.', focus: ['lb', 'app'], badges: [{ node: 'app', text: '~80 servers', tone: 'good' }] },
              { title: 'Storage', text: 'Text: 60 GB/day. Media: 20 TB/day ≈ **7 PB/year**. Text fits in a sharded DB; media must go to object storage.', focus: ['app', 'db', 'media'], flows: [{ from: 'app', to: 'db', label: '60 GB/d' }, { from: 'app', to: 'media', label: '20 TB/d' }], badges: [{ node: 'media', text: '7 PB/yr', tone: 'warn' }] },
              { title: 'Bandwidth', text: 'Egress for images: if 10% of 100k reads/s load a 1 MB image, that is 10k MB/s ≈ **80 Gbps**. That number alone says: put a CDN in front.', focus: ['media', 'users'], flows: [{ from: 'media', to: 'users', label: '80 Gbps', color: 'red' }], badges: [{ node: 'users', text: 'needs a CDN', tone: 'bad' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'the estimate as a tiny script', code: `
DAU = 100e6
SEC_PER_DAY = 1e5                     # 86,400 rounded

writes_per_s = DAU * 2 / SEC_PER_DAY        # ~2,000
reads_per_s  = DAU * 100 / SEC_PER_DAY      # ~100,000
peak_reads   = reads_per_s * 3              # ~300,000

text_per_day  = DAU * 2 * 300               # bytes -> ~60 GB
media_per_day = DAU * 2 * 0.10 * 1e6        # bytes -> ~20 TB
print(peak_reads, text_per_day / 1e9, media_per_day / 1e12)` },
        { type: 'callout', tone: 'tip', text: 'Round aggressively: 86,400 → 10⁵, 2.5 → 3, 1,024 → 1,000. State each assumption as you go so others can check it.' },
      ],
    },
    {
      title: 'Performance maths',
      subtopics: ['Percentiles: p50, p95, p99', "Tail latency & 'tail at scale'", "Little's Law", 'Queueing & utilisation basics', "Amdahl's law"],
      blocks: [
        { type: 'p', text: 'Averages lie. If 99 requests take 10 ms and one takes 5 seconds, the average is ~60 ms, which describes nobody’s experience. **Percentiles** describe the distribution: **p50** (median) is what a typical request sees, **p95** means 95% of requests are faster than this, **p99** means 1 in 100 requests is slower. SLOs (service level objectives) are almost always written on p95/p99.' },
        { type: 'code', lang: 'python', title: 'percentiles vs average', code: `
import statistics
latencies_ms = [10] * 99 + [5000]          # 99 fast, 1 very slow
print(statistics.mean(latencies_ms))        # 59.9   -> misleading
q = statistics.quantiles(latencies_ms, n=100)
print(q[49], q[98])                         # p50 = 10, p99 ~ 4950 -> the truth` },
        { type: 'p', text: '**Tail latency** is the slow end of the distribution (p99, p99.9). It matters more than you think because of **“tail at scale”** (a famous Google paper): when one user request fans out to many backend calls, the user waits for the **slowest** one. If each backend is slow 1% of the time and a page calls 100 of them, then 1 − 0.99¹⁰⁰ ≈ **63%** of page loads hit at least one slow call.' },
        {
          type: 'iso',
          scene: {
            title: 'Tail at scale: one slow leaf ruins the whole request',
            caption: 'Fan-out turns a rare p99 into a common user experience; hedged requests fix it.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 4, label: 'User', desc: 'Waits for the full page, which needs every backend answer.' },
              { id: 'fe', kind: 'server', x: 2.6, y: 4, label: 'Frontend', sub: 'fan-out', desc: 'Sends one sub-request to each leaf and waits for all of them before responding.' },
              { id: 'l1', kind: 'server', x: 5.6, y: 0.6, label: 'Leaf 1', desc: 'Typical latency 10 ms.' },
              { id: 'l2', kind: 'server', x: 5.6, y: 3, label: 'Leaf 2', desc: 'Typical latency 10 ms.' },
              { id: 'l3', kind: 'server', x: 5.6, y: 5.4, label: 'Leaf 3', desc: 'Usually 10 ms, but right now it is doing a GC pause and takes 1 s.' },
              { id: 'l4', kind: 'server', x: 5.6, y: 7.8, label: 'Leaf 4', desc: 'Typical latency 10 ms.' },
              { id: 'l3b', kind: 'server', x: 8.2, y: 5.4, label: 'Leaf 3 replica', appear: 3, desc: 'Another copy of the same data. A hedged request sent here returns in 10 ms.' },
            ],
            edges: [{ from: 'u', to: 'fe' }, { from: 'fe', to: 'l1' }, { from: 'fe', to: 'l2' }, { from: 'fe', to: 'l3' }, { from: 'fe', to: 'l4' }, { from: 'fe', to: 'l3b', dashed: true }],
            steps: [
              { title: 'Fan-out', text: 'The frontend sends a sub-request to every leaf in parallel (real systems: 10s to 1000s of leaves).', flows: [{ from: 'u', to: 'fe' }, { from: 'fe', to: 'l1' }, { from: 'fe', to: 'l2' }, { from: 'fe', to: 'l3' }, { from: 'fe', to: 'l4' }] },
              { title: 'Most leaves are fast', text: 'Three leaves answer in 10 ms. But the frontend cannot respond yet: it needs all four answers.', flows: [{ from: 'l1', to: 'fe', label: '10ms', color: 'green' }, { from: 'l2', to: 'fe', label: '10ms', color: 'green' }, { from: 'l4', to: 'fe', label: '10ms', color: 'green' }], badges: [{ node: 'fe', text: 'waiting…', tone: 'warn' }] },
              { title: 'One leaf is in its tail', text: 'Leaf 3 hit a GC pause. Its p99 is 1 s, so the **whole user request** takes 1 s. With 100 leaves, 63% of requests look like this.', focus: ['fe', 'l3', 'u'], badges: [{ node: 'l3', text: '1000 ms', tone: 'bad' }, { node: 'u', text: 'page 1 s', tone: 'bad' }] },
              { title: 'Hedged request', text: 'Fix: if a leaf has not answered by its p95 (say 15 ms), send a duplicate request to a replica. Costs ~5% extra load.', focus: ['fe', 'l3', 'l3b'], flows: [{ from: 'fe', to: 'l3b', label: 'hedge @15ms', color: 'orange' }] },
              { title: 'First answer wins', text: 'The replica answers in 10 ms; the frontend uses it and cancels the slow one. User latency drops back to ~25 ms.', flows: [{ from: 'l3b', to: 'fe', label: '10ms', color: 'green' }, { from: 'fe', to: 'u', label: '200 OK', color: 'green' }], badges: [{ node: 'u', text: 'page 25 ms', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Little’s Law** links three numbers for any stable system: **L = λ × W**. L is the average number of requests in the system (in flight), λ (lambda) is the arrival rate (requests/second), and W is the average time each spends inside. It needs no assumptions about the traffic shape, which makes it incredibly handy for capacity planning.' },
        { type: 'code', lang: 'python', title: "Little's Law for sizing a thread pool", code: `
arrival_rate = 200        # requests per second (lambda)
time_in_system = 0.25     # seconds per request (W), e.g. waiting on a DB

in_flight = arrival_rate * time_in_system   # L = 50
# -> you need ~50 concurrent workers / DB connections, plus headroom.
# If the DB slows to 1 s per request, L jumps to 200: pools exhaust, queues grow.` },
        { type: 'p', text: '**Queueing & utilisation basics.** Utilisation (ρ) is how busy a server is: arrival rate ÷ capacity. The surprising part is that waiting time does not grow linearly. In the simplest queue model, average time ≈ service time ÷ (1 − ρ). At 50% busy you wait 2× the service time; at 90% you wait 10×; at 99% you wait 100×. That is why systems feel fine at 70% CPU and fall off a cliff at 95%.' },
        {
          type: 'iso',
          scene: {
            title: "Little's Law and the utilisation cliff",
            caption: 'Same servers, slightly more traffic, dramatically longer queues.',
            nodes: [
              { id: 'in', kind: 'user', x: 0, y: 4, label: 'Arrivals', sub: 'λ req/s', desc: 'Requests arriving. λ is the arrival rate.' },
              { id: 'q', kind: 'queue', x: 3, y: 4, label: 'Queue', sub: 'waiting', desc: 'Requests that arrived while every worker was busy. Queue length is the visible symptom of high utilisation.' },
              { id: 'w1', kind: 'server', x: 6, y: 2.6, label: 'Worker 1', desc: 'Takes 100 ms per request, so it can do 10 req/s.' },
              { id: 'w2', kind: 'server', x: 6, y: 5.4, label: 'Worker 2', desc: 'Takes 100 ms per request, so it can do 10 req/s. Total capacity: 20 req/s.' },
              { id: 'mon', kind: 'monitor', x: 3, y: 1.2, label: 'Dashboard', desc: 'Shows utilisation, queue length (L) and latency (W).' },
            ],
            edges: [{ from: 'in', to: 'q' }, { from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }, { from: 'mon', to: 'q', dashed: true }],
            steps: [
              { title: 'Capacity', text: 'Two workers × 10 req/s each = **20 req/s capacity**. Each request takes W = 100 ms when nobody is waiting.', focus: ['w1', 'w2'], badges: [{ node: 'w1', text: '10/s', tone: 'info' }, { node: 'w2', text: '10/s', tone: 'info' }] },
              { title: '50% busy', text: 'λ = 10 req/s → ρ = 50%. Queue is usually empty, W ≈ 200 ms. Little: L = 10 × 0.2 = **2 in flight**.', flows: [{ from: 'in', to: 'q', label: '10/s' }, { from: 'q', to: 'w1' }], badges: [{ node: 'mon', text: 'ρ 50% · W 0.2s', tone: 'good' }] },
              { title: '90% busy', text: 'λ = 18 req/s → ρ = 90%. Bursts pile up; W ≈ 1 s. L = 18 × 1 = **18 in flight**. Only 80% more traffic, 5× the latency.', flows: [{ from: 'in', to: 'q', label: '18/s', color: 'orange', speed: 0.9 }, { from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }], badges: [{ node: 'mon', text: 'ρ 90% · W 1s', tone: 'warn' }, { node: 'q', text: 'growing', tone: 'warn' }] },
              { title: 'Over 100%', text: 'λ = 22 req/s > capacity. The queue grows **forever**; latency climbs until clients time out and retry, adding even more load.', flows: [{ from: 'in', to: 'q', label: '22/s', color: 'red', speed: 0.6 }], badges: [{ node: 'q', text: '∞ backlog', tone: 'bad' }, { node: 'mon', text: 'ρ 110%', tone: 'bad' }] },
              { title: 'Fix: capacity + limits', text: 'Add workers to bring ρ back to ~60–70%, and cap the queue (shed load with 429/503) so latency stays bounded.', focus: ['q', 'w1', 'w2'], badges: [{ node: 'q', text: 'max 50', tone: 'good' }, { node: 'mon', text: 'target ρ ≤ 70%', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Amdahl’s law** says the speed-up from parallelism is capped by the part that cannot be parallelised. If 10% of a job is serial, then even with infinite machines the best speed-up is 1 / 0.10 = **10×**. Formula: speed-up = 1 / (S + (1 − S) / N), where S is the serial fraction and N the number of workers. In systems this “serial part” is often a single database, a global lock, or one coordinator.' },
        { type: 'callout', tone: 'key', text: 'Watch p99 not the average, keep utilisation below ~70%, and use L = λ × W to size pools. These three rules explain most “why is it slow?” incidents.' },
      ],
    },
    {
      title: 'Core trade-offs',
      subtopics: ['Performance vs scalability', 'Latency vs throughput', 'Availability vs consistency', 'Cost vs complexity', 'Cost-aware design (hidden cloud costs)'],
      blocks: [
        { type: 'p', text: 'A handful of trade-offs show up in almost every design discussion. Learning their names lets you spot them quickly and talk about them precisely.' },
        { type: 'p', text: '**Performance vs scalability.** A *performance* problem means the system is slow for a single user. A *scalability* problem means it is fast for one user but slow under load. They need different fixes: performance → better algorithms, indexes, caching; scalability → more machines, partitioning, removing shared bottlenecks.' },
        { type: 'p', text: '**Latency vs throughput.** Latency is how long one request takes (ms). Throughput is how many requests finish per second. They often fight: batching 100 writes into one disk flush raises throughput but each write waits longer. A highway analogy: latency is how long your drive takes; throughput is how many cars pass per hour.' },
        { type: 'p', text: '**Availability vs consistency.** When data is copied to several machines and the network between them breaks (a *partition*), you must choose: keep answering (available, but some answers may be stale) or refuse until the copies agree (consistent, but some requests fail). This is the CAP theorem in practice; it is covered deeply in the distributed systems chapter.' },
        {
          type: 'iso',
          scene: {
            title: 'Availability vs consistency during a network partition',
            caption: 'When the link between replicas breaks, each side must pick: answer or stay correct.',
            nodes: [
              { id: 'ua', kind: 'user', x: 0, y: 3, label: 'User in EU', desc: 'Writes to the nearest replica.' },
              { id: 'a', kind: 'db', x: 2.4, y: 3, label: 'Replica EU', desc: 'One copy of the data.' },
              { id: 'net', kind: 'cloud', x: 4.8, y: 3, label: 'WAN link', desc: 'The network between regions. It can and does fail.' },
              { id: 'b', kind: 'db', x: 7.2, y: 3, label: 'Replica US', desc: 'Another copy of the same data.' },
              { id: 'ub', kind: 'user', x: 9.6, y: 3, label: 'User in US', desc: 'Reads from the nearest replica.' },
            ],
            zones: [
              { id: 'eu', x: -0.8, y: 1.6, w: 4, d: 2.8, label: 'eu-west', color: 'blue' },
              { id: 'us', x: 6.4, y: 1.6, w: 4, d: 2.8, label: 'us-east', color: 'green' },
            ],
            edges: [{ from: 'ua', to: 'a' }, { from: 'a', to: 'net' }, { from: 'net', to: 'b' }, { from: 'b', to: 'ub' }],
            steps: [
              { title: 'Normal day', text: 'EU user sets `balance = 50`. The write replicates over the WAN; the US user reads 50. Consistent **and** available.', flows: [{ from: 'ua', to: 'a', label: 'SET 50' }, { from: 'a', to: 'net' }, { from: 'net', to: 'b', label: 'replicate' }, { from: 'b', to: 'ub', label: '50' }] },
              { title: 'Partition', text: 'The WAN link fails. The replicas can no longer talk. Each one must decide what to do on its own.', down: ['net'], badges: [{ node: 'net', text: 'partition', tone: 'bad' }] },
              { title: 'Choice 1: consistency (CP)', text: 'US replica refuses reads/writes it cannot confirm. Data stays correct, but US users get errors. Right for bank balances.', down: ['net'], flows: [{ from: 'ub', to: 'b', label: 'GET' }, { from: 'b', to: 'ub', label: '503', color: 'red' }], badges: [{ node: 'b', text: 'refuses', tone: 'warn' }] },
              { title: 'Choice 2: availability (AP)', text: 'Both replicas keep serving. EU writes 70, US still says 50. Users get answers, maybe stale ones. Right for like counts.', down: ['net'], flows: [{ from: 'ua', to: 'a', label: 'SET 70' }, { from: 'b', to: 'ub', label: '50 (stale)', color: 'orange' }], badges: [{ node: 'a', text: '70', tone: 'info' }, { node: 'b', text: '50', tone: 'warn' }] },
              { title: 'Heal', text: 'The link recovers and replicas reconcile (e.g. last-write-wins). AP systems must have a merge rule; CP systems simply resume.', flows: [{ from: 'a', to: 'net', color: 'green' }, { from: 'net', to: 'b', label: 'sync 70', color: 'green' }], badges: [{ node: 'b', text: '70', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Cost vs complexity.** Every extra component (a cache, a queue, a second region) costs money and adds failure modes, on-call load and things to learn. Sometimes the cheapest option in engineer-hours is a bigger single database rather than a sharded cluster. Complexity is a cost even when it does not appear on the bill.' },
        { type: 'p', text: '**Cost-aware design (hidden cloud costs).** The obvious cost is compute. The surprises are elsewhere: **data egress** (sending bytes out of the cloud or across regions/AZs), NAT gateway processing fees, per-request charges on object storage and serverless, log ingestion, idle over-provisioned instances, and managed-service premiums. A design that ships 80 Gbps of images straight from S3 instead of a CDN can cost more than every server combined.' },
        {
          type: 'table',
          head: ['Hidden cost', 'How it sneaks in', 'Design fix'],
          rows: [
            ['Egress', 'Serving media directly from the cloud', 'CDN, compression, smaller images'],
            ['Cross-AZ traffic', 'Chatty services spread across zones', 'Keep chatty pairs in one AZ, batch calls'],
            ['NAT gateway', 'Private servers pulling big files from the internet', 'VPC endpoints for S3 / registries'],
            ['Logs & metrics', 'Debug logs in production, high-cardinality metrics', 'Sampling, log levels, retention limits'],
            ['Idle capacity', 'Sizing for peak 24/7', 'Auto-scaling, spot / reserved instances'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'When you propose a design, add one line per trade-off: “we choose X over Y because Z”. Reviewers stop arguing about the choice and start checking the reason.' },
      ],
    },
    {
      title: 'Basic architecture',
      subtopics: ['Client–server', 'Single server setup', 'What happens when you type a URL into a browser', '10 components of a production web app', 'Scale from zero to millions of users'],
      blocks: [
        { type: 'p', text: '**Client–server** is the basic shape of almost every system: a *client* (browser, phone app, another service) sends a request; a *server* does the work and sends a response. The client owns the user interface; the server owns the data and business rules. Servers can be clients of other servers, which is how big systems are built.' },
        { type: 'p', text: '**Single server setup.** Every product starts here: one machine runs the web server, the application code and the database. It is cheap and simple, and it is the right choice for an MVP. Its problems: it is a single point of failure, and the web tier and DB fight over the same CPU and RAM.' },
        { type: 'p', text: '**What happens when you type a URL into a browser** is the classic question because it touches every layer: DNS, TCP, TLS, HTTP, load balancers, app servers, databases and rendering. Step through it below; each piece gets its own chapter later.' },
        {
          type: 'iso',
          scene: {
            title: 'Typing https://shop.com/cart and pressing Enter',
            nodes: [
              { id: 'br', kind: 'browser', x: 0, y: 4, label: 'Browser', desc: 'Parses the URL, checks its caches, then does DNS, TCP, TLS and HTTP in that order.' },
              { id: 'dns', kind: 'server', x: 2.6, y: 1.2, label: 'DNS resolver', sub: 'ISP / 8.8.8.8', desc: 'Turns `shop.com` into an IP address like `203.0.113.10`.' },
              { id: 'cdn', kind: 'cdn', x: 2.6, y: 6.8, label: 'CDN edge', desc: 'Serves the CSS, JS and images referenced by the page from a nearby city.' },
              { id: 'lb', kind: 'lb', x: 3.6, y: 4, label: 'Load balancer', sub: 'TLS ends here', desc: 'The public IP. Terminates TLS and forwards the request to a healthy app server.' },
              { id: 'app', kind: 'server', x: 6.2, y: 4, label: 'App server', desc: 'Runs the code for `/cart`: checks the session cookie, loads the cart, renders HTML or JSON.' },
              { id: 'db', kind: 'db', x: 8.8, y: 4, label: 'Database', desc: 'Holds carts, products and users.' },
            ],
            edges: [{ from: 'br', to: 'dns', dashed: true }, { from: 'br', to: 'lb' }, { from: 'lb', to: 'app' }, { from: 'app', to: 'db' }, { from: 'br', to: 'cdn', dashed: true }],
            steps: [
              { title: '1. Parse & check caches', text: 'The browser splits the URL into scheme (`https`), host (`shop.com`) and path (`/cart`). It checks its own DNS and HTTP caches first.', focus: ['br'], badges: [{ node: 'br', text: 'https · shop.com · /cart', tone: 'info' }] },
              { title: '2. DNS lookup', text: 'Cache miss, so the browser asks a DNS resolver “what is the IP of shop.com?”. The answer comes back with a TTL so it can be cached.', focus: ['br', 'dns'], flows: [{ from: 'br', to: 'dns', label: 'A shop.com?' }, { from: 'dns', to: 'br', label: '203.0.113.10', color: 'green' }] },
              { title: '3. TCP + TLS handshake', text: 'The browser opens a TCP connection to that IP on port 443 (SYN, SYN-ACK, ACK), then a TLS handshake agrees on encryption keys and checks the certificate.', focus: ['br', 'lb'], flows: [{ from: 'br', to: 'lb', label: 'SYN' }, { from: 'lb', to: 'br', label: 'SYN-ACK' }, { from: 'br', to: 'lb', label: 'TLS hello', color: 'purple' }], badges: [{ node: 'lb', text: 'cert OK', tone: 'good' }] },
              { title: '4. HTTP request', text: 'Over the encrypted connection: `GET /cart` with cookies. The load balancer picks a healthy app server and forwards it.', flows: [{ from: 'br', to: 'lb', label: 'GET /cart' }, { from: 'lb', to: 'app' }], focus: ['br', 'lb', 'app'] },
              { title: '5. Server does the work', text: 'The app validates the session, queries the database for the cart and builds the response.', focus: ['app', 'db'], flows: [{ from: 'app', to: 'db', label: 'SELECT cart' }, { from: 'db', to: 'app', label: 'rows', color: 'green' }] },
              { title: '6. Response & render', text: 'HTML comes back (`200 OK`). The browser parses it, discovers CSS/JS/images and fetches them (mostly from the CDN), then lays out and paints the page.', flows: [{ from: 'app', to: 'lb' }, { from: 'lb', to: 'br', label: '200 OK', color: 'green' }, { from: 'br', to: 'cdn', label: 'GET app.js' }, { from: 'cdn', to: 'br', label: 'cached', color: 'green' }], badges: [{ node: 'br', text: 'painted', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: 'The **10 components of a production web app** are the pieces that show up again and again once a product is real. You will meet each in later chapters:' },
        {
          type: 'list',
          ordered: true,
          items: [
            '**DNS**: maps your domain to IPs, and can route users to the nearest region.',
            '**CDN**: serves static files and cached responses from edges near users.',
            '**Load balancer**: spreads traffic and hides failed servers.',
            '**Web / app servers** (stateless): run your business logic; easy to add more.',
            '**Database** (with replicas): the source of truth.',
            '**Cache** (Redis/Memcached): fast answers for hot reads.',
            '**Message queue**: async work like emails, thumbnails, notifications.',
            '**Object storage** (S3): images, videos, backups.',
            '**Observability**: logs, metrics, traces, alerts.',
            '**CI/CD & infrastructure**: how code gets built, tested and deployed safely.',
          ],
        },
        { type: 'p', text: '**Scale from zero to millions of users** is the story of adding those components one at a time, only when a real bottleneck appears. Step through it: each step fixes the problem the previous step ran into.' },
        {
          type: 'iso',
          scene: {
            title: 'Scaling from 1 user to millions',
            caption: 'Each new box exists to remove one specific bottleneck.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 4, label: 'Users', desc: 'Traffic grows from a handful of users to millions.' },
              { id: 's0', kind: 'server', x: 3.4, y: 4, label: 'One server', sub: 'web + app + DB', vanish: 2, desc: 'Everything on one machine. Simple and cheap; a single point of failure.' },
              { id: 'db', kind: 'db', x: 8.4, y: 3.6, label: 'Primary DB', appear: 1, desc: 'Moved to its own machine so the database and web tier scale independently.' },
              { id: 'lb', kind: 'lb', x: 2.4, y: 4.6, label: 'Load balancer', appear: 2, desc: 'Spreads traffic over app servers and stops sending to unhealthy ones.' },
              { id: 'a1', kind: 'server', x: 5.4, y: 2.6, label: 'App 1', sub: 'stateless', appear: 2, desc: 'Stateless: sessions live in a shared store, so any server can handle any request.' },
              { id: 'a2', kind: 'server', x: 5.4, y: 5.2, label: 'App 2', sub: 'stateless', appear: 2, desc: 'Identical copy. Add more as traffic grows (horizontal scaling).' },
              { id: 'c', kind: 'cache', x: 8, y: 1, label: 'Cache', sub: 'Redis', appear: 3, desc: 'Absorbs hot reads so most never reach the database.' },
              { id: 'cdn', kind: 'cdn', x: 0, y: 1.4, label: 'CDN', appear: 4, desc: 'Serves images, JS and CSS from edges near users; removes most bandwidth from your servers.' },
              { id: 'rep', kind: 'db', x: 8.8, y: 6.2, label: 'Read replica', appear: 5, desc: 'A copy of the primary that serves reads. Writes still go to the primary.' },
              { id: 'sh2', kind: 'db', x: 10.8, y: 3.6, label: 'Shard 2', appear: 6, desc: 'Users are split across shards by user_id, so writes scale too.' },
            ],
            zones: [{ id: 'data', x: 7.2, y: 0, w: 4.6, d: 7.4, label: 'data tier', color: 'slate', appear: 3 }],
            edges: [
              { from: 'u', to: 's0' }, { from: 's0', to: 'db' }, { from: 'u', to: 'lb' }, { from: 'lb', to: 'a1' }, { from: 'lb', to: 'a2' },
              { from: 'a1', to: 'db' }, { from: 'a2', to: 'db' }, { from: 'a1', to: 'c' }, { from: 'u', to: 'cdn', dashed: true },
              { from: 'db', to: 'rep', dashed: true }, { from: 'a2', to: 'rep' }, { from: 'a1', to: 'sh2' },
            ],
            steps: [
              { title: '1 server', text: 'Web server, code and database on one box. Perfect for the first few hundred users.', flows: [{ from: 'u', to: 's0', label: 'HTTP' }], badges: [{ node: 's0', text: 'SPOF', tone: 'warn' }] },
              { title: 'Separate the database', text: 'The DB moves to its own machine. Now each tier can be sized separately and the DB gets all its RAM.', flows: [{ from: 'u', to: 's0' }, { from: 's0', to: 'db', label: 'SQL' }], focus: ['s0', 'db'] },
              { title: 'Load balancer + 2 app servers', text: 'Stateless app servers behind a load balancer: no single point of failure in the web tier, and we can add servers at will.', flows: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 'a1' }, { from: 'lb', to: 'a2' }, { from: 'a1', to: 'db' }], focus: ['lb', 'a1', 'a2', 'db'] },
              { title: 'Add a cache', text: 'Reads outnumber writes 100:1. A Redis cache answers hot reads in ~1 ms and protects the DB.', flows: [{ from: 'a1', to: 'c', label: 'GET', color: 'green' }], badges: [{ node: 'c', text: '95% hit', tone: 'good' }], focus: ['a1', 'a2', 'c', 'db'] },
              { title: 'Add a CDN', text: 'Static assets now come from a nearby edge. Most bytes never touch our servers.', flows: [{ from: 'u', to: 'cdn', label: 'img/js' }], focus: ['u', 'cdn'] },
              { title: 'Read replicas', text: 'The primary is busy. Replicas copy its data and serve read queries; the primary only handles writes.', flows: [{ from: 'db', to: 'rep', label: 'replicate' }, { from: 'a2', to: 'rep', label: 'SELECT' }], focus: ['db', 'rep', 'a2'] },
              { title: 'Shard the data', text: 'Writes outgrow one primary. Split users across shards (user_id % N). Each shard is a smaller, independent database.', flows: [{ from: 'a1', to: 'db', label: 'users 0–49M' }, { from: 'a1', to: 'sh2', label: 'users 50–99M' }], badges: [{ node: 'sh2', text: 'shard', tone: 'info' }, { node: 'db', text: 'shard 1', tone: 'info' }] },
            ],
          },
        },
        { type: 'callout', tone: 'warn', text: 'Do not jump to step 7 on day one. Sharding and multi-region add huge complexity. Add each component when measurements show the bottleneck, not before.' },
      ],
    },
  ],
  sde: [
    'Start every design doc with a short **functional + non-functional requirements** list (with numbers: QPS, p99, availability) so reviewers argue about the right things.',
    'Do a 5-minute back-of-the-envelope estimate before choosing infrastructure: it tells you whether you need one Postgres box or a sharded cluster plus a CDN.',
    'Read dashboards by **p95/p99**, not averages; when p99 spikes but p50 is flat, look for GC pauses, a slow dependency or lock contention.',
    'Use **Little’s Law** (L = λ × W) to size thread pools, connection pools and worker counts, and to explain why a slow DB exhausts your pool.',
    'Keep services below ~70% CPU utilisation in steady state and set queue/concurrency limits; latency explodes near 100%.',
    'In code review and design review, name the trade-off (“we accept stale reads for 5 s to cut DB load 10×”) and check hidden costs like cross-AZ traffic and egress.',
    'When debugging “the site is slow”, walk the type-a-URL path (DNS → TCP/TLS → LB → app → DB → render) and time each hop with browser DevTools or tracing.',
  ],
  project: 'Estimate storage, QPS and bandwidth for a Twitter-like app with 100M DAU.',
  tools: "Read: system-design-primer, ByteByteGo 'System Design 101'",
};

export default chapter;
