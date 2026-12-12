import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'scalability',
  track: 'sd',
  order: 5,
  title: 'Scalability & load balancing',
  why: 'Handling 10x, 100x more users.',
  level: 'Intermediate',
  duration: '1–2 weeks',
  tldr:
    '**Scalability** means your system keeps working well when load grows 10× or 100×. You either buy a bigger machine (**vertical**) or add more machines (**horizontal**). Horizontal scaling only works if servers are **stateless** and something spreads requests between them: a **load balancer**. This chapter covers how load balancers pick a server, how they stay up themselves, where sessions go, and how fleets grow and shrink automatically.',
  analogy:
    'A busy restaurant can hire a faster chef (vertical) or open more kitchen stations (horizontal). More stations only help if any station can cook any order (stateless) and a host at the door sends each guest to a free table (load balancer).',
  topics: [
    {
      title: 'Scaling types',
      subtopics: ['Vertical scaling', 'Horizontal scaling', 'Stateless vs stateful services', 'Shared-nothing architecture'],
      blocks: [
        { type: 'p', text: '**Vertical scaling** (scale *up*) means giving one machine more CPU, RAM or faster disks. It needs no code changes, which is why it is always the first move. But it has a hard ceiling (the biggest instance you can buy), gets expensive fast, and that one machine is still a **single point of failure** (SPOF): if it dies, everything dies.' },
        { type: 'p', text: '**Horizontal scaling** (scale *out*) means adding more machines of the same size and spreading work across them. There is no practical ceiling and one failure only removes a slice of capacity. The price is complexity: you need a load balancer, and your servers must not keep anything important in their own memory.' },
        {
          type: 'iso',
          scene: {
            title: 'Scale up until it hurts, then scale out',
            caption: 'Vertical is easy but capped and fragile. Horizontal needs stateless servers behind a load balancer.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 3.4, label: 'Users', sub: 'growing traffic', desc: 'Traffic grows from hundreds to hundreds of thousands of requests per second.' },
              { id: 'big', kind: 'server', x: 3, y: 3.4, label: 'One server', sub: 'scale up', scale: 1.3, vanish: 3, desc: 'A single machine. Scaling vertically means resizing it: 4 vCPU → 16 → 64. Simple, but there is a maximum size and it is a single point of failure.' },
              { id: 'lb', kind: 'lb', x: 3, y: 3.4, label: 'Load balancer', appear: 3, desc: 'Receives every request and forwards it to one of the healthy servers behind it.' },
              { id: 's1', kind: 'server', x: 6, y: 1, label: 'App 1', sub: 'stateless', appear: 3, desc: 'Identical copy of the app. Holds no user data in memory, so any request can land here.' },
              { id: 's2', kind: 'server', x: 6, y: 3.4, label: 'App 2', sub: 'stateless', appear: 3, desc: 'Identical copy of the app. Losing it only loses a third of capacity.' },
              { id: 's3', kind: 'server', x: 6, y: 5.8, label: 'App 3', sub: 'added later', appear: 4, desc: 'Adding capacity is just starting another copy and registering it with the load balancer.' },
              { id: 'db', kind: 'db', x: 9, y: 3.4, label: 'Database', sub: 'shared state', desc: 'All state (users, orders, sessions) lives here or in a shared cache, never on an app server.' },
            ],
            edges: [
              { from: 'u', to: 'big' }, { from: 'big', to: 'db' }, { from: 'u', to: 'lb' },
              { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' },
              { from: 's1', to: 'db' }, { from: 's2', to: 'db' }, { from: 's3', to: 'db' },
            ],
            steps: [
              { title: 'Day one: one box', text: 'Every request hits a single server, which talks to the database. Perfectly fine for the first few thousand users.', flows: [{ from: 'u', to: 'big', label: 'GET /' }, { from: 'big', to: 'db', label: 'SQL' }] },
              { title: 'Scale up', text: 'Traffic grows, CPU hits 90%. You resize the machine to 64 vCPU and 256 GB RAM. No code changes, a few minutes of downtime.', focus: ['big'], badges: [{ node: 'big', text: '64 vCPU', tone: 'good' }] },
              { title: 'The ceiling and the SPOF', text: 'There is no bigger instance to buy, each step doubles the price, and when this one box crashes the whole product is down.', down: ['big'], badges: [{ node: 'big', text: 'single point of failure', tone: 'bad' }] },
              { title: 'Scale out', text: 'Replace the big box with a load balancer and several smaller identical servers. Each request goes to whichever server the LB picks.', flows: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 's1', to: 'db' }], focus: ['u', 'lb', 's1', 's2', 'db'] },
              { title: 'Adding capacity is boring', text: 'Need more? Start App 3 and register it. Because servers are stateless, it can serve any request from the first second.', flows: [{ from: 'lb', to: 's3', label: 'new!' }, { from: 's3', to: 'db' }], badges: [{ node: 's3', text: '+33% capacity', tone: 'good' }] },
              { title: 'Shared-nothing', text: 'App servers share nothing with each other: no shared memory, no shared disk. They only meet at the database. Lose any one and the others carry on.', down: ['s2'], flows: [{ from: 'lb', to: 's1' }, { from: 'lb', to: 's3' }], badges: [{ node: 'lb', text: '2 of 3 healthy', tone: 'warn' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Stateless service', points: ['Keeps nothing between requests in local memory or disk', 'Session, carts, uploads go to Redis / DB / S3', 'Any instance can serve any request', 'Scale out = start more copies'] },
            { title: 'Stateful service', points: ['Remembers things locally: a DB, a WebSocket hub, a game room', 'A request must reach the *right* instance', 'Scaling needs partitioning and replication', 'Push state into a few specialised stateful systems'] },
          ],
        },
        { type: 'p', text: '**Shared-nothing architecture** takes this further: each node owns its own CPU, memory and disk, and nodes coordinate only over the network. No shared disk array, no shared lock manager. Cassandra, Kafka and most sharded databases are shared-nothing, which is why they scale almost linearly by adding nodes.' },
        { type: 'code', lang: 'python', title: 'stateful vs stateless: where the cart lives', code: `
# Stateful: breaks as soon as there are 2 servers
carts = {}                                # lives in THIS process only
def add_to_cart(user_id, item):
    carts.setdefault(user_id, []).append(item)

# Stateless: any server can handle the next request
def add_to_cart(user_id, item):
    redis.rpush(f"cart:{user_id}", item)  # state lives in a shared store` },
        { type: 'callout', tone: 'key', text: 'Make app servers stateless; push state into a small number of purpose-built stateful systems (database, cache, object store). Then scaling the app tier is just “run more copies”.' },
      ],
    },
    {
      title: 'Scalability strategies',
      subtopics: ['Stateless services', 'Read replicas', 'Caching', 'Sharding', 'Async processing', 'CDN', 'Auto-scaling', 'Database per service'],
      blocks: [
        { type: 'p', text: 'There is no single trick for scale. There is a toolkit, and you reach for each tool when a specific part of the system becomes the bottleneck. The diagram below walks through them in roughly the order a growing product adopts them.' },
        {
          type: 'iso',
          scene: {
            title: 'The scaling toolkit, one bottleneck at a time',
            caption: 'Each step removes load from the database or the request path.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 4, label: 'Users', desc: 'Millions of users hitting the product.' },
              { id: 'cdn', kind: 'cdn', x: 1.2, y: 1.4, label: 'CDN', sub: 'static + media', appear: 4, desc: 'Edge servers worldwide serve images, JS and CSS so they never touch your servers.' },
              { id: 'lb', kind: 'lb', x: 2.6, y: 4, label: 'Load balancer', desc: 'Spreads requests across the stateless app fleet.' },
              { id: 'a1', kind: 'server', x: 5.4, y: 2, label: 'App', sub: 'stateless', desc: 'Stateless API servers; an auto-scaler adds or removes them.' },
              { id: 'a2', kind: 'server', x: 5.4, y: 4.6, label: 'App', sub: 'stateless', desc: 'Another identical copy.' },
              { id: 'cache', kind: 'cache', x: 8, y: 0.6, label: 'Redis', sub: 'cache', appear: 2, desc: 'Hot reads are answered from memory in under a millisecond.' },
              { id: 'db', kind: 'db', x: 8.6, y: 3.2, label: 'Primary DB', sub: 'writes', desc: 'Source of truth. Takes all writes.' },
              { id: 'rep', kind: 'db', x: 9, y: 6.4, label: 'Read replica', sub: 'reads', color: 'teal', appear: 1, desc: 'A read-only copy kept up to date from the primary. Takes read traffic off it.' },
              { id: 'q', kind: 'queue', x: 5, y: 7.8, label: 'Queue', sub: 'jobs', appear: 3, desc: 'Slow work (emails, video encoding, reports) is put on a queue instead of done in the request.' },
              { id: 'w', kind: 'server', x: 8.4, y: 8.6, label: 'Workers', sub: 'async', color: 'purple', appear: 3, desc: 'Background workers drain the queue at their own pace.' },
            ],
            edges: [
              { from: 'u', to: 'lb' }, { from: 'u', to: 'cdn' }, { from: 'lb', to: 'a1' }, { from: 'lb', to: 'a2' },
              { from: 'a1', to: 'db' }, { from: 'a2', to: 'db' }, { from: 'a1', to: 'cache' }, { from: 'db', to: 'rep', dashed: true },
              { from: 'a2', to: 'rep' }, { from: 'a2', to: 'q' }, { from: 'q', to: 'w' },
            ],
            steps: [
              { title: 'Stateless services', text: 'Start with stateless app servers behind a load balancer. The app tier now scales by adding copies; the database becomes the next bottleneck.', flows: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 'a1' }, { from: 'lb', to: 'a2' }, { from: 'a1', to: 'db', label: 'SQL' }], badges: [{ node: 'db', text: 'CPU 80%', tone: 'warn' }] },
              { title: 'Read replicas', text: 'Most apps read 10–100× more than they write. Copy the database to a replica and send reads there; the primary only handles writes.', focus: ['a2', 'db', 'rep'], flows: [{ from: 'db', to: 'rep', label: 'replicate' }, { from: 'a2', to: 'rep', label: 'SELECT' }] },
              { title: 'Caching', text: 'The same few products and profiles are read over and over. Cache them in Redis so most reads never reach any database.', focus: ['a1', 'cache'], flows: [{ from: 'a1', to: 'cache', label: 'GET' }], badges: [{ node: 'cache', text: 'HIT 95%', tone: 'good' }] },
              { title: 'Async processing', text: 'Sending emails or resizing images inside the request makes users wait. Put a job on a queue, reply instantly, and let workers do it later.', focus: ['a2', 'q', 'w'], flows: [{ from: 'a2', to: 'q', label: 'enqueue' }, { from: 'q', to: 'w', label: 'job' }] },
              { title: 'CDN', text: 'Images, video and JS are most of your bytes. A CDN serves them from a city near the user, so your servers only see API calls.', focus: ['u', 'cdn'], flows: [{ from: 'u', to: 'cdn', label: 'GET img' }], badges: [{ node: 'cdn', text: '90% of bytes', tone: 'good' }] },
              { title: 'Sharding, auto-scaling, DB per service', text: 'When writes outgrow one primary, **shard** (split data across several primaries). Let an **auto-scaler** size the app fleet. And as teams split into services, give each its **own database** so one team’s load cannot hurt another.', focus: ['db', 'a1', 'a2'], badges: [{ node: 'db', text: 'shard by user_id', tone: 'info' }, { node: 'a1', text: 'auto-scaled', tone: 'info' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Strategy', 'What it relieves', 'Cost / catch'],
          rows: [
            ['Stateless services', 'App CPU', 'State must move to Redis / DB'],
            ['Read replicas', 'DB read load', 'Replication lag: reads may be slightly stale'],
            ['Caching', 'DB read load and latency', 'Invalidation and staleness'],
            ['Sharding', 'DB write load and data size', 'Cross-shard queries and transactions get hard'],
            ['Async processing', 'Request latency, traffic spikes', 'Eventual completion, retries, idempotency'],
            ['CDN', 'Bandwidth, latency for far users', 'Cache purging, cost per GB'],
            ['Auto-scaling', 'Paying for idle peak capacity', 'Cold starts, needs good metrics'],
            ['Database per service', 'One DB shared by many teams', 'No cross-service joins; need APIs or events'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'In an interview or a design doc, name the bottleneck first (“the primary DB will see 20k writes/s”) and then the tool that fixes it. Tools without a bottleneck are just complexity.' },
      ],
    },
    {
      title: 'Load balancers',
      subtopics: ['L4 vs L7', 'Hardware vs software', 'Health checks', 'Load balancer use cases'],
      blocks: [
        { type: 'p', text: 'A **load balancer (LB)** is a server that sits in front of a group of backends, accepts client connections, and forwards each one to a backend. Clients only know the LB’s address, so you can add, remove or replace backends without anyone noticing.' },
        {
          type: 'compare',
          items: [
            { title: 'L4 (transport layer)', points: ['Sees only IPs and TCP/UDP ports', 'Forwards whole connections; never reads the HTTP request', 'Extremely fast, handles millions of connections', 'e.g. AWS NLB, LVS, HAProxy in TCP mode'] },
            { title: 'L7 (application layer)', points: ['Terminates TLS and reads HTTP: path, headers, cookies', 'Can route `/api` and `/images` to different pools', 'Can retry, rewrite, rate-limit, cache', 'e.g. Nginx, Envoy, AWS ALB, HAProxy in HTTP mode'] },
          ],
        },
        { type: 'p', text: '**Hardware vs software.** Hardware LBs (F5, Citrix) are dedicated appliances with custom chips: very fast, very expensive, scaled by buying a bigger box. Software LBs (Nginx, HAProxy, Envoy) run on ordinary servers, are configured as code, and scale by adding instances. Cloud LBs (ALB, NLB, Google Cloud LB) are software LBs someone else runs for you. New systems almost always use software or cloud LBs.' },
        { type: 'p', text: '**Health checks** are how the LB knows a backend is alive. Every few seconds it calls something like `GET /healthz`. After N failures in a row the backend is taken out of rotation; after M successes it is put back. *Passive* checks also watch real traffic and eject a backend that keeps returning 5xx.' },
        {
          type: 'iso',
          scene: {
            title: 'Health checks quietly route around a dead server',
            nodes: [
              { id: 'u1', kind: 'user', x: 0, y: 2, label: 'Client A', desc: 'A user making API calls.' },
              { id: 'u2', kind: 'user', x: 0, y: 4.8, label: 'Client B', desc: 'Another user. Neither knows how many servers exist.' },
              { id: 'lb', kind: 'lb', x: 3, y: 3.4, label: 'Load balancer', sub: 'L7, Nginx', desc: 'Forwards requests to healthy backends and probes each one every 5 s.' },
              { id: 's1', kind: 'server', x: 6.4, y: 1, label: 'Server 1', desc: 'Healthy backend.' },
              { id: 's2', kind: 'server', x: 6.4, y: 3.4, label: 'Server 2', desc: 'This one will crash (out of memory) during the story.' },
              { id: 's3', kind: 'server', x: 6.4, y: 5.8, label: 'Server 3', desc: 'Healthy backend.' },
            ],
            edges: [{ from: 'u1', to: 'lb' }, { from: 'u2', to: 'lb' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }],
            steps: [
              { title: 'Normal traffic', text: 'Requests arrive at the LB and are spread across all three servers.', flows: [{ from: 'u1', to: 'lb' }, { from: 'u2', to: 'lb' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }] },
              { title: 'Probing', text: 'Separately, every 5 s the LB calls `GET /healthz` on each server. All return `200 OK`.', focus: ['lb', 's1', 's2', 's3'], flows: [{ from: 'lb', to: 's1', label: '/healthz', color: 'teal' }, { from: 'lb', to: 's2', label: '/healthz', color: 'teal' }, { from: 'lb', to: 's3', label: '/healthz', color: 'teal' }], badges: [{ node: 's1', text: '200', tone: 'good' }, { node: 's2', text: '200', tone: 'good' }, { node: 's3', text: '200', tone: 'good' }] },
              { title: 'Server 2 dies', text: 'Server 2 runs out of memory. Its health check times out. One failure is not enough: networks blip.', down: ['s2'], flows: [{ from: 'lb', to: 's2', label: '/healthz', color: 'red' }], badges: [{ node: 's2', text: 'fail 1/3', tone: 'warn' }] },
              { title: 'Ejected', text: 'After 3 failures in a row (`unhealthy_threshold=3`) the LB removes Server 2 from the pool. Users see at most a few failed requests.', flows: [{ from: 'lb', to: 's1' }, { from: 'lb', to: 's3' }], down: ['s2'], badges: [{ node: 's2', text: 'out of pool', tone: 'bad' }, { node: 'lb', text: '2 healthy', tone: 'warn' }] },
              { title: 'Recovery', text: 'The orchestrator restarts Server 2. After 2 passing checks (`healthy_threshold=2`) it goes back into rotation automatically.', flows: [{ from: 'lb', to: 's2', label: '/healthz', color: 'green' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's3' }], badges: [{ node: 's2', text: 'back in pool', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'nginx', title: 'an L7 load balancer with passive health checks', code: `
upstream api {
    least_conn;                                  # algorithm (see below)
    server 10.0.1.11:8080 max_fails=3 fail_timeout=10s;
    server 10.0.1.12:8080 max_fails=3 fail_timeout=10s;
    server 10.0.1.13:8080 max_fails=3 fail_timeout=10s;
}
server {
    listen 443 ssl;                              # TLS ends here (L7)
    location /api/   { proxy_pass http://api; }
    location /static/ { root /var/www; }         # path-based routing
}` },
        {
          type: 'list',
          items: [
            '**Spread load** across many servers (the obvious one).',
            '**High availability**: route around failed backends via health checks.',
            '**Zero-downtime deploys**: drain one server, upgrade it, put it back (rolling or blue/green).',
            '**TLS termination**: decrypt once at the LB so backends speak plain HTTP inside the private network.',
            '**Path / host routing**: `api.example.com` → API pool, `/images` → image service.',
            '**Security edge**: rate limiting, IP allow-lists, WAF rules, hiding backend IPs.',
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Keep `/healthz` cheap and honest. If it checks the database and the database blips, every server fails its check at once and the LB ejects the entire fleet. Many teams split **liveness** (process is up) from **readiness** (can serve traffic).' },
      ],
    },
    {
      title: 'Highly available load balancers',
      subtopics: ['Avoiding the LB as single point of failure', 'Active-passive pair (VRRP / keepalived, floating IP)', 'DNS load balancing', 'Anycast', 'Horizontally scalable LB tier'],
      blocks: [
        { type: 'p', text: 'You added a load balancer so that no single server could take the site down, and now the load balancer itself is the one thing that can. **Avoiding the LB as a single point of failure** means running at least two of them and having a way for clients to reach whichever one is alive.' },
        { type: 'p', text: 'The classic answer is an **active-passive pair**. Two LBs share one **floating IP** (also called a virtual IP, VIP). Only the active one answers on it. They run **keepalived**, which speaks **VRRP** (Virtual Router Redundancy Protocol): the active sends a small “I’m alive” advert every second. If the passive stops hearing it, it takes over the IP and announces the move to the network with a gratuitous ARP (“this IP now lives at my MAC address”).' },
        {
          type: 'iso',
          scene: {
            title: 'Floating IP failover with VRRP',
            caption: 'Clients always connect to 10.0.0.100. Which machine owns that IP can change in about a second.',
            nodes: [
              { id: 'c', kind: 'user', x: 0, y: 3.4, label: 'Clients', sub: '→ 10.0.0.100', desc: 'Clients and DNS only know the floating IP, never the LB machines’ own IPs.' },
              { id: 'a', kind: 'lb', x: 3.4, y: 1.4, label: 'LB A', sub: 'active', desc: 'Currently owns the floating IP and handles all traffic. Runs keepalived.' },
              { id: 'b', kind: 'lb', x: 3.4, y: 5.4, label: 'LB B', sub: 'passive', color: 'slate', appear: 1, desc: 'Identical config, sits idle, listening for VRRP adverts from A.' },
              { id: 's1', kind: 'server', x: 7, y: 2, label: 'Backend 1', desc: 'App server. Either LB can reach it.' },
              { id: 's2', kind: 'server', x: 7, y: 4.8, label: 'Backend 2', desc: 'App server. Either LB can reach it.' },
            ],
            edges: [{ from: 'c', to: 'a' }, { from: 'c', to: 'b', dashed: true }, { from: 'a', to: 'b', dashed: true }, { from: 'a', to: 's1' }, { from: 'a', to: 's2' }, { from: 'b', to: 's1' }, { from: 'b', to: 's2' }],
            steps: [
              { title: 'One LB is a SPOF', text: 'With a single LB, a kernel panic or a bad config push on that one machine takes down the whole site, however many backends you have.', focus: ['c', 'a'], flows: [{ from: 'c', to: 'a' }, { from: 'a', to: 's1' }], badges: [{ node: 'a', text: 'SPOF', tone: 'bad' }] },
              { title: 'Add a passive twin', text: 'LB B gets the same config. A owns the VIP and sends a VRRP advert every second; B listens.', flows: [{ from: 'a', to: 'b', label: 'VRRP alive', color: 'teal' }, { from: 'c', to: 'a' }], badges: [{ node: 'a', text: 'VIP 10.0.0.100', tone: 'good' }, { node: 'b', text: 'BACKUP', tone: 'info' }] },
              { title: 'Active dies', text: 'LB A loses power. Adverts stop. Clients’ connections to the VIP start failing.', down: ['a'], badges: [{ node: 'b', text: 'missed 3 adverts', tone: 'warn' }], focus: ['a', 'b'] },
              { title: 'Passive takes the IP', text: 'B promotes itself, binds 10.0.0.100 and sends a gratuitous ARP so switches send VIP traffic to B. Total gap: ~1–3 seconds.', down: ['a'], flows: [{ from: 'c', to: 'b', label: '10.0.0.100' }, { from: 'b', to: 's1' }, { from: 'b', to: 's2' }], badges: [{ node: 'b', text: 'MASTER + VIP', tone: 'good' }] },
              { title: 'Limits of a pair', text: 'Only one LB works at a time, so a pair gives availability, not more capacity. And it only works inside one network segment. For scale and multiple regions you need DNS, anycast or an LB tier.', focus: ['a', 'b'], badges: [{ node: 'a', text: 'idle 50%', tone: 'warn' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Technique', 'How it works', 'Good for', 'Catch'],
          rows: [
            ['DNS load balancing', '`api.example.com` returns several IPs (or a different IP per region / health)', 'Spreading across regions and LB clusters', 'Clients and resolvers cache answers for the TTL, so failover is slow (seconds to minutes)'],
            ['Anycast', 'Many sites announce the **same IP** via BGP; the internet routes each user to the nearest one', 'Global edges, DNS servers, CDNs, DDoS absorption', 'Needs your own IP range and BGP; a route change can move a live TCP connection'],
            ['Horizontally scalable LB tier', 'Many LB nodes all active, often behind an L4 layer using ECMP routing', 'Huge traffic (AWS ELB, Google Maglev, Cloudflare)', 'Usually bought, not built'],
          ],
        },
        { type: 'p', text: 'Real production stacks layer these: **DNS or anycast** picks a region, an **L4 tier** (many active nodes sharing traffic by flow hash) spreads connections, and an **L7 tier** (Envoy / Nginx fleet) does the smart HTTP routing. When you use AWS ALB or GCP’s load balancer, you are renting exactly this layered, horizontally scalable tier.' },
        { type: 'callout', tone: 'sde', text: 'You rarely configure VRRP yourself in the cloud, but you do choose DNS TTLs, health check paths and multi-AZ LB settings. Know that a 300 s DNS TTL means a failed region can keep receiving traffic for five minutes.' },
      ],
    },
    {
      title: 'LB algorithms',
      subtopics: ['Round robin & weighted', 'Least connections', 'Least response time', 'IP hash', 'Consistent hashing'],
      blocks: [
        { type: 'p', text: 'The algorithm decides *which* backend gets the next request. Simple ones are fine when every request costs about the same; smarter ones help when requests vary or when the same client should keep landing on the same server.' },
        {
          type: 'table',
          head: ['Algorithm', 'Picks', 'Use when', 'Weakness'],
          rows: [
            ['Round robin', 'Next server in a circle: 1, 2, 3, 1, 2…', 'Identical servers, similar requests', 'Ignores how busy each server is'],
            ['Weighted round robin', 'Bigger servers get more turns (weight 3 = 3× traffic)', 'Mixed instance sizes, canary at 5%', 'Still blind to live load'],
            ['Least connections', 'Server with fewest open connections', 'Long or uneven requests, WebSockets', 'Connections ≠ work done'],
            ['Least response time', 'Fastest recent latency (often with fewest active)', 'Backends with varying performance', 'Needs latency tracking; can herd onto one fast server'],
            ['IP hash', '`hash(client_ip) % N`', 'Cheap stickiness without cookies', 'Adding a server reshuffles almost everyone; NAT puts many users on one IP'],
            ['Consistent hashing', 'Position on a hash ring (below)', 'Caches and stateful shards that must keep keys in place', 'Needs virtual nodes for even spread'],
          ],
        },
        { type: 'code', lang: 'python', title: 'three algorithms in a few lines', code: `
import itertools, random

servers = ["s1", "s2", "s3"]
rr = itertools.cycle(servers)
def round_robin():  return next(rr)

weights = {"s1": 3, "s2": 1, "s3": 1}               # s1 is a bigger box
def weighted():     return random.choices(list(weights), weights.values())[0]

active = {"s1": 12, "s2": 4, "s3": 9}                 # open connections now
def least_conn():   return min(active, key=active.get)  # -> "s2"` },
        { type: 'p', text: '**Consistent hashing** solves a specific problem. With `hash(key) % N`, going from 3 to 4 servers changes the answer for about 75% of keys, so a cache cluster suddenly misses almost everything. Consistent hashing puts both servers and keys on a circle of hash values; each key belongs to the first server clockwise from it. Adding a server only steals the keys between it and its neighbour: about `1/N` of them.' },
        {
          type: 'iso',
          scene: {
            title: 'Consistent hashing: adding a node moves only its neighbours’ keys',
            caption: 'Walk clockwise from a key to find its owner. A → k1 → B → k2 → C → k3 → (D) → k4 → A.',
            nodes: [
              { id: 'A', kind: 'cache', x: 5, y: 1, label: 'Node A', color: 'blue', desc: 'A cache node placed on the ring at position hash("A").' },
              { id: 'k1', kind: 'doc', x: 7.5, y: 2, label: 'user:17', scale: 0.7, desc: 'A key. hash("user:17") lands between A and B, so B owns it.' },
              { id: 'B', kind: 'cache', x: 8.5, y: 4.5, label: 'Node B', color: 'green', desc: 'Owns every key between A and B on the ring.' },
              { id: 'k2', kind: 'doc', x: 7.5, y: 7, label: 'cart:9', scale: 0.7, desc: 'A key between B and C, owned by C.' },
              { id: 'C', kind: 'cache', x: 5, y: 8, label: 'Node C', color: 'orange', desc: 'Owns every key between B and C.' },
              { id: 'k3', kind: 'doc', x: 2.5, y: 7, label: 'post:3', scale: 0.7, desc: 'A key after C. Before D exists, the next node clockwise is A.' },
              { id: 'D', kind: 'cache', x: 1.5, y: 4.5, label: 'Node D', sub: 'new', color: 'purple', appear: 2, desc: 'A new node. Its hash lands between k3 and k4, so it takes over only k3.' },
              { id: 'k4', kind: 'doc', x: 2.5, y: 2, label: 'user:88', scale: 0.7, desc: 'A key just before A. It stays with A even after D joins.' },
            ],
            edges: [
              { from: 'A', to: 'k1', dashed: true }, { from: 'k1', to: 'B', dashed: true }, { from: 'B', to: 'k2', dashed: true }, { from: 'k2', to: 'C', dashed: true },
              { from: 'C', to: 'k3', dashed: true }, { from: 'k3', to: 'D', dashed: true }, { from: 'D', to: 'k4', dashed: true }, { from: 'k4', to: 'A', dashed: true },
            ],
            steps: [
              { title: 'Nodes on a ring', text: 'Hash each node’s name to a number on a circle (0 … 2³²). A, B and C land at three points.', focus: ['A', 'B', 'C'] },
              { title: 'Keys walk clockwise', text: 'Hash each key too, then walk clockwise to the first node. user:17 → B, cart:9 → C, post:3 and user:88 → A.', flows: [{ from: 'k1', to: 'B' }, { from: 'k2', to: 'C' }, { from: 'k3', to: 'A' }, { from: 'k4', to: 'A' }] },
              { title: 'Add Node D', text: 'D hashes to a point between post:3 and user:88. Only keys in that arc change owner: post:3 moves from A to D.', flows: [{ from: 'k3', to: 'D', label: 'moves', color: 'purple' }, { from: 'k4', to: 'A' }], badges: [{ node: 'k3', text: 'moved', tone: 'warn' }, { node: 'k1', text: 'stays', tone: 'good' }, { node: 'k2', text: 'stays', tone: 'good' }] },
              { title: 'Compare with modulo', text: 'With `hash % N`, going from 3 to 4 nodes remaps ~75% of keys: a cache cluster would suddenly miss on almost everything. Here only ~1/4 moved.', focus: ['k3', 'D'], badges: [{ node: 'D', text: '~1/N keys move', tone: 'good' }] },
              { title: 'Virtual nodes', text: 'With few nodes the arcs are uneven. Real systems place each node at 100–200 points (virtual nodes) so load evens out, and a big node can take more points.', focus: ['A', 'B', 'C', 'D'], badges: [{ node: 'A', text: 'A#1..A#150', tone: 'info' }] },
            ],
          },
        },
        { type: 'callout', tone: 'key', text: 'Round robin or least connections for stateless HTTP. Consistent hashing whenever *which* server holds a key matters: cache clusters, sharded stores, and sticky routing that must survive fleet changes.' },
      ],
    },
    {
      title: 'Sessions',
      subtopics: ['Sticky sessions', 'Centralised session store'],
      blocks: [
        { type: 'p', text: 'A **session** is what a server remembers about a logged-in user between requests: user id, cart, CSRF token. If it lives in one server’s memory, the next request must hit that same server. Two fixes exist.' },
        { type: 'p', text: '**Sticky sessions** (session affinity): the LB sets a cookie like `SERVERID=s1` and keeps sending that user to s1. Easy, no code change, but load becomes uneven and a server restart logs out everyone on it. **Centralised session store**: every server reads and writes sessions in a shared store such as Redis, so any server can serve any user. This is the default for stateless fleets.' },
        {
          type: 'iso',
          scene: {
            title: 'Sticky sessions break on failure; a shared store does not',
            nodes: [
              { id: 'u', kind: 'browser', x: 0, y: 3.8, label: 'Browser', sub: 'cookie: sid=abc', desc: 'Holds only a session id cookie, not the session data itself.' },
              { id: 'lb', kind: 'lb', x: 2.6, y: 3.8, label: 'Load balancer', desc: 'With stickiness on, it reads a cookie and pins the user to one backend.' },
              { id: 's1', kind: 'server', x: 5.6, y: 1.6, label: 'Server 1', desc: 'Initially stores sessions in its own RAM.' },
              { id: 's2', kind: 'server', x: 6, y: 4.6, label: 'Server 2', desc: 'Has never seen this user.' },
              { id: 'r', kind: 'cache', x: 8.4, y: 3.4, label: 'Redis', sub: 'session store', appear: 3, desc: 'Shared session store: key `sess:abc` → `{user_id: 42, cart: [...]}` with a TTL. Usually replicated so it is not a SPOF.' },
            ],
            edges: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 's1', to: 'r' }, { from: 's2', to: 'r' }],
            steps: [
              { title: 'Login on Server 1', text: 'The user logs in. Server 1 keeps the session in its local memory and returns `sid=abc`.', flows: [{ from: 'u', to: 'lb', label: 'POST /login' }, { from: 'lb', to: 's1' }], badges: [{ node: 's1', text: 'sess abc in RAM', tone: 'info' }] },
              { title: 'Sticky routing', text: 'The LB adds a cookie `SERVERID=s1` and keeps routing this browser to Server 1. Everything works.', flows: [{ from: 'u', to: 'lb', label: 'GET /cart' }, { from: 'lb', to: 's1', label: 'pinned' }], badges: [{ node: 'lb', text: 'sticky → s1', tone: 'info' }] },
              { title: 'Server 1 restarts', text: 'A deploy restarts Server 1. The LB sends the user to Server 2, which has no idea who they are. Logged out, cart gone.', down: ['s1'], flows: [{ from: 'lb', to: 's2', color: 'red' }], badges: [{ node: 's2', text: '401 who?', tone: 'bad' }] },
              { title: 'Move sessions to Redis', text: 'Both servers now store and read sessions in Redis. The browser still only carries `sid=abc`.', flows: [{ from: 's1', to: 'r', label: 'SET sess:abc' }, { from: 's2', to: 'r', label: 'GET sess:abc' }], focus: ['s1', 's2', 'r'] },
              { title: 'Failure is a non-event', text: 'Server 1 dies again. Server 2 looks the session up in Redis and the user notices nothing. No stickiness needed.', down: ['s1'], flows: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 's2' }, { from: 's2', to: 'r', label: 'GET' }], badges: [{ node: 's2', text: '200 OK', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'express sessions in Redis instead of memory', code: `
import session from "express-session";
import { RedisStore } from "connect-redis";
import { createClient } from "redis";

const redis = createClient({ url: "redis://sessions:6379" });
await redis.connect();

app.use(session({
  store: new RedisStore({ client: redis }), // default MemoryStore = sticky-only
  secret: process.env.SESSION_SECRET!,
  cookie: { maxAge: 24 * 3600 * 1000 },     // the TTL also applies in Redis
}));` },
        { type: 'callout', tone: 'tip', text: 'A third option is no server-side session at all: put a signed token (JWT) in the cookie. Any server can verify it. The trade-off is that you cannot easily revoke a token before it expires.' },
      ],
    },
    {
      title: 'Auto-scaling',
      subtopics: ['Reactive vs predictive', 'Scaling metrics', 'Cold start'],
      blocks: [
        { type: 'p', text: '**Auto-scaling** adds servers when load rises and removes them when it falls, so you pay for roughly what you use. A controller watches a metric, compares it to a target, and changes the number of instances (AWS Auto Scaling Groups, Kubernetes HorizontalPodAutoscaler).' },
        {
          type: 'iso',
          scene: {
            title: 'An auto-scaler reacting to a CPU spike',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 3.6, label: 'Traffic', desc: 'Requests per second; spikes at 9 am and during a marketing push.' },
              { id: 'lb', kind: 'lb', x: 2.6, y: 3.6, label: 'Load balancer', desc: 'Only sends traffic to instances that are registered and passing health checks.' },
              { id: 's1', kind: 'server', x: 5.2, y: 1.2, label: 'App 1', desc: 'Existing instance.' },
              { id: 's2', kind: 'server', x: 5.2, y: 3.6, label: 'App 2', desc: 'Existing instance.' },
              { id: 's3', kind: 'server', x: 5.2, y: 6, label: 'App 3', sub: 'new', appear: 3, desc: 'Launched by the auto-scaler. Needs time to boot, pull the image, warm caches and JIT.' },
              { id: 'mon', kind: 'monitor', x: 8, y: 1.2, label: 'Metrics', sub: 'avg CPU', desc: 'CloudWatch / Prometheus collecting average CPU across the group every minute.' },
              { id: 'asg', kind: 'k8s', x: 8, y: 4, label: 'Auto-scaler', sub: 'target 60% CPU', desc: 'Target tracking policy: keep average CPU near 60%, min 2, max 20 instances.' },
            ],
            edges: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }, { from: 's1', to: 'mon', dashed: true }, { from: 's2', to: 'mon', dashed: true }, { from: 'mon', to: 'asg' }, { from: 'asg', to: 's3' }],
            steps: [
              { title: 'Steady state', text: 'Two instances at about 40% CPU. The auto-scaler is happy.', flows: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }], badges: [{ node: 's1', text: 'CPU 40%', tone: 'good' }, { node: 's2', text: 'CPU 40%', tone: 'good' }] },
              { title: 'Traffic spike', text: 'A campaign email goes out. Requests double; CPU climbs to 85% and latency rises.', flows: [{ from: 'u', to: 'lb', label: '2× rps', color: 'red', speed: 0.8 }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }], badges: [{ node: 's1', text: 'CPU 85%', tone: 'bad' }, { node: 's2', text: 'CPU 85%', tone: 'bad' }] },
              { title: 'Alarm fires', text: 'Average CPU has been above target for 3 minutes. The metrics system notifies the auto-scaler, which computes it needs ~3 instances.', focus: ['s1', 's2', 'mon', 'asg'], flows: [{ from: 'mon', to: 'asg', label: 'CPU 85% > 60%' }] },
              { title: 'Launch and cold start', text: 'A new instance is started. It is not useful yet: booting, pulling the image and warming up takes 1–3 minutes. Users are still slow.', flows: [{ from: 'asg', to: 's3', label: 'launch' }], badges: [{ node: 's3', text: 'cold start ~90s', tone: 'warn' }], focus: ['asg', 's3'] },
              { title: 'In service', text: 'App 3 passes its health check and joins the LB pool. CPU drops back to ~57%.', flows: [{ from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }], badges: [{ node: 's1', text: '57%', tone: 'good' }, { node: 's2', text: '57%', tone: 'good' }, { node: 's3', text: '57%', tone: 'good' }] },
              { title: 'Scale in, carefully', text: 'When traffic falls, the scaler waits through a cool-down, then drains one instance (finishes in-flight requests) before terminating it.', focus: ['lb', 's3', 'asg'], badges: [{ node: 's3', text: 'draining', tone: 'info' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Reactive', points: ['Scale after a metric crosses a threshold', 'Simple, handles surprises', 'Always a little late: metric delay + cold start', 'Default choice'] },
            { title: 'Predictive / scheduled', points: ['Scale before load, from history or a calendar', 'e.g. +10 servers at 8:50 every weekday', 'Great for daily cycles and known events', 'Combine with reactive as a safety net'] },
          ],
        },
        {
          type: 'table',
          head: ['Scaling metric', 'Good for', 'Watch out'],
          rows: [
            ['CPU utilisation', 'CPU-bound web apps', 'Useless for I/O-bound services'],
            ['Requests per second per instance', 'Most HTTP APIs', 'Needs a known capacity per instance'],
            ['Latency (p95/p99)', 'User-facing SLOs', 'Can rise for reasons more servers won’t fix (slow DB)'],
            ['Queue depth / lag', 'Background workers', 'Scale on backlog ÷ throughput, not raw size'],
            ['Custom business metric', 'e.g. active video streams', 'You must publish it yourself'],
          ],
        },
        { type: 'p', text: '**Cold start** is the gap between “launch” and “actually serving”. VMs take minutes, containers seconds, serverless functions tens to hundreds of milliseconds, and JVM apps may be slow for a while after that until the JIT warms up. Reduce it with small images, pre-baked AMIs, warm pools of stopped instances, a minimum instance count, and by scaling a bit earlier (lower target).' },
        { type: 'code', lang: 'yaml', title: 'Kubernetes HPA: keep CPU near 60%', code: `
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: api }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: api }
  minReplicas: 3            # never below this: absorbs spikes during cold start
  maxReplicas: 50           # cost / downstream-DB guard rail
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 60 } }` },
        { type: 'callout', tone: 'warn', text: 'Auto-scaling the app tier can overwhelm what is behind it. Fifty new pods each opening 20 DB connections is 1000 connections. Cap `maxReplicas` and use a connection pooler.' },
      ],
    },
  ],
  sde: [
    'Write services stateless by default: sessions in Redis or signed tokens, uploads straight to S3, no local files that matter. Flag in-memory state during code review.',
    'Expose separate **liveness** and **readiness** endpoints, keep them cheap, and make readiness fail during startup and graceful shutdown so the LB drains you cleanly.',
    'When a service is slow under load, find the bottleneck (app CPU, DB, a downstream call) before adding replicas; more pods in front of a saturated DB makes things worse.',
    'Pick the LB algorithm deliberately: least connections for uneven or long-lived requests (WebSockets, gRPC streams), consistent hashing for anything cache- or shard-aware.',
    'In design docs, state expected peak QPS, per-instance capacity, min/max replica counts and the scaling metric; reviewers and SREs will ask.',
    'On-call: if errors spike right after a scale-out, suspect cold start, connection storms on the DB, or a health check that passes before the app is warm.',
    'Know your DNS TTLs and LB idle timeouts: they explain “some users still hit the old region” and mysteriously dropped long-polling connections.',
  ],
  project: "Draw the evolution of an app from 1 user to 10M users (the classic 'scale from zero to millions').",
  tools: 'Nginx, HAProxy',
};

export default chapter;
