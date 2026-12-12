import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'messaging',
  track: 'sd',
  order: 9,
  title: 'Asynchronous processing & messaging',
  why: 'Decouple services and absorb load spikes.',
  level: 'Intermediate',
  duration: '2 weeks',
  tldr:
    'Instead of service A calling service B and waiting, A drops a **message** into a queue or log and moves on; B picks it up when it can. This makes requests fast, lets services fail independently, and turns a traffic spike into a longer line instead of an outage. The price: you must think about **duplicates, ordering, retries and messages that never succeed**, and about how to keep your database and your events in sync.',
  analogy:
    'A busy restaurant does not make the waiter stand in the kitchen until the dish is ready. The waiter pins an order ticket on the rail (the queue) and goes back to the tables. Cooks (workers) take tickets one at a time. On a rush night the rail gets long, but nobody is turned away, and you can add a cook.',
  topics: [
    {
      title: 'Message queues',
      subtopics: ['Point-to-point queues', 'RabbitMQ', 'Amazon SQS', 'Task queues (Celery, Sidekiq)', 'Priority & delay queues', 'Evolution: IBM MQ → RabbitMQ → Kafka → Pulsar'],
      blocks: [
        { type: 'p', text: 'A **message queue** is a buffer between a *producer* (the code that has work to hand off) and a *consumer* (the code that does it). The producer puts a message in and returns immediately. Consumers pull messages out, process them, and **acknowledge** (ack) them so the queue can delete them. If a consumer dies before acking, the message goes back in line for someone else.' },
        { type: 'p', text: 'In a **point-to-point queue** each message is handled by **exactly one** consumer. If you run five workers on the same queue they are *competing consumers*: they share the work, like five cashiers serving one line. That is the opposite of pub/sub (next topic), where every subscriber gets its own copy.' },
        {
          type: 'iso',
          scene: {
            title: 'A queue turns a traffic spike into a longer line',
            caption: 'The API stays fast because it only enqueues. Workers drain the queue at their own pace and can be scaled on queue depth.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2.4, label: 'Users', sub: 'sign-ups', desc: 'People clicking “Sign up”. Each sign-up needs a welcome email and a resized avatar: slow work they should not wait for.' },
              { id: 'api', kind: 'server', x: 2.4, y: 2.4, label: 'API', sub: 'producer', desc: 'Saves the user, enqueues a `send_welcome` job, and returns `202 Accepted` in a few milliseconds.' },
              { id: 'q', kind: 'queue', x: 4.9, y: 2.4, label: 'Job queue', sub: 'SQS / RabbitMQ', color: 'orange', desc: 'Durable buffer. Holds messages until a worker acks them. Its depth (number of waiting messages) is the key metric.' },
              { id: 'w1', kind: 'server', x: 7.6, y: 0.2, label: 'Worker 1', sub: 'consumer', color: 'green', desc: 'Pulls one message, does the slow work, then acks. Competes with the other workers for messages.' },
              { id: 'w2', kind: 'server', x: 7.6, y: 2.6, label: 'Worker 2', sub: 'consumer', color: 'green', desc: 'Another identical worker. Any worker can take any message.' },
              { id: 'w3', kind: 'server', x: 7.6, y: 5, label: 'Worker 3', sub: 'autoscaled', color: 'green', appear: 3, desc: 'Added by the autoscaler because queue depth crossed a threshold (e.g. KEDA or an SQS-depth CloudWatch alarm).' },
            ],
            edges: [{ from: 'u', to: 'api' }, { from: 'api', to: 'q' }, { from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }, { from: 'q', to: 'w3' }],
            steps: [
              { title: 'Normal day', text: 'A sign-up arrives. The API enqueues a job and answers `202` right away. A worker pulls the job and sends the email a second later.', flows: [{ from: 'u', to: 'api', label: 'POST /signup' }, { from: 'api', to: 'q', label: 'enqueue' }, { from: 'q', to: 'w1', label: 'job' }], badges: [{ node: 'q', text: 'depth 0', tone: 'good' }] },
              { title: 'Spike', text: 'A marketing email goes out and traffic jumps 20×. The API is still fast because enqueuing is cheap. The extra work piles up in the queue instead of crashing anything.', focus: ['u', 'api', 'q'], flows: [{ from: 'u', to: 'api', label: 'x20', color: 'red', speed: 0.8 }, { from: 'api', to: 'q', label: 'enqueue', speed: 0.8 }], badges: [{ node: 'q', text: 'depth 40k', tone: 'warn' }, { node: 'api', text: 'p99 15 ms', tone: 'good' }] },
              { title: 'Competing consumers', text: 'Each message goes to **one** worker. A worker acks only after the email is sent. Until then the message is invisible to others, not deleted.', focus: ['q', 'w1', 'w2'], flows: [{ from: 'q', to: 'w1', label: 'msg 17' }, { from: 'q', to: 'w2', label: 'msg 18' }, { from: 'w1', to: 'q', label: 'ACK 17', color: 'green' }] },
              { title: 'Scale out on depth', text: 'The autoscaler sees depth rising and adds Worker 3. Throughput grows linearly because workers share nothing but the queue.', focus: ['q', 'w1', 'w2', 'w3'], flows: [{ from: 'q', to: 'w1' }, { from: 'q', to: 'w2' }, { from: 'q', to: 'w3', label: 'msg 19' }], badges: [{ node: 'w3', text: 'new', tone: 'info' }] },
              { title: 'A worker crashes', text: 'Worker 1 dies holding msg 20 without acking. After the *visibility timeout* the queue makes msg 20 visible again and Worker 2 picks it up. No job is lost.', down: ['w1'], flows: [{ from: 'q', to: 'w2', label: 'msg 20 (retry)', color: 'orange' }], badges: [{ node: 'q', text: 'redeliver', tone: 'warn' }] },
              { title: 'Drained', text: 'The spike is over and the backlog is gone. Users got their emails a few minutes late instead of seeing errors.', flows: [{ from: 'q', to: 'w2' }, { from: 'q', to: 'w3' }], badges: [{ node: 'q', text: 'depth 0', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'RabbitMQ', points: ['Open-source broker speaking AMQP', 'Producers publish to an **exchange**; bindings route to queues (direct, topic, fanout)', 'Pushes messages to consumers; `prefetch` limits how many are in flight', 'Great for flexible routing and classic job queues'] },
            { title: 'Amazon SQS', points: ['Fully managed: no servers, scales to any load', '**Standard** queue: at-least-once, best-effort order', '**FIFO** queue: strict order per group, dedup, lower throughput', 'Consumers poll; visibility timeout hides in-flight messages'] },
            { title: 'Task queues', points: ['A library on top of a broker: **Celery** (Python), **Sidekiq** (Ruby), BullMQ (Node)', 'You write a function; the library serialises the call and runs it on a worker', 'Built-in retries, scheduling, result storage', 'Most teams meet queues through these first'] },
          ],
        },
        { type: 'code', lang: 'python', title: 'a Celery task: the function call becomes a message', code: `
from celery import Celery
app = Celery("shop", broker="redis://localhost:6379/0")

@app.task(bind=True, max_retries=5)
def send_welcome(self, user_id):
    try:
        email.send(user_id, template="welcome")
    except TemporaryError as e:
        raise self.retry(exc=e, countdown=30)  # try again in 30 s

# In the web request: enqueue and return immediately
send_welcome.delay(user_id=42)` },
        { type: 'code', lang: 'python', title: 'SQS by hand: receive, process, delete (= ack)', code: `
import boto3
sqs = boto3.client("sqs")

while True:
    resp = sqs.receive_message(QueueUrl=URL, MaxNumberOfMessages=10,
                               WaitTimeSeconds=20,       # long polling
                               VisibilityTimeout=60)     # hidden from others for 60 s
    for m in resp.get("Messages", []):
        handle(m["Body"])
        sqs.delete_message(QueueUrl=URL, ReceiptHandle=m["ReceiptHandle"])  # ack
    # crash before delete -> message reappears after 60 s` },
        { type: 'h', text: 'Priority & delay queues' },
        { type: 'p', text: 'A **priority queue** lets urgent messages jump the line: a password-reset email should not wait behind 50 000 newsletter emails. RabbitMQ supports `x-max-priority` per queue; with SQS the usual trick is **separate queues** (high / low) and workers that poll the high one first. A **delay queue** holds a message invisible until a time passes: “send a reminder in 24 hours”, or “retry in 30 s”. SQS has `DelaySeconds` (up to 15 min); RabbitMQ uses a delayed-message plugin or TTL + dead-letter tricks; Celery has `countdown` / `eta`.' },
        { type: 'code', lang: 'python', title: 'priority and delay in practice', code: `
# RabbitMQ: declare a queue that understands priorities 0..10
channel.queue_declare("emails", arguments={"x-max-priority": 10})
channel.basic_publish("", "emails", body,
                      properties=pika.BasicProperties(priority=9))  # urgent

# SQS: deliver this message only after 5 minutes
sqs.send_message(QueueUrl=URL, MessageBody=body, DelaySeconds=300)` },
        { type: 'h', text: 'How messaging evolved' },
        {
          type: 'table',
          head: ['Era', 'System', 'Idea it added'],
          rows: [
            ['1990s', 'IBM MQ, TIBCO, JMS', 'Reliable enterprise queues with transactions; expensive, heavy, central'],
            ['2007', 'RabbitMQ (AMQP)', 'Open standard, flexible routing via exchanges; messages deleted once acked'],
            ['2011', 'Apache Kafka (LinkedIn)', 'A **log**, not a queue: messages kept for days, many readers, replay, huge throughput'],
            ['2016', 'Apache Pulsar (Yahoo)', 'Kafka-like log but compute (brokers) split from storage (BookKeeper), multi-tenant, geo-replication built in'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'Use a queue when work can happen **later** or **elsewhere**. The API answers fast, the spike becomes backlog, and a failed worker only delays work instead of losing it.' },
      ],
    },
    {
      title: 'Pub/sub & streaming',
      subtopics: ['Pub/sub model', 'Real-time pub/sub (Redis pub/sub)', 'Apache Kafka (topics, partitions, offsets, consumer groups)', 'Pulsar', 'Kinesis'],
      blocks: [
        { type: 'p', text: 'In the **pub/sub model** a publisher sends a message to a *topic* without knowing who listens. Every *subscriber* gets **its own copy**. When an order is placed, billing, inventory, email and analytics all want to know. With pub/sub the order service publishes `OrderPlaced` once and new subscribers can be added later without touching it.' },
        { type: 'p', text: '**Redis pub/sub** is the simplest real-time version: `PUBLISH chat:42 "hi"` instantly pushes to everyone currently `SUBSCRIBE`d. It keeps nothing: if a subscriber is offline, it misses the message forever. Perfect for live notifications, chat typing indicators and cache-invalidation broadcasts; wrong for anything you cannot afford to lose.' },
        { type: 'code', lang: 'python', title: 'Redis pub/sub: fire-and-forget broadcast', code: `
# subscriber (e.g. each websocket server)
p = redis.pubsub()
p.subscribe("room:42")
for msg in p.listen():
    push_to_websockets(msg["data"])

# publisher
redis.publish("room:42", "alice is typing…")   # offline subscribers never see this` },
        { type: 'p', text: '**Apache Kafka** is pub/sub built on a durable **log**. A *topic* (e.g. `orders`) is split into **partitions**; each partition is an append-only file where every message gets an increasing number called its **offset**. Messages are **not deleted when read**: they stay for the retention period (say 7 days). Each **consumer group** (one per application) tracks how far it has read in each partition. Inside a group, each partition is read by exactly one consumer, so partitions are the unit of parallelism.' },
        {
          type: 'iso',
          scene: {
            title: 'Kafka: partitions, offsets and consumer groups',
            caption: 'Same topic, two independent groups. Within a group, partitions are divided among consumers; when one dies, the group rebalances.',
            zones: [
              { id: 'topic', x: 1.9, y: -0.9, w: 2.2, d: 7.2, label: 'topic: orders', color: 'orange' },
              { id: 'gA', x: 5.4, y: -0.4, w: 1.8, d: 5.8, label: 'group: billing', color: 'green' },
              { id: 'gB', x: 8.1, y: 1.4, w: 1.8, d: 2.2, label: 'group: analytics', color: 'purple' },
            ],
            nodes: [
              { id: 'prod', kind: 'server', x: -0.6, y: 2.4, label: 'Order service', sub: 'producer', desc: 'Publishes `OrderPlaced` with key = order id. Kafka hashes the key to pick a partition.' },
              { id: 'p0', kind: 'queue', x: 3, y: 0, label: 'Partition 0', sub: 'offsets 0…812', color: 'orange', desc: 'An append-only log file on a broker. Order is guaranteed **within** a partition, not across partitions.' },
              { id: 'p1', kind: 'queue', x: 3, y: 2.4, label: 'Partition 1', sub: 'offsets 0…790', color: 'orange', desc: 'All messages with the same key land here, so events for order 42 stay in order.' },
              { id: 'p2', kind: 'queue', x: 3, y: 4.8, label: 'Partition 2', sub: 'offsets 0…805', color: 'orange', desc: 'Another log. More partitions = more consumers can read in parallel.' },
              { id: 'c1', kind: 'server', x: 6.3, y: 0.8, label: 'Billing #1', sub: 'reads P0, P1', color: 'green', desc: 'One consumer in the billing group. Commits its offsets so a restart resumes where it stopped.' },
              { id: 'c2', kind: 'server', x: 6.3, y: 3.8, label: 'Billing #2', sub: 'reads P2', color: 'green', desc: 'Second consumer in the same group. Together they read every partition exactly once per group.' },
              { id: 'a1', kind: 'monitor', x: 9, y: 2.5, label: 'Analytics', sub: 'own offsets', color: 'purple', desc: 'A different consumer group. It reads the same messages independently, at its own speed, with its own offsets.' },
            ],
            edges: [{ from: 'prod', to: 'p0' }, { from: 'prod', to: 'p1' }, { from: 'prod', to: 'p2' }, { from: 'p0', to: 'c1' }, { from: 'p1', to: 'c1' }, { from: 'p2', to: 'c2' }],
            steps: [
              { title: 'Produce with a key', text: 'The producer sends `OrderPlaced{id:42}` with key `42`. `hash(42) % 3 = 1`, so it is appended to Partition 1 at offset 791. Every later event for order 42 also goes to Partition 1, keeping them in order.', focus: ['prod', 'p1'], flows: [{ from: 'prod', to: 'p1', label: 'key=42' }], badges: [{ node: 'p1', text: 'offset 791', tone: 'info' }] },
              { title: 'A log, not a queue', text: 'Reading does not remove anything. Messages stay for the retention period, so many groups can read the same data and anyone can replay history.', focus: ['p0', 'p1', 'p2'], badges: [{ node: 'p0', text: 'kept 7 days', tone: 'info' }, { node: 'p2', text: 'kept 7 days', tone: 'info' }] },
              { title: 'Group splits partitions', text: 'The billing group has two consumers. Kafka assigns P0 and P1 to #1, P2 to #2. Each consumer periodically **commits** the offset it has finished.', focus: ['p0', 'p1', 'p2', 'c1', 'c2'], flows: [{ from: 'p0', to: 'c1' }, { from: 'p1', to: 'c1' }, { from: 'p2', to: 'c2' }], badges: [{ node: 'c2', text: 'committed 790', tone: 'good' }] },
              { title: 'Second group = pub/sub', text: 'Analytics is a separate group, so it gets **every** message too, tracked by its own offsets. Billing and analytics never slow each other down.', focus: ['p0', 'p1', 'p2', 'a1'], flows: [{ from: 'p0', to: 'a1', color: 'purple' }, { from: 'p1', to: 'a1', color: 'purple' }, { from: 'p2', to: 'a1', color: 'purple' }] },
              { title: 'Consumer dies → rebalance', text: 'Billing #2 stops sending heartbeats. The group coordinator **rebalances**: Billing #1 now owns P2 too and resumes from the last committed offset (790). Messages 791–805 were processed but not committed, so they are read **again**.', down: ['c2'], focus: ['p2', 'c1', 'c2'], flows: [{ from: 'p2', to: 'c1', label: 'from 790', color: 'orange' }], badges: [{ node: 'c1', text: 'P0, P1, P2', tone: 'warn' }] },
              { title: 'Replay', text: 'Analytics shipped a bug in its totals. After the fix it resets its offsets to the start and recomputes. A classic queue could not do this: the messages would be gone.', focus: ['p0', 'p1', 'p2', 'a1'], flows: [{ from: 'p1', to: 'a1', label: 'from 0', color: 'purple' }], badges: [{ node: 'a1', text: 'replaying', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a Kafka consumer in a group', code: `
from confluent_kafka import Consumer

c = Consumer({"bootstrap.servers": "kafka:9092",
              "group.id": "billing",            # same id = share the partitions
              "enable.auto.commit": False})
c.subscribe(["orders"])

while True:
    msg = c.poll(1.0)
    if msg is None: continue
    charge(msg.key(), msg.value())              # do the work first...
    c.commit(msg)                               # ...then record "done up to here"` },
        {
          type: 'compare',
          items: [
            { title: 'Pulsar', points: ['Topics and subscriptions like Kafka, plus classic queue semantics', 'Brokers are stateless; data lives in Apache BookKeeper', 'Scale storage and serving separately, add brokers without moving data', 'Built-in multi-tenancy and geo-replication'] },
            { title: 'Kinesis', points: ['AWS-managed Kafka-like stream', 'Topic = stream, partition = **shard** (1 MB/s in, 2 MB/s out each)', 'Retention 24 h by default, up to 365 days', 'Pick it to stay all-in on AWS with Lambda consumers'] },
          ],
        },
        {
          type: 'table',
          head: ['', 'Queue (SQS, RabbitMQ)', 'Log (Kafka, Pulsar, Kinesis)', 'Redis pub/sub'],
          rows: [
            ['Each message goes to', 'One consumer', 'One consumer **per group**', 'Every live subscriber'],
            ['After reading', 'Deleted', 'Kept until retention', 'Never stored'],
            ['Replay', 'No', 'Yes, reset offset', 'No'],
            ['Ordering', 'Weak (FIFO variants exist)', 'Per partition', 'Per channel, if online'],
            ['Typical use', 'Background jobs', 'Event streams, data pipelines', 'Live notifications'],
          ],
        },
      ],
    },
    {
      title: 'Kafka internals',
      subtopics: ['Why Kafka is fast (sequential I/O, zero-copy, page cache, batching)', 'Can Kafka lose messages? (acks, ISR, min.insync.replicas)', 'What happens when you increase partitions', 'Consumer lag & rebalancing', 'Log compaction'],
      blocks: [
        { type: 'p', text: 'Kafka routinely moves millions of messages per second on ordinary disks. It is fast because it avoids work rather than doing work quickly:' },
        {
          type: 'list',
          items: [
            '**Sequential I/O**: a partition is an append-only file. Disks (even spinning ones) are very fast at appending and reading in order; it is random seeks that are slow.',
            '**Page cache**: Kafka does not keep its own in-memory cache. It writes to the OS page cache and lets the kernel flush to disk. Consumers that are caught up read recent data straight from RAM.',
            '**Zero-copy**: to send data to a consumer, Kafka uses `sendfile()`, which copies bytes from the page cache to the network socket inside the kernel, never through the JVM.',
            '**Batching & compression**: producers group many messages into one request and compress the whole batch. Fewer, larger network calls and disk writes.',
          ],
        },
        { type: 'p', text: '**Can Kafka lose messages?** Yes, if configured to. Each partition has a **leader** broker and **follower** replicas that copy it. Followers that are caught up form the **ISR** (in-sync replicas). The producer setting `acks` decides when a write counts as successful: `acks=0` (fire and forget), `acks=1` (leader wrote it) or `acks=all` (every ISR member wrote it). `min.insync.replicas` says how small the ISR may get before Kafka refuses writes.' },
        {
          type: 'iso',
          scene: {
            title: 'When does Kafka lose an acknowledged message?',
            caption: 'acks=1 can lose data on leader failure. acks=all + min.insync.replicas=2 means anything acked lives on at least two brokers.',
            zones: [
              { id: 'isr', x: 2.2, y: -0.4, w: 5.0, d: 5.8, label: 'ISR (in-sync replicas)', color: 'teal' },
            ],
            nodes: [
              { id: 'prod', kind: 'server', x: 0, y: 2.4, label: 'Producer', desc: 'Your service writing payment events. It chooses `acks`.' },
              { id: 'L', kind: 'queue', x: 3.2, y: 2.4, label: 'Broker 1', sub: 'leader P0', color: 'orange', desc: 'Receives all writes for partition 0 and serves reads.' },
              { id: 'F1', kind: 'queue', x: 6.2, y: 0.6, label: 'Broker 2', sub: 'follower', color: 'teal', desc: 'Continuously fetches new data from the leader. In the ISR while it keeps up.' },
              { id: 'F2', kind: 'queue', x: 6.2, y: 4.2, label: 'Broker 3', sub: 'follower', color: 'teal', desc: 'Another follower. If it falls more than `replica.lag.time.max.ms` behind, it is dropped from the ISR.' },
            ],
            edges: [{ from: 'prod', to: 'L' }, { from: 'L', to: 'F1', dashed: true }, { from: 'L', to: 'F2', dashed: true }],
            steps: [
              { title: 'acks=1: fast ACK', text: 'The leader appends message 101 to its log and ACKs immediately. Followers have not copied it yet.', focus: ['prod', 'L'], flows: [{ from: 'prod', to: 'L', label: 'msg 101' }, { from: 'L', to: 'prod', label: 'ACK', color: 'green' }], badges: [{ node: 'L', text: 'has 101', tone: 'info' }, { node: 'F1', text: 'up to 100', tone: 'warn' }] },
              { title: 'Leader crashes → loss', text: 'Broker 1 dies before followers fetch 101. Broker 2 becomes leader **without** 101. The producer was told “success”, but the message is gone.', down: ['L'], focus: ['L', 'F1', 'F2'], badges: [{ node: 'F1', text: 'new leader', tone: 'info' }, { node: 'prod', text: '101 lost!', tone: 'bad' }] },
              { title: 'acks=all: wait for the ISR', text: 'Same cluster, now with `acks=all`. The leader ACKs only after every in-sync follower has fetched message 101. Slower (one extra hop), but 101 now exists on three machines.', focus: ['prod', 'L', 'F1', 'F2'], flows: [{ from: 'prod', to: 'L', label: 'msg 101' }, { from: 'L', to: 'F1', label: 'replicate' }, { from: 'L', to: 'F2', label: 'replicate' }], badges: [{ node: 'L', text: 'ACK after 3/3', tone: 'good' }] },
              { title: 'A slow follower leaves the ISR', text: 'Broker 3’s disk is struggling. It falls behind and is removed from the ISR, so the leader stops waiting for it. With `min.insync.replicas=2`, writes still succeed (ISR = 2). If the ISR shrank to 1, `acks=all` writes would be **rejected** rather than risk loss.', focus: ['L', 'F1', 'F2'], flows: [{ from: 'L', to: 'F1', label: 'replicate' }], badges: [{ node: 'F2', text: 'out of ISR', tone: 'warn' }, { node: 'L', text: 'ISR = 2', tone: 'info' }] },
              { title: 'Leader dies, nothing lost', text: 'Broker 1 crashes again. Only an ISR member may become leader (`unclean.leader.election.enable=false`), so Broker 2 takes over with every acknowledged message.', down: ['L'], focus: ['prod', 'F1'], flows: [{ from: 'prod', to: 'F1', label: 'msg 102' }], badges: [{ node: 'F1', text: 'leader · has 101', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'properties', title: 'the “don’t lose my data” settings', code: `
# producer
acks=all
enable.idempotence=true          # retries won't create duplicates
# topic / broker
replication.factor=3
min.insync.replicas=2            # tolerate 1 broker down, refuse writes if 2 are down
unclean.leader.election.enable=false` },
        { type: 'h', text: 'Increasing partitions' },
        { type: 'p', text: 'You can add partitions to a topic but never remove them. Adding them is **not free**: the producer picks a partition with `hash(key) % partitions`, so going from 3 to 4 partitions sends most keys to a *different* partition. New events for order 42 may now land in a partition that a consumer reads before the old one is finished, so **per-key ordering breaks** around the change. It also triggers a consumer rebalance. Plan partition counts up front (a common rule: enough for your peak consumer count, with headroom), or create a new topic and migrate.' },
        { type: 'h', text: 'Consumer lag & rebalancing' },
        { type: 'p', text: '**Consumer lag** = latest offset in a partition − the group’s committed offset. It is the number of messages waiting. Rising lag means consumers are slower than producers; it is *the* metric to alert on for any stream processor. A **rebalance** happens whenever a consumer joins, leaves or misses heartbeats (`session.timeout.ms`), or takes too long between polls (`max.poll.interval.ms`). The old “eager” protocol stopped *every* consumer during a rebalance; the newer **cooperative-sticky** assignor only moves the partitions that need to move. Long-running processing per message is the #1 cause of rebalance storms.' },
        { type: 'code', lang: 'bash', title: 'check lag for a group', code: `
kafka-consumer-groups.sh --bootstrap-server kafka:9092 --describe --group billing
# TOPIC   PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG
# orders  0          812             812             0
# orders  2          790             12805           12015   <- this consumer is stuck` },
        { type: 'h', text: 'Log compaction' },
        { type: 'p', text: 'Normally Kafka deletes old segments by time or size. With `cleanup.policy=compact` it instead keeps **the latest message for each key** and throws away older ones. The topic becomes a durable “current value per key” table: perfect for user settings, the latest price per product, or Kafka’s own `__consumer_offsets`. Sending a key with a `null` value (a *tombstone*) deletes that key after compaction.' },
        { type: 'code', lang: 'text', title: 'compaction keeps the newest value per key', code: `
before:  [u1:{plan:free}] [u2:{plan:pro}] [u1:{plan:pro}] [u2:null] [u1:{plan:team}]
after:                                                    [u2:null] [u1:{plan:team}]
                                         (tombstone for u2 removed later too)` },
      ],
    },
    {
      title: 'Delivery guarantees',
      subtopics: ['At-most-once', 'At-least-once', 'Exactly-once', 'Ordering guarantees', 'Idempotent consumers'],
      blocks: [
        { type: 'p', text: 'A network can drop the message *or the ACK*. The sender can never tell which happened, so it must choose: resend (risk duplicates) or not (risk loss). That choice gives three delivery guarantees.' },
        {
          type: 'table',
          head: ['Guarantee', 'How it works', 'Failure result', 'Use for'],
          rows: [
            ['At-most-once', 'Ack/commit **before** processing; never retry', 'Crash → message lost', 'Metrics samples, logs where a gap is fine'],
            ['At-least-once', 'Ack/commit **after** processing; retry on doubt', 'Crash → message processed twice', 'The default for almost everything'],
            ['Exactly-once', 'At-least-once delivery + dedup or atomic commit of output and offset', 'Duplicates absorbed', 'Payments, counters, billing'],
          ],
        },
        { type: 'p', text: 'True **exactly-once delivery** over a network is impossible; what systems offer is **exactly-once *processing***, also called *effectively once*. Kafka does it inside Kafka: an **idempotent producer** (broker drops retried duplicates using a producer id + sequence number) and **transactions** that atomically write output messages *and* the consumer offset. The moment your consumer touches something outside Kafka (a database, an email API), you are back to at-least-once and need an **idempotent consumer**: one where processing the same message twice has the same effect as once.' },
        {
          type: 'iso',
          scene: {
            title: 'At-least-once redelivery, saved by an idempotent consumer',
            caption: 'Duplicates are normal. Record each message id in the same transaction as its effect, and skip ids you have already seen.',
            nodes: [
              { id: 'q', kind: 'queue', x: 0, y: 2.4, label: 'Queue', sub: 'payments', color: 'orange', desc: 'Delivers each message at least once. If no ACK arrives in time, it delivers again.' },
              { id: 'c', kind: 'server', x: 3, y: 2.4, label: 'Consumer', sub: 'payment worker', desc: 'Charges the customer for each `ChargeOrder` message.' },
              { id: 'db', kind: 'db', x: 6, y: 0.6, label: 'Orders DB', sub: 'processed_ids', color: 'blue', desc: 'Stores the payment result **and** a row in `processed_messages(id PRIMARY KEY)` in one transaction.' },
              { id: 'psp', kind: 'tool', x: 6, y: 4.2, label: 'Stripe', sub: 'idempotency-key', color: 'purple', desc: 'The payment provider. Passing the message id as an `Idempotency-Key` header makes the charge itself safe to repeat.' },
            ],
            edges: [{ from: 'q', to: 'c' }, { from: 'c', to: 'db' }, { from: 'c', to: 'psp' }],
            steps: [
              { title: 'Deliver', text: 'The queue hands message `m-77` (“charge order 42, $30”) to the consumer.', focus: ['q', 'c'], flows: [{ from: 'q', to: 'c', label: 'm-77' }] },
              { title: 'Process', text: 'The consumer charges the card and records the result plus `m-77` in the database.', focus: ['c', 'db', 'psp'], flows: [{ from: 'c', to: 'psp', label: 'charge $30' }, { from: 'c', to: 'db', label: 'INSERT m-77' }], badges: [{ node: 'psp', text: 'charged', tone: 'good' }] },
              { title: 'Crash before ACK', text: 'The pod is killed right before it ACKs. The work is done, but the queue does not know.', down: ['c'], badges: [{ node: 'q', text: 'no ACK for m-77', tone: 'warn' }] },
              { title: 'Redelivery', text: 'After the timeout the queue delivers `m-77` again to the restarted consumer. A naïve consumer would charge the customer **twice**.', focus: ['q', 'c'], flows: [{ from: 'q', to: 'c', label: 'm-77 again', color: 'orange' }], badges: [{ node: 'c', text: 'duplicate!', tone: 'warn' }] },
              { title: 'Dedup check', text: 'The consumer tries `INSERT m-77` into `processed_messages`; the primary key already exists, so it skips the charge. Stripe would also reject a repeat with the same idempotency key.', focus: ['c', 'db'], flows: [{ from: 'c', to: 'db', label: 'seen m-77?' }], badges: [{ node: 'db', text: 'already done', tone: 'good' }] },
              { title: 'ACK', text: 'The consumer ACKs and the queue deletes the message. The customer was charged exactly once.', focus: ['q', 'c'], flows: [{ from: 'c', to: 'q', label: 'ACK', color: 'green' }], badges: [{ node: 'psp', text: 'charged once', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'idempotent consumer: dedup in the same transaction', code: `
def handle(msg):
    with db.transaction():
        inserted = db.execute(
            "INSERT INTO processed_messages(id) VALUES (%s) ON CONFLICT DO NOTHING",
            msg.id).rowcount
        if inserted == 0:
            return                       # seen before -> do nothing
        db.execute("UPDATE accounts SET balance = balance - %s WHERE id = %s",
                   msg.amount, msg.account)
    # commit happened; now it is safe to ack
    msg.ack()` },
        { type: 'h', text: 'Ordering guarantees' },
        { type: 'p', text: 'Ordering is only ever guaranteed **within some scope**: a Kafka partition, an SQS FIFO *message group*, a single RabbitMQ queue with one consumer. Across partitions there is no order. So choose the key that needs ordering (usually the entity id: `order_id`, `user_id`) as the partition key. Watch out for things that silently break order even within a partition: parallel processing inside one consumer, and retries that re-queue a failed message *behind* newer ones. If a consumer must cope with out-of-order events, give events a version number and ignore any version older than the one already applied.' },
        { type: 'callout', tone: 'key', text: 'Assume **at-least-once** and make consumers **idempotent**. It is simpler and more reliable than chasing exactly-once infrastructure.' },
        { type: 'callout', tone: 'tip', text: 'Natural idempotency is cheapest: `SET status = "shipped"` is safe to repeat; `balance = balance - 30` is not. Prefer “set to” over “add to”, and use upserts keyed by a business id.' },
      ],
    },
    {
      title: 'Reliability',
      subtopics: ['Back pressure', 'Dead letter queues', 'Retries & poison messages'],
      blocks: [
        { type: 'p', text: '**Back pressure** is how a slow consumer tells a fast producer “slow down”. Without it, the gap between them has to go somewhere: unbounded memory (until the process is OOM-killed), an ever-growing queue (until latency is hours), or dropped work. A healthy system picks deliberately: **bound** buffers, **block** or **reject** producers when full (HTTP `429`/`503`), **shed** low-priority load, or **scale** consumers. RabbitMQ’s `prefetch` and Kafka’s pull model are built-in back pressure: a consumer only receives what it asks for.' },
        { type: 'code', lang: 'python', title: 'a bounded buffer is back pressure', code: `
import asyncio
q = asyncio.Queue(maxsize=1000)   # bounded!

async def producer():
    while True:
        item = await read_from_socket()
        await q.put(item)          # blocks when full -> producer naturally slows down

async def consumer():
    while True:
        item = await q.get()
        await process(item)        # slow work` },
        { type: 'p', text: 'A **poison message** is one that will *never* succeed: malformed JSON, a reference to a deleted user, a bug triggered by one weird input. Retrying it forever wastes CPU and, in ordered queues, blocks every message behind it. The fix: retry **transient** failures (timeouts, 503s) with **exponential backoff and jitter**, cap the attempts, and move the message to a **dead letter queue (DLQ)**: a side queue where failed messages wait for a human.' },
        {
          type: 'iso',
          scene: {
            title: 'Retries with backoff, then the dead letter queue',
            caption: 'Transient errors deserve retries; poison messages need to be moved aside so the line keeps moving.',
            nodes: [
              { id: 'q', kind: 'queue', x: 0, y: 1.2, label: 'Main queue', sub: 'orders', color: 'orange', desc: 'The normal work queue. A `maxReceiveCount` (SQS) or `x-dead-letter-exchange` (RabbitMQ) setting links it to the DLQ.' },
              { id: 'w', kind: 'server', x: 3, y: 1.2, label: 'Worker', desc: 'Processes messages. Throws on failure, which counts as one attempt.' },
              { id: 'rq', kind: 'queue', x: 3, y: 4.2, label: 'Retry queue', sub: 'delay 1s·4s·16s', color: 'yellow', desc: 'Holds failed messages for a growing delay before they go back to the worker: exponential backoff.' },
              { id: 'dlq', kind: 'queue', x: 6.2, y: 4.2, label: 'Dead letters', sub: 'DLQ', color: 'red', desc: 'Parking lot for messages that failed every attempt. Nothing consumes it automatically.' },
              { id: 'mon', kind: 'monitor', x: 6.2, y: 1.2, label: 'Alerting', sub: 'DLQ depth > 0', desc: 'Pages the owning team when anything lands in the DLQ. A DLQ nobody watches is a silent data-loss bucket.' },
              { id: 'dev', kind: 'user', x: 9.4, y: 2.4, label: 'On-call dev', desc: 'Inspects the bad message, ships a fix, then **redrives** the DLQ back into the main queue.' },
            ],
            edges: [{ from: 'q', to: 'w' }, { from: 'w', to: 'rq' }, { from: 'rq', to: 'w', dashed: true }, { from: 'w', to: 'dlq' }, { from: 'dlq', to: 'mon' }, { from: 'mon', to: 'dev' }],
            steps: [
              { title: 'Happy path', text: 'Messages flow from the main queue to the worker and are acked.', focus: ['q', 'w'], flows: [{ from: 'q', to: 'w', label: 'order 1' }, { from: 'w', to: 'q', label: 'ACK', color: 'green' }] },
              { title: 'Poison message arrives', text: 'Order 2 has `"price": "abc"`. The worker throws. With naive “requeue on error” it comes straight back, fails again, and loops forever, burning CPU and blocking ordered work.', focus: ['q', 'w'], flows: [{ from: 'q', to: 'w', label: 'order 2', color: 'red' }], badges: [{ node: 'w', text: 'ParseError', tone: 'bad' }] },
              { title: 'Retry with backoff', text: 'Instead, the failed message goes to a retry queue and comes back after 1 s, then 4 s, then 16 s. A *temporary* failure (DB blip, 503) usually succeeds on one of these.', focus: ['w', 'rq'], flows: [{ from: 'w', to: 'rq', label: 'attempt 2' }, { from: 'rq', to: 'w', label: 'after 4s', speed: 2.4 }], badges: [{ node: 'rq', text: 'attempt 3/5', tone: 'warn' }] },
              { title: 'Give up → DLQ', text: 'After 5 attempts the message is moved to the dead letter queue with its error attached. The main queue keeps flowing for everyone else.', focus: ['w', 'dlq', 'q'], flows: [{ from: 'w', to: 'dlq', label: 'order 2', color: 'red' }, { from: 'q', to: 'w', label: 'order 3' }], badges: [{ node: 'dlq', text: '1 message', tone: 'bad' }] },
              { title: 'Alert, fix, redrive', text: 'DLQ depth > 0 pages the on-call dev. They see the bad price, fix the parser, and redrive the DLQ back into the main queue, where order 2 now succeeds.', focus: ['dlq', 'mon', 'dev', 'q'], flows: [{ from: 'dlq', to: 'mon', label: 'depth 1' }, { from: 'mon', to: 'dev', label: 'page' }], badges: [{ node: 'dev', text: 'redrive', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'exponential backoff with full jitter', code: `
import random, time

def backoff(attempt, base=1.0, cap=60.0):
    # 1s, 2s, 4s, 8s ... capped, randomised so 10k clients don't retry in sync
    return random.uniform(0, min(cap, base * 2 ** attempt))

for attempt in range(5):
    try:
        return call_payment_api()
    except TransientError:
        time.sleep(backoff(attempt))
raise GiveUp()   # -> DLQ` },
        { type: 'callout', tone: 'warn', text: 'Retries multiply load. If 3 layers each retry 3 times, one failing call becomes 27 calls on the struggling service. Retry at **one** layer, with backoff, and only on errors that can succeed later.' },
      ],
    },
    {
      title: 'Event-driven patterns',
      subtopics: ['Event-driven architecture', 'Event sourcing', 'CQRS', 'Transactional outbox', 'Change Data Capture (Debezium)', 'Choreography vs orchestration'],
      blocks: [
        { type: 'p', text: 'In an **event-driven architecture**, services announce facts that already happened (`OrderPlaced`, `PaymentFailed`) instead of telling each other what to do. Other services react. The producer does not know or care who listens, so teams can add features (a fraud check, a loyalty-points service) without changing the order service. The cost: the end-to-end flow is no longer visible in one place, and data across services is **eventually consistent**.' },
        { type: 'h', text: 'The dual-write problem and the transactional outbox' },
        { type: 'p', text: 'The most common bug in event-driven systems: a service writes to its database **and** publishes to Kafka as two separate steps. If it crashes in between, or Kafka is briefly down, the database and the event stream disagree forever. The **transactional outbox** fixes this: in the *same local database transaction* as the business change, insert the event into an `outbox` table. Then a separate process copies outbox rows to the broker. **Change Data Capture (CDC)** tools like **Debezium** do that copying by tailing the database’s own replication log (Postgres WAL, MySQL binlog), so nothing is missed and the service code stays simple.' },
        {
          type: 'iso',
          scene: {
            title: 'Transactional outbox + Debezium CDC',
            caption: 'One local transaction writes the order and its event. CDC ships the event; consumers react idempotently.',
            zones: [
              { id: 'tx', x: 1.0, y: 1.2, w: 2.0, d: 2.4, label: 'one DB transaction', color: 'blue', appear: 2 },
            ],
            nodes: [
              { id: 'svc', kind: 'server', x: -0.6, y: 2.4, label: 'Order service', desc: 'Handles `POST /orders`. Owns the orders database.' },
              { id: 'db', kind: 'db', x: 2, y: 2.4, label: 'Orders DB', sub: 'orders + outbox', color: 'blue', desc: 'Postgres with an `outbox(id, aggregate_id, type, payload)` table next to `orders`.' },
              { id: 'dbz', kind: 'container', x: 4.4, y: 2.4, label: 'Debezium', sub: 'reads the WAL', color: 'teal', desc: 'A Kafka Connect connector that streams every committed change from the write-ahead log. With the outbox router it publishes each outbox row as a clean event.' },
              { id: 'k', kind: 'queue', x: 6.8, y: 2.4, label: 'Kafka', sub: 'order-events', color: 'orange', desc: 'The event stream other services subscribe to.' },
              { id: 'inv', kind: 'server', x: 9.2, y: 0.6, label: 'Inventory', color: 'green', desc: 'Reserves stock when it sees `OrderPlaced`. Idempotent on event id.' },
              { id: 'mail', kind: 'server', x: 9.8, y: 5.2, label: 'Email', color: 'green', desc: 'Sends the confirmation email. Idempotent on event id.' },
            ],
            edges: [{ from: 'svc', to: 'db' }, { from: 'svc', to: 'k', dashed: true }, { from: 'db', to: 'dbz' }, { from: 'dbz', to: 'k' }, { from: 'k', to: 'inv' }, { from: 'k', to: 'mail' }],
            steps: [
              { title: 'Naive dual write', text: 'The service inserts the order, then publishes `OrderPlaced` directly to Kafka: two systems, two separate writes, no shared transaction.', focus: ['svc', 'db', 'k'], flows: [{ from: 'svc', to: 'db', label: 'INSERT order' }, { from: 'svc', to: 'k', label: 'publish' }] },
              { title: 'Crash in between', text: 'The order commits, then the pod is killed before publishing. The customer paid, but inventory and email never hear about it. (Publish first and the opposite bug appears: an event for an order that does not exist.)', down: ['svc'], focus: ['svc', 'db', 'k'], badges: [{ node: 'db', text: 'order saved', tone: 'good' }, { node: 'k', text: 'no event', tone: 'bad' }] },
              { title: 'Outbox: one transaction', text: 'Now the service writes the order **and** an outbox row in a single local transaction. Both commit or neither does. No Kafka call in the request path.', focus: ['svc', 'db'], flows: [{ from: 'svc', to: 'db', label: 'BEGIN · order + outbox · COMMIT', color: 'blue' }], badges: [{ node: 'db', text: 'atomic', tone: 'good' }] },
              { title: 'CDC ships the event', text: 'Debezium tails the write-ahead log, sees the new outbox row, and publishes it to Kafka. If Debezium restarts, it resumes from its saved log position.', focus: ['db', 'dbz', 'k'], flows: [{ from: 'db', to: 'dbz', label: 'WAL' }, { from: 'dbz', to: 'k', label: 'OrderPlaced' }] },
              { title: 'Consumers react', text: 'Inventory and Email consume the event. CDC is at-least-once, so both dedupe on the event id.', focus: ['k', 'inv', 'mail'], flows: [{ from: 'k', to: 'inv', label: 'OrderPlaced' }, { from: 'k', to: 'mail', label: 'OrderPlaced' }], badges: [{ node: 'inv', text: 'reserved', tone: 'good' }, { node: 'mail', text: 'sent', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'sql', title: 'the outbox write', code: `
BEGIN;
INSERT INTO orders (id, user_id, total) VALUES (42, 7, 30.00);
INSERT INTO outbox (id, aggregate_id, type, payload)
VALUES (gen_random_uuid(), 42, 'OrderPlaced', '{"orderId":42,"total":30.00}');
COMMIT;   -- both rows or neither` },
        { type: 'p', text: 'CDC is useful far beyond outboxes: streaming a database into a search index or data warehouse, invalidating caches when rows change, or migrating data between systems without touching application code.' },
        { type: 'h', text: 'Event sourcing and CQRS' },
        { type: 'p', text: '**Event sourcing** stores the *list of events* as the source of truth instead of the current state. A bank account is not a `balance` column; it is `Opened, Deposited 100, Withdrew 30`. Current state is computed by replaying (folding) the events. You get a perfect audit log and can rebuild any past state, at the cost of more complex reads and schema evolution of old events. Long streams are sped up with periodic **snapshots**.' },
        { type: 'code', lang: 'python', title: 'event sourcing: state is a fold over events', code: `
events = [("Opened", 0), ("Deposited", 100), ("Withdrew", 30), ("Deposited", 5)]

def apply(balance, event):
    kind, amount = event
    return balance + amount if kind == "Deposited" else \\
           balance - amount if kind == "Withdrew" else balance

balance = 0
for e in events:
    balance = apply(balance, e)    # 75: rebuildable at any point in history` },
        { type: 'p', text: '**CQRS** (Command Query Responsibility Segregation) splits the **write model** (commands that change state, validated against business rules) from one or more **read models** (denormalised views shaped for each screen). Events from the write side update the read side asynchronously. It pairs naturally with event sourcing, but works with plain tables too. Reads scale independently and each view is fast, but reads are slightly stale.' },
        {
          type: 'compare',
          items: [
            { title: 'Event sourcing', points: ['Store events, derive state', 'Full history & audit for free', 'Replay to fix bugs or build new views', 'Harder: versioning old events, querying current state'] },
            { title: 'CQRS', points: ['Separate write model and read models', 'Each read model optimised for one query', 'Read side updated from events (eventually consistent)', 'Overkill for simple CRUD'] },
          ],
        },
        { type: 'h', text: 'Choreography vs orchestration' },
        { type: 'p', text: 'When one business process spans several services (place order → charge → reserve → ship), something has to coordinate the steps. In **choreography** there is no conductor: each service listens for events and emits its own, like dancers who know their cues. In **orchestration** a central **orchestrator** tells each service what to do and tracks the state of the whole process, like a conductor with the full score.' },
        {
          type: 'iso',
          scene: {
            title: 'Choreography vs orchestration',
            caption: 'Choreography is loosely coupled but hard to follow; orchestration puts the whole flow, and its failure handling, in one place.',
            nodes: [
              { id: 'ord', kind: 'server', x: 0, y: 2.6, label: 'Order', desc: 'Starts the process when a customer checks out.' },
              { id: 'bus', kind: 'queue', x: 3, y: 2.6, label: 'Event bus', sub: 'Kafka', color: 'orange', vanish: 3, desc: 'Every service publishes and subscribes here. No one owns the overall flow.' },
              { id: 'orch', kind: 'agent', x: 3, y: 2.6, label: 'Orchestrator', sub: 'order saga', color: 'indigo', appear: 3, desc: 'Holds the state machine for the order: which step is done, what to do next, how to undo on failure. Often built with Temporal or Step Functions.' },
              { id: 'pay', kind: 'server', x: 6, y: 0.2, label: 'Payment', color: 'green', desc: 'Charges the customer. Can also refund (its compensating action).' },
              { id: 'inv', kind: 'server', x: 6, y: 2.6, label: 'Inventory', color: 'green', desc: 'Reserves stock. Might say “out of stock”.' },
              { id: 'ship', kind: 'server', x: 6, y: 5, label: 'Shipping', color: 'green', desc: 'Books a courier once payment and stock are confirmed.' },
            ],
            edges: [{ from: 'ord', to: 'bus' }, { from: 'bus', to: 'pay' }, { from: 'bus', to: 'inv' }, { from: 'bus', to: 'ship' }, { from: 'ord', to: 'orch' }, { from: 'orch', to: 'pay' }, { from: 'orch', to: 'inv' }, { from: 'orch', to: 'ship' }],
            steps: [
              { title: 'Choreography: an event starts it', text: 'Order publishes `OrderPlaced`. It does not know who is listening.', focus: ['ord', 'bus'], flows: [{ from: 'ord', to: 'bus', label: 'OrderPlaced' }] },
              { title: 'Services react in a chain', text: 'Payment hears `OrderPlaced`, charges, publishes `PaymentDone`. Inventory hears that, reserves, publishes `StockReserved`. Shipping hears that and books a courier.', focus: ['bus', 'pay', 'inv', 'ship'], flows: [{ from: 'bus', to: 'pay', label: 'OrderPlaced' }, { from: 'bus', to: 'inv', label: 'PaymentDone' }, { from: 'bus', to: 'ship', label: 'StockReserved' }] },
              { title: 'Where is order 42?', text: 'Nobody knows the whole flow. To debug a stuck order you trace events across four services, and adding a step means changing who listens to what. Fine for 3 steps, painful for 10.', focus: ['bus'], badges: [{ node: 'bus', text: 'flow is implicit', tone: 'warn' }] },
              { title: 'Orchestration: one conductor', text: 'The orchestrator calls Payment, then Inventory, then Shipping, recording each result. The flow is readable code in one place.', focus: ['ord', 'orch', 'pay', 'inv'], flows: [{ from: 'ord', to: 'orch', label: 'start' }, { from: 'orch', to: 'pay', label: 'charge' }, { from: 'orch', to: 'inv', label: 'reserve' }], badges: [{ node: 'pay', text: 'done', tone: 'good' }] },
              { title: 'Failure → compensate', text: 'Inventory replies “out of stock”. The orchestrator knows Payment already succeeded, so it runs the **compensating action**: refund. Shipping is never called.', focus: ['orch', 'pay', 'inv'], flows: [{ from: 'inv', to: 'orch', label: 'OUT OF STOCK', color: 'red' }, { from: 'orch', to: 'pay', label: 'refund', color: 'orange' }], badges: [{ node: 'inv', text: 'failed', tone: 'bad' }, { node: 'pay', text: 'refunded', tone: 'warn' }] },
            ],
          },
        },
        { type: 'callout', tone: 'tip', text: 'Rule of thumb: **choreography** for simple fan-out notifications (“order placed → send email, update analytics”); **orchestration** for multi-step business processes with failure handling (sagas, covered in Distributed systems theory).' },
      ],
    },
    {
      title: 'Workflows & durable execution',
      subtopics: ['Long-running workflows', 'Temporal / Cadence', 'AWS Step Functions', 'DAG of tasks & topological ordering'],
      blocks: [
        { type: 'p', text: 'Some processes take minutes, days or months: onboarding a merchant (KYC check, wait for documents, manual review), a subscription trial that converts after 14 days, a refund that waits for the courier. These are **long-running workflows**. Building them with queues, cron jobs and a `status` column works, but the logic gets scattered across handlers, and every crash or deploy risks leaving a process half-done.' },
        { type: 'p', text: '**Durable execution** engines like **Temporal** (and its predecessor **Cadence**, from Uber) let you write the workflow as ordinary code, and guarantee it runs to completion even if the machines running it crash. The trick: the server records every step’s result in an **event history**. If a worker dies, another worker re-runs the workflow function from the top, but each already-completed step returns its *recorded* result instead of running again. The code “resumes” exactly where it left off.' },
        {
          type: 'iso',
          scene: {
            title: 'Temporal: a workflow survives a worker crash',
            caption: 'Workers are stateless. The event history is the source of truth, so any worker can pick up any workflow by replaying it.',
            zones: [
              { id: 'workers', x: 5.6, y: -0.3, w: 1.8, d: 5.4, label: 'worker pool', color: 'green' },
            ],
            nodes: [
              { id: 'api', kind: 'server', x: 0, y: 2.4, label: 'Checkout API', desc: 'Starts `OrderWorkflow(order-42)` and returns. It does not wait for the workflow to finish.' },
              { id: 'tmp', kind: 'k8s', x: 3, y: 2.4, label: 'Temporal server', sub: 'task queues', color: 'indigo', desc: 'Schedules workflow and activity tasks onto task queues, keeps timers, and persists every event.' },
              { id: 'hist', kind: 'db', x: 3, y: 5.2, label: 'Event history', sub: 'per workflow', color: 'blue', desc: 'Append-only log: WorkflowStarted, ActivityCompleted(charge, ok), TimerStarted(3d)… This is what makes execution durable.' },
              { id: 'w1', kind: 'server', x: 6.5, y: 0.6, label: 'Worker 1', color: 'green', desc: 'Runs your workflow and activity code. Holds no state that matters.' },
              { id: 'w2', kind: 'server', x: 6.5, y: 4.2, label: 'Worker 2', color: 'green', desc: 'Identical worker. Takes over any workflow whose worker disappeared.' },
              { id: 'pay', kind: 'tool', x: 9.2, y: 2.4, label: 'Payment API', color: 'purple', desc: 'External service called from an **activity**: the place where side effects and retries live.' },
            ],
            edges: [{ from: 'api', to: 'tmp' }, { from: 'tmp', to: 'hist' }, { from: 'tmp', to: 'w1' }, { from: 'tmp', to: 'w2' }, { from: 'w1', to: 'pay' }, { from: 'w2', to: 'pay' }],
            steps: [
              { title: 'Start the workflow', text: 'Checkout starts `OrderWorkflow` with id `order-42`. The server writes `WorkflowStarted` to the history. Starting the same id twice is rejected, which gives you dedup for free.', focus: ['api', 'tmp', 'hist'], flows: [{ from: 'api', to: 'tmp', label: 'start order-42' }, { from: 'tmp', to: 'hist', label: 'WorkflowStarted' }] },
              { title: 'Run an activity', text: 'Worker 1 picks up the task and runs the `charge` activity. Its result is recorded: `ActivityCompleted(charge, ok)`. Failed activities are retried automatically with backoff.', focus: ['tmp', 'w1', 'pay', 'hist'], flows: [{ from: 'tmp', to: 'w1', label: 'task' }, { from: 'w1', to: 'pay', label: 'charge $30' }, { from: 'tmp', to: 'hist', label: 'charge: ok' }], badges: [{ node: 'pay', text: 'charged', tone: 'good' }] },
              { title: 'Sleep for 3 days', text: '`await sleep(3 days)` holds no thread and no memory. It is just a durable timer row in the history. Deploys can happen meanwhile.', focus: ['tmp', 'hist'], badges: [{ node: 'hist', text: 'TimerStarted 3d', tone: 'info' }] },
              { title: 'Worker 1 crashes', text: 'While the timer runs, Worker 1’s node is drained and terminated. In a hand-rolled system this is where half-done orders come from.', down: ['w1'], focus: ['w1'], badges: [{ node: 'w1', text: 'gone', tone: 'bad' }] },
              { title: 'Replay on Worker 2', text: 'The timer fires. Worker 2 loads the history and re-runs the workflow code from the top. When the code reaches `charge`, the recorded result is returned **without** calling Payment again.', focus: ['tmp', 'hist', 'w2'], flows: [{ from: 'hist', to: 'tmp', label: 'history' }, { from: 'tmp', to: 'w2', label: 'replay' }], badges: [{ node: 'w2', text: 'charge: from history', tone: 'good' }] },
              { title: 'Continue & complete', text: 'Execution proceeds past the replayed steps to the next new activity (ship), then completes. The customer was charged once, shipped once.', focus: ['w2', 'pay', 'tmp'], flows: [{ from: 'w2', to: 'tmp', label: 'ship → done', color: 'green' }], badges: [{ node: 'tmp', text: 'Completed', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a Temporal workflow reads like normal code', code: `
from datetime import timedelta
from temporalio import workflow

@workflow.defn
class OrderWorkflow:
    @workflow.run
    async def run(self, order_id: str):
        await workflow.execute_activity(charge, order_id,
                                        start_to_close_timeout=timedelta(seconds=30))
        await workflow.sleep(timedelta(days=3))          # durable timer
        if not await workflow.execute_activity(is_shipped, order_id, ...):
            await workflow.execute_activity(send_reminder, order_id, ...)
# Rule: workflow code must be deterministic (no random(), no datetime.now()).
# Side effects go in activities, which are recorded and retried.` },
        { type: 'p', text: '**AWS Step Functions** is a managed alternative where the workflow is a **state machine** defined in JSON (Amazon States Language) or drawn visually. Each state calls a Lambda, an ECS task or an AWS API directly, with built-in retries, catches, parallel branches and waits of up to a year. You trade code-level flexibility for zero infrastructure and a visual execution history.' },
        { type: 'code', lang: 'json', title: 'Step Functions: the same idea as a state machine', code: `
{
  "StartAt": "Charge",
  "States": {
    "Charge":  { "Type": "Task", "Resource": "arn:aws:lambda:...:charge",
                 "Retry": [{ "ErrorEquals": ["States.Timeout"], "MaxAttempts": 3 }],
                 "Catch": [{ "ErrorEquals": ["States.ALL"], "Next": "Refund" }],
                 "Next": "Wait3Days" },
    "Wait3Days": { "Type": "Wait", "Seconds": 259200, "Next": "Ship" },
    "Ship":    { "Type": "Task", "Resource": "arn:aws:lambda:...:ship", "End": true },
    "Refund":  { "Type": "Task", "Resource": "arn:aws:lambda:...:refund", "End": true }
  }
}` },
        { type: 'h', text: 'DAGs and topological ordering' },
        { type: 'p', text: 'Data pipelines are often expressed as a **DAG** (directed acyclic graph) of tasks: “extract orders” and “extract users” must finish before “join”, which must finish before “build report”. *Acyclic* means no task depends on itself through a loop. A scheduler (Airflow, Dagster, Argo Workflows, or a CI system) runs tasks in a **topological order**: any order where every task comes after all its dependencies. Tasks with no dependency between them can run in parallel.' },
        { type: 'code', lang: 'python', title: 'Kahn’s algorithm: run what has no pending dependencies', code: `
from collections import deque

deps = {"extract_orders": [], "extract_users": [],
        "join": ["extract_orders", "extract_users"], "report": ["join"]}

pending = {t: len(d) for t, d in deps.items()}
ready = deque(t for t, n in pending.items() if n == 0)   # both extracts, in parallel
order = []
while ready:
    t = ready.popleft(); order.append(t)
    for other, d in deps.items():
        if t in d:
            pending[other] -= 1
            if pending[other] == 0: ready.append(other)
print(order)  # ['extract_orders', 'extract_users', 'join', 'report']
# if len(order) < len(deps): there is a cycle -> not a valid DAG` },
        { type: 'callout', tone: 'sde', text: 'If you find yourself adding a `status` column, a cron job that scans for “stuck” rows, and retry counters to make a multi-step process reliable, you are hand-building a workflow engine. Consider Temporal or Step Functions instead.' },
      ],
    },
  ],
  sde: [
    'When an endpoint does slow work the user does not need to wait for (emails, thumbnails, webhooks, reports), move it to a queue and return `202 Accepted`; alert on queue depth and age of the oldest message.',
    'Write every consumer as **idempotent**: dedupe on a message or business id in the same DB transaction as the effect, and pass idempotency keys to payment and email APIs.',
    'In code review, flag any “write to DB, then publish to Kafka/SQS” sequence as a dual write and suggest a transactional outbox (or Debezium CDC) instead.',
    'Choose Kafka partition keys deliberately (the entity that needs ordering, e.g. `order_id`), size partition counts up front, and never “just add partitions” to a topic whose consumers rely on per-key order.',
    'On call, check consumer lag (`kafka-consumer-groups --describe`) and DLQ depth first when “events are delayed”; look for rebalance storms caused by slow per-message processing.',
    'Configure retries with exponential backoff and jitter at one layer only, cap attempts, and always attach a DLQ with an alert and a redrive runbook.',
    'Use `acks=all`, `min.insync.replicas=2` and idempotent producers for any topic carrying money or orders; `acks=1` is only for data you can afford to lose.',
    'For multi-step business processes with waits and compensation, propose Temporal / Step Functions in the design doc instead of status columns plus cron jobs.',
  ],
  project: 'Order system where checkout publishes events to Kafka; inventory & email services consume idempotently.',
  tools: 'Kafka, RabbitMQ, Debezium, Temporal',
};

export default chapter;
