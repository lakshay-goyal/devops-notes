import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'architecture-patterns',
  track: 'sd',
  order: 11,
  title: 'Architecture patterns',
  why: 'How to structure services and teams.',
  level: 'Intermediate → Advanced',
  duration: '2 weeks',
  tldr:
    'Architecture is how you cut a system into pieces and how those pieces talk. A **monolith** is one deployable; **microservices** are many small ones, each owning its data. Neither is “better”: you trade simplicity for independent deploys and scaling. The patterns here (DDD boundaries, sidecars, BFFs, strangler fig, cells, multi-tenancy) are the vocabulary of every design review.',
  analogy:
    'A monolith is a single big restaurant kitchen: easy to coordinate, but one fire closes everything. Microservices are a food court: each stall has its own kitchen and fridge, can open late or expand on its own, but now you need signs, a shared tray system and someone to handle “the noodle stall is out of noodles”.',
  topics: [
    {
      title: 'Styles',
      subtopics: ['Monolith', 'Modular monolith', 'SOA', 'Microservices (and when not to)', 'Serverless (how AWS Lambda works)', 'Event-driven', 'Cell-based architecture'],
      blocks: [
        { type: 'p', text: 'An architecture **style** is the overall shape of a system: how many deployable units there are and how they communicate. A **monolith** is one codebase built into one artifact and deployed as one process (plus copies behind a load balancer). It is the right default for a new product: one repo, one deploy, function calls instead of network calls, and one database with real transactions.' },
        { type: 'p', text: 'The problem is not the monolith, it is the **big ball of mud**: when any code can call any other code and touch any table, every change becomes risky. A **modular monolith** keeps one deployable but enforces internal walls: modules (orders, users, payments) expose small public interfaces and own their own tables. You get most of the design benefits of microservices without the network.' },
        {
          type: 'iso',
          scene: {
            title: 'Monolith → modular monolith → microservices',
            caption: 'Same features, three shapes. Watch what you gain and what you start paying for.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2.4, label: 'Users', desc: 'Customers using the shop. They do not care how the backend is cut up, only that it works.' },
              { id: 'lb', kind: 'lb', x: 2.4, y: 2.4, label: 'Load balancer', desc: 'Spreads requests over copies of the app (monolith) or routes by path to services (microservices).' },
              { id: 'mono', kind: 'server', x: 5, y: 2.4, label: 'Monolith', sub: 'one deployable', vanish: 2, desc: 'All features in one process: orders, users and payments call each other as plain function calls.' },
              { id: 'mdb', kind: 'db', x: 7.6, y: 2.4, label: 'Shared DB', vanish: 2, desc: 'One database, one schema. Joins and transactions across all features are easy.' },
              { id: 'ord', kind: 'server', x: 5, y: 0, label: 'Orders svc', color: 'blue', appear: 2, desc: 'Owns everything about orders. Deployed and scaled on its own.' },
              { id: 'usr', kind: 'server', x: 5, y: 2.4, label: 'Users svc', color: 'green', appear: 2, desc: 'Owns user profiles and login data.' },
              { id: 'pay', kind: 'server', x: 5, y: 4.8, label: 'Payments svc', color: 'orange', appear: 2, desc: 'Owns charges and refunds. Often has stricter security and compliance rules, a good reason to split it out.' },
              { id: 'odb', kind: 'db', x: 7.6, y: 0, label: 'Orders DB', color: 'blue', appear: 2, desc: 'Only Orders svc may read or write it. Others must ask via an API or listen to events.' },
              { id: 'udb', kind: 'db', x: 7.6, y: 2.4, label: 'Users DB', color: 'green', appear: 2, desc: 'Private to Users svc.' },
              { id: 'pdb', kind: 'db', x: 7.6, y: 4.8, label: 'Payments DB', color: 'orange', appear: 2, desc: 'Private to Payments svc.' },
            ],
            edges: [
              { from: 'u', to: 'lb' }, { from: 'lb', to: 'mono' }, { from: 'mono', to: 'mdb' },
              { from: 'lb', to: 'ord' }, { from: 'lb', to: 'usr' }, { from: 'lb', to: 'pay' },
              { from: 'ord', to: 'odb' }, { from: 'usr', to: 'udb' }, { from: 'pay', to: 'pdb' }, { from: 'ord', to: 'pay', dashed: true },
            ],
            steps: [
              { title: 'Monolith', text: 'One app, one database, one deploy. A checkout is a few function calls and one DB transaction. Simple, fast and easy to debug.', flows: [{ from: 'u', to: 'lb', label: 'POST /checkout' }, { from: 'lb', to: 'mono' }, { from: 'mono', to: 'mdb', label: 'BEGIN…COMMIT' }], badges: [{ node: 'mono', text: '1 deploy', tone: 'good' }] },
              { title: 'Modular monolith', text: 'Still one deployable, but code is split into modules with clear interfaces, and each module owns its tables. This is where most teams should stop until they feel real pain.', focus: ['mono', 'mdb'], badges: [{ node: 'mono', text: 'orders | users | pay', tone: 'info' }, { node: 'mdb', text: 'tables per module', tone: 'info' }] },
              { title: 'Split into services', text: 'Each module becomes its own service with its **own database**. Teams can now ship independently: Payments deploys 5×/day without waiting for Orders.', flows: [{ from: 'lb', to: 'ord' }, { from: 'ord', to: 'odb' }, { from: 'ord', to: 'pay', label: 'POST /charge' }, { from: 'pay', to: 'pdb' }] },
              { title: 'Independent scale & deploy', text: 'Black Friday hits Orders hardest, so only Orders scales to 20 copies. Payments ships v42 without touching anyone else.', focus: ['ord', 'pay'], badges: [{ node: 'ord', text: '×20 replicas', tone: 'good' }, { node: 'pay', text: 'v42 deployed', tone: 'good' }] },
              { title: 'The bill arrives', text: 'A function call became a network call. If Payments is slow or down, checkout fails, and there is no single DB transaction any more. This cost is why you should not start with microservices.', down: ['pay'], focus: ['ord', 'pay'], flows: [{ from: 'ord', to: 'pay', label: 'timeout', color: 'red' }], badges: [{ node: 'ord', text: '502 to user', tone: 'bad' }] },
            ],
          },
        },
        { type: 'p', text: '**SOA (service-oriented architecture)** was the 2000s ancestor of microservices: large “enterprise services” talking through a central **Enterprise Service Bus (ESB)** that also held routing and business logic, usually with SOAP/XML. Microservices kept the idea of services but moved the smarts into the services (“smart endpoints, dumb pipes”) and made each one small enough for one team.' },
        { type: 'p', text: '**Microservices** are small services, each owned by one team, each with its own data, deployed independently. **When not to use them:** a small team (under ~20 engineers), an unclear domain where boundaries will move, or no solid CI/CD, monitoring and on-call. Microservices solve an *organisational* scaling problem; if you do not have it, you only get the network problems.' },
        {
          type: 'table',
          head: ['Style', 'Deploy unit', 'Great for', 'Watch out for'],
          rows: [
            ['Monolith', 'One app', 'New products, small teams', 'Turning into a big ball of mud'],
            ['Modular monolith', 'One app, strict modules', 'Most companies, honestly', 'Needs discipline (lint rules on imports)'],
            ['SOA', 'Big services + ESB', 'Legacy enterprise integration', 'ESB becomes a bottleneck and a god-object'],
            ['Microservices', 'Many small services', 'Many teams shipping in parallel', 'Network failures, distributed data, ops cost'],
            ['Serverless', 'Single functions', 'Spiky or low traffic, glue code', 'Cold starts, time limits, vendor lock-in'],
            ['Event-driven', 'Producers + consumers', 'Decoupling, fan-out, audit trails', 'Hard to trace; eventual consistency'],
            ['Cell-based', 'Whole stack per cell', 'Huge scale, small blast radius', 'Routing layer, cross-cell queries'],
          ],
        },
        { type: 'h', text: 'Serverless: how AWS Lambda works' },
        { type: 'p', text: '**Serverless** means you upload a function and the cloud runs it on demand; you never see a server and pay only per request and per millisecond. Under the hood AWS Lambda keeps a fleet of hosts running tiny **Firecracker micro-VMs** (“sandboxes”). Each sandbox runs one copy of your function and handles one request at a time.' },
        {
          type: 'iso',
          scene: {
            title: 'Inside an AWS Lambda invocation',
            caption: 'Warm sandboxes answer in milliseconds; a cold start pays to build a new one.',
            nodes: [
              { id: 'ev', kind: 'gateway', x: 0, y: 2, label: 'Event source', sub: 'API GW / S3 / SQS', desc: 'Anything that can trigger a function: an HTTP request, a file landing in S3, a message on a queue, a cron timer.' },
              { id: 'rt', kind: 'server', x: 2.6, y: 2, label: 'Lambda router', sub: 'invoke service', desc: 'AWS’s front door for invocations. Finds an idle sandbox for your function or asks for a new one.' },
              { id: 'warm', kind: 'container', x: 5.2, y: 0.4, label: 'Warm sandbox', sub: 'Firecracker VM', color: 'green', desc: 'A micro-VM that already ran your function. Your code and init (DB clients, globals) are still loaded in memory.' },
              { id: 'cold', kind: 'container', x: 5.2, y: 3.6, label: 'New sandbox', sub: 'cold start', color: 'orange', appear: 2, desc: 'A fresh micro-VM: boot, download code, start the runtime, run your init code, then handle the request.' },
              { id: 'code', kind: 'bucket', x: 7.8, y: 3.6, label: 'Code package', sub: 'zip / image', desc: 'Your deployed function code, pulled into new sandboxes.' },
              { id: 'db', kind: 'db', x: 7.8, y: 0.4, label: 'DynamoDB', desc: 'Whatever your function talks to. Watch out: 1000 sandboxes means 1000 DB connections.' },
            ],
            edges: [{ from: 'ev', to: 'rt' }, { from: 'rt', to: 'warm' }, { from: 'rt', to: 'cold' }, { from: 'code', to: 'cold', dashed: true }, { from: 'warm', to: 'db' }, { from: 'cold', to: 'db' }],
            steps: [
              { title: 'An event arrives', text: 'An HTTP request comes in through API Gateway. Lambda turns it into a JSON `event` and asks the router to invoke your function.', flows: [{ from: 'ev', to: 'rt', label: 'invoke' }], focus: ['ev', 'rt'] },
              { title: 'Warm path', text: 'An idle sandbox already has your code loaded, so the handler runs right away. This is a few milliseconds of overhead.', flows: [{ from: 'rt', to: 'warm', label: 'event' }, { from: 'warm', to: 'db', label: 'GetItem' }], badges: [{ node: 'warm', text: 'WARM · 2 ms', tone: 'good' }] },
              { title: 'Cold start', text: 'All sandboxes are busy, so Lambda boots a new micro-VM, pulls your code and runs init. This adds ~100 ms to several seconds (JVM, big bundles).', flows: [{ from: 'code', to: 'cold', label: 'pull code' }, { from: 'rt', to: 'cold', label: 'event' }], badges: [{ node: 'cold', text: 'COLD · 400 ms', tone: 'warn' }], focus: ['rt', 'cold', 'code'] },
              { title: 'Scale out per request', text: 'Concurrency = number of sandboxes. 500 simultaneous requests means 500 sandboxes, created automatically, each billed per millisecond.', flows: [{ from: 'warm', to: 'db' }, { from: 'cold', to: 'db' }], badges: [{ node: 'rt', text: 'concurrency 500', tone: 'info' }, { node: 'db', text: '500 connections!', tone: 'warn' }] },
              { title: 'Scale to zero', text: 'After a few idle minutes sandboxes are reclaimed. No traffic, no bill. The next request pays a cold start again.', down: ['warm', 'cold'], badges: [{ node: 'rt', text: '$0 when idle', tone: 'good' }], focus: ['warm', 'cold', 'rt'] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a Lambda handler: init once, handle many', code: `
import boto3
table = boto3.resource("dynamodb").Table("orders")   # runs once per sandbox (cold start)

def handler(event, context):                          # runs on every invocation
    order_id = event["pathParameters"]["id"]
    item = table.get_item(Key={"id": order_id}).get("Item")
    return {"statusCode": 200, "body": str(item)}` },
        { type: 'p', text: '**Event-driven** architecture flips the call direction: instead of service A calling B, C and D, A publishes a fact (“OrderPlaced”) to a broker like Kafka, and anyone interested subscribes. Producers do not know their consumers, so you can add a new consumer (fraud check, analytics) without touching the producer. The price is that the flow is harder to follow and data is only *eventually* consistent.' },
        { type: 'h', text: 'Cell-based architecture' },
        { type: 'p', text: 'A **cell** is a complete, independent copy of your whole stack (gateway, services, databases) that serves only a slice of customers. A thin **cell router** sends each customer to their cell. If a bad deploy or a poison request breaks one cell, only that cell’s customers are hurt: the **blast radius** is 1/N. AWS, Slack and DoorDash use cells for exactly this reason.' },
        {
          type: 'iso',
          scene: {
            title: 'Cells limit the blast radius',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 3, label: 'Customers', desc: 'Each customer (or tenant) is pinned to exactly one cell.' },
              { id: 'r', kind: 'lb', x: 2.4, y: 3, label: 'Cell router', sub: 'tenant → cell', desc: 'A very thin, very boring layer: look up the customer’s cell and forward. It must be simpler than anything behind it, because it is shared by everyone.' },
              { id: 'a1', kind: 'server', x: 5, y: 0.6, label: 'Cell 1 app', color: 'blue', desc: 'Full copy of all services, serving customers A–H.' },
              { id: 'd1', kind: 'db', x: 7.6, y: 0.6, label: 'Cell 1 DB', color: 'blue', desc: 'Holds only cell 1’s customers’ data.' },
              { id: 'a2', kind: 'server', x: 5, y: 3.4, label: 'Cell 2 app', color: 'teal', desc: 'Full copy of all services, serving customers I–P.' },
              { id: 'd2', kind: 'db', x: 7.6, y: 3.4, label: 'Cell 2 DB', color: 'teal', desc: 'Holds only cell 2’s customers’ data.' },
              { id: 'a3', kind: 'server', x: 5, y: 6.2, label: 'Cell 3 app', color: 'purple', appear: 4, desc: 'A brand-new cell. You grow by adding cells of a fixed, tested size, never by making one cell huge.' },
              { id: 'd3', kind: 'db', x: 7.6, y: 6.2, label: 'Cell 3 DB', color: 'purple', appear: 4, desc: 'New customers are placed here.' },
            ],
            zones: [
              { id: 'z1', x: 4, y: -0.4, w: 4.8, d: 2.2, label: 'Cell 1', color: 'blue' },
              { id: 'z2', x: 4, y: 2.4, w: 4.8, d: 2.2, label: 'Cell 2', color: 'teal' },
              { id: 'z3', x: 4, y: 5.2, w: 4.8, d: 2.2, label: 'Cell 3', color: 'purple', appear: 4 },
            ],
            edges: [{ from: 'u', to: 'r' }, { from: 'r', to: 'a1' }, { from: 'r', to: 'a2' }, { from: 'r', to: 'a3' }, { from: 'a1', to: 'd1' }, { from: 'a2', to: 'd2' }, { from: 'a3', to: 'd3' }],
            steps: [
              { title: 'Same stack, many copies', text: 'Each cell is a full, self-contained deployment. Cells never call each other.', focus: ['a1', 'd1', 'a2', 'd2'] },
              { title: 'Route by customer', text: 'The router looks up `tenant=acme → cell 1` (a hash or a mapping table) and forwards the request.', flows: [{ from: 'u', to: 'r', label: 'tenant=acme' }, { from: 'r', to: 'a1' }, { from: 'a1', to: 'd1' }], badges: [{ node: 'r', text: 'acme → cell 1', tone: 'info' }] },
              { title: 'A bad deploy hits cell 1', text: 'Deploys roll out one cell at a time. The new version crashes in cell 1, so only cell 1’s customers see errors.', down: ['a1'], badges: [{ node: 'a1', text: 'bad deploy', tone: 'bad' }, { node: 'r', text: 'impact: 1 cell', tone: 'warn' }], focus: ['a1', 'r'] },
              { title: 'Everyone else is fine', text: 'Cell 2 traffic flows normally. With 20 cells, a cell-level failure touches ~5% of users instead of 100%. Roll back cell 1 and stop the rollout.', down: ['a1'], flows: [{ from: 'r', to: 'a2', color: 'green' }, { from: 'a2', to: 'd2', color: 'green' }], badges: [{ node: 'a2', text: 'healthy', tone: 'good' }] },
              { title: 'Grow by adding cells', text: 'When cells fill up, add another of the same size. Load tests on one cell tell you exactly how the whole system scales.', flows: [{ from: 'r', to: 'a3', label: 'new tenants' }, { from: 'a3', to: 'd3' }], badges: [{ node: 'a3', text: 'new cell', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'key', text: 'Start with a **modular monolith**. Split out a service only when you can name the pain it fixes: a team blocked on deploys, a part that must scale differently, or a part with different security needs.' },
      ],
    },
    {
      title: 'Microservice concerns',
      subtopics: ['Service boundaries & Domain-Driven Design', 'Bounded contexts, aggregates, entities', 'Database per service', 'Service discovery', 'Inter-service communication (sync vs async)', 'Distributed data management', 'Microservice best practices'],
      blocks: [
        { type: 'p', text: 'The hardest microservice question is **where to cut**. Cut wrong and every feature needs changes in five services (a “distributed monolith”). **Domain-Driven Design (DDD)** gives the tools: talk to the business, find the areas where words mean one specific thing, and draw service boundaries around those areas, not around technical layers (“the DB service”, “the email service”).' },
        { type: 'p', text: 'A **bounded context** is a boundary inside which a model and its words are consistent. “Product” in the Catalog context has photos and descriptions; in the Shipping context it has weight and size. Same word, different model, so they belong to different services. Inside a context, an **entity** is an object with an identity that lasts over time (an Order with id 42, even as its status changes). An **aggregate** is a cluster of entities you always change together as one unit with one root (an Order plus its OrderLines; you never edit a line without going through the Order). One aggregate = one transaction is a great rule for sizing data ownership.' },
        { type: 'code', lang: 'typescript', title: 'an aggregate protects its own rules', code: `
// Order is the aggregate root; OrderLine is only changed through it.
class Order {
  constructor(readonly id: string, private lines: OrderLine[] = [], private status = 'open') {}

  addLine(sku: string, qty: number) {
    if (this.status !== 'open') throw new Error('order is closed'); // invariant lives here
    this.lines.push(new OrderLine(sku, qty));
  }
}
class OrderLine { constructor(readonly sku: string, readonly qty: number) {} }
// Save the whole Order in one transaction. Other services refer to it by id only.` },
        { type: 'p', text: '**Database per service** means each service owns its data and nobody else reads its tables directly. If two services share a table, they are secretly coupled: a column rename breaks both. Other services get data via an API call or by listening to events and keeping their own copy.' },
        { type: 'p', text: '**Service discovery** answers “where is Payments right now?”. Instances come and go (autoscaling, deploys), so IPs change constantly. A **registry** (Consul, Eureka, or Kubernetes Services + DNS) keeps the list of healthy instances; services look up names like `payments.default.svc` instead of hard-coding IPs.' },
        {
          type: 'iso',
          scene: {
            title: 'Discovery, sync calls, async events and a saga',
            nodes: [
              { id: 'gw', kind: 'gateway', x: 0, y: 2, label: 'API gateway', desc: 'Entry point for clients. Forwards `POST /orders` to the Orders service.' },
              { id: 'ord', kind: 'server', x: 2.6, y: 2, label: 'Orders svc', color: 'blue', desc: 'Owns the Order aggregate. Calls Payments synchronously, then announces the order with an event.' },
              { id: 'odb', kind: 'db', x: 2.6, y: 4.4, label: 'Orders DB', color: 'blue', desc: 'Private to Orders. Nobody else connects to it.' },
              { id: 'reg', kind: 'k8s', x: 0.4, y: 4.8, label: 'Registry', sub: 'Consul / k8s DNS', desc: 'Keeps a live list of healthy instances per service name. Instances register on start and are removed when health checks fail.' },
              { id: 'pay', kind: 'server', x: 5.2, y: 0.6, label: 'Payments svc', color: 'orange', desc: 'Charges cards. Called synchronously because Orders needs the answer now.' },
              { id: 'pdb', kind: 'db', x: 7.8, y: 0.6, label: 'Payments DB', color: 'orange', desc: 'Private to Payments.' },
              { id: 'bus', kind: 'queue', x: 5.2, y: 3.4, label: 'Event bus', sub: 'Kafka', desc: 'Durable log of events. Consumers read at their own pace; if one is down, events wait for it.' },
              { id: 'ship', kind: 'server', x: 7.8, y: 3.4, label: 'Shipping svc', color: 'teal', desc: 'Listens for OrderPlaced and books a courier. Keeps its own copy of the address it needs.' },
              { id: 'mail', kind: 'server', x: 8.2, y: 6.2, label: 'Email svc', color: 'pink', desc: 'Listens for OrderPlaced and sends the confirmation email.' },
            ],
            edges: [
              { from: 'gw', to: 'ord' }, { from: 'ord', to: 'odb' }, { from: 'ord', to: 'reg', dashed: true }, { from: 'ord', to: 'pay' }, { from: 'pay', to: 'pdb' },
              { from: 'ord', to: 'bus' }, { from: 'bus', to: 'ship' }, { from: 'bus', to: 'mail' },
            ],
            steps: [
              { title: 'Database per service', text: 'Orders writes the new order to its own DB. Payments has a separate DB. No shared tables, so each team can change its schema freely.', flows: [{ from: 'gw', to: 'ord', label: 'POST /orders' }, { from: 'ord', to: 'odb', label: 'INSERT' }], focus: ['gw', 'ord', 'odb', 'pay', 'pdb'], badges: [{ node: 'odb', text: 'private', tone: 'info' }, { node: 'pdb', text: 'private', tone: 'info' }] },
              { title: 'Service discovery', text: 'Orders needs Payments. It asks the registry (or just resolves a DNS name) and gets back the IPs of healthy instances.', flows: [{ from: 'ord', to: 'reg', label: 'where is payments?' }, { from: 'reg', to: 'ord', label: '10.0.3.7, 10.0.4.2' }], focus: ['ord', 'reg'] },
              { title: 'Sync call (request/response)', text: 'Orders calls `POST /charge` and **waits**. Use sync when you need the answer to continue. The cost: Orders is only as available as Payments.', flows: [{ from: 'ord', to: 'pay', label: 'POST /charge' }, { from: 'pay', to: 'pdb' }], badges: [{ node: 'ord', text: 'waiting 80 ms', tone: 'warn' }], focus: ['ord', 'pay', 'pdb'] },
              { title: 'Async event (fire and forget)', text: 'Orders publishes `OrderPlaced` and replies to the user right away. Shipping and Email react whenever they are ready. Orders does not even know they exist.', flows: [{ from: 'ord', to: 'bus', label: 'OrderPlaced' }, { from: 'bus', to: 'ship' }, { from: 'bus', to: 'mail' }], focus: ['ord', 'bus', 'ship', 'mail'] },
              { title: 'A consumer is down', text: 'Shipping crashes. Nothing is lost: the event sits in Kafka until Shipping comes back. Async calls absorb failures that sync calls would turn into user errors.', down: ['ship'], badges: [{ node: 'bus', text: 'buffered', tone: 'good' }], focus: ['bus', 'ship'] },
              { title: 'Distributed data: a saga', text: 'There is no transaction across two databases. If a later step fails, a **saga** runs compensating actions: Payments emits `PaymentRefunded`, Orders marks the order cancelled.', flows: [{ from: 'pay', to: 'bus', label: 'PaymentRefunded', color: 'red' }, { from: 'bus', to: 'ord', label: 'cancel order', color: 'red' }], focus: ['pay', 'bus', 'ord'], badges: [{ node: 'ord', text: 'status=cancelled', tone: 'warn' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Sync (REST / gRPC)', points: ['Caller waits for the answer', 'Simple to read and debug', 'Availability multiplies: A needs B needs C', 'Use for queries and “I need the result now”'] },
            { title: 'Async (events / queues)', points: ['Caller publishes and moves on', 'Absorbs spikes and outages', 'Eventual consistency, harder to trace', 'Use for side effects and fan-out'] },
          ],
        },
        { type: 'p', text: '**Distributed data management** is the umbrella for living without cross-service transactions: **sagas** (a chain of local transactions with compensations), the **outbox pattern** (write the event into your own DB in the same transaction, then a relay publishes it, so you never “saved but forgot to publish”), **CQRS** read models built from events, and accepting that other services see changes a moment later.' },
        {
          type: 'list',
          items: [
            '**Microservice best practices:** one team owns one or more services end-to-end (build it, run it).',
            'Design APIs as contracts: version them, never break consumers, use consumer-driven contract tests.',
            'Every network call gets a **timeout**, retries with backoff, and a circuit breaker (see the Reliability chapter).',
            'Make handlers **idempotent**: events and retries will deliver the same message twice.',
            'Centralised logs, metrics and **distributed tracing** with a correlation id on every request.',
            'Automate everything: CI/CD per service, infrastructure as code, a service template so new services start “production-ready”.',
          ],
        },
        { type: 'callout', tone: 'warn', text: 'If deploying one feature regularly needs coordinated releases of several services, you have a **distributed monolith**: all the costs of microservices and none of the benefits. Re-draw the boundaries.' },
      ],
    },
    {
      title: 'Structural patterns',
      subtopics: ['Layered / n-tier', 'Hexagonal (ports & adapters)', 'Clean architecture', 'Sidecar', 'Ambassador', 'Backend for Frontend', 'API composition', 'Kubernetes design patterns'],
      blocks: [
        { type: 'p', text: 'Structural patterns describe how code is organised *inside* a service and how helper processes sit *around* it. The inside patterns all share one goal: keep business rules independent of frameworks, databases and HTTP, so you can test and change them easily.' },
        { type: 'p', text: '**Layered / n-tier** is the classic stack: presentation (controllers) → business logic (services) → data access (repositories) → database. Each layer only calls the one below. Physically, “3-tier” also means separate machines: web tier, app tier, DB tier. Its weakness: business logic ends up depending on the data layer, so the database shape leaks upward.' },
        { type: 'p', text: '**Hexagonal architecture (ports & adapters)** puts the domain in the middle. The domain defines **ports** (interfaces it needs, like `PaymentGateway`), and the outside world plugs in **adapters** (Stripe client, Postgres repo, HTTP controller, a fake for tests). Dependencies point inward. **Clean architecture** is the same idea drawn as concentric circles: entities → use cases → interface adapters → frameworks, with the rule that source-code dependencies only point inward.' },
        { type: 'code', lang: 'typescript', title: 'ports & adapters in miniature', code: `
// PORT: defined by the domain, knows nothing about Stripe
interface PaymentGateway { charge(userId: string, cents: number): Promise<boolean>; }

// DOMAIN / USE CASE: pure business logic, depends only on the port
class Checkout {
  constructor(private pay: PaymentGateway) {}
  async run(userId: string, cents: number) {
    if (cents <= 0) throw new Error('empty cart');
    return this.pay.charge(userId, cents);
  }
}

// ADAPTERS: plug the outside world in
class StripeGateway implements PaymentGateway { async charge() { /* call Stripe API */ return true; } }
class FakeGateway implements PaymentGateway { async charge() { return true; } }  // for unit tests

new Checkout(new StripeGateway());   // prod
new Checkout(new FakeGateway());     // test: no network needed` },
        { type: 'h', text: 'Sidecar & ambassador' },
        { type: 'p', text: 'A **sidecar** is a helper container deployed next to your app in the same pod, sharing its network and disk. It adds cross-cutting features (TLS, retries, metrics, log shipping) without changing app code, in any language. An **ambassador** is a sidecar specialised for *outbound* calls: the app talks to `localhost`, and the ambassador handles finding the right remote host, pooling, retries and auth.' },
        {
          type: 'iso',
          scene: {
            title: 'One pod, three helpers: sidecar, log shipper, ambassador',
            caption: 'Containers in a pod share localhost, so helpers can wrap the app transparently.',
            nodes: [
              { id: 'caller', kind: 'server', x: 0, y: 1.6, label: 'Other service', desc: 'Another microservice calling this one. It talks to the Envoy sidecar, not directly to the app.' },
              { id: 'side', kind: 'container', x: 3, y: 1.6, label: 'Envoy sidecar', sub: 'mTLS · retries', color: 'purple', desc: 'Intercepts all traffic in and out of the pod. Terminates mTLS, records metrics, applies retries and timeouts. This is what a service mesh (Istio, Linkerd) injects.' },
              { id: 'app', kind: 'container', x: 5.6, y: 1.6, label: 'App container', color: 'blue', desc: 'Your business code. It speaks plain HTTP on localhost and knows nothing about certificates or log shipping.' },
              { id: 'logs', kind: 'container', x: 3, y: 4.2, label: 'Log shipper', sub: 'sidecar', color: 'teal', desc: 'Tails the app’s log files from a shared volume and ships them to the logging backend (Fluent Bit, Vector).' },
              { id: 'amb', kind: 'container', x: 5.6, y: 4.2, label: 'Ambassador', sub: 'DB proxy', color: 'orange', desc: 'The app connects to `localhost:5432`; the ambassador picks the right shard / primary, pools connections and handles failover. Cloud SQL Proxy and PgBouncer are common examples.' },
              { id: 'mon', kind: 'monitor', x: 0.4, y: 4.6, label: 'Log backend', desc: 'Elasticsearch / Loki / Datadog: where logs end up.' },
              { id: 'db', kind: 'db', x: 8.4, y: 4.2, label: 'Database', sub: 'remote, sharded', desc: 'The real database cluster, somewhere on the network.' },
            ],
            zones: [{ id: 'pod', x: 2, y: 0.4, w: 4.8, d: 5, label: 'Pod (shared localhost)', color: 'indigo' }],
            edges: [{ from: 'caller', to: 'side' }, { from: 'side', to: 'app' }, { from: 'app', to: 'logs', dashed: true }, { from: 'logs', to: 'mon' }, { from: 'app', to: 'amb' }, { from: 'amb', to: 'db' }],
            steps: [
              { title: 'Containers that live together', text: 'A pod groups containers that are scheduled, started and stopped together and share an IP and volumes. That makes the helper pattern possible.', focus: ['side', 'app', 'logs', 'amb'] },
              { title: 'Sidecar: inbound traffic', text: 'The caller connects with mTLS to the sidecar. The sidecar checks the certificate, records latency, then forwards plain HTTP to the app on localhost.', flows: [{ from: 'caller', to: 'side', label: 'mTLS' }, { from: 'side', to: 'app', label: 'HTTP :8080' }], badges: [{ node: 'side', text: 'p99 recorded', tone: 'info' }], focus: ['caller', 'side', 'app'] },
              { title: 'Sidecar: log shipping', text: 'The app just writes logs. The shipper sidecar reads them and sends them on, buffering if the backend is slow.', flows: [{ from: 'app', to: 'logs', label: 'log lines' }, { from: 'logs', to: 'mon', label: 'ship' }], focus: ['app', 'logs', 'mon'] },
              { title: 'Ambassador: outbound calls', text: 'The app opens `localhost:5432`. The ambassador knows the real topology (which shard, which primary), keeps a warm connection pool and retries on failover.', flows: [{ from: 'app', to: 'amb', label: 'localhost:5432' }, { from: 'amb', to: 'db', label: 'pooled conn' }], focus: ['app', 'amb', 'db'] },
              { title: 'Upgrade helpers, not the app', text: 'Security patch for TLS? Roll out a new sidecar image across 300 services without any team changing code. This is the real win.', badges: [{ node: 'side', text: 'v1.29 → v1.30', tone: 'good' }, { node: 'app', text: 'unchanged', tone: 'info' }], focus: ['side', 'app'] },
            ],
          },
        },
        { type: 'p', text: '**Kubernetes design patterns** (from the book of the same name) name these shapes: **sidecar** (extend the app), **ambassador** (proxy outbound), **adapter** (convert the app’s output to a standard format, e.g. a metrics exporter turning app stats into Prometheus format), **init container** (run a setup step like migrations before the app starts), plus higher-level ones like **controller/operator** (a loop that watches desired state and fixes actual state).' },
        { type: 'h', text: 'Backend for Frontend & API composition' },
        { type: 'p', text: '**Backend for Frontend (BFF)** means one small API layer per client type (mobile, web, partner) owned by that client’s team. Each BFF shapes responses for its screen. **API composition** is how a BFF or gateway builds one response from many services: call them in parallel, merge the results, and degrade gracefully if one is missing.' },
        {
          type: 'iso',
          scene: {
            title: 'Two BFFs composing the same services differently',
            nodes: [
              { id: 'ph', kind: 'phone', x: 0, y: 0.6, label: 'Mobile app', desc: 'Small screen, slow network: wants few fields and one round trip.' },
              { id: 'web', kind: 'browser', x: 0, y: 3.4, label: 'Web app', desc: 'Big screen: wants rich data, recommendations and more.' },
              { id: 'mb', kind: 'gateway', x: 2.6, y: 0.6, label: 'Mobile BFF', color: 'green', desc: 'Owned by the mobile team. Returns exactly what the mobile screens need.' },
              { id: 'wb', kind: 'gateway', x: 2.6, y: 3.4, label: 'Web BFF', color: 'blue', desc: 'Owned by the web team. Composes more services into a richer page.' },
              { id: 'us', kind: 'server', x: 5.8, y: -0.8, label: 'Users svc', desc: 'Profile data.' },
              { id: 'os', kind: 'server', x: 5.8, y: 1.6, label: 'Orders svc', desc: 'Order history.' },
              { id: 'rs', kind: 'server', x: 5.8, y: 4, label: 'Recs svc', desc: 'Product recommendations. Nice to have, not essential.' },
            ],
            edges: [{ from: 'ph', to: 'mb' }, { from: 'web', to: 'wb' }, { from: 'mb', to: 'us' }, { from: 'mb', to: 'os' }, { from: 'wb', to: 'us' }, { from: 'wb', to: 'os' }, { from: 'wb', to: 'rs' }],
            steps: [
              { title: 'One API does not fit all', text: 'A single generic API either sends mobile too much data or makes web do 5 round trips. A BFF per client fixes both.', focus: ['ph', 'web', 'mb', 'wb'] },
              { title: 'Mobile BFF composes', text: 'The phone makes **one** call. The BFF fans out to Users and Orders in parallel, keeps 6 fields, and returns 2 KB.', flows: [{ from: 'ph', to: 'mb', label: 'GET /home' }, { from: 'mb', to: 'us' }, { from: 'mb', to: 'os' }], badges: [{ node: 'mb', text: '2 KB', tone: 'good' }] },
              { title: 'Web BFF composes more', text: 'The web page also wants recommendations, so the web BFF calls three services and merges a bigger response.', flows: [{ from: 'web', to: 'wb', label: 'GET /home' }, { from: 'wb', to: 'us' }, { from: 'wb', to: 'os' }, { from: 'wb', to: 'rs' }], badges: [{ node: 'wb', text: '40 KB', tone: 'info' }] },
              { title: 'Partial failure', text: 'Recs is down. The BFF uses a timeout, drops that section and still returns the page. Composition must treat optional parts as optional.', down: ['rs'], flows: [{ from: 'wb', to: 'us' }, { from: 'wb', to: 'os' }], badges: [{ node: 'wb', text: 'partial page', tone: 'warn' }] },
            ],
          },
        },
        { type: 'callout', tone: 'sde', text: 'When a service grows a `utils/stripe.ts` imported from 40 places, that is a missing **port**. Wrapping it behind an interface makes tests fast and the next vendor switch a one-file change.' },
      ],
    },
    {
      title: 'Cloud-native principles',
      subtopics: ['The 12-Factor App', 'Cloud-native & its anti-patterns', 'Configuration management (dynamic config, feature flags)', 'Monorepo vs polyrepo'],
      blocks: [
        { type: 'p', text: '**Cloud-native** means building apps that assume machines are disposable: they can be killed, moved and multiplied at any moment by an orchestrator. The **12-Factor App** (Heroku, 2011) is the checklist that makes an app behave well in that world.' },
        {
          type: 'table',
          head: ['#', 'Factor', 'In plain English'],
          rows: [
            ['1', 'Codebase', 'One repo per app, many deploys of it'],
            ['2', 'Dependencies', 'Declare them all (package.json, go.mod); nothing assumed on the host'],
            ['3', 'Config', 'Config in environment variables, not in code'],
            ['4', 'Backing services', 'DBs, queues, caches are attached resources swapped by URL'],
            ['5', 'Build, release, run', 'Build an artifact once; release = artifact + config'],
            ['6', 'Processes', 'Stateless processes; state lives in backing services'],
            ['7', 'Port binding', 'App serves HTTP itself on a port'],
            ['8', 'Concurrency', 'Scale out by running more processes'],
            ['9', 'Disposability', 'Start fast, shut down gracefully on SIGTERM'],
            ['10', 'Dev/prod parity', 'Keep environments as similar as possible'],
            ['11', 'Logs', 'Write to stdout; the platform collects them'],
            ['12', 'Admin processes', 'Run migrations/one-offs as the same code, same env'],
          ],
        },
        { type: 'p', text: '**Cloud-native anti-patterns** are habits from the “pet server” era: storing sessions or uploads on local disk (lost when the pod dies), hard-coded IPs, config baked into images per environment, long startup times, ignoring `SIGTERM`, treating containers as VMs you SSH into, and the **distributed monolith**. Each one breaks autoscaling, rolling deploys or self-healing.' },
        { type: 'p', text: '**Configuration management** has two speeds. *Static config* (DB URL, region) comes from env vars and changes with a deploy. **Dynamic config** and **feature flags** come from a config service (LaunchDarkly, Unleash, AWS AppConfig, Consul KV) and change at runtime without a deploy. Flags let you merge unfinished code “off”, roll features out to 1% → 100%, and kill a broken feature in seconds.' },
        {
          type: 'iso',
          scene: {
            title: 'Feature flags: change behaviour without a deploy',
            nodes: [
              { id: 'eng', kind: 'user', x: 0, y: 2.8, label: 'Engineer', desc: 'Toggles the flag in a web UI. No code change, no pipeline run.' },
              { id: 'flag', kind: 'doc', x: 2.4, y: 2.8, label: 'Flag service', sub: 'Unleash / LD', color: 'purple', desc: 'Stores flag rules (“new_checkout: on for 10% of users and all employees”) and streams changes to every app instance.' },
              { id: 'a1', kind: 'server', x: 5.2, y: 0.6, label: 'App pod 1', desc: 'Same container image as every other environment. Keeps a local copy of flag rules and evaluates them in-memory per request.' },
              { id: 'a2', kind: 'server', x: 5.4, y: 3.2, label: 'App pod 2', desc: 'Another replica. Gets the same flag updates within a second.' },
              { id: 'beta', kind: 'user', x: 7.8, y: 0.6, label: 'Beta users', sub: '10% bucket', color: 'green', desc: 'Users whose id hashes into the first 10% see the new checkout.' },
              { id: 'rest', kind: 'user', x: 8, y: 3.2, label: 'Everyone else', desc: 'Still on the old checkout.' },
            ],
            edges: [{ from: 'eng', to: 'flag' }, { from: 'flag', to: 'a1', dashed: true }, { from: 'flag', to: 'a2', dashed: true }, { from: 'a1', to: 'beta' }, { from: 'a2', to: 'rest' }],
            steps: [
              { title: 'Same image everywhere', text: 'Factor 3: the image is identical in staging and prod; env vars like `DATABASE_URL` differ. The new checkout code is already deployed, but behind a flag that is **off**.', focus: ['a1', 'a2'], badges: [{ node: 'a1', text: 'image v87', tone: 'info' }, { node: 'a2', text: 'image v87', tone: 'info' }] },
              { title: 'Flip to 10%', text: 'The engineer sets `new_checkout = 10%`. The flag service streams the new rule to all pods within a second.', flows: [{ from: 'eng', to: 'flag', label: 'set 10%' }, { from: 'flag', to: 'a1', label: 'push' }, { from: 'flag', to: 'a2', label: 'push' }], focus: ['eng', 'flag', 'a1', 'a2'] },
              { title: 'Evaluate per request', text: 'Each pod hashes the user id: 10% get the new checkout, the rest the old one. The same user always gets the same answer.', flows: [{ from: 'a1', to: 'beta', label: 'new UI', color: 'green' }, { from: 'a2', to: 'rest', label: 'old UI' }], badges: [{ node: 'beta', text: 'new_checkout', tone: 'good' }] },
              { title: 'Kill switch', text: 'Errors spike for the beta group. Flip the flag off: everyone is back on the old path in seconds, much faster than a rollback deploy.', flows: [{ from: 'eng', to: 'flag', label: 'OFF', color: 'red' }, { from: 'flag', to: 'a1', color: 'red' }, { from: 'flag', to: 'a2', color: 'red' }], badges: [{ node: 'flag', text: 'killed in 5 s', tone: 'good' }] },
              { title: 'Clean up flag debt', text: 'Once a feature is 100% and stable, delete the flag and the old code path. Hundreds of stale flags make code unreadable and untestable.', focus: ['flag'], badges: [{ node: 'flag', text: 'remove after rollout', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'reading a flag in code', code: `
const enabled = flags.isEnabled('new_checkout', { userId: user.id, country: user.country });
return enabled ? newCheckout(cart) : oldCheckout(cart);` },
        {
          type: 'compare',
          items: [
            { title: 'Monorepo', points: ['All services/libs in one repo (Google, Meta)', 'Atomic changes across many services', 'Easy code sharing and refactoring', 'Needs smart build tools (Bazel, Nx, Turborepo) to only build what changed'] },
            { title: 'Polyrepo', points: ['One repo per service', 'Clear ownership and permissions', 'Simple, fast CI per repo', 'Cross-repo changes need versioned libraries and many PRs'] },
          ],
        },
        { type: 'p', text: '**Monorepo vs polyrepo** is about where code lives, not how it deploys: a monorepo can still contain 200 independently deployed microservices. Pick monorepo if you value easy refactors and shared tooling, polyrepo if you value team autonomy and simple CI.' },
      ],
    },
    {
      title: 'Migration patterns',
      subtopics: ['Strangler fig', 'Anti-corruption layer', 'Branch by abstraction'],
      blocks: [
        { type: 'p', text: 'Big-bang rewrites fail: the new system takes years, the old one keeps changing, and the switch-over day is terrifying. Migration patterns replace a system **piece by piece while it stays live**. The **strangler fig** is named after a vine that grows around a tree until it can stand on its own and the tree inside rots away.' },
        {
          type: 'iso',
          scene: {
            title: 'Strangler fig with an anti-corruption layer',
            caption: 'A routing facade moves traffic one route at a time; the ACL stops legacy concepts leaking into new code.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2, label: 'Users', desc: 'They never notice the migration: same URLs, same behaviour.' },
              { id: 'fac', kind: 'gateway', x: 2.4, y: 2, label: 'Routing facade', sub: 'proxy / gateway', desc: 'A reverse proxy in front of everything. Its routing table decides, per path, legacy or new.' },
              { id: 'leg', kind: 'server', x: 5, y: 0, label: 'Legacy monolith', color: 'slate', desc: 'The old system. Still serving most routes at first.' },
              { id: 'ldb', kind: 'db', x: 7.6, y: 0, label: 'Legacy DB', color: 'slate', desc: 'Old schema with cryptic tables like `CUST_REC`.' },
              { id: 'new', kind: 'server', x: 5.4, y: 4.4, label: 'New service', sub: 'search', color: 'green', appear: 2, desc: 'A clean, modern service that takes over one capability at a time.' },
              { id: 'ndb', kind: 'db', x: 8, y: 4.6, label: 'New DB', color: 'green', appear: 2, desc: 'The new service’s own data store.' },
              { id: 'acl', kind: 'box', x: 7.6, y: 2.2, label: 'ACL', sub: 'translator', color: 'yellow', appear: 3, desc: 'Anti-corruption layer: converts legacy models (`CUST_REC.CNM`) into the new domain’s clean `Customer` model and back.' },
            ],
            edges: [{ from: 'u', to: 'fac' }, { from: 'fac', to: 'leg' }, { from: 'leg', to: 'ldb' }, { from: 'fac', to: 'new' }, { from: 'new', to: 'ndb' }, { from: 'new', to: 'acl' }, { from: 'acl', to: 'leg' }],
            steps: [
              { title: 'Before', text: 'All traffic goes to the legacy monolith. Rewriting it in one go would mean a year with no new features.', flows: [{ from: 'u', to: 'fac' }, { from: 'fac', to: 'leg' }, { from: 'leg', to: 'ldb' }], focus: ['u', 'fac', 'leg', 'ldb'] },
              { title: 'Insert a facade', text: 'Put a proxy in front that sends 100% to legacy. Nothing changes for users, but now you own the switch.', flows: [{ from: 'u', to: 'fac', label: 'GET /search' }, { from: 'fac', to: 'leg' }], badges: [{ node: 'fac', text: 'all → legacy', tone: 'info' }] },
              { title: 'Route one path to the new service', text: '`/search` is rebuilt as a new service. The facade sends 5% of `/search` there, compares results, then 100%. Everything else still hits legacy.', flows: [{ from: 'fac', to: 'new', label: '/search', color: 'green' }, { from: 'new', to: 'ndb' }, { from: 'fac', to: 'leg', label: '/orders' }], badges: [{ node: 'fac', text: '/search → new', tone: 'good' }] },
              { title: 'Anti-corruption layer', text: 'Search still needs customer data that only legacy has. The ACL calls legacy and translates its odd model, so legacy concepts never leak into the new code.', flows: [{ from: 'new', to: 'acl', label: 'getCustomer(7)' }, { from: 'acl', to: 'leg', label: 'CUST_REC?' }], focus: ['new', 'acl', 'leg'] },
              { title: 'Strangled', text: 'Route by route, everything moves. When the legacy system serves 0% of traffic, switch it off and delete the ACL.', down: ['leg', 'ldb'], flows: [{ from: 'u', to: 'fac' }, { from: 'fac', to: 'new', color: 'green' }], badges: [{ node: 'leg', text: 'retired', tone: 'bad' }, { node: 'fac', text: '100% new', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: 'The **anti-corruption layer (ACL)** is useful beyond migrations: any time you integrate with a system whose model you do not control (a legacy ERP, a partner API), put a translator at the edge so their naming and quirks stay out of your domain.' },
        { type: 'p', text: '**Branch by abstraction** is the strangler fig applied *inside* a codebase: introduce an interface in front of the old implementation, move all callers to the interface, build the new implementation behind it, switch over (often with a flag), then delete the old one. All on trunk, no long-lived branch.' },
        { type: 'code', lang: 'python', title: 'branch by abstraction', code: `
class SearchBackend:                         # 1. the abstraction
    def search(self, q): ...

class SqlLikeSearch(SearchBackend):           # 2. old implementation, unchanged
    def search(self, q): return db.query("... LIKE %s", f"%{q}%")

class ElasticSearch(SearchBackend):           # 3. new implementation, built alongside
    def search(self, q): return es.search(index="products", q=q)

def backend() -> SearchBackend:               # 4. switch with a flag, then delete the old class
    return ElasticSearch() if flags.on("es_search") else SqlLikeSearch()` },
      ],
    },
    {
      title: 'Multi-tenancy',
      subtopics: ['Silo vs pool vs bridge', 'Tenant isolation', 'Noisy neighbours'],
      blocks: [
        { type: 'p', text: 'A **multi-tenant** system serves many customers (tenants, usually companies) from one product. The core design choice is how much they share. **Silo**: each tenant gets dedicated infrastructure. **Pool**: all tenants share the same app and database, separated by a `tenant_id` column. **Bridge**: a mix, e.g. shared app servers but a separate database or schema per tenant, or pool for small customers and silo for big ones.' },
        {
          type: 'iso',
          scene: {
            title: 'Silo vs pool, and the noisy neighbour',
            nodes: [
              { id: 'ta', kind: 'user', x: 0, y: 0.4, label: 'Tenant A', sub: 'enterprise', desc: 'Big bank customer: pays for dedicated infrastructure and strict isolation.' },
              { id: 'tb', kind: 'user', x: 0, y: 2.8, label: 'Tenant B', sub: 'small team', desc: 'Small customer on the standard plan.' },
              { id: 'tc', kind: 'user', x: 0, y: 5.2, label: 'Tenant C', sub: 'heavy user', desc: 'Another standard-plan customer that suddenly runs a massive export.' },
              { id: 'rt', kind: 'gateway', x: 2.6, y: 2.8, label: 'Tenant router', desc: 'Reads the tenant id from the JWT or subdomain (`acme.app.com`) and routes to the tenant’s tier.' },
              { id: 'sa', kind: 'server', x: 5.2, y: 0.4, label: 'Silo app', color: 'purple', desc: 'Runs only for Tenant A.' },
              { id: 'sd', kind: 'db', x: 7.8, y: 0.4, label: 'Silo DB', color: 'purple', desc: 'Only Tenant A’s data. Easy to encrypt with their own key, back up, or delete on request.' },
              { id: 'pa', kind: 'server', x: 5.8, y: 3.4, label: 'Pool app', color: 'teal', desc: 'Shared by Tenant B, C and hundreds more. Cheap per tenant.' },
              { id: 'pd', kind: 'db', x: 8.4, y: 3.4, label: 'Pool DB', sub: 'tenant_id column', color: 'teal', desc: 'One database; every row has `tenant_id`, enforced by row-level security.' },
            ],
            zones: [
              { id: 'zs', x: 4.2, y: -0.6, w: 4.6, d: 2.2, label: 'Silo: Tenant A only', color: 'purple' },
              { id: 'zp', x: 4.8, y: 2.4, w: 4.6, d: 2.2, label: 'Pool: B, C, …', color: 'teal' },
            ],
            edges: [{ from: 'ta', to: 'rt' }, { from: 'tb', to: 'rt' }, { from: 'tc', to: 'rt' }, { from: 'rt', to: 'sa' }, { from: 'rt', to: 'pa' }, { from: 'sa', to: 'sd' }, { from: 'pa', to: 'pd' }],
            steps: [
              { title: 'Identify the tenant', text: 'Every request carries a tenant id (from the login token or subdomain). The router uses it to pick the right deployment.', flows: [{ from: 'ta', to: 'rt', label: 'tenant=A' }, { from: 'tb', to: 'rt', label: 'tenant=B' }], focus: ['ta', 'tb', 'rt'] },
              { title: 'Silo', text: 'Tenant A gets its own app and DB. Strongest isolation, easy per-tenant backups and data deletion, but the highest cost and more things to operate.', flows: [{ from: 'rt', to: 'sa' }, { from: 'sa', to: 'sd' }], focus: ['rt', 'sa', 'sd'], badges: [{ node: 'sd', text: 'dedicated', tone: 'good' }] },
              { title: 'Pool', text: 'B and C share everything. Every query must filter by `tenant_id`: one missing `WHERE` leaks data across customers, so enforce it centrally (row-level security, a repo layer).', flows: [{ from: 'rt', to: 'pa' }, { from: 'pa', to: 'pd', label: 'WHERE tenant_id=B' }], focus: ['rt', 'pa', 'pd'], badges: [{ node: 'pd', text: 'shared', tone: 'info' }] },
              { title: 'Noisy neighbour', text: 'Tenant C starts a huge export. The pool DB hits 100% CPU and Tenant B, who did nothing wrong, gets slow pages.', flows: [{ from: 'tc', to: 'rt', label: 'export ×1000', color: 'red' }, { from: 'rt', to: 'pa', color: 'red' }, { from: 'pa', to: 'pd', color: 'red', speed: 0.8 }], badges: [{ node: 'pd', text: 'CPU 100%', tone: 'bad' }, { node: 'tb', text: 'slow!', tone: 'bad' }] },
              { title: 'Contain it', text: 'Fixes: per-tenant rate limits and quotas, run heavy jobs on a separate queue, and move tenants that outgrow the pool into their own silo (the bridge model).', badges: [{ node: 'rt', text: 'quota: 10 req/s per tenant', tone: 'good' }, { node: 'pd', text: 'CPU 40%', tone: 'good' }], focus: ['rt', 'pd'] },
            ],
          },
        },
        { type: 'p', text: '**Tenant isolation** has layers: *data* (separate DBs, schemas, or row-level security), *compute* (separate pods/nodes or resource limits), *network* (policies so tenant workloads cannot talk to each other) and *identity* (tokens scoped to one tenant). The more you pool, the more the isolation must be guaranteed in code and checked in tests.' },
        { type: 'code', lang: 'sql', title: 'Postgres row-level security for the pool model', code: `
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON invoices
  USING (tenant_id = current_setting('app.tenant_id')::uuid);

-- the app sets this once per request; every query is now auto-filtered
SET app.tenant_id = '6f1c...';
SELECT * FROM invoices;   -- only this tenant's rows, even if the dev forgot WHERE` },
        { type: 'p', text: '**Noisy neighbours** are tenants that use so much shared capacity that others suffer. Defences: per-tenant rate limits and quotas, fair-share queues, resource limits on containers, sharding big tenants apart, and per-tenant metrics so you can see *who* is causing the load.' },
      ],
    },
    {
      title: 'Presentation patterns',
      optional: true,
      subtopics: ['MVC', 'MVP', 'MVVM', 'VIPER'],
      blocks: [
        { type: 'p', text: 'Presentation patterns organise UI code so the screen, the data and the logic are not tangled together. They all separate a **Model** (data and business rules) from a **View** (what is drawn); they differ in what sits in the middle and who updates the view.' },
        {
          type: 'table',
          head: ['Pattern', 'Middle piece', 'How the view updates', 'Seen in'],
          rows: [
            ['MVC', 'Controller handles input, picks model + view', 'View reads the model', 'Rails, Django, Spring MVC (server-side)'],
            ['MVP', 'Presenter holds all UI logic', 'Presenter calls `view.showX()` on a passive view interface', 'Classic Android, WinForms'],
            ['MVVM', 'ViewModel exposes observable state', 'View **binds** to ViewModel; changes flow automatically', 'SwiftUI, Jetpack Compose, Angular, Vue'],
            ['VIPER', 'View, Interactor, Presenter, Entity, Router', 'Presenter → View; Router handles navigation', 'Large iOS apps'],
          ],
        },
        { type: 'p', text: 'The trend has moved from MVC towards MVVM-style **unidirectional data flow**: state lives in one place, the view is a function of state, and user actions produce new state (React + hooks, Redux, Compose). VIPER splits things very finely, which helps huge iOS teams test pieces in isolation but adds lots of boilerplate for small apps.' },
      ],
    },
  ],
  sde: [
    'In design docs, justify the style explicitly: “modular monolith because one team and an unclear domain” beats “microservices because Netflix does it”.',
    'Use DDD vocabulary (bounded context, aggregate) to argue for or against a new service boundary in review; ask “which team owns this data?”.',
    'Never read another service’s tables. If you need its data, call its API or consume its events and keep your own copy.',
    'Pick sync vs async deliberately per call: sync when the user needs the answer now, events for side effects (emails, shipping, analytics).',
    'Wrap third-party SDKs behind a port/interface so tests use a fake and a vendor switch touches one adapter.',
    'Ship risky work behind feature flags with a kill switch, and file a ticket to delete each flag when rollout is done.',
    'When replacing a legacy system, propose a strangler fig with a routing facade and per-route rollout instead of a big-bang rewrite.',
    'In a multi-tenant product, enforce `tenant_id` centrally (row-level security or a repository layer) and add per-tenant rate limits and metrics.',
  ],
  project: 'Split a monolith e-commerce app into services using DDD; document boundaries with a C4 diagram.',
  tools: 'Read: Building Microservices (Sam Newman)',
};

export default chapter;
