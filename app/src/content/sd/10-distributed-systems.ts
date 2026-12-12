import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'distributed-systems',
  track: 'sd',
  order: 10,
  title: 'Distributed systems theory',
  why: "The 'why' behind every big system's behaviour.",
  level: 'Advanced',
  duration: '3–4 weeks',
  tldr:
    'Once data lives on more than one machine, three things are always true: the network can drop or delay messages, machines crash or pause at any moment, and no two clocks agree. Every database, queue and coordination service you use is a set of trade-offs against those facts. This chapter gives you the vocabulary (CAP, consistency models, quorums, consensus, fencing, vector clocks) to predict how a system will behave **when things go wrong**, which is when it matters.',
  analogy:
    'Imagine a team that can only communicate by post. Letters can be lost or arrive late, people go on holiday without warning, and everyone’s watch is a little off. Getting that team to agree on one shared to-do list, in the right order, without two people doing the same task, is distributed systems.',
  topics: [
    {
      title: 'Theorems & limits',
      subtopics: ["CAP theorem (and why it's misunderstood)", 'PACELC', 'Fallacies of distributed computing', 'Two generals problem', 'Byzantine faults (basics)'],
      blocks: [
        { type: 'p', text: 'The **CAP theorem** says that when a **network partition** (P) happens, meaning some nodes cannot talk to others, a replicated system must choose between **consistency** (C: every read sees the latest write) and **availability** (A: every request gets a non-error answer). It is often misquoted as “pick two of three”. In reality partitions are not optional: networks *will* split. So the real question is only: **during a partition, do you refuse requests (CP) or serve possibly stale data (AP)?** When the network is healthy you can have both.' },
        {
          type: 'iso',
          scene: {
            title: 'CAP: what happens during a network partition',
            caption: 'Same cluster, same partition, two different choices. CP returns an error; AP returns an old value.',
            zones: [
              { id: 'zA', x: -0.9, y: -0.6, w: 5.0, d: 2.0, label: 'Region A', color: 'blue' },
              { id: 'zB', x: -0.9, y: 3.8, w: 5.0, d: 2.0, label: 'Region B', color: 'teal' },
            ],
            nodes: [
              { id: 'cA', kind: 'user', x: 0, y: 0.4, label: 'Client A', desc: 'A user near Region A. Writes go to the replica in Region A.' },
              { id: 'cB', kind: 'user', x: 0, y: 4.8, label: 'Client B', desc: 'A user near Region B. Reads from the replica in Region B.' },
              { id: 'rA', kind: 'db', x: 3, y: 0.4, label: 'Replica A', color: 'blue', desc: 'One copy of the data. Replicates every write to Replica B over the inter-region link.' },
              { id: 'rB', kind: 'db', x: 3, y: 4.8, label: 'Replica B', color: 'teal', desc: 'Another copy of the same data, in a different region.' },
              { id: 'cut', kind: 'firewall', x: 3, y: 2.6, label: 'Partition', sub: 'link down', color: 'red', appear: 1, vanish: 5, desc: 'A fibre cut, a misconfigured route or a dead switch. Both regions are up, but they cannot reach each other.' },
            ],
            edges: [{ from: 'cA', to: 'rA' }, { from: 'cB', to: 'rB' }, { from: 'rA', to: 'rB', dashed: true }],
            steps: [
              { title: 'Healthy network', text: 'Client A writes `x = 1`. Replica A copies it to Replica B. Client B reads `x = 1`. Consistent **and** available.', flows: [{ from: 'cA', to: 'rA', label: 'x = 1' }, { from: 'rA', to: 'rB', label: 'replicate' }, { from: 'rB', to: 'cB', label: 'x = 1' }], badges: [{ node: 'rA', text: 'x=1', tone: 'good' }, { node: 'rB', text: 'x=1', tone: 'good' }] },
              { title: 'The link breaks', text: 'A partition splits the regions. Each side is healthy but cannot see the other.', focus: ['rA', 'rB', 'cut'], badges: [{ node: 'cut', text: 'PARTITION', tone: 'bad' }] },
              { title: 'A write on one side', text: 'Client A writes `x = 2`. Replica A accepts it but cannot replicate it. Replica B still has `x = 1`.', focus: ['cA', 'rA', 'cut'], flows: [{ from: 'cA', to: 'rA', label: 'x = 2' }], badges: [{ node: 'rA', text: 'x=2', tone: 'info' }, { node: 'rB', text: 'x=1', tone: 'warn' }] },
              { title: 'CP choice: refuse', text: 'Client B reads. A **CP** system (etcd, ZooKeeper, Spanner, a single-leader DB with sync replication) knows Replica B might be stale and returns an **error or timeout**. Correct, but unavailable for Client B.', focus: ['cB', 'rB'], flows: [{ from: 'rB', to: 'cB', label: '503', color: 'red' }], badges: [{ node: 'rB', text: 'CP: refuse', tone: 'bad' }] },
              { title: 'AP choice: answer anyway', text: 'An **AP** system (Cassandra, DynamoDB default reads, DNS) answers with what it has: `x = 1`. Available, but **stale**. Good for a like count, bad for a bank balance.', focus: ['cB', 'rB'], flows: [{ from: 'rB', to: 'cB', label: 'x = 1 (stale)', color: 'orange' }], badges: [{ node: 'rB', text: 'AP: stale', tone: 'warn' }] },
              { title: 'Partition heals', text: 'The link is back. The replicas exchange missed writes (and an AP system resolves any conflicts) until both have `x = 2`.', focus: ['rA', 'rB'], flows: [{ from: 'rA', to: 'rB', label: 'catch up', color: 'green' }], badges: [{ node: 'rB', text: 'x=2', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**PACELC** fills the gap CAP leaves: **if P**artition, choose **A** or **C**; **E**lse (normal operation), choose **L**atency or **C**onsistency. Even with a perfect network, waiting for a replica in another region to confirm a write costs tens of milliseconds. DynamoDB and Cassandra are PA/EL (fast, eventually consistent by default); Spanner and etcd are PC/EC (always consistent, pay in latency).' },
        { type: 'p', text: 'The **fallacies of distributed computing** are eight assumptions every engineer makes at first and that are all false: *the network is reliable; latency is zero; bandwidth is infinite; the network is secure; topology doesn’t change; there is one administrator; transport cost is zero; the network is homogeneous.* Most production incidents in microservices are one of these in disguise: a missing timeout (latency is zero), no retry (network is reliable), or a 10 MB JSON response (bandwidth is infinite).' },
        { type: 'p', text: 'The **two generals problem** shows why agreement over an unreliable channel is impossible to guarantee. Two armies must attack at the same time; their only messengers can be captured. General A sends “attack at dawn”. Did it arrive? B sends back an ack. Did *that* arrive? A would need to ack the ack, forever. No finite number of messages gives both sides certainty. This is exactly why TCP handshakes, ACKs and timeouts can never give *certain* knowledge, and why we use retries + idempotency instead.' },
        { type: 'p', text: '**Byzantine faults** are failures where a node does not just crash but behaves arbitrarily or maliciously: sends wrong data, lies, says different things to different peers. Tolerating `f` Byzantine nodes needs `3f + 1` nodes (vs `2f + 1` for crash faults) and much more complex protocols (PBFT, blockchain consensus). Inside one company’s data centre we usually assume nodes are honest and only crash, which is why Raft and Paxos are “crash fault tolerant” only.' },
        { type: 'callout', tone: 'key', text: 'CAP is not “pick two”. It is: **during a partition, error or stale?** PACELC adds: **the rest of the time, slow or stale?**' },
      ],
    },
    {
      title: 'Consistency models',
      subtopics: ['Strong / linearizability', 'Sequential', 'Causal', "Eventual (and why it's often preferred)", 'Read-your-writes', 'Monotonic reads', 'Eventual consistency patterns'],
      blocks: [
        { type: 'p', text: 'A **consistency model** is a contract: “if you write and read like this, you are guaranteed to see that”. Stronger models are easier to program against but need more coordination, so they are slower and less available. From strongest to weakest:' },
        {
          type: 'table',
          head: ['Model', 'Promise', 'Example system'],
          rows: [
            ['Linearizable (strong)', 'Behaves like one single copy. Once a write completes, every later read, from anyone, sees it', 'etcd, ZooKeeper writes, Spanner, a single Postgres primary'],
            ['Sequential', 'Everyone sees all operations in the **same** order, and each client’s own ops in program order; that order may lag real time', 'Some replicated logs; ZooKeeper reads from followers'],
            ['Causal', 'If A could have influenced B (reply after a post), everyone sees A before B. Unrelated writes may appear in any order', 'MongoDB causal sessions, COPS'],
            ['Eventual', 'If writes stop, all replicas eventually agree. No promise about what you read in the meantime', 'DNS, Cassandra (ONE), S3 listings historically'],
          ],
        },
        { type: 'p', text: '**Why eventual is often preferred**: it needs no coordination on the write path, so writes are fast, every replica can serve traffic, and the system stays up during partitions. For most data (likes, view counts, product catalogue, social feeds) seeing something a second late is harmless. You then add a few **session guarantees** on top where users would notice:' },
        {
          type: 'list',
          items: [
            '**Read-your-writes**: after *you* change something, *you* always see the change (others may not yet). Otherwise users think their edit was lost.',
            '**Monotonic reads**: once you have seen a value, you never see an older one later. Otherwise a comment appears, disappears on refresh, then reappears.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'Replica lag breaks read-your-writes and monotonic reads',
            caption: 'Asynchronous replicas are behind by different amounts. Routing rules hide this from users.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2.6, label: 'Ann', desc: 'A user editing her profile name and reading comments.' },
              { id: 'app', kind: 'server', x: 2.6, y: 2.6, label: 'App', sub: 'read router', desc: 'Sends writes to the primary and spreads reads over replicas, unless a consistency rule says otherwise.' },
              { id: 'p', kind: 'db', x: 5.4, y: 0.2, label: 'Primary', sub: 'all writes', color: 'blue', desc: 'The only node that accepts writes. Always up to date.' },
              { id: 'r1', kind: 'db', x: 5.4, y: 2.6, label: 'Replica 1', sub: 'lag 0.1 s', color: 'teal', desc: 'Asynchronous follower. Usually only milliseconds behind.' },
              { id: 'r2', kind: 'db', x: 5.4, y: 5, label: 'Replica 2', sub: 'lag 5 s', color: 'teal', desc: 'Another follower that is currently 5 seconds behind (busy disk, long query, cross-region).' },
            ],
            edges: [{ from: 'u', to: 'app' }, { from: 'app', to: 'p' }, { from: 'app', to: 'r1' }, { from: 'app', to: 'r2' }, { from: 'p', to: 'r1', dashed: true }, { from: 'p', to: 'r2', dashed: true }],
            steps: [
              { title: 'A write', text: 'Ann renames herself to “Ann B.”. The write goes to the primary and replicates asynchronously: Replica 1 gets it almost at once, Replica 2 in 5 s.', focus: ['u', 'app', 'p'], flows: [{ from: 'u', to: 'app', label: 'rename' }, { from: 'app', to: 'p', label: 'UPDATE' }, { from: 'p', to: 'r1', label: 'replicate' }] },
              { title: 'Read-your-writes broken', text: 'The page reloads and the read lands on Replica 2. Ann sees her **old** name and thinks the save failed, so she edits again.', focus: ['u', 'app', 'r2'], flows: [{ from: 'app', to: 'r2', label: 'SELECT' }, { from: 'r2', to: 'u', label: '“Ann”', color: 'red' }], badges: [{ node: 'r2', text: 'old name', tone: 'bad' }] },
              { title: 'Fix: read your own writes from fresh data', text: 'After a user writes, route **that user’s** reads to the primary for a few seconds, or remember the write’s log position (LSN) and only use replicas that have reached it.', focus: ['app', 'p'], flows: [{ from: 'app', to: 'p', label: 'read (just wrote)' }], badges: [{ node: 'p', text: '“Ann B.”', tone: 'good' }] },
              { title: 'Monotonic reads broken', text: 'A new comment exists. Refresh 1 hits Replica 1 and shows it; refresh 2 hits Replica 2 and it **vanishes**. Time appears to run backwards.', focus: ['app', 'r1', 'r2'], flows: [{ from: 'app', to: 'r1', label: 'refresh 1' }, { from: 'app', to: 'r2', label: 'refresh 2', color: 'orange' }], badges: [{ node: 'r1', text: '3 comments', tone: 'info' }, { node: 'r2', text: '2 comments', tone: 'warn' }] },
              { title: 'Fix: sticky replica', text: 'Pin each user to one replica (`hash(user_id) % replicas`). Ann may be slightly behind, but never goes backwards.', focus: ['u', 'app', 'r1'], flows: [{ from: 'app', to: 'r1', label: 'always r1' }], badges: [{ node: 'r1', text: 'sticky', tone: 'good' }] },
              { title: 'Linearizable = no tricks needed', text: 'Reading everything from the primary (or a consensus leader) is linearizable: always the latest. The price is that the primary carries all reads and every read pays its latency.', focus: ['app', 'p'], flows: [{ from: 'app', to: 'p', label: 'all reads' }], badges: [{ node: 'p', text: 'hot', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Eventual consistency patterns** are the toolkit for living with eventual consistency safely: **last-write-wins** (simple, may drop concurrent writes), **version vectors / siblings** returned to the app to merge, **CRDTs** that merge automatically, **idempotent and commutative operations** (`add to set`, not `toggle`), **read-repair** and **anti-entropy** to converge replicas, and in the UI, **optimistic updates** that show the user’s change immediately while the backend catches up.' },
        { type: 'callout', tone: 'sde', text: 'When a bug report says “I saved it but it didn’t show up” or “it disappeared on refresh”, think replica lag first. Ask which replica served the read and whether the client has read-your-writes or sticky routing.' },
      ],
    },
    {
      title: 'Consensus',
      subtopics: ['Why consensus is needed', 'Paxos & Multi-Paxos', 'Raft', 'Leader election', 'Consistent reads after leader election', 'ZooKeeper / etcd'],
      blocks: [
        { type: 'p', text: '**Consensus** is getting several machines to agree on one value (or one ordered log of values) even if some crash and messages are delayed. It is needed whenever exactly one answer must win: who is the leader, who holds a lock, what the next entry in a replicated log is, which config version is current. Without it you get **split brain**: two nodes both believing they are in charge. Consensus algorithms work by **majority vote** (a *quorum*): with 5 nodes, any decision needs 3. Two majorities always overlap in at least one node, so two conflicting decisions can never both win. A 5-node cluster survives 2 failures; a 3-node cluster survives 1.' },
        { type: 'p', text: '**Paxos** (Lamport, 1989) was the first proven algorithm: *proposers* send numbered proposals, *acceptors* promise to ignore lower numbers, and a value is chosen once a majority accepts it. Basic Paxos agrees on **one** value; **Multi-Paxos** runs it repeatedly for a log and elects a stable leader to skip the first phase. Paxos is correct but famously hard to understand and implement. **Raft** (2014) was designed to be understandable and is what most modern systems use (etcd, Consul, CockroachDB, Kafka KRaft).' },
        {
          type: 'iso',
          scene: {
            title: 'Raft: log replication, leader crash, new election',
            caption: 'Everything goes through the leader. A write is committed once a majority stores it, so any future leader is guaranteed to have it.',
            nodes: [
              { id: 'cl', kind: 'server', x: -0.4, y: 2.6, label: 'Client', desc: 'An application writing to the cluster, e.g. a Kubernetes API server writing to etcd.' },
              { id: 'n1', kind: 'server', x: 2.6, y: 2.6, label: 'Node 1', sub: 'leader · term 3', color: 'indigo', desc: 'The current leader. Accepts writes, appends them to its log and sends them to followers with AppendEntries messages, which double as heartbeats.' },
              { id: 'n2', kind: 'server', x: 5.4, y: -0.4, label: 'Node 2', sub: 'follower', color: 'slate', desc: 'Stores log entries from the leader. If it hears nothing for an election timeout, it starts an election.' },
              { id: 'n3', kind: 'server', x: 6.4, y: 2.4, label: 'Node 3', sub: 'follower', color: 'slate', desc: 'Follower. Its election timeout happens to be the shortest, so it will become the next candidate.' },
              { id: 'n4', kind: 'server', x: 4.4, y: 6, label: 'Node 4', sub: 'follower', color: 'slate', desc: 'Follower that will crash. A 5-node cluster tolerates 2 failures.' },
              { id: 'n5', kind: 'server', x: 1.8, y: 6.4, label: 'Node 5', sub: 'follower', color: 'slate', desc: 'Follower.' },
            ],
            edges: [{ from: 'cl', to: 'n1' }, { from: 'n1', to: 'n2', dashed: true }, { from: 'n1', to: 'n3', dashed: true }, { from: 'n1', to: 'n4', dashed: true }, { from: 'n1', to: 'n5', dashed: true }],
            steps: [
              { title: 'Steady state', text: 'Node 1 is leader for **term 3**. It sends heartbeats (empty AppendEntries) every ~50 ms so followers know it is alive.', focus: ['n1', 'n2', 'n3', 'n4', 'n5'], flows: [{ from: 'n1', to: 'n2', label: '♥' }, { from: 'n1', to: 'n3', label: '♥' }, { from: 'n1', to: 'n4', label: '♥' }, { from: 'n1', to: 'n5', label: '♥' }], badges: [{ node: 'n1', text: 'leader t3', tone: 'info' }] },
              { title: 'Replicate a write', text: 'Client sends `SET x=5`. The leader appends it at log index 7 and sends it to all followers. Node 4 has crashed, but that is fine.', focus: ['cl', 'n1', 'n2', 'n3', 'n5'], down: ['n4'], flows: [{ from: 'cl', to: 'n1', label: 'SET x=5' }, { from: 'n1', to: 'n2', label: '#7' }, { from: 'n1', to: 'n3', label: '#7' }, { from: 'n1', to: 'n5', label: '#7' }] },
              { title: 'Majority → committed', text: 'Node 2 and Node 3 confirm. With the leader that is **3 of 5**, a majority, so entry 7 is **committed**: applied to the state machine and acknowledged to the client.', focus: ['cl', 'n1', 'n2', 'n3'], down: ['n4'], flows: [{ from: 'n2', to: 'n1', label: 'ok' }, { from: 'n3', to: 'n1', label: 'ok' }, { from: 'n1', to: 'cl', label: 'OK', color: 'green' }], badges: [{ node: 'n1', text: '#7 committed', tone: 'good' }] },
              { title: 'Leader crashes', text: 'Node 1 dies. Followers stop getting heartbeats. Each has a **randomised** election timeout (150–300 ms) so they don’t all start elections at once. Node 3’s fires first.', down: ['n1', 'n4'], focus: ['n2', 'n3', 'n5'], badges: [{ node: 'n3', text: 'timeout!', tone: 'warn' }] },
              { title: 'Election', text: 'Node 3 increments to **term 4**, votes for itself and asks the others. A node grants its vote only if the candidate’s log is at least as up to date as its own, so a node missing committed entries can never win.', down: ['n1', 'n4'], focus: ['n2', 'n3', 'n5'], flows: [{ from: 'n3', to: 'n2', label: 'RequestVote t4' }, { from: 'n3', to: 'n5', label: 'RequestVote t4' }, { from: 'n2', to: 'n3', label: 'yes', color: 'green' }, { from: 'n5', to: 'n3', label: 'yes', color: 'green' }], badges: [{ node: 'n3', text: 'leader t4', tone: 'good' }] },
              { title: 'Consistent reads after election', text: 'Node 3 has entry 7 (it was in the majority). Before serving reads it commits a no-op in term 4 and confirms with a majority that it is still leader (**ReadIndex**), so it never serves stale data.', down: ['n1', 'n4'], focus: ['cl', 'n3', 'n2', 'n5'], flows: [{ from: 'cl', to: 'n3', label: 'GET x' }, { from: 'n3', to: 'cl', label: 'x=5', color: 'green' }], badges: [{ node: 'n3', text: 'has #7', tone: 'good' }] },
              { title: 'Old leader returns', text: 'Node 1 restarts, sees term 4 > its term 3, and immediately steps down to follower. Any uncommitted entries it had are overwritten from the new leader’s log.', down: ['n4'], focus: ['n1', 'n3'], flows: [{ from: 'n3', to: 'n1', label: 'AppendEntries t4' }], badges: [{ node: 'n1', text: 'follower t4', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Leader election** shows up beyond Raft: Kafka controller, Kubernetes controller-manager, a cron job that must run on exactly one pod. You rarely implement it yourself; you ask a consensus service for a **lease** (a lock with an expiry) and renew it. The subtle part is **consistent reads after leader election**: a deposed leader that does not know it was replaced could still answer reads with stale data. Raft fixes this with ReadIndex or leader leases; your application must handle it with fencing tokens (see Failure detection).' },
        { type: 'p', text: '**ZooKeeper** and **etcd** are consensus-as-a-service: small, strongly consistent key-value stores (ZooKeeper uses ZAB, a Paxos cousin; etcd uses Raft). You do not store business data there. You store **coordination** data: config, service membership, leader election, locks. Kubernetes keeps its entire cluster state in etcd. Both offer **watches** (be notified when a key changes) and **ephemeral keys / leases** (disappear when the client’s session dies), which is the building block for “if the leader dies, someone else takes over”.' },
        { type: 'code', lang: 'bash', title: 'leader election with etcd in two commands', code: `
# Each replica of my-job runs this. Only one wins; the others block until it dies.
etcdctl elect my-job "$(hostname)"      # holds a lease, auto-released if the process dies

# See who the leader is
etcdctl elect --listen my-job` },
        { type: 'callout', tone: 'tip', text: 'Always run consensus clusters with an **odd** number of nodes (3 or 5). 4 nodes tolerate the same single failure as 3 but need one more vote per decision.' },
      ],
    },
    {
      title: 'Distributed transactions',
      subtopics: ['Two-phase commit (2PC)', 'Three-phase commit', 'Saga pattern', 'Compensating transactions'],
      blocks: [
        { type: 'p', text: 'A local database transaction is all-or-nothing. When one business action changes data in **several** databases or services, nothing gives you that for free. **Two-phase commit (2PC)** is the classic answer: a **coordinator** first asks every participant “can you commit?” (*prepare*), and only if all say yes, tells everyone to commit. It is atomic, but it has one infamous weakness: if the coordinator dies at the wrong moment, participants are stuck holding locks.' },
        {
          type: 'iso',
          scene: {
            title: 'Two-phase commit and why it blocks',
            caption: 'After voting YES a participant gives up the right to decide. If the coordinator vanishes, it must wait.',
            nodes: [
              { id: 'app', kind: 'server', x: -0.4, y: 2.6, label: 'App', desc: 'Wants to move money and stock in one atomic step.' },
              { id: 'co', kind: 'k8s', x: 2.6, y: 2.6, label: 'Coordinator', sub: 'transaction mgr', color: 'indigo', desc: 'Drives the protocol and logs its decision durably before announcing it.' },
              { id: 'p1', kind: 'db', x: 5.6, y: 0.2, label: 'Orders DB', color: 'blue', desc: 'Participant. On PREPARE it writes the change to its log, locks the rows and votes.' },
              { id: 'p2', kind: 'db', x: 5.6, y: 2.6, label: 'Payments DB', color: 'blue', desc: 'Participant. Same job: prepare, lock, vote.' },
              { id: 'p3', kind: 'db', x: 5.6, y: 5, label: 'Inventory DB', color: 'blue', desc: 'Participant. Same job: prepare, lock, vote.' },
            ],
            edges: [{ from: 'app', to: 'co' }, { from: 'co', to: 'p1' }, { from: 'co', to: 'p2' }, { from: 'co', to: 'p3' }],
            steps: [
              { title: 'Phase 1: prepare', text: 'The coordinator asks each participant to PREPARE. Each one does the work, writes it to its log, **locks** the rows, and promises it can commit.', focus: ['co', 'p1', 'p2', 'p3'], flows: [{ from: 'co', to: 'p1', label: 'PREPARE' }, { from: 'co', to: 'p2', label: 'PREPARE' }, { from: 'co', to: 'p3', label: 'PREPARE' }] },
              { title: 'Votes', text: 'All three vote YES. If any voted NO (constraint failed, timeout), the coordinator would tell everyone to ABORT.', focus: ['co', 'p1', 'p2', 'p3'], flows: [{ from: 'p1', to: 'co', label: 'YES', color: 'green' }, { from: 'p2', to: 'co', label: 'YES', color: 'green' }, { from: 'p3', to: 'co', label: 'YES', color: 'green' }], badges: [{ node: 'p2', text: 'rows locked', tone: 'warn' }] },
              { title: 'Phase 2: commit', text: 'The coordinator writes COMMIT to its own log (the point of no return), then tells everyone. Participants commit and release locks.', focus: ['co', 'p1', 'p2', 'p3'], flows: [{ from: 'co', to: 'p1', label: 'COMMIT', color: 'green' }, { from: 'co', to: 'p2', label: 'COMMIT', color: 'green' }, { from: 'co', to: 'p3', label: 'COMMIT', color: 'green' }], badges: [{ node: 'co', text: 'committed', tone: 'good' }] },
              { title: 'Next transaction: coordinator dies', text: 'A new transaction: everyone votes YES, and then the coordinator crashes **before** sending the decision.', down: ['co'], focus: ['co', 'p1', 'p2', 'p3'], badges: [{ node: 'p1', text: 'voted YES', tone: 'info' }, { node: 'p3', text: 'voted YES', tone: 'info' }] },
              { title: 'Blocked', text: 'Participants cannot commit (maybe someone else voted NO) and cannot abort (maybe the coordinator already decided COMMIT). They hold their locks and wait. Other queries touching those rows queue up behind them.', down: ['co'], focus: ['p1', 'p2', 'p3'], badges: [{ node: 'p1', text: 'locked · waiting', tone: 'bad' }, { node: 'p2', text: 'locked · waiting', tone: 'bad' }, { node: 'p3', text: 'locked · waiting', tone: 'bad' }] },
              { title: 'Recovery', text: 'When the coordinator restarts it reads its log and resends the decision. Production systems run the coordinator itself on a consensus group (Spanner) so a replacement can take over immediately.', focus: ['co', 'p1', 'p2', 'p3'], flows: [{ from: 'co', to: 'p1', label: 'decision' }, { from: 'co', to: 'p2', label: 'decision' }, { from: 'co', to: 'p3', label: 'decision' }], badges: [{ node: 'co', text: 'log replayed', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Three-phase commit (3PC)** adds a *pre-commit* phase between voting and committing so that participants can safely decide on their own after a timeout. It removes blocking **only if** the network never partitions and delays are bounded, which real networks don’t guarantee, so 3PC is almost never used in practice. Modern systems either run 2PC with a highly available coordinator (Spanner, CockroachDB) or avoid distributed transactions entirely with sagas.' },
        { type: 'p', text: 'A **saga** breaks one big transaction into a sequence of **local** transactions, one per service, each committed immediately. If step *k* fails, the saga runs **compensating transactions** for steps *k−1 … 1* in reverse: semantic “undo” operations like *refund payment* or *release reservation*. There are no long-held locks, so it scales and survives outages, but it is **not isolated**: other users can briefly see the intermediate state (a charge that is later refunded).' },
        {
          type: 'iso',
          scene: {
            title: 'A trip-booking saga with compensation',
            caption: 'Each step commits locally. On failure, completed steps are undone in reverse order.',
            nodes: [
              { id: 'sg', kind: 'agent', x: 0, y: 2.6, label: 'Saga', sub: 'book trip #9', color: 'indigo', desc: 'The orchestrator (or the chain of event handlers in choreography). Persists which steps are done so it can compensate after a crash.' },
              { id: 'fl', kind: 'server', x: 3.4, y: 0.2, label: 'Flights', color: 'green', desc: 'T1: book seat. C1: cancel booking.' },
              { id: 'ht', kind: 'server', x: 3.4, y: 2.6, label: 'Hotels', color: 'green', desc: 'T2: reserve room. C2: release room.' },
              { id: 'car', kind: 'server', x: 3.4, y: 5, label: 'Car rental', color: 'green', desc: 'T3: rent car. Fails in this story: no cars left.' },
            ],
            edges: [{ from: 'sg', to: 'fl' }, { from: 'sg', to: 'ht' }, { from: 'sg', to: 'car' }],
            steps: [
              { title: 'T1: book flight', text: 'The flight service commits a local transaction. The seat is now really booked.', focus: ['sg', 'fl'], flows: [{ from: 'sg', to: 'fl', label: 'T1 book' }], badges: [{ node: 'fl', text: 'booked', tone: 'good' }] },
              { title: 'T2: reserve hotel', text: 'The hotel service commits its own local transaction. No locks are held across services.', focus: ['sg', 'ht'], flows: [{ from: 'sg', to: 'ht', label: 'T2 reserve' }], badges: [{ node: 'ht', text: 'reserved', tone: 'good' }] },
              { title: 'T3 fails', text: 'The car service has no cars. Its local transaction rolls back. The saga must now undo T2 and T1.', focus: ['sg', 'car'], flows: [{ from: 'car', to: 'sg', label: 'NO CARS', color: 'red' }], badges: [{ node: 'car', text: 'failed', tone: 'bad' }] },
              { title: 'C2: release room', text: 'Compensations run in **reverse** order. The hotel releases the room. Compensations must be idempotent and retried until they succeed.', focus: ['sg', 'ht'], flows: [{ from: 'sg', to: 'ht', label: 'C2 release', color: 'orange' }], badges: [{ node: 'ht', text: 'released', tone: 'warn' }] },
              { title: 'C1: cancel flight', text: 'The flight is cancelled. The system is consistent again, though for a few seconds another user saw that seat as taken: sagas are not isolated.', focus: ['sg', 'fl'], flows: [{ from: 'sg', to: 'fl', label: 'C1 cancel', color: 'orange' }], badges: [{ node: 'fl', text: 'cancelled', tone: 'warn' }, { node: 'sg', text: 'rolled back', tone: 'info' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: '2PC', points: ['Atomic and isolated (locks)', 'Blocks if coordinator fails', 'All participants must support XA / prepare', 'Latency = slowest participant × 2 round trips'] },
            { title: 'Saga', points: ['Sequence of local commits + compensations', 'No cross-service locks; survives outages', 'Not isolated: intermediate states are visible', 'Some actions can’t be undone (email sent): use “semantic” compensation (send apology)'] },
          ],
        },
        { type: 'callout', tone: 'sde', text: 'In a microservices design review, if you see “we’ll use a distributed transaction across services”, push for a saga (usually orchestrated with Temporal / Step Functions) and ask for each step’s compensating action up front.' },
      ],
    },
    {
      title: 'Time & ordering',
      subtopics: ['Clock skew & why clock sync is hard', 'NTP & leap seconds', 'Lamport clocks', 'Vector clocks', 'Hybrid logical clocks', 'TrueTime (Spanner)'],
      blocks: [
        { type: 'p', text: 'Every machine has a quartz clock that drifts (a few ms per hour, worse when hot). **Clock skew** is the difference between two machines’ clocks at the same instant. Syncing them is hard because the only way to learn another clock’s time is to send a message, and the message itself takes an unknown time to arrive. **NTP** (Network Time Protocol) estimates that delay from round trips and nudges the clock, typically to within a few ms on a LAN and tens of ms over the internet. But NTP can also **step** the clock backwards, VMs pause, and **leap seconds** insert an extra `23:59:60`, which has crashed Linux kernels and Cassandra clusters; Google and AWS instead *smear* the extra second across a day.' },
        { type: 'callout', tone: 'warn', text: 'Never use wall-clock timestamps from different machines to decide “which write happened last”, and never measure durations with the wall clock. Use a **monotonic** clock (`time.monotonic()`, `performance.now()`) for timeouts and elapsed time.' },
        { type: 'p', text: 'If physical clocks can’t be trusted, use **logical clocks** that capture *causality* (“A could have influenced B”), which is what we actually care about. A **Lamport clock** is one counter per node: increment it on every event, attach it to every message, and on receive set `counter = max(mine, received) + 1`. Guarantee: if A happened-before B, then `L(A) < L(B)`. It gives a total order everyone agrees on, but the reverse isn’t true: a smaller number doesn’t prove causality. A **vector clock** keeps one counter **per node** (`[A:2, B:1, C:0]`), which can tell “A before B”, “B before A” **or “concurrent”**: exactly what a database needs to detect conflicting writes.' },
        {
          type: 'iso',
          scene: {
            title: 'Wall clocks lie; logical clocks capture causality',
            caption: 'Lamport clocks order events consistently; vector clocks also detect when two writes were concurrent.',
            nodes: [
              { id: 'a', kind: 'server', x: 0, y: 0.4, label: 'Server A', sub: 'clock +100 ms', color: 'orange', desc: 'Its wall clock runs 100 ms fast. Nothing alerts on this; it is within normal NTP error.' },
              { id: 'b', kind: 'server', x: 0, y: 4.8, label: 'Server B', sub: 'clock correct', color: 'blue', desc: 'Correct wall clock.' },
              { id: 'c', kind: 'server', x: 4.6, y: 6.4, label: 'Server C', color: 'teal', desc: 'A third node writing independently.' },
              { id: 's', kind: 'db', x: 4.4, y: 2.6, label: 'Replica store', sub: 'key: cart', color: 'blue', desc: 'Receives writes from all servers and must decide their order, or detect that there is no order.' },
              { id: 'tt', kind: 'cpu', x: 7.4, y: 2.6, label: 'TrueTime', sub: 'GPS + atomic', color: 'yellow', appear: 4, desc: 'Spanner’s clock API. Returns an interval [earliest, latest] that is guaranteed to contain the real time; uncertainty is typically under 7 ms.' },
            ],
            edges: [{ from: 'a', to: 's' }, { from: 'b', to: 's' }, { from: 'c', to: 's' }, { from: 'a', to: 'b', dashed: true }, { from: 's', to: 'tt', dashed: true }],
            steps: [
              { title: 'Last-write-wins by wall clock', text: 'A writes `cart=[shoe]` at real time 12:00:00.000, stamped **.100**. B writes `cart=[]` 50 ms later in real time, stamped **.050**. The store keeps the “newest” timestamp: A’s. B’s later write is silently lost.', focus: ['a', 'b', 's'], flows: [{ from: 'a', to: 's', label: 'ts .100' }, { from: 'b', to: 's', label: 'ts .050', color: 'red' }], badges: [{ node: 's', text: 'kept A (wrong)', tone: 'bad' }] },
              { title: 'Lamport clock', text: 'Now each node keeps a counter. A (at 5) sends a message to B; B’s counter was 2, so it becomes `max(2, 5) + 1 = 6`. Anything B does next is numbered after A’s event: causality respected.', focus: ['a', 'b'], flows: [{ from: 'a', to: 'b', label: 'L=5' }], badges: [{ node: 'a', text: 'L=5', tone: 'info' }, { node: 'b', text: 'L=6', tone: 'good' }] },
              { title: 'Lamport can’t see concurrency', text: 'C, which never talked to A or B, writes with L=3. Is it “before” A’s L=5? The numbers say so, but they never interacted: the events are **concurrent**. Lamport clocks can’t tell.', focus: ['c', 's'], flows: [{ from: 'c', to: 's', label: 'L=3' }], badges: [{ node: 'c', text: 'L=3 ?', tone: 'warn' }] },
              { title: 'Vector clocks detect conflicts', text: 'With vector clocks B’s write is `[A:2, B:1, C:0]` and C’s is `[A:0, B:0, C:1]`. Neither is ≥ the other in every slot, so the store knows they are **concurrent** and keeps both as siblings for the app to merge (Dynamo, Riak).', focus: ['b', 'c', 's'], flows: [{ from: 'b', to: 's', label: '[2,1,0]' }, { from: 'c', to: 's', label: '[0,0,1]' }], badges: [{ node: 's', text: 'conflict: keep both', tone: 'warn' }] },
              { title: 'HLC and TrueTime', text: '**Hybrid logical clocks** (CockroachDB) combine wall time with a Lamport counter: close to real time, yet causally ordered. **TrueTime** (Spanner) returns an uncertainty interval; a transaction waits out that interval (*commit wait*) before acknowledging, so timestamps are globally ordered.', focus: ['s', 'tt'], flows: [{ from: 's', to: 'tt', label: 'now()?' }, { from: 'tt', to: 's', label: '[t−4ms, t+3ms]' }], badges: [{ node: 'tt', text: 'commit wait', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'Lamport and vector clocks in a few lines', code: `
class Lamport:
    def __init__(self): self.t = 0
    def tick(self): self.t += 1; return self.t            # local event / send
    def recv(self, other): self.t = max(self.t, other) + 1

def vc_compare(a, b):            # a, b: dict node -> counter
    keys = a.keys() | b.keys()
    le = all(a.get(k, 0) <= b.get(k, 0) for k in keys)
    ge = all(a.get(k, 0) >= b.get(k, 0) for k in keys)
    if le and not ge: return "a before b"
    if ge and not le: return "b before a"
    return "equal" if le else "concurrent"   # -> conflict to merge

print(vc_compare({"A": 2, "B": 1}, {"C": 1}))  # concurrent` },
        { type: 'p', text: '**Hybrid logical clocks (HLC)** store `(physical_time, logical_counter)`. Normally they track the wall clock; when a message arrives from a node whose clock is ahead, the counter breaks ties so causality is never violated. You get timestamps that are human-readable and sortable without special hardware. **TrueTime** is Google’s hardware solution: GPS receivers and atomic clocks in every data centre bound the uncertainty to a few ms, and Spanner simply *waits out* that uncertainty before committing, giving external consistency across the planet. AWS now offers a similar bounded-error clock (ClockBound / Time Sync Service).' },
      ],
    },
    {
      title: 'Replication techniques',
      subtopics: ['Quorum (N, R, W)', 'Sloppy quorum & hinted handoff', 'Read repair & anti-entropy', 'Merkle trees', 'Gossip protocol', 'CRDTs'],
      blocks: [
        { type: 'p', text: 'Leaderless databases (Dynamo, Cassandra, Riak) let **any** replica accept writes. Each key is stored on **N** replicas. A write is successful when **W** of them confirm; a read asks **R** of them and takes the newest version. If **R + W > N**, every read set overlaps every write set in at least one replica, so reads see the latest successful write. With N=3, W=2, R=2 you tolerate one slow or dead replica for both reads and writes. Tune it: `W=1` for fast writes, `R=1` for fast reads, `W=N` for maximum durability.' },
        {
          type: 'iso',
          scene: {
            title: 'Quorum N=3, W=2, R=2 with read repair and hinted handoff',
            caption: 'Overlapping quorums give fresh reads without a leader; repair mechanisms bring lagging replicas back in line.',
            nodes: [
              { id: 'cl', kind: 'server', x: -0.4, y: 2.6, label: 'Client', desc: 'Application reading and writing key `cart:7`.' },
              { id: 'co', kind: 'lb', x: 2.4, y: 2.6, label: 'Coordinator', sub: 'any node', color: 'indigo', desc: 'Whichever node received the request. It forwards to the N replicas that own the key on the hash ring.' },
              { id: 'r1', kind: 'db', x: 5.4, y: 0.2, label: 'Replica 1', color: 'blue', desc: 'One of the 3 owners of `cart:7`.' },
              { id: 'r2', kind: 'db', x: 5.4, y: 2.6, label: 'Replica 2', color: 'blue', desc: 'Second owner.' },
              { id: 'r3', kind: 'db', x: 5.4, y: 5, label: 'Replica 3', color: 'blue', desc: 'Third owner. Slow in this story, then down.' },
              { id: 'r4', kind: 'db', x: 8, y: 5, label: 'Node 4', sub: 'stand-in', color: 'slate', appear: 3, desc: 'Not an owner of `cart:7`, but healthy. In a sloppy quorum it temporarily stores writes meant for Replica 3, with a hint.' },
            ],
            edges: [{ from: 'cl', to: 'co' }, { from: 'co', to: 'r1' }, { from: 'co', to: 'r2' }, { from: 'co', to: 'r3' }, { from: 'co', to: 'r4', dashed: true }, { from: 'r4', to: 'r3', dashed: true }],
            steps: [
              { title: 'Write with W=2', text: 'Client writes `cart:7 = v2`. The coordinator sends it to all 3 replicas and returns success as soon as **2** confirm. Replica 3 is slow and still has v1.', focus: ['cl', 'co', 'r1', 'r2', 'r3'], flows: [{ from: 'co', to: 'r1', label: 'v2' }, { from: 'co', to: 'r2', label: 'v2' }, { from: 'co', to: 'r3', label: 'v2', speed: 3.2 }], badges: [{ node: 'r1', text: 'v2', tone: 'good' }, { node: 'r2', text: 'v2', tone: 'good' }, { node: 'r3', text: 'v1', tone: 'warn' }] },
              { title: 'Read with R=2', text: 'A read asks 2 replicas; say Replica 2 and Replica 3. It gets v2 and v1, compares versions and returns **v2**. R+W = 4 > 3 guarantees at least one of them had v2.', focus: ['co', 'r2', 'r3'], flows: [{ from: 'r2', to: 'co', label: 'v2' }, { from: 'r3', to: 'co', label: 'v1' }, { from: 'co', to: 'cl', label: 'v2', color: 'green' }] },
              { title: 'Read repair', text: 'The coordinator noticed Replica 3 was stale, so it writes v2 back to it as part of the read. Frequently-read keys heal themselves.', focus: ['co', 'r3'], flows: [{ from: 'co', to: 'r3', label: 'repair v2', color: 'green' }], badges: [{ node: 'r3', text: 'v2', tone: 'good' }] },
              { title: 'Sloppy quorum', text: 'Replica 3 goes down. Rather than fail writes, a **sloppy quorum** lets a healthy non-owner, Node 4, accept the write with a **hint**: “this belongs to Replica 3”.', down: ['r3'], focus: ['co', 'r1', 'r4'], flows: [{ from: 'co', to: 'r1', label: 'v3' }, { from: 'co', to: 'r4', label: 'v3 + hint' }], badges: [{ node: 'r4', text: 'hint: r3', tone: 'info' }] },
              { title: 'Hinted handoff', text: 'When Replica 3 recovers, Node 4 hands the hinted write over and deletes its copy. Writes stayed available during the outage.', focus: ['r4', 'r3'], flows: [{ from: 'r4', to: 'r3', label: 'handoff v3', color: 'green' }], badges: [{ node: 'r3', text: 'v3', tone: 'good' }] },
              { title: 'Anti-entropy', text: 'Keys nobody reads never get read-repaired. A background **anti-entropy** job compares replicas using Merkle trees and copies over whatever differs.', focus: ['r1', 'r2', 'r3'], flows: [{ from: 'r1', to: 'r2', label: 'Merkle root?' }, { from: 'r2', to: 'r3', label: 'Merkle root?' }], badges: [{ node: 'r2', text: 'in sync', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: 'A **Merkle tree** makes anti-entropy cheap. Each replica hashes its keys in ranges, then hashes pairs of hashes up to a single **root hash**. Two replicas compare roots: equal means identical, done. If different, they compare the two children and descend only into the mismatching branch. Finding 1 differing key among a billion takes about 30 comparisons instead of shipping the whole dataset. Git, Cassandra repair, DynamoDB and blockchains all use this trick.' },
        { type: 'code', lang: 'text', title: 'Merkle tree: compare top-down, descend only where hashes differ', code: `
                 root  A≠B
              /             \\
        h(0-499) =         h(500-999) ≠      <- skip left half entirely
                           /          \\
                     h(500-749) =   h(750-999) ≠   <- ... until the bad key range` },
        { type: 'p', text: 'How does every node learn which nodes exist and which are alive, without a central registry? **Gossip**: every second, each node picks a few random peers and exchanges what it knows (member list, heartbeat counters, versions). Like a rumour in an office, news reaches everyone in about **log N** rounds: 1 000 nodes in ~10 rounds. It is robust (no single point of failure) and cheap. Cassandra, Consul (Serf / SWIM) and Redis Cluster use gossip for membership and failure detection.' },
        {
          type: 'iso',
          scene: {
            title: 'Gossip: news spreads in log N rounds',
            caption: 'Each round every informed node tells a couple of random peers. No coordinator, no single point of failure.',
            nodes: [
              { id: 'g1', kind: 'server', x: 0, y: 2.6, label: 'Node 1', color: 'slate', desc: 'The first node to notice that Node 6 stopped responding.' },
              { id: 'g2', kind: 'server', x: 2.6, y: 0.2, label: 'Node 2', color: 'slate', desc: 'A cluster member.' },
              { id: 'g3', kind: 'server', x: 2.6, y: 5, label: 'Node 3', color: 'slate', desc: 'A cluster member.' },
              { id: 'g4', kind: 'server', x: 5.2, y: 0.2, label: 'Node 4', color: 'slate', desc: 'A cluster member.' },
              { id: 'g5', kind: 'server', x: 5.2, y: 5, label: 'Node 5', color: 'slate', desc: 'A cluster member.' },
              { id: 'g6', kind: 'server', x: 7.8, y: 2.6, label: 'Node 6', color: 'red', desc: 'Has crashed. Its heartbeat counter stopped increasing.' },
            ],
            edges: [{ from: 'g1', to: 'g2', dashed: true }, { from: 'g1', to: 'g3', dashed: true }, { from: 'g2', to: 'g4', dashed: true }, { from: 'g3', to: 'g5', dashed: true }, { from: 'g4', to: 'g6', dashed: true }, { from: 'g5', to: 'g6', dashed: true }],
            steps: [
              { title: 'Someone notices', text: 'Node 6 dies. Node 1 sees that Node 6’s heartbeat counter has not increased for a while and marks it *suspect*.', down: ['g6'], focus: ['g1', 'g6'], badges: [{ node: 'g1', text: 'n6 suspect', tone: 'warn' }] },
              { title: 'Round 1', text: 'Node 1 gossips its member table to two random peers. Now 3 nodes know.', down: ['g6'], flows: [{ from: 'g1', to: 'g2', label: 'n6 down' }, { from: 'g1', to: 'g3', label: 'n6 down' }], badges: [{ node: 'g2', text: 'knows', tone: 'info' }, { node: 'g3', text: 'knows', tone: 'info' }] },
              { title: 'Round 2', text: 'Every informed node gossips again. The number of informed nodes roughly doubles each round.', down: ['g6'], flows: [{ from: 'g2', to: 'g4', label: 'n6 down' }, { from: 'g3', to: 'g5', label: 'n6 down' }, { from: 'g1', to: 'g4', label: 'n6 down' }], badges: [{ node: 'g4', text: 'knows', tone: 'info' }, { node: 'g5', text: 'knows', tone: 'info' }] },
              { title: 'Converged', text: 'All live nodes agree Node 6 is dead and stop routing to it. Total time ≈ rounds × interval: a few seconds even for large clusters.', down: ['g6'], focus: ['g1', 'g2', 'g3', 'g4', 'g5'], badges: [{ node: 'g1', text: 'converged', tone: 'good' }, { node: 'g5', text: 'converged', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**CRDTs** (Conflict-free Replicated Data Types) are data structures designed so that concurrent updates on different replicas can **always be merged automatically** with the same result, regardless of order. The trick is making the merge commutative, associative and idempotent. A **G-Counter** keeps one count per replica and merges by taking the max of each; the value is the sum. There are CRDT sets, maps, registers and text sequences. They power collaborative editors (Figma, Automerge, Yjs), Redis Enterprise active-active and Riak.' },
        { type: 'code', lang: 'python', title: 'a grow-only counter CRDT', code: `
def increment(c, replica): c[replica] = c.get(replica, 0) + 1
def merge(a, b):  return {k: max(a.get(k, 0), b.get(k, 0)) for k in a.keys() | b.keys()}
def value(c):     return sum(c.values())

us, eu = {}, {}
increment(us, "us"); increment(us, "us")      # 2 likes in US
increment(eu, "eu")                          # 1 like in EU, concurrently
print(value(merge(us, eu)), value(merge(eu, us)))   # 3 3  (order doesn't matter)` },
      ],
    },
    {
      title: 'Failure detection & coordination',
      subtopics: ['Heartbeats', 'Phi accrual failure detector', 'Remote locks vs distributed locks (Redlock, ZooKeeper)', 'Fencing tokens', 'Split brain'],
      blocks: [
        { type: 'p', text: 'In a distributed system you can never know for sure that a node is dead; it might just be slow, paused, or cut off. **Heartbeats** are the basic tool: each node sends “I’m alive” every interval, and if none arrive for a timeout, it is declared dead. Pick the timeout too short and a GC pause triggers a needless failover; too long and real failures take ages to detect.' },
        { type: 'p', text: 'The **phi accrual failure detector** (used by Cassandra and Akka) replaces the yes/no timeout with a **suspicion level φ**. It remembers the recent distribution of heartbeat arrival gaps and computes how unlikely the current silence is. φ = 1 means ~10% chance the node is still alive, φ = 8 means ~0.000001%. Each consumer picks its own threshold, and the detector adapts automatically to a network that is normally jittery.' },
        { type: 'code', lang: 'python', title: 'phi accrual, simplified', code: `
import math, statistics, time

gaps = [1.0, 1.1, 0.9, 1.2, 1.0]          # recent seconds between heartbeats
last = time.monotonic() - 4.0              # no heartbeat for 4 s

def phi(now):
    mean, std = statistics.mean(gaps), statistics.stdev(gaps) or 0.1
    p_later = 0.5 * math.erfc((now - last - mean) / (std * math.sqrt(2)))
    return -math.log10(max(p_later, 1e-300))   # higher = more certainly dead

print(phi(time.monotonic()) > 8)           # True -> declare node dead` },
        { type: 'p', text: '**Remote locks vs distributed locks.** A *remote lock* lives on one server (a Redis `SET key NX PX 10000` on a single instance): simple, but if that server fails over, the lock may be lost and two clients both “hold” it. A *distributed lock* is replicated with consensus (**ZooKeeper** ephemeral nodes, **etcd** leases) so it survives failures. **Redlock** tries to make Redis locks safer by taking the lock on a majority of 5 independent Redis nodes; it is debated because it relies on bounded clock drift and pause times. The deeper problem applies to **every** lock with a timeout: the holder can be paused past the expiry without knowing.' },
        {
          type: 'iso',
          scene: {
            title: 'Split brain, prevented by fencing tokens',
            caption: 'A lock with a timeout cannot stop a paused client from waking up and writing. The storage layer must reject stale tokens.',
            nodes: [
              { id: 'c1', kind: 'server', x: 0, y: 0.4, label: 'Worker 1', desc: 'Thinks it is the only writer for file `report.csv`.' },
              { id: 'c2', kind: 'server', x: 0, y: 4.8, label: 'Worker 2', desc: 'Another replica of the same job, waiting for the lock.' },
              { id: 'lk', kind: 'lock', x: 3, y: 2.6, label: 'Lock service', sub: 'etcd / ZooKeeper', color: 'purple', desc: 'Grants a lease with a TTL and a **monotonically increasing token** each time the lock is granted (etcd revision, ZooKeeper zxid).' },
              { id: 'st', kind: 'bucket', x: 6.4, y: 2.6, label: 'Storage', sub: 'checks tokens', color: 'blue', desc: 'Remembers the highest token it has seen and rejects writes carrying a lower one. This is the fence.' },
            ],
            edges: [{ from: 'c1', to: 'lk' }, { from: 'c2', to: 'lk' }, { from: 'c1', to: 'st' }, { from: 'c2', to: 'st' }],
            steps: [
              { title: 'Worker 1 gets the lock', text: 'Worker 1 acquires a 10 s lease and receives **token 33**.', focus: ['c1', 'lk'], flows: [{ from: 'c1', to: 'lk', label: 'acquire' }, { from: 'lk', to: 'c1', label: 'token 33', color: 'green' }], badges: [{ node: 'c1', text: 'holder · 33', tone: 'good' }] },
              { title: 'Worker 1 freezes', text: 'A 15 s garbage-collection pause (or VM migration, or network stall) freezes Worker 1. It cannot renew. The lease expires, and Worker 1 has no idea.', focus: ['c1', 'lk'], badges: [{ node: 'c1', text: 'GC pause 15 s', tone: 'warn' }, { node: 'lk', text: 'lease expired', tone: 'warn' }] },
              { title: 'Worker 2 takes over', text: 'Worker 2 acquires the lock with **token 34** and writes. Storage records 34 as the highest token seen.', focus: ['c2', 'lk', 'st'], flows: [{ from: 'c2', to: 'lk', label: 'acquire' }, { from: 'lk', to: 'c2', label: 'token 34', color: 'green' }, { from: 'c2', to: 'st', label: 'write #34' }], badges: [{ node: 'st', text: 'max = 34', tone: 'info' }] },
              { title: 'Split brain', text: 'Worker 1 wakes up still believing it holds the lock and writes. Without fencing, both workers write and the file is corrupted: two leaders at once.', focus: ['c1', 'c2', 'st'], flows: [{ from: 'c1', to: 'st', label: 'write #33', color: 'red' }], badges: [{ node: 'c1', text: 'thinks: leader', tone: 'bad' }, { node: 'c2', text: 'leader', tone: 'info' }] },
              { title: 'Fenced', text: 'Storage sees token 33 < 34 and **rejects** the write. Worker 1 learns it lost the lock and stops. Correctness no longer depends on clocks or pause times.', focus: ['c1', 'st'], flows: [{ from: 'st', to: 'c1', label: 'REJECT 33<34', color: 'red' }], badges: [{ node: 'st', text: 'fenced', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Split brain** is the general disease: two parts of a cluster each believe they are the primary and both accept writes, so the data diverges. It happens after network partitions (each side elects a leader) or pauses (an old leader resumes). Defences: require a **majority quorum** to be leader (the minority side cannot elect anyone), use **fencing tokens** or epoch/term numbers checked by storage, and **STONITH** (“shoot the other node in the head”): forcibly power off the old primary before promoting a new one, as Pacemaker and some cloud failover scripts do.' },
        { type: 'code', lang: 'sql', title: 'a fence in your own database: conditional write', code: `
-- Only apply the write if no newer lock holder has written already
UPDATE jobs
SET    result = 'done', fence_token = 34
WHERE  id = 'nightly-report' AND fence_token < 34;
-- 0 rows updated -> you are a stale leader, stop.` },
        { type: 'callout', tone: 'key', text: 'A lock with a timeout is an optimisation, not a guarantee. If two writers would corrupt data, make the **resource** check a fencing token.' },
      ],
    },
    {
      title: 'Probabilistic data structures',
      subtopics: ['Bloom filter', 'Count-min sketch', 'HyperLogLog / Flajolet–Martin', 'Theta sketches', 'MinHash (similarity)', 'Morris counter'],
      blocks: [
        { type: 'p', text: 'At scale, exact answers can cost terabytes of memory. **Probabilistic data structures** answer questions like “have I seen this?”, “how many distinct?”, “how often?” in kilobytes, by accepting a small, **known** error. A **Bloom filter** answers set membership: “definitely not in the set” or “probably in the set”. It is a bit array of *m* bits and *k* hash functions. To add a key, set the *k* bits its hashes point to. To check a key, look at those *k* bits: any 0 means **definitely absent**; all 1s means **maybe present** (the bits might have been set by other keys). False positives are possible; false negatives are not. About 10 bits per key gives ~1% false positives.' },
        {
          type: 'iso',
          scene: {
            title: 'Bloom filters skip disk reads in an LSM-tree database',
            caption: 'Cassandra, RocksDB and HBase keep a small in-memory Bloom filter per data file so most lookups never touch files that can’t contain the key.',
            zones: [
              { id: 'ram', x: 2.2, y: -0.5, w: 1.6, d: 5.8, label: 'RAM', color: 'teal' },
              { id: 'dsk', x: 5.2, y: -0.5, w: 1.6, d: 5.8, label: 'disk', color: 'slate' },
            ],
            nodes: [
              { id: 'q', kind: 'server', x: -0.2, y: 2.4, label: 'Read path', sub: 'GET key', desc: 'The database code handling a key lookup that missed the in-memory table.' },
              { id: 'f1', kind: 'cache', x: 3, y: 0.6, label: 'Filter 1', sub: '10 bits / key', color: 'teal', desc: 'Bloom filter for data file 1. A few MB for millions of keys.' },
              { id: 'f2', kind: 'cache', x: 3, y: 4.2, label: 'Filter 2', sub: '10 bits / key', color: 'teal', desc: 'Bloom filter for data file 2.' },
              { id: 's1', kind: 'disk', x: 6, y: 0.6, label: 'SSTable 1', sub: 'has alice', color: 'slate', desc: 'Immutable sorted data file on disk. Reading it costs a disk seek (~0.1 ms SSD, ~10 ms HDD).' },
              { id: 's2', kind: 'disk', x: 6, y: 4.2, label: 'SSTable 2', sub: 'has dave', color: 'slate', desc: 'Another data file. Does not contain alice, bob or carol.' },
            ],
            edges: [{ from: 'q', to: 'f1' }, { from: 'q', to: 'f2' }, { from: 'f1', to: 's1' }, { from: 'f2', to: 's2' }],
            steps: [
              { title: 'Building the filter', text: 'When SSTable 1 is written with key `alice`, its filter hashes `alice` with k=3 hash functions and sets bits 2, 5 and 9.', focus: ['f1', 's1'], flows: [{ from: 's1', to: 'f1', label: 'add alice' }], badges: [{ node: 'f1', text: 'bits 2,5,9 = 1', tone: 'info' }] },
              { title: 'GET bob: definitely not', text: 'Both filters have at least one 0 among bob’s bits, so bob is **definitely** absent. Answer “not found” with zero disk reads.', focus: ['q', 'f1', 'f2'], flows: [{ from: 'q', to: 'f1', label: 'bob?' }, { from: 'q', to: 'f2', label: 'bob?' }], badges: [{ node: 'f1', text: 'NO', tone: 'good' }, { node: 'f2', text: 'NO', tone: 'good' }] },
              { title: 'GET alice: maybe → read one file', text: 'Filter 1 says *maybe* (bits 2, 5, 9 all set), Filter 2 says no. Only SSTable 1 is read, and alice is there.', focus: ['q', 'f1', 'f2', 's1'], flows: [{ from: 'q', to: 'f1', label: 'alice?' }, { from: 'f1', to: 's1', label: 'read' }], badges: [{ node: 'f1', text: 'MAYBE', tone: 'info' }, { node: 's1', text: 'found', tone: 'good' }] },
              { title: 'False positive', text: 'For `carol`, Filter 2 happens to find all her bits set by other keys. SSTable 2 is read for nothing. With 10 bits/key this happens ~1% of the time: a cheap price.', focus: ['q', 'f2', 's2'], flows: [{ from: 'q', to: 'f2', label: 'carol?' }, { from: 'f2', to: 's2', label: 'read', color: 'orange' }], badges: [{ node: 'f2', text: 'false +', tone: 'warn' }, { node: 's2', text: 'not here', tone: 'warn' }] },
              { title: 'No deletes', text: 'You cannot unset bits to delete a key, since other keys share them. LSM databases simply build a fresh filter when files are compacted; *counting* Bloom filters or cuckoo filters support deletes.', focus: ['f1', 'f2'], badges: [{ node: 'f1', text: 'rebuild on compaction', tone: 'info' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Structure', 'Question it answers', 'Size / error', 'Used in'],
          rows: [
            ['Bloom filter', 'Is X in the set?', '~10 bits/key for 1% false positives', 'LSM databases, CDN “seen before”, cache penetration guard'],
            ['Count-min sketch', 'How many times has X appeared?', 'Fixed grid of counters; overestimates only', 'Top-K / heavy hitters, rate limiting, hot-key detection'],
            ['HyperLogLog', 'How many **distinct** items?', '12 KB for ~0.8% error at any cardinality', 'Redis `PFCOUNT`, unique visitors, BigQuery `APPROX_COUNT_DISTINCT`'],
            ['Theta sketch', 'Distinct counts that can be **intersected / differenced**', 'KBs, tunable', 'Apache DataSketches, Druid: “users who did A and not B”'],
            ['MinHash', 'How similar are two sets (Jaccard)?', 'k hash minimums per set', 'Near-duplicate documents, plagiarism, recommendations'],
            ['Morris counter', 'Approximately how many events?', '`log log n` bits', 'Counting huge numbers in tiny memory'],
          ],
        },
        { type: 'p', text: 'A **count-min sketch** is a small 2D grid of counters with one hash function per row. To add X, increment one cell per row. To estimate X’s count, take the **minimum** across its cells: collisions only ever add, so the minimum is the least-polluted estimate. **HyperLogLog** builds on the **Flajolet–Martin** idea: in random hashes, a run of *k* leading zeros happens about once every 2^k items, so the longest run you have seen hints at how many distinct items exist. HLL splits items into many buckets and averages to cut the error. **Theta sketches** keep the smallest hash values seen, which makes them mergeable with set operations (union, intersection, difference). **MinHash** estimates Jaccard similarity: the probability that two sets share the same minimum hash equals their similarity. A **Morris counter** stores only the exponent: increment it with probability 1/2^c, and the estimate is 2^c − 1.' },
        { type: 'code', lang: 'python', title: 'count-min sketch and Morris counter', code: `
import random, hashlib

W, D = 1000, 4
grid = [[0] * W for _ in range(D)]
def h(x, row): return int(hashlib.md5(f"{row}:{x}".encode()).hexdigest(), 16) % W

def add(x):      [grid[r].__setitem__(h(x, r), grid[r][h(x, r)] + 1) for r in range(D)]
def estimate(x): return min(grid[r][h(x, r)] for r in range(D))   # never under-counts

c = 0                                   # Morris counter: store an exponent only
def morris_inc():
    global c
    if random.random() < 1 / 2 ** c: c += 1
def morris_estimate(): return 2 ** c - 1` },
        { type: 'code', lang: 'bash', title: 'HyperLogLog in Redis', code: `
redis-cli PFADD visitors:2026-12-12 user1 user2 user3 user2
redis-cli PFCOUNT visitors:2026-12-12        # 3  (12 KB max, whatever the traffic)` },
      ],
    },
    {
      title: 'Unique ID generation',
      subtopics: ['UUID / ULID', 'Twitter Snowflake', 'DB ticket servers', 'Distributed ID generators trade-offs'],
      blocks: [
        { type: 'p', text: 'A single database hands out IDs with `AUTO_INCREMENT`. Once you have many databases or shards, or want to create IDs before touching a database, you need IDs that are **unique without coordination**, ideally **sortable by time** (so B-tree indexes append at the end and “newest first” is just `ORDER BY id`), and compact.' },
        { type: 'p', text: '**UUIDv4** is 128 random bits: no coordination at all, but random order scatters inserts across the whole index (page splits, poor cache use) and it is long. **ULID** and **UUIDv7** put a millisecond timestamp in the first 48 bits and randomness after, so they are unique *and* roughly time-sorted while staying 128-bit and coordination-free. **DB ticket servers** (Flickr’s approach) are a dedicated database whose only job is `REPLACE INTO tickets ...; SELECT LAST_INSERT_ID()`; run two with odd/even offsets for availability. Simple, but every ID is a network call to a central component.' },
        {
          type: 'iso',
          scene: {
            title: 'From a central ticket server to Snowflake IDs',
            caption: 'Snowflake moves ID generation into each server: timestamp + machine id + sequence, no network call, roughly time-ordered.',
            nodes: [
              { id: 'a', kind: 'server', x: 0, y: 0.4, label: 'Server A', sub: 'worker id 1', desc: 'An app server creating tweets / orders. Configured with a unique 10-bit worker id (from config or ZooKeeper at boot).' },
              { id: 'b', kind: 'server', x: 0, y: 4.8, label: 'Server B', sub: 'worker id 2', desc: 'Another app server with a different worker id.' },
              { id: 'tk', kind: 'db', x: 3, y: 2.6, label: 'Ticket DB', sub: 'next id = 1001', color: 'orange', vanish: 2, desc: 'A central database that hands out the next integer. Every ID costs a round trip, and if it is down nobody can create anything.' },
              { id: 'db', kind: 'db', x: 6.2, y: 2.6, label: 'Orders DB', sub: 'B-tree on id', color: 'blue', desc: 'Stores rows keyed by id. Time-ordered ids mean new rows append to the right edge of the index.' },
              { id: 'ck', kind: 'cpu', x: 3, y: 2.6, label: 'Local clock', sub: 'ms since epoch', color: 'yellow', appear: 2, desc: 'Each server’s own clock supplies the top 41 bits. No coordination, but it must never go backwards.' },
            ],
            edges: [{ from: 'a', to: 'tk' }, { from: 'b', to: 'tk' }, { from: 'a', to: 'db' }, { from: 'b', to: 'db' }],
            steps: [
              { title: 'Ticket server', text: 'Both servers ask the ticket DB for the next id before every insert. Simple and perfectly ordered, but a round trip per id and a single point of failure.', focus: ['a', 'b', 'tk'], flows: [{ from: 'a', to: 'tk', label: 'next?' }, { from: 'tk', to: 'a', label: '1001' }, { from: 'b', to: 'tk', label: 'next?' }], badges: [{ node: 'tk', text: 'bottleneck', tone: 'warn' }] },
              { title: 'Ticket server down', text: 'The ticket DB fails over. For 30 seconds no service anywhere can create an order.', down: ['tk'], focus: ['a', 'b', 'tk'], badges: [{ node: 'a', text: 'blocked', tone: 'bad' }, { node: 'b', text: 'blocked', tone: 'bad' }] },
              { title: 'Snowflake: generate locally', text: 'Each server builds a 64-bit id from **41 bits of time | 10 bits worker id | 12 bits sequence**. No network call: ~4 million ids/s per server.', focus: ['a', 'b', 'ck'], flows: [{ from: 'ck', to: 'a', label: 'now ms' }, { from: 'ck', to: 'b', label: 'now ms' }], badges: [{ node: 'a', text: 't|1|0007', tone: 'good' }, { node: 'b', text: 't|2|0003', tone: 'good' }] },
              { title: 'Unique and time-ordered', text: 'Different worker ids make collisions impossible; the timestamp prefix keeps ids roughly sorted by creation time, so index inserts append at the end.', focus: ['a', 'b', 'db'], flows: [{ from: 'a', to: 'db', label: 'INSERT id' }, { from: 'b', to: 'db', label: 'INSERT id' }], badges: [{ node: 'db', text: 'append-only index', tone: 'good' }] },
              { title: 'Clock goes backwards', text: 'NTP steps Server A’s clock back 5 ms. If it keeps generating, it could reuse an old timestamp and produce a duplicate. Snowflake refuses (or waits) until the clock passes the last timestamp used.', focus: ['a', 'ck'], badges: [{ node: 'ck', text: '−5 ms!', tone: 'bad' }, { node: 'a', text: 'wait', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a Snowflake generator', code: `
import time, threading
EPOCH = 1288834974657            # Twitter's custom epoch (ms)

class Snowflake:
    def __init__(self, worker_id):           # 0..1023, must be unique per process
        self.worker, self.seq, self.last = worker_id, 0, -1
        self.lock = threading.Lock()

    def next_id(self):
        with self.lock:
            now = int(time.time() * 1000)
            if now < self.last: raise RuntimeError("clock moved backwards")
            self.seq = (self.seq + 1) & 0xFFF if now == self.last else 0
            if now == self.last and self.seq == 0:      # 4096 ids this ms: wait
                while now <= self.last: now = int(time.time() * 1000)
            self.last = now
            return ((now - EPOCH) << 22) | (self.worker << 12) | self.seq` },
        {
          type: 'table',
          head: ['Scheme', 'Size', 'Sortable', 'Coordination', 'Watch out for'],
          rows: [
            ['Auto-increment', '64-bit', 'Yes', 'One DB', 'Single writer, leaks business volume (`/orders/1042`)'],
            ['Ticket server', '64-bit', 'Yes', 'Network call per id', 'SPOF and latency; batch-allocate ranges to soften'],
            ['UUIDv4', '128-bit', 'No', 'None', 'Index fragmentation, 36-char strings'],
            ['ULID / UUIDv7', '128-bit', 'By ms', 'None', 'Larger than 64-bit; same-ms ordering is random'],
            ['Snowflake', '64-bit', 'By ms', 'Unique worker id at boot', 'Clock going backwards; worker id assignment'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'For a new table today, **UUIDv7** is a great default: no coordination, time-ordered, supported by Postgres 18 (`uuidv7()`) and most languages. Use Snowflake-style 64-bit ids when size matters (huge tables, ids in URLs).' },
      ],
    },
    {
      title: 'Classic papers',
      optional: true,
      subtopics: ['Google File System', 'MapReduce', 'Bigtable', 'Dynamo', 'Spanner', 'Raft'],
      blocks: [
        { type: 'p', text: 'Most of the systems you use today are open-source re-implementations of a handful of papers. Reading them (or good summaries) explains *why* HDFS, Cassandra or CockroachDB behave as they do. Each is readable in an evening; skim the design section and the “lessons” at the end.' },
        {
          type: 'table',
          head: ['Paper', 'Year', 'Big idea', 'Lives on in'],
          rows: [
            ['Google File System', '2003', 'Huge files split into 64 MB chunks, 3 replicas each, one master holding metadata; designed for cheap failing hardware and append-heavy workloads', 'HDFS, Colossus'],
            ['MapReduce', '2004', 'Write `map` and `reduce` functions; the framework handles splitting, scheduling, shuffling and retrying across thousands of machines', 'Hadoop, Spark, Beam'],
            ['Bigtable', '2006', 'Sparse, sorted, multi-dimensional map (row, column, time) on GFS; LSM-tree storage with memtables, SSTables and Bloom filters', 'HBase, Cassandra’s storage engine, Cloud Bigtable'],
            ['Dynamo', '2007', 'Always-writable key-value store: consistent hashing, N/R/W quorums, sloppy quorum, hinted handoff, vector clocks, Merkle anti-entropy, gossip', 'Cassandra, Riak, Voldemort, DynamoDB’s ideas'],
            ['Spanner', '2012', 'Globally distributed SQL with external consistency, using Paxos groups per shard, 2PC across them, and TrueTime commit wait', 'Cloud Spanner, CockroachDB, YugabyteDB'],
            ['Raft', '2014', 'Consensus designed for understandability: leader election, log replication, safety via up-to-date-log voting', 'etcd, Consul, CockroachDB, TiKV, Kafka KRaft'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Notice how often this chapter’s mechanisms reappear: Dynamo alone uses quorums, gossip, vector clocks, Merkle trees and hinted handoff. Reading the Dynamo paper after this chapter is the best way to see them working together.' },
      ],
    },
  ],
  sde: [
    'In design docs, state the consistency you need per piece of data (“balance: linearizable, feed: eventual + read-your-writes”) and pick databases and read routing to match, instead of saying “we need it to be consistent”.',
    'When debugging “my change disappeared” or “it flickers on refresh”, check replica lag and read routing first; fix with read-from-primary-after-write, LSN tokens, or sticky replicas.',
    'Never order events or resolve conflicts with wall-clock timestamps from different machines; use DB sequences, version numbers, or HLC/UUIDv7, and use monotonic clocks for timeouts.',
    'Whenever code relies on “only one instance does X” (cron leader, lock, failover), ask in review how split brain is prevented: majority quorum, lease in etcd/ZooKeeper, and a fencing token checked by the resource.',
    'Push back on cross-service 2PC in microservices; propose a saga with explicit compensations, and make every step and compensation idempotent.',
    'Reach for probabilistic structures when exact answers are too expensive: HyperLogLog (`PFCOUNT`) for unique counts, a Bloom filter to block cache penetration, count-min for hot-key detection.',
    'Pick ID schemes deliberately: UUIDv7 or Snowflake for sharded or client-generated ids, and never expose auto-increment ids where they leak business volume.',
    'Run etcd/ZooKeeper/Consul with 3 or 5 nodes spread across AZs, and know that losing a majority makes the cluster refuse writes (CP by design), so plan alerts for quorum health.',
  ],
  project: 'Implement a toy Raft or a consistent-hashing ring with replication in Go/Python.',
  tools: 'Read: DDIA ch. 8–9, MIT 6.824 lectures',
};

export default chapter;
