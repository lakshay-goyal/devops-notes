import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'reliability',
  track: 'sd',
  order: 12,
  title: 'Reliability, availability & resilience',
  why: "Systems fail; design so users don't notice.",
  level: 'Advanced',
  duration: '2 weeks',
  tldr:
    'Every disk, server, network link and deploy will eventually fail. Reliable systems are not ones that never fail; they are ones where failures are **contained, detected and recovered from** before users notice. You get there with redundancy (no single point of failure), resilience patterns in every network call (timeouts, retries, circuit breakers), limits that protect you from overload, a tested disaster-recovery plan, safe deploys, and observability that tells you when you are burning your error budget.',
  analogy:
    'A hospital has backup generators (redundancy), triage at the door when the waiting room overflows (load shedding), fire doors between wards (bulkheads), and fire drills (DR tests). None of that prevents the fire; it stops one fire from closing the whole hospital.',
  topics: [
    {
      title: 'Availability',
      subtopics: ['Nines & downtime budget', 'Availability in series vs parallel', 'SPOF elimination', 'Redundancy', 'Designing for high availability'],
      blocks: [
        { type: 'p', text: '**Availability** is the fraction of time a system does its job: successful requests ÷ total requests, or uptime ÷ total time. It is quoted in **nines**. Each extra nine cuts allowed downtime by 10×, and usually costs much more than 10× to achieve. That allowed downtime is your **downtime budget**: spend it on deploys, maintenance and the incidents you could not prevent.' },
        {
          type: 'table',
          head: ['Availability', 'Nines', 'Downtime / year', 'Downtime / month', 'Typical for'],
          rows: [
            ['99%', 'two', '3.65 days', '7.3 hours', 'Internal tools'],
            ['99.9%', 'three', '8.8 hours', '43 minutes', 'Most SaaS products'],
            ['99.95%', 'three and a half', '4.4 hours', '22 minutes', 'Many cloud service SLAs'],
            ['99.99%', 'four', '53 minutes', '4.3 minutes', 'Payments, core APIs'],
            ['99.999%', 'five', '5.3 minutes', '26 seconds', 'Telecom, very few systems'],
          ],
        },
        { type: 'p', text: 'Components combine in two ways. **In series** (A calls B calls C, all needed): multiply availabilities, so the total is *worse* than the weakest part. **In parallel** (any one of N copies is enough): multiply the *unavailabilities*, so the total is much *better* than one copy. This one bit of maths explains most of reliability engineering.' },
        { type: 'code', lang: 'python', title: 'series vs parallel in four lines', code: `
series   = 0.999 * 0.999 * 0.999          # LB -> app -> DB, all required
print(f"{series:.4%}")                    # 99.7003%  (~26 h down/year)

parallel = 1 - (1 - 0.999) ** 2            # two app servers, either one is enough
print(f"{parallel:.4%}")                  # 99.9999%` },
        {
          type: 'iso',
          scene: {
            title: 'Finding and removing single points of failure',
            caption: 'Series chains multiply risk; parallel copies divide it.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2, label: 'Users', desc: 'They experience the availability of the whole chain, not of any single box.' },
              { id: 'lb', kind: 'lb', x: 2.4, y: 2, label: 'LB', sub: '99.99%', desc: 'Managed load balancers are themselves redundant across zones, so they are rarely the weak link.' },
              { id: 'a1', kind: 'server', x: 5.2, y: 0, label: 'App 1', sub: '99.9%', desc: 'One stateless app server. Alone, it fails about 9 hours a year (crashes, deploys, host failures).' },
              { id: 'a2', kind: 'server', x: 5.4, y: 3.2, label: 'App 2', sub: '99.9%', appear: 2, desc: 'A second identical copy. Because the app is stateless, either copy can serve any request.' },
              { id: 'db', kind: 'db', x: 8.2, y: 1.2, label: 'Primary DB', sub: '99.9%', desc: 'Only one database: every request needs it. This is the single point of failure (SPOF).' },
              { id: 'db2', kind: 'db', x: 8.2, y: 4.6, label: 'Standby DB', sub: 'sync replica', appear: 4, desc: 'A hot standby kept in sync. If the primary dies, it is promoted automatically within ~30 s.' },
            ],
            edges: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 'a1' }, { from: 'lb', to: 'a2' }, { from: 'a1', to: 'db' }, { from: 'a2', to: 'db' }, { from: 'db', to: 'db2', dashed: true }, { from: 'a2', to: 'db2', dashed: true }],
            steps: [
              { title: 'Everything in series', text: 'Each request needs LB **and** app **and** DB. 0.9999 × 0.999 × 0.999 ≈ **99.79%**: about 18 hours of downtime a year, worse than any single part.', flows: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 'a1' }, { from: 'a1', to: 'db', label: 'query' }], badges: [{ node: 'u', text: 'chain ≈ 99.79%', tone: 'warn' }] },
              { title: 'App 1 dies', text: 'One app server crashes and the whole site is down. A component whose failure takes everything down is a **single point of failure (SPOF)**.', down: ['a1'], focus: ['lb', 'a1'], badges: [{ node: 'a1', text: 'SPOF', tone: 'bad' }] },
              { title: 'Add a parallel copy', text: 'Run two stateless app servers behind the LB with health checks. Now the app tier is 1 − 0.001² = **99.9999%**. The LB skips the dead one.', down: ['a1'], flows: [{ from: 'lb', to: 'a2', color: 'green' }, { from: 'a2', to: 'db' }], badges: [{ node: 'a2', text: 'serving', tone: 'good' }] },
              { title: 'The next SPOF: the database', text: 'Reliability is a chain: fixing one link exposes the next. With one DB, a DB failure is still a full outage.', down: ['db'], focus: ['a1', 'a2', 'db'], badges: [{ node: 'db', text: 'SPOF', tone: 'bad' }] },
              { title: 'Redundant database', text: 'A synchronous standby in another zone takes over automatically. Every tier now has a spare, and the system reaches ~99.99%.', down: ['db'], flows: [{ from: 'a2', to: 'db2', color: 'green' }], badges: [{ node: 'db2', text: 'promoted', tone: 'good' }, { node: 'u', text: '≈ 99.99%', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**SPOF elimination** is a simple exercise: draw the request path, point at each box and ask “what if this dies?”. Include the boring ones: DNS, the NAT gateway, the single Redis, the one cron host, the TLS certificate, the one engineer who knows the deploy script.' },
        { type: 'p', text: '**Redundancy** means having spare capacity that can take over. *Active* redundancy keeps spares serving traffic (N+1: enough capacity that losing one node is fine). *Passive* redundancy keeps spares idle until needed. Redundancy only helps if failures are **independent**: two servers in the same rack, on the same power supply, running the same buggy config, can fail together.' },
        {
          type: 'list',
          items: [
            '**Designing for high availability:** make services stateless so any copy can serve any request; keep state in replicated stores.',
            'Spread copies across failure domains: hosts → availability zones → regions.',
            'Detect failure fast with health checks, and fail over automatically (humans are slow at 3 a.m.).',
            'Contain failures: timeouts, circuit breakers and bulkheads stop one slow dependency from sinking everything.',
            'Degrade instead of failing: show cached data or hide a widget rather than returning an error page.',
            'Remove humans from the hot path: automated deploys, rollbacks and failovers, rehearsed regularly.',
          ],
        },
        { type: 'callout', tone: 'key', text: 'Total availability ≈ product of everything in series. To raise it, either make each link more reliable or, much more effectively, put links in **parallel**.' },
      ],
    },
    {
      title: 'Failover',
      subtopics: ['Active-passive', 'Active-active', 'Multi-AZ', 'Multi-region', 'Leader election for auto-recovery'],
      blocks: [
        { type: 'p', text: '**Failover** is switching work from a failed component to a healthy one. The two classic shapes: **active-passive** (one node serves, a standby waits and takes over on failure) and **active-active** (all nodes serve traffic all the time; if one dies, the others absorb its share). Active-passive is simpler, especially for databases where only one writer is allowed. Active-active uses all capacity and fails over instantly, but needs a way to handle writes in several places.' },
        {
          type: 'compare',
          items: [
            { title: 'Active-passive', points: ['One primary, one or more standbys', 'Standby idles (wasted capacity)', 'Failover takes seconds to minutes', 'Simple for stateful systems (one writer)', 'e.g. RDS Multi-AZ, Postgres + Patroni'] },
            { title: 'Active-active', points: ['All nodes serve traffic', 'Full capacity used, near-zero failover time', 'Each node must have headroom to absorb others’ load', 'Writes in several places → conflicts to resolve', 'e.g. stateless app tiers, DynamoDB global tables, Cassandra'] },
          ],
        },
        { type: 'p', text: '**Multi-AZ** means spreading copies across *availability zones*: separate data centres a few kilometres apart in one region, with independent power and networking but sub-millisecond links. Synchronous replication is affordable here, so multi-AZ gives you automatic failover with no data loss. It protects against a building failing, and it is the standard baseline for production.' },
        { type: 'p', text: '**Multi-region** spreads copies across regions hundreds or thousands of kilometres apart. It survives a whole region failing (rare, but it happens) and puts servers closer to global users. The catch is latency: 70–150 ms between regions means replication is usually **asynchronous**, so a failover can lose the last few seconds of writes, and active-active writes need conflict handling.' },
        {
          type: 'iso',
          scene: {
            title: 'Multi-region failover driven by leader election',
            caption: 'A lease in a consensus store decides who is the leader; losing it means losing the right to accept writes.',
            nodes: [
              { id: 'dns', kind: 'cloud', x: 0, y: 2.8, label: 'Global DNS', desc: 'Route 53 / Cloud DNS with health checks. Points users at healthy regions, or at the nearest one in active-active.' },
              { id: 'a1', kind: 'server', x: 3, y: 0.6, label: 'App', sub: 'us-east', color: 'blue', desc: 'App tier in the primary region.' },
              { id: 'd1', kind: 'db', x: 5.6, y: 0.6, label: 'DB us-east', color: 'blue', desc: 'Primary database. Holds the leader lease while healthy.' },
              { id: 'a2', kind: 'server', x: 3, y: 5, label: 'App', sub: 'eu-west', color: 'teal', desc: 'App tier in the secondary region. In active-passive it runs but gets no user traffic.' },
              { id: 'd2', kind: 'db', x: 5.6, y: 5, label: 'DB eu-west', color: 'teal', desc: 'Async replica of the primary, typically ~1 s behind.' },
              { id: 'lk', kind: 'lock', x: 8.4, y: 2.8, label: 'Leader lease', sub: 'etcd / ZooKeeper', color: 'purple', desc: 'A consensus store (3+ nodes spread across regions) holding a key like `db-leader` with a TTL. Whoever holds the unexpired lease is the leader.' },
            ],
            zones: [
              { id: 'r1', x: 2, y: -0.4, w: 4.8, d: 2.2, label: 'Region us-east', color: 'blue' },
              { id: 'r2', x: 2, y: 4, w: 4.8, d: 2.2, label: 'Region eu-west', color: 'teal' },
            ],
            edges: [{ from: 'dns', to: 'a1' }, { from: 'dns', to: 'a2' }, { from: 'a1', to: 'd1' }, { from: 'a2', to: 'd2' }, { from: 'd1', to: 'd2', dashed: true, label: 'async' }, { from: 'd1', to: 'lk', dashed: true }, { from: 'd2', to: 'lk', dashed: true }],
            steps: [
              { title: 'Active-passive', text: 'All users go to us-east. eu-west is a standby: its DB receives an async copy of every write, about a second behind.', flows: [{ from: 'dns', to: 'a1' }, { from: 'a1', to: 'd1', label: 'write' }, { from: 'd1', to: 'd2', label: 'replicate', speed: 2.2 }], badges: [{ node: 'a2', text: 'standby', tone: 'info' }, { node: 'd2', text: 'lag 1 s', tone: 'warn' }] },
              { title: 'Holding the lease', text: 'The primary renews a lease every 2 s (“I am leader until now + 10 s”). Only the lease holder may accept writes, so there can never be two primaries.', flows: [{ from: 'd1', to: 'lk', label: 'renew lease' }], badges: [{ node: 'lk', text: 'leader: us-east', tone: 'good' }], focus: ['d1', 'lk'] },
              { title: 'Region failure', text: 'us-east loses power or network. The primary stops renewing. After 10 s the lease expires; nobody is leader for a moment.', down: ['a1', 'd1'], badges: [{ node: 'lk', text: 'lease expired', tone: 'warn' }], focus: ['a1', 'd1', 'lk'] },
              { title: 'Automatic recovery', text: 'eu-west’s DB grabs the lease and promotes itself. DNS health checks fail for us-east and flip traffic to eu-west. Writes from the last ~1 s may be lost (async).', down: ['a1', 'd1'], flows: [{ from: 'd2', to: 'lk', label: 'acquire' }, { from: 'dns', to: 'a2', color: 'green' }, { from: 'a2', to: 'd2', label: 'write' }], badges: [{ node: 'd2', text: 'new leader', tone: 'good' }, { node: 'dns', text: 'RTO ~1 min', tone: 'info' }] },
              { title: 'Active-active', text: 'Once us-east is back, both regions can serve their nearby users. Each user has a home region for writes (or the DB resolves conflicts), and DNS sends users to the closest healthy region.', flows: [{ from: 'dns', to: 'a1' }, { from: 'dns', to: 'a2' }, { from: 'a1', to: 'd1' }, { from: 'a2', to: 'd2' }, { from: 'd1', to: 'd2', label: 'sync both ways' }], badges: [{ node: 'a1', text: 'US users', tone: 'good' }, { node: 'a2', text: 'EU users', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Leader election for auto-recovery**: many systems need exactly one node doing a job (the DB primary, the scheduler, the Kafka controller). Leader election lets nodes agree who that is, and pick a new one when it dies, without a human. It is built on a consensus system (Raft in etcd/Consul, ZAB in ZooKeeper) using **leases**: a lock with an expiry that must be renewed. Patroni (Postgres), Kubernetes controllers and Kafka all work this way.' },
        { type: 'code', lang: 'go', title: 'leader election with an etcd lease (sketch)', code: `
session, _ := concurrency.NewSession(etcdClient, concurrency.WithTTL(10)) // lease: 10 s
election := concurrency.NewElection(session, "/jobs/scheduler-leader")

// Blocks until we become leader. If our process dies, the lease expires
// after 10 s and another replica's Campaign() returns instead.
election.Campaign(ctx, hostname)
runSchedulerLoop(ctx)` },
        { type: 'callout', tone: 'warn', text: 'Untested failover is a hope, not a plan. Many outages happen *during* failover: the standby was misconfigured, DNS TTL was 24 h, or the app cached the old DB IP. Run failover drills regularly.' },
      ],
    },
    {
      title: 'Resilience patterns',
      subtopics: ['Timeouts', 'Retries with exponential backoff + jitter', 'Circuit breaker', 'Bulkhead', 'Fallbacks', 'Hedged requests', 'Load shedding', 'Graceful degradation', 'Idempotency'],
      blocks: [
        { type: 'p', text: 'In a distributed system, the usual failure is not a clean crash but a **slow** dependency. A slow call holds a thread, a connection and memory; enough of them and your service runs out of resources and dies too. That is a **cascading failure**. Resilience patterns are small, mostly library-provided habits that stop it.' },
        { type: 'p', text: '**Timeouts** come first: never wait forever. Set a timeout on every network call based on the dependency’s p99 latency (say p99 = 200 ms → timeout 300–500 ms), and keep it shorter than your own caller’s timeout. Many HTTP clients default to *no* timeout.' },
        { type: 'p', text: '**Retries** fix transient errors (a dropped packet, a pod restarting). But naive retries are dangerous: if a service is overloaded and every client retries 3× immediately, load quadruples exactly when it can least cope (a **retry storm**). So retry only safe/idempotent operations, cap the attempts, wait **exponentially longer** each time (100 ms, 200 ms, 400 ms…), and add random **jitter** so thousands of clients do not retry in sync.' },
        { type: 'code', lang: 'python', title: 'retry with exponential backoff + full jitter', code: `
import random, time

def call_with_retry(fn, attempts=4, base=0.1, cap=2.0):
    for i in range(attempts):
        try:
            return fn()                                  # fn must have its own timeout!
        except TransientError:
            if i == attempts - 1:
                raise
            backoff = min(cap, base * 2 ** i)            # 0.1, 0.2, 0.4, 0.8 ...
            time.sleep(random.uniform(0, backoff))       # full jitter: spread clients out` },
        { type: 'p', text: 'A **circuit breaker** wraps calls to a dependency and watches the failure rate. **Closed**: calls go through normally. When failures cross a threshold it trips **open**: calls fail immediately without touching the dependency, giving it room to recover and freeing your threads. After a cooldown it goes **half-open** and lets a few trial calls through; success closes it, failure opens it again. A **fallback** is what you return instead: a cached value, a default, or a friendly “try later”.' },
        {
          type: 'iso',
          scene: {
            title: 'Timeout → retry → circuit breaker → fallback',
            caption: 'The breaker is a small state machine living inside the calling service.',
            nodes: [
              { id: 'svc', kind: 'server', x: 0, y: 2, label: 'Checkout svc', desc: 'The caller. Every call to Payments goes through a client wrapped with timeout, retry and a circuit breaker (Resilience4j, Polly, Envoy).' },
              { id: 'cb', kind: 'box', x: 2.6, y: 2, label: 'Breaker', sub: 'in the client lib', color: 'yellow', desc: 'Tracks the success/failure of the last N calls. States: CLOSED → OPEN → HALF-OPEN → CLOSED.' },
              { id: 'dep', kind: 'server', x: 5.2, y: 2, label: 'Payments API', color: 'orange', desc: 'A downstream dependency that sometimes gets slow or fails.' },
              { id: 'fb', kind: 'cache', x: 2.6, y: 4.6, label: 'Fallback', sub: 'cached / default', color: 'teal', desc: 'What to return when the real call cannot be made: last known value, a default, or “order accepted, payment pending”.' },
            ],
            edges: [{ from: 'svc', to: 'cb' }, { from: 'cb', to: 'dep' }, { from: 'cb', to: 'fb', dashed: true }],
            steps: [
              { title: 'Closed: normal calls with a timeout', text: 'Calls pass through. Each has a 300 ms timeout, so a hung Payments can never hold a thread for longer than that.', flows: [{ from: 'svc', to: 'cb' }, { from: 'cb', to: 'dep', label: 'POST /charge' }], badges: [{ node: 'cb', text: 'CLOSED', tone: 'good' }, { node: 'dep', text: '80 ms', tone: 'good' }] },
              { title: 'Slowness: retries with backoff', text: 'Payments starts timing out. The client retries after ~100 ms, then ~200 ms, each with random jitter, so all callers do not hammer it at the same instant.', flows: [{ from: 'cb', to: 'dep', label: 'retry +jitter', color: 'orange' }], badges: [{ node: 'dep', text: 'timeouts', tone: 'warn' }, { node: 'cb', text: 'failures 6/20', tone: 'warn' }] },
              { title: 'Open: fail fast', text: 'More than 50% of the last 20 calls failed, so the breaker trips. New calls fail in microseconds without touching Payments, so threads are freed and Payments gets breathing room.', down: ['dep'], flows: [{ from: 'svc', to: 'cb', label: 'charge', color: 'red' }], badges: [{ node: 'cb', text: 'OPEN', tone: 'bad' }] },
              { title: 'Fallback', text: 'Instead of an error page, Checkout uses the fallback: it accepts the order as “payment pending” and charges later from a queue.', down: ['dep'], flows: [{ from: 'cb', to: 'fb' }, { from: 'fb', to: 'svc', label: 'pending', color: 'green' }], badges: [{ node: 'fb', text: 'degraded, not down', tone: 'good' }] },
              { title: 'Half-open: test the water', text: 'After a 30 s cooldown the breaker lets **one** trial call through. Everyone else still gets the fallback.', flows: [{ from: 'cb', to: 'dep', label: 'trial call' }], badges: [{ node: 'cb', text: 'HALF-OPEN', tone: 'warn' }], focus: ['cb', 'dep'] },
              { title: 'Closed again', text: 'The trial succeeds, so the breaker closes and normal traffic resumes. If it had failed, the breaker would reopen for another cooldown.', flows: [{ from: 'svc', to: 'cb' }, { from: 'cb', to: 'dep', color: 'green' }], badges: [{ node: 'cb', text: 'CLOSED', tone: 'good' }, { node: 'dep', text: 'recovered', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: 'A **bulkhead** (named after the watertight walls in a ship) isolates resources per dependency or per workload: separate thread pools, connection pools or even separate pods. If one dependency hangs, it can only exhaust *its* compartment. **Load shedding** is deliberately rejecting some requests (fast `503`/`429`) when you are over capacity, so the requests you do accept still succeed. **Graceful degradation** is choosing *which* features to switch off under stress: hide recommendations, serve stale search results, but keep checkout working.' },
        {
          type: 'iso',
          scene: {
            title: 'Bulkheads and load shedding under a traffic spike',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2, label: 'Users', desc: 'Normal traffic, then a 3× spike from a TV ad.' },
              { id: 'api', kind: 'server', x: 2.6, y: 2, label: 'API server', sub: 'admission control', desc: 'Decides which requests to accept. Knows its own capacity (e.g. max 500 in-flight requests).' },
              { id: 'p1', kind: 'container', x: 5.2, y: 0.4, label: 'Search pool', sub: '20 threads', color: 'blue', desc: 'A bulkhead: a fixed pool of threads/connections used only for calls to Search.' },
              { id: 'p2', kind: 'container', x: 5.2, y: 3.6, label: 'Checkout pool', sub: '20 threads', color: 'green', desc: 'A separate bulkhead used only for checkout calls. Nothing Search does can use these threads up.' },
              { id: 's', kind: 'server', x: 7.8, y: 0.4, label: 'Search svc', desc: 'A dependency that is about to hang.' },
              { id: 'p', kind: 'server', x: 7.8, y: 3.6, label: 'Payments svc', desc: 'The dependency that makes money. Protect it at all costs.' },
            ],
            edges: [{ from: 'u', to: 'api' }, { from: 'api', to: 'p1' }, { from: 'api', to: 'p2' }, { from: 'p1', to: 's' }, { from: 'p2', to: 'p' }],
            steps: [
              { title: 'Separate compartments', text: 'Each dependency gets its own fixed pool. Without this, one shared pool of 40 threads would be used by whichever call is slowest.', flows: [{ from: 'api', to: 'p1' }, { from: 'p1', to: 's' }, { from: 'api', to: 'p2' }, { from: 'p2', to: 'p' }], focus: ['api', 'p1', 'p2'] },
              { title: 'Search hangs', text: 'Search stops responding. All 20 Search threads are stuck waiting (until their timeouts fire). New search calls are rejected immediately.', down: ['s'], badges: [{ node: 'p1', text: '20/20 busy', tone: 'bad' }], focus: ['p1', 's'] },
              { title: 'Checkout is unaffected', text: 'The checkout pool still has free threads, so orders keep flowing. The failure stayed in its compartment.', down: ['s'], flows: [{ from: 'u', to: 'api', label: 'checkout' }, { from: 'api', to: 'p2' }, { from: 'p2', to: 'p', color: 'green' }], badges: [{ node: 'p2', text: '3/20 busy', tone: 'good' }] },
              { title: 'Traffic spike', text: 'A TV ad triples traffic. If the API accepts everything, latency climbs for everyone and requests time out after doing work (wasted).', flows: [{ from: 'u', to: 'api', label: '×3', color: 'red', speed: 0.8 }], badges: [{ node: 'api', text: 'in-flight 1500/500', tone: 'bad' }] },
              { title: 'Shed load, degrade gracefully', text: 'The API rejects low-priority requests early with a fast `503` and hides search suggestions, keeping in-flight work under capacity. Checkout stays fast.', flows: [{ from: 'api', to: 'u', label: '503 (low priority)', color: 'orange' }, { from: 'api', to: 'p2', color: 'green' }, { from: 'p2', to: 'p', color: 'green' }], badges: [{ node: 'api', text: 'in-flight 480/500', tone: 'good' }, { node: 'p1', text: 'feature off', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Hedged requests** attack tail latency: send the request to one replica; if no answer arrives within, say, the p95 time, send the same request to a second replica and use whichever answers first. You pay a few percent more load to cut p99 dramatically. Only hedge idempotent reads.' },
        { type: 'p', text: '**Idempotency** means doing something twice has the same effect as doing it once. Retries, at-least-once queues and impatient users clicking twice all cause duplicates, so any operation that changes state must be idempotent. For “charge the card” the standard trick is an **idempotency key**: the client sends a unique key, and the server stores the result per key and returns it on repeats.' },
        { type: 'code', lang: 'python', title: 'idempotency key on a payment endpoint', code: `
@app.post("/payments")
def create_payment(req):
    key = req.headers["Idempotency-Key"]           # client generates a UUID per logical payment
    saved = db.get("SELECT response FROM idem WHERE key=%s", key)
    if saved:
        return saved                               # a retry: return the original result, charge nothing
    result = charge_card(req.json)
    db.execute("INSERT INTO idem(key, response) VALUES (%s, %s)", key, result)  # unique key
    return result` },
        { type: 'callout', tone: 'sde', text: 'In code review, check every outbound call for: a timeout, bounded retries only on idempotent operations, backoff with jitter, and a sensible fallback. These four lines of config prevent most cascading outages.' },
      ],
    },
    {
      title: 'Rate limiting algorithms',
      subtopics: ['Token bucket', 'Leaky bucket', 'Fixed window counter', 'Sliding window log', 'Sliding window counter', 'Distributed rate limiting'],
      blocks: [
        { type: 'p', text: 'A **rate limiter** caps how many requests a client (user, API key, IP, tenant) can make in a period, and rejects the rest with `429 Too Many Requests`. It protects your service from abuse and noisy neighbours, enforces pricing tiers, and keeps one runaway script from becoming an outage. The algorithms differ in how they handle bursts and how much memory they need.' },
        {
          type: 'table',
          head: ['Algorithm', 'How it works', 'Bursts', 'Memory', 'Weak spot'],
          rows: [
            ['Token bucket', 'Bucket holds up to B tokens, refilled at R/s; each request takes one', 'Allows bursts up to B', 'Tiny (2 numbers)', 'Two knobs to tune'],
            ['Leaky bucket', 'Requests enter a queue that drains at a fixed rate R', 'Smooths bursts into a steady flow', 'Queue size', 'Bursts wait or are dropped'],
            ['Fixed window counter', 'Count requests per clock minute; reset at :00', 'Up to 2× limit at the window edge', 'Tiny (1 counter)', 'Edge burst: 100 at 0:59 + 100 at 1:00'],
            ['Sliding window log', 'Store a timestamp per request; count those in the last 60 s', 'Exact', 'One entry per request (big)', 'Memory-hungry at high limits'],
            ['Sliding window counter', 'Weighted mix of current and previous window counts', 'Close to exact', 'Tiny (2 counters)', 'Approximation (good enough)'],
          ],
        },
        { type: 'p', text: '**Token bucket** is the most common (AWS API Gateway, Stripe): it allows short bursts but enforces an average rate. **Leaky bucket** is the opposite personality: it outputs a perfectly smooth rate, useful in front of something fragile. The **fixed window counter** is the simplest (`INCR` a key per minute) but lets a client send double the limit across a window boundary. The **sliding window log** fixes that exactly by remembering each request time, at a memory cost. The **sliding window counter** estimates the sliding count from two fixed windows: `current + previous × (fraction of previous window still in range)`, which is accurate enough and cheap.' },
        { type: 'code', lang: 'python', title: 'sliding window counter in a few lines', code: `
def allowed(user, limit=100, window=60):
    now = time.time()
    cur_win = int(now // window)
    cur  = redis.incr(f"rl:{user}:{cur_win}")              # count in this minute
    redis.expire(f"rl:{user}:{cur_win}", window * 2)
    prev = int(redis.get(f"rl:{user}:{cur_win - 1}") or 0)  # count in last minute
    overlap = 1 - (now % window) / window                    # how much of prev is still "in" the window
    return prev * overlap + cur <= limit` },
        { type: 'p', text: '**Distributed rate limiting** is the real-world problem: your API runs on 30 gateway instances. If each keeps its own counter, a client spreading requests across them gets 30× the limit. So counters live in a **shared store**, usually Redis, and the check-and-update must be **atomic** (a Lua script or `INCR`), otherwise two gateways read “99” at the same time and both allow request 100.' },
        {
          type: 'iso',
          scene: {
            title: 'A distributed token bucket in Redis',
            caption: 'Many gateways, one shared bucket per client, updated atomically.',
            nodes: [
              { id: 'c1', kind: 'user', x: 0, y: 0.6, label: 'Client 42', sub: 'request A', desc: 'One API key, sending requests that land on different gateway instances.' },
              { id: 'c2', kind: 'user', x: 0, y: 3.4, label: 'Client 42', sub: 'request B', desc: 'Same client, same API key, hitting another instance through the load balancer.' },
              { id: 'g1', kind: 'gateway', x: 2.6, y: 0.6, label: 'Gateway 1', desc: 'One of many gateway instances. Before forwarding, it asks Redis whether the client has a token.' },
              { id: 'g2', kind: 'gateway', x: 2.6, y: 3.4, label: 'Gateway 2', desc: 'Another instance. It checks the **same** Redis key, so the limit is global, not per instance.' },
              { id: 'r', kind: 'cache', x: 5.2, y: 2, label: 'Redis', sub: 'bucket:client42', color: 'red', desc: 'Stores two numbers per client: tokens left and last refill time. A Lua script refills and takes a token in one atomic step.' },
              { id: 'api', kind: 'server', x: 7.8, y: 2, label: 'Backend API', desc: 'Only receives requests that passed the limiter.' },
            ],
            edges: [{ from: 'c1', to: 'g1' }, { from: 'c2', to: 'g2' }, { from: 'g1', to: 'r' }, { from: 'g2', to: 'r' }, { from: 'g1', to: 'api' }, { from: 'g2', to: 'api' }],
            steps: [
              { title: 'The bucket', text: 'Client 42 may burst up to 10 requests and sustain 5/s. Its bucket starts full: 10 tokens.', focus: ['r'], badges: [{ node: 'r', text: 'tokens 10/10', tone: 'good' }] },
              { title: 'Take a token', text: 'Request A hits Gateway 1. A Lua script in Redis refills tokens based on elapsed time, takes one, and replies “allowed”. The request goes through.', flows: [{ from: 'c1', to: 'g1' }, { from: 'g1', to: 'r', label: 'EVALSHA take' }, { from: 'g1', to: 'api', color: 'green' }], badges: [{ node: 'r', text: 'tokens 9', tone: 'good' }] },
              { title: 'Shared across instances', text: 'Request B lands on Gateway 2 but updates the **same** key. Per-instance counters would have let the client get 10 tokens from each gateway.', flows: [{ from: 'c2', to: 'g2' }, { from: 'g2', to: 'r', label: 'EVALSHA take' }, { from: 'g2', to: 'api', color: 'green' }], badges: [{ node: 'r', text: 'tokens 8', tone: 'good' }] },
              { title: 'Burst exhausted', text: 'A script fires 20 requests at once. After 8 more the bucket is empty; the rest get `429` with a `Retry-After` header. The backend never sees them.', flows: [{ from: 'c1', to: 'g1', label: '×20', color: 'red', speed: 0.8 }, { from: 'g1', to: 'c1', label: '429', color: 'red' }], badges: [{ node: 'r', text: 'tokens 0', tone: 'bad' }], focus: ['c1', 'g1', 'r'] },
              { title: 'Refill', text: 'One second later the script computes 5 new tokens on the next call. A well-behaved client that backs off is served again.', flows: [{ from: 'g2', to: 'r', label: 'take' }, { from: 'g2', to: 'api', color: 'green' }], badges: [{ node: 'r', text: 'tokens 4', tone: 'good' }] },
              { title: 'If Redis is down', text: 'Decide up front: **fail open** (allow, maybe with a local per-instance limit) for most APIs, or **fail closed** for things like login attempts. Never let the limiter take the whole API down.', down: ['r'], flows: [{ from: 'g1', to: 'api', label: 'local limit' }], badges: [{ node: 'g1', text: 'fail open', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'lua', title: 'atomic token bucket (Redis Lua)', code: `
-- KEYS[1]=bucket key  ARGV: capacity, refill_per_sec, now
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local cap, rate, now = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) * rate)   -- refill for elapsed time
local ok = tokens >= 1
if ok then tokens = tokens - 1 end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('EXPIRE', KEYS[1], 3600)
return ok and 1 or 0` },
        { type: 'callout', tone: 'tip', text: 'Return useful headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After`. Good clients will back off on their own, which is cheaper than rejecting them.' },
      ],
    },
    {
      title: 'Disaster recovery',
      subtopics: ['RPO / RTO', 'Backup & restore', 'Pilot light, warm standby, multi-site', 'Data redundancy & recovery'],
      blocks: [
        { type: 'p', text: '**Disaster recovery (DR)** is the plan for big failures: a region outage, a deleted database, ransomware, a bad migration. Two numbers define every DR plan. **RPO (Recovery Point Objective)**: how much data can you afford to lose, measured in time (“the last 5 minutes”). **RTO (Recovery Time Objective)**: how long can you be down (“back within 1 hour”). Lower RPO and RTO cost more, so set them per system with the business.' },
        {
          type: 'table',
          head: ['Strategy', 'What runs in the DR region', 'RPO', 'RTO', 'Cost'],
          rows: [
            ['Backup & restore', 'Nothing; just backups in another region', 'Hours (since last backup)', 'Hours to a day', '$'],
            ['Pilot light', 'Replicated DB only; app servers defined but off', 'Seconds–minutes', '10–30 min', '$$'],
            ['Warm standby', 'Scaled-down full copy, running', 'Seconds', 'Minutes', '$$$'],
            ['Multi-site (active-active)', 'Full copy serving live traffic', '~0', '~0', '$$$$'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'From backups to pilot light to warm standby',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2.6, label: 'Users', desc: 'Normally served by the primary region.' },
              { id: 'dns', kind: 'cloud', x: 2.4, y: 2.6, label: 'DNS', desc: 'Failover is often a DNS change (low TTL!) or a global load balancer switch.' },
              { id: 'pa', kind: 'server', x: 5, y: 0.4, label: 'App ×10', color: 'blue', desc: 'Full production fleet in the primary region.' },
              { id: 'pd', kind: 'db', x: 7.6, y: 0.4, label: 'Primary DB', color: 'blue', desc: 'The source of truth.' },
              { id: 'da', kind: 'server', x: 5, y: 5, label: 'App ×0', sub: 'IaC ready', color: 'teal', desc: 'In pilot light the DR app tier exists only as Terraform / an autoscaling group set to 0. In warm standby it runs at small size (e.g. ×2).' },
              { id: 'dd', kind: 'db', x: 7.6, y: 5, label: 'Replica DB', color: 'teal', desc: 'Continuously replicated copy of the primary: the “pilot light” that is always on.' },
              { id: 'bk', kind: 'bucket', x: 10, y: 2.6, label: 'Backups', sub: 'other region', desc: 'Nightly snapshots plus continuous WAL/binlog archive. Separate account, immutable (object lock) so ransomware or a bad script cannot delete them.' },
            ],
            zones: [
              { id: 'zp', x: 4, y: -0.6, w: 4.6, d: 2.2, label: 'Primary region', color: 'blue' },
              { id: 'zd', x: 4, y: 4, w: 4.6, d: 2.2, label: 'DR region', color: 'teal' },
            ],
            edges: [{ from: 'u', to: 'dns' }, { from: 'dns', to: 'pa' }, { from: 'dns', to: 'da' }, { from: 'pa', to: 'pd' }, { from: 'da', to: 'dd' }, { from: 'pd', to: 'dd', dashed: true }, { from: 'pd', to: 'bk', dashed: true }],
            steps: [
              { title: 'Set RPO and RTO', text: 'The business says: lose at most 1 minute of orders (RPO), be back within 30 minutes (RTO). That rules out “restore last night’s backup”.', flows: [{ from: 'u', to: 'dns' }, { from: 'dns', to: 'pa' }, { from: 'pa', to: 'pd' }], badges: [{ node: 'pd', text: 'RPO 1 min', tone: 'info' }, { node: 'pa', text: 'RTO 30 min', tone: 'info' }] },
              { title: 'Backup & restore', text: 'The cheapest layer, always needed: snapshots and logs copied to another region. Restoring a big DB can take hours, so on its own this gives RPO/RTO in hours.', flows: [{ from: 'pd', to: 'bk', label: 'snapshot + WAL', speed: 2.4 }], badges: [{ node: 'bk', text: 'nightly + PITR', tone: 'info' }], focus: ['pd', 'bk'] },
              { title: 'Pilot light', text: 'Keep only the core lit: a live replica DB in the DR region, with the app tier ready to launch from code. Data is seconds behind, compute costs almost nothing.', flows: [{ from: 'pd', to: 'dd', label: 'replicate' }], badges: [{ node: 'dd', text: 'lag 2 s', tone: 'good' }, { node: 'da', text: '0 running', tone: 'warn' }], focus: ['pd', 'dd', 'da'] },
              { title: 'Disaster', text: 'The primary region goes dark. Users get errors until we fail over.', down: ['pa', 'pd'], badges: [{ node: 'u', text: 'outage', tone: 'bad' }] },
              { title: 'Fail over', text: 'Promote the replica, scale the DR app tier up from 0 (pilot light, ~20 min) or from 2 (warm standby, ~5 min), then switch DNS. Multi-site would have needed no switch at all.', down: ['pa', 'pd'], flows: [{ from: 'u', to: 'dns' }, { from: 'dns', to: 'da', color: 'green' }, { from: 'da', to: 'dd', label: 'write' }], badges: [{ node: 'da', text: 'scaled ×10', tone: 'good' }, { node: 'dd', text: 'promoted', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Backup & restore** must cover more than region loss: replication happily copies a `DROP TABLE` to every replica in milliseconds. Only backups protect you from *logical* disasters (bugs, bad scripts, attackers). Use **point-in-time recovery (PITR)**: a base snapshot plus a continuous log of changes, so you can restore to “14:31:59, just before the bad migration”.' },
        {
          type: 'list',
          items: [
            '**Data redundancy & recovery:** follow the **3-2-1 rule**: 3 copies of data, on 2 different media/services, 1 offsite (another region or account).',
            'Make backups **immutable** (S3 Object Lock, separate cloud account) so an attacker with prod credentials cannot delete them.',
            'Replication gives availability; backups give recoverability. You need both.',
            '**Test restores** on a schedule and time them: an untested backup is not a backup, and the restore time is your real RTO.',
            'Keep DR runbooks next to the code, and practise them in game days.',
          ],
        },
        { type: 'callout', tone: 'warn', text: 'A common surprise: the backups work, but nobody knows how long a 4 TB restore takes. Measure it before the disaster, not during.' },
      ],
    },
    {
      title: 'Safe change',
      subtopics: ['Deployment strategies (blue-green, canary, rolling)', 'Feature flags', 'Fast rollback'],
      blocks: [
        { type: 'p', text: 'Most outages are caused by **changes**: deploys, config pushes, migrations. So reliability is mostly about making change safe: expose new code to a small slice of traffic first, watch it, and be able to undo it in seconds.' },
        {
          type: 'compare',
          items: [
            { title: 'Rolling', points: ['Replace pods a few at a time (Kubernetes default)', 'No extra capacity needed', 'Old and new versions run side by side for a while', 'Rollback = another rolling deploy (minutes)'] },
            { title: 'Blue-green', points: ['Run a full new copy (green) next to the old (blue)', 'Switch all traffic at once at the LB', 'Rollback = flip back instantly', 'Needs 2× capacity during the switch'] },
            { title: 'Canary', points: ['Send 1–5% of traffic to the new version', 'Compare its error rate/latency to the old', 'Promote gradually: 5 → 25 → 50 → 100%', 'Catches bugs while blast radius is tiny'] },
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Canary release with automated rollback',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2, label: 'Users', desc: 'Real production traffic: the only true test.' },
              { id: 'lb', kind: 'lb', x: 2.4, y: 2, label: 'Router', sub: 'weighted split', desc: 'Load balancer or service mesh that can split traffic by weight (95/5) or by header.' },
              { id: 'v1', kind: 'server', x: 5.2, y: 0.4, label: 'v1 stable', sub: '×19 pods', color: 'blue', desc: 'The current version serving almost everyone.' },
              { id: 'v2', kind: 'server', x: 5.6, y: 3, label: 'v2 canary', color: 'yellow', appear: 1, desc: 'One pod running the new version.' },
              { id: 'mon', kind: 'monitor', x: 8, y: 1.6, label: 'Metrics', sub: 'error rate, p99', desc: 'Prometheus / Datadog comparing canary vs stable on the same metrics.' },
              { id: 'cd', kind: 'pipeline', x: 8.4, y: 4.6, label: 'Deploy tool', sub: 'Argo Rollouts', desc: 'Automates the steps: deploy canary, shift weight, query metrics, promote or roll back.' },
            ],
            edges: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 'v1' }, { from: 'lb', to: 'v2' }, { from: 'v1', to: 'mon', dashed: true }, { from: 'v2', to: 'mon', dashed: true }, { from: 'cd', to: 'v2', dashed: true }, { from: 'cd', to: 'mon', dashed: true }],
            steps: [
              { title: 'Stable', text: 'All traffic goes to v1. The pipeline has built v2 and is about to release it.', flows: [{ from: 'u', to: 'lb' }, { from: 'lb', to: 'v1' }], badges: [{ node: 'lb', text: '100 / 0', tone: 'info' }] },
              { title: 'Deploy the canary', text: 'One v2 pod starts and the router sends it 5% of requests. 95% of users never touch the new code.', flows: [{ from: 'cd', to: 'v2', label: 'deploy' }, { from: 'lb', to: 'v1' }, { from: 'lb', to: 'v2', label: '5%' }], badges: [{ node: 'lb', text: '95 / 5', tone: 'info' }] },
              { title: 'Compare metrics', text: 'For 10 minutes the deploy tool compares canary and stable on the same SLIs: error rate, p99 latency, CPU.', flows: [{ from: 'v1', to: 'mon' }, { from: 'v2', to: 'mon' }, { from: 'cd', to: 'mon', label: 'query' }], badges: [{ node: 'v1', text: 'err 0.1%', tone: 'good' }, { node: 'v2', text: 'err 4%', tone: 'bad' }] },
              { title: 'Automatic rollback', text: 'The canary is 40× worse, so the tool sets its weight to 0 and deletes the pod. Only 5% of users for 10 minutes saw errors; nobody was paged.', down: ['v2'], flows: [{ from: 'lb', to: 'v1', color: 'green' }], badges: [{ node: 'lb', text: '100 / 0', tone: 'good' }, { node: 'cd', text: 'rolled back', tone: 'warn' }] },
              { title: 'The healthy path', text: 'Had the canary looked good, the tool would step 25% → 50% → 100% with checks between each step. Same mechanism, just promoted instead of reverted.', focus: ['cd', 'lb', 'mon'], badges: [{ node: 'cd', text: '5→25→50→100', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Feature flags** separate *deploy* (code is on servers) from *release* (users see it). You can deploy dark, turn a feature on for employees, then 1%, then everyone, and turn it off with a click if it misbehaves, which is the fastest rollback of all because nothing is redeployed.' },
        { type: 'p', text: '**Fast rollback** means undo is a button, not a project: keep the previous artifact ready, make deploys immutable and versioned, and make database migrations **backward compatible** (expand → migrate → contract) so the old code still works against the new schema. If rolling back requires a data fix, you do not really have rollback.' },
        { type: 'code', lang: 'bash', title: 'rollback should be one command', code: `
kubectl rollout undo deployment/checkout          # back to the previous ReplicaSet
argocd app rollback checkout 41                   # or pin the GitOps app to revision 41` },
        { type: 'callout', tone: 'key', text: 'Rule of thumb: if you are not sure a change is safe, ship it behind a flag or as a canary. If rollback takes more than 5 minutes, fix that before the next risky change.' },
      ],
    },
    {
      title: 'Observability in design',
      subtopics: ['Logging, metrics, tracing', 'Push vs pull metrics collection', 'Choosing a DB for metrics (TSDB)', 'ELK stack', 'Health checks', 'SLOs'],
      blocks: [
        { type: 'p', text: 'You cannot fix what you cannot see. **Observability** is designing the system so you can answer new questions about its behaviour from the outside. It rests on three signals. **Logs**: timestamped records of individual events (“payment 42 failed: card declined”), great for details. **Metrics**: numbers aggregated over time (requests/s, error %, p99 latency), cheap to store and perfect for dashboards and alerts. **Traces**: the path of one request across services, showing where time was spent.' },
        { type: 'code', lang: 'json', title: 'a structured log line that links to its trace', code: `
{"ts":"2026-12-12T10:31:02Z","level":"error","service":"checkout",
 "trace_id":"4bf92f3577b34da6","user_id":42,"msg":"payment failed","reason":"timeout","latency_ms":3001}` },
        { type: 'p', text: 'Metrics can be collected two ways. **Pull** (Prometheus): each service exposes a `/metrics` endpoint and the collector scrapes it every N seconds. The collector controls the load, and a failed scrape instantly tells you the target is down. **Push** (StatsD, Datadog agent, OpenTelemetry exporters): services send metrics to a collector. Better for short-lived jobs, serverless functions and clients behind firewalls that cannot be scraped.' },
        {
          type: 'iso',
          scene: {
            title: 'Pull vs push metrics into a time-series DB',
            nodes: [
              { id: 'a', kind: 'server', x: 0, y: 0.4, label: 'API pods', sub: '/metrics', desc: 'Long-running services. Each exposes counters and histograms in Prometheus text format on `/metrics`.' },
              { id: 'b', kind: 'cpu', x: 0, y: 3.2, label: 'Batch job', sub: 'runs 40 s', desc: 'A short-lived job. It may start and finish between two scrapes, so it cannot wait to be pulled.' },
              { id: 'pg', kind: 'gateway', x: 2.6, y: 3.2, label: 'Pushgateway', desc: 'Accepts pushed metrics and holds them so Prometheus can scrape them later.' },
              { id: 'prom', kind: 'db', x: 5, y: 1.8, label: 'Prometheus', sub: 'TSDB', color: 'orange', desc: 'Scrapes targets found via Kubernetes service discovery and stores samples in its time-series database.' },
              { id: 'graf', kind: 'monitor', x: 7.6, y: 1.8, label: 'Grafana', desc: 'Dashboards that query the TSDB with PromQL.' },
              { id: 'al', kind: 'box', x: 7.6, y: 4.4, label: 'Alertmanager', color: 'red', desc: 'Receives firing alerts from Prometheus rules, groups them and pages the on-call engineer.' },
            ],
            edges: [{ from: 'prom', to: 'a', dashed: true }, { from: 'b', to: 'pg' }, { from: 'prom', to: 'pg', dashed: true }, { from: 'prom', to: 'graf' }, { from: 'prom', to: 'al' }],
            steps: [
              { title: 'Pull: scrape every 15 s', text: 'Prometheus discovers pods from Kubernetes and fetches `/metrics` from each. Services just keep counters in memory.', flows: [{ from: 'prom', to: 'a', label: 'GET /metrics' }, { from: 'a', to: 'prom', label: 'http_requests_total…' }], focus: ['prom', 'a'] },
              { title: 'Push: for short-lived work', text: 'The batch job pushes its final numbers to the Pushgateway before exiting. Prometheus scrapes the gateway like any other target.', flows: [{ from: 'b', to: 'pg', label: 'push' }, { from: 'prom', to: 'pg', label: 'scrape' }], focus: ['b', 'pg', 'prom'] },
              { title: 'Stored as time series', text: 'Each sample is (metric name + labels, timestamp, value). The TSDB compresses consecutive samples to ~1–2 bytes each, so millions of series fit on one machine.', focus: ['prom'], badges: [{ node: 'prom', text: 'http_requests_total{code="500"}', tone: 'info' }] },
              { title: 'Pull bonus: liveness for free', text: 'A pod crashes. The next scrape fails, so `up{job="api"} = 0`, and an alert can fire. With push, silence looks the same as “nothing happened”.', down: ['a'], flows: [{ from: 'prom', to: 'a', label: 'scrape', color: 'red' }], badges: [{ node: 'prom', text: 'up = 0', tone: 'bad' }] },
              { title: 'Dashboards and SLO alerts', text: 'Grafana graphs the data; an alert rule watching the SLO error budget burn rate notifies on-call through Alertmanager.', flows: [{ from: 'prom', to: 'graf', label: 'PromQL' }, { from: 'prom', to: 'al', label: 'alert firing' }], badges: [{ node: 'al', text: 'page on-call', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Choosing a DB for metrics (TSDB)**: metrics are append-only, timestamped, queried by time range and aggregated, and old data matters less. Time-series databases are built for exactly that: columnar compression (delta-of-delta timestamps, XOR-encoded floats), downsampling and retention policies. Prometheus is the default for a cluster; Thanos, Cortex/Mimir or VictoriaMetrics add long-term, multi-cluster storage; InfluxDB and TimescaleDB (Postgres) are general TSDBs. Watch **cardinality**: every unique label combination is a new series, so never put user IDs or request IDs in metric labels.' },
        { type: 'p', text: 'The **ELK stack** is the classic log pipeline: **Elasticsearch** (search engine that indexes logs), **Logstash** (parses and enriches log lines; often replaced by lighter shippers like Beats or Fluent Bit) and **Kibana** (search UI and dashboards). Apps write structured JSON to stdout, a shipper forwards it, Elasticsearch indexes every field so you can search `user_id:42 AND level:error` across all services. Grafana Loki is a cheaper alternative that indexes only labels.' },
        {
          type: 'compare',
          items: [
            { title: 'Liveness check', points: ['“Is the process stuck?”', 'Fails → orchestrator **restarts** the container', 'Keep it trivial: no DB calls', 'A deep liveness check can restart-loop the whole fleet during a DB blip'] },
            { title: 'Readiness check', points: ['“Can I take traffic right now?”', 'Fails → removed from the load balancer, not restarted', 'Can check critical dependencies and warm-up', 'Used during startup, deploys and overload'] },
          ],
        },
        { type: 'p', text: '**Health checks** let load balancers and orchestrators route around broken instances automatically; the split above (liveness vs readiness) matters a lot in Kubernetes. **SLOs** turn reliability into a number you can manage. An **SLI** (indicator) is a measurement: % of requests that succeed in under 300 ms. An **SLO** (objective) is the target: 99.9% over 30 days. An **SLA** is the contract with customers, with penalties, and should be looser than the SLO. The gap between 100% and the SLO is the **error budget**: while budget remains, ship features; when it is burning fast, slow down and fix reliability.' },
        { type: 'code', lang: 'yaml', title: 'an SLO burn-rate alert (Prometheus rule)', code: `
- alert: CheckoutErrorBudgetBurn
  # 99.9% SLO -> 0.1% budget. Burning 14.4x faster than allowed = budget gone in ~2 days.
  expr: |
    sum(rate(http_requests_total{job="checkout",code=~"5.."}[1h]))
      / sum(rate(http_requests_total{job="checkout"}[1h])) > 14.4 * 0.001
  for: 5m
  labels: { severity: page }` },
        { type: 'callout', tone: 'sde', text: 'For every new service, ship four things with the first version: structured logs with a trace id, RED metrics (Rate, Errors, Duration) per endpoint, liveness + readiness probes, and one SLO with a burn-rate alert.' },
      ],
    },
  ],
  sde: [
    'In design docs, write the availability target and draw the request path; multiply the series parts to show where the SPOFs are and how redundancy removes them.',
    'Give every outbound call a timeout, bounded retries with backoff + jitter (only for idempotent operations), and a circuit breaker; reviewers should flag any client without them.',
    'Add idempotency keys to any endpoint that creates or charges something, and make queue consumers safe to run twice.',
    'Use a shared-Redis token bucket for per-user or per-tenant API limits; decide fail-open vs fail-closed explicitly and return `Retry-After`.',
    'Know your service’s RPO/RTO, confirm backups exist in another account/region, and time a restore at least once.',
    'Ship risky changes as canaries or behind feature flags, keep migrations backward compatible, and make rollback a single command.',
    'During on-call, start from the SLO dashboard (is the error budget burning?), then use traces to find the slow hop and logs to see why.',
    'Keep liveness probes shallow and readiness probes meaningful; a deep liveness check can turn a DB blip into a fleet-wide restart loop.',
  ],
  project: 'Design a distributed rate limiter used by 50 services with Redis.',
  tools: 'Resilience4j, Envoy, Redis',
};

export default chapter;
