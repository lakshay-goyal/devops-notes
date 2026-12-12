import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'devsecops',
  track: 'devops',
  order: 15,
  title: 'DevSecOps & security',
  why: 'Security built into every step, not bolted on at the end.',
  level: 'Advanced',
  duration: '4 weeks',
  tldr:
    'DevSecOps means security checks run **automatically, at every step, owned by the same team that writes the code**, instead of a security review the week before launch. Scanners look at your code, dependencies, containers and Terraform on every pull request; secrets live in a vault, not in Git; images are signed so the cluster only runs what your pipeline built; and identity (who or what is calling) replaces “inside the network = trusted”. The goal is not zero risk, it is catching problems when they are cheapest to fix: in the PR.',
  analogy:
    'Old-style security is a single inspector at the factory gate checking finished cars. DevSecOps puts quality checks at every station on the assembly line, gives each worker a checklist, and stamps every car with a tamper-proof seal so the showroom can refuse anything that did not come off the real line.',
  topics: [
    {
      title: 'Foundations',
      subtopics: ['Shift-left security', 'Threat modelling (STRIDE)', 'OWASP Top 10', 'CIA triad', 'Zero trust'],
      blocks: [
        { type: 'p', text: '**Shift-left security** means moving security checks *earlier* (to the left) in the software timeline: design → code → build → deploy → run. A SQL injection caught by a linter in your editor costs minutes; the same bug found by a pen-tester costs days; found by an attacker, it costs a breach. In practice: security tools in the IDE and pre-commit hooks, scanners in every CI run that comment on the PR, and policies that block unsafe deploys automatically.' },
        {
          type: 'iso',
          scene: {
            title: 'A shift-left pipeline: every stage has a guard',
            caption: 'Each check runs automatically and fails fast, so problems are fixed in the PR, not in production.',
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 2.4, label: 'Developer', desc: 'Writes code and opens a pull request. Gets feedback from every scanner as PR comments.' },
              { id: 'pr', kind: 'code', x: 2.4, y: 2.4, label: 'Pull request', sub: 'pre-commit hooks', color: 'slate', desc: 'Source code plus a pre-commit hook running gitleaks locally, so secrets never even reach the remote.' },
              { id: 'sast', kind: 'tool', x: 4.8, y: 0, label: 'SAST + secrets', sub: 'Semgrep · gitleaks', color: 'orange', desc: 'Reads source code for dangerous patterns (injection, weak crypto) and scans for leaked credentials.' },
              { id: 'sca', kind: 'tool', x: 4.8, y: 2.4, label: 'SCA', sub: 'Snyk · Dependabot', color: 'purple', desc: 'Checks every open-source dependency (and its dependencies) against known-vulnerability databases.' },
              { id: 'build', kind: 'pipeline', x: 4.4, y: 5.2, label: 'Build + scan', sub: 'Trivy image scan', color: 'blue', desc: 'Builds the container image and scans OS packages and libraries inside it for CVEs and misconfigurations.' },
              { id: 'sbom', kind: 'doc', x: 7.6, y: 1.2, label: 'SBOM', sub: 'Syft · CycloneDX', color: 'teal', desc: 'A machine-readable list of every component in the image, attached to it as an attestation.' },
              { id: 'sign', kind: 'lock', x: 7.6, y: 3.8, label: 'cosign sign', sub: 'keyless (OIDC)', color: 'green', desc: 'Signs the image digest (and attests SBOM + provenance) using the CI job’s identity via Sigstore.' },
              { id: 'reg', kind: 'bucket', x: 10.6, y: 1.8, label: 'Registry', sub: 'image + sigs', color: 'slate', desc: 'Stores the image alongside its signature and attestations. The cluster will verify them before running it.' },
            ],
            edges: [{ from: 'dev', to: 'pr' }, { from: 'pr', to: 'sast' }, { from: 'pr', to: 'sca' }, { from: 'pr', to: 'build' }, { from: 'build', to: 'sbom' }, { from: 'build', to: 'sign' }, { from: 'sign', to: 'reg' }, { from: 'sbom', to: 'reg' }],
            steps: [
              { title: 'Secret caught locally', text: 'The developer accidentally pastes an AWS key. The gitleaks pre-commit hook blocks the commit before it ever leaves the laptop.', focus: ['dev', 'pr'], flows: [{ from: 'dev', to: 'pr', label: 'git commit' }], badges: [{ node: 'pr', text: 'secret blocked', tone: 'bad' }] },
              { title: 'SAST on the PR', text: 'Semgrep flags `f"SELECT … {user_input}"` as SQL injection and comments on the exact line. The fix (a parameterised query) takes two minutes.', focus: ['pr', 'sast'], flows: [{ from: 'pr', to: 'sast', label: 'scan code' }], badges: [{ node: 'sast', text: '1 high', tone: 'warn' }] },
              { title: 'SCA on dependencies', text: 'A transitive dependency has a critical CVE. The check fails; Dependabot/Renovate opens a PR bumping it to the patched version.', focus: ['pr', 'sca'], flows: [{ from: 'pr', to: 'sca', label: 'lockfile' }], badges: [{ node: 'sca', text: 'CVE critical ✗', tone: 'bad' }] },
              { title: 'Build & image scan', text: 'With checks green, CI builds the image. Trivy scans the OS packages; only unfixed low-severity findings remain, which policy allows.', focus: ['pr', 'build'], flows: [{ from: 'pr', to: 'build', label: 'docker build' }], badges: [{ node: 'build', text: '0 critical', tone: 'good' }] },
              { title: 'SBOM & signature', text: 'Syft generates an SBOM. cosign signs the image digest using the CI job’s OIDC identity, and attaches the SBOM and build provenance as signed attestations.', focus: ['build', 'sbom', 'sign'], flows: [{ from: 'build', to: 'sbom', label: 'syft' }, { from: 'build', to: 'sign', label: 'digest' }] },
              { title: 'Push', text: 'Image, signature and attestations land in the registry together. Downstream, the cluster can prove where this image came from.', focus: ['sign', 'sbom', 'reg'], flows: [{ from: 'sign', to: 'reg', label: 'sig' }, { from: 'sbom', to: 'reg', label: 'attest' }], badges: [{ node: 'reg', text: 'signed ✓', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Threat modelling** is thinking like an attacker at design time: draw the system (data flows, trust boundaries), then ask “what can go wrong?” for each part. **STRIDE** (from Microsoft) is a checklist of six threat types so you do not forget any:' },
        {
          type: 'table',
          head: ['Threat', 'Means', 'Violates', 'Typical mitigation'],
          rows: [
            ['**S**poofing', 'Pretending to be someone/something else', 'Authentication', 'Strong auth, MFA, mTLS'],
            ['**T**ampering', 'Changing data or code', 'Integrity', 'Signing, checksums, access control'],
            ['**R**epudiation', '“I never did that” with no proof', 'Non-repudiation', 'Audit logs'],
            ['**I**nformation disclosure', 'Data leaking to the wrong people', 'Confidentiality', 'Encryption, least privilege'],
            ['**D**enial of service', 'Making the system unavailable', 'Availability', 'Rate limits, autoscaling, WAF'],
            ['**E**levation of privilege', 'Gaining rights you should not have', 'Authorization', 'Least privilege, sandboxing'],
          ],
        },
        { type: 'p', text: 'The **OWASP Top 10** is a regularly updated list of the most common web application risks. The 2021 list: Broken Access Control (users reaching data that is not theirs, e.g. changing `/orders/41` to `/orders/42`), Cryptographic Failures, Injection (SQL, command, XSS), Insecure Design, Security Misconfiguration, Vulnerable and Outdated Components, Identification and Authentication Failures, Software and Data Integrity Failures (e.g. unsigned updates, compromised CI), Security Logging and Monitoring Failures, and Server-Side Request Forgery (SSRF). Most of them are prevented by boring defaults: parameterised queries, framework auth, dependency updates, and checking ownership on every request.' },
        { type: 'code', lang: 'python', title: 'the #1 risk in two lines: broken access control', code: `
@app.get("/orders/<int:order_id>")
def get_order(order_id):
    order = db.get_order(order_id)
    if order.user_id != current_user.id:      # forget this line = anyone can read any order
        abort(404)
    return order.to_json()` },
        { type: 'p', text: 'The **CIA triad** is the three things security protects. **Confidentiality**: only the right people can read the data (encryption, access control). **Integrity**: data and code are not changed without permission (hashes, signatures, audit). **Availability**: the system is up when needed (redundancy, DDoS protection). Every control in this chapter maps to at least one of them.' },
        { type: 'p', text: '**Zero trust** throws out the “castle and moat” model where anything inside the corporate network or VPC is trusted. Instead: **never trust, always verify**. Every request, from a user or a service, must prove its identity, is checked against policy, and gets the least access needed, regardless of where it comes from. In practice that means SSO + MFA for people, workload identity and mTLS for services, short-lived credentials everywhere, and micro-segmentation (NetworkPolicies) instead of flat networks.' },
        { type: 'callout', tone: 'key', text: 'Security is a property of the whole pipeline. Every stage gets one cheap, automatic check, and the most dangerous problems are blocked, not just reported.' },
      ],
    },
    {
      title: 'Code & dependency scanning',
      subtopics: ['SAST (SonarQube, Semgrep, CodeQL)', 'SCA (Snyk, Dependabot, Renovate)', 'DAST (OWASP ZAP, Burp)', 'Secret scanning (gitleaks, trufflehog)'],
      blocks: [
        { type: 'p', text: '**SAST (Static Application Security Testing)** reads your source code without running it and looks for dangerous patterns: user input flowing into a SQL string, `eval`, weak hashing, disabled TLS verification. **SonarQube** combines code quality and security rules with a dashboard and quality gates. **Semgrep** is fast, with rules that look like the code they match, so writing your own is easy. **CodeQL** (GitHub) turns code into a database you can query, which makes it good at following data flow across files. SAST runs in seconds to minutes, so it belongs on every PR; its weakness is false positives.' },
        { type: 'code', lang: 'yaml', title: 'a custom Semgrep rule', code: `
rules:
  - id: no-fstring-sql
    languages: [python]
    severity: ERROR
    message: Build SQL with parameters, not f-strings (SQL injection)
    pattern: cursor.execute(f"...")
# flags:  cursor.execute(f"SELECT * FROM users WHERE id = {uid}")
# fine:   cursor.execute("SELECT * FROM users WHERE id = %s", (uid,))` },
        { type: 'p', text: '**SCA (Software Composition Analysis)** checks the open-source libraries you depend on, which are often 80–90% of the code you ship. It reads your lockfiles (`package-lock.json`, `go.sum`, `poetry.lock`), builds the full dependency tree, and matches versions against vulnerability databases (CVEs, GitHub Advisories). **Snyk** is a commercial scanner with fix advice and licence checks; **Dependabot** (built into GitHub) alerts on vulnerable dependencies and opens update PRs; **Renovate** is a highly configurable bot that keeps *all* dependencies up to date (grouping, schedules, auto-merge of safe patches), which is the best defence: small, frequent upgrades instead of a scary yearly one.' },
        { type: 'p', text: '**DAST (Dynamic Application Security Testing)** attacks the *running* application from the outside, like a black-box pen-tester: it crawls pages and APIs and sends malicious inputs to find injection, XSS, missing security headers, and auth problems. **OWASP ZAP** is free and scriptable for CI (a “baseline scan” against staging); **Burp Suite** is the professional pen-tester’s tool, mostly used manually. DAST finds real, exploitable issues with few false positives but runs late (needs a deployed app) and cannot point to the line of code.' },
        {
          type: 'compare',
          items: [
            { title: 'SAST', points: ['Looks at: source code', 'When: every PR, seconds', 'Finds: injection patterns, unsafe APIs', 'Points to the exact line', 'Some false positives'] },
            { title: 'SCA', points: ['Looks at: dependencies', 'When: every PR + daily', 'Finds: known CVEs, licences', 'Fix is usually “upgrade”', 'Noise from unreachable CVEs'] },
            { title: 'DAST', points: ['Looks at: running app', 'When: staging, nightly', 'Finds: exploitable runtime issues', 'Few false positives', 'Slow; no line numbers'] },
          ],
        },
        { type: 'p', text: '**Secret scanning** catches API keys, passwords and private keys committed to Git, one of the most common causes of breaches (bots scrape public GitHub for AWS keys within minutes). **gitleaks** scans commits with regexes and entropy checks and is ideal as a pre-commit hook and CI step; **trufflehog** scans entire histories, many sources (S3, Slack, Docker images) and can *verify* whether a found key is live. GitHub also has built-in push protection. If a secret is ever pushed: **rotate it immediately**, because deleting the commit does not remove it from clones and forks.' },
        { type: 'code', lang: 'yaml', title: '.pre-commit-config.yaml', code: `
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.18.4
    hooks:
      - id: gitleaks          # blocks "git commit" if a secret is detected` },
        { type: 'callout', tone: 'warn', text: 'Scanners that only *report* get ignored. Decide what *blocks* a merge (e.g. new critical/high findings, any verified secret) and what is just a warning, and keep the blocking set small so people trust it.' },
      ],
    },
    {
      title: 'Secrets management',
      subtopics: ['HashiCorp Vault', 'AWS Secrets Manager / Parameter Store', 'SOPS', 'External Secrets Operator', 'Sealed Secrets'],
      blocks: [
        { type: 'p', text: 'A **secret** is anything that grants access: DB passwords, API keys, TLS private keys, tokens. Rules: never in source code, never in container images, never in plain text in Git; encrypted at rest; access controlled and audited; rotated regularly; and ideally **short-lived**, so a leak expires on its own.' },
        { type: 'p', text: '**HashiCorp Vault** is the most capable secrets manager. Apps **authenticate** with an identity they already have (a Kubernetes ServiceAccount, an AWS IAM role, OIDC), and Vault policies decide which secrets they may read. Beyond storing static secrets (the KV engine), Vault can generate **dynamic secrets**: a brand-new database user, AWS credential or certificate created on request with a TTL, and revoked automatically when the lease expires. Every access is written to an audit log.' },
        {
          type: 'iso',
          scene: {
            title: 'Vault issues a short-lived DB password',
            nodes: [
              { id: 'pod', kind: 'container', x: 0, y: 2, label: 'orders Pod', sub: 'SA: orders', color: 'blue', desc: 'The app, plus a Vault Agent sidecar that handles login and writes secrets to a shared file. The app never stores a password in config.' },
              { id: 'k8s', kind: 'k8s', x: 2.8, y: -0.6, label: 'K8s API', sub: 'TokenReview', color: 'indigo', desc: 'Confirms to Vault that the presented ServiceAccount token is genuine and which namespace/SA it belongs to.' },
              { id: 'vault', kind: 'lock', x: 2.8, y: 2, label: 'Vault', sub: 'database engine', color: 'yellow', desc: 'Authenticates the Pod, checks the `orders` policy, and creates a unique Postgres user with a 1-hour lease.' },
              { id: 'db', kind: 'db', x: 5.6, y: 2, label: 'Postgres', color: 'purple', desc: 'Vault holds an admin connection it uses only to create and drop short-lived users.' },
              { id: 'audit', kind: 'doc', x: 5.6, y: 4.6, label: 'Audit log', color: 'slate', desc: 'Every login, read and lease is logged: who got which credential, when.' },
            ],
            edges: [{ from: 'pod', to: 'vault' }, { from: 'vault', to: 'k8s' }, { from: 'vault', to: 'db' }, { from: 'vault', to: 'audit', dashed: true }, { from: 'pod', to: 'db', dashed: true }],
            steps: [
              { title: 'Log in with identity', text: 'On startup, Vault Agent sends the Pod’s ServiceAccount token to Vault’s Kubernetes auth method. No password is needed to get a password.', focus: ['pod', 'vault'], flows: [{ from: 'pod', to: 'vault', label: 'login (SA JWT)' }] },
              { title: 'Verify the caller', text: 'Vault asks the Kubernetes API to validate the token: it belongs to SA `orders` in namespace `shop`, which maps to Vault role `orders`.', focus: ['vault', 'k8s'], flows: [{ from: 'vault', to: 'k8s', label: 'TokenReview' }, { from: 'k8s', to: 'vault', label: 'valid', color: 'green' }] },
              { title: 'Create a dynamic user', text: 'Policy allows `database/creds/orders`. Vault runs `CREATE ROLE v-orders-x7f2 … VALID UNTIL +1h` in Postgres and records a lease.', focus: ['vault', 'db', 'audit'], flows: [{ from: 'vault', to: 'db', label: 'CREATE ROLE' }, { from: 'vault', to: 'audit', label: 'log' }], badges: [{ node: 'vault', text: 'lease 1h', tone: 'info' }] },
              { title: 'App connects', text: 'The credentials come back to the Pod (written to a file by the agent). The app connects with a password unique to this Pod.', focus: ['pod', 'db'], flows: [{ from: 'vault', to: 'pod', label: 'user/pass', color: 'green' }, { from: 'pod', to: 'db', label: 'connect' }], badges: [{ node: 'db', text: 'v-orders-x7f2', tone: 'good' }] },
              { title: 'Expire & revoke', text: 'When the lease ends (or the Pod dies, or someone revokes it after a leak), Vault drops the user. A leaked password is useless an hour later.', focus: ['vault', 'db'], flows: [{ from: 'vault', to: 'db', label: 'DROP ROLE', color: 'red' }], badges: [{ node: 'db', text: 'revoked', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**AWS Secrets Manager** stores secrets encrypted with KMS, controls access with IAM, and can **rotate** them automatically (built-in rotation for RDS passwords). **SSM Parameter Store** is its simpler, cheaper sibling for config values and secrets (`SecureString`), without built-in rotation. Azure Key Vault and GCP Secret Manager are the equivalents. If you are all-in on one cloud, these are often enough and much less to operate than Vault.' },
        { type: 'p', text: '**SOPS** (Secrets OPerationS) lets you keep secrets *in Git* safely: it encrypts only the **values** in a YAML/JSON file (keys stay readable for diffs and review) using a KMS key, age or PGP. GitOps tools (Flux natively, Argo CD via plugins) decrypt at deploy time.' },
        { type: 'code', lang: 'yaml', title: 'a SOPS-encrypted file is still reviewable', code: `
# secrets.enc.yaml  (created with: sops --encrypt --kms arn:aws:kms:... secrets.yaml)
db_password: ENC[AES256_GCM,data:p0Lk2w==,iv:...,tag:...,type:str]
stripe_key:  ENC[AES256_GCM,data:9sQx...,iv:...,tag:...,type:str]
sops:
  kms: [{ arn: "arn:aws:kms:eu-west-1:123:key/abcd" }]` },
        { type: 'p', text: 'In Kubernetes, apps usually want a normal `Secret`. The **External Secrets Operator (ESO)** bridges the gap: you declare an `ExternalSecret` saying “fetch `prod/orders/db` from AWS Secrets Manager (or Vault, GCP, Azure) and keep a Kubernetes Secret called `orders-db` in sync”, refreshing on an interval so rotations flow through. **Sealed Secrets** (Bitnami) takes the Git route: you encrypt a Secret with the cluster’s public key using `kubeseal`, commit the resulting `SealedSecret`, and only the controller in that cluster can decrypt it.' },
        { type: 'code', lang: 'yaml', title: 'External Secrets Operator', code: `
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata: { name: orders-db, namespace: shop }
spec:
  refreshInterval: 1h                       # picks up rotations
  secretStoreRef: { kind: ClusterSecretStore, name: aws-secrets-manager }
  target: { name: orders-db }               # the K8s Secret it creates
  data:
    - secretKey: password
      remoteRef: { key: prod/orders/db, property: password }` },
        { type: 'callout', tone: 'sde', text: 'Read secrets from env vars or mounted files at runtime and never log them. If you need a new secret, ask for it to be created in the secret manager and referenced by name, rather than pasting it into a ConfigMap or CI variable.' },
      ],
    },
    {
      title: 'Supply chain security',
      subtopics: ['SBOM (Syft, CycloneDX, SPDX)', 'Image signing (Sigstore, cosign)', 'SLSA levels & provenance', 'Reachability analysis'],
      blocks: [
        { type: 'p', text: 'Your **software supply chain** is everything between a developer’s keyboard and production: dependencies, build tools, CI runners, registries. Attacks like SolarWinds (a compromised build server), Codecov (a tampered CI script) and the xz backdoor (a malicious maintainer) showed that attackers increasingly target the chain rather than your code. Supply chain security answers two questions: **what is in this artifact?** and **can I prove it came from my pipeline, unmodified?**' },
        { type: 'p', text: 'An **SBOM (Software Bill of Materials)** is the ingredient list of an artifact: every package, version, licence and hash inside an image. When the next Log4Shell-style vulnerability drops, you query your SBOMs (“which running images contain log4j 2.14?”) instead of scrambling for days. **Syft** generates SBOMs from images or directories; **CycloneDX** (OWASP) and **SPDX** (Linux Foundation, ISO standard) are the two standard formats; scanners like Grype and Trivy can scan an SBOM directly.' },
        { type: 'code', lang: 'bash', title: 'SBOM, scan, sign, verify', code: `
IMG=ghcr.io/acme/orders@sha256:4f2a...           # always use the digest, not a tag

syft $IMG -o cyclonedx-json > sbom.json           # what is inside?
grype sbom:sbom.json --fail-on critical           # any known critical CVEs?

cosign sign $IMG                                   # keyless: CI's OIDC identity, logged in Rekor
cosign attest --type cyclonedx --predicate sbom.json $IMG

cosign verify $IMG \\
  --certificate-identity-regexp 'https://github.com/acme/orders/.github/workflows/.*' \\
  --certificate-oidc-issuer https://token.actions.githubusercontent.com` },
        { type: 'p', text: '**Image signing** proves an image was produced by you and not modified since. **Sigstore** is a free, open public-good service for signing; **cosign** is its CLI. With *keyless* signing there are no long-lived private keys to steal: the CI job proves its identity with OIDC (“I am the GitHub Actions workflow `release.yml` in repo `acme/orders`”), Sigstore’s CA (**Fulcio**) issues a 10-minute certificate for that identity, the image digest is signed, and the event is recorded in a public transparency log (**Rekor**). Verifiers then check “signed by *that* workflow”, not “signed by some key”.' },
        { type: 'p', text: '**SLSA** (“salsa”, Supply-chain Levels for Software Artifacts) is a framework of increasingly strong guarantees about how an artifact was built. **Provenance** is a signed statement saying *which source commit, which build platform, which steps* produced the artifact. Roughly: **Build L1** = provenance exists; **L2** = it is generated and signed by a hosted build service; **L3** = the build platform is hardened so even the project’s own maintainers cannot forge provenance or tamper with builds. GitHub Actions and Google Cloud Build can generate SLSA provenance for you.' },
        { type: 'p', text: '**Reachability analysis** cuts scanner noise. A typical image has dozens of CVEs, but most are in functions your code never calls. Reachability tools (Snyk, Endor Labs, Semgrep Supply Chain, govulncheck for Go) trace your call graph to see whether the vulnerable function is actually *reachable* from your code, so you fix the 5 that matter first instead of drowning in 200.' },
        { type: 'code', lang: 'bash', title: 'Go’s built-in reachability check', code: `
$ govulncheck ./...
Vulnerability #1: GO-2024-2687 in golang.org/x/net/http2
  Your code calls the vulnerable function:  main.go:42 -> http2.Server.ServeConn
  Fixed in: golang.org/x/net@v0.23.0
# 7 other vulnerabilities are in modules you import but never call -> lower priority` },
        { type: 'callout', tone: 'key', text: 'Know what is in it (SBOM), prove who built it (signature + provenance), and only run what you can verify (admission policy, next topics).' },
      ],
    },
    {
      title: 'Cloud & IaC security',
      subtopics: ['IAM least privilege', 'CSPM', 'Checkov / tfsec', 'CIS benchmarks'],
      blocks: [
        { type: 'p', text: 'Most cloud breaches are not clever exploits; they are **misconfigurations**: a public S3 bucket, an over-powered IAM role, an open security group, an unencrypted database. Because infrastructure is now code (Terraform), you can catch most of them the same way as code bugs: in the PR.' },
        { type: 'p', text: '**IAM least privilege** means every identity (person, service, CI job) gets only the permissions it needs, on only the resources it needs, for only as long as it needs them. `"Action": "*"` on `"Resource": "*"` turns any bug into a full account takeover. Start narrow, use roles with temporary credentials instead of long-lived access keys, and use tools like IAM Access Analyzer to generate policies from what a role actually used.' },
        { type: 'code', lang: 'json', title: 'least privilege: one action, one bucket prefix', code: `
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject"],
    "Resource": "arn:aws:s3:::acme-invoices/orders-service/*"
  }]
}` },
        { type: 'p', text: '**CSPM (Cloud Security Posture Management)** tools continuously scan your *live* cloud accounts for risky configuration and compliance drift: public buckets, unused admin users, disabled logging, unencrypted volumes, plus anything someone clicked in the console that never went through Terraform. Examples: AWS Security Hub, Microsoft Defender for Cloud, Google Security Command Center, Wiz, Prisma Cloud, and open-source Prowler.' },
        { type: 'p', text: '**Checkov** and **tfsec** (now part of **Trivy** as `trivy config`) scan IaC *before* it is applied: Terraform, CloudFormation, Kubernetes YAML, Helm, Dockerfiles. They have hundreds of built-in rules and run in seconds in CI, failing the PR with a clear message.' },
        { type: 'code', lang: 'bash', title: 'Checkov on a Terraform PR', code: `
$ checkov -d infra/
Check: CKV_AWS_20: "S3 Bucket has an ACL defined which allows public READ access."
	FAILED for resource: aws_s3_bucket_acl.reports
	File: /infra/s3.tf:12-15
Check: CKV_AWS_19: "Ensure the S3 bucket has server-side-encryption enabled"
	FAILED for resource: aws_s3_bucket.reports
Passed checks: 41, Failed checks: 2, Skipped checks: 0` },
        { type: 'p', text: '**CIS benchmarks** (from the Center for Internet Security) are consensus hardening checklists for specific platforms: AWS, Azure, GCP, Linux distros, Docker, Kubernetes. They are the baseline many auditors ask about (“are you CIS-compliant?”), and most CSPM and scanning tools report against them. kube-bench (next topic) is the CIS Kubernetes benchmark as a tool.' },
      ],
    },
    {
      title: 'Kubernetes security',
      subtopics: ['Pod Security Admission', 'Kyverno / OPA Gatekeeper', 'Falco runtime security', 'Network policies', 'kube-bench'],
      blocks: [
        { type: 'p', text: '**Pod Security Admission (PSA)** is built into Kubernetes: label a namespace with a level (`privileged`, `baseline`, `restricted`) and a mode (`enforce` rejects, `audit` logs, `warn` tells the user), and Pods that break the rules are handled accordingly. `restricted` requires non-root, no privilege escalation, dropped capabilities and a seccomp profile. It is the easy first step: no extra software, one label per namespace.' },
        { type: 'code', lang: 'yaml', title: 'enforce the restricted profile on a namespace', code: `
apiVersion: v1
kind: Namespace
metadata:
  name: shop
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/warn: restricted` },
        { type: 'p', text: 'For anything beyond PSA’s fixed profiles you need a **policy engine**, which plugs in as an admission webhook. **Kyverno** policies are written in plain Kubernetes YAML and can *validate* (reject), *mutate* (add defaults, labels), *generate* (create a NetworkPolicy for every new namespace) and *verify images* (check cosign signatures and attestations). **OPA Gatekeeper** uses Open Policy Agent and its Rego language: more powerful and general (the same Rego can check Terraform or API requests), but steeper to learn.' },
        { type: 'code', lang: 'yaml', title: 'Kyverno: only run images signed by our CI', code: `
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata: { name: verify-signed-images }
spec:
  validationFailureAction: Enforce
  rules:
    - name: require-cosign-signature
      match: { any: [{ resources: { kinds: [Pod] } }] }
      verifyImages:
        - imageReferences: ["ghcr.io/acme/*"]
          attestors:
            - entries:
                - keyless:
                    issuer: https://token.actions.githubusercontent.com
                    subject: "https://github.com/acme/*/.github/workflows/release.yml@refs/heads/main"` },
        {
          type: 'iso',
          scene: {
            title: 'Admission control rejects an unsigned image, Falco watches runtime',
            zones: [{ id: 'cl', x: 1.9, y: 0.6, w: 7, d: 5.2, label: 'cluster', color: 'indigo' }],
            nodes: [
              { id: 'argo', kind: 'agent', x: -0.4, y: 3.4, label: 'Argo CD', sub: 'signed image', color: 'green', desc: 'Deploys `ghcr.io/acme/orders@sha256:4f2a…`, built and signed by the release workflow.' },
              { id: 'evil', kind: 'user', x: -0.4, y: 0.4, label: 'Attacker', sub: 'stolen kubeconfig', desc: 'Has credentials that can create Pods, and tries to run a crypto-miner image that never went through the pipeline.' },
              { id: 'api', kind: 'k8s', x: 2.8, y: 1.9, label: 'API server', color: 'blue', desc: 'After authentication and RBAC, sends every Pod creation to registered admission webhooks before saving it.' },
              { id: 'kyv', kind: 'firewall', x: 5.4, y: 1.9, label: 'Kyverno', sub: 'verifyImages', color: 'red', desc: 'Admission webhook. Looks up the image’s cosign signature and checks it was signed by the expected CI identity.' },
              { id: 'reg', kind: 'bucket', x: 5.4, y: 4.6, label: 'Registry', sub: 'image + sigs', color: 'slate', desc: 'Holds images and their signatures/attestations side by side.' },
              { id: 'pod', kind: 'container', x: 8, y: 1.9, label: 'orders Pod', color: 'blue', appear: 1, desc: 'Admitted because its signature verified. Now running.' },
              { id: 'falco', kind: 'monitor', x: 8, y: 4.6, label: 'Falco', sub: 'eBPF runtime', color: 'orange', appear: 4, desc: 'A DaemonSet watching syscalls on every node. Alerts on suspicious behaviour like a shell spawned inside a container.' },
            ],
            edges: [{ from: 'argo', to: 'api' }, { from: 'evil', to: 'api' }, { from: 'api', to: 'kyv' }, { from: 'kyv', to: 'reg', dashed: true }, { from: 'api', to: 'pod' }, { from: 'falco', to: 'pod', dashed: true }],
            steps: [
              { title: 'Signed deploy', text: 'Argo CD creates a Pod for a signed image. The API server passes it to the Kyverno admission webhook.', focus: ['argo', 'api', 'kyv'], flows: [{ from: 'argo', to: 'api', label: 'create Pod' }, { from: 'api', to: 'kyv', label: 'admission review' }] },
              { title: 'Verify & admit', text: 'Kyverno fetches the signature, checks it was issued to `acme/orders` release workflow, and allows the Pod. It starts normally.', focus: ['kyv', 'reg', 'api', 'pod'], flows: [{ from: 'kyv', to: 'reg', label: 'get sig' }, { from: 'api', to: 'pod', label: 'run', color: 'green' }], badges: [{ node: 'kyv', text: 'signature ✓', tone: 'good' }] },
              { title: 'Unsigned image', text: 'The attacker’s credentials pass RBAC, so they try `docker.io/evil/miner:latest`. The request still has to go through admission.', focus: ['evil', 'api', 'kyv'], flows: [{ from: 'evil', to: 'api', label: 'create Pod', color: 'red' }, { from: 'api', to: 'kyv', label: 'admission review' }] },
              { title: 'Rejected', text: 'No valid signature from our CI: Kyverno denies it and the API server returns an error. Nothing was scheduled.', focus: ['evil', 'api', 'kyv'], flows: [{ from: 'api', to: 'evil', label: 'denied', color: 'red' }], badges: [{ node: 'kyv', text: 'DENY: unsigned', tone: 'bad' }] },
              { title: 'Runtime: Falco', text: 'Admission checks what *starts*; Falco watches what *happens*. If someone execs a shell into the orders Pod, Falco fires “Terminal shell in container” to the SIEM / on-call.', focus: ['falco', 'pod'], flows: [{ from: 'pod', to: 'falco', label: 'execve(sh)', color: 'orange' }], badges: [{ node: 'falco', text: 'ALERT', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Falco** (CNCF) is runtime security: it watches kernel syscalls (via eBPF) on every node and matches them against rules describing suspicious behaviour, such as a shell spawned in a container, a write below `/etc`, a read of `/etc/shadow`, an unexpected outbound connection, or a process running a crypto-miner. Admission control stops bad things from starting; Falco detects bad things happening in things that were allowed to start (e.g. an exploited app).' },
        { type: 'code', lang: 'yaml', title: 'a Falco rule', code: `
- rule: Terminal shell in container
  desc: A shell was spawned inside a container with an attached terminal
  condition: spawned_process and container and proc.name in (bash, sh, zsh) and proc.tty != 0
  output: "Shell in container (user=%user.name pod=%k8s.pod.name cmd=%proc.cmdline)"
  priority: WARNING` },
        { type: 'p', text: '**Network policies** (covered with a diagram in the Kubernetes chapter) are the zero-trust layer inside the cluster: start each namespace with a **default-deny** policy and then allow only the flows you need (frontend → API, API → DB), so a compromised Pod cannot roam. Cilium can go further and enforce rules at L7 (“only `GET /api/*`”) and by DNS name for egress.' },
        { type: 'p', text: '**kube-bench** (Aqua Security) runs the **CIS Kubernetes Benchmark** checks against your nodes and control plane: API server flags, file permissions on certs and kubeconfigs, kubelet settings (anonymous auth off, read-only port closed), etcd encryption. Run it as a Job after building or upgrading a cluster; on managed services, use the provider-specific benchmark (e.g. CIS EKS), since you cannot see the control plane.' },
        { type: 'code', lang: 'bash', title: 'kube-bench output (excerpt)', code: `
[FAIL] 4.2.1 Ensure that the --anonymous-auth argument is set to false (kubelet)
[PASS] 4.2.2 Ensure that the --authorization-mode argument is not set to AlwaysAllow
[WARN] 5.1.3 Minimize wildcard use in Roles and ClusterRoles
== Summary node ==  38 checks PASS · 2 checks FAIL · 7 checks WARN` },
      ],
    },
    {
      title: 'Identity & PKI',
      subtopics: ['OAuth2 / OIDC', 'mTLS', 'cert-manager', 'Workload identity / SPIFFE'],
      blocks: [
        { type: 'p', text: '**OAuth2** is a protocol for **authorization delegation**: an app gets a limited **access token** to call an API on a user’s behalf, without ever seeing the user’s password (“let this app read my calendar”). **OIDC (OpenID Connect)** is a thin layer on top of OAuth2 for **authentication**: it adds an **ID token** (a signed JWT) that says *who* the user is. “Log in with Google”, company SSO via Okta/Entra ID, and the GitHub Actions → AWS keyless trust used for cosign are all OIDC. For your services: validate JWTs (signature, issuer, audience, expiry) rather than inventing your own auth.' },
        { type: 'code', lang: 'python', title: 'validating an OIDC token in an API', code: `
import jwt  # PyJWT
jwks = jwt.PyJWKClient("https://login.acme.com/.well-known/jwks.json")

def verify(bearer_token):
    key = jwks.get_signing_key_from_jwt(bearer_token)
    claims = jwt.decode(bearer_token, key.key, algorithms=["RS256"],
                        audience="orders-api", issuer="https://login.acme.com")
    return claims["sub"], claims.get("scope", "")   # who, and what they may do` },
        { type: 'p', text: '**TLS** normally proves only the *server’s* identity to the client. **mTLS (mutual TLS)** makes *both* sides present certificates, so service B knows for certain that the caller is service A, and the traffic is encrypted. It is the backbone of zero-trust service-to-service communication; service meshes (Istio, Linkerd, Cilium) turn it on transparently for every Pod.' },
        {
          type: 'iso',
          scene: {
            title: 'mTLS between workloads with SPIFFE identities',
            nodes: [
              { id: 'ca', kind: 'lock', x: 2.8, y: 0, label: 'SPIRE server', sub: 'workload CA', color: 'yellow', desc: 'Attests each workload (which node, namespace, ServiceAccount) and issues a short-lived X.509 certificate (an SVID) containing its SPIFFE ID.' },
              { id: 'a', kind: 'container', x: 0, y: 2.6, label: 'checkout', sub: 'spiffe://acme/…/checkout', color: 'blue', desc: 'Identity: `spiffe://acme.com/ns/shop/sa/checkout`. Its certificate rotates every hour automatically.' },
              { id: 'b', kind: 'container', x: 5.6, y: 2.6, label: 'payments', sub: 'allows: checkout', color: 'purple', desc: 'Accepts connections only from clients whose certificate carries an allowed SPIFFE ID.' },
              { id: 'rogue', kind: 'container', x: 2.8, y: 5.2, label: 'rogue Pod', sub: 'no valid cert', color: 'red', desc: 'A compromised or unauthorised workload inside the same network. Being “inside” gives it nothing.' },
            ],
            edges: [{ from: 'ca', to: 'a', dashed: true }, { from: 'ca', to: 'b', dashed: true }, { from: 'a', to: 'b' }, { from: 'rogue', to: 'b' }],
            steps: [
              { title: 'Attest & issue', text: 'SPIRE verifies each workload (via its node and Kubernetes ServiceAccount) and issues a 1-hour certificate holding its SPIFFE ID. No secrets were copied by humans.', focus: ['ca', 'a', 'b'], flows: [{ from: 'ca', to: 'a', label: 'SVID' }, { from: 'ca', to: 'b', label: 'SVID' }] },
              { title: 'Mutual handshake', text: 'checkout calls payments. Both present certificates and both verify the other’s against the trust bundle. The connection is encrypted.', focus: ['a', 'b'], flows: [{ from: 'a', to: 'b', label: 'mTLS hello' }, { from: 'b', to: 'a', label: 'cert', color: 'teal' }] },
              { title: 'Authorise by identity', text: 'payments’ policy allows `…/sa/checkout`, so the request is served. Authorisation is based on *who*, not on IP address.', focus: ['a', 'b'], flows: [{ from: 'a', to: 'b', label: 'POST /charge', color: 'green' }], badges: [{ node: 'b', text: 'allowed', tone: 'good' }] },
              { title: 'Rogue caller', text: 'A rogue Pod on the same network tries the same call. It has no valid certificate, so the TLS handshake fails before any HTTP is read.', focus: ['rogue', 'b'], flows: [{ from: 'rogue', to: 'b', label: 'hello', color: 'red' }], badges: [{ node: 'b', text: 'handshake ✗', tone: 'bad' }] },
              { title: 'Automatic rotation', text: 'Before the hour is up, each workload gets a fresh certificate. A stolen certificate is useless soon after, with no manual rotation.', focus: ['ca', 'a', 'b'], flows: [{ from: 'ca', to: 'a', label: 'rotate' }, { from: 'ca', to: 'b', label: 'rotate' }], badges: [{ node: 'ca', text: 'TTL 1h', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**cert-manager** is the standard Kubernetes add-on for certificates: you declare a `Certificate` (or just annotate an Ingress), and it obtains it from an **Issuer** (Let’s Encrypt via ACME, Vault, a private CA, AWS PCA), stores it in a Secret, and **renews it automatically** before expiry. Expired certificates are a classic cause of outages; cert-manager makes them a non-event.' },
        { type: 'code', lang: 'yaml', title: 'free, auto-renewing TLS for an Ingress', code: `
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod   # cert-manager does the rest
spec:
  tls: [{ hosts: [shop.acme.com], secretName: shop-tls }]
  rules: [{ host: shop.acme.com, http: { paths: [{ path: /, pathType: Prefix, backend: { service: { name: web, port: { number: 80 } } } }] } }]` },
        { type: 'p', text: '**Workload identity** means giving *software* an identity the platform vouches for, instead of handing it a long-lived API key. In the cloud: EKS IRSA / Pod Identity, GKE Workload Identity and Azure Workload Identity let a Kubernetes ServiceAccount assume a cloud IAM role with short-lived tokens. **SPIFFE** (Secure Production Identity Framework For Everyone) is the vendor-neutral standard for this: every workload gets an ID like `spiffe://acme.com/ns/shop/sa/checkout` and a short-lived certificate or JWT (an SVID) proving it; **SPIRE** is its reference implementation, and Istio and Linkerd use SPIFFE IDs under the hood.' },
        { type: 'callout', tone: 'tip', text: 'Rule of thumb: if a credential is a static string someone copied into a config file, try to replace it with an identity-based, short-lived one (OIDC federation, IRSA, Vault dynamic secrets, SPIFFE).' },
      ],
    },
    {
      title: 'Compliance',
      optional: true,
      subtopics: ['SOC 2', 'ISO 27001', 'PCI-DSS', 'GDPR', 'Audit trails'],
      blocks: [
        { type: 'p', text: 'Compliance frameworks are external rulebooks that customers, regulators or card networks require you to follow and prove. For engineers they mostly translate into a few concrete habits: changes are reviewed and traceable, access is least-privilege and reviewed, data is encrypted, and there is evidence (logs, tickets, pipeline records) for all of it. DevSecOps helps because automated pipelines produce that evidence for free.' },
        {
          type: 'table',
          head: ['Framework', 'What it is', 'What it means for engineers'],
          rows: [
            ['**SOC 2**', 'US audit report (Type I: controls designed; Type II: controls operated over 6–12 months) on security, availability, confidentiality…', 'PR reviews required, CI/CD as the only path to prod, access reviews, on-call & incident records, vendor list. Almost every B2B SaaS needs it.'],
            ['**ISO 27001**', 'International standard for an Information Security Management System (ISMS), with a certificate', 'Risk register, documented policies, asset inventory, the same technical controls as SOC 2; more common in Europe/Asia.'],
            ['**PCI-DSS**', 'Card industry rules for anyone storing, processing or transmitting card data', 'Keep card data out of your systems (use Stripe/Adyen tokens) to shrink scope; network segmentation, quarterly scans, strict logging.'],
            ['**GDPR**', 'EU law on personal data', 'Collect only what you need, know where personal data lives, support deletion/export requests, encrypt it, report breaches within 72 h, and keep PII out of logs.'],
          ],
        },
        { type: 'p', text: '**Audit trails** are tamper-resistant records of who did what, when: Git history and PR approvals, CI/CD run logs, Kubernetes API audit logs, cloud CloudTrail, Vault audit logs, and application-level logs for sensitive actions (“admin X exported customer Y’s data”). Ship them to append-only storage that the people being audited cannot edit, and keep them as long as your frameworks require (often 1 year+).' },
        { type: 'callout', tone: 'sde', text: 'When an auditor asks “how do you know only reviewed code reaches prod?”, the best answer is a pipeline: branch protection + required reviews + signed images + admission policy, all leaving logs. Building that once is cheaper than collecting screenshots every quarter.' },
      ],
    },
  ],
  sde: [
    'Treat scanner comments on your PR (Semgrep/CodeQL, Snyk/Dependabot, Checkov, Trivy) as review comments: fix real findings, and suppress false positives with a short justification rather than ignoring them.',
    'Install gitleaks as a pre-commit hook; if a secret ever reaches Git, rotate it first, then clean history.',
    'Merge Renovate/Dependabot PRs regularly so upgrades stay small; use reachability info to prioritise which CVEs actually matter.',
    'Get secrets from Vault / a cloud secret manager via workload identity, never hard-code them or put them in images, ConfigMaps or logs.',
    'Write code that passes the `restricted` Pod Security profile: run as non-root, read-only filesystem, no extra capabilities, so your service deploys cleanly into locked-down namespaces.',
    'Use the platform’s auth (OIDC/JWT validation, mTLS from the mesh) instead of custom auth, and check resource ownership on every request (OWASP #1, broken access control).',
    'Do a quick STRIDE pass in design docs for anything touching auth, payments or personal data, and request only the IAM permissions your service actually needs.',
  ],
  project: 'Add SAST, SCA, secret scanning, image scan, SBOM + cosign signing to your pipeline; enforce signed images with Kyverno.',
  tools: 'Trivy, Semgrep, Vault, cosign, Kyverno, Falco',
};

export default chapter;
