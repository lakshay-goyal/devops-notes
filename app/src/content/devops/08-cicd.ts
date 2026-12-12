import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'cicd',
  track: 'devops',
  order: 8,
  title: 'CI/CD pipelines',
  why: 'Automate build, test, release and deploy on every commit.',
  level: 'Intermediate',
  duration: '3–4 weeks',
  tldr:
    '**CI (Continuous Integration)** means every change is merged often and automatically built and tested, so problems show up in minutes, not at release time. **CD (Continuous Delivery/Deployment)** means every change that passes is packaged and can be (or is) released to production automatically. A **pipeline** is the scripted assembly line that does this, and a **deployment strategy** (rolling, blue-green, canary) decides how new versions replace old ones without users noticing.',
  analogy:
    'A car factory does not build a whole car by hand and test it at the end. Each part is checked at its station as it moves down the assembly line, and a faulty part stops the line immediately. A CI/CD pipeline is that line for code: lint, test, build, scan, ship, each station guarding the next.',
  topics: [
    {
      title: 'Concepts',
      subtopics: ['Continuous Integration', 'Continuous Delivery vs Deployment', 'Pipeline as code', 'Build once, deploy many'],
      blocks: [
        { type: 'p', text: '**Continuous Integration** is a practice before it is a tool: developers merge small changes into the main branch at least daily, and each push automatically runs a build and tests. The goal is that `main` is always in a working state. Without it, teams work on long-lived branches for weeks and then spend days in "merge hell" untangling conflicts and surprise breakages.' },
        { type: 'p', text: '**Continuous Delivery**: every change that passes the pipeline is *releasable*, and getting it to production is a button press (often with a human approval). **Continuous Deployment** goes one step further: no button, every passing change goes to production automatically. Both need strong automated tests; deployment also needs good monitoring and automatic rollback.' },
        {
          type: 'iso',
          scene: {
            title: 'From small merges to production',
            zones: [{ id: 'env', x: 7.2, y: -0.8, w: 2.8, d: 5.4, label: 'Environments', color: 'green' }],
            nodes: [
              { id: 'a', kind: 'user', x: 0, y: 0.2, label: 'Dev A', sub: 'small PR', desc: 'Opens a pull request with a few hours of work.' },
              { id: 'b', kind: 'user', x: 0, y: 3.4, label: 'Dev B', sub: 'small PR', desc: 'Another developer working on the same service in parallel.' },
              { id: 'ci', kind: 'pipeline', x: 2.6, y: 1.8, label: 'CI', sub: 'build + test', color: 'blue', desc: 'Runs automatically on every push and pull request. A red result blocks the merge.' },
              { id: 'main', kind: 'code', x: 5, y: 1.8, label: 'main', sub: 'always green', desc: 'The shared branch. Because each merge is small and tested, it stays deployable.' },
              { id: 'stg', kind: 'server', x: 8.6, y: 0.2, label: 'Staging', desc: 'A production-like environment that gets every merged change automatically.' },
              { id: 'prod', kind: 'server', x: 8.6, y: 3.4, label: 'Production', desc: 'Real users. Reached by a button (delivery) or automatically (deployment).' },
            ],
            edges: [{ from: 'a', to: 'ci' }, { from: 'b', to: 'ci' }, { from: 'ci', to: 'main' }, { from: 'main', to: 'stg' }, { from: 'main', to: 'prod' }],
            steps: [
              { title: 'Small changes, often', text: 'Both developers push small PRs. Each push triggers CI, which builds and runs the test suite in a clean machine.', focus: ['a', 'b', 'ci'], flows: [{ from: 'a', to: 'ci', label: 'push' }, { from: 'b', to: 'ci', label: 'push' }] },
              { title: 'Fast feedback', text: 'Dev B’s change breaks a test. CI goes red within minutes, while the change is fresh in B’s head. The merge is blocked.', focus: ['b', 'ci'], badges: [{ node: 'ci', text: 'B: tests failed', tone: 'bad' }] },
              { title: 'Integrate', text: 'Dev A’s green PR merges into `main`. B fixes the test, goes green, merges too. `main` never breaks.', focus: ['ci', 'main'], flows: [{ from: 'ci', to: 'main', label: 'merge' }], badges: [{ node: 'main', text: 'green', tone: 'good' }] },
              { title: 'Delivery: always releasable', text: 'Every merge is built once and deployed to staging automatically. Production waits for a person to click "deploy".', focus: ['main', 'stg', 'prod'], flows: [{ from: 'main', to: 'stg', label: 'auto' }], badges: [{ node: 'prod', text: 'awaiting approval', tone: 'warn' }] },
              { title: 'Deployment: fully automatic', text: 'With continuous deployment, if staging checks pass the same artifact goes straight to production. Dozens of small releases a day, each easy to roll back.', focus: ['main', 'stg', 'prod'], flows: [{ from: 'main', to: 'stg' }, { from: 'main', to: 'prod', label: 'auto', color: 'green' }], badges: [{ node: 'prod', text: 'deployed', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Pipeline as code**: the pipeline is defined in a file committed with the application (`.github/workflows/ci.yml`, `.gitlab-ci.yml`, `Jenkinsfile`), not clicked together in a web UI. So pipeline changes are reviewed in PRs, versioned, and every branch can carry its own pipeline tweaks.' },
        { type: 'p', text: '**Build once, deploy many**: build the artifact (e.g. Docker image `api:sha-a1b2c3`) **one** time, then promote that exact artifact through dev → staging → prod, changing only configuration (environment variables, secrets). Rebuilding for each environment risks shipping something different from what you tested: a dependency may have changed in between.' },
        { type: 'callout', tone: 'key', text: 'CI is about **merging small changes often with automated tests**. A Jenkins server running nightly builds on month-old branches is not CI.' },
      ],
    },
    {
      title: 'CI tools',
      subtopics: ['GitHub Actions', 'GitLab CI', 'Jenkins (pipelines, agents, shared libraries)', 'CircleCI', 'Azure DevOps', 'Tekton'],
      blocks: [
        { type: 'p', text: 'All CI tools share the same model: a **trigger** (push, PR, schedule, tag) starts a **pipeline** made of **jobs/stages** made of **steps** (shell commands or reusable actions), running on **runners/agents** (machines that do the work). They differ in where they run and how you extend them. Pick whatever matches where your code lives; the concepts transfer.' },
        {
          type: 'table',
          head: ['Tool', 'Config', 'Key ideas', 'Typical user'],
          rows: [
            ['**GitHub Actions**', '`.github/workflows/*.yml`', 'Workflows → jobs → steps; huge marketplace of reusable **actions** (`uses: actions/checkout@v4`); GitHub-hosted or self-hosted runners', 'Anything on GitHub'],
            ['**GitLab CI**', '`.gitlab-ci.yml`', '`stages:` run in order, jobs in a stage run in parallel; GitLab Runners; built-in registry, environments, security scans', 'GitLab users, self-hosted shops'],
            ['**Jenkins**', '`Jenkinsfile` (Groovy)', 'Oldest and most flexible; **pipelines** (declarative/scripted), **agents** (worker nodes, often K8s pods), **shared libraries** (reusable Groovy code across repos); 1800+ plugins, but you run and patch it', 'Large enterprises, legacy'],
            ['**CircleCI**', '`.circleci/config.yml`', 'SaaS, fast, **orbs** (reusable config packages), strong caching and parallel test splitting', 'Startups wanting speed'],
            ['**Azure DevOps**', '`azure-pipelines.yml`', 'Pipelines + Boards + Repos + Artifacts in one suite; stages, environments, approvals', 'Microsoft/Azure shops'],
            ['**Tekton**', 'Kubernetes CRDs (YAML)', 'Cloud-native: each **Task** step runs as a container in a pod; Pipelines chain Tasks', 'Platform teams building CI on Kubernetes'],
          ],
        },
        { type: 'code', lang: 'groovy', title: 'Jenkinsfile: same idea, Groovy syntax', code: `
@Library('company-shared-lib') _      // shared library: reusable steps
pipeline {
  agent { label 'linux' }             // run on an agent with this label
  stages {
    stage('Test')  { steps { sh 'make test' } }
    stage('Build') { steps { sh 'docker build -t api:$GIT_COMMIT .' } }
    stage('Deploy') {
      when { branch 'main' }
      steps { deployToStaging('api') } // function from the shared library
    }
  }
}` },
        { type: 'callout', tone: 'sde', text: 'You will spend most CI time reading logs of a failed job. Learn to re-run a job with debug logging, to SSH/attach into a runner if your tool allows (`tmate`, GitLab debug terminal), and to reproduce the step locally with the same container image.' },
      ],
    },
    {
      title: 'Pipeline stages',
      subtopics: ['Lint & static checks', 'Unit / integration / e2e tests', 'Build & package', 'Security scans', 'Deploy & smoke tests'],
      blocks: [
        { type: 'p', text: 'A typical pipeline orders its stages from **cheapest and fastest** to **slowest and most expensive**, so it fails as early as possible. A typo should fail in 20 seconds at the lint stage, not after a 15-minute build.' },
        {
          type: 'iso',
          scene: {
            title: 'One commit through the pipeline',
            caption: 'Each stage is a gate: fail here, and nothing after it runs.',
            zones: [{ id: 'envs', x: 5.6, y: 3.6, w: 5.6, d: 2.6, label: 'Deploy targets', color: 'green' }],
            nodes: [
              { id: 'git', kind: 'code', x: 0, y: 1.6, label: 'git push', sub: 'commit a1b2c3', desc: 'A merge to `main` (or a PR) triggers the pipeline via a webhook.' },
              { id: 'lint', kind: 'pipeline', x: 2.4, y: 1.6, label: 'Lint + tests', sub: 'unit, integration', color: 'blue', desc: 'Formatter, linter, type-checker, then unit and integration tests. The fast gate.' },
              { id: 'build', kind: 'box', x: 4.8, y: 1.6, label: 'Build', sub: 'docker build', color: 'orange', desc: 'Compiles and packages the app into a versioned artifact: image `api:sha-a1b2c3`.' },
              { id: 'scan', kind: 'firewall', x: 7.2, y: 1.6, label: 'Security scan', sub: 'SAST, deps, image', color: 'red', desc: 'Scans source code, dependencies and the image for known vulnerabilities and leaked secrets.' },
              { id: 'reg', kind: 'bucket', x: 9.6, y: 1.6, label: 'Registry', sub: 'api:sha-a1b2c3', desc: 'Stores the tested, scanned artifact. Everything downstream pulls from here.' },
              { id: 'stg', kind: 'server', x: 7, y: 4.8, label: 'Staging', sub: 'e2e + smoke', desc: 'Production-like environment where e2e and smoke tests run against the real deployment.' },
              { id: 'prod', kind: 'server', x: 9.8, y: 4.8, label: 'Production', desc: 'Receives the same image after staging passes.' },
            ],
            edges: [{ from: 'git', to: 'lint' }, { from: 'lint', to: 'build' }, { from: 'build', to: 'scan' }, { from: 'scan', to: 'reg' }, { from: 'reg', to: 'stg' }, { from: 'reg', to: 'prod' }],
            steps: [
              { title: 'Trigger', text: 'A merge to `main` fires a webhook. The CI system checks out commit `a1b2c3` on a fresh runner.', focus: ['git', 'lint'], flows: [{ from: 'git', to: 'lint', label: 'webhook' }] },
              { title: 'Lint & tests', text: 'Linter, type-checker and ~2,000 unit tests run in parallel in 3 minutes. Integration tests spin up Postgres in a container.', focus: ['lint'], badges: [{ node: 'lint', text: 'pass · 3 min', tone: 'good' }] },
              { title: 'Build & package', text: 'The app is built once into image `api:sha-a1b2c3`. This is the only time it is ever built.', focus: ['lint', 'build'], flows: [{ from: 'lint', to: 'build', label: 'ok' }], badges: [{ node: 'build', text: 'sha-a1b2c3', tone: 'info' }] },
              { title: 'Security scans', text: 'SAST checks the code, SCA checks dependencies, Trivy checks the image, gitleaks checks for secrets. A CRITICAL finding fails here.', focus: ['build', 'scan'], flows: [{ from: 'build', to: 'scan', label: 'image' }], badges: [{ node: 'scan', text: '0 critical', tone: 'good' }] },
              { title: 'Publish', text: 'Only a fully green artifact is pushed to the registry.', focus: ['scan', 'reg'], flows: [{ from: 'scan', to: 'reg', label: 'push' }] },
              { title: 'Deploy to staging + smoke test', text: 'Staging pulls the image and deploys it. Smoke tests hit `/healthz` and a few key flows (login, checkout) to confirm it really works.', focus: ['reg', 'stg'], flows: [{ from: 'reg', to: 'stg', label: 'deploy' }], badges: [{ node: 'stg', text: 'smoke ok', tone: 'good' }] },
              { title: 'Promote to production', text: 'The same image goes to production, followed by the same smoke tests. If they fail, the pipeline rolls back automatically.', focus: ['reg', 'prod'], flows: [{ from: 'reg', to: 'prod', label: 'same image', color: 'green' }], badges: [{ node: 'prod', text: 'live', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Stage', 'What runs', 'Catches'],
          rows: [
            ['**Lint & static checks**', 'Formatters (`prettier`, `black`), linters (`eslint`, `ruff`, `golangci-lint`), type checks (`tsc`, `mypy`)', 'Style drift, obvious bugs, type errors, in seconds'],
            ['**Unit tests**', 'Test single functions/classes, no network or DB', 'Logic bugs; must be fast (seconds to minutes)'],
            ['**Integration tests**', 'Test your code with real dependencies (DB, Redis) often via containers', 'Wrong SQL, serialisation, config mistakes'],
            ['**E2E tests**', 'Drive the deployed app like a user (Playwright, Cypress)', 'Broken user journeys; slow and flaky, so keep few'],
            ['**Build & package**', 'Compile, bundle, `docker build`, tag with SHA', 'Build breakage; produces the single artifact'],
            ['**Security scans**', 'SAST (Semgrep, CodeQL), SCA (Dependabot, Snyk), image scan (Trivy), secret scan (gitleaks)', 'Vulnerable code/deps, leaked keys'],
            ['**Deploy & smoke tests**', 'Roll out, then a handful of quick checks against the live environment', 'Bad config, missing env vars, broken migrations'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Keep the main pipeline under ~10 minutes. Slow pipelines get bypassed. Run lint and unit tests in parallel, cache dependencies, and move very slow suites (full e2e, load tests) to a nightly or pre-release pipeline.' },
      ],
    },
    {
      title: 'Deployment strategies',
      subtopics: ['Rolling', 'Blue-green', 'Canary', 'Recreate', 'A/B testing', 'Shadow / dark launch', 'Feature flags'],
      blocks: [
        { type: 'p', text: 'A deployment strategy answers: **how do we swap old servers for new ones without downtime, and how quickly can we undo it?** Each strategy trades speed, cost (extra servers) and risk (how many users see a bad version).' },
        { type: 'p', text: '**Rolling**: replace instances a few at a time. The load balancer stops sending traffic to one old instance (draining), it is replaced by a new one, health checks pass, and the next one goes. No extra servers needed, and it is the Kubernetes default. Downside: for a while **both versions serve traffic**, so they must be compatible, and rolling back means rolling forward again.' },
        {
          type: 'iso',
          scene: {
            title: 'Rolling update: one instance at a time',
            nodes: [
              { id: 'lb', kind: 'lb', x: 0, y: 1.6, label: 'Load balancer', color: 'teal', desc: 'Sends traffic only to instances that pass health checks.' },
              { id: 's1', kind: 'server', x: 3.4, y: 0.2, label: 'Instance 1', desc: 'One of four replicas of the service.' },
              { id: 's2', kind: 'server', x: 3.4, y: 3, label: 'Instance 2', desc: 'One of four replicas of the service.' },
              { id: 's3', kind: 'server', x: 6.2, y: 0.2, label: 'Instance 3', desc: 'One of four replicas of the service.' },
              { id: 's4', kind: 'server', x: 6.2, y: 3, label: 'Instance 4', desc: 'One of four replicas of the service.' },
            ],
            edges: [{ from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }, { from: 'lb', to: 's4' }],
            steps: [
              { title: 'All on v1', text: 'Four instances run v1 and share the traffic.', flows: [{ from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }, { from: 'lb', to: 's4' }], badges: [{ node: 's1', text: 'v1', tone: 'info' }, { node: 's2', text: 'v1', tone: 'info' }, { node: 's3', text: 'v1', tone: 'info' }, { node: 's4', text: 'v1', tone: 'info' }] },
              { title: 'Drain and replace #1', text: 'Instance 1 is taken out of the LB (in-flight requests finish), stopped and replaced with v2. The other three carry the load.', down: ['s1'], flows: [{ from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }, { from: 'lb', to: 's4' }], badges: [{ node: 's1', text: 'updating', tone: 'warn' }] },
              { title: 'Mixed versions', text: 'Instance 1 passes health checks on v2 and rejoins. Now #2 is replaced. **v1 and v2 serve users at the same time.**', down: ['s2'], flows: [{ from: 'lb', to: 's1' }, { from: 'lb', to: 's3' }, { from: 'lb', to: 's4' }], badges: [{ node: 's1', text: 'v2', tone: 'good' }, { node: 's2', text: 'updating', tone: 'warn' }, { node: 's3', text: 'v1', tone: 'info' }, { node: 's4', text: 'v1', tone: 'info' }] },
              { title: 'Keep rolling', text: '#3 and #4 follow the same way. Settings like `maxUnavailable: 1, maxSurge: 1` control how many go at once.', down: ['s4'], flows: [{ from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }], badges: [{ node: 's1', text: 'v2', tone: 'good' }, { node: 's2', text: 'v2', tone: 'good' }, { node: 's3', text: 'v2', tone: 'good' }, { node: 's4', text: 'updating', tone: 'warn' }] },
              { title: 'Done', text: 'All four on v2 with zero downtime and no extra servers. If v2 is bad, you roll back the same slow way, instance by instance.', flows: [{ from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }, { from: 'lb', to: 's4' }], badges: [{ node: 's1', text: 'v2', tone: 'good' }, { node: 's2', text: 'v2', tone: 'good' }, { node: 's3', text: 'v2', tone: 'good' }, { node: 's4', text: 'v2', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Blue-green**: run two complete environments. **Blue** serves users with v1; you deploy v2 to the idle **green** environment, test it privately, then flip the router so all traffic goes to green at once. Rollback is instant: flip back. The cost is double the servers during the release, and the shared database must work with both versions.' },
        {
          type: 'iso',
          scene: {
            title: 'Blue-green: flip all traffic at once',
            zones: [
              { id: 'bz', x: 2.4, y: -0.9, w: 5.2, d: 1.8, label: 'Blue (v1)', color: 'blue' },
              { id: 'gz', x: 2.4, y: 2.5, w: 5.2, d: 1.8, label: 'Green (v2)', color: 'green', appear: 1 },
            ],
            nodes: [
              { id: 'r', kind: 'lb', x: -0.2, y: 1.6, label: 'Router', sub: 'LB / DNS', color: 'teal', desc: 'Points at exactly one environment. Switching is a single config change (target group, DNS record, or K8s Service selector).' },
              { id: 'b1', kind: 'server', x: 3.4, y: 0, label: 'Blue 1', color: 'blue', desc: 'Current production, version 1.' },
              { id: 'b2', kind: 'server', x: 6, y: 0, label: 'Blue 2', color: 'blue', desc: 'Current production, version 1.' },
              { id: 'g1', kind: 'server', x: 3.4, y: 3.4, label: 'Green 1', color: 'green', appear: 1, desc: 'New version 2, deployed next to blue but receiving no user traffic yet.' },
              { id: 'g2', kind: 'server', x: 6, y: 3.4, label: 'Green 2', color: 'green', appear: 1, desc: 'New version 2.' },
              { id: 'db', kind: 'db', x: 9, y: 1.7, label: 'Shared DB', desc: 'Both environments use the same database, so schema changes must be backward compatible.' },
              { id: 'qa', kind: 'user', x: 0.4, y: 4.6, label: 'Smoke tests', appear: 2, desc: 'Automated tests (or QA) hitting green through a private URL before any user does.' },
            ],
            edges: [{ from: 'r', to: 'b1' }, { from: 'r', to: 'b2' }, { from: 'r', to: 'g1' }, { from: 'r', to: 'g2' }, { from: 'b2', to: 'db' }, { from: 'g2', to: 'db' }, { from: 'qa', to: 'g1', dashed: true }],
            steps: [
              { title: 'Blue is live', text: 'All user traffic goes to blue (v1).', flows: [{ from: 'r', to: 'b1' }, { from: 'r', to: 'b2' }, { from: 'b2', to: 'db' }], badges: [{ node: 'r', text: '→ blue', tone: 'info' }] },
              { title: 'Deploy v2 to green', text: 'A full copy of the environment starts with v2. Users are unaffected.', focus: ['g1', 'g2'], flows: [{ from: 'r', to: 'b1' }, { from: 'r', to: 'b2' }], badges: [{ node: 'g1', text: 'v2 starting', tone: 'info' }] },
              { title: 'Test green privately', text: 'Smoke tests run against green through an internal URL. Only if they pass do we continue.', focus: ['qa', 'g1', 'g2'], flows: [{ from: 'qa', to: 'g1', label: 'tests' }], badges: [{ node: 'g1', text: 'tests pass', tone: 'good' }] },
              { title: 'Flip', text: 'The router switches to green. 100% of new requests now hit v2, instantly.', focus: ['r', 'g1', 'g2'], flows: [{ from: 'r', to: 'g1', color: 'green' }, { from: 'r', to: 'g2', color: 'green' }, { from: 'g2', to: 'db' }], badges: [{ node: 'r', text: '→ green', tone: 'good' }] },
              { title: 'Instant rollback', text: 'Errors spike? Flip the router back to blue, which is still running v1. Recovery takes seconds. Once green is trusted, blue is torn down or becomes the next release target.', focus: ['r', 'b1', 'b2'], down: ['g1', 'g2'], flows: [{ from: 'r', to: 'b1', color: 'blue' }, { from: 'r', to: 'b2', color: 'blue' }], badges: [{ node: 'r', text: '→ blue', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Canary**: release v2 to a small slice of traffic first (1–5%), compare its error rate and latency with v1, then increase step by step (25%, 50%, 100%). If metrics get worse, send the slice back to v1. Only a few users ever see a bad release. Tools like Argo Rollouts, Flagger, AWS CodeDeploy and service meshes automate the steps and the metric checks.' },
        {
          type: 'iso',
          scene: {
            title: 'Canary: shift traffic gradually, watch metrics',
            nodes: [
              { id: 'lb', kind: 'lb', x: 0, y: 2, label: 'Weighted LB', color: 'teal', desc: 'Splits traffic by percentage between the stable and canary versions.' },
              { id: 'st', kind: 'server', x: 3.4, y: 0.4, label: 'Stable pool', sub: 'v1 × 10', color: 'blue', desc: 'The current version, still serving most users.' },
              { id: 'cn', kind: 'server', x: 3.4, y: 3.6, label: 'Canary', sub: 'v2 × 1', color: 'yellow', desc: 'A small number of instances running the new version.' },
              { id: 'mon', kind: 'monitor', x: 6.6, y: 2, label: 'Metrics', sub: 'errors, p99', desc: 'Compares the canary’s error rate and latency against stable. Automated analysis decides promote or abort.' },
            ],
            edges: [{ from: 'lb', to: 'st' }, { from: 'lb', to: 'cn' }, { from: 'st', to: 'mon', dashed: true }, { from: 'cn', to: 'mon', dashed: true }],
            steps: [
              { title: '5% to the canary', text: 'One v2 instance gets 5% of requests. 95% still go to v1.', flows: [{ from: 'lb', to: 'st', label: '95%' }, { from: 'lb', to: 'cn', label: '5%', color: 'yellow' }], badges: [{ node: 'cn', text: '5%', tone: 'info' }] },
              { title: 'Compare metrics', text: 'For 10 minutes, the analysis compares v2 against v1: error rate 0.2% vs 0.2%, p99 180 ms vs 175 ms. Healthy.', focus: ['st', 'cn', 'mon'], flows: [{ from: 'st', to: 'mon' }, { from: 'cn', to: 'mon' }], badges: [{ node: 'mon', text: 'canary OK', tone: 'good' }] },
              { title: 'Step up: 25% → 50%', text: 'More canary instances are added and the weight increases, with a check after each step.', flows: [{ from: 'lb', to: 'st', label: '50%' }, { from: 'lb', to: 'cn', label: '50%', color: 'yellow' }], badges: [{ node: 'cn', text: '50%', tone: 'info' }] },
              { title: 'If it goes wrong', text: 'Had v2 shown 5% errors, the analysis would abort: weight back to 0%, canary removed. Only a small slice of users ever saw the errors.', focus: ['cn', 'mon', 'lb'], down: ['cn'], flows: [{ from: 'lb', to: 'st', label: '100%' }], badges: [{ node: 'mon', text: 'errors 5%: abort', tone: 'bad' }] },
              { title: 'Promote', text: 'In the good case, v2 reaches 100% and becomes the new stable version.', flows: [{ from: 'lb', to: 'cn', label: '100%', color: 'green' }], badges: [{ node: 'cn', text: 'promoted', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Strategy', 'How', 'Downtime', 'Extra cost', 'Rollback'],
          rows: [
            ['**Recreate**', 'Stop all v1, then start all v2', 'Yes (short)', 'None', 'Redeploy v1'],
            ['**Rolling**', 'Replace a few instances at a time', 'No', 'None / small surge', 'Roll again (slow)'],
            ['**Blue-green**', 'Full parallel env, flip router', 'No', '2× during release', 'Instant flip'],
            ['**Canary**', 'Small % first, grow by metrics', 'No', 'Small', 'Fast, few users hit'],
            ['**A/B testing**', 'Route by user segment to compare **business** outcomes', 'No', 'Small', 'Turn off variant'],
            ['**Shadow / dark launch**', 'Copy real traffic to v2, discard its responses', 'No', 'Extra compute', 'Nothing to roll back'],
          ],
        },
        { type: 'p', text: '**Recreate** is the simplest: stop everything old, start everything new. You accept a short outage; it is fine for internal tools, or required when two versions must never run together. **A/B testing** looks like a canary, but the goal differs: you route specific users (by cookie, country, account) to variant B to measure a product metric (sign-ups, clicks), not to check for bugs. **Shadow (dark) launch** mirrors real production requests to the new version in the background; users only ever get v1’s answer, while you compare v2’s results and performance under real load. Great for rewrites (e.g. a new search engine) with zero user risk; be careful with requests that write data or send emails.' },
        { type: 'p', text: '**Feature flags** separate **deploying** code from **releasing** a feature. New code ships turned off behind an `if`; a flag service (LaunchDarkly, Unleash, Flagsmith, or a config table) turns it on for internal users, then 10% of customers, then everyone, with no redeploy. If something breaks, flip the flag off in seconds. Flags also make trunk-based development possible: unfinished work can be merged safely because it is hidden.' },
        { type: 'code', lang: 'typescript', title: 'a feature flag in code', code: `
// deploy today, release when the flag is turned on (per user, gradual %)
if (flags.isEnabled('new-checkout', { userId: user.id, country: user.country })) {
  return renderNewCheckout(cart);
}
return renderOldCheckout(cart);   // delete this branch once 100% rolled out` },
        { type: 'callout', tone: 'warn', text: 'Feature flags are technical debt with an expiry date. Each flag doubles the code paths to test. Remove a flag once it is fully rolled out.' },
      ],
    },
    {
      title: 'Pipeline practices',
      subtopics: ['Caching dependencies', 'Matrix builds', 'Secrets in CI', 'Environments & approvals', 'Reusable workflows / templates', 'Rollbacks'],
      blocks: [
        { type: 'p', text: 'Once a pipeline works, these practices make it fast, safe and maintainable. Most are a few lines of YAML.' },
        { type: 'code', lang: 'yaml', title: 'GitHub Actions: cache, matrix, secrets, environment approval', code: `
name: ci
on: { push: { branches: [main] }, pull_request: {} }
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix: { node: [20, 22] }          # matrix: run the job once per version
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "\${{ matrix.node }}", cache: npm }   # caches ~/.npm by lockfile hash
      - run: npm ci && npm test

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    environment: production               # requires a reviewer to approve in the UI
    runs-on: ubuntu-latest
    permissions: { id-token: write }      # OIDC: short-lived cloud creds, no stored keys
    steps:
      - uses: aws-actions/configure-aws-credentials@v4
        with: { role-to-assume: "\${{ vars.DEPLOY_ROLE_ARN }}", aws-region: eu-west-1 }
      - run: ./deploy.sh "\${{ github.sha }}"
        env: { SLACK_TOKEN: "\${{ secrets.SLACK_TOKEN }}" }   # masked in logs` },
        {
          type: 'list',
          items: [
            '**Caching dependencies**: downloading `node_modules`, Maven or pip packages on every run is slow. Cache them keyed on a hash of the lockfile: the cache is reused until dependencies change. Also cache Docker layers (`--cache-from`, BuildKit cache) so image builds reuse unchanged layers.',
            '**Matrix builds**: run the same job across combinations (Node 20 and 22, Linux and Windows, Postgres 15 and 16) in parallel, from one definition. Essential for libraries that support several versions.',
            '**Secrets in CI**: store tokens in the CI’s secret store (never in the repo); they are injected as env vars and masked in logs. Better still, use **OIDC federation**: the CI job proves its identity to AWS/GCP/Azure and gets short-lived credentials, so there is no long-lived key to leak. Never expose secrets to pipelines triggered by forks.',
            '**Environments & approvals**: model dev/staging/prod as named environments with their own secrets and protection rules: only `main` may deploy to prod, a named reviewer must approve, maybe only during business hours.',
            '**Reusable workflows / templates**: 50 repos with copy-pasted YAML drift apart. Put the standard pipeline in one place (GitHub reusable workflows `uses: org/ci/.github/workflows/node.yml@v3`, GitLab `include:` templates, Jenkins shared libraries) and let repos call it with parameters.',
            '**Rollbacks**: a rollback should be a one-click (or automatic) redeploy of the previous known-good artifact, not a revert-and-rebuild. That is only possible because of build-once and immutable tags. Practise it before you need it, and remember database changes may not roll back (see migrations below).',
          ],
        },
        { type: 'callout', tone: 'sde', text: 'If CI suddenly slows from 5 to 15 minutes, the cache key probably changed or the cache was evicted. Check the "cache restore" step logs first.' },
      ],
    },
    {
      title: 'Testing knowledge',
      subtopics: ['Test pyramid', 'Contract testing', 'Load testing (k6, JMeter)', 'Code coverage'],
      blocks: [
        { type: 'p', text: 'A pipeline is only as trustworthy as its tests. The **test pyramid** is a rule of thumb for the mix: **many** fast unit tests at the bottom, **fewer** integration tests in the middle, **very few** slow end-to-end tests at the top. Unit tests run in milliseconds and pinpoint the broken function; e2e tests are slow, flaky and tell you only that "something in checkout broke". An upside-down pyramid ("ice-cream cone") with mostly manual or e2e tests makes CI slow and unreliable.' },
        {
          type: 'table',
          head: ['Level', 'How many', 'Speed', 'What it proves'],
          rows: [
            ['Unit', 'Thousands', 'ms each', 'One function/class behaves correctly'],
            ['Integration', 'Hundreds', 'seconds', 'Your code works with a real DB / queue / HTTP client'],
            ['Contract', 'Dozens', 'seconds', 'Two services agree on the API shape, without running both'],
            ['E2E', 'Handful', 'minutes', 'Key user journeys work in a deployed system'],
          ],
        },
        { type: 'p', text: '**Contract testing** solves a microservice problem: how do you know your change to the Orders API will not break the Billing service, without spinning up all 30 services? The consumer (Billing) writes down what it expects ("GET /orders/1 returns `id` and `total`") as a **contract**. The provider’s CI verifies it still satisfies every consumer’s contract. Pact is the usual tool.' },
        { type: 'p', text: '**Load testing** checks how the system behaves under expected and peak traffic: latency percentiles, error rates and where it breaks. **k6** scripts tests in JavaScript and fits nicely into CI; **JMeter** is the older, GUI-based Java tool. Run against a production-like environment, never blindly against prod.' },
        { type: 'code', lang: 'javascript', title: 'k6: 50 virtual users for 1 minute, fail if p95 > 300 ms', code: `
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 50, duration: '1m',
  thresholds: { http_req_duration: ['p(95)<300'], http_req_failed: ['rate<0.01'] },
};

export default function () {
  const res = http.get('https://staging.example.com/api/products');
  check(res, { 'status 200': (r) => r.status === 200 });
}` },
        { type: 'p', text: '**Code coverage** measures which lines (or branches) your tests executed. It is useful for spotting completely untested code, and many teams fail CI if coverage drops on changed lines. But 100% coverage does not mean correct: a test can run every line and assert nothing. Treat ~70–80% with good assertions as healthy, and look at coverage of the risky code, not the number.' },
        { type: 'callout', tone: 'key', text: 'Fast, reliable tests are what make continuous delivery safe. A flaky test that people "just re-run" trains everyone to ignore red builds: fix or quarantine it.' },
      ],
    },
    {
      title: 'Database migrations',
      optional: true,
      subtopics: ['Flyway', 'Liquibase', 'Backward-compatible schema changes'],
      blocks: [
        { type: 'p', text: 'Code deploys are easy to roll back; database changes are not. A **migration** is a versioned script that changes the schema (`V7__add_email_to_users.sql`). Migration tools record which scripts have already run in a table, and apply only the new ones, in order, as a pipeline step. **Flyway** uses plain numbered SQL files; **Liquibase** uses changelogs (XML/YAML/SQL) with rollback definitions and database-agnostic changes. Frameworks have their own too (Rails, Django, Alembic, Prisma).' },
        { type: 'code', lang: 'sql', title: 'Flyway: files named by version, run once each', code: `
-- V7__add_email_column.sql      (expand: additive, old code ignores it)
ALTER TABLE users ADD COLUMN email TEXT NULL;

-- V8__backfill_email.sql
UPDATE users SET email = legacy_contact WHERE email IS NULL;

-- V9__drop_legacy_contact.sql   (contract: only after no code reads it)
ALTER TABLE users DROP COLUMN legacy_contact;` },
        { type: 'p', text: '**Backward-compatible schema changes** matter because during a rolling, blue-green or canary deploy, **old and new code run against the same database at the same time**. Use the **expand → migrate → contract** pattern: (1) *expand*: add new columns/tables without removing anything, so old code keeps working; (2) deploy code that writes both and reads the new one, backfill data; (3) *contract*: once no running code uses the old column, drop it in a later release. Never rename or drop a column in the same deploy as the code change.' },
        { type: 'callout', tone: 'warn', text: 'A migration like `ALTER TABLE` on a 100M-row table can lock it for minutes. Check how your database handles it (Postgres `ADD COLUMN` with no default is instant; adding an index needs `CREATE INDEX CONCURRENTLY`).' },
      ],
    },
  ],
  sde: [
    'Keep PRs small and merge daily; when CI is red on `main`, fixing it is everyone’s top priority.',
    'Read your team’s pipeline file end to end once: know which stage runs which tests, where the image is built, and how a deploy is triggered and rolled back.',
    'Wrap risky features in feature flags so you can merge early and release (or kill) them without a deploy.',
    'Write migrations in expand → contract steps so old and new code can share the DB during rolling or canary deploys.',
    'During a canary or rollout, watch the error-rate and latency dashboards for your service; know the one command or button that rolls back.',
    'Add contract tests when you own an API other services call, and a small k6 test for endpoints with latency SLOs.',
    'Never paste secrets into pipeline YAML; use the secret store or OIDC, and check that logs do not print them.',
  ],
  project: 'Pipeline that lints, tests, builds a Docker image, scans it, pushes to a registry and deploys to a VM on merge to main.',
  tools: 'GitHub Actions, GitLab CI, Jenkins, k6',
};

export default chapter;
