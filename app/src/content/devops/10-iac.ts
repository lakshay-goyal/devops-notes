import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'iac',
  track: 'devops',
  order: 10,
  title: 'Infrastructure as Code & config management',
  why: 'Reproducible, reviewable infrastructure instead of click-ops.',
  level: 'Intermediate',
  duration: '4 weeks',
  tldr:
    '**Infrastructure as Code (IaC)** means describing servers, networks and databases in text files that live in Git, and letting a tool make reality match them. **Terraform/OpenTofu** creates cloud resources from declarative files and tracks them in a **state** file; **Ansible** (and Chef/Puppet/Salt) configures what runs *inside* servers; **Packer** bakes ready-made machine images. Because it is code, infrastructure gets pull requests, reviews, history, automated checks and the ability to rebuild an environment from scratch.',
  analogy:
    'Click-ops is cooking from memory: each time the dish comes out a bit different and nobody else can repeat it. IaC is a written recipe kept in a shared cookbook: anyone can make the exact same dish, changes are proposed as edits to the recipe, and you can see who changed the salt and when.',
  topics: [
    {
      title: 'IaC concepts',
      subtopics: ['Declarative vs imperative', 'Idempotency', 'Mutable vs immutable infra', 'Drift'],
      blocks: [
        { type: 'p', text: '**Imperative** means writing the *steps*: "create a VPC, then create 2 subnets, then a server". Run it twice and you get two VPCs. **Declarative** means describing the *end state*: "there should be one VPC with 2 subnets and a server". The tool compares that with what exists and works out the steps itself. Terraform, CloudFormation and Kubernetes manifests are declarative; a bash script calling the AWS CLI is imperative. Declarative is the norm because it handles create, update and delete with the same file.' },
        { type: 'code', lang: 'bash', title: 'imperative vs declarative', code: `
# imperative: steps. Running this twice creates TWO buckets (or fails)
aws s3api create-bucket --bucket acme-logs-$RANDOM

# declarative: desired state. Running "terraform apply" twice changes nothing the 2nd time
# resource "aws_s3_bucket" "logs" { bucket = "acme-logs" }` },
        { type: 'p', text: '**Idempotency**: an operation is idempotent if doing it once or ten times gives the same result. `apt install nginx` is idempotent (already installed → nothing happens); `echo "line" >> file` is not (it appends again each time). IaC and config tools are built on idempotent operations so you can safely re-run them any time, which is what makes them trustworthy for fixing things.' },
        {
          type: 'compare',
          items: [
            { title: 'Mutable infrastructure', points: ['Servers live long and are **changed in place**: patch, upgrade, edit config over SSH or Ansible', 'Each server slowly becomes a unique "snowflake"', 'Faster small changes, harder to reproduce', 'Common with config management tools'] },
            { title: 'Immutable infrastructure', points: ['Never modify a running server: **build a new image and replace** the old servers', 'Every server is identical to the tested image', 'Rollback = deploy the previous image', 'Containers and golden AMIs work this way'] },
          ],
        },
        { type: 'p', text: '**Drift** is when real infrastructure no longer matches the code: someone changed a security group in the console during an incident, or a script modified a setting. Drift is dangerous because the next `apply` may silently undo the manual fix, or the code no longer documents what really runs. You detect drift by running `terraform plan` regularly and reacting to any unexpected diff.' },
        {
          type: 'iso',
          scene: {
            title: 'Drift: a console change, detected and fixed',
            nodes: [
              { id: 'code', kind: 'code', x: 0, y: 0.4, label: 'main.tf', sub: 'ingress: 443 only', desc: 'The desired state in Git: the web security group allows only HTTPS.' },
              { id: 'state', kind: 'bucket', x: 0, y: 3.6, label: 'State', sub: 'last known reality', color: 'purple', desc: 'What Terraform believes exists, as of the last apply.' },
              { id: 'plan', kind: 'pipeline', x: 2.8, y: 2, label: 'Nightly plan', sub: 'CI schedule', color: 'blue', desc: 'A scheduled CI job running `terraform plan -detailed-exitcode` (exit code 2 = there are differences).' },
              { id: 'sg', kind: 'firewall', x: 6, y: 2, label: 'web-sg', sub: 'real AWS resource', color: 'red', desc: 'The actual security group in AWS.' },
              { id: 'eng', kind: 'user', x: 9, y: 0.6, label: 'On-call eng', sub: 'AWS console', desc: 'Someone debugging an incident at 2 am who opens SSH in the console "just for a minute".' },
              { id: 'alert', kind: 'monitor', x: 6, y: 5, label: 'Drift alert', sub: 'Slack #infra', desc: 'Where the drift report is posted for a human to decide.' },
            ],
            edges: [{ from: 'code', to: 'plan' }, { from: 'state', to: 'plan' }, { from: 'plan', to: 'sg' }, { from: 'eng', to: 'sg' }, { from: 'plan', to: 'alert' }],
            steps: [
              { title: 'In sync', text: 'Code, state and the real security group all agree: only port 443 is open.', badges: [{ node: 'sg', text: '443', tone: 'good' }, { node: 'code', text: '443', tone: 'good' }] },
              { title: 'Click-ops change', text: 'During an incident, an engineer adds "port 22 from 0.0.0.0/0" in the console. The code and state know nothing about it.', focus: ['eng', 'sg'], flows: [{ from: 'eng', to: 'sg', label: 'open :22', color: 'red' }], badges: [{ node: 'sg', text: '443 + 22', tone: 'bad' }] },
              { title: 'Nightly plan refreshes', text: 'The scheduled job reads the code and state, then asks AWS what the security group really looks like.', focus: ['code', 'state', 'plan', 'sg'], flows: [{ from: 'code', to: 'plan' }, { from: 'state', to: 'plan' }, { from: 'plan', to: 'sg', label: 'refresh' }] },
              { title: 'Drift detected', text: 'Reality ≠ code, so the plan shows `~ update in-place: remove ingress 22` and exits with code 2. The job posts it to Slack.', focus: ['plan', 'alert'], flows: [{ from: 'plan', to: 'alert', label: 'exit 2' }], badges: [{ node: 'alert', text: 'drift: web-sg', tone: 'warn' }] },
              { title: 'Reconcile', text: 'The team decides: the change was not wanted, so `apply` reverts it to the code. (If it *was* wanted, they would add it to `main.tf` via a PR instead.)', focus: ['plan', 'sg'], flows: [{ from: 'plan', to: 'sg', label: 'apply', color: 'green' }], badges: [{ node: 'sg', text: '443 only', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'analogy', text: 'Mutable servers are pets: named, nursed back to health when sick. Immutable servers are cattle: numbered, and replaced rather than repaired.' },
      ],
    },
    {
      title: 'Terraform / OpenTofu',
      subtopics: ['HCL syntax', 'Providers & resources', 'Variables, outputs, locals', 'State, remote backend, locking', 'Modules', 'Workspaces', 'import, moved, data sources', 'for_each, count, dynamic blocks', 'Terragrunt'],
      blocks: [
        { type: 'p', text: '**Terraform** (by HashiCorp) is the most widely used IaC tool. In 2023 it moved to a non-open-source licence, and the community forked it as **OpenTofu** (Linux Foundation): same language and commands (`tofu` instead of `terraform`). Everything below applies to both. The workflow is always: write `.tf` files → `init` (download providers) → `plan` (show the diff) → `apply` (make it so).' },
        { type: 'p', text: '**HCL** (HashiCorp Configuration Language) is the file format: **blocks** with a type and labels (`resource "aws_instance" "web" { ... }`), **arguments** (`instance_type = "t3.micro"`), and **expressions** that reference other things (`aws_subnet.a.id`). Those references let Terraform build a **dependency graph** and create things in the right order, in parallel where possible.' },
        { type: 'p', text: 'A **provider** is a plugin that knows how to talk to one API: `aws`, `google`, `azurerm`, `kubernetes`, `github`, `datadog`, `cloudflare` (there are thousands). A **resource** is one thing the provider manages: an S3 bucket, a DNS record, a GitHub repo.' },
        { type: 'code', lang: 'hcl', title: 'providers, resources, variables, locals, outputs', code: `
terraform {
  required_providers { aws = { source = "hashicorp/aws", version = "~> 5.0" } }
}
provider "aws" { region = var.region }

variable "region" { type = string, default = "eu-west-1" }   # input
variable "env"    { type = string }                          # must be passed in

locals {                                                     # computed helper values
  name = "shop-\${var.env}"
  tags = { team = "payments", env = var.env }
}

resource "aws_s3_bucket" "assets" {                          # type + local name
  bucket = "\${local.name}-assets"
  tags   = local.tags
}

output "bucket_arn" { value = aws_s3_bucket.assets.arn }     # printed after apply` },
        { type: 'p', text: '**Variables** are inputs (set via `-var`, `*.tfvars` files or `TF_VAR_x` env vars), so the same code serves dev and prod. **Locals** are named expressions to avoid repetition. **Outputs** expose values (an IP, an ARN) to the user or to other configurations and modules.' },
        { type: 'p', text: '**State** is how Terraform remembers what it created: a JSON file mapping each resource in your code (`aws_s3_bucket.assets`) to a real ID in the cloud, plus its last-known attributes. Without state it would not know which bucket is "yours" to update or delete. On a team, state must not live on a laptop: use a **remote backend** (S3, GCS, Azure Blob, Terraform Cloud) so everyone shares one copy, with **locking** so two people cannot apply at the same time and corrupt it. State can contain secrets (DB passwords), so encrypt it and restrict access.' },
        {
          type: 'iso',
          scene: {
            title: 'plan & apply with remote state and locking',
            zones: [{ id: 'be', x: 2.4, y: -0.6, w: 2.2, d: 5.4, label: 'Backend', color: 'purple' }],
            nodes: [
              { id: 'a', kind: 'user', x: 0, y: 0.4, label: 'Alice', sub: 'terraform apply', desc: 'Engineer applying a change that adds two resources.' },
              { id: 'b', kind: 'user', x: 0, y: 3.8, label: 'Bob', sub: 'terraform apply', desc: 'Another engineer who runs apply at the same moment.' },
              { id: 'st', kind: 'bucket', x: 3.4, y: 0.4, label: 'State', sub: 'S3: prod.tfstate', color: 'purple', desc: 'The shared state file in a versioned, encrypted S3 bucket.' },
              { id: 'lk', kind: 'lock', x: 3.4, y: 3.8, label: 'Lock', sub: 'DynamoDB / S3 lock', color: 'red', desc: 'A lock record. Whoever holds it is the only one allowed to change state. (Newer Terraform can lock with an S3 lockfile alone.)' },
              { id: 'api', kind: 'cloud', x: 6.8, y: 2.3, label: 'AWS API', desc: 'The real cloud. Terraform calls its APIs to read and change resources.' },
              { id: 'web', kind: 'server', x: 9.2, y: 0.6, label: 'EC2 web', appear: 3, desc: 'A resource created by this apply.' },
              { id: 'db', kind: 'db', x: 9.6, y: 4.2, label: 'RDS', appear: 3, desc: 'A second resource created by this apply.' },
            ],
            edges: [{ from: 'a', to: 'lk' }, { from: 'b', to: 'lk' }, { from: 'a', to: 'st' }, { from: 'a', to: 'api' }, { from: 'api', to: 'web' }, { from: 'api', to: 'db' }],
            steps: [
              { title: 'Take the lock', text: 'Alice runs `terraform apply`. Terraform first acquires the lock so nobody else can modify this state.', focus: ['a', 'lk'], flows: [{ from: 'a', to: 'lk', label: 'acquire' }], badges: [{ node: 'lk', text: 'held: Alice', tone: 'warn' }] },
              { title: 'Read state + refresh', text: 'It downloads the state, then asks AWS for the current attributes of every tracked resource, and diffs reality against the code.', focus: ['a', 'st', 'api'], flows: [{ from: 'st', to: 'a', label: 'state' }, { from: 'a', to: 'api', label: 'refresh' }] },
              { title: 'Plan, and a blocked second run', text: 'The plan shows `+2 to add, 0 to change, 0 to destroy`. Meanwhile Bob’s apply tries the lock and fails with "Error acquiring the state lock". Good: no corruption.', focus: ['a', 'b', 'lk'], flows: [{ from: 'b', to: 'lk', label: 'acquire', color: 'red' }], badges: [{ node: 'a', text: '+2 ~0 -0', tone: 'info' }, { node: 'b', text: 'locked out', tone: 'bad' }] },
              { title: 'Apply', text: 'Alice types `yes`. Terraform calls the AWS API to create the instance and the database, following the dependency graph.', focus: ['a', 'api', 'web', 'db'], flows: [{ from: 'a', to: 'api', label: 'create' }, { from: 'api', to: 'web' }, { from: 'api', to: 'db' }], badges: [{ node: 'web', text: 'created', tone: 'good' }, { node: 'db', text: 'created', tone: 'good' }] },
              { title: 'Write state, release lock', text: 'New resource IDs are saved to state (serial 42 → 43) and the lock is released.', focus: ['a', 'st', 'lk'], flows: [{ from: 'a', to: 'st', label: 'save v43', color: 'green' }, { from: 'a', to: 'lk', label: 'release' }], badges: [{ node: 'lk', text: 'free', tone: 'good' }] },
              { title: 'Bob retries', text: 'Bob runs again with the same code. The fresh state already contains everything, so the plan says **No changes**. Idempotent.', focus: ['b', 'lk', 'st'], flows: [{ from: 'b', to: 'lk', label: 'acquire' }, { from: 'st', to: 'b', label: 'state' }], badges: [{ node: 'b', text: 'No changes', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'hcl', title: 'remote backend with locking', code: `
terraform {
  backend "s3" {
    bucket       = "acme-terraform-state"
    key          = "shop/prod/terraform.tfstate"
    region       = "eu-west-1"
    encrypt      = true
    use_lockfile = true            # S3-native lock (older setups: dynamodb_table = "tf-locks")
  }
}` },
        { type: 'p', text: '**Modules** are Terraform’s functions: a folder of `.tf` files with input variables and outputs, called from other code. Write a `vpc` or `service` module once, then instantiate it per environment or team. Public modules on the Terraform Registry (e.g. `terraform-aws-modules/vpc/aws`) save weeks; pin their versions.' },
        { type: 'code', lang: 'hcl', title: 'calling a module', code: `
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "5.8.1"                       # pin it
  name    = "shop-\${var.env}"
  cidr    = "10.0.0.0/16"
  azs             = ["eu-west-1a", "eu-west-1b"]
  public_subnets  = ["10.0.1.0/24", "10.0.2.0/24"]
  private_subnets = ["10.0.11.0/24", "10.0.12.0/24"]
  enable_nat_gateway = true
}

resource "aws_lb" "web" { subnets = module.vpc.public_subnets }   # use its outputs` },
        { type: 'p', text: '**Workspaces** let one configuration have several independent state files (`terraform workspace new staging`), with `terraform.workspace` available in code. Handy for short-lived copies (a feature environment), but for long-lived dev/staging/prod most teams prefer **separate directories or separate state keys** per environment, because workspaces make it too easy to apply to prod while thinking you are in dev.' },
        { type: 'p', text: '**import** brings an existing, hand-made resource under Terraform’s management by recording it in state (`import { to = aws_s3_bucket.old, id = "legacy-bucket" }`, then plan; `-generate-config-out` can even write the HCL for you). **moved** blocks tell Terraform that a resource was renamed or moved into a module, so it updates state instead of destroying and recreating it. **Data sources** (`data "..."`) *read* things Terraform does not manage, like the latest Ubuntu AMI or an existing VPC.' },
        { type: 'code', lang: 'hcl', title: 'import, moved and a data source', code: `
import {                                 # adopt a bucket created by hand
  to = aws_s3_bucket.legacy
  id = "acme-legacy-uploads"
}

moved {                                  # renamed in code: don't destroy + recreate!
  from = aws_instance.web
  to   = aws_instance.frontend
}

data "aws_ami" "ubuntu" {                # read-only lookup
  most_recent = true
  owners      = ["099720109477"]         # Canonical
  filter { name = "name", values = ["ubuntu/images/*24.04-amd64-server-*"] }
}` },
        { type: 'p', text: '**count** creates N copies of a resource (`count = 3`, addressed as `aws_instance.web[0]`). **for_each** creates one copy per item of a map or set, addressed by key (`aws_s3_bucket.b["logs"]`): prefer it, because removing an item from the middle of a `count` list shifts indexes and causes resources to be destroyed and recreated. **dynamic blocks** generate repeated nested blocks (like several `ingress` rules) from a list.' },
        { type: 'code', lang: 'hcl', title: 'for_each and a dynamic block', code: `
variable "buckets" { default = { logs = "private", site = "public-read" } }

resource "aws_s3_bucket" "b" {
  for_each = var.buckets                 # one bucket per map key
  bucket   = "acme-\${each.key}"
}

resource "aws_security_group" "web" {
  name = "web"
  dynamic "ingress" {                    # one ingress block per port
    for_each = [80, 443]
    content {
      from_port   = ingress.value
      to_port     = ingress.value
      protocol    = "tcp"
      cidr_blocks = ["0.0.0.0/0"]
    }
  }
}` },
        { type: 'p', text: '**Terragrunt** is a thin wrapper around Terraform/OpenTofu for large setups. It keeps backend and provider config **DRY** (written once, inherited by every folder), lets you define each environment as a small `terragrunt.hcl` that calls a module with inputs, handles dependencies between stacks (network before database), and can run `plan`/`apply` across many folders at once.' },
        { type: 'callout', tone: 'warn', text: 'Always read the plan before `apply`. The scary line is `-/+ destroy and then create replacement` on a database: some argument changes (like the DB identifier) force replacement and would wipe data. Add `lifecycle { prevent_destroy = true }` on stateful resources.' },
      ],
    },
    {
      title: 'Other IaC tools',
      optional: true,
      subtopics: ['CloudFormation', 'AWS CDK', 'Pulumi', 'Bicep / ARM', 'Crossplane'],
      blocks: [
        { type: 'p', text: 'Terraform is not the only option. The alternatives differ mainly in two ways: are they tied to one cloud, and do you write a config language or a real programming language?' },
        {
          type: 'table',
          head: ['Tool', 'Language', 'Scope', 'Notes'],
          rows: [
            ['**CloudFormation**', 'YAML / JSON', 'AWS only', 'AWS-native; state is kept by AWS in a "stack" (no state file to manage); automatic rollback on failure'],
            ['**AWS CDK**', 'TypeScript, Python, Java, Go…', 'AWS (generates CloudFormation)', 'Real code with loops, classes and high-level "constructs" that set sensible defaults'],
            ['**Pulumi**', 'TypeScript, Python, Go, C#…', 'Multi-cloud', 'Like Terraform’s model (providers + state) but in general-purpose languages; easy unit testing'],
            ['**Bicep / ARM**', 'Bicep DSL (compiles to ARM JSON)', 'Azure only', 'Azure-native; Bicep is the readable replacement for verbose ARM templates'],
            ['**Crossplane**', 'Kubernetes YAML (CRDs)', 'Multi-cloud', 'Runs inside Kubernetes and continuously reconciles cloud resources like K8s objects; used for internal platforms'],
          ],
        },
        { type: 'code', lang: 'typescript', title: 'AWS CDK: infrastructure in TypeScript', code: `
const bucket = new s3.Bucket(this, 'Uploads', {
  versioned: true,
  encryption: s3.BucketEncryption.S3_MANAGED,
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
});
const fn = new lambda.Function(this, 'Thumbnailer', { /* ... */ });
bucket.grantRead(fn);   // CDK writes the least-privilege IAM policy for you` },
        { type: 'callout', tone: 'tip', text: 'If your team is AWS-only and strong in TypeScript, CDK feels natural. If you span several clouds and SaaS (Datadog, GitHub, Cloudflare), Terraform/OpenTofu’s provider ecosystem is hard to beat.' },
      ],
    },
    {
      title: 'Configuration management',
      subtopics: ['Ansible (inventory, playbooks, roles, handlers, Vault, Galaxy)', 'Chef', 'Puppet', 'SaltStack'],
      blocks: [
        { type: 'p', text: 'Terraform creates the server; **configuration management** sets up what is inside it: packages, users, config files, services, and keeps them that way. It matters most for long-lived VMs, on-prem fleets and network devices. **Ansible** is the most popular because it is **agentless**: it connects over plain SSH (or WinRM) from a control machine and runs small Python modules on each host, so there is nothing to install on servers.' },
        {
          type: 'list',
          items: [
            '**Inventory**: the list of hosts, grouped (`[web]`, `[db]`), with per-group variables. Can be a static file or **dynamic** (pulled from AWS by tags).',
            '**Playbook**: a YAML file mapping groups of hosts to a list of **tasks**. Each task calls an idempotent **module** (`apt`, `template`, `service`, `user`) that describes desired state.',
            '**Roles**: a standard folder layout (`tasks/`, `templates/`, `handlers/`, `defaults/`) packaging everything to set up one thing, like an `nginx` role, reusable across playbooks.',
            '**Handlers**: tasks that run only when **notified** by a task that actually changed something, and only once at the end: e.g. restart nginx only if its config file changed.',
            '**Ansible Vault**: encrypts secret files/variables (passwords, keys) so they can be committed to Git; decrypted at run time with a password or key.',
            '**Galaxy**: a public hub of community roles and collections (`ansible-galaxy install geerlingguy.docker`), like npm for Ansible.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Ansible pushes config over SSH, idempotently',
            nodes: [
              { id: 'vault', kind: 'lock', x: -0.6, y: -0.8, label: 'Vault file', sub: 'encrypted secrets', color: 'red', desc: 'Encrypted variables (e.g. the DB password) decrypted in memory on the control node during the run.' },
              { id: 'ctl', kind: 'server', x: 1.8, y: 2.4, label: 'Control node', sub: 'ansible-playbook', color: 'purple', desc: 'Your laptop or a CI runner. Reads inventory and playbook, then connects to each host over SSH. No agents on the servers.' },
              { id: 'inv', kind: 'doc', x: -0.6, y: 4.6, label: 'Inventory', sub: '[web] 3 hosts', desc: 'Lists hosts in groups. Could be dynamic, e.g. "every EC2 instance tagged role=web".' },
              { id: 'w1', kind: 'server', x: 5.2, y: -0.2, label: 'web-1', desc: 'Ubuntu server in the web group.' },
              { id: 'w2', kind: 'server', x: 5.2, y: 2.2, label: 'web-2', desc: 'Ubuntu server in the web group.' },
              { id: 'w3', kind: 'server', x: 5.2, y: 4.6, label: 'web-3', desc: 'Ubuntu server in the web group.' },
            ],
            edges: [{ from: 'inv', to: 'ctl' }, { from: 'vault', to: 'ctl', dashed: true }, { from: 'ctl', to: 'w1' }, { from: 'ctl', to: 'w2' }, { from: 'ctl', to: 'w3' }],
            steps: [
              { title: 'Read inventory and secrets', text: '`ansible-playbook -i inventory site.yml --ask-vault-pass`. The control node finds the 3 hosts in `[web]` and decrypts the vaulted variables.', focus: ['ctl', 'inv', 'vault'], flows: [{ from: 'inv', to: 'ctl', label: 'hosts' }, { from: 'vault', to: 'ctl', label: 'decrypt' }] },
              { title: 'Push over SSH', text: 'For each task, Ansible SSHes to all hosts in parallel, copies a small module, runs it, and removes it. Tasks: install nginx, template `nginx.conf`, ensure service running.', focus: ['ctl', 'w1', 'w2', 'w3'], flows: [{ from: 'ctl', to: 'w1', label: 'SSH' }, { from: 'ctl', to: 'w2', label: 'SSH' }, { from: 'ctl', to: 'w3', label: 'SSH' }] },
              { title: 'First run: changes + handler', text: 'Everything is new, so tasks report **changed**. The config task notified the `restart nginx` handler, which runs once at the end.', badges: [{ node: 'w1', text: 'changed=3', tone: 'warn' }, { node: 'w2', text: 'changed=3', tone: 'warn' }, { node: 'w3', text: 'changed=3', tone: 'warn' }] },
              { title: 'Second run: nothing to do', text: 'Run it again: every module sees the desired state already exists. `changed=0`, no restart. That is idempotency.', flows: [{ from: 'ctl', to: 'w1' }, { from: 'ctl', to: 'w2' }, { from: 'ctl', to: 'w3' }], badges: [{ node: 'w1', text: 'ok', tone: 'good' }, { node: 'w2', text: 'ok', tone: 'good' }, { node: 'w3', text: 'ok', tone: 'good' }] },
              { title: 'Fix drift on one host', text: 'Someone hand-edited `nginx.conf` on web-3. The next run rewrites only that file, notifies the handler, and restarts nginx on web-3 only.', focus: ['ctl', 'w3'], flows: [{ from: 'ctl', to: 'w3', label: 'template', color: 'orange' }], badges: [{ node: 'w3', text: 'changed=1 → restart', tone: 'warn' }, { node: 'w1', text: 'ok', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'a playbook with a handler', code: `
- hosts: web
  become: true                         # use sudo
  tasks:
    - name: Install nginx
      apt: { name: nginx, state: present, update_cache: true }

    - name: Deploy config
      template: { src: nginx.conf.j2, dest: /etc/nginx/nginx.conf }
      notify: restart nginx            # only fires if this task CHANGED the file

    - name: Nginx running and enabled
      service: { name: nginx, state: started, enabled: true }

  handlers:
    - name: restart nginx
      service: { name: nginx, state: restarted }` },
        {
          type: 'table',
          head: ['Tool', 'Model', 'Language', 'Notes'],
          rows: [
            ['**Ansible**', 'Push, agentless (SSH)', 'YAML playbooks', 'Easiest to start; great for ad-hoc tasks and orchestration'],
            ['**Chef**', 'Pull: agent on each node fetches "cookbooks" from a Chef server', 'Ruby DSL (recipes)', 'Very flexible, developer-oriented; steeper learning curve'],
            ['**Puppet**', 'Pull: agent checks in every 30 min and enforces a catalog', 'Puppet DSL (manifests)', 'Strong continuous enforcement and reporting; big in large enterprises'],
            ['**SaltStack**', 'Push or pull with agents (minions) over a fast message bus', 'YAML + Jinja (states)', 'Very fast at huge scale; event-driven remote execution'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'In a container + Kubernetes world, config management inside servers matters less (images are pre-built). You will still meet Ansible for VMs, databases, bastion hosts and one-off fleet tasks like "rotate this cert on 200 servers".' },
      ],
    },
    {
      title: 'Image building',
      subtopics: ['Packer', 'Golden AMIs', 'cloud-init'],
      blocks: [
        { type: 'p', text: 'If every new server has to install packages and configure itself at boot, scaling out is slow (minutes) and fragile (the package mirror is down, a newer version breaks). The fix is to **bake** as much as possible into the machine image ahead of time, and only **fry** small per-instance settings at boot.' },
        { type: 'p', text: '**Packer** (HashiCorp) builds machine images from a template: it starts a temporary VM from a base image, runs provisioners (shell scripts, Ansible), snapshots the disk into a new image (an AMI on AWS, or Azure/GCP images, Docker images), and deletes the temporary VM. A **golden AMI** is such a pre-approved company base image: patched OS, hardening, security and monitoring agents, maybe your runtime, rebuilt on a schedule and used by every team.' },
        {
          type: 'iso',
          scene: {
            title: 'Bake with Packer, fry with cloud-init',
            nodes: [
              { id: 'base', kind: 'disk', x: 0, y: 2, label: 'Base AMI', sub: 'Ubuntu 24.04', desc: 'The vendor’s stock image to start from.' },
              { id: 'tmp', kind: 'server', x: 2.6, y: 2, label: 'Temp builder', sub: 'Packer VM', color: 'slate', vanish: 3, desc: 'A throwaway instance Packer launches to install things on. Deleted after the snapshot.' },
              { id: 'gold', kind: 'disk', x: 5.2, y: 2, label: 'Golden AMI', sub: 'app-base-v42', color: 'yellow', desc: 'Snapshot with OS patches, hardening, agents and runtime pre-installed. Versioned and shared with all accounts.' },
              { id: 'ci', kind: 'doc', x: 5.2, y: 4.6, label: 'cloud-init', sub: 'user data', appear: 3, desc: 'A small script/YAML passed at launch. Runs on first boot for per-instance settings.' },
              { id: 'i1', kind: 'server', x: 8.6, y: 0.6, label: 'Instance', sub: 'prod, AZ a', color: 'orange', appear: 3, desc: 'Launched by an Auto Scaling Group from the golden AMI.' },
              { id: 'i2', kind: 'server', x: 8.6, y: 3.4, label: 'Instance', sub: 'prod, AZ b', color: 'orange', appear: 3, desc: 'Identical to every other instance from the same AMI version.' },
            ],
            edges: [{ from: 'base', to: 'tmp' }, { from: 'tmp', to: 'gold' }, { from: 'gold', to: 'i1' }, { from: 'gold', to: 'i2' }, { from: 'ci', to: 'i1', dashed: true }, { from: 'ci', to: 'i2', dashed: true }],
            steps: [
              { title: 'Start a builder', text: '`packer build` launches a temporary VM from the stock Ubuntu image.', focus: ['base', 'tmp'], flows: [{ from: 'base', to: 'tmp', label: 'launch' }] },
              { title: 'Provision', text: 'Provisioners run: `apt upgrade`, CIS hardening, install the monitoring agent and Java runtime (often via an Ansible playbook).', focus: ['tmp'], badges: [{ node: 'tmp', text: 'installing…', tone: 'info' }] },
              { title: 'Snapshot', text: 'Packer stops the VM, snapshots its disk as `app-base-v42`, then terminates the builder.', focus: ['tmp', 'gold'], flows: [{ from: 'tmp', to: 'gold', label: 'snapshot' }], badges: [{ node: 'gold', text: 'v42', tone: 'good' }] },
              { title: 'Fast, identical launches', text: 'The ASG launches instances from v42. Nothing to install at boot, so they are ready in ~40 s instead of ~6 min, and all identical.', focus: ['gold', 'i1', 'i2'], flows: [{ from: 'gold', to: 'i1', label: 'boot' }, { from: 'gold', to: 'i2', label: 'boot' }], badges: [{ node: 'i1', text: 'ready 40 s', tone: 'good' }] },
              { title: 'cloud-init does the last mile', text: 'On first boot, cloud-init reads the user data: set hostname, write the env name, fetch secrets, start the app. Only per-instance bits are left to boot time.', focus: ['ci', 'i1', 'i2'], flows: [{ from: 'ci', to: 'i1', label: 'user data' }, { from: 'ci', to: 'i2', label: 'user data' }] },
              { title: 'Patch by replacing', text: 'Next month a CVE appears. Instead of SSH-patching, build v43 and roll the ASG onto it (immutable infrastructure). Roll back = v42.', focus: ['gold', 'i1', 'i2'], badges: [{ node: 'gold', text: 'v43 rolling', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'hcl', title: 'Packer template (HCL)', code: `
source "amazon-ebs" "base" {
  region        = "eu-west-1"
  instance_type = "t3.small"
  source_ami_filter {
    filters     = { name = "ubuntu/images/*24.04-amd64-server-*" }
    owners      = ["099720109477"]
    most_recent = true
  }
  ssh_username = "ubuntu"
  ami_name     = "app-base-{{timestamp}}"
}

build {
  sources = ["source.amazon-ebs.base"]
  provisioner "shell"   { inline = ["sudo apt-get update", "sudo apt-get -y upgrade"] }
  provisioner "ansible" { playbook_file = "harden.yml" }
}` },
        { type: 'p', text: '**cloud-init** is the standard first-boot agent on nearly every cloud Linux image. It reads **user data** passed at launch (a shell script or a `#cloud-config` YAML) and applies it once: create users and SSH keys, write files, install a few packages, run commands. Keep it small: heavy lifting belongs in the image.' },
        { type: 'code', lang: 'yaml', title: 'cloud-init user data', code: `
#cloud-config
hostname: web
write_files:
  - path: /etc/app/env
    content: "ENV=prod\\nREGION=eu-west-1\\n"
runcmd:
  - systemctl enable --now app` },
      ],
    },
    {
      title: 'IaC quality & policy',
      subtopics: ['terraform fmt / validate', 'tflint', 'Checkov / tfsec / Trivy config', 'OPA / Sentinel policy as code', 'Infracost'],
      blocks: [
        { type: 'p', text: 'Infrastructure code deserves the same CI as application code, arguably more: a bad change can delete a database or open a port to the world. A typical IaC pull request runs a series of automated checks and posts the plan for a human to review.' },
        {
          type: 'iso',
          scene: {
            title: 'An infrastructure PR through policy gates',
            nodes: [
              { id: 'pr', kind: 'code', x: 0, y: 2, label: 'Pull request', sub: 'main.tf changed', desc: 'A PR adding an S3 bucket and a bigger database instance.' },
              { id: 'fmt', kind: 'pipeline', x: 2.6, y: 2, label: 'fmt + tflint', sub: 'validate', color: 'blue', desc: '`terraform fmt -check`, `terraform validate` and `tflint`: formatting, syntax and provider-aware mistakes.' },
              { id: 'chk', kind: 'firewall', x: 5.2, y: 2, label: 'Checkov', sub: 'security rules', color: 'red', desc: 'Static security scanning of IaC against hundreds of built-in rules.' },
              { id: 'opa', kind: 'lock', x: 7.8, y: 2, label: 'OPA policy', sub: 'company rules', color: 'purple', desc: 'Custom rules written as code, evaluated against the plan: required tags, allowed regions, instance sizes.' },
              { id: 'cost', kind: 'monitor', x: 7.8, y: 4.8, label: 'Infracost', sub: 'cost diff', desc: 'Estimates the monthly cost change of the plan and comments it on the PR.' },
              { id: 'rev', kind: 'user', x: 5.2, y: 4.8, label: 'Reviewer', desc: 'A teammate who reads the plan, the cost and the check results before approving.' },
            ],
            edges: [{ from: 'pr', to: 'fmt' }, { from: 'fmt', to: 'chk' }, { from: 'chk', to: 'opa' }, { from: 'opa', to: 'cost' }, { from: 'cost', to: 'rev' }],
            steps: [
              { title: 'Format and validate', text: '`fmt` finds bad indentation; `tflint` notices `t3.mirco` is not a real instance type, something `validate` alone would miss.', focus: ['pr', 'fmt'], flows: [{ from: 'pr', to: 'fmt' }], badges: [{ node: 'fmt', text: 'invalid type', tone: 'bad' }] },
              { title: 'Security scan', text: 'After the fix, Checkov flags `CKV_AWS_19`: the new S3 bucket has no encryption and no public-access block. The author adds them.', focus: ['fmt', 'chk'], flows: [{ from: 'fmt', to: 'chk' }], badges: [{ node: 'chk', text: 'S3 unencrypted', tone: 'bad' }] },
              { title: 'Company policy', text: 'OPA evaluates the plan JSON: every resource needs a `team` tag, and only `eu-*` regions are allowed. Tags were missing, so it fails until they are added.', focus: ['chk', 'opa'], flows: [{ from: 'chk', to: 'opa', label: 'plan.json' }], badges: [{ node: 'opa', text: 'missing tag', tone: 'warn' }] },
              { title: 'Cost estimate', text: 'Infracost comments: "monthly cost +$312 (db.r6g.xlarge)". Nobody is surprised by the bill.', focus: ['opa', 'cost'], flows: [{ from: 'opa', to: 'cost' }], badges: [{ node: 'cost', text: '+$312/mo', tone: 'info' }] },
              { title: 'Human review, then apply', text: 'All gates green. A reviewer reads the plan and cost, approves, and CI runs `apply` on merge.', focus: ['cost', 'rev'], flows: [{ from: 'cost', to: 'rev', label: 'PR comment' }], badges: [{ node: 'rev', text: 'approved', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'list',
          items: [
            '**terraform fmt / validate**: `fmt` rewrites files to the canonical style (`-check` in CI fails if not formatted); `validate` checks syntax, references and types without touching the cloud.',
            '**tflint**: a linter with provider-specific rules: invalid instance types, deprecated arguments, unused variables, naming conventions.',
            '**Checkov / tfsec / Trivy config**: static security scanners for IaC (Terraform, CloudFormation, Kubernetes, Dockerfiles). They catch unencrypted storage, public buckets, `0.0.0.0/0` on SSH, missing logging. tfsec has been folded into Trivy (`trivy config .`).',
            '**OPA / Sentinel policy as code**: your organisation’s own rules, written as code and enforced automatically. **OPA** (Open Policy Agent) uses the Rego language and works with anything that produces JSON (Terraform plans via conftest, Kubernetes admission). **Sentinel** is HashiCorp’s equivalent inside Terraform Cloud/Enterprise.',
            '**Infracost**: reads the plan and estimates the monthly cost difference, posted as a PR comment, so cost becomes part of code review.',
          ],
        },
        { type: 'code', lang: 'bash', title: 'the checks in CI', code: `
terraform fmt -check -recursive
terraform init -backend=false && terraform validate
tflint --recursive
checkov -d .                          # or: trivy config .
terraform plan -out=tfplan && terraform show -json tfplan > plan.json
conftest test plan.json -p policy/    # OPA policies in Rego
infracost diff --path plan.json` },
        { type: 'code', lang: 'rego', title: 'an OPA policy: every new resource must have a team tag', code: `
package terraform

deny contains msg if {
  rc := input.resource_changes[_]
  rc.change.actions[_] == "create"
  not rc.change.after.tags.team
  msg := sprintf("%s is missing the 'team' tag", [rc.address])
}` },
        { type: 'callout', tone: 'key', text: 'The PR is the control point: code review + plan output + automated policy + cost, and then only CI (not laptops) runs `apply` against production.' },
      ],
    },
  ],
  sde: [
    'When your service needs a bucket, queue or DB, open a PR against the team’s Terraform (usually by calling an existing module) instead of clicking it in the console.',
    'Read `terraform plan` output in reviews: look for `destroy` / `-/+ replacement` on stateful resources, unexpected changes (drift), and the Infracost number.',
    'Never edit infrastructure by hand in prod; if you must during an incident, write it down and back-port the change to code right after so the next apply does not revert it.',
    'Use `for_each` (not `count`) for lists of similar resources, and `moved` blocks when renaming, to avoid accidental destroy/recreate.',
    'Expose values other teams need (URLs, ARNs) as module outputs, and read shared things (VPC, AMI) with data sources rather than hard-coding IDs.',
    'Fix Checkov/tflint findings like failing tests; if a rule truly does not apply, suppress it inline with a comment explaining why.',
    'Prefer baked images (Packer/Docker) plus small cloud-init over long boot scripts; it makes scale-out fast and rollbacks trivial.',
  ],
  project: 'Rebuild the cloud project above fully in Terraform modules with remote state; configure servers with Ansible.',
  tools: 'Terraform, OpenTofu, Ansible, Packer, Checkov',
};

export default chapter;
