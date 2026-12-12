import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'finops',
  track: 'devops',
  order: 19,
  title: 'FinOps & cost optimisation',
  why: 'Cloud bills are an engineering problem.',
  level: 'Advanced',
  duration: '1–2 weeks',
  tldr:
    'In the cloud, every engineer can spend money with one API call or one line of Terraform, so cost is decided in code review, not in procurement. **FinOps** is the practice of making that spend visible (who spent what, on which feature), cutting waste (idle, oversized, wrongly priced resources) and keeping it under control with budgets and checks in the pipeline. The goal is not the smallest bill; it is **the most value per dollar**.',
  analogy:
    'Running in the cloud is like a shared office electricity bill. If nobody knows which floor uses what, nobody turns off the lights. FinOps installs a meter on every floor (tags), shows each team its own bill (showback), swaps in cheaper bulbs (rightsizing, spot), buys power in bulk (savings plans), and adds motion sensors so empty rooms go dark (scale to zero).',
  topics: [
    {
      title: 'FinOps basics',
      subtopics: ['FinOps framework (inform, optimise, operate)', 'Unit economics', 'Showback & chargeback'],
      blocks: [
        { type: 'p', text: 'FinOps (“cloud financial operations”) brings engineering, finance and product together around cost. The FinOps Foundation describes it as a loop with three phases that you go round continuously, each time a little more mature (they call the maturity levels *crawl, walk, run*).' },
        {
          type: 'table',
          head: ['Phase', 'Question', 'Typical activities'],
          rows: [
            ['**Inform**', 'Where is the money going, and who owns it?', 'Tagging, cost allocation, dashboards, showback, forecasting, anomaly alerts'],
            ['**Optimise**', 'How do we pay less for the same value?', 'Rightsizing, deleting idle resources, spot, savings plans, storage tiers, scale to zero'],
            ['**Operate**', 'How do we keep it that way?', 'Budgets, policies (“no untagged resources”), cost checks in PRs, regular reviews, KPIs'],
          ],
        },
        { type: 'p', text: '**Unit economics** turns a scary total (“we spend $400k a month”) into a number tied to business value: **cost per unit of something the business cares about**, such as cost per 1,000 API requests, per active customer, per order or per GB processed. If the bill grows 30% while orders grow 60%, cost per order *fell*: that is healthy growth. Unit cost is the right KPI because it separates “we are growing” from “we are wasteful”.' },
        { type: 'code', lang: 'python', title: 'unit cost: the number to put on a dashboard', code: `
monthly = {
    "jan": {"cloud_cost": 310_000, "orders": 1_900_000},
    "feb": {"cloud_cost": 352_000, "orders": 2_600_000},
}
for month, m in monthly.items():
    per_1k = m["cloud_cost"] / m["orders"] * 1000
    print(f"{month}: \${per_1k:.0f} per 1k orders")
# jan: $163 per 1k orders
# feb: $135 per 1k orders   <- bill went up 14%, but each order got 17% cheaper` },
        { type: 'p', text: '**Showback** means showing each team what its services cost, without moving money: a monthly report or dashboard per team. It creates awareness and friendly pressure. **Chargeback** goes one step further: the cost is actually billed to that team’s or business unit’s budget, so it shows up in their P&L. Most companies start with showback and move to chargeback once allocation is accurate, because charging people for numbers they don’t trust causes arguments, not savings.' },
        { type: 'callout', tone: 'key', text: 'FinOps is a team sport: finance sets budgets, product decides what value is worth, and **engineers make most of the decisions that create cost**. The cheapest moment to save money is before the resource exists.' },
      ],
    },
    {
      title: 'Techniques',
      subtopics: ['Tagging & cost allocation', 'Rightsizing', 'Spot / preemptible instances', 'Reserved instances & savings plans', 'Storage lifecycle policies', 'Scale to zero'],
      blocks: [
        { type: 'p', text: '**Tagging & cost allocation.** A tag (AWS/Azure) or label (GCP, Kubernetes) is a key/value on a resource such as `team=search`, `service=indexer`, `env=prod`. The billing export carries those tags on every line item, so you can group spend by team or service. Shared costs (a shared cluster, networking, support plan) are split by a rule, such as proportional to usage. Untagged spend is the enemy: if you can’t say who owns it, nobody will optimise it.' },
        {
          type: 'iso',
          scene: {
            title: 'From tags to a per-team bill',
            caption: 'Tags on resources flow through the billing export into showback reports.',
            zones: [{ id: 'acct', x: -0.8, y: -0.6, w: 1.8, d: 7.4, label: 'AWS account', color: 'orange' }],
            nodes: [
              { id: 'ec2', kind: 'server', x: 0, y: 0.4, label: 'EC2 fleet', sub: 'team=search', desc: 'Instances tagged with the owning team, service and environment.' },
              { id: 'rds', kind: 'db', x: 0, y: 3, label: 'RDS', sub: 'team=checkout', desc: 'A database tagged to the checkout team.' },
              { id: 's3', kind: 'bucket', x: 0, y: 5.6, label: 'S3 bucket', sub: 'no tags', color: 'red', desc: 'Created by hand two years ago. Nobody knows who owns it, so it shows up as “unallocated”.' },
              { id: 'cur', kind: 'bucket', x: 3, y: 3, label: 'Billing export', sub: 'CUR / FOCUS', desc: 'Hourly, line-item cost data with resource tags, delivered to a bucket. FOCUS is the open standard format across clouds.' },
              { id: 'tool', kind: 'monitor', x: 5.8, y: 3, label: 'Cost tool', sub: 'group by team', desc: 'Cost Explorer, a BI tool, Kubecost or a FinOps platform that groups and splits the costs.' },
              { id: 'ra', kind: 'doc', x: 8.6, y: 1.4, label: 'Search report', desc: 'Monthly showback for the search team: total, trend, top services, savings ideas.' },
              { id: 'rb', kind: 'doc', x: 8.6, y: 4.6, label: 'Checkout report', desc: 'The same for checkout. With chargeback, this amount is moved to their budget.' },
              { id: 'pol', kind: 'firewall', x: 3, y: 6.4, label: 'Tag policy', appear: 3, desc: 'An AWS tag policy / SCP or OPA rule that refuses to create resources without required tags.' },
            ],
            edges: [{ from: 'ec2', to: 'cur' }, { from: 'rds', to: 'cur' }, { from: 's3', to: 'cur' }, { from: 'cur', to: 'tool' }, { from: 'tool', to: 'ra' }, { from: 'tool', to: 'rb' }, { from: 'pol', to: 's3', dashed: true }],
            steps: [
              { title: 'Usage with tags', text: 'Every hour each resource generates cost line items, carrying its tags.', focus: ['ec2', 'rds', 's3', 'cur'], flows: [{ from: 'ec2', to: 'cur', label: '$ team=search' }, { from: 'rds', to: 'cur', label: '$ team=checkout' }, { from: 's3', to: 'cur', label: '$ ???' }] },
              { title: 'Group by team', text: 'The cost tool reads the export and groups spend by the `team` tag. Shared costs are split by a rule, e.g. by each team’s share of CPU.', focus: ['cur', 'tool'], flows: [{ from: 'cur', to: 'tool', label: 'line items' }] },
              { title: 'Unallocated spend', text: '18% of the bill has no team tag. This is usually where the waste hides: forgotten buckets, old snapshots, test VMs.', focus: ['s3', 'tool'], badges: [{ node: 's3', text: 'owner?', tone: 'bad' }, { node: 'tool', text: '18% untagged', tone: 'warn' }] },
              { title: 'Enforce tagging', text: 'A tag policy blocks new untagged resources, and the old bucket is traced to a team and tagged (or deleted).', focus: ['pol', 's3'], flows: [{ from: 'pol', to: 's3', label: 'require tags' }], badges: [{ node: 'tool', text: '2% untagged', tone: 'good' }] },
              { title: 'Showback', text: 'Each team gets its own report and dashboard, with trends and top cost drivers.', focus: ['tool', 'ra', 'rb'], flows: [{ from: 'tool', to: 'ra', label: '$41k' }, { from: 'tool', to: 'rb', label: '$27k' }] },
              { title: 'Chargeback', text: 'Once teams trust the numbers, finance charges each amount to the team’s budget. Now a cheaper design directly frees up that team’s money.', focus: ['ra', 'rb'], badges: [{ node: 'ra', text: 'charged', tone: 'info' }, { node: 'rb', text: 'charged', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'hcl', title: 'tag everything by default in Terraform', code: `
provider "aws" {
  region = "eu-west-1"
  default_tags {               # added to every resource this provider creates
    tags = {
      team    = "checkout"
      service = "payments-api"
      env     = "prod"
    }
  }
}` },
        { type: 'p', text: '**Rightsizing** means matching resource size to real usage. Clouds and Kubernetes bill for what you *reserve*, not what you use: a VM with 16 vCPU running at 5% costs the same as one at 90%, and a pod requesting 4 CPU blocks 4 CPU on a node even if it uses 0.3. Look at p95 usage over a couple of weeks, then shrink instance types or Kubernetes requests, leaving headroom. Tools: AWS Compute Optimizer, Kubernetes VPA recommendations, Kubecost.' },
        { type: 'p', text: '**Spot / preemptible instances** are spare cloud capacity sold at 60–90% off, with a catch: the provider can take them back with short notice (2 minutes on AWS, 30 seconds on GCP/Azure). They are great for stateless, replicated or retryable work (web replicas, CI runners, batch jobs) and bad for single-instance databases. The trick is to diversify across instance types and zones and to handle the interruption gracefully.' },
        {
          type: 'iso',
          scene: {
            title: 'Rightsizing a pod and surviving a spot interruption',
            caption: 'Smaller requests pack onto fewer nodes; spot nodes are cheap if pods can move.',
            zones: [{ id: 'cl', x: 2, y: -0.4, w: 2, d: 6.8, label: 'spot node pool', color: 'teal' }],
            nodes: [
              { id: 'aws', kind: 'cloud', x: -0.4, y: 0, label: 'EC2', sub: 'spot market', color: 'orange', desc: 'Sells spare capacity at a discount and can reclaim it with a 2-minute warning.' },
              { id: 'karp', kind: 'k8s', x: -0.4, y: 3.4, label: 'Karpenter', sub: 'autoscaler', desc: 'Node autoscaler. Picks the cheapest instance types that fit pending pods, and handles spot interruption notices by draining nodes early.' },
              { id: 'n1', kind: 'server', x: 3, y: 0.6, label: 'Spot node A', sub: 'm6i.xlarge', vanish: 5, desc: 'A spot instance ~70% cheaper than on-demand.' },
              { id: 'n2', kind: 'server', x: 3, y: 4, label: 'Spot node B', sub: 'c7g.xlarge', appear: 3, desc: 'A replacement of a different type/zone, so one capacity pool running dry doesn’t hurt.' },
              { id: 'api', kind: 'container', x: 6, y: 1.4, label: 'api pods', sub: '3 replicas', desc: 'Stateless web pods. Requests were 4 CPU / 8 GiB each, set years ago “to be safe”.' },
              { id: 'mon', kind: 'monitor', x: 8.6, y: 3.4, label: 'Kubecost', sub: 'request vs usage', desc: 'Compares what each workload reserves with what it actually uses, and prices the difference.' },
            ],
            edges: [{ from: 'aws', to: 'karp', dashed: true }, { from: 'karp', to: 'n1' }, { from: 'karp', to: 'n2' }, { from: 'n1', to: 'api' }, { from: 'n2', to: 'api' }, { from: 'mon', to: 'api', dashed: true }],
            steps: [
              { title: 'Paying for air', text: 'Kubecost shows the api pods request 4 CPU each but use 0.4 at p95. The cluster is buying 10× the CPU it needs.', focus: ['mon', 'api'], flows: [{ from: 'mon', to: 'api', label: 'p95 0.4 CPU' }], badges: [{ node: 'api', text: 'req 4 · uses 0.4', tone: 'warn' }] },
              { title: 'Rightsize', text: 'Requests are lowered to 1 CPU / 2 GiB (still 2× headroom). The pods now fit on one node instead of three, and Karpenter removes the empty nodes.', focus: ['api', 'n1', 'karp'], badges: [{ node: 'api', text: 'req 1 CPU', tone: 'good' }, { node: 'mon', text: '−$2.1k/mo', tone: 'good' }] },
              { title: 'Run on spot', text: 'The node pool uses spot capacity, ~70% cheaper. Fine for these pods: they are stateless and have 3 replicas.', focus: ['aws', 'karp', 'n1'], flows: [{ from: 'karp', to: 'n1', label: 'spot' }], badges: [{ node: 'n1', text: '−70%', tone: 'good' }] },
              { title: 'Interruption notice', text: 'AWS wants node A back and sends a 2-minute warning. Karpenter immediately launches a replacement of a different instance type.', focus: ['aws', 'karp', 'n1', 'n2'], flows: [{ from: 'aws', to: 'karp', label: '2-min notice', color: 'red' }, { from: 'karp', to: 'n2', label: 'launch' }], badges: [{ node: 'n1', text: 'interrupting', tone: 'warn' }] },
              { title: 'Drain and reschedule', text: 'Node A is cordoned and drained. A PodDisruptionBudget keeps at least 2 replicas serving while pods move to node B.', down: ['n1'], focus: ['n1', 'n2', 'api'], flows: [{ from: 'n2', to: 'api', label: 'reschedule', color: 'green' }], badges: [{ node: 'api', text: '2/3 ready', tone: 'info' }] },
              { title: 'Back to normal', text: 'Node A is gone, all pods run on node B. Users saw nothing, and the bill is a fraction of the original.', focus: ['n2', 'api'], badges: [{ node: 'api', text: '3/3 ready', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Reserved instances & savings plans** are discounts (up to ~70%) in exchange for a **commitment**: “we will spend $X/hour on compute for 1 or 3 years”. Reserved instances lock a specific instance family/region; savings plans commit to a dollar amount per hour and apply flexibly across instance types, Fargate and Lambda. The rule of thumb: cover your stable **baseline** (the usage that never goes away at 3 a.m.) with commitments, handle the daily peaks with on-demand or spot, and don’t commit before rightsizing, or you lock in waste.' },
        {
          type: 'table',
          head: ['Pricing model', 'Discount', 'Commitment', 'Use for'],
          rows: [
            ['On-demand', '0%', 'None', 'Spiky, unknown or short-lived load'],
            ['Spot / preemptible', '60–90%', 'None, but can be reclaimed', 'Stateless, batch, CI, fault-tolerant'],
            ['Savings plan', '~30–65%', '$/hour for 1–3 years', 'Steady baseline, flexible across types'],
            ['Reserved instance', '~30–70%', 'Specific instance family, 1–3 years', 'Very stable workloads (e.g. databases)'],
          ],
        },
        { type: 'p', text: '**Storage lifecycle policies** move data to cheaper tiers as it ages and delete it when no longer needed. S3 Standard costs roughly 5× more than Glacier Instant Retrieval and ~20× more than Deep Archive. Logs, backups and old uploads are usually read rarely after 30 days, so a lifecycle rule can cut storage cost dramatically. Don’t forget snapshots, old container images and unattached disks, which quietly accumulate.' },
        { type: 'code', lang: 'json', title: 'S3 lifecycle: tier down, then delete', code: `
{
  "Rules": [{
    "ID": "logs-tiering",
    "Filter": { "Prefix": "logs/" },
    "Status": "Enabled",
    "Transitions": [
      { "Days": 30,  "StorageClass": "STANDARD_IA" },
      { "Days": 90,  "StorageClass": "GLACIER_IR" }
    ],
    "Expiration": { "Days": 365 }
  }]
}` },
        { type: 'p', text: '**Scale to zero** means running *nothing* when there is no work. Dev and test environments sit idle about 70% of the week (nights and weekends); scaling them down outside working hours alone saves a lot. Event-driven workloads can scale to zero whenever their queue is empty or no requests arrive, using serverless (Lambda, Cloud Run), Knative or KEDA, accepting a short **cold start** on the first request.' },
        {
          type: 'iso',
          scene: {
            title: 'Scale to zero for a test environment',
            caption: 'No traffic, no pods, no nodes, no bill. The first request wakes it up.',
            zones: [{ id: 'ns', x: 4.4, y: -0.4, w: 2.2, d: 5.8, label: 'ns: staging', color: 'blue' }],
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 2.4, label: 'Tester', desc: 'Someone using the staging environment during work hours.' },
              { id: 'icp', kind: 'gateway', x: 2.6, y: 2.4, label: 'KEDA HTTP', sub: 'interceptor', desc: 'A small proxy that counts requests and can hold them while the app scales up from zero.' },
              { id: 'keda', kind: 'k8s', x: 2.4, y: 5.4, label: 'KEDA', sub: 'autoscaler', desc: 'Scales Deployments on events (queue length, HTTP rate, cron) and, unlike the plain HPA, all the way to 0 replicas.' },
              { id: 'p1', kind: 'container', x: 5.4, y: 0.6, label: 'app pod 1', vanish: 2, desc: 'Running while there is traffic.' },
              { id: 'p2', kind: 'container', x: 5.4, y: 3.6, label: 'app pod 2', vanish: 2, desc: 'Second replica serving daytime traffic.' },
              { id: 'p3', kind: 'container', x: 5.4, y: 3.6, label: 'app pod', sub: 'cold start', appear: 3, desc: 'Started on demand by KEDA when a request arrives after scale-to-zero. Takes ~20–40 s including a new node.' },
              { id: 'node', kind: 'server', x: 8.4, y: 2, label: 'Node pool', sub: 'spot', desc: 'The autoscaler removes nodes when no pods need them, which is where the real saving comes from.' },
            ],
            edges: [{ from: 'dev', to: 'icp' }, { from: 'icp', to: 'p1' }, { from: 'icp', to: 'p2' }, { from: 'icp', to: 'p3' }, { from: 'keda', to: 'icp', dashed: true }, { from: 'p1', to: 'node', dashed: true }],
            steps: [
              { title: 'Daytime: normal', text: 'Testers use staging. Two pods on one node serve the traffic.', focus: ['dev', 'icp', 'p1', 'p2'], flows: [{ from: 'dev', to: 'icp', label: 'GET /' }, { from: 'icp', to: 'p1' }, { from: 'icp', to: 'p2' }], badges: [{ node: 'node', text: '$0.19/h', tone: 'info' }] },
              { title: 'Evening: traffic stops', text: 'No requests for 15 minutes. KEDA’s metric drops to zero.', focus: ['icp', 'keda'], flows: [{ from: 'icp', to: 'keda', label: '0 req/s' }], badges: [{ node: 'keda', text: 'idle 15 min', tone: 'warn' }] },
              { title: 'Scale to zero', text: 'KEDA sets replicas to 0, the pods go away, and the node autoscaler removes the empty node. Staging costs nothing all night.', focus: ['keda', 'node'], badges: [{ node: 'node', text: '$0/h', tone: 'good' }, { node: 'keda', text: 'replicas 0', tone: 'good' }] },
              { title: 'Morning: first request', text: 'A tester opens the site. The interceptor holds the request and tells KEDA there is demand.', focus: ['dev', 'icp', 'keda'], flows: [{ from: 'dev', to: 'icp', label: 'GET /' }, { from: 'icp', to: 'keda', label: '1 waiting' }] },
              { title: 'Cold start', text: 'KEDA scales to 1; a node is added and the pod starts. The held request is forwarded once the pod is ready (~30 s the first time).', focus: ['keda', 'p3', 'node', 'icp'], flows: [{ from: 'keda', to: 'p3', label: '0 → 1' }, { from: 'icp', to: 'p3', label: 'GET /', color: 'green' }], badges: [{ node: 'p3', text: 'ready in 30 s', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'KEDA: scale on queue length, down to zero', code: `
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata: { name: thumbnailer }
spec:
  scaleTargetRef: { name: thumbnailer }
  minReplicaCount: 0          # nothing runs when the queue is empty
  maxReplicaCount: 20
  triggers:
  - type: aws-sqs-queue
    metadata: { queueURL: https://sqs.eu-west-1.amazonaws.com/123/thumbs, queueLength: "10" }` },
        { type: 'callout', tone: 'tip', text: 'Quick wins checklist: delete unattached disks and old snapshots, stop non-prod at night, add lifecycle rules to log buckets, rightsize the top 10 most over-provisioned workloads, then buy a savings plan for the remaining baseline.' },
      ],
    },
    {
      title: 'Tools',
      subtopics: ['AWS Cost Explorer & Budgets', 'Kubecost / OpenCost', 'Infracost in PRs'],
      blocks: [
        { type: 'p', text: 'Each tool answers the cost question at a different level: the cloud account, the Kubernetes cluster, and the pull request. Mature teams use all three.' },
        { type: 'p', text: '**AWS Cost Explorer & Budgets.** Cost Explorer is the built-in UI for slicing the bill by service, account, region and tag, with forecasts and savings-plan recommendations. **Budgets** set a monthly limit and alert (email, Slack via SNS) at thresholds like 80% actual or 100% forecast; budget *actions* can even apply a restrictive policy. **Cost Anomaly Detection** uses ML to flag unexpected spikes, such as a runaway NAT gateway. Azure and GCP have direct equivalents.' },
        { type: 'code', lang: 'bash', title: 'last 7 days of spend per team tag', code: `
aws ce get-cost-and-usage \\
  --time-period Start=2026-03-01,End=2026-03-08 \\
  --granularity DAILY --metrics UnblendedCost \\
  --group-by Type=TAG,Key=team` },
        { type: 'p', text: '**Kubecost / OpenCost.** The cloud bill only shows “EC2 nodes: $30k”. It can’t tell which of the 400 pods sharing those nodes caused the cost. **OpenCost** (CNCF, open source) and **Kubecost** (commercial, built on OpenCost) read pod requests and usage plus cloud prices, and allocate node, storage and network cost to namespaces, deployments and labels. They also show idle capacity and rightsizing suggestions.' },
        { type: 'code', lang: 'bash', title: 'cost per namespace for the last week (OpenCost API)', code: `
curl -s "http://opencost.opencost:9003/allocation?window=7d&aggregate=namespace" \\
  | jq '.data[0] | to_entries[] | {ns: .key, cost: .value.totalCost}'` },
        { type: 'p', text: '**Infracost in PRs.** Infracost reads a Terraform plan, prices every resource with cloud price lists, and posts a comment on the pull request showing the monthly cost change. Cost becomes part of code review, right next to the diff, at the moment the decision is cheapest to change. Policies can require an approval when a change adds more than, say, $500/month.' },
        {
          type: 'iso',
          scene: {
            title: 'Infracost catches an expensive change in review',
            nodes: [
              { id: 'pr', kind: 'code', x: 0, y: 2.4, label: 'Terraform PR', sub: 'db → r6g.4xlarge', desc: 'A pull request that bumps a database instance size “to fix slowness”.' },
              { id: 'ci', kind: 'pipeline', x: 2.6, y: 2.4, label: 'CI', sub: 'terraform plan', desc: 'The pipeline produces a plan JSON describing exactly what will change.' },
              { id: 'ic', kind: 'tool', x: 5.2, y: 0.8, label: 'Infracost', desc: 'Compares prices of resources in the plan before vs after.' },
              { id: 'price', kind: 'cloud', x: 5.8, y: 4.6, label: 'Pricing API', desc: 'Cloud price lists for millions of SKUs, by region.' },
              { id: 'cm', kind: 'doc', x: 8, y: 2.4, label: 'PR comment', sub: '+$1,480 / month', color: 'red', desc: 'A comment on the PR with a cost breakdown per resource.' },
              { id: 'rev', kind: 'user', x: 8.4, y: 5.4, label: 'Reviewer', desc: 'An engineer or tech lead reviewing the change.' },
            ],
            edges: [{ from: 'pr', to: 'ci' }, { from: 'ci', to: 'ic' }, { from: 'price', to: 'ic', dashed: true }, { from: 'ic', to: 'cm' }, { from: 'rev', to: 'cm', dashed: true }],
            steps: [
              { title: 'Plan the change', text: 'CI runs `terraform plan` on the PR and saves it as JSON.', focus: ['pr', 'ci'], flows: [{ from: 'pr', to: 'ci', label: 'push' }] },
              { title: 'Price it', text: 'Infracost looks up current prices for the old and new resources.', focus: ['ci', 'ic', 'price'], flows: [{ from: 'ci', to: 'ic', label: 'plan.json' }, { from: 'price', to: 'ic', label: 'prices' }] },
              { title: 'Comment on the PR', text: 'It posts the monthly delta right on the PR: +$1,480/month for the database alone.', focus: ['ic', 'cm'], flows: [{ from: 'ic', to: 'cm', label: 'diff' }], badges: [{ node: 'cm', text: '+$1,480/mo', tone: 'bad' }] },
              { title: 'A better conversation', text: 'The reviewer asks whether an index or a read replica would fix the slowness. A missing index is found; the PR changes to +$0.', focus: ['rev', 'cm', 'pr'], flows: [{ from: 'rev', to: 'pr', label: 'suggest index' }], badges: [{ node: 'cm', text: '+$0/mo', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'Infracost in GitHub Actions', code: `
- uses: infracost/actions/setup@v3
  with: { api-key: \${{ secrets.INFRACOST_API_KEY }} }
- run: infracost breakdown --path=infra/ --format=json --out-file=/tmp/base.json   # on main
- run: infracost diff --path=infra/ --compare-to=/tmp/base.json --format=json --out-file=/tmp/diff.json
- run: infracost comment github --path=/tmp/diff.json --repo=\${{ github.repository }} \\
       --pull-request=\${{ github.event.pull_request.number }} --github-token=\${{ github.token }}` },
      ],
    },
  ],
  sde: [
    'Read the Infracost comment on infra PRs like a failing test: if a change adds real monthly cost, say why in the PR description or find a cheaper design.',
    'Set Kubernetes CPU/memory requests from observed p95 usage, not guesses; revisit them after big changes, because requests are what you pay for.',
    'Make your services spot-friendly: stateless, multiple replicas, a PodDisruptionBudget, and graceful shutdown on SIGTERM.',
    'Tag every resource you create (team, service, env) and use provider `default_tags`, so your team’s showback is accurate.',
    'Add lifecycle rules and retention limits when you create buckets, log groups or image repos, not a year later.',
    'Include a short cost section in design docs: expected monthly cost, the main cost driver, and cost per request or per customer.',
    'Check your team’s Kubecost/Cost Explorer view monthly and in retros; look for idle environments and over-provisioned workloads you own.',
  ],
  project: "Add Infracost to Terraform PRs and Kubecost to the cluster; cut a test environment's cost by 30%.",
  tools: 'Kubecost, OpenCost, Infracost',
};

export default chapter;
