import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'sre',
  track: 'devops',
  order: 14,
  title: 'SRE & reliability engineering',
  why: 'Turn reliability into an engineering discipline with numbers.',
  level: 'Advanced',
  duration: '3 weeks',
  tldr:
    'Site Reliability Engineering (SRE) is Google’s answer to “how reliable should we be, and how do we stay there?”. Instead of “never go down” (impossible and infinitely expensive), you pick a measurable target (an **SLO**, e.g. 99.9% of checkouts succeed), and whatever is left over (0.1%) is an **error budget** you are allowed to spend on shipping fast. Around that core sit practices for handling incidents calmly, learning from them without blame, designing systems that fail gracefully, recovering from disasters, breaking things on purpose (chaos engineering), and planning capacity before you need it.',
  analogy:
    'An error budget is like a monthly mobile data allowance. You do not try to use zero data; you use it for useful things. If you burn through it by the 10th, you stop streaming video (freeze risky releases) until next month. If you have lots left on the 28th, you can afford to experiment.',
  topics: [
    {
      title: 'SRE fundamentals',
      subtopics: ['SLI, SLO, SLA', 'Error budgets', 'Toil & toil reduction', "Availability 'nines' maths"],
      blocks: [
        { type: 'p', text: 'Three acronyms, three different jobs. An **SLI** (Service Level *Indicator*) is a measurement of user happiness, almost always a ratio of good events to total events: “% of HTTP requests that returned non-5xx in under 300 ms”. An **SLO** (Service Level *Objective*) is your internal target for that SLI over a window: “99.9% over 30 days”. An **SLA** (Service Level *Agreement*) is a contract with customers, with money attached if you miss it (“below 99.5% you get 10% credit”). SLAs are always looser than SLOs, so you notice and fix problems before they cost money.' },
        { type: 'code', lang: 'promql', title: 'an availability SLI in PromQL', code: `
# SLI = good requests / all requests, over 30 days
sum(rate(http_requests_total{app="checkout", status!~"5.."}[30d]))
  /
sum(rate(http_requests_total{app="checkout"}[30d]))
# SLO: this must stay >= 0.999` },
        { type: 'p', text: 'The **error budget** is `1 − SLO`. With a 99.9% SLO and 10 million requests a month, you may fail 10,000 of them. That budget turns reliability arguments into numbers: while there is budget left, the team ships features freely; when it is used up, the agreed **error budget policy** kicks in, typically a freeze on risky launches and a focus on reliability work until the budget recovers. **Burn rate** is how fast you are spending it: a burn rate of 1 uses exactly the whole budget in 30 days; a burn rate of 14 uses it in about 2 days and should page someone.' },
        {
          type: 'iso',
          scene: {
            title: 'A bad deploy burns the error budget',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2, label: 'Users', desc: 'Real traffic: about 10 million checkout requests per month.' },
              { id: 'svc', kind: 'server', x: 2.6, y: 2, label: 'checkout', sub: 'SLO 99.9%', color: 'blue', desc: 'The service whose SLI we measure: share of requests that succeed in under 300 ms.' },
              { id: 'slo', kind: 'monitor', x: 5.2, y: 0.2, label: 'SLO dashboard', sub: 'budget left', color: 'green', desc: 'Shows SLI, remaining error budget, and burn rate over 1 h / 6 h / 30 d windows (built with Sloth or Pyrra on Prometheus).' },
              { id: 'cd', kind: 'pipeline', x: 5.2, y: 3.8, label: 'CD pipeline', color: 'orange', desc: 'Ships new versions. The error budget policy can automatically block deploys when the budget is exhausted.' },
              { id: 'oc', kind: 'phone', x: 7.8, y: 2, label: 'On-call', color: 'slate', desc: 'Gets paged by a burn-rate alert, not by a raw CPU threshold.' },
            ],
            edges: [{ from: 'u', to: 'svc' }, { from: 'svc', to: 'slo', dashed: true }, { from: 'cd', to: 'svc' }, { from: 'slo', to: 'oc' }],
            steps: [
              { title: 'Healthy month', text: 'The SLI sits at 99.97%. Two weeks in, 80% of the monthly budget (≈ 43 minutes of full outage) is still unspent.', focus: ['u', 'svc', 'slo'], flows: [{ from: 'u', to: 'svc', label: 'requests' }, { from: 'svc', to: 'slo', label: 'SLI' }], badges: [{ node: 'slo', text: 'budget 80%', tone: 'good' }] },
              { title: 'Bad deploy', text: 'A new version fails 5% of checkouts. Against a 0.1% allowance that is a **burn rate of 50**: the whole month’s budget would be gone in ~14 hours.', focus: ['cd', 'svc'], flows: [{ from: 'cd', to: 'svc', label: 'v2.3', color: 'red' }], badges: [{ node: 'svc', text: '5% errors', tone: 'bad' }] },
              { title: 'Fast-burn alert', text: 'A multi-window alert (“burn rate > 14 over 1 h *and* over 5 min”) fires within minutes and pages the on-call. No CPU alert was needed.', focus: ['slo', 'oc'], flows: [{ from: 'slo', to: 'oc', label: 'PAGE', color: 'red' }], badges: [{ node: 'slo', text: 'burn ×50', tone: 'bad' }] },
              { title: 'Mitigate first', text: 'The on-call rolls back rather than debugging live. Errors stop; about 25% of the budget was spent in 20 minutes.', focus: ['oc', 'cd', 'svc'], flows: [{ from: 'cd', to: 'svc', label: 'rollback', color: 'green' }], badges: [{ node: 'slo', text: 'budget 55%', tone: 'warn' }, { node: 'svc', text: 'healthy', tone: 'good' }] },
              { title: 'Policy decides', text: 'Budget is still positive, so feature work continues, but the postmortem’s action items (a canary step) are prioritised. Had it hit 0%, the policy would freeze risky releases.', focus: ['slo', 'cd'], badges: [{ node: 'cd', text: 'deploys allowed', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Toil** is operational work that is manual, repetitive, automatable, reactive, and grows with the size of the service: restarting a stuck worker by hand every week, manually rotating certificates, copying data for each new customer. Some is unavoidable, but Google’s guideline is to keep it under **50%** of an SRE’s time, and spend the rest on engineering that removes it. Toil reduction is just good engineering: automate the runbook, make the system self-heal, fix the root cause so the task disappears.' },
        { type: 'h', text: 'Availability “nines” maths' },
        {
          type: 'table',
          head: ['Availability', 'Downtime / year', 'Downtime / 30 days', 'Feels like'],
          rows: [
            ['99% (“two nines”)', '3.65 days', '7.2 hours', 'Internal tools'],
            ['99.9% (“three nines”)', '8.76 hours', '43.2 minutes', 'Most SaaS products'],
            ['99.95%', '4.38 hours', '21.6 minutes', 'Serious B2B'],
            ['99.99% (“four nines”)', '52.6 minutes', '4.3 minutes', 'Payments, core infra: needs automation, humans are too slow'],
            ['99.999% (“five nines”)', '5.3 minutes', '26 seconds', 'Telecom; enormously expensive'],
          ],
        },
        { type: 'p', text: 'Two rules of thumb. **Dependencies in series multiply**: if your service needs three components each at 99.9%, the best you can do is `0.999³ ≈ 99.7%`. **Redundancy in parallel adds nines**: two independent replicas at 99% each give `1 − 0.01² = 99.99%`, as long as their failures really are independent (different hosts, zones, regions).' },
        { type: 'code', lang: 'python', title: 'nines maths in 5 lines', code: `
serial   = 0.999 * 0.999 * 0.999          # app -> DB -> cache, all needed: 0.997
parallel = 1 - (1 - 0.99) ** 2             # two independent replicas: 0.9999
budget_minutes = (1 - 0.999) * 30 * 24 * 60   # 43.2 minutes per 30 days
burn_rate = 0.05 / 0.001                   # 5% errors vs 0.1% allowed = 50x
hours_to_empty = 30 * 24 / burn_rate       # 14.4 hours` },
        { type: 'callout', tone: 'key', text: '100% is the wrong target. Users cannot tell 99.99% from 100% (their Wi-Fi is worse), and every extra nine costs roughly 10× more. Pick the SLO users actually need and spend the rest on velocity.' },
      ],
    },
    {
      title: 'Incident management',
      subtopics: ['On-call rotation', 'Severity levels', 'Incident commander role', 'PagerDuty / Opsgenie', 'Status pages'],
      blocks: [
        { type: 'p', text: 'An **incident** is any unplanned event that hurts users or risks doing so. Incident management is a set of agreed roles and steps so that, at 3 a.m., nobody has to invent a process: someone is reachable, everyone knows how serious it is, one person coordinates, and customers are told what is going on.' },
        { type: 'p', text: '**On-call rotation**: engineers take turns (usually a week) being the first responder for their services, with a **primary** and a **secondary** as backup. Healthy on-call means: few pages (a common target is ≤ 2 per shift), every page actionable, time off after a bad night, and a handoff meeting where the outgoing person reviews what fired and why. “You build it, you run it” means the developers who wrote the service are on its rotation.' },
        {
          type: 'table',
          head: ['Severity', 'Meaning', 'Example', 'Response'],
          rows: [
            ['**SEV1**', 'Critical: major user-facing outage or data loss', 'Checkout down for everyone', 'Page immediately, IC assigned, exec + status page updates'],
            ['**SEV2**', 'Major: significant degradation or one important feature down', 'Payments failing for one card network', 'Page, IC assigned, status page'],
            ['**SEV3**', 'Minor: limited impact, workaround exists', 'Slow search for one region', 'Handle in business hours'],
            ['**SEV4**', 'Cosmetic / internal', 'Admin dashboard graph broken', 'Ticket'],
          ],
        },
        { type: 'p', text: 'For anything SEV2 and up, someone becomes the **incident commander (IC)**. The IC does **not** debug: they coordinate. They set priorities (“mitigate first, root cause later”), assign people to roles (an *ops lead* who makes changes, a *comms lead* who updates stakeholders, a *scribe* who keeps the timeline), decide when to escalate, and declare the incident resolved. This avoids the classic failure where five senior engineers all debug the same thing and nobody tells customers anything.' },
        {
          type: 'iso',
          scene: {
            title: 'From alert to resolved',
            nodes: [
              { id: 'al', kind: 'monitor', x: 0, y: 1.4, label: 'Burn-rate alert', color: 'red', desc: 'An SLO alert for checkout fires in Alertmanager.' },
              { id: 'pd', kind: 'gateway', x: 2.6, y: 1.4, label: 'PagerDuty', sub: 'escalation policy', color: 'green', desc: 'Pages the primary on-call; if not acknowledged in 5 minutes, escalates to the secondary, then the manager.' },
              { id: 'oc', kind: 'user', x: 5.2, y: 0, label: 'Primary on-call', desc: 'First responder. Acknowledges, assesses impact, sets severity, and pulls in help.' },
              { id: 'ic', kind: 'user', x: 5.6, y: 3.2, label: 'Incident cmdr', desc: 'Coordinates the response: assigns roles, runs the incident channel, decides on mitigations and communication.' },
              { id: 'svc', kind: 'server', x: 8, y: 0, label: 'checkout', color: 'blue', desc: 'The broken service. The ops lead (here, the on-call) applies mitigations to it.' },
              { id: 'sp', kind: 'browser', x: 8, y: 2.8, label: 'Status page', sub: 'status.acme.com', color: 'teal', desc: 'Public page (Statuspage, Instatus) where customers read updates instead of flooding support.' },
              { id: 'pm', kind: 'doc', x: 2.6, y: 4.6, label: 'Postmortem', color: 'yellow', appear: 5, desc: 'Written within a few days: timeline, impact, contributing factors, action items. Blameless.' },
            ],
            edges: [{ from: 'al', to: 'pd' }, { from: 'pd', to: 'oc' }, { from: 'oc', to: 'ic' }, { from: 'oc', to: 'svc' }, { from: 'ic', to: 'sp' }, { from: 'ic', to: 'pm', dashed: true }],
            steps: [
              { title: 'Page', text: 'The alert reaches PagerDuty, which calls the primary on-call’s phone. They acknowledge within 2 minutes, which stops the escalation timer.', focus: ['al', 'pd', 'oc'], flows: [{ from: 'al', to: 'pd', label: 'trigger' }, { from: 'pd', to: 'oc', label: 'PAGE', color: 'red' }], badges: [{ node: 'oc', text: 'ACK', tone: 'good' }] },
              { title: 'Assess & declare', text: '30% of checkouts are failing: that is **SEV2**. The on-call declares an incident, which opens a Slack channel and a video bridge, and pulls in an incident commander.', focus: ['oc', 'ic'], flows: [{ from: 'oc', to: 'ic', label: 'declare SEV2' }], badges: [{ node: 'ic', text: 'SEV2', tone: 'bad' }] },
              { title: 'Communicate', text: 'The IC (or comms lead) posts “Investigating: some checkouts failing” on the status page within 15 minutes, and updates every 30 minutes.', focus: ['ic', 'sp'], flows: [{ from: 'ic', to: 'sp', label: 'Investigating' }], badges: [{ node: 'sp', text: 'degraded', tone: 'warn' }] },
              { title: 'Mitigate', text: 'The IC asks “what changed?”. A deploy 10 minutes ago. Decision: roll back now, investigate later. The on-call rolls back.', focus: ['ic', 'oc', 'svc'], flows: [{ from: 'oc', to: 'svc', label: 'rollback', color: 'green' }], badges: [{ node: 'svc', text: 'recovering', tone: 'warn' }] },
              { title: 'Resolve', text: 'Error rate is back to normal for 15 minutes. The IC declares resolved and the status page says so.', focus: ['ic', 'svc', 'sp'], flows: [{ from: 'ic', to: 'sp', label: 'Resolved' }], badges: [{ node: 'svc', text: 'healthy', tone: 'good' }, { node: 'sp', text: 'operational', tone: 'good' }] },
              { title: 'Learn', text: 'A blameless postmortem is scheduled, using the scribe’s timeline from the channel.', focus: ['ic', 'pm'], flows: [{ from: 'ic', to: 'pm', label: 'timeline' }] },
            ],
          },
        },
        { type: 'p', text: '**PagerDuty** and **Opsgenie** (Atlassian; being folded into Jira Service Management) are the tools that turn alerts into phone calls: they hold on-call **schedules**, **escalation policies** (who is paged next if nobody acknowledges), deduplicate alerts into incidents, and integrate with Slack and status pages. Alternatives include incident.io, Rootly, FireHydrant and Grafana OnCall.' },
        { type: 'p', text: '**Status pages** tell customers what is happening before they ask. Keep updates honest, plain and regular (“Investigating → Identified → Monitoring → Resolved”), and host the page on different infrastructure from your product, or it goes down with it.' },
        { type: 'callout', tone: 'tip', text: '**Mitigate before you diagnose.** Rolling back, failing over, or turning off a feature flag restores users in minutes; finding the root cause can wait for the postmortem.' },
      ],
    },
    {
      title: 'Postmortems',
      subtopics: ['Blameless culture', 'Root cause & 5 whys', 'Action items tracking'],
      blocks: [
        { type: 'p', text: 'A **postmortem** (or incident review) is a written analysis after an incident: what happened, the impact, the timeline, why it happened, and what will change. The goal is learning, so the system gets better and the same incident does not happen twice.' },
        { type: 'p', text: '**Blameless culture** means the review assumes everyone acted reasonably given what they knew at the time, and focuses on *how the system allowed the mistake*, not *who made it*. “Bob ran the wrong command” leads to Bob being careful; “the CLI let anyone delete the prod database without confirmation” leads to a fix that protects everyone. If people fear blame, they hide information and you stop learning.' },
        { type: 'p', text: '**Root cause & 5 whys**: keep asking “why?” until you reach something you can fix in the system. Real incidents usually have *several contributing factors*, not one root cause, so treat the 5 whys as a way to dig past the first, shallow answer rather than a hunt for one culprit.' },
        {
          type: 'list',
          ordered: true,
          items: [
            'Why did checkout fail? → The payments service ran out of DB connections.',
            'Why? → A new query held connections for 2 s instead of 20 ms.',
            'Why? → It was missing an index on `orders.customer_id`.',
            'Why did that reach prod? → Staging has 1,000 rows, so the slow query was invisible there.',
            'Why? → We have no load test or query-plan check against production-sized data. ← *fixable system gap*',
          ],
        },
        { type: 'code', lang: 'markdown', title: 'a minimal postmortem template', code: `
# Checkout errors, 2026-03-14 (SEV2, 38 min)
## Impact      30% of checkouts failed for 38 min; ~4,100 users; 25% of monthly error budget
## Timeline    14:02 deploy v2.3 · 14:06 burn-rate page · 14:09 SEV2 declared · 14:21 rollback · 14:40 resolved
## Contributing factors
- Missing index; staging data too small to show it
- Canary step skipped for "small" changes
## What went well   Alert fired in 4 min; rollback took 2 min
## Action items
| Action                                   | Owner  | Ticket   | Due    |
| Add index + query-plan check in CI       | @dana  | PAY-812  | Mar 21 |
| Make canary mandatory for payments       | @li    | PLAT-77  | Mar 28 |` },
        { type: 'p', text: '**Action items tracking**: a postmortem without completed follow-ups is just a story. Each action item gets an owner, a ticket and a due date, is prioritised like any other work (the error budget policy helps argue for it), and is reviewed in a regular meeting until closed. Track the completion rate: if action items routinely rot, the same incidents will recur.' },
      ],
    },
    {
      title: 'Resilience',
      subtopics: ['High availability', 'Redundancy & failover', 'Graceful degradation', 'Rate limiting & circuit breakers'],
      blocks: [
        { type: 'p', text: '**High availability (HA)** means the service keeps working when individual parts fail. You get it by removing **single points of failure**: run at least two of everything, spread across failure domains (hosts, availability zones), behind something that routes around the dead ones. **Redundancy** is having spare copies; **failover** is the act of switching to them, which can be automatic (a load balancer health check, a database replica promoted by Patroni or RDS Multi-AZ) or manual. Active-active setups serve from all copies all the time; active-passive keeps a standby that only takes over on failure.' },
        { type: 'p', text: '**Graceful degradation** means that when a non-critical part fails, you serve a slightly worse experience instead of an error page. If the recommendation service is down, show bestsellers from a cache. If search is overloaded, disable fuzzy matching. Decide in advance which features are critical (checkout) and which are optional (recommendations, reviews), and code the fallbacks.' },
        { type: 'p', text: '**Rate limiting** protects a service from being overwhelmed by any single client (or a retry storm): beyond N requests per second, reply `429 Too Many Requests`. **Circuit breakers** protect a service from a failing *dependency*: after enough failures, stop calling it for a while (“open” the circuit) and fail fast or use a fallback, instead of letting every request hang until timeout and exhaust your threads.' },
        {
          type: 'iso',
          scene: {
            title: 'Circuit breaker with a fallback',
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 2, label: 'product page', color: 'blue', desc: 'The service users call. It needs recommendations, but can live without them.' },
              { id: 'cb', kind: 'firewall', x: 2.6, y: 2, label: 'Circuit breaker', sub: 'closed/open', color: 'orange', desc: 'Wraps calls to the dependency. Tracks the failure rate and trips open when it crosses a threshold.' },
              { id: 'rec', kind: 'server', x: 5.2, y: 0.6, label: 'recs service', color: 'purple', desc: 'A non-critical dependency that is about to become slow.' },
              { id: 'fb', kind: 'cache', x: 5.2, y: 3.4, label: 'Fallback', sub: 'cached bestsellers', color: 'green', desc: 'A cheap, always-available alternative answer: yesterday’s bestsellers from a cache.' },
            ],
            edges: [{ from: 'app', to: 'cb' }, { from: 'cb', to: 'rec' }, { from: 'cb', to: 'fb', dashed: true }],
            steps: [
              { title: 'Closed: normal', text: 'Calls pass straight through to the recs service and return in 30 ms.', flows: [{ from: 'app', to: 'cb' }, { from: 'cb', to: 'rec', label: 'GET /recs' }], badges: [{ node: 'cb', text: 'CLOSED', tone: 'good' }] },
              { title: 'Dependency struggles', text: 'Recs starts timing out after 2 s. Without protection every product page would wait 2 s, and threads would pile up.', down: ['rec'], flows: [{ from: 'cb', to: 'rec', label: 'timeout', color: 'red' }], badges: [{ node: 'cb', text: '50% failing', tone: 'warn' }] },
              { title: 'Open: fail fast', text: 'The failure rate crosses the threshold, so the breaker opens. Calls no longer go to recs; they get the fallback instantly. Users see bestsellers instead of an error.', down: ['rec'], focus: ['app', 'cb', 'fb'], flows: [{ from: 'app', to: 'cb' }, { from: 'cb', to: 'fb', label: 'fallback', color: 'green' }], badges: [{ node: 'cb', text: 'OPEN', tone: 'bad' }] },
              { title: 'Half-open: probe', text: 'After 30 s the breaker lets a few trial requests through to see if recs has recovered.', focus: ['cb', 'rec'], flows: [{ from: 'cb', to: 'rec', label: 'trial' }], badges: [{ node: 'cb', text: 'HALF-OPEN', tone: 'info' }] },
              { title: 'Closed again', text: 'The trials succeed, so the breaker closes and normal traffic resumes. Recs recovered faster because it was not hammered while sick.', flows: [{ from: 'app', to: 'cb' }, { from: 'cb', to: 'rec', label: 'GET /recs', color: 'green' }], badges: [{ node: 'cb', text: 'CLOSED', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a circuit breaker with a fallback (pybreaker)', code: `
import pybreaker
breaker = pybreaker.CircuitBreaker(fail_max=5, reset_timeout=30)  # open after 5 fails, retry in 30 s

def recommendations(user_id):
    try:
        return breaker.call(recs_client.get, user_id, timeout=0.3)  # always set a timeout
    except (pybreaker.CircuitBreakerError, TimeoutError):
        return cache.get("bestsellers")                             # graceful degradation` },
        { type: 'callout', tone: 'warn', text: 'Retries without limits make outages worse: every client retrying 3× triples the load on a struggling service. Use timeouts, retries with exponential backoff + jitter, a retry budget, and circuit breakers together.' },
      ],
    },
    {
      title: 'Disaster recovery',
      subtopics: ['RPO & RTO', 'Backup strategies (3-2-1)', 'Velero for K8s', 'Multi-region DR', 'DR drills'],
      blocks: [
        { type: 'p', text: 'HA handles a server or a zone failing. **Disaster recovery (DR)** handles the big ones: a whole region down, a database deleted by mistake, ransomware. Two numbers define your DR goals. **RPO (Recovery Point Objective)**: how much data you can afford to lose, measured in time (“at most 5 minutes of writes”). **RTO (Recovery Time Objective)**: how long you can be down (“back within 1 hour”). Smaller numbers cost more: RPO of zero needs synchronous replication; RTO of minutes needs a warm standby and automation.' },
        {
          type: 'table',
          head: ['Strategy', 'RPO', 'RTO', 'Cost'],
          rows: [
            ['Backup & restore', 'Hours (last backup)', 'Hours–days', '$'],
            ['Pilot light (data replicated, minimal infra off)', 'Minutes', '10s of minutes', '$$'],
            ['Warm standby (scaled-down copy running)', 'Seconds–minutes', 'Minutes', '$$$'],
            ['Multi-region active-active', '≈ 0', '≈ 0 (automatic)', '$$$$'],
          ],
        },
        { type: 'p', text: '**Backup strategies (3-2-1)**: keep **3** copies of your data, on **2** different types of storage, with **1** copy off-site (another region or account). Modern additions: make one copy **immutable** (S3 Object Lock, so ransomware or a bad script cannot delete it), and **test restores** regularly; a backup you have never restored is a hope, not a backup.' },
        { type: 'p', text: '**Velero** backs up Kubernetes: it saves the cluster’s objects (Deployments, Services, ConfigMaps…) to object storage *and* snapshots the Persistent Volumes, so you can restore a namespace after a mistake or migrate workloads to a new cluster. It complements etcd snapshots, which only cover object definitions.' },
        { type: 'code', lang: 'bash', title: 'Velero: nightly backup, restore on demand', code: `
velero schedule create nightly --schedule="0 2 * * *" \\
  --include-namespaces shop --ttl 720h          # keep 30 days

velero backup get                                # list backups
velero restore create --from-backup nightly-20260314020000` },
        {
          type: 'iso',
          scene: {
            title: 'Multi-region failover',
            caption: 'Async replication means a small RPO; automation keeps the RTO short.',
            zones: [
              { id: 'ra', x: 4.2, y: -0.3, w: 4.2, d: 2.2, label: 'region eu-west-1 (primary)', color: 'blue' },
              { id: 'rb', x: 4.2, y: 4.9, w: 4.2, d: 2.2, label: 'region eu-central-1 (standby)', color: 'teal' },
            ],
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 3, label: 'Users', desc: 'Customers across Europe, resolving `api.acme.com` through DNS.' },
              { id: 'dns', kind: 'gateway', x: 2.4, y: 3, label: 'Global DNS', sub: 'health checks', color: 'orange', desc: 'Route 53 / Cloudflare with health checks: answers with the healthy region’s address.' },
              { id: 'appA', kind: 'server', x: 5, y: 0.8, label: 'App (A)', color: 'blue', desc: 'Primary region application servers serving all traffic.' },
              { id: 'dbA', kind: 'db', x: 7.6, y: 0.8, label: 'DB primary', color: 'blue', desc: 'Accepts writes and streams them asynchronously to the other region.' },
              { id: 'appB', kind: 'server', x: 5, y: 6, label: 'App (B)', sub: 'warm standby', color: 'teal', desc: 'A scaled-down copy kept running and deployed with the same version, ready to scale up.' },
              { id: 'dbB', kind: 'db', x: 7.6, y: 6, label: 'DB replica', color: 'teal', desc: 'Async read replica, a couple of seconds behind the primary.' },
              { id: 's3', kind: 'bucket', x: 9.8, y: 3.4, label: 'Backups', sub: 'other account', color: 'slate', appear: 4, desc: 'Immutable nightly snapshots in a separate account and region: the “1 off-site” in 3-2-1, for when replication faithfully copies a mistake.' },
            ],
            edges: [{ from: 'u', to: 'dns' }, { from: 'dns', to: 'appA' }, { from: 'dns', to: 'appB', dashed: true }, { from: 'appA', to: 'dbA' }, { from: 'appB', to: 'dbB' }, { from: 'dbA', to: 'dbB', dashed: true }, { from: 'dbA', to: 's3', dashed: true }, { from: 'dbB', to: 's3', dashed: true }],
            steps: [
              { title: 'Normal operation', text: 'All traffic goes to region A. Writes replicate asynchronously to region B’s replica, about 2 seconds behind.', focus: ['u', 'dns', 'appA', 'dbA', 'dbB'], flows: [{ from: 'u', to: 'dns' }, { from: 'dns', to: 'appA' }, { from: 'appA', to: 'dbA', label: 'write' }, { from: 'dbA', to: 'dbB', label: 'replicate', speed: 2.4 }], badges: [{ node: 'dbB', text: 'lag 2s', tone: 'info' }] },
              { title: 'Region outage', text: 'Region A loses power / networking. Every request fails.', down: ['appA', 'dbA'], flows: [{ from: 'u', to: 'dns' }, { from: 'dns', to: 'appA', color: 'red' }], badges: [{ node: 'dns', text: 'checks failing', tone: 'bad' }] },
              { title: 'Promote & scale', text: 'The runbook (ideally automated) promotes the replica to primary and scales up region B’s app tier. The last ~2 s of writes never arrived: that is the **RPO** in practice.', down: ['appA', 'dbA'], focus: ['appB', 'dbB'], flows: [{ from: 'appB', to: 'dbB', label: 'promote', color: 'green' }], badges: [{ node: 'dbB', text: 'PRIMARY', tone: 'good' }, { node: 'appB', text: 'scale ×5', tone: 'info' }] },
              { title: 'DNS fails over', text: 'Health checks mark A unhealthy, DNS answers with region B. Users are back after ~6 minutes total: that is the achieved **RTO**.', down: ['appA', 'dbA'], focus: ['u', 'dns', 'appB', 'dbB'], flows: [{ from: 'u', to: 'dns' }, { from: 'dns', to: 'appB', color: 'green' }, { from: 'appB', to: 'dbB' }], badges: [{ node: 'dns', text: 'RTO 6 min', tone: 'good' }] },
              { title: 'Backups for the other disasters', text: 'Replication copies mistakes too: a `DROP TABLE` hits both regions in 2 s. Immutable backups in another account let you restore to before the mistake.', focus: ['dbB', 's3'], down: ['appA', 'dbA'], flows: [{ from: 'dbB', to: 's3', label: 'nightly snapshot' }], badges: [{ node: 's3', text: 'object lock', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Multi-region DR** ranges from “backups copied to another region” to full active-active across regions. The hard parts are not servers but **data** (replication lag, conflicting writes), **dependencies** (is your auth provider, secret store, CI, and container registry also available in region B?) and **automation** (a 40-step manual runbook will not hit a 15-minute RTO at 3 a.m.).' },
        { type: 'p', text: '**DR drills**: regularly practise the disaster. Restore last night’s backup into a scratch environment and verify the data; fail over a non-critical service to the other region during business hours; time it and compare with your RTO/RPO. Every drill finds something (an expired credential, a hard-coded region, a missing IAM permission) that would have hurt during the real thing.' },
        { type: 'callout', tone: 'key', text: 'Replication protects you from **hardware** disasters; only **backups** protect you from **software and human** disasters, because replication faithfully copies the mistake.' },
      ],
    },
    {
      title: 'Chaos engineering',
      subtopics: ['Principles', 'LitmusChaos', 'Chaos Mesh', 'Gremlin / AWS FIS', 'Game days'],
      blocks: [
        { type: 'p', text: 'Chaos engineering is **experimenting on a system to build confidence that it can withstand turbulent conditions in production**. Instead of waiting for a node to die at 3 a.m., you kill one at 2 p.m. while everyone is watching. The **principles** (from Netflix, who built Chaos Monkey): define **steady state** as a measurable output (orders per minute, SLI); form a **hypothesis** that steady state will continue when something fails; inject **realistic failures** (instance death, latency, DNS errors, a zone outage); start with a **small blast radius** and have an abort button; and run experiments **continuously** and ideally in production, where the real behaviour is.' },
        {
          type: 'iso',
          scene: {
            title: 'A chaos experiment: does checkout survive slow payments?',
            nodes: [
              { id: 'cm', kind: 'tool', x: -0.4, y: 0.8, label: 'Chaos Mesh', sub: 'NetworkChaos', color: 'red', desc: 'Injects faults into Kubernetes Pods: here, +800 ms network latency on the payments Pods.' },
              { id: 'load', kind: 'user', x: 0, y: 3.4, label: 'Traffic (k6)', desc: 'Steady synthetic load (or real traffic in prod) so steady state can be measured.' },
              { id: 'co', kind: 'server', x: 2.8, y: 1.9, label: 'checkout', color: 'blue', desc: 'The service under test. Hypothesis: with a 500 ms timeout and a “pay later” fallback, checkout success stays above 99%.' },
              { id: 'pay', kind: 'server', x: 5.6, y: 0.4, label: 'payments', color: 'purple', desc: 'The dependency we make slow on purpose.' },
              { id: 'mon', kind: 'monitor', x: 5.6, y: 3.4, label: 'SLO dashboard', color: 'green', desc: 'Measures the steady-state metric during the experiment. Crossing the abort threshold stops the experiment automatically.' },
            ],
            edges: [{ from: 'load', to: 'co' }, { from: 'co', to: 'pay' }, { from: 'cm', to: 'pay', dashed: true }, { from: 'co', to: 'mon', dashed: true }],
            steps: [
              { title: 'Steady state', text: 'Under normal load, checkout success is 99.95% and p99 is 350 ms. Hypothesis: adding 800 ms to payments will not drop success below 99%.', focus: ['load', 'co', 'pay', 'mon'], flows: [{ from: 'load', to: 'co' }, { from: 'co', to: 'pay' }], badges: [{ node: 'mon', text: '99.95%', tone: 'good' }] },
              { title: 'Inject the fault', text: 'Chaos Mesh adds 800 ms latency to 1 of 3 payments Pods only (small blast radius), with an automatic stop after 10 minutes.', focus: ['cm', 'pay'], flows: [{ from: 'cm', to: 'pay', label: '+800ms', color: 'red' }], badges: [{ node: 'pay', text: 'slow', tone: 'warn' }] },
              { title: 'Surprise', text: 'Checkout has no timeout on this call. Its worker pool fills with waiting requests and success drops to 96%. The hypothesis is **disproved**: a real weakness found safely.', focus: ['co', 'pay', 'mon'], flows: [{ from: 'co', to: 'pay', label: 'waiting…', color: 'red' }], badges: [{ node: 'mon', text: '96% ✗', tone: 'bad' }, { node: 'co', text: 'pool full', tone: 'bad' }] },
              { title: 'Abort', text: 'The SLI crossed the abort threshold (98%), so the experiment stops and latency is removed. Users barely noticed; it lasted 90 seconds on a third of traffic.', focus: ['cm', 'mon'], flows: [{ from: 'mon', to: 'cm', label: 'abort', color: 'orange' }], badges: [{ node: 'mon', text: '99.9% again', tone: 'good' }] },
              { title: 'Fix & re-run', text: 'The team adds a 500 ms timeout and a fallback, then re-runs the same experiment in CI every week. Now steady state holds.', focus: ['co', 'pay', 'mon'], flows: [{ from: 'co', to: 'pay', label: 'timeout 500ms' }], badges: [{ node: 'mon', text: '99.7% ✓', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**LitmusChaos** (CNCF) is a Kubernetes-native chaos framework: experiments are CRDs (`ChaosEngine`, `ChaosExperiment`) from a public hub (pod-delete, node-drain, network loss, CPU hog), with “probes” that check steady state and a UI to build workflows. **Chaos Mesh** (CNCF) is similar, with a strong set of fault types (PodChaos, NetworkChaos, IOChaos, TimeChaos, StressChaos) and a dashboard.' },
        { type: 'code', lang: 'yaml', title: 'Chaos Mesh: add latency to one payments Pod', code: `
apiVersion: chaos-mesh.org/v1alpha1
kind: NetworkChaos
metadata: { name: slow-payments, namespace: shop }
spec:
  action: delay
  mode: one                                  # blast radius: a single Pod
  selector: { labelSelectors: { app: payments } }
  delay: { latency: "800ms", jitter: "100ms" }
  duration: "10m"                            # auto-stop` },
        { type: 'p', text: '**Gremlin** is a commercial “chaos as a service” platform with a polished UI, safety controls and a library of attacks across hosts, containers and Kubernetes. **AWS FIS** (Fault Injection Service) runs managed experiments against AWS resources: stop EC2 instances, throttle API calls, fail over RDS, or simulate an AZ power interruption, with CloudWatch alarms as stop conditions.' },
        { type: 'p', text: '**Game days** are scheduled team exercises where you run chaos experiments (or simulate a whole incident) on purpose, with everyone in the room: one person breaks things, the on-call responds using the real alerts, dashboards and runbooks. They test the *people and process* as much as the software: do the alerts fire, are the runbooks right, does everyone know how to fail over?' },
        { type: 'callout', tone: 'tip', text: 'Start in staging with the boring experiment: delete one Pod of each service and watch. If that causes errors, you already have a week of reliability work before you need anything fancier.' },
      ],
    },
    {
      title: 'Capacity planning & performance',
      subtopics: ['Load / stress / soak testing', 'Capacity forecasting', 'Performance tuning'],
      blocks: [
        { type: 'p', text: 'Performance testing answers “how much can we handle, and what breaks first?” before real users find out. **Load testing** applies the traffic you expect (say, Black Friday peak) and checks you meet your SLOs. **Stress testing** keeps increasing load beyond that until something fails, to find the breaking point and see *how* it breaks (gracefully with 429s, or by falling over). **Soak testing** runs a normal load for many hours to find slow problems: memory leaks, connection leaks, disks filling up, degrading GC.' },
        { type: 'code', lang: 'javascript', title: 'k6 load test with SLO thresholds', code: `
import http from "k6/http";
import { check } from "k6";

export const options = {
  stages: [
    { duration: "2m", target: 200 },   // ramp to 200 virtual users
    { duration: "10m", target: 200 },  // hold (load test); make it 8h for a soak test
    { duration: "2m", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.001"],    // SLO: 99.9% success
    http_req_duration: ["p(99)<400"],   // SLO: p99 < 400 ms -> test fails otherwise
  },
};

export default function () {
  const res = http.get("https://staging.acme.dev/api/products");
  check(res, { "status 200": (r) => r.status === 200 });
}` },
        { type: 'p', text: '**Capacity forecasting** means predicting when you will run out of something (CPU, DB connections, disk, a cloud quota, money) based on growth trends and known events, so you can act months ahead. A simple recipe: measure how much of a resource one unit of business traffic uses (e.g. one DB core per 400 checkouts/second, from a load test), project traffic growth from the last 6–12 months plus planned launches and seasonal peaks, and keep headroom (often 30–50%) for spikes and for losing a zone.' },
        { type: 'code', lang: 'python', title: 'back-of-the-envelope capacity forecast', code: `
import math
peak_rps_now    = 1_200
growth_per_month = 0.08                    # 8% month-over-month
rps_per_pod     = 150                      # measured in a load test at SLO
headroom        = 1.5                      # survive a zone loss + spikes

for month in (3, 6, 12):
    peak = peak_rps_now * (1 + growth_per_month) ** month
    pods = math.ceil(peak / rps_per_pod * headroom)
    print(month, round(peak), pods)        # 3 -> 1512 rps, 16 pods ... 12 -> 3022 rps, 31 pods` },
        { type: 'p', text: '**Performance tuning** follows the scientific method: measure, find the bottleneck, change *one* thing, measure again. Use profiles and traces to find where time actually goes (it is rarely where you guess). Common wins, roughly in order of payoff: fix N+1 queries and add missing indexes, cache hot reads, cut payload sizes, reuse connections (pools, keep-alive), right-size resource requests and connection pool sizes, and only then tune runtime knobs like GC settings or thread counts.' },
        { type: 'callout', tone: 'sde', text: 'Before a big launch, run a load test against staging with production-like data volume, set thresholds to your SLOs, and attach the results (max RPS per Pod, first bottleneck) to the launch design doc.' },
      ],
    },
  ],
  sde: [
    'Define SLIs and SLOs for the services you own (success rate + latency on the key user journeys), and use the error budget to argue for or against risky launches with numbers instead of opinions.',
    'Join your team’s on-call rotation prepared: know the dashboards, the runbooks, how to roll back and fail over, and how to declare an incident and hand off to an incident commander.',
    'When paged: acknowledge, assess impact, **mitigate first** (rollback, feature flag, failover), communicate, and only then hunt for root cause.',
    'Write and contribute to blameless postmortems; turn “someone made a mistake” into a system fix, and make sure your action items actually ship.',
    'Build resilience into code: timeouts on every network call, retries with backoff and jitter, circuit breakers, and graceful fallbacks for non-critical dependencies.',
    'Know your service’s RPO/RTO, confirm its data is in backups you have actually restored, and avoid hard-coding regions or single-zone resources.',
    'Load-test before launches and add a simple chaos experiment (kill a Pod, slow a dependency) to staging to find weaknesses before users do.',
  ],
  project: 'Define SLOs for your app, build an error-budget dashboard, run a chaos experiment and write a postmortem.',
  tools: 'Sloth / Pyrra, LitmusChaos, k6, PagerDuty',
};

export default chapter;
