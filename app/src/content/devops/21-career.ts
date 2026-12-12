import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'career',
  track: 'devops',
  order: 21,
  title: 'Career, soft skills & portfolio',
  why: "Tools change; communication and ownership don't.",
  level: 'All levels',
  duration: 'Ongoing',
  tldr:
    'The tools in this roadmap will keep changing; the skills that make you trusted won’t. They are: **writing things down** so others can run your systems (READMEs, runbooks, ADRs, diagrams), **working well with other teams** (design docs, calm incident communication), **showing your work** (projects, notes, a homelab) and **explaining your thinking** under pressure in interviews. This chapter turns those “soft” skills into concrete habits.',
  analogy:
    'A great mechanic who leaves no notes is a single point of failure. A good mechanic who labels every part, writes down why they chose each fix and keeps the customer informed gets the next job, the promotion and the hard problems.',
  topics: [
    {
      title: 'Documentation',
      subtopics: ['READMEs', 'Runbooks', 'Architecture Decision Records (ADRs)', 'Diagrams (C4 model)'],
      blocks: [
        { type: 'p', text: 'Documentation is how a system survives the people who built it. Write for a tired engineer at 3 a.m. who has never seen your service: short sections, commands they can copy, and links instead of essays. Keep docs **next to the code** (in the repo) so they are reviewed and updated in the same pull request as the change.' },
        { type: 'p', text: '**READMEs** are a repository’s front door. In under a minute, a reader should know what this is, how to run it locally, how to test and deploy it, where it runs, who owns it and where to get help. A README that answers “how do I run this?” with one copy-paste command saves every new teammate an afternoon.' },
        { type: 'code', lang: 'markdown', title: 'a README skeleton that works', code: `
# payments-api
Charges cards and issues refunds for the web and mobile checkout. Owner: #team-payments

## Run locally
    make dev        # starts API + Postgres in Docker on :8080

## Test & deploy
    make test       # unit + integration
Merges to main deploy to staging automatically; prod via Argo CD after approval.

## Operate
Dashboards: grafana/d/payments · Runbook: docs/runbook.md · On-call: PagerDuty "payments"` },
        { type: 'p', text: '**Runbooks** are step-by-step instructions for a specific operational situation: “disk almost full on Kafka broker”, “payments error rate alert fired”, “rotate the database password”. A good runbook names the alert it belongs to, says how to confirm the problem, lists exact commands to mitigate, says when to escalate and to whom, and how to verify recovery. Link each alert directly to its runbook so the on-call engineer lands on it in one click; recurring runbooks are prime candidates for automation.' },
        { type: 'code', lang: 'markdown', title: 'runbook: one alert, one page', code: `
## Alert: PaymentsHighErrorRate (5xx > 2% for 5 min)
**Impact:** customers cannot pay. Severity SEV2 if > 10 min.
1. Confirm: Grafana "payments / errors by route". Is it one route or all?
2. Recent deploy? \`argocd app history payments\` -> roll back: \`argocd app rollback payments <id>\`
3. Provider down? Check status.stripe.com; if yes, enable flag \`payments.queue_mode\`.
4. Still failing after 15 min -> page #team-payments secondary + incident lead.
**Verify:** error rate < 0.5% for 10 min, then post an update in the incident channel.` },
        { type: 'p', text: '**Architecture Decision Records (ADRs)** are short documents (one page) that record a significant technical decision: the **context** (what problem, what constraints), the **options** considered, the **decision**, and its **consequences** (what gets easier, what gets harder). They are numbered, stored in the repo (`docs/adr/0012-use-kafka.md`), and never edited after acceptance; if the decision changes, a new ADR *supersedes* the old one. A year later, nobody has to guess “why on earth did we do this?”.' },
        {
          type: 'iso',
          scene: {
            title: 'The life of an ADR',
            caption: 'Decisions become a searchable, append-only history in the repo.',
            zones: [{ id: 'repo', x: 4.2, y: 3.2, w: 5, d: 2.2, label: 'repo: docs/adr/', color: 'slate' }],
            nodes: [
              { id: 'eng', kind: 'user', x: 0, y: 2.4, label: 'Engineer', desc: 'Needs to choose how services will exchange order events.' },
              { id: 'adr', kind: 'doc', x: 2.6, y: 2.4, label: 'ADR-0012', sub: 'use Kafka', color: 'blue', desc: 'Context, options (Kafka, RabbitMQ, SQS), decision and consequences on one page. Status starts as Proposed.' },
              { id: 'rev', kind: 'user', x: 5.2, y: 0.4, label: 'Reviewers', sub: 'team + SRE + sec', desc: 'People affected by the decision comment on the pull request, just like code review.' },
              { id: 'log', kind: 'code', x: 5.4, y: 4.2, label: 'ADR log', sub: '0001 … 0012', desc: 'The folder of numbered, accepted ADRs. Append-only: history is never rewritten.' },
              { id: 'adr2', kind: 'doc', x: 8.2, y: 4.2, label: 'ADR-0019', sub: 'supersedes 0012', color: 'purple', appear: 4, desc: 'A later decision (e.g. move to a managed service). It links back to 0012, which gets status Superseded.' },
              { id: 'new', kind: 'user', x: 8.4, y: 1.2, label: 'New joiner', appear: 3, desc: 'Someone joining a year later who wonders why the system looks the way it does.' },
            ],
            edges: [{ from: 'eng', to: 'adr' }, { from: 'adr', to: 'rev' }, { from: 'adr', to: 'log' }, { from: 'log', to: 'adr2' }, { from: 'new', to: 'log', dashed: true }],
            steps: [
              { title: 'Write it down', text: 'Before building, the engineer writes a one-page ADR: the problem, three options with trade-offs, the proposed choice and its consequences.', focus: ['eng', 'adr'], flows: [{ from: 'eng', to: 'adr', label: 'draft' }], badges: [{ node: 'adr', text: 'Proposed', tone: 'info' }] },
              { title: 'Review as a PR', text: 'The ADR is opened as a pull request. SRE asks about operational cost, security about encryption. The doc improves before any code exists.', focus: ['adr', 'rev'], flows: [{ from: 'adr', to: 'rev', label: 'PR' }, { from: 'rev', to: 'adr', label: 'comments' }] },
              { title: 'Accepted and merged', text: 'Once agreed, the status becomes Accepted and it is merged into the ADR log. It is not edited again.', focus: ['adr', 'log'], flows: [{ from: 'adr', to: 'log', label: 'merge' }], badges: [{ node: 'adr', text: 'Accepted', tone: 'good' }] },
              { title: '“Why Kafka?”', text: 'A year later a new joiner asks why. Instead of tribal memory, they read ADR-0012 in five minutes, including the downsides the team accepted.', focus: ['new', 'log'], flows: [{ from: 'new', to: 'log', label: 'read' }] },
              { title: 'Context changes', text: 'The team shrinks and running Kafka is too costly. ADR-0019 records the move to a managed service and marks 0012 as Superseded, keeping the history intact.', focus: ['log', 'adr2'], flows: [{ from: 'log', to: 'adr2', label: 'supersede' }], badges: [{ node: 'adr', text: 'Superseded', tone: 'warn' }, { node: 'adr2', text: 'Accepted', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Diagrams (C4 model).** Most architecture diagrams fail because they mix zoom levels: users, AWS regions and Java classes on one canvas. The **C4 model** (Simon Brown) uses four levels, like zooming a map: **Context** (your system as one box, with its users and external systems), **Containers** (the deployable pieces: web app, API, database, queue), **Components** (the major parts inside one container), and **Code** (rarely drawn). Most teams only need levels 1 and 2. Keep diagrams as code (Mermaid, Structurizr, PlantUML) so they live in Git and get reviewed.' },
        { type: 'code', lang: 'mermaid', title: 'a C4 container diagram as code', code: `
C4Container
  Person(user, "Shopper")
  System_Boundary(shop, "Shop") {
    Container(web, "Web app", "Next.js")
    Container(api, "Orders API", "Go")
    ContainerDb(db, "Orders DB", "PostgreSQL")
  }
  System_Ext(stripe, "Stripe", "Card payments")
  Rel(user, web, "Uses", "HTTPS")
  Rel(web, api, "Calls", "JSON/HTTPS")
  Rel(api, db, "Reads/writes")
  Rel(api, stripe, "Charges cards")` },
        { type: 'callout', tone: 'tip', text: 'Every diagram needs a title, a legend (or labelled arrows saying *what* flows, e.g. “HTTPS JSON”, “Kafka events”), and a single zoom level. If you need to explain the diagram in a meeting, add those words to it.' },
      ],
    },
    {
      title: 'Collaboration',
      subtopics: ['Working with dev, QA, security teams', 'Writing design docs', 'Incident communication'],
      blocks: [
        { type: 'p', text: '**Working with dev, QA, security teams.** DevOps is a bridge role, so most of your impact comes through other people. With **developers**: make the right thing easy (templates, paved roads) instead of policing, and pair with them on pipelines and on-call. With **QA**: help them get fast, reliable test environments and put their tests into CI as gates. With **security**: bring them in early (threat model in the design doc), turn their requirements into automated checks, and agree on how exceptions are handled. In all cases: shared goals (SLOs, DORA metrics), shared channels, and assuming good intent.' },
        { type: 'p', text: '**Writing design docs.** A design doc is how you get feedback while changes are still cheap. A good one is 2–6 pages and covers: **context and problem**, **goals and non-goals**, the **proposed design** (with a diagram), **alternatives considered** and why rejected, **operational concerns** (rollout, rollback, monitoring, cost, security, failure modes) and **open questions**. Share it early as a draft, name the reviewers you need, and set a decision date.' },
        {
          type: 'table',
          head: ['Section', 'Question it answers', 'Common mistake'],
          rows: [
            ['Context & problem', 'Why now? What hurts?', 'Jumping straight to the solution'],
            ['Goals / non-goals', 'What is in and out of scope?', 'No non-goals, so scope creeps in review'],
            ['Design', 'How will it work, end to end?', 'Only the happy path'],
            ['Alternatives', 'What else did we consider?', 'Straw men nobody would pick'],
            ['Operations', 'How do we roll out, observe, roll back, pay for it?', 'Left out entirely'],
            ['Open questions', 'What do we still need to decide?', 'Pretending there are none'],
          ],
        },
        { type: 'p', text: '**Incident communication.** During an outage, silence is worse than bad news. Clear roles stop chaos: an **incident commander** (coordinates, decides, does not debug), an **operations lead** (drives the technical fix), and a **communications lead** (keeps stakeholders and customers informed). Updates follow a fixed shape: current **impact**, what we **know**, what we are **doing**, and **when the next update** is, even if it is “no change”.' },
        {
          type: 'iso',
          scene: {
            title: 'Communicating through an incident',
            caption: 'Roles, a dedicated channel and a steady rhythm of updates.',
            nodes: [
              { id: 'al', kind: 'monitor', x: 0, y: 2.4, label: 'Alert', sub: 'checkout 5xx 12%', color: 'red', desc: 'An SLO burn-rate alert pages the on-call engineer.' },
              { id: 'ic', kind: 'user', x: 2.6, y: 2.4, label: 'Incident lead', sub: 'commander', color: 'orange', desc: 'Declares the incident, sets severity, assigns roles and makes decisions. Does not debug.' },
              { id: 'ops', kind: 'user', x: 5.2, y: 0.4, label: 'Responders', sub: 'ops lead + SMEs', desc: 'Engineers investigating and mitigating, posting findings in the channel.' },
              { id: 'ch', kind: 'doc', x: 5.2, y: 4.4, label: '#inc-0812', sub: 'incident channel', desc: 'One dedicated channel: timeline, decisions and findings in one place (also the raw material for the post-mortem).' },
              { id: 'sp', kind: 'browser', x: 8.2, y: 0.8, label: 'Status page', desc: 'Public, customer-facing updates written in plain language.' },
              { id: 'st', kind: 'user', x: 8.2, y: 3.6, label: 'Stakeholders', sub: 'support · execs', desc: 'Support, account managers and leadership who need to know impact and timing, not stack traces.' },
              { id: 'pm', kind: 'doc', x: 8.4, y: 6.4, label: 'Post-mortem', sub: 'blameless', appear: 5, desc: 'Written after recovery: timeline, impact, root causes, what went well, action items with owners.' },
            ],
            edges: [{ from: 'al', to: 'ic' }, { from: 'ic', to: 'ops' }, { from: 'ic', to: 'ch' }, { from: 'ch', to: 'sp' }, { from: 'ch', to: 'st' }, { from: 'ch', to: 'pm' }],
            steps: [
              { title: 'Declare', text: 'The alert pages on-call, who declares a SEV2 and takes the incident lead role. Declaring early is cheap; declaring late is expensive.', focus: ['al', 'ic'], flows: [{ from: 'al', to: 'ic', label: 'page' }], badges: [{ node: 'ic', text: 'SEV2', tone: 'bad' }] },
              { title: 'Roles and a channel', text: 'The lead opens `#inc-0812`, pulls in responders and names an ops lead and a comms lead. All discussion happens in one place.', focus: ['ic', 'ops', 'ch'], flows: [{ from: 'ic', to: 'ops', label: 'assign roles' }, { from: 'ic', to: 'ch', label: 'open channel' }] },
              { title: 'First update in 15 min', text: '“Investigating: some customers can’t complete checkout. Next update 10:45.” No speculation about causes, no blame.', focus: ['ch', 'sp', 'st'], flows: [{ from: 'ch', to: 'sp', label: 'Investigating' }, { from: 'ch', to: 'st', label: 'impact + ETA' }] },
              { title: 'Steady rhythm', text: 'Responders post findings in the channel; the comms lead sends updates every 30 minutes, even when the update is “still working, no change”.', focus: ['ops', 'ch', 'st'], flows: [{ from: 'ops', to: 'ch', label: 'findings' }, { from: 'ch', to: 'st', label: 'update #3' }], badges: [{ node: 'st', text: 'informed', tone: 'good' }] },
              { title: 'Mitigated, then resolved', text: 'A rollback fixes it. Status goes to Monitoring, then Resolved, with the start and end time of customer impact.', focus: ['ch', 'sp', 'al'], flows: [{ from: 'ch', to: 'sp', label: 'Resolved', color: 'green' }], badges: [{ node: 'al', text: '5xx 0.2%', tone: 'good' }] },
              { title: 'Blameless post-mortem', text: 'Within a few days, the team writes a post-mortem from the channel timeline: what happened, why, what helped, and owned action items. Systems are fixed, people are not blamed.', focus: ['ch', 'pm'], flows: [{ from: 'ch', to: 'pm', label: 'timeline' }] },
            ],
          },
        },
        { type: 'code', lang: 'text', title: 'an incident update template', code: `
[10:45 UTC] UPDATE #2 · SEV2 · Checkout errors
Impact:   ~12% of checkout attempts fail on web and mobile since 10:21.
Known:    Started after the 10:18 payments-api deploy.
Doing:    Rolling back payments-api; ETA 10 min.
Next update: 11:15 UTC or sooner if status changes.` },
        { type: 'callout', tone: 'key', text: 'In incidents, **predictability beats brilliance**: people can wait calmly for a fix if they know when the next update is coming.' },
      ],
    },
    {
      title: 'Portfolio',
      subtopics: ['GitHub projects with READMEs', 'Blog / notes (like this repo)', 'Homelab'],
      blocks: [
        { type: 'p', text: 'Infrastructure work is mostly invisible when it goes well, so a portfolio makes it visible. It is evidence for interviews, a record for your own promotion case, and the best way to really learn: building and explaining something forces you to understand it.' },
        { type: 'p', text: '**GitHub projects with READMEs.** Two or three finished, well-documented projects beat twenty half-done repos. Pick ones that show the full path: code → container → CI → IaC → Kubernetes → monitoring, for example the projects at the end of each chapter of this roadmap. The README is the product: a short problem statement, an architecture diagram, how to run it in one command, design decisions (a few ADRs), and what you would do next. Reviewers often read only the README.' },
        { type: 'p', text: '**Blog / notes (like this repo).** Writing about what you learn (“how I debugged a DNS timeout in Kubernetes”, “PITR with pgBackRest, step by step”) deepens your understanding, helps others and shows you can communicate, which is half the job. Notes don’t need to be original or long; a clear explanation of a real problem you solved is valuable. This site itself is an example.' },
        { type: 'p', text: '**Homelab.** A homelab is your own small infrastructure to break and fix safely: a few mini PCs or a Raspberry Pi cluster, or just VMs on a laptop or a cheap cloud account. Run k3s, set up GitOps with Argo CD, Prometheus and Grafana, a self-hosted Git server, backups you restore. It gives you hands-on stories for interviews (“when my etcd lost quorum…”) that tutorials can’t.' },
        { type: 'code', lang: 'bash', title: 'a weekend homelab starter', code: `
# a 3-node k3s cluster on VMs or mini PCs
curl -sfL https://get.k3s.io | sh -                                   # on node 1 (server)
cat /var/lib/rancher/k3s/server/node-token                            # join token
curl -sfL https://get.k3s.io | K3S_URL=https://node1:6443 K3S_TOKEN=<token> sh -   # nodes 2-3

# then: Argo CD for GitOps, kube-prometheus-stack for monitoring, Velero for backups
kubectl create ns argocd && kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml` },
        { type: 'callout', tone: 'tip', text: 'For each project, write down one thing that broke and how you fixed it. Those stories are what interviewers remember.' },
      ],
    },
    {
      title: 'Interview prep',
      subtopics: ['Linux & networking scenarios', 'Troubleshooting questions', 'Design a CI/CD / K8s platform', 'Behavioural (STAR)'],
      blocks: [
        { type: 'p', text: 'DevOps and SRE interviews test how you **think** more than what you memorised. Interviewers want to see a structured approach, clear communication of trade-offs, and honesty about what you don’t know (“I’d check X; I’m not sure of the flag, I’d look it up”).' },
        { type: 'p', text: '**Linux & networking scenarios** are classics: “what happens when you type a URL into a browser?” (DNS, TCP handshake, TLS, HTTP, load balancer, app), “a server is slow, what do you check?”, “the disk is full but `du` shows little” (a deleted file still held open by a process), “explain a TCP three-way handshake and TIME_WAIT”, “what is the difference between a process and a thread?”. Practise narrating the layers out loud and naming the command you would use at each step.' },
        { type: 'p', text: '**Troubleshooting questions** check your method, not luck. A reliable structure: **clarify** the symptom and impact, **scope** it (one user or all? one region? since when? what changed?), form a **hypothesis**, **test** it with a specific command or metric, then **mitigate** first and find the root cause after. Say what you would check and why before running anything.' },
        { type: 'code', lang: 'bash', title: '“the server is slow”: a narrated first 60 seconds', code: `
uptime                 # load average vs number of CPUs
dmesg -T | tail        # OOM kills, disk or network errors
vmstat 1 5             # run queue, swapping, CPU wait on I/O
iostat -xz 1 3         # disk saturation (%util, await)
free -m                # memory and cache
ss -s; ss -tanp | head # connection counts and states
top -o %CPU            # which process is it?` },
        { type: 'p', text: '**Design a CI/CD / K8s platform** questions are open-ended system design for infrastructure: “design a deployment pipeline for 50 microservices” or “design a Kubernetes platform for 20 teams”. Start with requirements (team count, compliance, release frequency, multi-region?), then walk the path: source control and branching → CI (build, test, scan, sign) → artifact registry → GitOps CD with environments and promotions → progressive delivery and rollback → cluster layout (multi-tenant namespaces, quotas, RBAC, network policies) → observability, secrets and cost. Call out trade-offs explicitly (one big cluster vs many, monorepo vs polyrepo).' },
        { type: 'p', text: '**Behavioural (STAR).** Questions like “tell me about an outage you handled” or “a disagreement with a colleague” are answered with **STAR**: **Situation** (brief context), **Task** (your responsibility), **Action** (what *you* did, specifically, with “I” not “we”), **Result** (measurable outcome, plus what you learned). Prepare 6–8 stories from your work or homelab that cover: an incident, a failure and what you learned, a conflict, influencing without authority, a big automation win, and a time you simplified something.' },
        {
          type: 'table',
          head: ['STAR part', 'Example (outage story)', 'Length'],
          rows: [
            ['Situation', 'Checkout errors hit 12% during a Friday sale.', '1–2 sentences'],
            ['Task', 'I was on-call and became incident lead.', '1 sentence'],
            ['Action', 'I declared SEV2, assigned roles, correlated the errors with a deploy 3 min earlier, and rolled back.', 'Most of the answer'],
            ['Result', 'Recovered in 18 min. I then added a canary step that would have caught it; change failures dropped 40% that quarter.', '1–2 sentences, with numbers'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'These are the same skills used in daily work: the troubleshooting structure is how you run on-call, platform design is how you write design docs, and STAR stories are how you write your promotion packet.' },
      ],
    },
  ],
  sde: [
    'Keep a README with a one-command local run, deploy notes, dashboards and owner in every repo you own, and update it in the same PR as the change.',
    'Link every alert you create to a runbook with exact commands, and turn the runbook steps you repeat into automation.',
    'Record significant technical choices (datastore, queue, framework, cloud service) as short ADRs in the repo so reviewers and future teammates know the why.',
    'Draw C4 context and container diagrams as code (Mermaid/Structurizr) in your design docs; label what flows over each arrow.',
    'Write design docs with goals, non-goals, alternatives and an operations section (rollout, rollback, monitoring, cost), and bring SRE and security in as early reviewers.',
    'In incidents, use the update template (impact, known, doing, next update) and a dedicated channel; volunteer for incident lead to grow quickly.',
    'Keep a running “brag doc” of incidents handled, automations shipped and docs written, with numbers, for STAR answers and performance reviews.',
  ],
  project: 'One end-to-end capstone combining all phases, documented with architecture diagram and ADRs.',
  tools: 'Mermaid, draw.io, Excalidraw',
};

export default chapter;
