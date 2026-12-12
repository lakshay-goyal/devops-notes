import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'cs-fundamentals',
  track: 'sd',
  order: 2,
  title: 'Computer science fundamentals',
  why: 'Why systems behave the way they do at the machine level.',
  level: 'Beginner',
  duration: '2 weeks',
  tldr:
    'Every “mysterious” production behaviour (a latency spike, a memory blow-up, a server stuck at 100% CPU doing nothing useful) has a cause at the machine level: threads fighting over locks, a page fault going to disk, a blocked event loop, a GC pause. This chapter covers the operating-system, concurrency and data-structure ideas that databases, Redis, Kafka and Node.js are built on, so their design choices stop looking like magic.',
  analogy:
    'Think of a computer as a busy kitchen. The CPU cores are chefs, threads are the recipes they are working through, RAM is the counter, the SSD is the store room, and the operating system is the head chef deciding who cooks what and when. Most performance problems are “the chef keeps walking to the store room” or “two chefs want the same knife”.',
  topics: [
    {
      title: 'Operating system concepts',
      subtopics: ['Process vs thread', 'Context switching', 'Virtual memory, paging vs segmentation', 'Memory & storage hierarchy (CPU cache, RAM, SSD, HDD)', 'Cache locality', 'Copy-on-write', 'Inter-process communication (pipes, sockets, shared memory)', 'Garbage collection basics'],
      blocks: [
        { type: 'p', text: 'The operating system (OS) is the program that shares one machine’s CPUs, memory and disks among many programs safely. Its two key abstractions are the **process** and the **thread**.' },
        { type: 'p', text: '**Process vs thread.** A *process* is a running program with its own private memory (address space), open files and at least one thread. A *thread* is a sequence of instructions being executed; threads **inside the same process share its memory**. So processes are isolated (one crashing does not hurt another) but talking between them is slower; threads are cheap to create and share data easily, but one bad thread can corrupt or crash the whole process.' },
        { type: 'p', text: '**Context switching** is how a few CPU cores run thousands of threads. The OS scheduler lets a thread run for a short time slice, then saves its registers and program counter, and loads another thread’s. A thread switch costs a few microseconds; a process switch costs more because the memory mappings change too (the TLB, a cache of address translations, gets flushed). Thousands of switches per second per core are normal; hundreds of thousands means you have too many threads.' },
        {
          type: 'iso',
          scene: {
            title: 'Processes, threads and the context switch',
            caption: 'Threads share their process’s memory; processes are walled off from each other.',
            nodes: [
              { id: 't1', kind: 'code', x: 2, y: 0, label: 'Thread 1', desc: 'Runs request handler code. Shares the heap with Thread 2.' },
              { id: 'heap', kind: 'cache', x: 2, y: 2.4, label: 'Shared heap', sub: 'process A memory', desc: 'Objects, caches and connection pools of process A. Every thread in A can read and write it.' },
              { id: 't2', kind: 'code', x: 2, y: 4.8, label: 'Thread 2', desc: 'Another thread in the same process. Cheap to create, but a bug here can crash Thread 1 too.' },
              { id: 't3', kind: 'code', x: 6, y: 0, label: 'Thread 3', desc: 'The only thread of process B (for example, a separate worker program).' },
              { id: 'heapb', kind: 'cache', x: 6, y: 2.4, label: 'Heap B', sub: 'process B memory', desc: 'Process B’s private memory. Process A cannot see it without IPC.' },
              { id: 'core', kind: 'cpu', x: 4, y: 6.4, label: 'CPU core', sub: 'scheduler', desc: 'One core runs one thread at a time. The OS scheduler decides which, many times per second.' },
            ],
            zones: [
              { id: 'pa', x: 1, y: -0.8, w: 2, d: 6.4, label: 'Process A', color: 'blue' },
              { id: 'pb', x: 5, y: -0.8, w: 2, d: 4, label: 'Process B', color: 'green' },
            ],
            edges: [{ from: 't1', to: 'heap' }, { from: 't2', to: 'heap' }, { from: 't3', to: 'heapb' }, { from: 'core', to: 't2', dashed: true }, { from: 'core', to: 't3', dashed: true }],
            steps: [
              { title: 'Two isolated processes', text: 'Each process has its own address space. Process B cannot read A’s memory, which is what makes a crash in one harmless to the other.', focus: ['heap', 'heapb'], badges: [{ node: 'heapb', text: 'private', tone: 'info' }, { node: 'heap', text: 'private', tone: 'info' }] },
              { title: 'Threads share memory', text: 'Threads 1 and 2 read and write the same heap. Communication is free (just a variable), but two threads writing at once is a **race condition**.', focus: ['t1', 't2', 'heap'], flows: [{ from: 't1', to: 'heap', label: 'write' }, { from: 't2', to: 'heap', label: 'write', color: 'orange' }], badges: [{ node: 'heap', text: 'needs a lock', tone: 'warn' }] },
              { title: 'Context switch (thread)', text: 'The core runs Thread 1, a timer fires, the scheduler saves Thread 1’s registers and loads Thread 2’s. Cost: ~1–5 µs.', focus: ['core', 't1', 't2'], flows: [{ from: 'core', to: 't2', label: 'switch' }], badges: [{ node: 'core', text: '~2 µs', tone: 'info' }] },
              { title: 'Context switch (process)', text: 'Switching to Thread 3 also swaps the memory map and flushes the TLB, so the next memory accesses are slower. Process switches cost more.', focus: ['core', 't3', 'heapb'], flows: [{ from: 'core', to: 't3', label: 'switch + TLB flush', color: 'orange' }], badges: [{ node: 'core', text: 'more costly', tone: 'warn' }] },
              { title: 'A thread crashes', text: 'Thread 2 dereferences a bad pointer. The OS kills **the whole of process A**, both threads. Process B keeps running untouched.', down: ['t1', 't2', 'heap'], focus: ['t1', 't2', 'heap', 't3', 'heapb'], badges: [{ node: 't3', text: 'still running', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Virtual memory** gives every process the illusion of its own huge, private memory starting at address 0. The CPU’s MMU (memory management unit) translates each *virtual* address to a *physical* RAM address using a per-process **page table**. **Paging** splits memory into fixed-size pages (usually 4 KB); any virtual page can map to any physical frame, or to nothing yet (it gets loaded on first use, a *page fault*). **Segmentation** is the older idea of splitting memory into variable-sized logical segments (code, data, stack); it causes fragmentation, so modern OSes rely on paging.' },
        { type: 'p', text: '**Copy-on-write (COW)** is a trick built on paging: when something is “copied”, the OS shares the same physical pages and marks them read-only. Only when one side **writes** to a page does the OS make a private copy of that one page. `fork()` uses it, so forking a 10 GB process is instant. Redis uses exactly this for RDB snapshots: the child process writes a snapshot while the parent keeps serving traffic.' },
        {
          type: 'iso',
          scene: {
            title: 'Virtual memory, page faults and copy-on-write',
            nodes: [
              { id: 'pa', kind: 'code', x: 0, y: 2.4, label: 'Process A', sub: 'virtual addresses', desc: 'Thinks it owns memory from 0x0000 to 0x7fff…. Every address it uses is virtual.' },
              { id: 'mmu', kind: 'cpu', x: 2.6, y: 2.4, label: 'MMU', sub: 'page table', desc: 'Hardware that translates virtual pages to physical frames using the process’s page table (cached in the TLB).' },
              { id: 'ram', kind: 'cache', x: 5.4, y: 2.4, label: 'RAM frames', sub: '4 KB pages', desc: 'Physical memory, split into frames. Many virtual pages may point at the same frame.' },
              { id: 'disk', kind: 'disk', x: 8, y: 2.4, label: 'Disk', sub: 'swap / files', desc: 'Pages not in RAM live here (swapped-out pages or not-yet-loaded file data). Reaching them costs a page fault.' },
              { id: 'pb', kind: 'code', x: 0, y: 5.4, label: 'Child (fork)', sub: 'copy-on-write', appear: 3, desc: 'Created by `fork()`. Starts with a copy of the parent’s page table, not a copy of its memory.' },
            ],
            edges: [{ from: 'pa', to: 'mmu' }, { from: 'mmu', to: 'ram' }, { from: 'ram', to: 'disk', dashed: true }, { from: 'pb', to: 'mmu' }],
            steps: [
              { title: 'Translate', text: 'Process A reads address `0x7f00…`. The MMU looks up page → frame in the page table and reads the physical RAM frame. Usually ~100 ns.', flows: [{ from: 'pa', to: 'mmu', label: 'virt addr' }, { from: 'mmu', to: 'ram', label: 'frame 812' }] },
              { title: 'Isolation for free', text: 'Each process has its own page table, so the same virtual address in two processes points to different frames. One process cannot even name another’s memory.', focus: ['pa', 'mmu'], badges: [{ node: 'mmu', text: 'per-process table', tone: 'info' }] },
              { title: 'Page fault', text: 'A page is not in RAM. The CPU raises a page fault; the OS loads it from disk into a free frame and retries. Microseconds on SSD, milliseconds on HDD: this is why swapping kills latency.', focus: ['mmu', 'ram', 'disk'], flows: [{ from: 'disk', to: 'ram', label: 'load page', color: 'orange', speed: 2.4 }], badges: [{ node: 'ram', text: 'page fault', tone: 'warn' }] },
              { title: 'fork(): share, do not copy', text: 'The child gets a copy of the **page table**, pointing at the same frames, all marked read-only. Forking a 10 GB process takes milliseconds.', focus: ['pa', 'pb', 'mmu', 'ram'], flows: [{ from: 'pb', to: 'mmu', label: 'same frames' }], badges: [{ node: 'ram', text: 'shared · read-only', tone: 'info' }] },
              { title: 'Write → copy one page', text: 'When either side writes, a fault fires and the OS copies **only that 4 KB page**. Redis snapshots use this: the child dumps memory while the parent keeps writing.', focus: ['pa', 'mmu', 'ram'], flows: [{ from: 'pa', to: 'mmu', label: 'WRITE', color: 'red' }, { from: 'mmu', to: 'ram', label: 'copy page', color: 'green' }], badges: [{ node: 'ram', text: '+1 page', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Memory & storage hierarchy.** Storage gets bigger, cheaper and slower the further it is from the CPU: registers → L1/L2/L3 CPU caches → RAM → SSD → HDD → network. Each level is roughly 10–1000× slower than the one above. Software performance is mostly about keeping the data you need in the fastest level that fits.' },
        { type: 'p', text: '**Cache locality.** The CPU never loads one byte from RAM; it loads a 64-byte *cache line*, and prefetches the next ones if you read sequentially. *Spatial locality* (using data stored next to each other) and *temporal locality* (reusing recent data) make code fast. Iterating an array is fast because neighbours arrive for free; chasing pointers through a linked list or a hash map of objects scattered across the heap causes a RAM trip per element.' },
        {
          type: 'iso',
          scene: {
            title: 'The memory hierarchy: how far is your data?',
            caption: 'Same read, wildly different costs depending on where the bytes live.',
            nodes: [
              { id: 'cpu', kind: 'cpu', x: 0, y: 3, label: 'CPU core', sub: 'registers', desc: 'Executes instructions. Can do a few operations per nanosecond if data is ready.' },
              { id: 'l1', kind: 'cache', x: 2.4, y: 3, label: 'L1 / L2', sub: '~1–4 ns', desc: 'Per-core caches, tens of KB to a few MB. Hit rate is usually 90%+ for well-behaved code.' },
              { id: 'l3', kind: 'cache', x: 4.8, y: 3, label: 'L3', sub: '~10–40 ns', desc: 'Shared across cores, tens of MB.' },
              { id: 'ram', kind: 'server', x: 7.2, y: 3, label: 'RAM', sub: '~100 ns', desc: 'Gigabytes. 100× slower than L1, but still 1000× faster than an SSD random read.' },
              { id: 'ssd', kind: 'disk', x: 9.6, y: 3, label: 'SSD', sub: '~100 µs', desc: 'Terabytes, persistent. Random reads ~100 µs, sequential reads several GB/s.' },
              { id: 'hdd', kind: 'disk', x: 9.6, y: 5.6, label: 'HDD', sub: '~10 ms seek', desc: 'Spinning disk. Great for big sequential scans and cold archives, terrible for random reads.' },
            ],
            edges: [{ from: 'cpu', to: 'l1' }, { from: 'l1', to: 'l3' }, { from: 'l3', to: 'ram' }, { from: 'ram', to: 'ssd' }, { from: 'ram', to: 'hdd', dashed: true }],
            steps: [
              { title: 'L1 hit', text: 'The value is already in the core’s L1 cache: ~1 ns. This is where hot loop variables live.', focus: ['cpu', 'l1'], flows: [{ from: 'cpu', to: 'l1', label: 'load' }], badges: [{ node: 'l1', text: 'HIT 1 ns', tone: 'good' }] },
              { title: 'Miss to RAM', text: 'Not in any CPU cache: the core stalls ~100 ns waiting for RAM. A modern core could have executed hundreds of instructions in that time.', focus: ['cpu', 'l1', 'l3', 'ram'], flows: [{ from: 'cpu', to: 'l1' }, { from: 'l1', to: 'l3' }, { from: 'l3', to: 'ram', label: 'miss', color: 'orange' }], badges: [{ node: 'ram', text: '100 ns', tone: 'warn' }] },
              { title: 'Cache line + prefetch', text: 'RAM returns a whole 64-byte line. Reading an array sequentially, the next 15 ints are already in L1 and the prefetcher fetches ahead: near-L1 speed.', focus: ['l1', 'l3', 'ram'], flows: [{ from: 'ram', to: 'l1', label: '64 B line', color: 'green' }], badges: [{ node: 'l1', text: 'next 15 free', tone: 'good' }] },
              { title: 'Go to SSD', text: 'Data not in RAM (cold DB page, file not cached): ~100 µs, a thousand times slower than RAM. This is why databases keep hot pages in a buffer pool.', focus: ['ram', 'ssd'], flows: [{ from: 'ram', to: 'ssd', label: 'read page', color: 'orange', speed: 2.2 }], badges: [{ node: 'ssd', text: '100 µs', tone: 'warn' }] },
              { title: 'Spinning disk seek', text: 'An HDD must physically move its head: ~10 ms per random read. 100 random reads = 1 second. Sequential reads are fine; random ones are deadly.', focus: ['ram', 'hdd'], flows: [{ from: 'ram', to: 'hdd', label: 'seek', color: 'red', speed: 3 }], badges: [{ node: 'hdd', text: '10 ms', tone: 'bad' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'locality in practice (NumPy row vs column order)', code: `
import numpy as np, time
a = np.random.rand(5000, 5000)       # stored row by row (C order)

t = time.time(); a.sum(axis=1); print("rows   ", time.time() - t)  # walks memory in order
t = time.time(); a.T.copy();     print("columns", time.time() - t)  # jumps 40 KB per step
# The column walk is several times slower: every element is a new cache line.` },
        { type: 'p', text: '**Inter-process communication (IPC)** is how separate processes exchange data, since they cannot see each other’s memory. **Pipes** are one-way byte streams between related processes (`ls | grep x`). **Sockets** are two-way streams, either local (Unix domain sockets, e.g. how Nginx talks to a PHP-FPM process or Docker CLI talks to the daemon) or over the network (TCP). **Shared memory** maps the same physical pages into two processes: the fastest option, but you must coordinate with locks or semaphores yourself. Message queues and signals are other OS-level options.' },
        { type: 'code', lang: 'bash', title: 'three kinds of IPC you already use', code: `
cat access.log | grep 500 | wc -l          # pipes: stdout of one -> stdin of next
curl --unix-socket /var/run/docker.sock http://localhost/containers/json   # unix socket
ls /dev/shm                                 # shared-memory segments (e.g. Postgres, browsers)` },
        { type: 'p', text: '**Garbage collection basics.** In Java, Go, Python, JavaScript and C#, you allocate objects and never free them; a garbage collector (GC) finds objects no longer reachable from your variables and reclaims their memory. Common approaches: **reference counting** (Python: free when the count hits zero, plus a cycle detector), **mark-and-sweep** (walk everything reachable from “roots”, free the rest), and **generational** GC (most objects die young, so collect the young area often and cheaply). The price is CPU time and **pauses**: a “stop-the-world” pause of 200 ms shows up directly as p99 latency.' },
        { type: 'callout', tone: 'sde', text: 'When p99 spikes every few minutes with no traffic change, check GC logs or the runtime’s GC metrics first. Lowering allocation rate (reusing buffers, avoiding huge temporary lists) often fixes it better than tuning GC flags.' },
      ],
    },
    {
      title: 'Concurrency & I/O',
      subtopics: ['Concurrency vs parallelism', 'Blocking vs non-blocking I/O', 'Event loop (epoll / kqueue; how Node.js & Redis work)', 'Thread pools', 'Blocking vs non-blocking queues', 'Race conditions & deadlock'],
      blocks: [
        { type: 'p', text: '**Concurrency vs parallelism.** *Concurrency* is dealing with many things at once (structuring a program so many tasks are in progress). *Parallelism* is doing many things at the same instant (on multiple cores). One barista taking an order while the milk steams is concurrency; two baristas each making a drink is parallelism. A single-core machine can be concurrent but never parallel.' },
        { type: 'p', text: '**Blocking vs non-blocking I/O.** A *blocking* call (`socket.recv()`, `file.read()`) puts the thread to sleep until data arrives. Simple to write, but each waiting connection ties up a thread (~1 MB of stack). A *non-blocking* call returns immediately with “no data yet”, so one thread can juggle many connections, as long as something tells it **which** connections are ready.' },
        { type: 'p', text: '**Event loop (epoll / kqueue).** That “something” is an OS readiness API: `epoll` on Linux, `kqueue` on macOS/BSD (IOCP on Windows). The program registers thousands of sockets, then asks “which ones are ready?” in one call. An event loop is just: wait for ready events, run the callback for each, repeat. **Node.js** (via libuv) and **Redis** both work this way, which is how a single thread serves tens of thousands of connections. Node sends work that cannot be made non-blocking (file system, DNS lookups, crypto) to a small background thread pool.' },
        {
          type: 'iso',
          scene: {
            title: 'One thread, 10,000 connections: the event loop',
            nodes: [
              { id: 'c1', kind: 'browser', x: 0, y: 0.6, label: 'Client 1', desc: 'An open TCP connection. Most of the time it is idle, waiting for the user.' },
              { id: 'c2', kind: 'browser', x: 0, y: 3, label: 'Client 2', desc: 'Another open connection.' },
              { id: 'c3', kind: 'browser', x: 0, y: 5.4, label: 'Client 10k', desc: 'Thousands more. A thread per client would need ~10 GB of stacks.' },
              { id: 'ep', kind: 'queue', x: 3, y: 3, label: 'epoll / kqueue', sub: 'ready list', desc: 'The kernel watches every socket and hands back only the ones with data ready.' },
              { id: 'loop', kind: 'cpu', x: 5.6, y: 3, label: 'Event loop', sub: '1 thread', desc: 'Runs one callback at a time, never waits on I/O. Node.js main thread, Redis main thread.' },
              { id: 'pool', kind: 'server', x: 8.2, y: 3, label: 'Thread pool', sub: 'libuv, 4 threads', desc: 'For work the OS cannot do non-blockingly: file reads, DNS, bcrypt. Results come back as events.' },
              { id: 'db', kind: 'db', x: 5.6, y: 5.8, label: 'Database', desc: 'Queries go out over non-blocking sockets; the reply arrives later as another ready event.' },
            ],
            edges: [{ from: 'c1', to: 'ep' }, { from: 'c2', to: 'ep' }, { from: 'c3', to: 'ep' }, { from: 'ep', to: 'loop' }, { from: 'loop', to: 'pool' }, { from: 'loop', to: 'db' }],
            steps: [
              { title: 'Register everything', text: 'Every socket is registered with epoll once. The loop thread holds no per-client thread, just a small state object per connection.', flows: [{ from: 'c1', to: 'ep' }, { from: 'c2', to: 'ep' }, { from: 'c3', to: 'ep' }], badges: [{ node: 'ep', text: '10k sockets', tone: 'info' }] },
              { title: 'Wait for readiness', text: '`epoll_wait()` sleeps until **some** sockets have data, then returns just those (say 3 out of 10,000).', focus: ['ep', 'loop'], flows: [{ from: 'ep', to: 'loop', label: '3 ready' }] },
              { title: 'Run callbacks', text: 'The loop runs the handler for each ready socket. Each handler does a little work and returns quickly, never waiting.', focus: ['loop', 'c2'], flows: [{ from: 'loop', to: 'ep', label: 'write resp' }], badges: [{ node: 'loop', text: 'µs per event', tone: 'good' }] },
              { title: 'I/O without waiting', text: 'A handler needs the DB. It sends the query on a non-blocking socket and returns. The reply will show up later as a new ready event.', focus: ['loop', 'db'], flows: [{ from: 'loop', to: 'db', label: 'query' }, { from: 'db', to: 'loop', label: 'later: rows', color: 'green', speed: 2.4 }] },
              { title: 'Offload blocking work', text: 'File reads and password hashing would block, so libuv runs them on its thread pool and posts the result back to the loop.', focus: ['loop', 'pool'], flows: [{ from: 'loop', to: 'pool', label: 'fs.readFile' }, { from: 'pool', to: 'loop', label: 'done', color: 'green' }] },
              { title: 'The one rule: never block', text: 'A handler that does 200 ms of CPU work (a huge JSON parse, a sync loop) freezes **all 10,000 clients** for 200 ms. Same for a slow Redis command like `KEYS *`.', focus: ['loop', 'c1', 'c2', 'c3'], badges: [{ node: 'loop', text: 'blocked 200 ms', tone: 'bad' }, { node: 'c1', text: 'waiting', tone: 'warn' }, { node: 'c3', text: 'waiting', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'blocking the Node.js event loop', code: `
import http from 'node:http';

http.createServer((req, res) => {
  if (req.url === '/slow') {
    const end = Date.now() + 2000;
    while (Date.now() < end) {}     // BAD: 2 s of sync CPU, every other request waits
  }
  res.end('ok');                    // '/fast' is only fast if nobody is on '/slow'
}).listen(3000);` },
        { type: 'p', text: '**Thread pools.** Creating a thread per task is expensive and unbounded (10,000 requests → 10,000 threads → memory exhaustion and constant context switching). A thread pool keeps a fixed number of worker threads and a queue of tasks. Size it by the work type: CPU-bound pools ≈ number of cores; I/O-bound pools can be larger (use Little’s Law: threads ≈ throughput × time each task waits).' },
        { type: 'code', lang: 'python', title: 'a bounded thread pool', code: `
from concurrent.futures import ThreadPoolExecutor
import requests

urls = [f"https://api.example.com/items/{i}" for i in range(200)]
with ThreadPoolExecutor(max_workers=16) as pool:          # 16 threads, not 200
    results = list(pool.map(lambda u: requests.get(u, timeout=2).status_code, urls))` },
        { type: 'p', text: '**Blocking vs non-blocking queues.** A thread pool hands work over through a queue. A *blocking queue* makes a consumer sleep on `take()` when empty and a producer sleep on `put()` when full: that natural pause is called **back pressure**. A *non-blocking queue* returns immediately (“empty” / “full”) or uses lock-free compare-and-swap operations so no thread ever sleeps; it is faster under heavy contention but the caller must decide what to do when the queue cannot accept work.' },
        { type: 'p', text: '**Race conditions** happen when the result depends on the timing of threads. `count += 1` is really read → add → write; two threads can both read 5 and both write 6, losing an update. Fix with a lock (mutex), atomic operations, or by not sharing state. A **deadlock** is when threads wait for each other forever, typically because they take two locks in opposite order.' },
        { type: 'code', lang: 'python', title: 'race condition and the fix', code: `
import threading
count = 0
lock = threading.Lock()

def unsafe():
    global count
    for _ in range(100_000):
        count += 1              # read-modify-write: not atomic, updates get lost

def safe():
    global count
    for _ in range(100_000):
        with lock:              # only one thread inside at a time
            count += 1` },
        {
          type: 'iso',
          scene: {
            title: 'Deadlock: two threads, two locks, opposite order',
            nodes: [
              { id: 't1', kind: 'code', x: 1, y: 1, label: 'Thread 1', sub: 'transfer A→B', desc: 'Moves money from account A to B: locks A, then B.' },
              { id: 'la', kind: 'lock', x: 4.2, y: 1, label: 'Lock A', sub: 'account A', desc: 'Mutex protecting account A.' },
              { id: 't2', kind: 'code', x: 4.2, y: 4.2, label: 'Thread 2', sub: 'transfer B→A', desc: 'Moves money from B to A: locks B, then A.' },
              { id: 'lb', kind: 'lock', x: 1, y: 4.2, label: 'Lock B', sub: 'account B', desc: 'Mutex protecting account B.' },
            ],
            edges: [{ from: 't1', to: 'la' }, { from: 'la', to: 't2', dashed: true }, { from: 't2', to: 'lb' }, { from: 'lb', to: 't1', dashed: true }],
            steps: [
              { title: 'Thread 1 takes A', text: 'Thread 1 locks account A and is about to lock B.', focus: ['t1', 'la'], flows: [{ from: 't1', to: 'la', label: 'lock' }], badges: [{ node: 'la', text: 'held by T1', tone: 'info' }] },
              { title: 'Thread 2 takes B', text: 'At the same moment, Thread 2 locks account B and is about to lock A.', focus: ['t2', 'lb'], flows: [{ from: 't2', to: 'lb', label: 'lock' }], badges: [{ node: 'la', text: 'held by T1', tone: 'info' }, { node: 'lb', text: 'held by T2', tone: 'info' }] },
              { title: 'Circular wait', text: 'T1 waits for B (held by T2); T2 waits for A (held by T1). Neither can proceed, ever. CPU is idle, requests hang, and nothing is logged.', flows: [{ from: 't1', to: 'lb', label: 'wait', color: 'red' }, { from: 't2', to: 'la', label: 'wait', color: 'red' }], badges: [{ node: 't1', text: 'stuck', tone: 'bad' }, { node: 't2', text: 'stuck', tone: 'bad' }] },
              { title: 'Fix: global lock order', text: 'Always lock the lower account ID first. Now both threads try A first; Thread 2 simply waits on A while Thread 1 finishes.', focus: ['t1', 't2', 'la'], flows: [{ from: 't2', to: 'la', label: 'wait (ok)', color: 'orange' }, { from: 't1', to: 'lb', label: 'lock', color: 'green' }], badges: [{ node: 't1', text: 'A then B', tone: 'good' }] },
              { title: 'Release, then proceed', text: 'Thread 1 releases both locks; Thread 2 takes A then B. Other fixes: lock timeouts (`tryLock`), or avoid holding two locks at all.', flows: [{ from: 't2', to: 'la', label: 'lock', color: 'green' }, { from: 't2', to: 'lb', label: 'lock', color: 'green' }], badges: [{ node: 't2', text: 'done', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'key', text: 'I/O-heavy servers scale with **non-blocking I/O + event loops** (Node, Nginx, Redis, Go’s runtime does it for you under goroutines). CPU-heavy work scales with **parallelism across cores**. Mixing them up (CPU work on an event loop) is the classic mistake.' },
      ],
    },
    {
      title: 'How programs run',
      subtopics: ['Compiled vs interpreted vs JIT', 'How C++, Java, Python run', 'Big endian vs little endian', 'Encodings (UTF-8, Base64)'],
      blocks: [
        { type: 'p', text: '**Compiled vs interpreted vs JIT.** A *compiler* translates your whole program into machine code ahead of time (fast at runtime, slow to build, one binary per CPU type). An *interpreter* reads and executes the program step by step at runtime (portable and quick to start, but slower). A *JIT* (just-in-time) compiler starts by interpreting, watches which code is hot, and compiles **that** to machine code while the program runs, often using real runtime information to optimise better than an ahead-of-time compiler could.' },
        { type: 'p', text: '**How C++, Java, Python run.** **C++** (and Go, Rust) compile straight to a native binary for one OS/CPU. **Java** compiles to portable *bytecode* (`.class` files); the JVM interprets it, then the JIT compiles hot methods, which is why Java services are slow for the first minute (“JIT warm-up”) and fast afterwards. **Python** (CPython) compiles source to bytecode (`.pyc`) and interprets it in a loop; there is no JIT by default (PyPy has one; CPython 3.13 added an experimental one), which is why pure-Python loops are ~50× slower than C and why heavy lifting goes into C extensions like NumPy.' },
        {
          type: 'iso',
          scene: {
            title: 'How a Java program runs (and gets fast)',
            nodes: [
              { id: 'src', kind: 'code', x: 0, y: 3, label: 'Hello.java', desc: 'Human-readable source code.' },
              { id: 'javac', kind: 'pipeline', x: 2.6, y: 3, label: 'javac', sub: 'build time', desc: 'The Java compiler. Produces bytecode, not machine code.' },
              { id: 'bc', kind: 'doc', x: 5.2, y: 3, label: 'Bytecode', sub: '.class / .jar', desc: 'Portable instructions for the JVM’s virtual CPU. The same jar runs on Linux, macOS, ARM, x86.' },
              { id: 'jvm', kind: 'server', x: 7.8, y: 3, label: 'JVM', sub: 'interpreter', desc: 'Loads classes and starts by interpreting bytecode, counting how often each method runs.' },
              { id: 'jit', kind: 'gpu', x: 7.8, y: 0.4, label: 'JIT compiler', sub: 'C1 / C2', desc: 'Compiles hot methods to optimised native code using real runtime profiles (inlining, devirtualisation).' },
              { id: 'cpu', kind: 'cpu', x: 7.8, y: 5.6, label: 'CPU', sub: 'native code', desc: 'Executes machine instructions. Compiled hot paths run at near-C++ speed.' },
            ],
            edges: [{ from: 'src', to: 'javac' }, { from: 'javac', to: 'bc' }, { from: 'bc', to: 'jvm' }, { from: 'jvm', to: 'jit' }, { from: 'jvm', to: 'cpu' }],
            steps: [
              { title: 'Compile to bytecode', text: '`javac` turns source into bytecode at build time. Unlike C++, the output is not tied to one CPU.', flows: [{ from: 'src', to: 'javac' }, { from: 'javac', to: 'bc', label: '.class' }], focus: ['src', 'javac', 'bc'] },
              { title: 'Interpret at startup', text: 'The JVM loads the jar and interprets bytecode one instruction at a time. It works immediately but is slow: this is the cold-start phase.', flows: [{ from: 'bc', to: 'jvm' }, { from: 'jvm', to: 'cpu', label: 'interpret', color: 'orange' }], badges: [{ node: 'jvm', text: 'slow start', tone: 'warn' }] },
              { title: 'Profile hot code', text: 'The JVM counts calls. `handleRequest()` has run 10,000 times: it is hot and worth compiling.', focus: ['jvm'], badges: [{ node: 'jvm', text: 'hot: handleRequest', tone: 'info' }] },
              { title: 'JIT compiles', text: 'The JIT compiles the hot method into optimised machine code, inlining small calls based on the types it actually saw.', focus: ['jvm', 'jit'], flows: [{ from: 'jvm', to: 'jit', label: 'hot method' }, { from: 'jit', to: 'jvm', label: 'native code', color: 'green' }] },
              { title: 'Run native', text: 'Hot paths now run as native code. Latency drops sharply after warm-up, which is why you warm Java services before sending real traffic.', focus: ['jvm', 'cpu'], flows: [{ from: 'jvm', to: 'cpu', label: 'native', color: 'green', speed: 0.8 }], badges: [{ node: 'cpu', text: 'fast', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Big endian vs little endian** is the order in which a multi-byte number is stored. The 32-bit number `0x12345678` is stored as `12 34 56 78` in big endian (most significant byte first, like writing numbers on paper) and `78 56 34 12` in little endian (least significant first). x86 and most ARM chips are little endian; network protocols use big endian (“network byte order”). It matters when you parse binary formats or packets by hand.' },
        { type: 'code', lang: 'python', title: 'the same number, two byte orders', code: `
import struct
n = 0x12345678
print(struct.pack(">I", n).hex())   # big endian    -> 12345678 (network order)
print(struct.pack("<I", n).hex())   # little endian -> 78563412 (x86 memory order)` },
        { type: 'p', text: '**Encodings (UTF-8, Base64).** Text is stored as bytes through an *encoding*. **UTF-8** encodes every Unicode character in 1–4 bytes: plain ASCII stays 1 byte, `é` is 2, most Chinese characters are 3, emoji are 4. So “string length” and “byte length” differ, which matters for database column limits and payload sizes. **Base64** is different: it turns arbitrary **binary** bytes into safe text characters (A–Z, a–z, 0–9, +, /) so they can travel in JSON, URLs, emails or HTTP headers. It is not encryption, and it makes data ~33% larger.' },
        { type: 'code', lang: 'python', title: 'UTF-8 and Base64', code: `
s = "héllo 👋"
print(len(s), len(s.encode("utf-8")))        # 7 characters, 11 bytes

import base64
token = base64.b64encode(b"user:secret")      # binary -> text, NOT encryption
print(token)                                  # b'dXNlcjpzZWNyZXQ='
print(base64.b64decode(token))                # anyone can decode it` },
        { type: 'callout', tone: 'warn', text: 'Basic-auth headers and JWT payloads are only Base64-encoded. Anyone who sees them can read them. Never put secrets in a JWT payload.' },
      ],
    },
    {
      title: 'Data structures that power systems',
      subtopics: ['Hash tables', 'B / B+ trees', 'Skip lists', 'Tries', 'Heaps', 'LSM trees', 'Inverted index', 'R-tree / quadtree', 'Bloom filter', 'Ring buffer'],
      blocks: [
        { type: 'p', text: 'Every database, cache and search engine is a few clever data structures plus a network protocol. Knowing which structure sits underneath tells you which queries are cheap and which are expensive.' },
        { type: 'p', text: '**Hash tables** map a key to a bucket by hashing it: O(1) average lookup, but no ordering, so no range queries. Used by Redis’s main dictionary, in-memory caches, hash indexes and hash joins. **B / B+ trees** are wide, shallow, sorted trees (hundreds of keys per node, sized to a disk page). A B+ tree keeps all values in leaf nodes linked left-to-right, so a lookup is 3–4 page reads and range scans just walk the leaves. Almost every relational index (Postgres, MySQL InnoDB) is a B+ tree.' },
        { type: 'p', text: '**Skip lists** are sorted linked lists with “express lanes”: extra levels that skip ahead, giving O(log n) search with simple code and easy concurrent updates. Redis sorted sets use them. **Tries** (prefix trees) store strings character by character, so all words sharing a prefix share a path: perfect for autocomplete and IP routing tables (longest-prefix match). **Heaps** keep the smallest (or largest) item at the top with O(log n) insert/remove: used for priority queues, timers, schedulers and “top K” problems.' },
        { type: 'p', text: '**LSM trees** (log-structured merge trees) are built for heavy writes: writes go to an in-memory sorted table plus a log, get flushed to disk as immutable sorted files (SSTables), and are merged in the background (compaction). Cassandra, RocksDB, LevelDB, ScyllaDB and many time-series stores use them. **Bloom filters** are tiny bit arrays that answer “is X in the set?” with “definitely not” or “probably yes”; LSM stores keep one per SSTable to skip files that cannot contain a key.' },
        {
          type: 'iso',
          scene: {
            title: 'LSM tree write path, with Bloom filters on reads',
            caption: 'Writes are sequential appends; reads check memory, then Bloom filters, then files.',
            nodes: [
              { id: 'w', kind: 'server', x: 0, y: 3, label: 'Client', desc: 'Sends `PUT user:42 = {...}` and later `GET user:42`.' },
              { id: 'wal', kind: 'disk', x: 2.8, y: 0.4, label: 'WAL', sub: 'append-only log', desc: 'Write-ahead log. Every write is appended here first so it survives a crash. Sequential = fast.' },
              { id: 'mem', kind: 'cache', x: 2.8, y: 3, label: 'Memtable', sub: 'sorted, in RAM', desc: 'A sorted in-memory structure (often a skip list). Writes land here; reads check here first.' },
              { id: 'bloom', kind: 'lock', x: 5.6, y: 0.4, label: 'Bloom filters', sub: 'one per SSTable', desc: 'A few bits per key. Answers “definitely not in this file” without touching disk.' },
              { id: 's1', kind: 'disk', x: 5.6, y: 3, label: 'SSTable 1', sub: 'immutable', desc: 'A sorted, immutable file flushed from a full memtable.' },
              { id: 's2', kind: 'disk', x: 5.6, y: 5.6, label: 'SSTable 2', sub: 'older', desc: 'An older flush. May contain stale versions of keys that are newer in SSTable 1.' },
              { id: 'm', kind: 'disk', x: 8.4, y: 4.3, label: 'Merged', sub: 'after compaction', appear: 4, desc: 'Compaction merges files, keeping only the newest version of each key and dropping deletes.' },
            ],
            edges: [{ from: 'w', to: 'wal' }, { from: 'w', to: 'mem' }, { from: 'mem', to: 's1' }, { from: 'mem', to: 'bloom', dashed: true }, { from: 's1', to: 'm' }, { from: 's2', to: 'm' }],
            steps: [
              { title: 'Write: log + memory', text: 'A write is appended to the WAL (for durability) and inserted into the memtable. No random disk I/O, so writes are very fast.', flows: [{ from: 'w', to: 'wal', label: 'append' }, { from: 'w', to: 'mem', label: 'PUT' }], focus: ['w', 'wal', 'mem'] },
              { title: 'Flush to SSTable', text: 'When the memtable is full (e.g. 64 MB) it is written out in one sequential pass as a sorted, immutable SSTable with its own Bloom filter.', flows: [{ from: 'mem', to: 's1', label: 'flush', color: 'green' }], focus: ['mem', 's1', 's2'], badges: [{ node: 's1', text: 'new file', tone: 'good' }] },
              { title: 'Read: memory first', text: '`GET user:42` checks the memtable first (newest data). Miss, so it must look in the SSTables, newest to oldest.', flows: [{ from: 'w', to: 'mem', label: 'GET' }], badges: [{ node: 'mem', text: 'MISS', tone: 'bad' }], focus: ['w', 'mem'] },
              { title: 'Bloom filters skip files', text: 'Before opening a file, check its Bloom filter. SSTable 1 says “definitely not here” → skipped. SSTable 2 says “maybe” → one disk read finds it.', flows: [{ from: 'mem', to: 'bloom', label: 'in file?' }, { from: 'bloom', to: 's2', label: 'maybe → read', color: 'green' }], badges: [{ node: 's1', text: 'skipped', tone: 'good' }, { node: 's2', text: 'HIT', tone: 'good' }] },
              { title: 'Compaction', text: 'In the background, SSTables are merged into one, dropping overwritten values and deleted keys (tombstones). Fewer files = faster reads.', flows: [{ from: 's1', to: 'm', label: 'merge' }, { from: 's2', to: 'm', label: 'merge' }], focus: ['s1', 's2', 'm'], badges: [{ node: 'm', text: 'compacted', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'B+ tree (Postgres, MySQL)', points: ['Updates data in place on fixed pages', 'Fast, predictable reads: 3–4 page hops', 'Random writes; more write cost', 'Best for read-heavy OLTP'] },
            { title: 'LSM tree (Cassandra, RocksDB)', points: ['Appends, never updates in place', 'Very fast writes', 'Reads may check several files (Bloom filters help)', 'Background compaction uses disk & CPU'] },
          ],
        },
        { type: 'p', text: '**Inverted index** maps each word to the list of documents containing it (“postings list”), the opposite of a document → words mapping. Searching “cheap flights” intersects the lists for “cheap” and “flights”. This is the core of Elasticsearch, Lucene and Postgres full-text search. **R-trees and quadtrees** index 2-D space: a quadtree recursively splits a map into four squares until each square has few points; an R-tree groups nearby shapes into bounding rectangles. They answer “find restaurants within 2 km” without scanning every row (PostGIS, Uber/Yelp-style nearby search).' },
        { type: 'p', text: '**Ring buffer** (circular buffer) is a fixed-size array with a read pointer and a write pointer that wrap around. No allocation, no shifting, perfectly cache-friendly. It is used for log buffers, audio/network packet queues, metrics windows (“last 60 seconds”), the Linux kernel’s io_uring, and high-throughput queues like the LMAX Disruptor.' },
        { type: 'code', lang: 'python', title: 'a tiny Bloom filter', code: `
import hashlib

class Bloom:
    def __init__(self, bits=1024, k=3):
        self.bits, self.k, self.arr = bits, k, bytearray(bits)

    def _idx(self, item):
        for i in range(self.k):                       # k different hash positions
            h = hashlib.sha256(f"{i}:{item}".encode()).hexdigest()
            yield int(h, 16) % self.bits

    def add(self, item):
        for i in self._idx(item):
            self.arr[i] = 1

    def might_contain(self, item):                    # False = definitely not; True = maybe
        return all(self.arr[i] for i in self._idx(item))` },
        {
          type: 'table',
          head: ['Structure', 'Fast at', 'Where you meet it'],
          rows: [
            ['Hash table', 'Exact lookup O(1)', 'Redis keys, caches, hash joins'],
            ['B+ tree', 'Lookups + range scans on disk', 'SQL indexes'],
            ['Skip list', 'Sorted data, concurrent updates', 'Redis sorted sets, memtables'],
            ['Trie', 'Prefix search', 'Autocomplete, IP routing'],
            ['Heap', 'Min/max, top-K', 'Schedulers, timers, priority queues'],
            ['LSM tree', 'High write throughput', 'Cassandra, RocksDB, Kafka-like stores'],
            ['Inverted index', 'Full-text search', 'Elasticsearch, Lucene'],
            ['R-tree / quadtree', 'Geo / spatial queries', 'PostGIS, maps, ride-hailing'],
            ['Bloom filter', 'Cheap “not present” checks', 'LSM reads, cache penetration defence'],
            ['Ring buffer', 'Fixed-size streaming', 'Log buffers, io_uring, Disruptor'],
          ],
        },
      ],
    },
    {
      title: 'Server types',
      optional: true,
      subtopics: ['Web server', 'Application server', 'Database server', 'Proxy server', 'Mail server', 'DNS server'],
      blocks: [
        { type: 'p', text: '“Server” means both a machine and a program that listens for requests. In diagrams the boxes are usually named by role. The same physical machine can play several roles, and one role is usually spread over many machines.' },
        {
          type: 'table',
          head: ['Type', 'What it does', 'Examples'],
          rows: [
            ['Web server', 'Serves static files over HTTP, terminates TLS, forwards dynamic requests', 'Nginx, Apache, Caddy'],
            ['Application server', 'Runs your business logic and produces dynamic responses', 'Node/Express, Gunicorn+Django, Tomcat, Spring Boot'],
            ['Database server', 'Stores data durably and answers queries', 'Postgres, MySQL, MongoDB'],
            ['Proxy server', 'Sits between clients and servers to filter, cache, route or hide them', 'Squid (forward), Nginx/Envoy/HAProxy (reverse)'],
            ['Mail server', 'Sends (SMTP) and stores/serves (IMAP/POP3) email', 'Postfix, Exchange, Amazon SES'],
            ['DNS server', 'Answers “what IP is this name?”', 'BIND, CoreDNS, Route 53, Cloudflare DNS'],
          ],
        },
        { type: 'p', text: 'A typical request touches several: a **DNS server** resolves the name, a **proxy / web server** (Nginx) terminates TLS and serves static files, an **application server** runs the code, and a **database server** stores the data. When it sends a receipt, the app hands the email to a **mail server** over SMTP. Knowing which role is failing narrows down debugging fast: a DNS error looks very different from a 502 from the proxy or a slow query on the DB server.' },
        { type: 'code', lang: 'nginx', title: 'one Nginx config, two roles: web server + reverse proxy', code: `
server {
  listen 443 ssl;
  location /static/ { root /var/www; }            # web server: serve files directly
  location /api/    { proxy_pass http://app:8000; } # proxy: forward to the application server
}` },
      ],
    },
  ],
  sde: [
    'When latency spikes, map it to the hierarchy: is the service hitting disk (page faults, cold DB pages), waiting on the network, or paused by GC? Check the matching metric before guessing.',
    'In Node.js or Python asyncio services, review code for **anything synchronous and slow** on the event loop (big JSON parse, sync crypto, sync file reads) and move it to a worker.',
    'Size thread pools and DB connection pools deliberately (cores for CPU work, Little’s Law for I/O work) instead of leaving framework defaults.',
    'In code review, look for shared mutable state across threads/goroutines without a lock, and for code that takes two locks; insist on a consistent lock order.',
    'Pick storage by its data structure: B+ tree databases for read-heavy relational data, LSM stores (Cassandra, RocksDB) for write-heavy firehoses, Elasticsearch for text, PostGIS for geo.',
    'Remember Base64 is not encryption and UTF-8 byte length ≠ character length when validating payload sizes, DB column lengths and tokens.',
    'Warm up JVM services (and set readiness probes accordingly) so JIT cold starts do not hit real users after every deploy.',
  ],
  project: 'Write an echo server three ways (thread-per-connection, thread pool, event loop) and load-test each.',
  tools: 'Read: Operating Systems: Three Easy Pieces (free)',
};

export default chapter;
