import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'cloud',
  track: 'devops',
  order: 9,
  title: 'Cloud platforms (pick one first: AWS)',
  why: "Production runs on cloud. Go deep on one, know the others' equivalents.",
  level: 'Intermediate',
  duration: '6–8 weeks',
  tldr:
    'A cloud provider rents you computers, networks, storage and managed services by the second, through an API. Instead of buying servers you call `RunInstances`. This chapter uses **AWS** as the example: **IAM** controls who can do what, **EC2/Lambda/ECS/EKS** run your code, a **VPC** is your private network split into public and private subnets across **availability zones**, and managed services (S3, RDS, DynamoDB, SQS) replace things you would otherwise operate yourself. Azure and GCP have equivalents for almost everything.',
  analogy:
    'Owning servers is like owning a car: big upfront cost, you do the maintenance. Cloud is like a mix of car rental, taxis and trains: pay per use, someone else maintains the vehicles, and you pick the level of control you want, from renting a car (EC2) to just buying a ticket (Lambda).',
  topics: [
    {
      title: 'Cloud concepts',
      subtopics: ['IaaS / PaaS / SaaS', 'Regions & availability zones', 'Shared responsibility model', 'Well-Architected Framework', 'Pricing models'],
      blocks: [
        { type: 'p', text: 'Cloud services come at different levels of "how much do you manage". **IaaS** (Infrastructure as a Service) gives you virtual machines, disks and networks: you manage the OS and everything above (EC2). **PaaS** (Platform as a Service) gives you a place to run code or a managed database: you bring the app, the provider runs servers, patching and scaling (Elastic Beanstalk, RDS, Lambda, Heroku). **SaaS** (Software as a Service) is a finished product you just use (Gmail, Slack, Datadog).' },
        {
          type: 'table',
          head: ['You manage…', 'On-prem', 'IaaS (EC2)', 'PaaS (Lambda, RDS)', 'SaaS (Gmail)'],
          rows: [
            ['Application & data', '✔', '✔', '✔', 'data only'],
            ['Runtime, OS patches', '✔', '✔', '—', '—'],
            ['Virtualisation, servers', '✔', '—', '—', '—'],
            ['Building, power, network', '✔', '—', '—', '—'],
          ],
        },
        { type: 'p', text: 'A **region** is a geographic area (e.g. `eu-west-1`, Ireland) with its own independent copy of AWS services. Each region contains several **availability zones (AZs)**: one or more separate data centres with their own power, cooling and network, a few kilometres apart and connected by fast links (~1–2 ms). One AZ can fail (fire, power cut) without the others. So: spread instances across **at least two AZs** for high availability, and use multiple **regions** only for disaster recovery, data residency laws or serving users on another continent.' },
        { type: 'p', text: 'The **shared responsibility model** says who secures what. AWS is responsible for security **of** the cloud (data centres, hardware, hypervisor, the managed service software). You are responsible for security **in** the cloud: your IAM permissions, security group rules, OS patches on EC2, encryption settings, and not making your S3 bucket public. Almost every cloud breach in the news is on the customer side: a leaked access key or an open bucket.' },
        { type: 'p', text: 'The **Well-Architected Framework** is AWS’s checklist for good designs, organised in six pillars: **operational excellence** (automate, observe), **security**, **reliability** (multi-AZ, backups, tested recovery), **performance efficiency** (right service and size), **cost optimisation**, and **sustainability**. Teams use its review questions in design docs.' },
        {
          type: 'table',
          head: ['Pricing model', 'How it works', 'Good for'],
          rows: [
            ['**On-demand**', 'Pay per second/hour, no commitment', 'Spiky or unknown workloads, experiments'],
            ['**Savings Plans / Reserved**', 'Commit to 1 or 3 years of usage for ~30–70% off', 'Steady baseline load (always-on servers, databases)'],
            ['**Spot**', 'Spare capacity at up to ~90% off; can be reclaimed with 2 min notice', 'Batch jobs, CI runners, stateless workers that tolerate interruption'],
            ['**Free tier / pay-per-request**', 'Lambda, DynamoDB on-demand, S3: pay per request/GB', 'Low or bursty traffic'],
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Data transfer is the hidden cost: traffic **out** to the internet and **between AZs/regions** is billed per GB, and a NAT gateway charges for every GB through it. Chatty cross-AZ microservices can cost more than the servers.' },
      ],
    },
    {
      title: 'Identity',
      subtopics: ['IAM users, groups, roles, policies', 'Least privilege', 'SSO / Identity Center', 'Service accounts / workload identity'],
      blocks: [
        { type: 'p', text: '**IAM (Identity and Access Management)** decides who can call which AWS API on which resource. An **IAM user** is a long-lived identity with a password and/or access keys (today mostly avoided for people). A **group** is a set of users sharing permissions. A **role** is an identity *without* permanent credentials: something (a person, an EC2 instance, a Lambda, a CI job) **assumes** it and receives temporary credentials that expire. A **policy** is a JSON document listing allowed or denied actions on resources, attached to users, groups or roles.' },
        { type: 'code', lang: 'json', title: 'a least-privilege policy: read one bucket prefix, nothing else', code: `
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject"],
    "Resource": "arn:aws:s3:::acme-invoices/2026/*"
  }]
}` },
        {
          type: 'iso',
          scene: {
            title: 'An app gets temporary credentials from its role',
            nodes: [
              { id: 'ec2', kind: 'server', x: 0, y: 2, label: 'EC2 app', sub: 'instance role', color: 'orange', desc: 'Your app on an EC2 instance with an IAM role attached (via an instance profile). No access keys on disk.' },
              { id: 'sts', kind: 'lock', x: 3, y: 0, label: 'STS', sub: 'temp credentials', color: 'purple', desc: 'Security Token Service: hands out short-lived credentials for a role, valid for about an hour.' },
              { id: 'pol', kind: 'doc', x: 3, y: 4, label: 'Role policy', sub: 's3:GetObject only', desc: 'The permissions attached to the role. Anything not explicitly allowed is denied.' },
              { id: 's3', kind: 'bucket', x: 6.2, y: 0.6, label: 'S3 bucket', sub: 'acme-invoices', desc: 'The one resource this app is meant to read.' },
              { id: 'ddb', kind: 'db', x: 6.2, y: 3.4, label: 'DynamoDB', sub: 'users table', desc: 'A table the app has no business touching.' },
              { id: 'ct', kind: 'monitor', x: 9, y: 2, label: 'CloudTrail', sub: 'audit log', desc: 'Records every API call: who, what, when, from where, allowed or denied.' },
            ],
            edges: [{ from: 'ec2', to: 'sts' }, { from: 'ec2', to: 'pol', dashed: true }, { from: 'ec2', to: 's3' }, { from: 'ec2', to: 'ddb' }, { from: 's3', to: 'ct', dashed: true }, { from: 'ddb', to: 'ct', dashed: true }],
            steps: [
              { title: 'No keys in the code', text: 'The app needs to read invoices from S3. Instead of an access key in a config file, the instance has the role `invoice-reader` attached.', focus: ['ec2', 'pol'], badges: [{ node: 'ec2', text: 'no static keys', tone: 'good' }] },
              { title: 'Get temporary credentials', text: 'The AWS SDK automatically fetches credentials for the role (through the instance metadata service and STS). They expire in ~1 hour and are refreshed automatically.', focus: ['ec2', 'sts'], flows: [{ from: 'ec2', to: 'sts', label: 'AssumeRole' }, { from: 'sts', to: 'ec2', label: 'creds 1h', color: 'purple' }] },
              { title: 'Allowed call', text: '`s3:GetObject` on `acme-invoices/2026/*` matches an Allow statement in the role policy.', focus: ['ec2', 's3', 'pol'], flows: [{ from: 'ec2', to: 's3', label: 'GetObject' }], badges: [{ node: 's3', text: 'ALLOW', tone: 'good' }] },
              { title: 'Least privilege blocks the rest', text: 'A bug (or an attacker) tries `dynamodb:DeleteTable`. No statement allows it, so it is denied by default. The blast radius of a compromise is tiny.', focus: ['ec2', 'ddb', 'pol'], flows: [{ from: 'ec2', to: 'ddb', label: 'DeleteTable', color: 'red' }], badges: [{ node: 'ddb', text: 'DENY', tone: 'bad' }] },
              { title: 'Everything is audited', text: 'Both calls, allowed and denied, land in CloudTrail with the role name, so you can alert on suspicious denials.', focus: ['ct', 's3', 'ddb'], flows: [{ from: 's3', to: 'ct' }, { from: 'ddb', to: 'ct' }] },
            ],
          },
        },
        { type: 'p', text: '**Least privilege**: give each identity only the permissions it needs, on only the resources it needs. Start narrow and add as required; tools like IAM Access Analyzer can generate a policy from what a role actually used. The opposite (`"Action": "*"`, `"Resource": "*"`) turns any small bug or leaked credential into full account takeover.' },
        { type: 'p', text: '**SSO / IAM Identity Center**: people should not have IAM users at all. Instead, employees log in once through the company identity provider (Okta, Entra ID, Google) and pick a permission set ("ReadOnly in prod", "Admin in dev") in any of the company’s AWS accounts. Credentials are temporary, and leaving the company removes access everywhere. `aws sso login` gives the CLI the same short-lived credentials.' },
        { type: 'p', text: '**Service accounts / workload identity**: software needs identities too. On AWS, workloads use **roles** (instance roles for EC2, execution roles for Lambda, task roles for ECS, IRSA / EKS Pod Identity for Kubernetes pods). CI systems use **OIDC federation**: GitHub Actions presents a signed token and AWS lets it assume a role. GCP and Azure call these service accounts and managed identities. The principle is the same everywhere: no long-lived keys in code or env files.' },
        { type: 'callout', tone: 'key', text: 'Humans log in through SSO; machines assume roles. If you find an `AKIA...` access key in a repo or `.env`, treat it as leaked: rotate it.' },
      ],
    },
    {
      title: 'Compute',
      subtopics: ['EC2 (instance types, AMIs)', 'Auto Scaling Groups', 'Lambda (serverless)', 'ECS / Fargate', 'EKS'],
      blocks: [
        { type: 'p', text: '**EC2** is a virtual machine you rent. The **instance type** sets its hardware: the letter is the family (`t` burstable/cheap, `m` general purpose, `c` compute-heavy, `r` memory-heavy, `g`/`p` GPU), the number the generation, a `g` suffix means AWS’s ARM Graviton chips (cheaper per performance), and the size (`large`, `xlarge`...) doubles resources each step: `m7g.large` = 2 vCPU, 8 GB. An **AMI** (Amazon Machine Image) is the disk template an instance boots from: an OS plus whatever you pre-installed.' },
        { type: 'p', text: 'An **Auto Scaling Group (ASG)** keeps a fleet of identical instances (from a **launch template**: AMI + type + startup script) at a desired size. It replaces unhealthy instances automatically, spreads them across AZs, and scales the count up or down based on metrics (e.g. keep average CPU at 50%). Put it behind a load balancer and new instances are registered automatically.' },
        {
          type: 'iso',
          scene: {
            title: 'Auto Scaling Group scales out under load',
            nodes: [
              { id: 'alb', kind: 'lb', x: 0, y: 1.9, label: 'ALB', color: 'teal', desc: 'Application Load Balancer spreading requests across every healthy instance registered in the target group.' },
              { id: 'i1', kind: 'server', x: 3, y: 0.4, label: 'EC2 #1', sub: 'AZ a', color: 'orange', desc: 'Launched from the launch template (AMI + instance type + user data).' },
              { id: 'i2', kind: 'server', x: 3, y: 3.4, label: 'EC2 #2', sub: 'AZ b', color: 'orange', desc: 'Same template, in a second AZ for availability.' },
              { id: 'i3', kind: 'server', x: 5.8, y: 0.4, label: 'EC2 #3', sub: 'AZ a', color: 'orange', appear: 3, desc: 'New instance launched by the ASG during scale-out.' },
              { id: 'i4', kind: 'server', x: 5.8, y: 3.4, label: 'EC2 #4', sub: 'AZ b', color: 'orange', appear: 3, desc: 'New instance launched by the ASG during scale-out.' },
              { id: 'cw', kind: 'monitor', x: 8.6, y: 0.4, label: 'CloudWatch', sub: 'avg CPU', desc: 'Collects the group’s CPU metric and fires an alarm when the target-tracking policy says capacity is wrong.' },
              { id: 'asg', kind: 'box', x: 8.6, y: 3.4, label: 'ASG', sub: 'min 2 · max 6', color: 'yellow', desc: 'Auto Scaling Group: holds the desired count and launches/terminates instances to match it.' },
            ],
            edges: [{ from: 'alb', to: 'i1' }, { from: 'alb', to: 'i2' }, { from: 'alb', to: 'i3' }, { from: 'alb', to: 'i4' }, { from: 'cw', to: 'asg' }],
            steps: [
              { title: 'Normal day', text: 'Two instances in two AZs, average CPU 40%. Target-tracking policy: keep CPU near 50%.', flows: [{ from: 'alb', to: 'i1' }, { from: 'alb', to: 'i2' }], badges: [{ node: 'i1', text: 'CPU 40%', tone: 'good' }, { node: 'i2', text: 'CPU 40%', tone: 'good' }] },
              { title: 'Traffic spike', text: 'A marketing email goes out. Requests triple and CPU hits 85%; latency climbs.', flows: [{ from: 'alb', to: 'i1', speed: 0.7 }, { from: 'alb', to: 'i2', speed: 0.7 }], badges: [{ node: 'i1', text: 'CPU 85%', tone: 'bad' }, { node: 'i2', text: 'CPU 85%', tone: 'bad' }] },
              { title: 'Alarm → desired = 4', text: 'CloudWatch sees CPU above target for a few minutes and tells the ASG to raise desired capacity from 2 to 4.', focus: ['cw', 'asg'], flows: [{ from: 'cw', to: 'asg', label: 'alarm', color: 'red' }], badges: [{ node: 'asg', text: 'desired 2 → 4', tone: 'warn' }] },
              { title: 'Launch new instances', text: 'The ASG launches two instances from the launch template, one per AZ. They boot the AMI and run the startup script (~1–3 min).', focus: ['asg', 'i3', 'i4'], flows: [{ from: 'asg', to: 'i3', label: 'launch' }, { from: 'asg', to: 'i4', label: 'launch' }], badges: [{ node: 'i3', text: 'booting', tone: 'info' }, { node: 'i4', text: 'booting', tone: 'info' }] },
              { title: 'Registered, load drops', text: 'Once their health checks pass, the ALB sends them traffic. CPU across four instances settles around 45%.', flows: [{ from: 'alb', to: 'i1' }, { from: 'alb', to: 'i2' }, { from: 'alb', to: 'i3' }, { from: 'alb', to: 'i4' }], badges: [{ node: 'i1', text: '45%', tone: 'good' }, { node: 'i3', text: '45%', tone: 'good' }] },
              { title: 'Scale in later', text: 'In the evening traffic falls. The ASG drains and terminates two instances, back to the minimum of 2. You pay only for what ran.', down: ['i3', 'i4'], flows: [{ from: 'alb', to: 'i1' }, { from: 'alb', to: 'i2' }], badges: [{ node: 'asg', text: 'desired 2', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Lambda** is serverless compute: you upload a function, AWS runs it when an event arrives (HTTP request via API Gateway, file uploaded to S3, message on SQS, a schedule) and bills per millisecond. No servers, scales to thousands of copies and down to zero. Trade-offs: max 15 minutes per run, **cold starts** (the first call after idle takes extra time while a new environment boots), and limited local state.' },
        { type: 'code', lang: 'python', title: 'a Lambda function triggered by an S3 upload', code: `
def handler(event, context):
    # AWS calls this once per event; no server to manage
    for record in event["Records"]:
        key = record["s3"]["object"]["key"]
        print(f"new upload: {key}")       # goes to CloudWatch Logs
        make_thumbnail(key)
    return {"ok": True}` },
        {
          type: 'compare',
          items: [
            { title: 'ECS (on EC2 or Fargate)', points: ['AWS’s own container orchestrator: you define a **task** (containers + CPU/memory) and a **service** (keep N tasks running behind an ALB)', '**Fargate** = serverless mode: no EC2 instances to manage, pay per task', 'Simplest way to run containers on AWS'] },
            { title: 'EKS', points: ['Managed **Kubernetes**: AWS runs the control plane, you run worker nodes (or Fargate)', 'Same K8s API as everywhere else: portable, huge ecosystem', 'More power, more to learn and operate'] },
            { title: 'Lambda', points: ['Functions, event-driven, scale to zero', 'Best for glue code, async jobs, spiky APIs', 'Not for long-running or latency-critical steady traffic'] },
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Rule of thumb: start with **Lambda** or **ECS Fargate** for new services. Choose **EKS** when the company has already standardised on Kubernetes, and raw **EC2** when you need full control of the machine.' },
      ],
    },
    {
      title: 'Networking',
      subtopics: ['VPC, subnets, route tables', 'Internet & NAT gateways', 'Security groups vs NACLs', 'ELB (ALB, NLB)', 'Route 53', 'VPC peering, Transit Gateway, PrivateLink', 'CloudFront'],
      blocks: [
        { type: 'p', text: 'A **VPC (Virtual Private Cloud)** is your own isolated network inside AWS with a private IP range like `10.0.0.0/16`. You divide it into **subnets** (e.g. `10.0.1.0/24`), and **each subnet lives in exactly one AZ**. A **route table** attached to a subnet decides where traffic goes. What makes a subnet "public" is simply a route `0.0.0.0/0 → Internet Gateway`; a "private" subnet has no such route, so nothing on the internet can reach its instances directly.' },
        { type: 'p', text: 'The **Internet Gateway (IGW)** connects the VPC to the internet in both directions for resources with public IPs. A **NAT gateway** sits in a public subnet and lets instances in *private* subnets make **outbound** connections (download packages, call Stripe) while still blocking all inbound connections, like a home router.' },
        {
          type: 'iso',
          scene: {
            title: 'Classic 3-tier VPC across two AZs',
            caption: 'Only the load balancer is public. App and database live in private subnets.',
            zones: [
              { id: 'vpc', x: 0.6, y: -1.4, w: 9.8, d: 9.2, label: 'VPC 10.0.0.0/16', color: 'slate' },
              { id: 'pa', x: 2.4, y: -0.8, w: 2.4, d: 3, label: 'Public · AZ a', color: 'green' },
              { id: 'xa', x: 5.2, y: -0.8, w: 5, d: 3, label: 'Private · AZ a', color: 'blue' },
              { id: 'pb', x: 2.4, y: 4.4, w: 2.4, d: 3, label: 'Public · AZ b', color: 'green' },
              { id: 'xb', x: 5.2, y: 4.4, w: 5, d: 3, label: 'Private · AZ b', color: 'blue' },
            ],
            nodes: [
              { id: 'net', kind: 'cloud', x: -1, y: 3.2, label: 'Internet', desc: 'Users and third-party APIs.' },
              { id: 'igw', kind: 'gateway', x: 1.4, y: 3.2, label: 'Internet GW', color: 'green', desc: 'The VPC’s door to the internet. Public subnets have a route `0.0.0.0/0 → igw`.' },
              { id: 'alb', kind: 'lb', x: 3.6, y: 3.2, label: 'ALB', sub: 'public subnets a+b', color: 'teal', desc: 'Application Load Balancer with nodes in both public subnets. The only thing with a public address. Its security group allows 443 from anywhere.' },
              { id: 'nat', kind: 'gateway', x: 3.6, y: 0.6, label: 'NAT GW', sub: 'outbound only', color: 'yellow', desc: 'Lets private instances start connections to the internet; nothing can start a connection to them through it.' },
              { id: 'a1', kind: 'server', x: 6.4, y: 0.6, label: 'App', sub: 'AZ a', color: 'orange', desc: 'App instance in a private subnet. Its security group only allows port 8080 from the ALB’s security group.' },
              { id: 'a2', kind: 'server', x: 6.4, y: 5.8, label: 'App', sub: 'AZ b', color: 'orange', desc: 'Same app in the second AZ.' },
              { id: 'rds', kind: 'db', x: 9, y: 0.6, label: 'RDS primary', sub: 'Postgres', color: 'indigo', desc: 'Managed database. Security group allows 5432 only from the app security group.' },
              { id: 'rds2', kind: 'db', x: 9, y: 5.8, label: 'RDS standby', sub: 'Multi-AZ', color: 'indigo', desc: 'Synchronous standby copy in AZ b. Takes over automatically if the primary’s AZ fails.' },
              { id: 's3', kind: 'bucket', x: 11.6, y: 3.2, label: 'S3', sub: 'static assets', desc: 'Object storage outside the VPC, reached privately through a VPC gateway endpoint (no NAT charges).' },
            ],
            edges: [
              { from: 'net', to: 'igw' }, { from: 'igw', to: 'alb' }, { from: 'alb', to: 'a1' }, { from: 'alb', to: 'a2' },
              { from: 'a1', to: 'rds' }, { from: 'a2', to: 'rds' }, { from: 'rds', to: 'rds2', dashed: true }, { from: 'a1', to: 'nat' }, { from: 'nat', to: 'igw' }, { from: 'a1', to: 's3', dashed: true },
            ],
            steps: [
              { title: 'The layout', text: 'One VPC, two AZs. Each AZ has a **public** subnet (route to the IGW) and a **private** subnet (no inbound route from the internet).' },
              { title: 'Request comes in', text: 'A user’s HTTPS request enters via the Internet Gateway to the ALB, which forwards to an app instance in a private subnet.', focus: ['net', 'igw', 'alb', 'a1', 'a2'], flows: [{ from: 'net', to: 'igw', label: 'HTTPS' }, { from: 'igw', to: 'alb' }, { from: 'alb', to: 'a1', label: ':8080' }, { from: 'alb', to: 'a2', label: ':8080' }] },
              { title: 'App talks to the database', text: 'The app queries RDS. RDS synchronously replicates every write to its standby in AZ b.', focus: ['a1', 'a2', 'rds', 'rds2'], flows: [{ from: 'a1', to: 'rds', label: 'SQL' }, { from: 'rds', to: 'rds2', label: 'sync' }] },
              { title: 'Outbound through NAT', text: 'The app calls a payment API. Its private subnet routes `0.0.0.0/0` to the NAT gateway, which forwards via the IGW. Replies return, but no one outside can start a connection in.', focus: ['a1', 'nat', 'igw', 'net'], flows: [{ from: 'a1', to: 'nat', label: 'api.stripe.com' }, { from: 'nat', to: 'igw' }, { from: 'igw', to: 'net' }] },
              { title: 'S3 via endpoint', text: 'Uploads go to S3 through a **VPC gateway endpoint**: private, and no NAT data charges.', focus: ['a1', 's3'], flows: [{ from: 'a1', to: 's3', label: 'PutObject' }] },
              { title: 'AZ a fails', text: 'AZ a loses power. The ALB’s health checks stop routing to it, and RDS promotes the standby within ~1–2 minutes. The app keeps running from AZ b.', down: ['a1', 'rds', 'nat'], focus: ['alb', 'a2', 'rds2'], flows: [{ from: 'alb', to: 'a2' }, { from: 'a2', to: 'rds2', label: 'SQL' }], badges: [{ node: 'rds2', text: 'promoted', tone: 'good' }, { node: 'a2', text: '100% traffic', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'text', title: 'route tables: what makes a subnet public or private', code: `
Public subnet route table          Private subnet route table
Destination    Target              Destination    Target
10.0.0.0/16    local               10.0.0.0/16    local      (inside the VPC)
0.0.0.0/0      igw-0abc            0.0.0.0/0      nat-0def   (outbound only)` },
        {
          type: 'compare',
          items: [
            { title: 'Security group', points: ['Firewall attached to an **instance / ENI**', '**Stateful**: allow inbound 443 and the reply is automatically allowed out', 'Only **allow** rules', 'Can reference other SGs: "allow 5432 from `app-sg`"', 'Your main tool, used every day'] },
            { title: 'Network ACL', points: ['Firewall attached to a **subnet**', '**Stateless**: must allow both directions, including ephemeral return ports', 'Allow **and deny** rules, evaluated in number order', 'Coarse guard rail, e.g. block an IP range', 'Usually left at the default "allow all"'] },
          ],
        },
        { type: 'p', text: '**Elastic Load Balancing**: the **ALB** (Application LB) works at layer 7: routes by host and path (`/api/*` → API target group), terminates TLS with free ACM certificates, supports WebSockets and gRPC. The **NLB** (Network LB) works at layer 4: raw TCP/UDP, millions of requests per second, very low latency, static IPs, and preserves the client IP. Use ALB for web apps, NLB for non-HTTP protocols or extreme throughput.' },
        { type: 'p', text: '**Route 53** is AWS’s DNS service. Besides normal records, it has **alias** records that point a domain at an ALB or CloudFront, and **routing policies**: weighted (90/10 split), latency-based (send users to the nearest region), failover (switch to a backup region when health checks fail) and geolocation.' },
        {
          type: 'table',
          head: ['Connect…', 'Use', 'Notes'],
          rows: [
            ['Two VPCs', '**VPC peering**', 'Simple 1:1 private link; not transitive (A↔B and B↔C does not give A↔C)'],
            ['Many VPCs + on-prem', '**Transit Gateway**', 'A central hub router; every VPC/VPN attaches once instead of a mesh of peerings'],
            ['One service, privately', '**PrivateLink**', 'Exposes a single service (yours, AWS’s or a SaaS vendor’s) as an endpoint inside the consumer VPC; no network merging, overlapping IPs are fine'],
          ],
        },
        { type: 'p', text: '**CloudFront** is AWS’s CDN: 600+ edge locations cache your static files (often from an S3 origin) and dynamic responses close to users, terminate TLS near them, and absorb DDoS traffic with AWS Shield. A common setup is CloudFront → S3 for the frontend and CloudFront → ALB for `/api/*`.' },
        { type: 'callout', tone: 'sde', text: 'When "the service can’t reach the database", check in this order: security group of the DB (does it allow the app’s SG on the port?), route tables, NACLs, then DNS. 90% of the time it is the security group.' },
      ],
    },
    {
      title: 'Storage & databases',
      subtopics: ['S3 (classes, lifecycle, versioning)', 'EBS, EFS', 'RDS / Aurora', 'DynamoDB', 'ElastiCache'],
      blocks: [
        { type: 'p', text: '**S3** is object storage: you store files ("objects") in **buckets** by key, over HTTP. It is effectively unlimited, extremely durable (11 nines) and cheap. **Storage classes** trade retrieval speed for price: *Standard* (hot data), *Intelligent-Tiering* (AWS moves objects automatically), *Standard-IA* (infrequent access), *Glacier Instant/Flexible/Deep Archive* (archives; Deep Archive takes hours to restore). **Lifecycle rules** move or delete objects by age ("to IA after 30 days, Glacier after 90, delete after 7 years"). **Versioning** keeps every old version of an object, protecting against accidental overwrites and deletes.' },
        { type: 'code', lang: 'bash', title: 'S3 from the CLI', code: `
aws s3 cp report.pdf s3://acme-reports/2026/12/report.pdf
aws s3 ls s3://acme-reports/2026/
aws s3api put-bucket-versioning --bucket acme-reports \\
  --versioning-configuration Status=Enabled
aws s3 presign s3://acme-reports/2026/12/report.pdf --expires-in 600   # temporary share link` },
        {
          type: 'compare',
          items: [
            { title: 'EBS', points: ['**Block** disk attached to **one** EC2 instance (like a virtual SSD)', 'Lives in one AZ; snapshot to S3 for backup', 'Types: gp3 (general), io2 (high IOPS)', 'Boot disks, databases you run yourself'] },
            { title: 'EFS', points: ['Managed **NFS** file system shared by **many** instances across AZs', 'Grows and shrinks automatically, pay per GB used', 'Shared uploads, CMS content, legacy apps needing a shared folder'] },
            { title: 'S3', points: ['**Object** store over HTTP API, not a mounted disk', 'Unlimited, cheapest, most durable', 'Backups, data lake, static sites, user uploads'] },
          ],
        },
        { type: 'p', text: '**RDS** runs relational databases (Postgres, MySQL, MariaDB, SQL Server, Oracle) for you: provisioning, patching, automated backups with point-in-time restore, **Multi-AZ** standby with automatic failover, and **read replicas**. **Aurora** is AWS’s re-engineered MySQL/Postgres-compatible engine: storage is split into 6 copies across 3 AZs and grows automatically, failover is faster (~30 s), up to 15 low-lag replicas, and a serverless option scales capacity with load.' },
        { type: 'p', text: '**DynamoDB** is a fully managed NoSQL key-value/document database: single-digit-millisecond reads at any scale, no servers or connections to manage, pay per request or provisioned capacity. You must design around access patterns: every query needs the **partition key** (and optionally a sort key); there are no joins and limited ad-hoc queries. Great for sessions, carts, user profiles, high-scale event data.' },
        { type: 'p', text: '**ElastiCache** is managed **Redis** (or Valkey) or **Memcached**: an in-memory cache in your VPC with replication and failover handled for you. Used for caching DB queries, sessions, rate limits and leaderboards (see the caching chapter).' },
        { type: 'callout', tone: 'warn', text: 'Turn on **S3 Block Public Access** at the account level and encryption by default. Public S3 buckets are the single most common cloud data leak.' },
      ],
    },
    {
      title: 'Messaging & integration',
      subtopics: ['SQS', 'SNS', 'EventBridge', 'Kinesis'],
      blocks: [
        { type: 'p', text: 'Services should not always call each other directly and wait. Messaging lets one service hand off work or announce an event and move on, so a slow or down consumer does not break the producer. AWS offers four managed building blocks, each with a different shape.' },
        {
          type: 'iso',
          scene: {
            title: 'SNS fan-out to SQS queues',
            nodes: [
              { id: 'ord', kind: 'server', x: 0, y: 2, label: 'Order service', desc: 'Publishes one `OrderPlaced` event and returns to the user immediately.' },
              { id: 'sns', kind: 'queue', x: 2.8, y: 2, label: 'SNS topic', sub: 'order-placed', color: 'pink', desc: 'Pub/sub: pushes a copy of each message to every subscriber.' },
              { id: 'q1', kind: 'queue', x: 5.8, y: 0.2, label: 'SQS: email', color: 'orange', desc: 'A queue that buffers messages until the email worker pulls them. Messages wait here even if the worker is down.' },
              { id: 'q2', kind: 'queue', x: 5.8, y: 3.8, label: 'SQS: analytics', color: 'orange', desc: 'A separate queue so analytics can fall behind without affecting email.' },
              { id: 'w1', kind: 'server', x: 8.8, y: 0.2, label: 'Email worker', sub: 'Lambda', desc: 'Polls the email queue, sends the confirmation and deletes the message only after success.' },
              { id: 'w2', kind: 'server', x: 8.8, y: 3.8, label: 'Analytics job', desc: 'Pulls messages in batches and writes them to the warehouse.' },
            ],
            edges: [{ from: 'ord', to: 'sns' }, { from: 'sns', to: 'q1' }, { from: 'sns', to: 'q2' }, { from: 'q1', to: 'w1' }, { from: 'q2', to: 'w2' }],
            steps: [
              { title: 'Publish once', text: 'The order service publishes `OrderPlaced` to an SNS topic and is done. It does not know who listens.', focus: ['ord', 'sns'], flows: [{ from: 'ord', to: 'sns', label: 'OrderPlaced' }] },
              { title: 'Fan-out', text: 'SNS pushes a copy to each subscribed SQS queue.', focus: ['sns', 'q1', 'q2'], flows: [{ from: 'sns', to: 'q1', label: 'copy' }, { from: 'sns', to: 'q2', label: 'copy' }] },
              { title: 'Consumers pull at their own pace', text: 'Each worker polls its own queue, processes a message, then deletes it.', flows: [{ from: 'q1', to: 'w1', label: 'poll' }, { from: 'q2', to: 'w2', label: 'batch' }] },
              { title: 'A consumer is down', text: 'The email worker crashes. Orders keep flowing; messages simply pile up in the email queue. Analytics is unaffected.', down: ['w1'], flows: [{ from: 'ord', to: 'sns' }, { from: 'sns', to: 'q1' }, { from: 'q2', to: 'w2' }], badges: [{ node: 'q1', text: 'depth 1,200', tone: 'warn' }] },
              { title: 'Recover and drain', text: 'The worker comes back and works through the backlog. Messages that fail repeatedly go to a **dead-letter queue** for a human to inspect.', flows: [{ from: 'q1', to: 'w1', label: 'drain', speed: 0.8 }], badges: [{ node: 'q1', text: 'depth 0', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Service', 'Shape', 'Use it for'],
          rows: [
            ['**SQS**', 'Queue: one message → one consumer; pull-based; at-least-once (FIFO queues for ordering + exactly-once processing)', 'Background jobs, buffering load, decoupling two services'],
            ['**SNS**', 'Pub/sub topic: one message → push to many subscribers (SQS, Lambda, HTTP, email, SMS)', 'Fan-out notifications, alerts'],
            ['**EventBridge**', 'Event bus with **rules** that route events by content (`detail-type = OrderPlaced AND amount > 1000`) to targets; also receives AWS and SaaS events; scheduler', 'Event-driven architectures, reacting to AWS events, cron'],
            ['**Kinesis Data Streams**', 'Ordered, replayable log split into shards (like Kafka); many consumers read the same data; retention hours to a year', 'Clickstreams, IoT, real-time analytics'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'SQS delivers **at least once**: a message can arrive twice. Make consumers **idempotent** (e.g. store processed message IDs, or use upserts) so a duplicate does no harm.' },
      ],
    },
    {
      title: 'Monitoring & governance',
      subtopics: ['CloudWatch', 'CloudTrail', 'AWS Config', 'Organizations & SCPs', 'Tagging strategy'],
      blocks: [
        { type: 'p', text: 'Once things run, you need to see them (monitoring) and keep many teams and accounts under control (governance). These five services are the AWS answers.' },
        {
          type: 'list',
          items: [
            '**CloudWatch**: metrics (CPU, request count, custom app metrics), **logs** (Lambda/ECS output, `Logs Insights` queries), **alarms** (notify or trigger auto scaling when a metric crosses a threshold) and dashboards. The default place your service’s logs end up on AWS.',
            '**CloudTrail**: an audit log of **every API call** in the account: who (user/role), what (`TerminateInstances`), when, from which IP. Used for security investigations and "who deleted this?". Not for app logs.',
            '**AWS Config**: records the configuration history of your resources and checks them against **rules** ("all EBS volumes encrypted", "no security group open to 0.0.0.0/0 on port 22"), flagging or auto-fixing violations. Answers "what did this security group look like last Tuesday?".',
            '**Organizations & SCPs**: companies use **many AWS accounts** (per team and environment) as hard isolation boundaries. AWS Organizations groups them into a tree with central billing. **Service Control Policies (SCPs)** set the maximum permissions for whole accounts: e.g. "nobody in any dev account may use regions outside the EU or disable CloudTrail", which even account admins cannot override.',
            '**Tagging strategy**: key/value labels on resources (`team=payments`, `env=prod`, `service=checkout`, `cost-center=1234`). Tags drive cost reports per team, access control (ABAC), automation (stop all `env=dev` instances at night) and ownership ("whose is this?"). Enforce required tags with SCPs, Config rules or IaC policies.',
          ],
        },
        { type: 'code', lang: 'bash', title: 'an alarm and an audit query', code: `
# page someone if the ALB returns many 5xx errors
aws cloudwatch put-metric-alarm --alarm-name api-5xx \\
  --namespace AWS/ApplicationELB --metric-name HTTPCode_Target_5XX_Count \\
  --dimensions Name=LoadBalancer,Value=app/api/abc123 \\
  --statistic Sum --period 60 --threshold 50 --comparison-operator GreaterThanThreshold \\
  --evaluation-periods 3 --alarm-actions arn:aws:sns:eu-west-1:111122223333:oncall

# who terminated instances today?
aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=TerminateInstances` },
        { type: 'callout', tone: 'sde', text: 'For your service, know where its logs live (log group name), which CloudWatch alarms page on-call, and the tags it should carry. Untagged resources become nobody’s problem and everybody’s bill.' },
      ],
    },
    {
      title: 'Other clouds',
      optional: true,
      subtopics: ['Azure equivalents (VNet, AKS, Entra ID)', 'GCP equivalents (VPC, GKE, Cloud Run)', 'Multi-cloud & hybrid'],
      blocks: [
        { type: 'p', text: 'Concepts transfer almost one-to-one between clouds; mostly the names change. Learn one cloud deeply, then use a mapping table like this one to translate.' },
        {
          type: 'table',
          head: ['Concept', 'AWS', 'Azure', 'GCP'],
          rows: [
            ['Private network', 'VPC', '**VNet**', '**VPC** (global, subnets are regional)'],
            ['VMs', 'EC2', 'Virtual Machines', 'Compute Engine'],
            ['Managed Kubernetes', 'EKS', '**AKS**', '**GKE**'],
            ['Serverless containers', 'Fargate / App Runner', 'Container Apps', '**Cloud Run**'],
            ['Functions', 'Lambda', 'Functions', 'Cloud Run functions'],
            ['Identity', 'IAM + Identity Center', '**Entra ID** (formerly Azure AD) + RBAC', 'Cloud IAM + service accounts'],
            ['Object storage', 'S3', 'Blob Storage', 'Cloud Storage'],
            ['Managed SQL', 'RDS / Aurora', 'Azure SQL / Database for PostgreSQL', 'Cloud SQL / AlloyDB'],
            ['NoSQL', 'DynamoDB', 'Cosmos DB', 'Firestore / Bigtable'],
            ['Queue / pub-sub', 'SQS / SNS', 'Service Bus / Event Grid', 'Pub/Sub'],
            ['Monitoring', 'CloudWatch', 'Azure Monitor', 'Cloud Monitoring / Logging'],
          ],
        },
        { type: 'p', text: '**Multi-cloud** means running workloads on more than one provider (to avoid lock-in, use a best-of-breed service, or because of an acquisition). **Hybrid** means combining cloud with your own data centres (for regulation, latency or existing hardware), connected by VPN or Direct Connect / ExpressRoute. Both add real complexity: different IAM, networking and tooling. Kubernetes, Terraform and OpenTelemetry help by giving a common layer, but most companies are "multi-cloud by accident" and go deep on one primary provider.' },
        { type: 'callout', tone: 'tip', text: 'Notable differences: GCP’s VPC is global (one network across regions), Azure groups everything into **resource groups**, and Azure identity is tied to Entra ID, the same directory as Office 365 logins.' },
      ],
    },
    {
      title: 'Certifications',
      optional: true,
      subtopics: ['AWS Solutions Architect Associate', 'AWS SysOps / DevOps Pro', 'AZ-104 / AZ-400', 'GCP ACE'],
      blocks: [
        { type: 'p', text: 'Certifications are not required to use the cloud well, but they give a structured syllabus and are a useful signal when changing jobs. For an SDE, one associate-level cert is plenty to understand design trade-offs.' },
        {
          type: 'table',
          head: ['Certification', 'Level', 'Focus', 'Good if…'],
          rows: [
            ['**AWS Solutions Architect – Associate** (SAA)', 'Associate', 'Designing resilient, secure, cost-effective architectures across core services', 'The best first cert for most engineers'],
            ['**AWS SysOps Administrator – Associate**', 'Associate', 'Operating, monitoring and troubleshooting workloads', 'You run production / on-call'],
            ['**AWS DevOps Engineer – Professional**', 'Professional', 'CI/CD, IaC, monitoring, incident response at scale', 'You own pipelines and platforms'],
            ['**AZ-104** (Azure Administrator)', 'Associate', 'Managing Azure identity, networking, compute, storage', 'Your company is on Azure'],
            ['**AZ-400** (Azure DevOps Engineer Expert)', 'Expert', 'DevOps processes and pipelines on Azure', 'After AZ-104 / AZ-204'],
            ['**GCP ACE** (Associate Cloud Engineer)', 'Associate', 'Deploying and operating on Google Cloud', 'Your company is on GCP'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Pair study with a hands-on project (like the one below) in a personal account with a **billing alarm** set at $10. Exams test scenarios you only really understand after building them.' },
      ],
    },
  ],
  sde: [
    'Use IAM roles for your service (task role, Lambda execution role, IRSA) and request only the actions it needs in code review; never commit access keys.',
    'Debug connectivity with the VPC mental model: public vs private subnet, route table, security group rules (SG-to-SG references), then DNS.',
    'Find your service’s logs and metrics in CloudWatch, and add an alarm on 5xx rate and latency for any endpoint you own.',
    'Choose the compute model in design docs deliberately: Lambda for event-driven glue, ECS Fargate for simple containers, EKS if the org runs Kubernetes.',
    'Decouple slow work with SQS (idempotent consumers + DLQ), and fan out events with SNS or EventBridge instead of chained synchronous calls.',
    'Pick storage by access pattern: S3 for files, RDS/Aurora for relational data, DynamoDB for known key-based access at scale, ElastiCache for hot reads.',
    'Tag everything you create (`team`, `service`, `env`) and check the cost explorer for your service: data transfer and NAT often surprise.',
  ],
  project: 'Deploy a web app on AWS: VPC with public/private subnets, ALB, ASG, RDS, S3 static assets, CloudWatch alarms.',
  tools: 'AWS, Azure, GCP, AWS CLI',
};

export default chapter;
