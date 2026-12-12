import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'gitops',
  track: 'devops',
  order: 12,
  title: 'GitOps & progressive delivery',
  why: 'Git becomes the single source of truth for what runs in clusters.',
  level: 'Advanced',
  duration: '2 weeks',
  tldr:
    'GitOps means **the Git repo is the control panel for production**. You never run `kubectl apply` by hand; you open a pull request that changes YAML, and an agent inside the cluster (Argo CD or Flux) notices the change and makes the cluster match. Every deploy is a commit, every rollback is a `git revert`, and drift is fixed automatically. **Progressive delivery** adds safety on top: new versions get a small slice of traffic first, metrics decide whether they graduate or get rolled back.',
  analogy:
    'Think of Git as the architect’s blueprint and Argo CD as a building inspector who visits every three minutes. If someone moves a wall without changing the blueprint, the inspector puts it back. If you want a new wall, you change the blueprint, and the inspector builds it.',
  topics: [
    {
      title: 'GitOps principles',
      subtopics: ['Declarative, versioned, pulled, continuously reconciled', 'Push vs pull deployment', 'Repo structure (app vs config repos)'],
      blocks: [
        { type: 'p', text: 'Kubernetes already works by reconciling a desired state (see the Kubernetes chapter). GitOps moves that desired state out of the cluster’s head and into Git, where humans can review, audit and revert it. The OpenGitOps project sums it up in four principles:' },
        {
          type: 'list',
          ordered: true,
          items: [
            '**Declarative**: the whole system is described as data (YAML, Helm values, Kustomize overlays), not as scripts of steps.',
            '**Versioned and immutable**: that description lives in Git, so every change has an author, a review, a timestamp and can be reverted.',
            '**Pulled automatically**: software agents *pull* the desired state from Git; nobody pushes into the cluster.',
            '**Continuously reconciled**: agents keep comparing Git with the live cluster and fix any difference, whether it came from a new commit or from someone poking production by hand (“drift”).',
          ],
        },
        { type: 'p', text: '**Push vs pull deployment.** In a classic *push* pipeline, the CI system (Jenkins, GitHub Actions) holds cluster admin credentials and runs `kubectl apply` or `helm upgrade` at the end of the build. In a *pull* setup, CI only builds the image and commits the new tag to a config repo; an agent running *inside* the cluster pulls that change and applies it. Pull is more secure (no cluster credentials in CI, no inbound access to the cluster) and self-correcting (the agent keeps reconciling, CI only runs once).' },
        {
          type: 'iso',
          scene: {
            title: 'Push vs pull deployment',
            caption: 'Same result, but in the pull model the cluster credentials never leave the cluster.',
            zones: [{ id: 'cl', x: 7, y: -0.4, w: 2.2, d: 4.8, label: 'prod cluster', color: 'indigo' }],
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 2, label: 'Developer', desc: 'Merges a pull request with a code change.' },
              { id: 'app', kind: 'code', x: 2.4, y: 2, label: 'App repo', sub: 'source code', color: 'slate', desc: 'Holds application code and the Dockerfile. Merges here trigger CI.' },
              { id: 'ci', kind: 'pipeline', x: 4.8, y: 0, label: 'CI pipeline', sub: 'build + test', color: 'orange', desc: 'Builds and tests the image and pushes it to the registry. In the push model it also deploys; in the pull model it only commits a new image tag.' },
              { id: 'cfg', kind: 'code', x: 4.8, y: 4, label: 'Config repo', sub: 'K8s YAML', color: 'teal', appear: 2, desc: 'Holds Kubernetes manifests / Helm values per environment. The single source of truth for what runs.' },
              { id: 'k8s', kind: 'k8s', x: 8, y: 0.4, label: 'K8s API', color: 'blue', desc: 'The cluster’s API server. In the push model it must be reachable from CI, with admin-level credentials.' },
              { id: 'argo', kind: 'agent', x: 8, y: 3.4, label: 'Argo CD', sub: 'in-cluster agent', color: 'green', appear: 3, desc: 'Runs inside the cluster, pulls the config repo, and applies it using its own in-cluster permissions.' },
            ],
            edges: [{ from: 'dev', to: 'app' }, { from: 'app', to: 'ci' }, { from: 'ci', to: 'k8s', dashed: true }, { from: 'ci', to: 'cfg' }, { from: 'argo', to: 'cfg', dashed: true }, { from: 'argo', to: 'k8s' }],
            steps: [
              { title: 'Code is merged', text: 'A merge to `main` triggers CI, which builds and tests a new image `shop:1.5`.', focus: ['dev', 'app', 'ci'], flows: [{ from: 'dev', to: 'app', label: 'merge' }, { from: 'app', to: 'ci', label: 'trigger' }] },
              { title: 'Push model', text: 'CI runs `helm upgrade` straight into the cluster. It works, but CI now holds prod credentials and the API server must accept connections from CI.', focus: ['ci', 'k8s'], flows: [{ from: 'ci', to: 'k8s', label: 'kubectl apply', color: 'red' }], badges: [{ node: 'ci', text: 'holds prod creds', tone: 'warn' }] },
              { title: 'Pull model: commit, not deploy', text: 'Instead, CI just commits `image: shop:1.5` to the config repo. That commit *is* the deployment request, reviewed and auditable.', focus: ['ci', 'cfg'], flows: [{ from: 'ci', to: 'cfg', label: 'bump tag', color: 'teal' }] },
              { title: 'Agent pulls', text: 'Argo CD, inside the cluster, polls the config repo (or gets a webhook) and sees the new desired state.', focus: ['argo', 'cfg'], flows: [{ from: 'argo', to: 'cfg', label: 'git fetch' }], badges: [{ node: 'argo', text: 'OutOfSync', tone: 'warn' }] },
              { title: 'Agent applies', text: 'Argo CD applies the change with its own in-cluster permissions. No credentials ever left the cluster, and the agent keeps watching for drift.', focus: ['argo', 'k8s'], flows: [{ from: 'argo', to: 'k8s', label: 'apply', color: 'green' }], badges: [{ node: 'argo', text: 'Synced', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Repo structure.** Most teams keep **two kinds of repos**: *app repos* (source code, owned by each team, changed many times a day) and a *config repo* (also called the GitOps or environment repo) holding the deployable manifests for every environment. Separating them means a config change does not trigger a code build, CI bots can write to the config repo without write access to code, and the config repo’s history reads like a deploy log.' },
        { type: 'code', lang: 'bash', title: 'a typical config repo layout', code: `
gitops-config/
├── apps/
│   ├── checkout/
│   │   ├── base/                  # Deployment, Service, HPA (plain YAML)
│   │   └── overlays/
│   │       ├── dev/               # replicas: 1, image tag: latest build
│   │       ├── staging/
│   │       └── prod/              # replicas: 6, pinned tag 1.5.0
│   └── payments/ ...
└── platform/                      # ingress-nginx, cert-manager, monitoring` },
        { type: 'callout', tone: 'key', text: 'In GitOps, **“what is running in prod?”** has a one-line answer: look at the config repo. And **“how do I roll back?”** is: `git revert` the commit.' },
      ],
    },
    {
      title: 'Argo CD',
      subtopics: ['Applications & ApplicationSets', 'App-of-apps pattern', 'Sync waves & hooks', 'RBAC & SSO'],
      blocks: [
        { type: 'p', text: '**Argo CD** is the most popular GitOps tool. It runs in your cluster, has a web UI that shows every app as a live tree of Kubernetes objects, and marks each one **Synced / OutOfSync** (does the cluster match Git?) and **Healthy / Degraded** (are the Pods actually working?).' },
        { type: 'p', text: 'The core object is an **Application**: “take this path in this Git repo at this revision, render it (plain YAML, Kustomize or Helm), and apply it to this cluster and namespace”. With `automated` sync plus `selfHeal`, Argo CD fixes drift on its own; with `prune`, it deletes resources you removed from Git.' },
        { type: 'code', lang: 'yaml', title: 'an Argo CD Application', code: `
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata: { name: checkout-prod, namespace: argocd }
spec:
  project: shop
  source:
    repoURL: https://github.com/acme/gitops-config
    path: apps/checkout/overlays/prod     # Kustomize overlay
    targetRevision: main
  destination:
    server: https://kubernetes.default.svc
    namespace: checkout
  syncPolicy:
    automated: { prune: true, selfHeal: true }   # revert manual changes` },
        {
          type: 'iso',
          scene: {
            title: 'Argo CD: sync, drift, self-heal',
            zones: [{ id: 'cl', x: 4.2, y: -0.6, w: 4.6, d: 5.6, label: 'cluster', color: 'indigo' }],
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 0.4, label: 'Developer', desc: 'Changes the desired state by opening a pull request against the config repo.' },
              { id: 'git', kind: 'code', x: 2.4, y: 1.8, label: 'Config repo', sub: 'main @ a1b2c3', color: 'teal', desc: 'The source of truth. Says `checkout` should run image `1.5` with 3 replicas.' },
              { id: 'argo', kind: 'agent', x: 5.2, y: 1.8, label: 'Argo CD', sub: 'app controller', color: 'green', desc: 'Every ~3 minutes (or on a webhook) it renders the manifests from Git and diffs them against the live objects.' },
              { id: 'app', kind: 'container', x: 7.8, y: 0.2, label: 'checkout', sub: 'Deployment', color: 'blue', desc: 'The live Deployment in the cluster.' },
              { id: 'bob', kind: 'user', x: 7.8, y: 4, label: 'Bob (hotfix)', sub: 'kubectl edit', desc: 'An engineer who changes production by hand during an incident instead of going through Git.' },
            ],
            edges: [{ from: 'dev', to: 'git' }, { from: 'argo', to: 'git', dashed: true }, { from: 'argo', to: 'app' }, { from: 'bob', to: 'app', dashed: true }],
            steps: [
              { title: 'Change the blueprint', text: 'A PR bumping `checkout` from `1.4` to `1.5` is reviewed and merged. Nothing in the cluster has changed yet.', focus: ['dev', 'git'], flows: [{ from: 'dev', to: 'git', label: 'merge PR' }], badges: [{ node: 'git', text: 'tag 1.5', tone: 'info' }] },
              { title: 'Diff', text: 'Argo CD fetches Git, renders the manifests, and diffs them with the live Deployment (still `1.4`).', focus: ['argo', 'git', 'app'], flows: [{ from: 'argo', to: 'git', label: 'fetch' }], badges: [{ node: 'argo', text: 'OutOfSync', tone: 'warn' }] },
              { title: 'Sync', text: 'Automated sync applies the new spec. Kubernetes does a rolling update; Argo CD waits for the Pods to become Healthy.', focus: ['argo', 'app'], flows: [{ from: 'argo', to: 'app', label: 'apply 1.5', color: 'green' }], badges: [{ node: 'argo', text: 'Synced · Healthy', tone: 'good' }] },
              { title: 'Drift', text: 'During an incident Bob runs `kubectl scale --replicas=10` by hand. The cluster no longer matches Git.', focus: ['bob', 'app'], flows: [{ from: 'bob', to: 'app', label: 'replicas=10', color: 'red' }], badges: [{ node: 'app', text: 'drifted', tone: 'bad' }, { node: 'argo', text: 'OutOfSync', tone: 'warn' }] },
              { title: 'Self-heal', text: 'With `selfHeal: true`, Argo CD puts it back to 3. If Bob really needs 10, the fix is a PR: the change gets reviewed and recorded.', focus: ['argo', 'app', 'git'], flows: [{ from: 'argo', to: 'app', label: 'replicas=3', color: 'green' }], badges: [{ node: 'app', text: 'matches Git', tone: 'good' }] },
              { title: 'Rollback = git revert', text: 'If 1.5 turns out bad, revert the commit. Argo CD syncs the old tag back, with a full audit trail of who did it and why.', focus: ['dev', 'git', 'argo'], flows: [{ from: 'dev', to: 'git', label: 'git revert' }, { from: 'argo', to: 'app', label: 'apply 1.4' }] },
            ],
          },
        },
        { type: 'p', text: '**ApplicationSets** generate many Applications from one template. A *generator* supplies the variables: a list of clusters, every folder matching `apps/*` in the repo, every pull request (preview environments), or every cluster registered in Argo CD. One ApplicationSet can deploy the same app to 40 clusters.' },
        { type: 'code', lang: 'yaml', title: 'one ApplicationSet → an app per folder', code: `
apiVersion: argoproj.io/v1alpha1
kind: ApplicationSet
metadata: { name: all-apps }
spec:
  generators:
    - git:
        repoURL: https://github.com/acme/gitops-config
        directories: [{ path: apps/*/overlays/prod }]
  template:
    metadata: { name: "{{path[1]}}-prod" }   # e.g. checkout-prod
    spec:
      source: { repoURL: https://github.com/acme/gitops-config, path: "{{path}}", targetRevision: main }
      destination: { server: https://kubernetes.default.svc, namespace: "{{path[1]}}" }` },
        { type: 'p', text: 'The **app-of-apps pattern** solves bootstrapping: you create one “root” Application by hand, and the folder it points to contains *other* Application manifests. Argo CD syncs the root, which creates the children, which deploy everything else. A new cluster goes from empty to fully configured with a single `kubectl apply`.' },
        { type: 'p', text: '**Sync waves & hooks** control ordering. Resources get an annotation `argocd.argoproj.io/sync-wave: "-1"`; lower waves are applied (and must be healthy) before higher ones, e.g. namespace and CRDs first, then the database, then the app. **Hooks** are Jobs that run at a phase of the sync: `PreSync` (run DB migrations before the new version starts), `PostSync` (smoke tests, a Slack notification), or `SyncFail` (cleanup).' },
        { type: 'code', lang: 'yaml', title: 'run migrations before every sync', code: `
apiVersion: batch/v1
kind: Job
metadata:
  name: migrate
  annotations:
    argocd.argoproj.io/hook: PreSync
    argocd.argoproj.io/hook-delete-policy: HookSucceeded
spec:
  template:
    spec:
      restartPolicy: Never
      containers: [{ name: migrate, image: ghcr.io/acme/checkout:1.5, command: ["./migrate", "up"] }]` },
        { type: 'p', text: '**RBAC & SSO**: Argo CD has its own login, usually wired to your company identity provider via **SSO** (OIDC with Okta, Google, GitHub, or Dex). Its **RBAC** policies map those SSO groups to permissions on **AppProjects**: “team-payments can sync apps in project `payments`, everyone can view”. AppProjects also restrict which repos and which clusters/namespaces an app may deploy to, so one team cannot deploy into another’s namespace.' },
        { type: 'code', lang: 'bash', title: 'argocd-rbac-cm policy (CSV)', code: `
# role, resource, action, object, effect
p, role:payments-dev, applications, sync, payments/*, allow
p, role:payments-dev, applications, get,  */*,        allow
g, acme:payments-team, role:payments-dev     # SSO group -> role` },
      ],
    },
    {
      title: 'Flux',
      subtopics: ['Sources, Kustomizations, HelmReleases', 'Image automation'],
      blocks: [
        { type: 'p', text: '**Flux** is the other major GitOps tool (a CNCF graduated project, like Argo CD). Where Argo CD is one app with a rich UI, Flux is a set of small, composable controllers driven entirely by Kubernetes objects; there is no built-in UI, and everything is configured with YAML or the `flux` CLI. Teams that like “everything is a CRD” tend to pick Flux; teams that want a dashboard for developers tend to pick Argo CD.' },
        { type: 'p', text: 'Flux splits the job in two. **Sources** say *where* to fetch from: a `GitRepository`, `OCIRepository`, `HelmRepository` or S3 `Bucket`, checked on an interval. Then appliers say *what* to do with it: a Flux **Kustomization** (not the same as Kustomize’s file, though it runs Kustomize) applies a path from a source to the cluster, with pruning and health checks; a **HelmRelease** installs and upgrades a Helm chart with given values, and can automatically roll back on failure.' },
        { type: 'code', lang: 'yaml', title: 'Flux: a source and two appliers', code: `
apiVersion: source.toolkit.fluxcd.io/v1
kind: GitRepository
metadata: { name: config, namespace: flux-system }
spec: { url: https://github.com/acme/gitops-config, ref: { branch: main }, interval: 1m }
---
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata: { name: checkout, namespace: flux-system }
spec:
  sourceRef: { kind: GitRepository, name: config }
  path: ./apps/checkout/overlays/prod
  prune: true
  interval: 5m
---
apiVersion: helm.toolkit.fluxcd.io/v2
kind: HelmRelease
metadata: { name: redis, namespace: cache }
spec:
  chart: { spec: { chart: redis, sourceRef: { kind: HelmRepository, name: bitnami } } }
  values: { replica: { replicaCount: 3 } }` },
        { type: 'p', text: '**Image automation** closes the loop without CI touching Git: an `ImageRepository` scans your container registry for new tags, an `ImagePolicy` picks the newest one that matches a rule (e.g. semver `>=1.0.0` or the latest `main-*` build), and an `ImageUpdateAutomation` **commits** the new tag back to the config repo. So a push to the registry becomes a Git commit, which becomes a deploy, and you still have the audit trail. Argo CD has an equivalent add-on called Argo CD Image Updater.' },
        { type: 'code', lang: 'yaml', title: 'mark the line Flux should update', code: `
# apps/checkout/overlays/dev/kustomization.yaml
images:
  - name: ghcr.io/acme/checkout
    newTag: main-4f2a91c # {"$imagepolicy": "flux-system:checkout:tag"}` },
        {
          type: 'compare',
          items: [
            { title: 'Argo CD', points: ['Central app with a web UI', 'Application / ApplicationSet objects', 'Great multi-cluster view from one place', 'SSO + RBAC built in'] },
            { title: 'Flux', points: ['Set of small controllers, CLI-first', 'GitRepository + Kustomization + HelmRelease', 'Native image automation', 'Uses plain Kubernetes RBAC'] },
          ],
        },
      ],
    },
    {
      title: 'Progressive delivery',
      subtopics: ['Argo Rollouts', 'Flagger', 'Automated canary analysis'],
      blocks: [
        { type: 'p', text: 'A Kubernetes rolling update only checks that new Pods *start* and pass readiness. It cannot tell that the new version returns 3% errors or is 200 ms slower. **Progressive delivery** releases a new version to a small slice of real users first, measures it, and only then widens the rollout, automatically rolling back if the numbers look bad. A **canary** sends a growing percentage of traffic to the new version; **blue-green** runs the full new version beside the old one and flips all traffic at once (with instant flip-back).' },
        { type: 'p', text: '**Argo Rollouts** replaces the Deployment with a `Rollout` object that has the same Pod template plus a `strategy` section describing the steps. It controls traffic weights through your ingress or service mesh (NGINX, ALB, Istio, Gateway API) and pauses between steps to run analysis.' },
        { type: 'code', lang: 'yaml', title: 'a canary Rollout', code: `
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata: { name: checkout }
spec:
  replicas: 6
  template: { ... }                  # same Pod template as a Deployment
  strategy:
    canary:
      trafficRouting: { nginx: { stableIngress: checkout } }
      analysis: { templates: [{ templateName: error-rate }] }   # runs in background
      steps:
        - setWeight: 10
        - pause: { duration: 5m }
        - setWeight: 50
        - pause: { duration: 10m }
        # then 100%` },
        { type: 'p', text: '**Automated canary analysis** is the brain: instead of a human watching graphs, an `AnalysisTemplate` runs a query against your metrics (Prometheus, Datadog, New Relic…) every interval and compares it with a threshold. Too many failed measurements and the rollout **aborts**: traffic goes back to stable and the canary Pods are scaled down, usually before most users noticed anything.' },
        { type: 'code', lang: 'yaml', title: 'AnalysisTemplate: error rate under 1%', code: `
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata: { name: error-rate }
spec:
  metrics:
    - name: error-rate
      interval: 1m
      failureLimit: 2                       # 2 bad readings -> abort
      successCondition: result[0] < 0.01
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          query: |
            sum(rate(http_requests_total{app="checkout",version="canary",code=~"5.."}[2m]))
            / sum(rate(http_requests_total{app="checkout",version="canary"}[2m]))` },
        {
          type: 'iso',
          scene: {
            title: 'Canary with automated analysis and rollback',
            nodes: [
              { id: 'ing', kind: 'gateway', x: 0, y: 2.4, label: 'Ingress', sub: 'weighted routing', color: 'orange', desc: 'NGINX / ALB / Istio splits traffic by percentage between the stable and canary Services, as instructed by Argo Rollouts.' },
              { id: 'st', kind: 'container', x: 3, y: 0.6, label: 'stable v1', sub: '6 Pods', color: 'blue', desc: 'The current, known-good version.' },
              { id: 'can', kind: 'container', x: 3, y: 4.2, label: 'canary v2', sub: '1 Pod', color: 'yellow', appear: 1, desc: 'The new version, receiving only a slice of real traffic.' },
              { id: 'ro', kind: 'k8s', x: 6, y: 0.6, label: 'Argo Rollouts', sub: 'controller', color: 'teal', desc: 'Walks through the canary steps, sets traffic weights, and starts AnalysisRuns.' },
              { id: 'prom', kind: 'monitor', x: 6, y: 4.2, label: 'Prometheus', sub: 'error rate, p99', color: 'red', desc: 'Holds request metrics labelled by version, so the canary can be measured separately from stable.' },
            ],
            edges: [{ from: 'ing', to: 'st' }, { from: 'ing', to: 'can' }, { from: 'ro', to: 'ing', dashed: true }, { from: 'ro', to: 'prom', dashed: true }, { from: 'can', to: 'prom', dashed: true }],
            steps: [
              { title: '100% stable', text: 'All users hit v1. Someone merges a change that bumps the image to v2.', flows: [{ from: 'ing', to: 'st', label: '100%' }] },
              { title: 'Canary at 10%', text: 'Argo Rollouts starts one v2 Pod and tells the ingress to send it 10% of requests.', focus: ['ro', 'ing', 'can'], flows: [{ from: 'ro', to: 'ing', label: 'weight 10' }, { from: 'ing', to: 'st', label: '90%' }, { from: 'ing', to: 'can', label: '10%', color: 'yellow' }] },
              { title: 'Analysis passes', text: 'Every minute an AnalysisRun asks Prometheus for the canary’s 5xx rate: 0.2%, under the 1% threshold. The rollout moves on to 50%.', focus: ['ro', 'prom', 'can'], flows: [{ from: 'can', to: 'prom', label: 'metrics' }, { from: 'ro', to: 'prom', label: 'query' }], badges: [{ node: 'prom', text: '5xx 0.2% ✓', tone: 'good' }, { node: 'ro', text: 'step 2/4', tone: 'info' }] },
              { title: 'Trouble at 50%', text: 'Under more load the new version hits a slow query path. Error rate climbs to 4%.', focus: ['ing', 'can', 'prom'], flows: [{ from: 'ing', to: 'st', label: '50%' }, { from: 'ing', to: 'can', label: '50%', color: 'red' }], badges: [{ node: 'prom', text: '5xx 4% ✗', tone: 'bad' }] },
              { title: 'Automatic abort', text: 'Two failed measurements hit `failureLimit`. The rollout aborts: weight goes back to 0 and the canary is scaled down. No human was needed.', focus: ['ro', 'ing', 'can'], down: ['can'], flows: [{ from: 'ro', to: 'ing', label: 'weight 0', color: 'red' }, { from: 'ing', to: 'st', label: '100%', color: 'green' }], badges: [{ node: 'ro', text: 'Degraded · aborted', tone: 'bad' }] },
            ],
          },
        },
        { type: 'p', text: '**Flagger** (from the Flux project) does the same job differently: you keep your normal Deployment, and Flagger creates and manages the canary copy and traffic split for you, using a `Canary` object. It works with service meshes (Istio, Linkerd), ingress controllers and Gateway API, and runs metric checks and webhooks (e.g. load tests) at every step.' },
        { type: 'callout', tone: 'warn', text: 'Canary analysis is only as good as your metrics. You need request metrics **labelled by version** and enough traffic for the numbers to mean something: 10% of 5 requests/minute is not a signal.' },
      ],
    },
    {
      title: 'Environment promotion',
      optional: true,
      subtopics: ['Dev → staging → prod', 'Kargo / promotion pipelines'],
      blocks: [
        { type: 'p', text: 'GitOps tells each environment *what* to run, but something still has to decide *when* a version moves from **dev → staging → prod**. In GitOps, promotion is just a Git change: copy the tested image tag from the staging overlay to the prod overlay. The question is who makes that commit and what checks must pass first (tests green, soak time elapsed, a human approval for prod).' },
        { type: 'p', text: 'Many teams script it in CI (“on success in staging, open a PR bumping prod”). **Kargo** (from the Argo CD creators) makes promotion a first-class object: **Warehouses** watch for new artifacts (images, charts, Git commits) and bundle them into **Freight**; **Stages** (dev, staging, prod) define how to promote Freight (update a tag, open a PR) and which verification must pass before the next Stage can take it.' },
        {
          type: 'iso',
          scene: {
            title: 'Promoting one build through three environments',
            nodes: [
              { id: 'reg', kind: 'bucket', x: 0, y: 2.2, label: 'Registry', sub: 'checkout:1.6', color: 'slate', desc: 'A new image is pushed by CI. Kargo’s Warehouse notices it and creates a Freight bundle.' },
              { id: 'kargo', kind: 'pipeline', x: 2.8, y: 2.2, label: 'Kargo', sub: 'promotion', color: 'purple', desc: 'Promotes Freight from stage to stage by committing to the config repo, only after the previous stage verified it.' },
              { id: 'dev', kind: 'k8s', x: 5.6, y: 0, label: 'dev', sub: 'auto', color: 'green', desc: 'Gets every new build automatically.' },
              { id: 'stg', kind: 'k8s', x: 5.6, y: 2.4, label: 'staging', sub: 'after tests', color: 'yellow', desc: 'Gets a build only after it passed integration tests in dev.' },
              { id: 'prod', kind: 'k8s', x: 5.6, y: 4.8, label: 'prod', sub: 'approval', color: 'red', desc: 'Gets a build after staging soak and a human approval; then a canary handles the actual rollout.' },
              { id: 'git', kind: 'code', x: 8.4, y: 2.4, label: 'Config repo', color: 'teal', desc: 'Each promotion is a commit changing one overlay’s image tag. Argo CD syncs each environment from it.' },
            ],
            edges: [{ from: 'reg', to: 'kargo' }, { from: 'kargo', to: 'git' }, { from: 'git', to: 'dev', dashed: true }, { from: 'git', to: 'stg', dashed: true }, { from: 'git', to: 'prod', dashed: true }],
            steps: [
              { title: 'New Freight', text: 'CI pushes `checkout:1.6`. Kargo bundles it as Freight, ready to promote.', focus: ['reg', 'kargo'], flows: [{ from: 'reg', to: 'kargo', label: '1.6' }] },
              { title: 'Dev: automatic', text: 'Kargo commits `1.6` to the dev overlay; Argo CD syncs dev. Integration tests run there.', focus: ['kargo', 'git', 'dev'], flows: [{ from: 'kargo', to: 'git', label: 'dev → 1.6' }, { from: 'git', to: 'dev' }], badges: [{ node: 'dev', text: 'tests ✓', tone: 'good' }] },
              { title: 'Staging: gated', text: 'Because dev verified it, 1.6 can move to staging. It soaks there for a day under synthetic load.', focus: ['kargo', 'git', 'stg'], flows: [{ from: 'kargo', to: 'git', label: 'staging → 1.6' }, { from: 'git', to: 'stg' }], badges: [{ node: 'stg', text: 'soak 24h', tone: 'info' }] },
              { title: 'Prod: approved', text: 'A human clicks Promote (or approves the PR). The prod overlay changes, Argo CD syncs, and an Argo Rollouts canary takes over.', focus: ['kargo', 'git', 'prod'], flows: [{ from: 'kargo', to: 'git', label: 'prod → 1.6' }, { from: 'git', to: 'prod' }], badges: [{ node: 'prod', text: 'approved', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'key', text: 'Promote the **same immutable artifact** (same image digest) through every environment. Rebuilding per environment means prod runs something staging never tested.' },
      ],
    },
  ],
  sde: [
    'Ship to production by opening a PR against the config repo (or merging one a bot opened); read the Argo CD / Flux UI to see whether your change is Synced and Healthy.',
    'Roll back with `git revert` on the config repo rather than `kubectl rollout undo`, otherwise the GitOps agent will “heal” your rollback away.',
    'Never hot-fix prod with `kubectl edit`; if you must during an incident, follow up with a PR or the change disappears on the next sync.',
    'Expose request metrics labelled by `version` (and keep error/latency SLOs per endpoint) so canary analysis can actually judge your release.',
    'Put DB migrations in a `PreSync` hook or a separate step, and make them backward compatible, since during a canary old and new versions run side by side.',
    'In design reviews, ask: which environments does this go through, what gates promotion, and what metric would trigger an automatic rollback?',
  ],
  project: 'Manage the Kubernetes project above with Argo CD and do a canary release with Argo Rollouts.',
  tools: 'Argo CD, Flux, Argo Rollouts',
};

export default chapter;
