import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'platform-engineering',
  track: 'devops',
  order: 18,
  title: 'Platform engineering & developer experience',
  why: "2026's biggest trend: self-service internal platforms for developers.",
  level: 'Advanced',
  duration: '3 weeks',
  tldr:
    '“You build it, you run it” gave developers ownership, and also Kubernetes YAML, Terraform, CI config, dashboards and security scanners to learn. **Platform engineering** is the answer: a small team builds an **Internal Developer Platform**, a self-service product with **golden paths** that turn “I need a new service with a database” into a form or a short file instead of a week of tickets. You then **measure** whether it actually made developers faster and happier.',
  analogy:
    'A platform is like a well-run hotel. Guests (developers) don’t wire the electricity or hire cleaners; they pick a room type at the front desk and everything just works. The hotel staff (platform team) treat guests as customers, watch what they complain about, and keep improving the rooms.',
  topics: [
    {
      title: 'Concepts',
      subtopics: ['Internal Developer Platform (IDP)', 'Platform as a product', 'Golden paths / paved roads', 'Reducing cognitive load', 'Team Topologies'],
      blocks: [
        { type: 'p', text: 'An **Internal Developer Platform (IDP)** is the sum of tools, APIs and automation that a platform team glues together so product developers can create, deploy and operate services **without filing tickets**. It is not one product you buy: it is usually a portal (Backstage), an orchestration layer (Crossplane, Terraform, Argo CD), and opinionated templates on top of the cloud and Kubernetes you already run.' },
        {
          type: 'iso',
          scene: {
            title: 'From ticket queues to a paved road',
            caption: 'Same infrastructure underneath; the difference is who has to wait for whom.',
            zones: [{ id: 'infra', x: 7.2, y: -0.4, w: 2, d: 7.6, label: 'cloud + K8s', color: 'slate' }],
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 2.4, label: 'Developer', sub: 'needs a new service', desc: 'A product engineer who wants to ship a feature, not learn IAM policies.' },
              { id: 'tix', kind: 'doc', x: 2.8, y: 0.2, label: 'Ticket queue', sub: 'ops · DBA · sec', vanish: 2, desc: 'The old way: one ticket per thing (namespace, database, DNS, pipeline), each waiting in another team’s backlog.' },
              { id: 'team', kind: 'user', x: 5, y: 0.4, label: 'Platform team', color: 'purple', desc: 'Formerly the ops team doing tickets by hand. Now they build and run the platform as a product.' },
              { id: 'portal', kind: 'browser', x: 2.8, y: 4.4, label: 'Portal', sub: 'golden paths', appear: 2, color: 'teal', desc: 'One place to create a service, see who owns what, and read docs. Often Backstage.' },
              { id: 'api', kind: 'pipeline', x: 5.4, y: 4.4, label: 'Platform API', sub: 'Crossplane · Argo', appear: 2, color: 'teal', desc: 'The automation behind the portal: templates, GitOps and infrastructure compositions with sensible defaults.' },
              { id: 'k8s', kind: 'k8s', x: 8.2, y: 0.6, label: 'Namespace', desc: 'Kubernetes namespace with quotas, network policies and RBAC already applied.' },
              { id: 'db', kind: 'db', x: 8.2, y: 3.2, label: 'Postgres', desc: 'A managed database with backups, encryption and tags configured by default.' },
              { id: 'ci', kind: 'pipeline', x: 8.2, y: 5.8, label: 'CI/CD', desc: 'A build and deploy pipeline with tests, image scanning and signing baked in.' },
            ],
            edges: [
              { from: 'dev', to: 'tix' }, { from: 'tix', to: 'team' }, { from: 'team', to: 'k8s' }, { from: 'team', to: 'db', dashed: true },
              { from: 'dev', to: 'portal' }, { from: 'portal', to: 'api' }, { from: 'api', to: 'k8s' }, { from: 'api', to: 'db' }, { from: 'api', to: 'ci' },
            ],
            steps: [
              { title: 'The ticket era', text: 'A developer needs a namespace, a database and a pipeline: three tickets to three teams.', focus: ['dev', 'tix', 'team'], flows: [{ from: 'dev', to: 'tix', label: '3 tickets' }, { from: 'tix', to: 'team' }], badges: [{ node: 'tix', text: 'wait 5 days', tone: 'bad' }] },
              { title: 'Ops as a bottleneck', text: 'The ops team clicks through consoles by hand. Every environment ends up slightly different, and they spend their week on toil instead of improvements.', focus: ['team', 'k8s', 'db'], flows: [{ from: 'team', to: 'k8s', label: 'by hand' }, { from: 'team', to: 'db', label: 'by hand' }], badges: [{ node: 'team', text: 'toil', tone: 'warn' }] },
              { title: 'Build a platform', text: 'The team turns its runbooks into a product: a portal with golden paths, backed by automation that encodes the company’s standards.', focus: ['team', 'portal', 'api'], flows: [{ from: 'team', to: 'api', label: 'builds' }] },
              { title: 'Self-service', text: 'The developer picks “Python service + Postgres” in the portal and fills in a name and owner team.', focus: ['dev', 'portal', 'api'], flows: [{ from: 'dev', to: 'portal', label: 'new service' }, { from: 'portal', to: 'api', label: 'request' }] },
              { title: 'Provisioned with guardrails', text: 'The platform creates everything, already compliant: quotas, backups, tags, scanning. Minutes instead of days.', focus: ['api', 'k8s', 'db', 'ci'], flows: [{ from: 'api', to: 'k8s' }, { from: 'api', to: 'db' }, { from: 'api', to: 'ci' }], badges: [{ node: 'dev', text: '12 minutes', tone: 'good' }] },
              { title: 'Platform as a product', text: 'Developers are customers. The platform team collects feedback and usage data and decides what to build next, like any product team.', focus: ['dev', 'team', 'portal'], flows: [{ from: 'dev', to: 'team', label: 'feedback', color: 'purple' }] },
            ],
          },
        },
        { type: 'p', text: '**Platform as a product** means the platform team behaves like a product team whose customers are internal developers. They do user research, publish a roadmap, write docs, measure adoption and satisfaction, and **make the platform optional but attractive**. If developers route around the platform, that is a product failure, not a compliance problem.' },
        { type: 'p', text: '**Golden paths (or paved roads)** are the supported, opinionated way to do a common task: “create a Go service”, “add a Postgres database”, “expose an API”. Everything on the path is pre-wired: logging, metrics, CI, security scans, deploy. Teams *may* leave the path for good reasons, but then they own the extra work. Spotify coined the term; Netflix calls it the paved road.' },
        { type: 'p', text: '**Reducing cognitive load** is the real goal. Cognitive load is how much a team must keep in its head to do its job. Product teams should spend their mental budget on the business domain (payments, search), not on the 40 knobs of an Ingress controller. The platform absorbs the incidental complexity and exposes a small, stable interface.' },
        {
          type: 'table',
          head: ['Team Topologies type', 'Job', 'Example'],
          rows: [
            ['**Stream-aligned**', 'Delivers a product or user journey end to end', 'Checkout team, Search team'],
            ['**Platform**', 'Provides self-service internal services that reduce others’ load', 'Developer platform team'],
            ['**Enabling**', 'Coaches other teams in a new skill, then moves on', 'SRE or security champions helping adopt SLOs'],
            ['**Complicated-subsystem**', 'Owns a part that needs rare expertise', 'Video codec, ML ranking engine'],
          ],
        },
        { type: 'p', text: '**Team Topologies** (the book by Skelton & Pais) gives the vocabulary above plus three **interaction modes**: *collaboration* (work closely for a while), *X-as-a-Service* (consume with minimal talking, the goal for a mature platform) and *facilitating* (an enabling team helps). The platform team exists to serve stream-aligned teams, so its success is measured by their speed.' },
        { type: 'callout', tone: 'key', text: 'A platform is successful when developers *choose* it because it is the easiest way to do the right thing. Mandates without a good experience just create shadow platforms.' },
      ],
    },
    {
      title: 'Developer portals',
      subtopics: ['Backstage (catalog, templates, TechDocs)', 'Port', 'Cortex'],
      blocks: [
        { type: 'p', text: 'A **developer portal** is the front door of the platform: a web UI where you find every service, its owner, docs, APIs, deploy status and on-call, and where you start golden-path actions. **Backstage** (open-sourced by Spotify, now a CNCF project) is the best-known. It has three core features: the **Software Catalog** (every component described by a `catalog-info.yaml` in its repo), **Software Templates** (the scaffolder that creates new things from a template), and **TechDocs** (Markdown docs in the repo, rendered in the portal).' },
        {
          type: 'iso',
          scene: {
            title: 'One click: a Backstage golden-path template',
            caption: 'The template creates the repo, CI and Argo CD app, and registers the service in the catalog.',
            zones: [{ id: 'gh', x: 4.4, y: -0.6, w: 2, d: 4.6, label: 'GitHub', color: 'slate' }],
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 2.4, label: 'Developer', desc: 'Wants a new `invoice-api` service owned by the billing team.' },
              { id: 'bs', kind: 'browser', x: 2.4, y: 2.4, label: 'Backstage', sub: 'scaffolder', color: 'teal', desc: 'Runs the chosen template: fetch a skeleton, fill in parameters, then call actions like `publish:github` and `catalog:register`.' },
              { id: 'repo', kind: 'code', x: 5.4, y: 0.4, label: 'invoice-api', sub: 'new repo', desc: 'Created from the skeleton: Dockerfile, app code, Helm chart, `catalog-info.yaml`, `docs/` for TechDocs.' },
              { id: 'ci', kind: 'pipeline', x: 5.4, y: 3, label: 'CI workflow', sub: 'GitHub Actions', desc: 'The standard build: test, scan, build and push an image, then bump the image tag in the GitOps repo.' },
              { id: 'argo', kind: 'k8s', x: 5.4, y: 5.8, label: 'Argo CD', sub: 'Application', color: 'orange', desc: 'A new Argo CD Application pointing at the service’s manifests, so the cluster always matches Git.' },
              { id: 'cat', kind: 'doc', x: 8.2, y: 1, label: 'Catalog entry', sub: 'owner: billing', color: 'teal', desc: 'The service now shows up in the catalog with its owner, links, docs and dependencies.' },
              { id: 'pod', kind: 'container', x: 8.4, y: 4.4, label: 'invoice-api', sub: 'running in dev', color: 'green', desc: 'The first version, deployed to the dev cluster with metrics and logs already wired up.' },
            ],
            edges: [
              { from: 'dev', to: 'bs' }, { from: 'bs', to: 'repo' }, { from: 'bs', to: 'argo' }, { from: 'repo', to: 'ci' }, { from: 'repo', to: 'cat', dashed: true }, { from: 'argo', to: 'pod' }, { from: 'ci', to: 'argo', dashed: true },
            ],
            steps: [
              { title: 'Fill in a form', text: 'The developer opens “Create → Python REST service” and enters a name, owner team and whether a database is needed.', focus: ['dev', 'bs'], flows: [{ from: 'dev', to: 'bs', label: 'name, owner' }] },
              { title: 'Create the repo', text: 'The scaffolder renders the skeleton with those values and pushes it to a new GitHub repo with branch protection on.', focus: ['bs', 'repo'], flows: [{ from: 'bs', to: 'repo', label: 'publish:github' }] },
              { title: 'Register in the catalog', text: 'The `catalog-info.yaml` in the repo is registered, so the service appears in Backstage with its owner and TechDocs.', focus: ['repo', 'cat'], flows: [{ from: 'repo', to: 'cat', label: 'catalog:register' }], badges: [{ node: 'cat', text: 'owner: billing', tone: 'info' }] },
              { title: 'Create the Argo CD app', text: 'Another template step creates an Argo CD Application for dev, pointing at the new repo’s Helm chart.', focus: ['bs', 'argo'], flows: [{ from: 'bs', to: 'argo', label: 'Application' }] },
              { title: 'First build', text: 'The initial commit triggers the CI workflow: tests, scan, image push, and a tag bump that Argo CD watches.', focus: ['repo', 'ci', 'argo'], flows: [{ from: 'repo', to: 'ci', label: 'push' }, { from: 'ci', to: 'argo', label: 'image v0.1.0' }], badges: [{ node: 'ci', text: 'green', tone: 'good' }] },
              { title: 'Running in minutes', text: 'Argo CD syncs the chart to the dev cluster. The developer has a running, monitored service and can start on business logic.', focus: ['argo', 'pod', 'dev'], flows: [{ from: 'argo', to: 'pod', label: 'sync' }], badges: [{ node: 'pod', text: 'Healthy', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'a slice of a Backstage template', code: `
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata: { name: python-service, title: Python REST service }
spec:
  parameters:
  - properties:
      name:  { type: string }
      owner: { type: string, ui:field: OwnerPicker }
  steps:
  - id: fetch                       # copy the skeleton, fill in values
    action: fetch:template
    input: { url: ./skeleton, values: { name: \${{ parameters.name }} } }
  - id: publish
    action: publish:github
    input: { repoUrl: github.com?owner=acme&repo=\${{ parameters.name }} }
  - id: register
    action: catalog:register
    input: { repoContentsUrl: \${{ steps.publish.output.repoContentsUrl }}, catalogInfoPath: /catalog-info.yaml }` },
        { type: 'p', text: '**Port** and **Cortex** are commercial alternatives that skip the work of running Backstage yourself (Backstage is a framework: you build and host a React/Node app and write plugins). **Port** gives you a flexible, no-code data model (“blueprints” for services, environments, clusters) plus self-service actions that trigger your pipelines. **Cortex** focuses on **service quality**: scorecards that grade each service on standards like “has an on-call rotation”, “has runbook”, “upgraded to Java 21”, and initiatives to drive the score up.' },
        {
          type: 'compare',
          items: [
            { title: 'Backstage', points: ['Open source, huge plugin ecosystem', 'Maximum flexibility', 'You build, host and upgrade it (needs engineers)', 'Best for larger orgs with a platform team'] },
            { title: 'Port', points: ['SaaS, flexible data model', 'Self-service actions call your CI / Terraform', 'Fast to adopt, less code', 'Pricing per developer'] },
            { title: 'Cortex', points: ['SaaS, catalog + scorecards first', 'Strong on maturity and production-readiness standards', 'Good for “are services meeting our bar?”', 'Less of a scaffolding engine'] },
          ],
        },
      ],
    },
    {
      title: 'Self-service infra',
      subtopics: ['Crossplane compositions', 'Terraform modules as products', 'Environment-on-demand / preview envs'],
      blocks: [
        { type: 'p', text: 'Golden paths need something underneath that can actually create cloud resources safely on demand. Three common building blocks: Crossplane for Kubernetes-native infrastructure APIs, well-designed Terraform modules, and on-demand environments.' },
        { type: 'p', text: '**Crossplane compositions.** Crossplane runs in a Kubernetes cluster and lets you manage cloud resources as Kubernetes objects. The platform team defines a simple custom API (an *XRD*, e.g. `PostgresInstance` with just `size` and `team`) and a **Composition** that says what that means in reality: an RDS instance, a subnet group, a security group, a Secret with credentials, all with company defaults. Developers then write a 6-line *claim*, and Crossplane keeps reconciling it like any controller, fixing drift automatically.' },
        {
          type: 'iso',
          scene: {
            title: 'A Crossplane claim becomes a real database',
            caption: 'Developers ask for “a small Postgres”; the composition decides what that means.',
            zones: [{ id: 'aws', x: 6.4, y: -0.6, w: 2.4, d: 7.6, label: 'AWS account', color: 'orange' }],
            nodes: [
              { id: 'claim', kind: 'doc', x: 0, y: 2.6, label: 'Claim', sub: 'size: small', desc: 'A tiny YAML file in the service repo: `kind: PostgresInstance`, `size: small`. No VPC IDs, no instance classes.' },
              { id: 'argo', kind: 'k8s', x: 2.4, y: 2.6, label: 'Argo CD', desc: 'GitOps: applies the claim to the platform cluster when it is merged.' },
              { id: 'xp', kind: 'k8s', x: 4.6, y: 1, label: 'Crossplane', color: 'purple', desc: 'Controller that reconciles claims into cloud resources using provider plugins (AWS, GCP, Azure).' },
              { id: 'comp', kind: 'doc', x: 4.4, y: 4.4, label: 'Composition', sub: 'platform-owned', color: 'purple', desc: 'The platform team’s recipe: small → `db.t4g.medium`, 50 GB, encrypted, backups 7 days, tags, private subnets.' },
              { id: 'rds', kind: 'db', x: 7.6, y: 0.4, label: 'RDS Postgres', desc: 'The real managed database, created with all the defaults the composition enforces.' },
              { id: 'sg', kind: 'firewall', x: 7.6, y: 3, label: 'Security group', desc: 'Only allows the service’s namespace / subnets on port 5432.' },
              { id: 'sec', kind: 'lock', x: 7.6, y: 5.6, label: 'Secret', sub: 'conn details', desc: 'Host, user and password written back as a Kubernetes Secret the app can mount.' },
            ],
            edges: [{ from: 'claim', to: 'argo' }, { from: 'argo', to: 'xp' }, { from: 'comp', to: 'xp', dashed: true }, { from: 'xp', to: 'rds' }, { from: 'xp', to: 'sg' }, { from: 'xp', to: 'sec' }],
            steps: [
              { title: 'A short claim', text: 'The developer merges a claim asking for a small Postgres for the billing team.', focus: ['claim', 'argo'], flows: [{ from: 'claim', to: 'argo', label: 'git merge' }] },
              { title: 'Applied to the cluster', text: 'Argo CD applies it. Crossplane sees a new `PostgresInstance` object.', focus: ['argo', 'xp'], flows: [{ from: 'argo', to: 'xp', label: 'apply' }] },
              { title: 'Composition expands it', text: 'Crossplane looks up the Composition: “small” means a specific instance class, encrypted storage, 7-day backups, cost tags and private networking.', focus: ['xp', 'comp'], flows: [{ from: 'comp', to: 'xp', label: 'recipe' }], badges: [{ node: 'comp', text: 'guardrails', tone: 'info' }] },
              { title: 'Cloud resources created', text: 'It calls the AWS API to create the database and security group, then writes connection details into a Secret.', focus: ['xp', 'rds', 'sg', 'sec'], flows: [{ from: 'xp', to: 'rds' }, { from: 'xp', to: 'sg' }, { from: 'xp', to: 'sec' }], badges: [{ node: 'rds', text: 'available', tone: 'good' }] },
              { title: 'Drift gets fixed', text: 'Someone disables backups in the console. Crossplane keeps reconciling, notices the difference and puts it back.', focus: ['xp', 'rds'], flows: [{ from: 'xp', to: 'rds', label: 'reconcile', color: 'green' }], badges: [{ node: 'rds', text: 'drift fixed', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'what the developer writes', code: `
apiVersion: platform.acme.io/v1
kind: PostgresInstance        # an API the platform team designed
metadata: { name: invoices-db, namespace: billing }
spec:
  size: small                 # small | medium | large, nothing else to choose
  writeConnectionSecretToRef: { name: invoices-db-conn }` },
        { type: 'p', text: '**Terraform modules as products.** Many companies keep Terraform rather than adopting Crossplane. The platform idea still applies: publish modules (e.g. `acme/service-db`) with a small, documented input surface, semantic versioning, a changelog, examples, tests and an owner, in a private registry. Teams consume them like a library, and upgrades are announced like product releases.' },
        { type: 'code', lang: 'hcl', title: 'consuming a module as a product', code: `
module "invoices_db" {
  source  = "app.terraform.io/acme/service-db/aws"
  version = "~> 3.2"           # pinned; upgrades are deliberate
  name    = "invoices"
  team    = "billing"
  size    = "small"            # module maps this to instance class, storage, backups
}` },
        { type: 'p', text: '**Environment-on-demand / preview envs.** Instead of a few shared, always-broken staging environments, the platform creates a short-lived, isolated environment per pull request (or on request), with the app, its dependencies and seed data, and posts a URL on the PR. It is destroyed on merge. Reviewers and product managers can click around a real build, and tests don’t fight over shared state.' },
        {
          type: 'iso',
          scene: {
            title: 'A preview environment per pull request',
            zones: [{ id: 'ns', x: 4.6, y: 0.2, w: 2.2, d: 5.2, label: 'ns: pr-123', color: 'teal', appear: 1, vanish: 4 }],
            nodes: [
              { id: 'pr', kind: 'code', x: 0, y: 2.6, label: 'PR #123', desc: 'A pull request changing the checkout page.' },
              { id: 'ctl', kind: 'pipeline', x: 2.6, y: 2.6, label: 'Preview ctrl', sub: 'Argo ApplicationSet', desc: 'Watches pull requests. For each open PR with a label, it generates an app deployment into its own namespace.' },
              { id: 'app', kind: 'container', x: 5.6, y: 1.2, label: 'checkout:pr-123', appear: 1, vanish: 4, desc: 'The app built from this PR’s commit.' },
              { id: 'db', kind: 'db', x: 6.2, y: 4.6, label: 'Seeded DB', appear: 1, vanish: 4, desc: 'A small throwaway database loaded with fake but realistic data.' },
              { id: 'rev', kind: 'user', x: 8.6, y: 2.6, label: 'Reviewer', desc: 'A teammate or PM who opens the preview link to try the change.' },
            ],
            edges: [{ from: 'pr', to: 'ctl' }, { from: 'ctl', to: 'app' }, { from: 'app', to: 'db' }, { from: 'rev', to: 'app' }],
            steps: [
              { title: 'PR opened', text: 'A developer opens PR #123 and adds the `preview` label.', focus: ['pr', 'ctl'], flows: [{ from: 'pr', to: 'ctl', label: 'opened' }] },
              { title: 'Environment created', text: 'The controller creates namespace `pr-123`, deploys the PR’s image and a seeded database, and comments a URL on the PR.', focus: ['ctl', 'app', 'db'], flows: [{ from: 'ctl', to: 'app', label: 'deploy' }, { from: 'app', to: 'db' }], badges: [{ node: 'app', text: 'pr-123.preview.acme.dev', tone: 'info' }] },
              { title: 'Real review', text: 'The reviewer clicks the link and tests the actual change, isolated from everyone else’s work.', focus: ['rev', 'app'], flows: [{ from: 'rev', to: 'app', label: 'try it' }], badges: [{ node: 'rev', text: 'approved', tone: 'good' }] },
              { title: 'New commits update it', text: 'Each push rebuilds and redeploys only this environment.', focus: ['pr', 'ctl', 'app'], flows: [{ from: 'pr', to: 'ctl', label: 'push' }, { from: 'ctl', to: 'app', label: 'redeploy' }] },
              { title: 'Merged: torn down', text: 'On merge or close, the namespace and database are deleted. Nothing idles and costs money.', focus: ['pr', 'ctl'], flows: [{ from: 'pr', to: 'ctl', label: 'merged' }], badges: [{ node: 'ctl', text: 'ns deleted', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'warn', text: 'Preview environments need a time-to-live and a cleanup job. Forgotten PRs otherwise leave dozens of environments running and become a FinOps problem.' },
      ],
    },
    {
      title: 'Measuring DevEx',
      subtopics: ['DORA', 'SPACE framework', 'Developer surveys'],
      blocks: [
        { type: 'p', text: 'A platform is an investment, so you need evidence it helps. Developer experience (DevEx) is measured with a mix of **system metrics** (from Git, CI and incident tools) and **people metrics** (from surveys). Neither alone is enough: fast pipelines with miserable developers is not a win.' },
        {
          type: 'table',
          head: ['DORA metric', 'Question it answers', 'Elite-ish value'],
          rows: [
            ['Deployment frequency', 'How often do we ship to production?', 'On demand, many times a day'],
            ['Lead time for changes', 'Commit → running in production', 'Less than a day'],
            ['Change failure rate', 'What % of deploys cause an incident or rollback?', '0–15%'],
            ['Time to restore service', 'How fast do we recover from a failure?', 'Less than an hour'],
          ],
        },
        { type: 'p', text: '**DORA** (from the *Accelerate* research) gives four delivery metrics: two for speed, two for stability. Their key finding is that speed and stability go *together*: teams that deploy small changes often also break less. Recent reports add a fifth, **rework rate** (unplanned deploys to fix production). DORA measures the delivery pipeline, so it is a natural scorecard for a platform team.' },
        { type: 'p', text: '**SPACE framework** (from GitHub and Microsoft researchers) argues that productivity has five dimensions and you should measure at least three: **S**atisfaction & well-being, **P**erformance (outcomes), **A**ctivity (counts like PRs, used with care), **C**ommunication & collaboration, and **E**fficiency & flow (uninterrupted time, handoffs). It protects you from the trap of measuring only activity, such as lines of code or number of commits.' },
        { type: 'p', text: '**Developer surveys** capture what systems can’t: where people lose time, what is confusing, how they feel about on-call. Run them regularly (quarterly), keep them short, ask the same core questions each time so you see trends, and **close the loop** by publishing what you will change. Tools like DX, or a simple form, work.' },
        { type: 'code', lang: 'sql', title: 'lead time for changes from your deploy log', code: `
-- deploys(sha, deployed_at) joined with commits(sha, committed_at)
SELECT date_trunc('week', d.deployed_at) AS week,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY d.deployed_at - c.committed_at) AS median_lead_time,
       count(*) AS deploys
FROM deploys d JOIN commits c USING (sha)
GROUP BY 1 ORDER BY 1;` },
        { type: 'callout', tone: 'warn', text: 'Never use these metrics to rank individual developers. Once a number becomes a target for people, it stops measuring anything (Goodhart’s law). Use them to find friction in the system.' },
      ],
    },
  ],
  sde: [
    'Start new services from the golden-path template instead of copying an old repo; you inherit CI, scanning, dashboards and deploy wiring for free.',
    'Keep your service’s `catalog-info.yaml` (owner, system, APIs, dependencies) and TechDocs accurate; that is what on-call engineers and other teams will read at 3 a.m.',
    'Request infrastructure through the platform’s interface (a Crossplane claim, a Terraform module, a portal action) rather than hand-created console resources that nobody can reproduce.',
    'Use preview environments to get faster, more concrete PR reviews from teammates, designers and PMs.',
    'Give the platform team product feedback: file issues on the golden path, answer DevEx surveys honestly, and say where you lose time.',
    'Know your team’s DORA numbers; use them in retros to argue for smaller PRs, faster pipelines or more test automation.',
    'If you leave the paved road (new language, unusual datastore), write a short design note on who will own the extra operational work.',
  ],
  project: 'Backstage template that creates a repo, CI pipeline and Argo CD app for a new service in one click.',
  tools: 'Backstage, Crossplane, Argo CD',
};

export default chapter;
