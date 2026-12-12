import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'devops-culture',
  track: 'devops',
  order: 1,
  title: 'DevOps culture & fundamentals',
  why: 'Understand why DevOps exists before touching tools.',
  level: 'Beginner',
  duration: '1 week',
  tldr:
    'DevOps is a way of working where the people who **write** software and the people who **run** it share one goal: ship small changes often and safely. It is mostly culture and habits (automation, fast feedback, shared ownership), and the tools come later. You measure it with four numbers, the **DORA metrics**: how often you deploy, how fast a commit reaches users, how often deploys break, and how fast you recover.',
  analogy:
    'Old-style software is like a restaurant where cooks throw plates over a wall to waiters who have never seen the kitchen. When a customer complains, each side blames the other. DevOps knocks the wall down: the same team cooks, serves, hears the complaint and fixes the recipe tonight, not next quarter.',
  topics: [
    {
      title: 'What is DevOps',
      subtopics: ['Dev vs Ops silos', 'CALMS model', 'The Three Ways (flow, feedback, learning)', 'DevOps vs SRE vs Platform Engineering'],
      blocks: [
        { type: 'p', text: '**DevOps** (Development + Operations) is a set of practices and a culture that shortens the path from “a developer wrote code” to “a user is happily using it”, without breaking things. It is not a job title, a tool, or a team you can buy. It is how a team behaves.' },
        { type: 'h', text: 'Dev vs Ops silos' },
        { type: 'p', text: 'Historically, **developers** were rewarded for shipping features (change), while **operations** engineers were rewarded for uptime (stability). Those goals fight each other. Devs threw a release “over the wall”; Ops received an unfamiliar bundle, a wiki page of manual steps, and a 2 a.m. pager when it broke. This split is called a **silo**: two groups with separate goals, tools and knowledge that barely talk. The gap between them is nicknamed the **wall of confusion**.' },
        {
          type: 'iso',
          scene: {
            title: 'From the wall of confusion to one team',
            caption: 'The same release, before and after DevOps.',
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 1, label: 'Developers', sub: 'goal: features', color: 'blue', desc: 'Write code. In a silo they are measured on how many features ship, not on whether those features run well.' },
              { id: 'code', kind: 'code', x: 2.4, y: 1, label: 'Release v2.3', sub: 'zip + wiki steps', desc: 'A big bundle of three months of changes, plus a manual install document nobody tested.' },
              { id: 'wall', kind: 'firewall', x: 4.8, y: 1, label: 'The wall', sub: 'ticket handoff', color: 'red', vanish: 4, desc: 'The organisational gap between Dev and Ops. Information is lost every time work crosses it.' },
              { id: 'ops', kind: 'user', x: 7.2, y: 1, label: 'Operations', sub: 'goal: uptime', color: 'orange', desc: 'Run servers and get paged. In a silo they resist change because change causes outages.' },
              { id: 'prod', kind: 'server', x: 9.6, y: 1, label: 'Production', desc: 'The servers real users hit.' },
              { id: 'pipe', kind: 'pipeline', x: 4.8, y: 3.6, label: 'Shared pipeline', sub: 'automated', color: 'green', appear: 4, desc: 'One automated path every change takes: build, test, deploy. Both roles own it together.' },
            ],
            edges: [{ from: 'dev', to: 'code' }, { from: 'code', to: 'wall' }, { from: 'wall', to: 'ops' }, { from: 'ops', to: 'prod' }, { from: 'dev', to: 'pipe', appear: 4 }, { from: 'pipe', to: 'prod', appear: 4 }],
            steps: [
              { title: 'Dev finishes a big release', text: 'After a 3-month cycle, developers package a large release and write install notes.', focus: ['dev', 'code'], flows: [{ from: 'dev', to: 'code', label: '3 months of work' }] },
              { title: 'Thrown over the wall', text: 'The release is handed to Ops via a ticket. Context is lost: Ops does not know why things changed or what to watch.', focus: ['code', 'wall', 'ops'], flows: [{ from: 'code', to: 'wall', label: 'ticket' }, { from: 'wall', to: 'ops' }], badges: [{ node: 'wall', text: 'context lost', tone: 'warn' }] },
              { title: 'Manual deploy breaks prod', text: 'Ops follows the wiki by hand on a Saturday night. A missed step breaks production.', focus: ['ops', 'prod'], flows: [{ from: 'ops', to: 'prod', label: 'manual steps', color: 'red' }], down: ['prod'], badges: [{ node: 'prod', text: 'outage', tone: 'bad' }] },
              { title: 'Blame game', text: 'Ops says “your code is broken”, Dev says “works on my machine”. Next time Ops demands fewer, bigger releases, which makes everything riskier.', focus: ['dev', 'ops'], badges: [{ node: 'dev', text: 'not my fault', tone: 'warn' }, { node: 'ops', text: 'not my fault', tone: 'warn' }] },
              { title: 'DevOps: remove the wall', text: 'One team owns the service end to end. Every small change goes through the same automated pipeline, many times a day.', focus: ['dev', 'pipe', 'prod'], flows: [{ from: 'dev', to: 'pipe', label: 'small PR', color: 'green' }, { from: 'pipe', to: 'prod', label: 'auto deploy', color: 'green' }], badges: [{ node: 'prod', text: 'healthy', tone: 'good' }] },
              { title: 'You build it, you run it', text: 'Developers see dashboards and get paged for their own service, so they write code that is easier to operate.', focus: ['dev', 'prod'], flows: [{ from: 'prod', to: 'dev', label: 'metrics + alerts', color: 'teal' }] },
            ],
          },
        },
        { type: 'h', text: 'CALMS model' },
        { type: 'p', text: '**CALMS** is a checklist for judging whether an organisation is “doing DevOps” or just bought tools. Each letter is one pillar:' },
        {
          type: 'table',
          head: ['Letter', 'Pillar', 'In practice', 'Smell when missing'],
          rows: [
            ['C', 'Culture', 'Shared ownership, blameless post-mortems, trust', 'Finger-pointing after incidents'],
            ['A', 'Automation', 'CI/CD, infrastructure as code, automated tests', '“Follow the 40-step runbook”'],
            ['L', 'Lean', 'Small batches, limit work in progress, remove waste', 'Huge quarterly releases'],
            ['M', 'Measurement', 'DORA metrics, dashboards, SLOs', 'Nobody knows if things got better'],
            ['S', 'Sharing', 'Shared docs, chat channels, open post-mortems', 'Knowledge locked in one person’s head'],
          ],
        },
        { type: 'h', text: 'The Three Ways (flow, feedback, learning)' },
        { type: 'p', text: 'From *The Phoenix Project* and *The DevOps Handbook*, the **Three Ways** are the principles behind every DevOps practice:' },
        {
          type: 'list',
          ordered: true,
          items: [
            '**Flow** (left to right): make work move quickly from Dev to Ops to the customer. Small batches, automated pipelines, no waiting in queues. Think of an assembly line with no piles of half-finished parts.',
            '**Feedback** (right to left): get information from production back to developers fast. Monitoring, alerts, automated tests, and users’ reports should reach the person who wrote the code within minutes, not months.',
            '**Continual learning and experimentation**: treat failures as lessons, not crimes. Run blameless post-mortems, try small experiments, and set aside time to pay down technical debt.',
          ],
        },
        { type: 'callout', tone: 'analogy', text: 'Flow is the conveyor belt carrying dishes out of the kitchen. Feedback is the waiter telling the cook “table 4 said it was too salty” right away. Learning is the cook adjusting the recipe and telling the other cooks.' },
        { type: 'h', text: 'DevOps vs SRE vs Platform Engineering' },
        { type: 'p', text: 'These three names are often confused. DevOps is the **philosophy**. **SRE** (Site Reliability Engineering, born at Google) is one concrete way to implement it, using software engineers to do operations with numbers like SLOs and error budgets. **Platform Engineering** builds an internal product (an “internal developer platform”) so product teams can self-serve deploys, databases and dashboards without filing tickets.' },
        {
          type: 'compare',
          items: [
            { title: 'DevOps', points: ['A culture + set of practices', 'Goal: fast, safe delivery', 'Everyone shares ownership', 'Question it answers: “how should we work?”'] },
            { title: 'SRE', points: ['A role / team (Google, 2003)', 'Goal: reliability, measured with SLOs', 'Error budgets decide when to slow releases', 'Caps toil (manual work) at ~50%'] },
            { title: 'Platform Engineering', points: ['A team building an internal platform', 'Goal: developer self-service', '“Golden paths”: templates for new services', 'Treats developers as its customers'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'DevOps is a culture of shared ownership plus automation. Tools without the culture just let you ship broken things faster.' },
      ],
    },
    {
      title: 'SDLC & Agile',
      subtopics: ['Waterfall vs Agile', 'Scrum', 'Kanban', 'Sprints, backlog, user stories'],
      blocks: [
        { type: 'p', text: 'The **SDLC** (Software Development Life Cycle) is the list of phases every piece of software passes through: plan → design → build → test → release → operate → get feedback. Every team does these phases; the question is whether they do them **once, slowly, in big chunks** or **many times, quickly, in small slices**. DevOps sits on top of Agile: Agile made development iterative, DevOps extends that iteration all the way to production.' },
        { type: 'h', text: 'Waterfall vs Agile' },
        {
          type: 'compare',
          items: [
            { title: 'Waterfall', points: ['Each phase finishes before the next starts', 'Requirements fixed up front', 'Users see the product at the very end', 'Works for fixed-scope, regulated work (bridges, some medical devices)', 'Risk: you learn you built the wrong thing after a year'] },
            { title: 'Agile', points: ['Build in short cycles (1–4 weeks)', 'Requirements evolve with feedback', 'Working software shown every cycle', 'Welcomes change', 'Risk: can drift without discipline'] },
          ],
        },
        { type: 'p', text: 'The **Agile Manifesto** (2001) values individuals and interactions, working software, customer collaboration and responding to change over processes, documentation, contracts and plans. Scrum and Kanban are the two most common ways to practise it.' },
        { type: 'h', text: 'Scrum' },
        { type: 'p', text: '**Scrum** organises work into fixed time boxes called sprints. It has three roles: the **Product Owner** (decides what is most valuable), the **Scrum Master** (removes blockers, guards the process) and the **Developers**. Its ceremonies are: sprint planning (pick work), daily stand-up (15 min sync), sprint review (demo to stakeholders) and retrospective (how can we work better?).' },
        { type: 'h', text: 'Kanban' },
        { type: 'p', text: '**Kanban** (Japanese for “signboard”, from Toyota factories) has no sprints. Work items are cards on a board with columns like *To do → In progress → Review → Done*. The key rule is a **WIP limit** (work-in-progress limit): e.g. at most 3 cards in “In progress”. Limiting WIP forces the team to finish things before starting new ones, which makes flow visible and fast. Ops and platform teams often prefer Kanban because their work (incidents, requests) arrives unpredictably.' },
        { type: 'h', text: 'Sprints, backlog, user stories' },
        {
          type: 'list',
          items: [
            '**Backlog**: an ordered list of everything the product might need. The Product Owner keeps the most valuable items at the top.',
            '**Sprint**: a fixed period (usually 2 weeks) in which the team commits to finishing a slice of the backlog. At the end, it should be shippable.',
            '**User story**: a small requirement written from the user’s point of view: “As a *shopper*, I want *to save my cart* so that *I can buy later*.” It comes with **acceptance criteria** that say when it is done.',
            '**Story points**: a rough relative size estimate (1, 2, 3, 5, 8…), used to plan how much fits in a sprint.',
          ],
        },
        { type: 'code', lang: 'yaml', title: 'a user story as a ticket', code: `
title: Save cart for later
story: As a shopper, I want to save my cart so that I can buy later.
acceptance_criteria:
  - Cart persists after logout and login
  - Saved carts expire after 30 days
  - Works on web and mobile
points: 3
definition_of_done: [code reviewed, tests pass, deployed behind a feature flag]` },
        { type: 'callout', tone: 'tip', text: 'A good story is small enough to ship in a few days. If it cannot be demoed on its own, split it. Small stories are what make frequent deploys possible.' },
      ],
    },
    {
      title: 'Key metrics',
      subtopics: ['DORA metrics: deploy frequency, lead time, change failure rate, MTTR', 'Value stream mapping'],
      blocks: [
        { type: 'p', text: 'You cannot improve what you do not measure. The **DORA** team (DevOps Research and Assessment, now part of Google) studied thousands of companies and found four numbers that separate elite teams from struggling ones. Two measure **speed**, two measure **stability**, and the surprising finding is that elite teams are better at **both**: small, frequent changes are faster *and* safer.' },
        {
          type: 'table',
          head: ['Metric', 'Question it answers', 'Elite', 'Low'],
          rows: [
            ['Deployment frequency', 'How often do we ship to production?', 'On demand, many per day', 'Less than once a month'],
            ['Lead time for changes', 'Commit → running in prod takes how long?', 'Less than a day', 'More than a month'],
            ['Change failure rate', 'What % of deploys cause an incident or rollback?', '0–15%', '> 30%'],
            ['MTTR (time to restore)', 'How long to recover from a failure?', 'Less than an hour', 'More than a week'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Code to production, and the DORA feedback loop',
            caption: 'Each step of the journey feeds one of the four DORA metrics.',
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 2, label: 'Developer', desc: 'Writes a small change on a laptop and opens a pull request.' },
              { id: 'repo', kind: 'code', x: 2.4, y: 2, label: 'Git repo', sub: 'main branch', desc: 'Where the change is reviewed and merged. The merge timestamp starts the lead-time clock.' },
              { id: 'ci', kind: 'pipeline', x: 4.8, y: 2, label: 'CI/CD', sub: 'build + test', color: 'purple', desc: 'Automated pipeline: builds the artifact, runs tests, deploys. Every deploy it does increments deploy frequency.' },
              { id: 'prod', kind: 'server', x: 7.2, y: 2, label: 'Production', desc: 'Where users get value. A deploy that causes an incident counts toward change failure rate.' },
              { id: 'mon', kind: 'monitor', x: 7.2, y: 4.6, label: 'Monitoring', sub: 'alerts', color: 'teal', desc: 'Metrics, logs and alerts. Detects problems so the team can restore service quickly (MTTR).' },
              { id: 'dash', kind: 'monitor', x: 2.4, y: 4.6, label: 'DORA board', sub: '4 numbers', color: 'yellow', appear: 5, desc: 'A dashboard computing the four DORA metrics from Git, CI and incident data. Teams review it in retros.' },
            ],
            edges: [{ from: 'dev', to: 'repo' }, { from: 'repo', to: 'ci' }, { from: 'ci', to: 'prod' }, { from: 'prod', to: 'mon' }, { from: 'mon', to: 'dev', dashed: true }, { from: 'dash', to: 'dev', dashed: true }],
            steps: [
              { title: 'Commit a small change', text: 'A developer pushes a 50-line change and merges after review. The lead-time clock starts at the commit.', focus: ['dev', 'repo'], flows: [{ from: 'dev', to: 'repo', label: 'git push' }], badges: [{ node: 'repo', text: 't = 0', tone: 'info' }] },
              { title: 'Pipeline builds and tests', text: 'CI builds and tests the change automatically in minutes. No human handoff, so nothing waits in a queue.', focus: ['repo', 'ci'], flows: [{ from: 'repo', to: 'ci', label: 'trigger' }], badges: [{ node: 'ci', text: 'tests ✓', tone: 'good' }] },
              { title: 'Deploy to production', text: 'The pipeline deploys. The change is live 2 hours after commit: that is the **lead time**. Each deploy also counts toward **deploy frequency**.', focus: ['ci', 'prod'], flows: [{ from: 'ci', to: 'prod', label: 'deploy', color: 'green' }], badges: [{ node: 'prod', text: 'lead time 2h', tone: 'good' }] },
              { title: 'Something breaks', text: 'Error rate spikes. This deploy now counts toward **change failure rate**. Monitoring fires an alert to the developer.', focus: ['prod', 'mon', 'dev'], down: ['prod'], flows: [{ from: 'prod', to: 'mon', label: '5xx ↑', color: 'red' }, { from: 'mon', to: 'dev', label: 'page', color: 'red' }], badges: [{ node: 'mon', text: 'ALERT', tone: 'bad' }] },
              { title: 'Restore fast', text: 'Because the change was small, the dev knows exactly what to roll back. Service is restored in 12 minutes: that is **MTTR**.', focus: ['dev', 'ci', 'prod'], flows: [{ from: 'dev', to: 'ci', label: 'rollback' }, { from: 'ci', to: 'prod', label: 'redeploy', color: 'green' }], badges: [{ node: 'prod', text: 'MTTR 12 min', tone: 'good' }] },
              { title: 'Measure and improve', text: 'The four numbers are tracked over time. The team discusses them in retros and picks the slowest one to improve next.', focus: ['dash', 'dev'], flows: [{ from: 'dash', to: 'dev', label: 'weekly review', color: 'yellow' }], badges: [{ node: 'dash', text: '4 metrics', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'computing two DORA metrics from deploy records', code: `
from datetime import datetime
t = lambda h, m: datetime(2026, 1, 5, h, m)   # helper: a time on one day
deploys = [  # (commit_time, deploy_time, caused_incident)
    (t(9, 0), t(11, 0), False),
    (t(10, 0), t(13, 0), True),
    (t(14, 0), t(15, 0), False),
]
lead_times = [d - c for c, d, _ in deploys]
median_lead = sorted(lead_times)[len(lead_times) // 2]          # 2h
change_failure_rate = sum(f for *_, f in deploys) / len(deploys)  # 33%
print(median_lead, f"{change_failure_rate:.0%}")` },
        { type: 'h', text: 'Value stream mapping' },
        { type: 'p', text: 'A **value stream** is every step from “idea” to “value in the customer’s hands”. **Value stream mapping** means drawing those steps on a whiteboard and writing two numbers on each: **process time** (someone actively working) and **wait time** (the work sitting in a queue). Almost always, waiting dominates. A feature might need 6 hours of real work but take 3 weeks because it waits for review, for a test environment, for the change-approval board, for the release window.' },
        {
          type: 'table',
          head: ['Step', 'Process time', 'Wait time'],
          rows: [
            ['Write code', '6 h', '—'],
            ['Code review', '30 min', '2 days'],
            ['QA environment', '1 h', '4 days (shared env busy)'],
            ['Change approval board', '15 min', '1 week (meets Thursdays)'],
            ['Deploy', '1 h', 'next release window'],
            ['**Total**', '**~9 h**', '**~3 weeks**'],
          ],
        },
        { type: 'callout', tone: 'key', text: '**Flow efficiency** = process time ÷ total time. Here it is ~2%. DevOps improvements usually attack the *waits* (automate approvals, self-service environments), not the typing speed.' },
      ],
    },
    {
      title: 'Basic computing concepts',
      subtopics: ['How computers work (CPU, RAM, disk)', 'Client–server model', 'How the internet works', 'What happens when you type a URL'],
      blocks: [
        { type: 'p', text: 'DevOps work is about running programs on computers connected by networks, so the basics matter. You do not need to be a hardware expert, but you should have a mental model of where time goes and how a request travels.' },
        { type: 'h', text: 'How computers work (CPU, RAM, disk)' },
        { type: 'p', text: 'A computer has three main parts for our purposes. The **CPU** executes instructions, billions per second, across several cores (each core runs one thing at a time). **RAM** (memory) holds the data and code of running programs: fast, but wiped on power-off. The **disk** (SSD or HDD) stores files permanently: large and durable, but much slower. When a server is “slow”, the cause is almost always one of these being full or busy: CPU at 100%, RAM exhausted (swapping), or disk I/O saturated.' },
        {
          type: 'table',
          head: ['Part', 'Analogy', 'Typical access time', 'When it runs out'],
          rows: [
            ['CPU', 'The chef doing the work', '< 1 ns per instruction', 'Requests queue up, latency rises'],
            ['RAM', 'The kitchen counter', '~100 ns', 'Swapping to disk, or the OOM killer stops processes'],
            ['SSD', 'The pantry', '~100 µs', 'Writes fail, logs stop, databases crash'],
            ['Network (same region)', 'Phoning another kitchen', '~0.5–1 ms', 'Timeouts'],
          ],
        },
        { type: 'h', text: 'Client–server model' },
        { type: 'p', text: 'Almost every system you will touch is **client–server**. A **client** (browser, mobile app, another service) sends a **request**; a **server** (a program listening on a network port) does the work and sends back a **response**. Servers usually talk to other servers too (a database, a cache), so one “server” is often also a client. The protocol they speak on the web is **HTTP**.' },
        { type: 'code', lang: 'python', title: 'the smallest possible server and client', code: `
# server.py: listens on port 8000 and answers every request
from http.server import BaseHTTPRequestHandler, HTTPServer
class Hello(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200); self.end_headers()
        self.wfile.write(b"hello from the server\\n")
HTTPServer(("0.0.0.0", 8000), Hello).serve_forever()

# client (in another terminal):  curl http://localhost:8000/` },
        { type: 'h', text: 'How the internet works' },
        { type: 'p', text: 'The **internet** is a network of networks. Your laptop joins your home network, which connects to your ISP (Internet Service Provider), which connects to other ISPs and big backbone networks. Every device gets an **IP address** (like a postal address). Data is chopped into small **packets**; **routers** pass each packet one hop closer to its destination, like a chain of post offices. **DNS** is the phone book that turns names like `example.com` into IP addresses. **TCP** makes sure all packets arrive and in order, and **TLS** encrypts them. The Networking chapter covers each in depth.' },
        { type: 'h', text: 'What happens when you type a URL' },
        { type: 'p', text: 'This is the classic interview question because it touches every layer. Here is the simple version; step through the diagram.' },
        {
          type: 'iso',
          scene: {
            title: 'Typing https://shop.com and pressing Enter',
            nodes: [
              { id: 'b', kind: 'browser', x: 0, y: 2.2, label: 'Browser', desc: 'Parses the URL into scheme (`https`), host (`shop.com`) and path (`/`).' },
              { id: 'dns', kind: 'doc', x: 2.6, y: 0, label: 'DNS resolver', sub: 'phone book', color: 'yellow', desc: 'Turns the hostname into an IP address, e.g. `shop.com → 93.184.216.34`. Answers are cached for their TTL.' },
              { id: 'net', kind: 'cloud', x: 3, y: 3.2, label: 'Internet', sub: 'routers', desc: 'Routers forward packets hop by hop toward the destination IP.' },
              { id: 'srv', kind: 'server', x: 6, y: 2.2, label: 'Web server', sub: 'shop.com:443', desc: 'A program listening on port 443. It reads the HTTP request and builds a response.' },
              { id: 'db', kind: 'db', x: 8.4, y: 2.2, label: 'Database', desc: 'Stores products and users. The server queries it to build the page.' },
            ],
            edges: [{ from: 'b', to: 'dns', dashed: true }, { from: 'b', to: 'net' }, { from: 'net', to: 'srv' }, { from: 'srv', to: 'db' }],
            steps: [
              { title: '1. DNS lookup', text: 'The browser needs an IP address, not a name. It asks DNS: “where is shop.com?”', focus: ['b', 'dns'], flows: [{ from: 'b', to: 'dns', label: 'shop.com?' }, { from: 'dns', to: 'b', label: '93.184.216.34', color: 'green' }] },
              { title: '2. Connect (TCP + TLS)', text: 'The browser opens a TCP connection to that IP on port 443, then does a TLS handshake so everything after is encrypted.', focus: ['b', 'net', 'srv'], flows: [{ from: 'b', to: 'net', label: 'SYN' }, { from: 'net', to: 'srv', label: 'SYN' }], badges: [{ node: 'srv', text: '🔒 TLS', tone: 'info' }] },
              { title: '3. Send HTTP request', text: 'Over the secure connection the browser sends `GET / HTTP/1.1` with headers like `Host: shop.com` and cookies.', focus: ['b', 'net', 'srv'], flows: [{ from: 'b', to: 'net', label: 'GET /' }, { from: 'net', to: 'srv', label: 'GET /' }] },
              { title: '4. Server does the work', text: 'The server runs your application code, which queries the database for products.', focus: ['srv', 'db'], flows: [{ from: 'srv', to: 'db', label: 'SELECT' }, { from: 'db', to: 'srv', label: 'rows', color: 'green' }] },
              { title: '5. Response and render', text: 'The server returns `200 OK` with HTML. The browser parses it, fetches CSS/JS/images (more requests), and paints the page.', focus: ['b', 'net', 'srv'], flows: [{ from: 'srv', to: 'net', label: '200 OK', color: 'green' }, { from: 'net', to: 'b', label: 'HTML', color: 'green' }], badges: [{ node: 'b', text: 'rendered', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'see each step yourself', code: `
dig +short shop.com          # 1. DNS: name -> IP
curl -v https://shop.com/    # 2-5. shows TCP connect, TLS handshake, request & response headers
curl -w "dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} total=%{time_total}\\n" -o /dev/null -s https://shop.com/` },
        { type: 'callout', tone: 'sde', text: 'When “the site is slow”, the `curl -w` timing line tells you which step is slow: DNS, TCP connect, TLS, or the server itself (time to first byte). That single command settles many debates.' },
      ],
    },
  ],
  sde: [
    'Own your service after merge: watch the dashboard after you deploy, and join the on-call rotation for code you wrote (“you build it, you run it”).',
    'Keep PRs small (a few hundred lines max) and merge them daily. Small changes are the single biggest lever on lead time and change failure rate.',
    'Ask your team for its four DORA numbers. If lead time is days, map the value stream and find the biggest wait (usually review or a manual approval).',
    'Write user stories with clear acceptance criteria so reviewers and testers know what “done” means, and split anything that will take more than a few days.',
    'In post-mortems, write about the system and process that let the bug through, not the person who typed it. Blameless reviews get honest answers.',
    'Know the difference between DevOps, SRE and platform teams in your org so you ask the right group: SRE for reliability/SLOs, platform for self-service tooling.',
    'Use `curl -v` and `dig` to narrow down whether a problem is DNS, connection, TLS or your own server before paging anyone.',
  ],
  project: 'Write a one-page note: how code goes from a laptop to production in a company you know.',
  tools: 'Read: The Phoenix Project, The DevOps Handbook',
};

export default chapter;
