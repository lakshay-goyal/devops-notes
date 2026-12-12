import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'data-ops',
  track: 'devops',
  order: 16,
  title: 'Databases, messaging & caching for operators',
  why: 'DevOps engineers run, scale and back up stateful systems.',
  level: 'Intermediate',
  duration: '3 weeks',
  tldr:
    'Stateless apps are easy: kill a pod, start another. **Stateful** systems (databases, queues, caches) hold data that must survive crashes, so running them is about four things: **backups you have actually restored**, **replicas that can take over**, **connection limits** you respect, and **knowing when to pay a cloud provider** to do it for you. This chapter is the operator’s view of Postgres, Redis, MongoDB, Kafka and RabbitMQ, on VMs and on Kubernetes.',
  analogy:
    'An app server is a food truck: if it breaks, park another one. A database is the restaurant’s safe: you can’t just swap it, you need a copy of the contents somewhere else, a spare key holder ready to open it, and a doorman so 500 people don’t try to open it at once.',
  topics: [
    {
      title: 'Relational DBs',
      subtopics: ['PostgreSQL / MySQL basics', 'SQL', 'Backups & point-in-time recovery', 'Replication & failover', 'Connection pooling (PgBouncer)'],
      blocks: [
        { type: 'p', text: '**PostgreSQL and MySQL** are the two open-source relational databases almost every company runs. Data lives in tables with a fixed schema, changes happen in **transactions** (all-or-nothing), and every change is first written to a **write-ahead log** (WAL in Postgres, binlog/redo log in MySQL) before it touches the table files. That log is the secret behind crash recovery, replication and point-in-time restore, so as an operator you care about it more than anything else.' },
        {
          type: 'table',
          head: ['Concept', 'PostgreSQL', 'MySQL (InnoDB)'],
          rows: [
            ['Change log', 'WAL (16 MB segment files)', 'binlog (replication) + redo log (crash recovery)'],
            ['Process model', 'One OS process per connection (heavy)', 'One thread per connection (lighter)'],
            ['Replication', 'Physical streaming of WAL, or logical', 'Binlog-based, row or statement format'],
            ['Typical HA tool', 'Patroni, CloudNativePG, RDS Multi-AZ', 'Orchestrator, Group Replication, RDS'],
            ['Config knobs you meet first', '`max_connections`, `shared_buffers`, `work_mem`', '`max_connections`, `innodb_buffer_pool_size`'],
          ],
        },
        { type: 'p', text: '**SQL** is the language you use to ask questions and change data. Operators mostly need a small slice of it: look at what is running, find slow queries, check sizes and replication health. The snippets below are the ones you reach for during an incident.' },
        { type: 'code', lang: 'sql', title: 'operator SQL for Postgres', code: `
-- What is running right now, and for how long?
SELECT pid, state, now() - query_start AS age, left(query, 60)
FROM pg_stat_activity WHERE state <> 'idle' ORDER BY age DESC;

-- Kill a runaway query (safer than restarting the DB)
SELECT pg_cancel_backend(12345);

-- Which tables are biggest?
SELECT relname, pg_size_pretty(pg_total_relation_size(relid))
FROM pg_catalog.pg_statio_user_tables ORDER BY pg_total_relation_size(relid) DESC LIMIT 5;

-- How far behind is each replica?
SELECT client_addr, replay_lag FROM pg_stat_replication;` },
        { type: 'h', text: 'Replication, failover and pooling' },
        { type: 'p', text: '**Replication** means a second server (a *replica* or *standby*) receives the primary’s WAL stream and replays it, staying a few milliseconds behind. Replicas serve read traffic and, more importantly, are ready to become the new primary. **Failover** is that promotion: something (Patroni, an operator, or RDS) notices the primary is gone, promotes the most up-to-date replica, and points clients at it. With *asynchronous* replication a failover can lose the last few transactions; *synchronous* replication waits for the replica to confirm each commit, trading latency for zero loss.' },
        { type: 'p', text: '**Connection pooling.** Every Postgres connection is a full OS process using several MB of RAM, and `max_connections` is usually 100–500. Twenty Kubernetes pods, each with a pool of 20, already means 400 connections. **PgBouncer** is a tiny proxy that accepts thousands of client connections and multiplexes them over a few dozen real ones. In *transaction pooling* mode a server connection is lent to a client only for the duration of one transaction.' },
        {
          type: 'iso',
          scene: {
            title: 'Primary, replica, PgBouncer and a failover',
            caption: 'PgBouncer shields the database from connection storms; the replica is a hot spare.',
            zones: [
              { id: 'aza', x: 4.2, y: -0.2, w: 2.2, d: 2.4, label: 'AZ a', color: 'blue' },
              { id: 'azb', x: 4.4, y: 3, w: 2.4, d: 2.4, label: 'AZ b', color: 'green' },
            ],
            nodes: [
              { id: 'app', kind: 'container', x: 0, y: 2, label: 'App pods', sub: '20 pods × 25 conns', desc: 'Your service, scaled out. Each pod has its own client-side connection pool, so together they want hundreds of connections.' },
              { id: 'pgb', kind: 'gateway', x: 2.4, y: 2, label: 'PgBouncer', sub: 'transaction pool', desc: 'A lightweight proxy that speaks the Postgres protocol. It accepts 500 client connections and shares ~20 real server connections between them.' },
              { id: 'pri', kind: 'db', x: 5.2, y: 1, label: 'Primary', sub: 'reads + writes', color: 'blue', desc: 'The only node that accepts writes. Every change is written to its WAL first.' },
              { id: 'rep', kind: 'db', x: 5.6, y: 4.2, label: 'Replica', sub: 'hot standby', color: 'green', desc: 'Receives the WAL stream and replays it. Can serve read-only queries and be promoted to primary.' },
              { id: 'pat', kind: 'monitor', x: 8, y: 2.4, label: 'Patroni', sub: 'HA manager', appear: 3, desc: 'Runs next to each Postgres, keeps a leader lock in etcd/Consul/K8s. If the leader stops renewing the lock, it promotes a replica.' },
            ],
            edges: [
              { from: 'app', to: 'pgb' }, { from: 'pgb', to: 'pri' }, { from: 'pgb', to: 'rep', dashed: true }, { from: 'pri', to: 'rep', label: 'WAL' },
              { from: 'pat', to: 'pri', dashed: true }, { from: 'pat', to: 'rep', dashed: true },
            ],
            steps: [
              { title: 'Connection storm absorbed', text: 'All pods together open 500 connections, but they land on PgBouncer. It forwards work over just 20 real Postgres connections, so the DB keeps its RAM for caching data.', focus: ['app', 'pgb', 'pri'], flows: [{ from: 'app', to: 'pgb', label: '500 conns' }, { from: 'pgb', to: 'pri', label: '20 conns', color: 'green' }], badges: [{ node: 'pri', text: '20 / 200 used', tone: 'good' }] },
              { title: 'Streaming replication', text: 'Every committed change is shipped as WAL to the replica in another availability zone, which replays it a few milliseconds later.', focus: ['pri', 'rep'], flows: [{ from: 'pri', to: 'rep', label: 'WAL', speed: 1.2 }], badges: [{ node: 'rep', text: 'lag 40 ms', tone: 'info' }] },
              { title: 'Read scaling', text: 'Reports and read-heavy endpoints can be sent to the replica, taking load off the primary. They may see data a few ms old (replica lag).', focus: ['pgb', 'rep'], flows: [{ from: 'pgb', to: 'rep', label: 'SELECT' }, { from: 'pgb', to: 'pri', label: 'INSERT' }] },
              { title: 'Primary dies', text: 'AZ a has a power problem. The primary stops renewing its leader lock and Patroni notices within ~10–30 s. Writes start failing.', down: ['pri'], focus: ['pri', 'pat'], badges: [{ node: 'pat', text: 'leader lock expired', tone: 'warn' }, { node: 'app', text: 'write errors', tone: 'bad' }] },
              { title: 'Promote the replica', text: 'Patroni promotes the replica: it stops replaying, opens for writes and becomes the new leader.', down: ['pri'], focus: ['pat', 'rep'], flows: [{ from: 'pat', to: 'rep', label: 'promote', color: 'green' }], badges: [{ node: 'rep', text: 'leader', tone: 'good' }] },
              { title: 'Traffic follows', text: 'PgBouncer (or a DNS name / K8s Service) now points at the new primary. Apps reconnect and carry on. When AZ a recovers, the old primary rejoins as a replica.', down: ['pri'], focus: ['app', 'pgb', 'rep'], flows: [{ from: 'app', to: 'pgb' }, { from: 'pgb', to: 'rep', label: 'writes', color: 'green' }], badges: [{ node: 'app', text: 'recovered', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'ini', title: 'pgbouncer.ini essentials', code: `
[databases]
orders = host=10.0.1.5 port=5432 dbname=orders

[pgbouncer]
listen_port = 6432
pool_mode = transaction      ; lend a server conn per transaction, not per client
max_client_conn = 2000       ; what apps may open
default_pool_size = 20       ; real connections to Postgres per db/user pair` },
        { type: 'callout', tone: 'warn', text: 'Transaction pooling breaks things that depend on a sticky session: `SET` session variables, advisory locks held across transactions, and (in older PgBouncer versions) named prepared statements. If an ORM suddenly errors with “prepared statement does not exist”, check the pool mode.' },
        { type: 'h', text: 'Backups and point-in-time recovery' },
        { type: 'p', text: 'A **backup** is only real once you have restored it. There are two kinds: a **logical** dump (`pg_dump`, `mysqldump`: SQL text, portable, slow for big DBs) and a **physical** base backup (a copy of the data files, fast). **Point-in-time recovery (PITR)** combines a physical base backup with the archived WAL: restore last night’s copy, then replay the log up to any second you choose, such as one second before someone ran `DELETE` without a `WHERE`.' },
        {
          type: 'iso',
          scene: {
            title: 'Point-in-time restore after a bad DELETE',
            caption: 'Base backup + continuous WAL archive = rewind to any second.',
            zones: [{ id: 's3', x: 3, y: -0.4, w: 2.2, d: 5.4, label: 'S3 bucket', color: 'orange' }],
            nodes: [
              { id: 'pri', kind: 'db', x: 1, y: 2, label: 'Prod primary', color: 'blue', desc: 'The live database. It continuously archives finished WAL segments to object storage.' },
              { id: 'dev', kind: 'user', x: 0, y: 4.6, label: 'Engineer', sub: 'manual fix-up', desc: 'Someone running an ad-hoc query in production. It happens to everyone eventually.' },
              { id: 'base', kind: 'bucket', x: 4, y: 0.6, label: 'Base backups', sub: 'nightly 02:00', desc: 'Full physical copies of the data directory, taken with `pg_basebackup`, pgBackRest, WAL-G or Barman.' },
              { id: 'wal', kind: 'bucket', x: 4, y: 3.6, label: 'WAL archive', sub: 'every 60 s', color: 'orange', desc: 'Every 16 MB WAL segment, uploaded as soon as it is full (or after `archive_timeout`). This is what lets you pick any second.' },
              { id: 'new', kind: 'db', x: 7.2, y: 2, label: 'Restored DB', sub: 'new instance', color: 'green', appear: 3, desc: 'A fresh server built from the backup. You never restore over the broken primary; you build next to it.' },
            ],
            edges: [{ from: 'pri', to: 'base' }, { from: 'pri', to: 'wal' }, { from: 'base', to: 'new' }, { from: 'wal', to: 'new' }, { from: 'dev', to: 'pri', dashed: true }],
            steps: [
              { title: 'Nightly base backup', text: 'At 02:00 a full physical copy of the database files goes to S3. On its own it could only restore you to 02:00.', focus: ['pri', 'base'], flows: [{ from: 'pri', to: 'base', label: 'base backup', speed: 2.4 }] },
              { title: 'Continuous WAL archiving', text: 'All day, each finished WAL segment is uploaded too. Together they describe every change since 02:00.', focus: ['pri', 'wal'], flows: [{ from: 'pri', to: 'wal', label: 'WAL 000..3A' }, { from: 'pri', to: 'wal', label: 'WAL 000..3B' }] },
              { title: '14:32: the bad query', text: 'An engineer runs `DELETE FROM orders` and forgets the `WHERE`. Replicas faithfully replicate the delete too, so replication does not save you.', focus: ['dev', 'pri'], flows: [{ from: 'dev', to: 'pri', label: 'DELETE', color: 'red' }], badges: [{ node: 'pri', text: 'orders: 0 rows', tone: 'bad' }] },
              { title: 'Restore the base backup', text: 'Spin up a new instance and copy in the 02:00 base backup.', focus: ['base', 'new'], flows: [{ from: 'base', to: 'new', label: 'restore 02:00', speed: 2.2 }], badges: [{ node: 'new', text: 'at 02:00', tone: 'info' }] },
              { title: 'Replay WAL to 14:31:59', text: 'Set `recovery_target_time = \'14:31:59\'`. Postgres replays the archived WAL and stops just before the DELETE.', focus: ['wal', 'new'], flows: [{ from: 'wal', to: 'new', label: 'replay WAL' }], badges: [{ node: 'new', text: 'target 14:31:59', tone: 'warn' }] },
              { title: 'Recover the data', text: 'The restored DB has the orders. Copy the missing rows back into production, or switch traffic to the restored instance. Data lost: about one second.', focus: ['new', 'pri'], flows: [{ from: 'new', to: 'pri', label: 'copy rows', color: 'green' }], badges: [{ node: 'new', text: 'RPO ≈ 1 s', tone: 'good' }, { node: 'pri', text: 'orders restored', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'backup and PITR with pgBackRest', code: `
# nightly full + continuous WAL archiving (archive_command calls pgbackrest)
pgbackrest --stanza=orders --type=full backup

# restore to a moment just before the mistake, on a NEW server
pgbackrest --stanza=orders --type=time \\
  --target="2026-03-14 14:31:59+00" --target-action=promote restore` },
        { type: 'callout', tone: 'key', text: 'Two numbers define a backup plan: **RPO** (how much data you can lose, e.g. 1 minute) and **RTO** (how long the restore may take, e.g. 1 hour). Schedule a restore drill monthly and time it, or you don’t know your RTO.' },
      ],
    },
    {
      title: 'NoSQL',
      subtopics: ['MongoDB', 'Redis', 'Cassandra / DynamoDB basics'],
      blocks: [
        { type: 'p', text: '“NoSQL” is a loose label for databases that drop the fixed table schema or SQL joins to get easier horizontal scaling, flexible documents or very low latency. From an operator’s seat each one has a different failure story, so it helps to know the shape of each.' },
        { type: 'p', text: '**MongoDB** stores JSON-like documents. High availability comes from a **replica set**: one primary and usually two secondaries that elect a new primary by majority vote if it dies. For more data than one machine holds, you **shard**: `mongos` routers send each query to the right shard based on a shard key. Operators watch replication lag, the oplog window (how far behind a secondary can fall before it needs a full resync), and pick write concern (`w: "majority"` means a write is safe only after most members have it).' },
        { type: 'p', text: '**Redis** is an in-memory data-structure store used as a cache, session store, rate limiter or lightweight queue. Its operator concerns are **memory** (`maxmemory` and the eviction policy decide what gets thrown away when full), **persistence** (RDB snapshots and/or an AOF log), and **HA** via Sentinel (automatic failover of one primary) or Redis Cluster (data split across 16384 hash slots). Big keys and `KEYS *` in production are classic causes of latency spikes because Redis runs commands on a single thread.' },
        { type: 'p', text: '**Cassandra and DynamoDB** are wide-column, partitioned stores built for huge write volume. Every row has a **partition key**; a hash of it decides which nodes own the row, and each row is copied to N nodes (usually 3). You trade joins and ad-hoc queries for predictable, linear scaling: you design tables around the exact queries you will run. DynamoDB is the fully managed version: you pick on-demand or provisioned capacity, and the main operational trap is a **hot partition** (one key getting most of the traffic).' },
        {
          type: 'table',
          head: ['Store', 'Data model', 'HA mechanism', 'What pages the operator'],
          rows: [
            ['MongoDB', 'Documents (BSON)', 'Replica set election', 'Replication lag, oplog too short, unindexed queries'],
            ['Redis', 'Keys → strings/hashes/sets/streams', 'Sentinel or Cluster', 'Memory full + evictions, big keys, slow commands'],
            ['Cassandra', 'Wide rows by partition key', 'Replication factor 3, no leader', 'Compaction backlog, tombstones, node repair'],
            ['DynamoDB', 'Items by partition (+ sort) key', 'Managed, 3 AZs', 'Throttling, hot partitions, bill'],
          ],
        },
        { type: 'code', lang: 'bash', title: 'quick health checks', code: `
# MongoDB: who is primary, how far behind are secondaries?
mongosh --eval 'rs.status().members.map(m => [m.name, m.stateStr, m.optimeDate])'

# Redis: memory use, evictions and slow commands
redis-cli INFO memory | grep used_memory_human
redis-cli INFO stats  | grep evicted_keys
redis-cli SLOWLOG GET 5

# Cassandra: are all nodes Up/Normal?
nodetool status` },
        { type: 'callout', tone: 'tip', text: 'Treat Redis as a cache unless you have explicitly configured persistence and replication. If losing every key would be an incident, it is a database, and it needs backups and failover like one.' },
      ],
    },
    {
      title: 'Messaging',
      subtopics: ['Kafka (brokers, topics, partitions, consumer groups)', 'RabbitMQ', 'Running Kafka on K8s (Strimzi)'],
      blocks: [
        { type: 'p', text: 'Message systems let one service hand work or events to others without waiting for them. Two families dominate. **Kafka** is a distributed, replicated **log**: messages are appended and kept for days, and any number of readers can replay them. **RabbitMQ** is a classic **message broker**: messages are routed into queues and deleted once a consumer acknowledges them.' },
        { type: 'p', text: '**Kafka vocabulary.** A **broker** is one Kafka server. A **topic** is a named stream (e.g. `orders`). Each topic is split into **partitions**, each an ordered append-only file; partitions are how Kafka scales, because different brokers own different partitions. Each partition has one **leader** broker and follower replicas (replication factor 3 is normal). A **consumer group** is a set of consumers sharing the work: each partition is read by exactly one member of the group, and each group tracks its own **offset** (bookmark) per partition. Two different groups both get every message.' },
        {
          type: 'iso',
          scene: {
            title: 'Kafka on Kubernetes: partitions, groups and a broker failure',
            caption: 'Partitions spread the load; consumer groups share it; Strimzi keeps brokers alive.',
            zones: [
              { id: 'kns', x: 2, y: -0.8, w: 2, d: 7.2, label: 'ns: kafka', color: 'indigo' },
              { id: 'grp', x: 5.2, y: -0.2, w: 2, d: 7.4, label: 'group: billing', color: 'teal' },
            ],
            nodes: [
              { id: 'prod', kind: 'server', x: 0, y: 2.4, label: 'Order service', sub: 'producer', desc: 'Writes order events. The message key (user id) is hashed to choose a partition, so all events for one user stay in order.' },
              { id: 'op', kind: 'k8s', x: -0.4, y: 5.4, label: 'Strimzi', sub: 'operator', desc: 'A Kubernetes operator that turns a `Kafka` custom resource into broker pods, services, certificates and config, and repairs them.' },
              { id: 'b1', kind: 'queue', x: 3, y: 0.2, label: 'Broker 0', sub: 'leads P0', color: 'indigo', desc: 'One Kafka broker pod with its own persistent volume. Leader for partition 0, follower for others.' },
              { id: 'b2', kind: 'queue', x: 3, y: 2.6, label: 'Broker 1', sub: 'leads P1', color: 'indigo', desc: 'Leader for partition 1. Its data lives on a PVC, so a restarted pod keeps its log.' },
              { id: 'b3', kind: 'queue', x: 3, y: 5, label: 'Broker 2', sub: 'leads P2', color: 'indigo', desc: 'Leader for partition 2.' },
              { id: 'c1', kind: 'container', x: 6.2, y: 0.6, label: 'Billing #1', desc: 'A consumer in group `billing`. Reads its assigned partitions and commits offsets.' },
              { id: 'c2', kind: 'container', x: 6.2, y: 3.2, label: 'Billing #2', desc: 'Another member of the same group, sharing the partitions with #1.' },
              { id: 'c3', kind: 'container', x: 6.2, y: 5.8, label: 'Billing #3', appear: 4, desc: 'Added when the group scales out. Kafka rebalances so it gets a partition. More consumers than partitions would leave some idle.' },
              { id: 'an', kind: 'server', x: 9.4, y: 1.6, label: 'Analytics', sub: 'another group', appear: 3, desc: 'A separate consumer group with its own offsets. It reads the same events independently, without affecting billing.' },
            ],
            edges: [
              { from: 'prod', to: 'b1' }, { from: 'prod', to: 'b2' }, { from: 'prod', to: 'b3' },
              { from: 'b1', to: 'c1' }, { from: 'b2', to: 'c2' }, { from: 'b3', to: 'c2' }, { from: 'b3', to: 'c3' },
              { from: 'op', to: 'b3', dashed: true }, { from: 'op', to: 'b2', dashed: true },
            ],
            steps: [
              { title: 'Produce by key', text: 'The producer hashes each message key to pick a partition. Same key, same partition, so per-user order is kept.', focus: ['prod', 'b1', 'b2', 'b3'], flows: [{ from: 'prod', to: 'b1', label: 'key=u1 → P0' }, { from: 'prod', to: 'b2', label: 'key=u7 → P1' }, { from: 'prod', to: 'b3', label: 'key=u9 → P2' }] },
              { title: 'Replicated partitions', text: 'Each partition’s leader copies new records to followers on other brokers. Writes with `acks=all` succeed only once in-sync replicas have them.', focus: ['b1', 'b2', 'b3'], flows: [{ from: 'b1', to: 'b2', label: 'P0 copy' }, { from: 'b2', to: 'b3', label: 'P1 copy' }], badges: [{ node: 'b1', text: 'ISR 3/3', tone: 'good' }] },
              { title: 'A group splits the work', text: 'Group `billing` has two consumers for three partitions: #1 gets P0, #2 gets P1 and P2. Each commits its offset as it goes.', focus: ['b1', 'b2', 'b3', 'c1', 'c2'], flows: [{ from: 'b1', to: 'c1', label: 'P0' }, { from: 'b2', to: 'c2', label: 'P1' }, { from: 'b3', to: 'c2', label: 'P2' }], badges: [{ node: 'c2', text: 'lag 1.2k', tone: 'warn' }] },
              { title: 'Another group, same data', text: 'Analytics reads the whole topic with its own offsets. Kafka keeps messages for the retention period, so readers don’t steal messages from each other.', focus: ['b1', 'b2', 'b3', 'an'], flows: [{ from: 'b1', to: 'an' }, { from: 'b2', to: 'an' }, { from: 'b3', to: 'an' }] },
              { title: 'Scale out and rebalance', text: 'Consumer lag is growing, so a third billing pod starts. The group rebalances and #3 takes P2. Max useful consumers = number of partitions.', focus: ['c1', 'c2', 'c3', 'b3'], flows: [{ from: 'b3', to: 'c3', label: 'P2' }], badges: [{ node: 'c2', text: 'lag 0', tone: 'good' }] },
              { title: 'Broker pod dies', text: 'Broker 1’s node is drained. A follower of P1 on another broker becomes leader within seconds, and Strimzi recreates the pod, which reattaches its volume and catches up.', down: ['b2'], focus: ['op', 'b2', 'b1'], flows: [{ from: 'op', to: 'b2', label: 'recreate pod', color: 'green' }], badges: [{ node: 'b1', text: 'now leads P1', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**RabbitMQ** works differently: producers publish to an **exchange**, and bindings route each message to one or more **queues** (direct by routing key, topic by pattern, fanout to all). Consumers take messages and **ack** them; un-acked messages are redelivered if the consumer dies. It shines for task queues with per-message acknowledgement, priorities, delayed retries and dead-letter queues. Operators watch queue depth, unacked counts, memory/disk alarms, and use **quorum queues** (Raft-replicated) for durability.' },
        {
          type: 'compare',
          items: [
            { title: 'Kafka', points: ['Replicated log, messages kept for days', 'Many independent readers, replay from any offset', 'Scale = more partitions', 'Great for event streams, CDC, analytics pipelines'] },
            { title: 'RabbitMQ', points: ['Broker routes to queues, deletes on ack', 'Flexible routing, priorities, dead-letter queues', 'Scale = more queues / consumers', 'Great for background jobs and RPC-style work'] },
          ],
        },
        { type: 'p', text: '**Running Kafka on K8s (Strimzi).** Kafka is stateful, needs stable network names per broker, rolling restarts one at a time, TLS certificates and careful upgrades. **Strimzi** is the CNCF operator that does all of that: you describe the cluster in YAML and it creates the broker pods, persistent volumes, listeners and users, and even manages topics as K8s resources.' },
        { type: 'code', lang: 'yaml', title: 'a Kafka cluster and topic with Strimzi', code: `
apiVersion: kafka.strimzi.io/v1beta2
kind: Kafka
metadata: { name: events, namespace: kafka }
spec:
  kafka:
    replicas: 3                       # three broker pods
    storage: { type: persistent-claim, size: 100Gi }
    config: { default.replication.factor: 3, min.insync.replicas: 2 }
---
apiVersion: kafka.strimzi.io/v1beta2
kind: KafkaTopic
metadata: { name: orders, labels: { strimzi.io/cluster: events } }
spec: { partitions: 6, replicas: 3 }` },
        { type: 'callout', tone: 'sde', text: 'The number you watch as a service owner is **consumer lag**: how many messages your group has not processed yet. Rising lag means your consumers are too slow or stuck; it is a better alert than CPU.' },
      ],
    },
    {
      title: 'Operating state on K8s',
      subtopics: ['StatefulSets', 'DB operators (CloudNativePG, Percona)', 'Managed vs self-hosted trade-offs'],
      blocks: [
        { type: 'p', text: 'A Deployment treats pods as interchangeable cattle: random names, shared or no storage. Databases need the opposite. A **StatefulSet** gives each pod a **stable name** (`pg-0`, `pg-1`), a **stable DNS entry** through a headless Service, its **own PersistentVolumeClaim** that follows it across restarts, and **ordered** start-up, scaling and rolling updates. That is the minimum; it still knows nothing about replication or backups.' },
        { type: 'code', lang: 'yaml', title: 'the StatefulSet bits that matter', code: `
apiVersion: apps/v1
kind: StatefulSet
metadata: { name: pg }
spec:
  serviceName: pg            # headless Service -> pg-0.pg, pg-1.pg DNS names
  replicas: 2
  volumeClaimTemplates:      # one PVC per pod: data-pg-0, data-pg-1
  - metadata: { name: data }
    spec: { accessModes: [ReadWriteOnce], resources: { requests: { storage: 50Gi } } }` },
        { type: 'p', text: '**DB operators** add the missing brain. An *operator* is a controller that encodes a human DBA’s runbook: create replicas, wire up streaming replication, schedule backups to S3, run failover, perform rolling minor upgrades. **CloudNativePG** is the popular Postgres operator; **Percona** ships operators for MySQL (XtraDB Cluster), MongoDB and Postgres. You write one small custom resource and the operator manages pods, PVCs, Services and Secrets for you.' },
        {
          type: 'iso',
          scene: {
            title: 'CloudNativePG heals a failed primary',
            caption: 'Stable names and per-pod volumes, plus an operator that knows how Postgres fails over.',
            zones: [
              { id: 'na', x: 2, y: -0.4, w: 4.6, d: 2, label: 'node-a', color: 'slate' },
              { id: 'nb', x: 2, y: 2.4, w: 4.6, d: 2, label: 'node-b', color: 'slate' },
            ],
            nodes: [
              { id: 'yaml', kind: 'doc', x: 0, y: 0, label: 'Cluster YAML', sub: 'instances: 2', desc: 'A ~15-line `Cluster` custom resource: how many instances, storage size, backup bucket.' },
              { id: 'op', kind: 'k8s', x: 0, y: 2.8, label: 'CNPG operator', desc: 'Watches `Cluster` objects and reconciles real pods, PVCs, Services and backups to match.' },
              { id: 'pg0', kind: 'db', x: 3, y: 0.6, label: 'pg-1', sub: 'primary', color: 'blue', desc: 'The first instance, elected primary. Stable name and its own volume.' },
              { id: 'pg1', kind: 'db', x: 3, y: 3.4, label: 'pg-2', sub: 'replica', color: 'green', desc: 'Streaming replica on a different node, so one node failure can’t take both.' },
              { id: 'v0', kind: 'disk', x: 5.6, y: 0.6, label: 'PVC pg-1', desc: 'PersistentVolumeClaim bound to a cloud disk. Survives pod restarts.' },
              { id: 'v1', kind: 'disk', x: 5.6, y: 3.4, label: 'PVC pg-2', desc: 'The replica’s own disk.' },
              { id: 'svc', kind: 'lb', x: 8.4, y: 2, label: 'pg-rw Service', sub: 'always → primary', desc: 'The Service apps use for writes. The operator updates its selector so it always points at the current primary.' },
              { id: 's3', kind: 'bucket', x: 3, y: 6.2, label: 'S3 backups', appear: 2, desc: 'Base backups and WAL archive, configured in the same Cluster YAML.' },
            ],
            edges: [
              { from: 'yaml', to: 'op' }, { from: 'op', to: 'pg0' }, { from: 'op', to: 'pg1' }, { from: 'pg0', to: 'v0' }, { from: 'pg1', to: 'v1' },
              { from: 'svc', to: 'pg0', dashed: true }, { from: 'svc', to: 'pg1', dashed: true }, { from: 'pg1', to: 's3', dashed: true },
            ],
            steps: [
              { title: 'Declare what you want', text: 'You `kubectl apply` a small Cluster resource. The operator reads it and plans the pods, volumes and services.', focus: ['yaml', 'op'], flows: [{ from: 'yaml', to: 'op', label: 'apply' }] },
              { title: 'Pods with their own disks', text: 'The operator creates pg-1 and pg-2 on different nodes, each with its own PVC, and points `pg-rw` at the primary.', focus: ['op', 'pg0', 'pg1', 'v0', 'v1', 'svc'], flows: [{ from: 'op', to: 'pg0', label: 'create' }, { from: 'op', to: 'pg1', label: 'create' }, { from: 'svc', to: 'pg0', label: 'writes' }], badges: [{ node: 'pg0', text: 'primary', tone: 'good' }] },
              { title: 'Replication and backups', text: 'pg-2 streams WAL from pg-1, and WAL plus nightly base backups go to S3 automatically.', focus: ['pg0', 'pg1', 's3'], flows: [{ from: 'pg0', to: 'pg1', label: 'WAL' }, { from: 'pg1', to: 's3', label: 'backup' }] },
              { title: 'node-a fails', text: 'The node running the primary goes away. Writes to `pg-rw` fail.', down: ['pg0'], focus: ['pg0', 'op'], badges: [{ node: 'op', text: 'primary unhealthy', tone: 'warn' }] },
              { title: 'Promote and repoint', text: 'The operator promotes pg-2 and switches the `pg-rw` Service to it. Apps reconnect to the same DNS name.', down: ['pg0'], focus: ['op', 'pg1', 'svc'], flows: [{ from: 'op', to: 'pg1', label: 'promote', color: 'green' }, { from: 'svc', to: 'pg1', label: 'writes', color: 'green' }], badges: [{ node: 'pg1', text: 'primary', tone: 'good' }] },
              { title: 'Heal', text: 'When pg-1 comes back with its volume, the operator rewinds it and it rejoins as a replica. Two instances again, no human paged at 3 a.m.', focus: ['pg0', 'pg1', 'v0'], flows: [{ from: 'pg1', to: 'pg0', label: 'WAL' }], badges: [{ node: 'pg0', text: 'replica', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Managed vs self-hosted.** A managed service (RDS, Cloud SQL, Aurora, MSK, ElastiCache, Atlas) handles patching, backups, failover and hardware for a premium (often 1.5–3× the raw compute). Self-hosting on VMs or K8s gives control, portability and lower unit cost at scale, but someone must own upgrades, tuning, restores and 3 a.m. pages.' },
        {
          type: 'compare',
          items: [
            { title: 'Managed (RDS, MSK, Atlas)', points: ['Backups, PITR, Multi-AZ failover are checkboxes', 'Little control over versions, extensions, kernel', 'Higher price per GB / per core', 'Default choice for most teams'] },
            { title: 'Self-hosted (VMs or K8s operator)', points: ['Full control: extensions, tuning, any version', 'Same tooling on any cloud or on-prem', 'You own upgrades, restores and on-call', 'Worth it with DB expertise or very large scale'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'Whichever you pick, the questions are the same: where are the backups, when did we last restore one, what happens when the primary dies, and who gets paged?' },
      ],
    },
  ],
  sde: [
    'Size your app’s connection pool with the whole fleet in mind: pods × pool size must stay well under `max_connections`; ask for PgBouncer before raising the limit.',
    'Before running a manual `UPDATE`/`DELETE` in production, wrap it in a transaction, check the row count, and know the PITR procedure and RPO in case it goes wrong.',
    'Use `pg_stat_activity` and the slow-query log to debug “the DB is slow” tickets yourself, then bring the offending query to the DBA/SRE conversation.',
    'Design Kafka topics with ops in mind: pick a message key that preserves the ordering you need, choose enough partitions for future consumers, and alert on consumer lag.',
    'In design docs, write down the data store’s HA mode (async vs sync replica), backup schedule, RPO/RTO and whether reads may hit a lagging replica.',
    'Pick RabbitMQ for task queues with per-message acks and retries, Kafka for event streams many teams replay; don’t build a queue on a database table without good reason.',
    'Default to managed databases unless your team has a clear reason and the skills to run an operator; that choice is often yours as a service owner.',
  ],
  project: 'Run Postgres with automated backups, a read replica and a tested restore.',
  tools: 'PostgreSQL, Redis, Kafka, Strimzi',
};

export default chapter;
