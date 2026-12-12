import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'networking',
  track: 'devops',
  order: 4,
  title: 'Networking',
  why: 'Most production issues are network issues: DNS, ports, TLS, routing.',
  level: 'Beginner',
  duration: '3 weeks',
  tldr:
    'Networking is how bytes get from one program to another. Data is wrapped in layers: your **HTTP** request goes inside a **TCP** segment (reliable delivery to a port), inside an **IP** packet (delivery to a machine), inside an Ethernet frame (delivery to the next hop). **DNS** turns names into IPs, **TLS** encrypts the connection, and routers, NAT, firewalls, proxies and load balancers decide where packets may go. Most “the service is down” incidents come down to one of: DNS, a closed port or firewall rule, a TLS problem, or a routing mistake.',
  analogy:
    'Sending a request is like posting a letter. You write the message (HTTP), put it in an envelope addressed to a person in a building (port), put that in a box addressed to the building (IP address), and the postal service (routers) moves the box hop by hop. DNS is the address book; TLS is a locked box only the recipient can open.',
  topics: [
    {
      title: 'Models',
      subtopics: ['OSI 7 layers', 'TCP/IP model', 'Encapsulation'],
      blocks: [
        { type: 'p', text: 'Network models split networking into **layers**, each solving one problem and relying on the layer below. That separation is why your HTTP code does not care whether you are on Wi-Fi or fibre. In daily work, layers give you a shared vocabulary: “is this an L4 or L7 problem?”, “it’s an L7 load balancer”.' },
        { type: 'h', text: 'OSI 7 layers' },
        {
          type: 'table',
          head: ['#', 'OSI layer', 'Job', 'Examples', 'Unit'],
          rows: [
            ['7', 'Application', 'What the program wants to say', 'HTTP, DNS, SSH, SMTP', 'message'],
            ['6', 'Presentation', 'Encoding, encryption, compression', 'TLS, JSON, gzip', '—'],
            ['5', 'Session', 'Managing conversations', 'TLS sessions, RPC sessions', '—'],
            ['4', 'Transport', 'Process-to-process delivery, ports, reliability', 'TCP, UDP', 'segment / datagram'],
            ['3', 'Network', 'Machine-to-machine across networks, routing', 'IP, ICMP', 'packet'],
            ['2', 'Data link', 'Delivery on one local network, MAC addresses', 'Ethernet, Wi-Fi, ARP', 'frame'],
            ['1', 'Physical', 'Bits as signals', 'Cables, radio, fibre', 'bit'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Mnemonic from layer 1 up: **P**lease **D**o **N**ot **T**hrow **S**ausage **P**izza **A**way.' },
        { type: 'h', text: 'TCP/IP model' },
        { type: 'p', text: 'OSI is a teaching model. The internet actually runs on the simpler **TCP/IP model** with four layers: **Application** (OSI 5–7 merged: HTTP, DNS, TLS), **Transport** (TCP/UDP), **Internet** (IP) and **Link** (OSI 1–2: Ethernet, Wi-Fi). People still say “L4” and “L7” using OSI numbers, so know both.' },
        { type: 'h', text: 'Encapsulation' },
        { type: 'p', text: '**Encapsulation** means each layer wraps the data from the layer above with its own **header** (a small block of addressing and control info), like envelopes inside boxes. The receiver unwraps them in reverse order. Each header is read only by its own layer: routers look at IP headers, load balancers at TCP or HTTP headers.' },
        {
          type: 'iso',
          scene: {
            title: 'Encapsulation: wrapping a GET request',
            nodes: [
              { id: 'app', kind: 'browser', x: 0, y: 1, label: 'App', sub: 'L7 HTTP', desc: 'Produces the message: `GET /cart HTTP/1.1` plus headers.' },
              { id: 'tcp', kind: 'box', x: 2.4, y: 1, label: 'TCP', sub: 'L4 + ports', color: 'blue', desc: 'Adds a TCP header: source port 51544, destination port 443, sequence numbers for reliability.' },
              { id: 'ip', kind: 'box', x: 4.8, y: 1, label: 'IP', sub: 'L3 + IPs', color: 'purple', desc: 'Adds an IP header: source IP 192.168.1.20, destination 93.184.216.34, TTL.' },
              { id: 'eth', kind: 'box', x: 7.2, y: 1, label: 'Ethernet', sub: 'L2 + MACs', color: 'orange', desc: 'Adds a frame header with MAC addresses for the next hop only (your router), plus a checksum trailer.' },
              { id: 'rtr', kind: 'lb', x: 7.2, y: 3.8, label: 'Router', desc: 'Strips the Ethernet frame, reads the IP header to choose the next hop, and wraps it in a new frame. It never needs to look at the HTTP inside.' },
              { id: 'srv', kind: 'server', x: 3.4, y: 4.4, label: 'Server', sub: 'unwraps L2→L7', desc: 'The destination removes each header in reverse order until the app sees the original HTTP request.' },
            ],
            edges: [{ from: 'app', to: 'tcp' }, { from: 'tcp', to: 'ip' }, { from: 'ip', to: 'eth' }, { from: 'eth', to: 'rtr' }, { from: 'rtr', to: 'srv' }],
            steps: [
              { title: 'Application data', text: 'The browser creates an HTTP request. It knows nothing about IPs or cables.', focus: ['app'], badges: [{ node: 'app', text: 'GET /cart', tone: 'info' }] },
              { title: 'Add TCP header', text: 'The OS adds a TCP header with ports and sequence numbers. Now it is a **segment**.', focus: ['app', 'tcp'], flows: [{ from: 'app', to: 'tcp', label: 'data' }], badges: [{ node: 'tcp', text: ':51544→:443', tone: 'info' }] },
              { title: 'Add IP header', text: 'An IP header adds source and destination addresses. Now it is a **packet**.', focus: ['tcp', 'ip'], flows: [{ from: 'tcp', to: 'ip', label: 'segment' }], badges: [{ node: 'ip', text: '→93.184.216.34', tone: 'info' }] },
              { title: 'Add Ethernet frame', text: 'The NIC wraps it in a **frame** addressed to the router’s MAC address and sends bits on the wire.', focus: ['ip', 'eth'], flows: [{ from: 'ip', to: 'eth', label: 'packet' }] },
              { title: 'Routers only read L3', text: 'Each router unwraps the frame, reads the IP destination, picks the next hop and re-wraps. The HTTP inside is untouched.', focus: ['eth', 'rtr'], flows: [{ from: 'eth', to: 'rtr', label: 'frame' }] },
              { title: 'Unwrap at the server', text: 'The server strips Ethernet, IP and TCP headers in turn; the web server receives exactly the bytes the browser sent.', focus: ['rtr', 'srv'], flows: [{ from: 'rtr', to: 'srv', label: 'packet', color: 'green' }], badges: [{ node: 'srv', text: 'GET /cart', tone: 'good' }] },
            ],
          },
        },
      ],
    },
    {
      title: 'IP addressing',
      subtopics: ['IPv4 & IPv6', 'Subnetting & CIDR', 'Public vs private IPs', 'NAT', 'DHCP'],
      blocks: [
        { type: 'p', text: 'Every network interface needs an **IP address** so packets can find it. Most cloud networking work (VPCs, subnets, security groups, Kubernetes pod ranges) is really IP addressing work, so this is worth getting comfortable with.' },
        { type: 'h', text: 'IPv4 & IPv6' },
        { type: 'p', text: '**IPv4** addresses are 32 bits, written as four numbers 0–255: `192.168.1.20`. That gives ~4.3 billion addresses, which ran out years ago. **IPv6** addresses are 128 bits written in hex: `2001:db8:85a3::8a2e:370:7334` (`::` means “a run of zeros”). IPv6 has enough addresses for every device to have its own public one, no NAT needed. Most systems run **dual-stack**: both at once. DNS returns IPv4 in `A` records and IPv6 in `AAAA` records.' },
        { type: 'h', text: 'Subnetting & CIDR' },
        { type: 'p', text: 'An IP address has two parts: a **network** part (which network) and a **host** part (which machine on it). **CIDR** notation (Classless Inter-Domain Routing) writes how many leading bits are the network: `10.0.1.0/24` means the first 24 bits are fixed, leaving 8 bits (256 addresses) for hosts. **Subnetting** is splitting a big range into smaller ones, e.g. a VPC `10.0.0.0/16` into many `/24` subnets, one per availability zone and tier.' },
        {
          type: 'table',
          head: ['CIDR', 'Addresses', 'Typical use'],
          rows: [
            ['`/32`', '1', 'A single host (firewall rule for one IP)'],
            ['`/28`', '16', 'Tiny subnet'],
            ['`/24`', '256', 'A typical subnet (`10.0.1.0`–`10.0.1.255`)'],
            ['`/16`', '65,536', 'A whole VPC'],
            ['`/0`', 'all', '`0.0.0.0/0` = “anywhere” (default route, open-to-world rule)'],
          ],
        },
        { type: 'code', lang: 'python', title: 'CIDR math without a calculator', code: `
import ipaddress
vpc = ipaddress.ip_network("10.0.0.0/16")
print(vpc.num_addresses)                     # 65536
subnets = list(vpc.subnets(new_prefix=24))   # carve into /24s
print(subnets[0], subnets[1])                # 10.0.0.0/24 10.0.1.0/24
print(ipaddress.ip_address("10.0.1.37") in subnets[1])   # True` },
        { type: 'callout', tone: 'warn', text: 'Plan CIDR ranges up front and never overlap them across VPCs, offices or Kubernetes pod ranges. Overlapping ranges cannot be peered or connected by VPN later, and fixing it means rebuilding networks.' },
        { type: 'h', text: 'Public vs private IPs' },
        { type: 'p', text: '**Public IPs** are globally unique and routable on the internet. **Private IPs** (RFC 1918) are reserved for internal networks, reused by everyone, and never routed on the internet: `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. Your laptop at home and a server in your company VPC can both be `10.0.1.5` without conflict. Also special: `127.0.0.1` (loopback, “this machine”) and `169.254.x.x` (link-local, e.g. the cloud metadata service at `169.254.169.254`).' },
        { type: 'h', text: 'NAT' },
        { type: 'p', text: '**NAT** (Network Address Translation) lets many machines with private IPs share one public IP. As a packet leaves, the NAT device rewrites the source address (and port) to its own public one and remembers the mapping; when the reply comes back, it rewrites the destination back to the private host. Outbound connections work; unsolicited inbound connections have no mapping and are dropped, which is also a basic security benefit. Your home router does this, and so does a cloud **NAT gateway** for private subnets.' },
        {
          type: 'iso',
          scene: {
            title: 'A private server downloads a package through NAT',
            caption: 'Private subnet → NAT gateway → internet, and the reply finds its way back.',
            nodes: [
              { id: 'app', kind: 'server', x: 0.6, y: 1, label: 'app server', sub: '10.0.2.15', desc: 'Lives in a private subnet: it has only a private IP and cannot be reached from the internet.' },
              { id: 'db', kind: 'db', x: 0.6, y: 3.6, label: 'database', sub: '10.0.2.40', desc: 'Also private. Same subnet, so the app talks to it directly without NAT.' },
              { id: 'nat', kind: 'gateway', x: 4, y: 2.2, label: 'NAT gateway', sub: 'public 52.1.2.3', color: 'orange', desc: 'Sits in a public subnet. Rewrites private source addresses to its public IP and keeps a translation table.' },
              { id: 'net', kind: 'cloud', x: 6.8, y: 2.2, label: 'Internet', desc: 'Only ever sees the NAT gateway’s public IP, never 10.0.2.15.' },
              { id: 'repo', kind: 'server', x: 9.4, y: 2.2, label: 'pypi.org', sub: '151.101.0.223', desc: 'The package server the app wants to download from.' },
            ],
            zones: [
              { id: 'priv', x: -0.4, y: 0, w: 2.2, d: 4.8, label: 'private 10.0.2.0/24', color: 'teal' },
              { id: 'pub', x: 3, y: 1.2, w: 2, d: 2, label: 'public subnet', color: 'orange' },
            ],
            edges: [{ from: 'app', to: 'db' }, { from: 'app', to: 'nat' }, { from: 'nat', to: 'net' }, { from: 'net', to: 'repo' }],
            steps: [
              { title: 'Local traffic needs no NAT', text: 'App → DB stays inside the subnet using private IPs. Fast, free and invisible to the internet.', focus: ['app', 'db'], flows: [{ from: 'app', to: 'db', label: '10.0.2.40:5432' }] },
              { title: 'Outbound request', text: 'The app runs `pip install`. Its route table says “anything not 10.0.0.0/16 → NAT gateway”.', focus: ['app', 'nat'], flows: [{ from: 'app', to: 'nat', label: 'src 10.0.2.15' }] },
              { title: 'Translate the source', text: 'The NAT gateway rewrites the source to `52.1.2.3:40001` and records `40001 ↔ 10.0.2.15:51544`.', focus: ['nat', 'net', 'repo'], flows: [{ from: 'nat', to: 'net', label: 'src 52.1.2.3' }, { from: 'net', to: 'repo' }], badges: [{ node: 'nat', text: 'map :40001', tone: 'info' }] },
              { title: 'Reply comes back', text: 'pypi.org replies to `52.1.2.3:40001`. NAT looks up the mapping and forwards to the private server.', focus: ['repo', 'net', 'nat', 'app'], flows: [{ from: 'repo', to: 'net', label: 'reply', color: 'green' }, { from: 'net', to: 'nat', color: 'green' }, { from: 'nat', to: 'app', label: 'dst 10.0.2.15', color: 'green' }], badges: [{ node: 'app', text: 'downloaded', tone: 'good' }] },
              { title: 'Inbound is blocked', text: 'A scanner tries to connect to `52.1.2.3:22`. There is no mapping for it, so NAT drops it. Private servers stay unreachable.', focus: ['net', 'nat'], flows: [{ from: 'net', to: 'nat', label: 'scan :22', color: 'red' }], badges: [{ node: 'nat', text: 'no mapping: DROP', tone: 'bad' }] },
            ],
          },
        },
        { type: 'h', text: 'DHCP' },
        { type: 'p', text: '**DHCP** (Dynamic Host Configuration Protocol) hands out IP configuration automatically when a machine joins a network: its IP address, subnet mask, default gateway and DNS servers, as a time-limited **lease**. It is a four-message exchange: **D**iscover (broadcast “anyone?”), **O**ffer, **R**equest, **A**cknowledge (DORA). Cloud VMs get their private IP this way too, which is why you rarely configure IPs by hand.' },
      ],
    },
    {
      title: 'Transport',
      subtopics: ['TCP vs UDP', '3-way handshake', 'Ports & sockets', 'Congestion basics'],
      blocks: [
        { type: 'p', text: 'IP gets a packet to the right **machine**. The transport layer gets it to the right **program** on that machine (via ports) and decides how careful to be about delivery.' },
        { type: 'h', text: 'TCP vs UDP' },
        {
          type: 'compare',
          items: [
            { title: 'TCP', points: ['Connection-based (handshake first)', 'Reliable: lost data is resent', 'Ordered: bytes arrive in sequence', 'Flow + congestion control', 'Used by HTTP/1.1, HTTP/2, SSH, databases'] },
            { title: 'UDP', points: ['No connection, just send datagrams', 'No retransmit, no ordering', 'Lower latency, tiny header', 'App handles loss if it cares', 'Used by DNS, video calls, games, QUIC (HTTP/3)'] },
          ],
        },
        { type: 'callout', tone: 'analogy', text: 'TCP is a phone call: you connect, confirm the other side is listening, and say “sorry, can you repeat that?”. UDP is shouting across a room: quick, but if someone missed a word, it is gone.' },
        { type: 'h', text: '3-way handshake' },
        { type: 'p', text: 'Before any data, TCP opens a connection with three packets: **SYN** (“I want to talk, my sequence starts at x”), **SYN-ACK** (“OK, mine starts at y, got x”), **ACK** (“got y”). That costs one full **round trip** (RTT) before the first byte of data, which is why connection reuse (keep-alive, pooling) matters for latency. Closing uses FIN/ACK in each direction.' },
        {
          type: 'iso',
          scene: {
            title: 'TCP handshake, data and close',
            nodes: [
              { id: 'c', kind: 'browser', x: 0.5, y: 2, label: 'Client', sub: '10.0.0.5:51544', desc: 'Picks a random high **ephemeral port** as its source port.' },
              { id: 'net', kind: 'cloud', x: 3.6, y: 2, label: 'Network', sub: 'RTT 40 ms', desc: 'Each crossing takes half a round-trip time. Handshake = 1 RTT before data flows.' },
              { id: 's', kind: 'server', x: 6.8, y: 2, label: 'Server', sub: 'listening :443', desc: 'Has a socket in LISTEN state on port 443, waiting for SYNs.' },
              { id: 'q', kind: 'queue', x: 6.8, y: 4.6, label: 'accept queue', desc: 'Completed handshakes wait here until the app calls `accept()`. If it overflows under load, new connections are dropped.' },
            ],
            edges: [{ from: 'c', to: 'net' }, { from: 'net', to: 's' }, { from: 's', to: 'q', dashed: true }],
            steps: [
              { title: 'SYN', text: 'The client sends SYN with its initial sequence number. State: SYN_SENT.', focus: ['c', 'net', 's'], flows: [{ from: 'c', to: 'net', label: 'SYN seq=x' }, { from: 'net', to: 's', label: 'SYN' }] },
              { title: 'SYN-ACK', text: 'The server replies with its own sequence number and acknowledges the client’s. State: SYN_RECEIVED.', focus: ['c', 'net', 's'], flows: [{ from: 's', to: 'net', label: 'SYN-ACK', color: 'teal' }, { from: 'net', to: 'c', label: 'ack=x+1', color: 'teal' }] },
              { title: 'ACK: established', text: 'The client acknowledges. Both sides are ESTABLISHED and the connection waits in the accept queue for the app.', focus: ['c', 's', 'q'], flows: [{ from: 'c', to: 's', label: 'ACK', color: 'green' }, { from: 's', to: 'q', label: 'conn' }], badges: [{ node: 's', text: 'ESTABLISHED', tone: 'good' }] },
              { title: 'Data with acks', text: 'Data flows as numbered segments. The receiver acks what it got; anything not acked in time is resent.', focus: ['c', 'net', 's'], flows: [{ from: 'c', to: 's', label: 'GET /' }, { from: 's', to: 'c', label: '200 + ACK', color: 'green' }] },
              { title: 'Close (FIN)', text: 'Each side sends FIN and gets an ACK. The side that closed first sits in TIME_WAIT for a while so late packets do not confuse a new connection.', focus: ['c', 's'], flows: [{ from: 'c', to: 's', label: 'FIN' }, { from: 's', to: 'c', label: 'FIN-ACK' }], badges: [{ node: 'c', text: 'TIME_WAIT', tone: 'warn' }] },
            ],
          },
        },
        { type: 'h', text: 'Ports & sockets' },
        { type: 'p', text: 'A **port** is a 16-bit number (0–65535) that identifies a program on a machine. Servers **listen** on well-known ports: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS, 5432 Postgres, 6379 Redis. Ports below 1024 need root to bind. Clients use random high **ephemeral** ports. A **socket** is the OS object a program uses to send and receive; a TCP connection is uniquely identified by the 4-tuple **(source IP, source port, destination IP, destination port)**, which is how one server port handles thousands of clients at once.' },
        { type: 'code', lang: 'python', title: 'a socket is just an fd you read and write', code: `
import socket
s = socket.create_connection(("example.com", 80), timeout=3)   # does the 3-way handshake
s.sendall(b"GET / HTTP/1.1\\r\\nHost: example.com\\r\\nConnection: close\\r\\n\\r\\n")
print(s.recv(200).decode())        # HTTP/1.1 200 OK ...
print(s.getsockname(), "->", s.getpeername())   # ('192.168.1.20', 51544) -> ('93.184.215.14', 80)` },
        { type: 'h', text: 'Congestion basics' },
        { type: 'p', text: 'If every sender blasted data as fast as possible, routers would overflow and drop packets for everyone. TCP **congestion control** makes each connection probe for available bandwidth: it starts slowly (**slow start**, doubling the amount in flight each round trip), and when it detects loss it cuts its sending rate and grows again gently. Modern algorithms like **CUBIC** (Linux default) and **BBR** (Google) differ in how they detect congestion. Practical effects: a fresh connection is slow for its first few round trips, and packet loss hurts throughput a lot, which is why long-lived, reused connections are faster.' },
      ],
    },
    {
      title: 'Application protocols',
      subtopics: ['HTTP/1.1, HTTP/2, HTTP/3', 'HTTPS & TLS handshake', 'DNS (records: A, AAAA, CNAME, MX, TXT, NS)', 'SSH, FTP/SFTP', 'SMTP/IMAP/POP3'],
      blocks: [
        { type: 'p', text: 'Application protocols are the “languages” programs speak on top of TCP or UDP. As a DevOps engineer you mostly deal with HTTP(S) and DNS, and occasionally SSH, file transfer and email.' },
        { type: 'h', text: 'HTTP/1.1, HTTP/2, HTTP/3' },
        { type: 'p', text: '**HTTP** is a request/response text protocol: a method (`GET`, `POST`…), a path, headers, an optional body, then a response with a status code (`200`, `301`, `404`, `500`…). The versions differ in how they use the connection underneath:' },
        {
          type: 'table',
          head: ['Version', 'Transport', 'Key idea', 'Problem it fixes'],
          rows: [
            ['HTTP/1.1 (1997)', 'TCP', 'Text, keep-alive connections, one request at a time per connection', 'HTTP/1.0 opened a new connection per request'],
            ['HTTP/2 (2015)', 'TCP + TLS', 'Binary, **multiplexing**: many requests interleaved on one connection, header compression', 'Browsers opening 6 connections and queuing requests'],
            ['HTTP/3 (2022)', '**QUIC** over UDP', 'Streams are independent; faster setup (TLS built in, 0-RTT resume); survives network changes', 'One lost TCP packet stalling all HTTP/2 streams (head-of-line blocking)'],
          ],
        },
        { type: 'code', lang: 'text', title: 'a raw HTTP/1.1 exchange', code: `
GET /api/orders/42 HTTP/1.1
Host: shop.com
Authorization: Bearer eyJhbGci...
Accept: application/json

HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: no-store

{"id": 42, "status": "shipped"}` },
        { type: 'h', text: 'HTTPS & TLS handshake' },
        { type: 'p', text: '**HTTPS** is HTTP inside **TLS** (Transport Layer Security). TLS gives three guarantees: **encryption** (nobody on the path can read it), **integrity** (nobody can modify it unnoticed) and **authentication** (you are really talking to `shop.com`, proven by a **certificate** signed by a trusted Certificate Authority). In TLS 1.3 the handshake takes one round trip after the TCP handshake.' },
        {
          type: 'iso',
          scene: {
            title: 'What happens when you type a URL: DNS → TCP → TLS → HTTP',
            nodes: [
              { id: 'b', kind: 'browser', x: 0, y: 2.4, label: 'Browser', desc: 'Wants `https://shop.com/cart`. Checks its own DNS cache and connection pool first.' },
              { id: 'res', kind: 'doc', x: 2.4, y: 0, label: 'DNS resolver', sub: '1.1.1.1 / VPC DNS', color: 'yellow', desc: 'Recursive resolver (your ISP, 1.1.1.1, or the cloud VPC resolver). Does the lookup work and caches answers for their TTL.' },
              { id: 'auth', kind: 'doc', x: 5.4, y: 0, label: 'Authoritative', sub: 'ns1.shop.com', color: 'yellow', desc: 'The DNS server that owns the `shop.com` zone (e.g. Route 53). The resolver reached it via the root and `.com` servers.' },
              { id: 'lb', kind: 'lb', x: 4.4, y: 3, label: 'Load balancer', sub: '203.0.113.10:443', desc: 'The IP DNS returned. Terminates TLS using the certificate for `shop.com`.' },
              { id: 'app', kind: 'server', x: 8, y: 3.8, label: 'App server', desc: 'Receives the decrypted HTTP request from the load balancer and builds the response.' },
              { id: 'ca', kind: 'lock', x: 1.6, y: 5, label: 'Trusted CAs', sub: 'built into OS', color: 'green', appear: 3, desc: 'The browser’s list of trusted Certificate Authorities. The server’s certificate must chain up to one of them.' },
            ],
            edges: [{ from: 'b', to: 'res' }, { from: 'res', to: 'auth' }, { from: 'b', to: 'lb' }, { from: 'lb', to: 'app' }, { from: 'b', to: 'ca', dashed: true }],
            steps: [
              { title: '1. DNS: name → IP', text: 'The resolver asks root → `.com` → `shop.com`’s authoritative server, then caches the `A` record for its TTL.', focus: ['b', 'res', 'auth'], flows: [{ from: 'b', to: 'res', label: 'shop.com A?' }, { from: 'res', to: 'auth', label: 'A?' }, { from: 'auth', to: 'res', label: '203.0.113.10', color: 'green' }] },
              { title: '2. TCP handshake', text: 'SYN, SYN-ACK, ACK to port 443. One round trip.', focus: ['b', 'lb'], flows: [{ from: 'b', to: 'lb', label: 'SYN' }, { from: 'lb', to: 'b', label: 'SYN-ACK' }], badges: [{ node: 'lb', text: '1 RTT', tone: 'info' }] },
              { title: '3. TLS: hello + certificate', text: 'Client Hello offers TLS versions, ciphers and a key share, plus **SNI** (the hostname). The server answers with its key share and certificate.', focus: ['b', 'lb'], flows: [{ from: 'b', to: 'lb', label: 'ClientHello+SNI' }, { from: 'lb', to: 'b', label: 'cert', color: 'teal' }] },
              { title: '4. Verify the certificate', text: 'The browser checks the cert is for `shop.com`, not expired, and chains to a trusted CA. Both sides derive the same session keys (Diffie-Hellman) without ever sending them.', focus: ['b', 'ca'], flows: [{ from: 'b', to: 'ca', label: 'chain ok?' }], badges: [{ node: 'b', text: '🔒 valid', tone: 'good' }] },
              { title: '5. Encrypted HTTP', text: 'Now `GET /cart` travels encrypted. The load balancer decrypts (TLS termination) and forwards to an app server.', focus: ['b', 'lb', 'app'], flows: [{ from: 'b', to: 'lb', label: 'GET /cart 🔒' }, { from: 'lb', to: 'app', label: 'GET /cart' }] },
              { title: '6. Response', text: 'The app returns `200 OK`; the browser renders and reuses this connection for the next requests, skipping steps 1–4.', focus: ['app', 'lb', 'b'], flows: [{ from: 'app', to: 'lb', label: '200', color: 'green' }, { from: 'lb', to: 'b', label: '200 OK', color: 'green' }], badges: [{ node: 'b', text: 'rendered', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'inspect a certificate', code: `
openssl s_client -connect shop.com:443 -servername shop.com </dev/null 2>/dev/null \\
  | openssl x509 -noout -subject -issuer -dates
# subject=CN = shop.com
# issuer=C = US, O = Let's Encrypt, CN = R11
# notAfter=Feb 20 10:12:01 2027 GMT     <- expiry: a classic outage cause` },
        { type: 'h', text: 'DNS (records: A, AAAA, CNAME, MX, TXT, NS)' },
        { type: 'p', text: '**DNS** (Domain Name System) is a distributed, cached database mapping names to data. A lookup goes from a **recursive resolver** to the **root** servers, then the **TLD** servers (`.com`), then the domain’s **authoritative** name servers. Every answer has a **TTL** (time to live) saying how long it may be cached, which is why DNS changes “take time to propagate”: old answers live until their TTL expires.' },
        {
          type: 'table',
          head: ['Record', 'Maps', 'Example'],
          rows: [
            ['**A**', 'Name → IPv4 address', '`shop.com A 203.0.113.10`'],
            ['**AAAA**', 'Name → IPv6 address', '`shop.com AAAA 2001:db8::10`'],
            ['**CNAME**', 'Name → another name (alias)', '`www.shop.com CNAME shop.com`; `cdn.shop.com CNAME d1x.cloudfront.net`'],
            ['**MX**', 'Domain → mail servers, with priority', '`shop.com MX 10 mx1.mailhost.com`'],
            ['**TXT**', 'Free text: ownership proofs, SPF/DKIM email auth', '`shop.com TXT "v=spf1 include:_spf.google.com ~all"`'],
            ['**NS**', 'Which servers are authoritative for the zone', '`shop.com NS ns1.awsdns-01.com`'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Lower a record’s TTL (e.g. to 60 s) a day **before** a migration, so the switch-over propagates in a minute instead of hours. Raise it again afterwards.' },
        { type: 'h', text: 'SSH, FTP/SFTP' },
        { type: 'p', text: '**SSH** (port 22) gives an encrypted remote shell and can tunnel other traffic (see the Linux chapter). **FTP** (ports 20/21) is the old file-transfer protocol: it sends passwords and data in **plain text** and uses awkward separate data connections, so avoid it. **SFTP** is file transfer over SSH: one encrypted connection, same keys as SSH. **FTPS** is FTP wrapped in TLS. Many partner integrations (banks, retailers) still exchange files via SFTP.' },
        { type: 'h', text: 'SMTP/IMAP/POP3' },
        { type: 'p', text: '**SMTP** (Simple Mail Transfer Protocol; ports 25 between servers, 587 for submission) **sends** email: your app submits mail to a relay (e.g. SES, SendGrid), which delivers it to the recipient’s server found via MX records. **IMAP** (993) and **POP3** (995) let mail clients **read** a mailbox: IMAP keeps mail on the server and syncs across devices; POP3 downloads and usually deletes it. Cloud providers often block outbound port 25 to prevent spam, which is a classic “why can’t my app send email?” cause.' },
      ],
    },
    {
      title: 'Network devices & concepts',
      subtopics: ['Router, switch, gateway', 'VLANs', 'Routing tables', 'Firewalls (iptables, nftables, ufw)', 'VPN (IPSec, WireGuard)'],
      blocks: [
        { type: 'p', text: 'Physical boxes have mostly become software in the cloud (route tables, security groups, VPN gateways), but they behave the same way, so the classic concepts still apply.' },
        { type: 'h', text: 'Router, switch, gateway' },
        {
          type: 'table',
          head: ['Device', 'Layer', 'What it does', 'Cloud equivalent'],
          rows: [
            ['**Switch**', 'L2', 'Connects devices **within** one local network, forwarding frames by MAC address', 'The subnet itself'],
            ['**Router**', 'L3', 'Connects **different** networks, forwarding packets by IP using a routing table', 'VPC route tables'],
            ['**Gateway**', 'L3+', 'The router a host sends traffic to when the destination is not local (“default gateway”); can also translate protocols', 'Internet gateway, NAT gateway'],
          ],
        },
        { type: 'h', text: 'VLANs' },
        { type: 'p', text: 'A **VLAN** (Virtual LAN) splits one physical switch into several isolated logical networks by tagging frames with a VLAN ID. Devices on VLAN 10 (say, office laptops) cannot reach VLAN 20 (servers) except through a router or firewall. It is how data centres segment traffic without separate cables, and the ancestor of cloud subnets and VPCs.' },
        { type: 'h', text: 'Routing tables' },
        { type: 'p', text: 'Every host and router has a **routing table**: a list of “for destinations in this range, send to that next hop via this interface”. The **most specific** matching route wins (`/24` beats `/16`), and `0.0.0.0/0` (default route) catches everything else. Most “can’t reach X” problems in a VPC are a missing or wrong route.' },
        { type: 'code', lang: 'bash', title: 'read a routing table', code: `
$ ip route
default via 10.0.1.1 dev eth0                 # everything else -> gateway 10.0.1.1
10.0.1.0/24 dev eth0 proto kernel src 10.0.1.15   # local subnet: send directly
172.17.0.0/16 dev docker0                     # Docker's bridge network

$ ip route get 8.8.8.8      # which route would a packet to 8.8.8.8 use?
8.8.8.8 via 10.0.1.1 dev eth0 src 10.0.1.15` },
        { type: 'h', text: 'Firewalls (iptables, nftables, ufw)' },
        { type: 'p', text: 'A **firewall** allows or drops traffic based on rules (source, destination, port, protocol, connection state). On Linux the kernel’s **netfilter** does the work; **iptables** is the classic tool to manage its rules, **nftables** is its modern replacement with cleaner syntax, and **ufw** (“uncomplicated firewall”, Ubuntu) is a friendly front end. Rules are checked in order; a good default is: drop all inbound, allow established connections, then allow specific ports. Docker and Kubernetes write lots of iptables rules themselves.' },
        { type: 'code', lang: 'bash', title: 'the same policy, three tools', code: `
# ufw
sudo ufw default deny incoming
sudo ufw allow 22/tcp && sudo ufw allow 443/tcp && sudo ufw enable

# iptables
iptables -A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
iptables -A INPUT -p tcp --dport 443 -j ACCEPT
iptables -P INPUT DROP                       # default policy: drop

# nftables
nft add rule inet filter input tcp dport { 22, 443 } accept` },
        { type: 'h', text: 'VPN (IPSec, WireGuard)' },
        { type: 'p', text: 'A **VPN** (Virtual Private Network) creates an encrypted tunnel so two networks (or a laptop and a network) can talk with private IPs as if they were connected directly. **IPSec** is the long-standing standard, used for **site-to-site** links like “office ↔ AWS VPC” and supported by every network vendor, but complex to configure. **WireGuard** is a modern, minimal VPN built into the Linux kernel: a few lines of config, public/private keys like SSH, and very fast. Tailscale is built on WireGuard.' },
        { type: 'code', lang: 'ini', title: 'WireGuard: the whole config', code: `
[Interface]
PrivateKey = <laptop-private-key>
Address = 10.100.0.2/32

[Peer]
PublicKey = <server-public-key>
Endpoint = vpn.company.com:51820
AllowedIPs = 10.0.0.0/16        # send VPC traffic through the tunnel` },
      ],
    },
    {
      title: 'Proxies & load balancing',
      subtopics: ['Forward vs reverse proxy', 'L4 vs L7 load balancing', 'CDN basics'],
      blocks: [
        { type: 'p', text: 'A **proxy** is a middleman that receives a request and makes it on someone’s behalf. Which side it represents changes everything.' },
        { type: 'h', text: 'Forward vs reverse proxy' },
        { type: 'p', text: 'A **forward proxy** sits in front of **clients** and represents them to the internet: corporate egress proxies, content filters, outbound allow-lists. Servers see the proxy’s IP, not the client’s. A **reverse proxy** sits in front of **servers** and represents them to clients: Nginx, HAProxy, Envoy, cloud load balancers. Clients think the proxy *is* the website. It terminates TLS, routes by path, caches, rate-limits and hides how many servers are behind it.' },
        {
          type: 'iso',
          scene: {
            title: 'Forward proxy vs reverse proxy',
            nodes: [
              { id: 'emp', kind: 'user', x: 0, y: 0.6, label: 'Employees', desc: 'Laptops inside the company network. Configured to send all web traffic through the proxy.' },
              { id: 'fp', kind: 'gateway', x: 2.6, y: 0.6, label: 'Forward proxy', sub: 'egress filter', color: 'purple', desc: 'Acts for the clients: checks allow-lists, logs, and makes requests on their behalf. Websites see its IP.' },
              { id: 'net', kind: 'cloud', x: 5.6, y: 1, label: 'Internet', desc: 'The public network in the middle.' },
              { id: 'rp', kind: 'gateway', x: 8, y: 1.2, label: 'Reverse proxy', sub: 'Nginx / LB', color: 'teal', desc: 'Acts for the servers: one public address, TLS termination, routing to many backends.' },
              { id: 's1', kind: 'server', x: 10.4, y: -0.4, label: 'api', sub: '/api/*', desc: 'Backend for API paths. Never exposed directly.' },
              { id: 's2', kind: 'server', x: 11, y: 2, label: 'web', sub: '/*', desc: 'Backend for everything else.' },
              { id: 'cust', kind: 'phone', x: 4.6, y: 4.4, label: 'Customer', desc: 'A user on their phone hitting `shop.com`.' },
            ],
            edges: [{ from: 'emp', to: 'fp' }, { from: 'fp', to: 'net' }, { from: 'net', to: 'rp' }, { from: 'cust', to: 'net' }, { from: 'rp', to: 's1' }, { from: 'rp', to: 's2' }],
            steps: [
              { title: 'Forward proxy: client side', text: 'An employee requests a site. The request goes to the forward proxy, which checks policy and fetches it on their behalf.', focus: ['emp', 'fp', 'net'], flows: [{ from: 'emp', to: 'fp', label: 'GET github.com' }, { from: 'fp', to: 'net', label: 'as proxy IP' }], badges: [{ node: 'fp', text: 'allowed', tone: 'good' }] },
              { title: 'Policy block', text: 'A request to a blocked site is refused at the proxy. Websites never see employees’ IPs either way.', focus: ['emp', 'fp'], flows: [{ from: 'emp', to: 'fp', label: 'GET blocked.io', color: 'red' }], badges: [{ node: 'fp', text: '403', tone: 'bad' }] },
              { title: 'Reverse proxy: server side', text: 'A customer hits `shop.com`. DNS points to the reverse proxy; the customer has no idea how many servers are behind it.', focus: ['cust', 'net', 'rp'], flows: [{ from: 'cust', to: 'net', label: 'GET /api/cart' }, { from: 'net', to: 'rp', label: 'HTTPS' }], badges: [{ node: 'rp', text: 'TLS terminated', tone: 'info' }] },
              { title: 'Route by path', text: 'The reverse proxy sends `/api/*` to the api servers and everything else to web.', focus: ['rp', 's1', 's2'], flows: [{ from: 'rp', to: 's1', label: '/api/cart' }] },
              { title: 'Backend failure hidden', text: 'If a web server dies, health checks remove it and traffic goes to the healthy ones. Clients never notice.', focus: ['rp', 's2', 's1'], down: ['s2'], flows: [{ from: 'rp', to: 's1', label: 'all traffic', color: 'green' }], badges: [{ node: 's2', text: 'unhealthy', tone: 'bad' }] },
            ],
          },
        },
        { type: 'h', text: 'L4 vs L7 load balancing' },
        { type: 'p', text: 'A **load balancer** spreads traffic across several servers. The layer it works at decides how smart it can be.' },
        {
          type: 'compare',
          items: [
            { title: 'L4 (transport)', points: ['Sees IPs and ports only', 'Forwards TCP/UDP connections as-is', 'Very fast, cheap, any protocol (databases, gRPC, MQTT)', 'Cannot route by URL or header', 'e.g. AWS NLB, HAProxy TCP mode, IPVS'] },
            { title: 'L7 (application)', points: ['Understands HTTP: path, host, headers, cookies', 'Routes `/api` vs `/static`, does retries, rewrites, auth', 'Terminates TLS, can add `X-Forwarded-For`', 'More CPU per request', 'e.g. AWS ALB, Nginx, Envoy, Traefik'] },
          ],
        },
        { type: 'p', text: 'Common balancing algorithms: **round robin** (take turns), **least connections** (send to the least busy), **IP hash** (same client → same server). Health checks remove dead servers automatically.' },
        { type: 'h', text: 'CDN basics' },
        { type: 'p', text: 'A **CDN** (Content Delivery Network) is a worldwide fleet of reverse-proxy caches (“edge” locations or PoPs). DNS sends each user to a nearby edge; if the edge has the file cached it answers in ~20 ms, otherwise it fetches from your **origin** once and caches it. CDNs cut latency, absorb traffic spikes and DDoS attacks, and offload your servers. Control what is cached with `Cache-Control` headers, and use versioned filenames (`app.3f9a.js`) so new deploys are picked up immediately.' },
      ],
    },
    {
      title: 'Troubleshooting tools',
      subtopics: ['ping, traceroute, mtr', 'dig, nslookup', 'curl, wget', 'ss / netstat', 'tcpdump, Wireshark', 'nmap', 'ip / ifconfig'],
      blocks: [
        { type: 'p', text: 'When “the site is not reachable”, work **up the layers**: Is the name resolving? Is there a route? Is the port open and listening? Is TLS valid? Does the app answer correctly? Each tool below answers one of those questions.' },
        {
          type: 'iso',
          scene: {
            title: 'Debugging “site not reachable”, layer by layer',
            nodes: [
              { id: 'me', kind: 'browser', x: 0, y: 2, label: 'Your shell', desc: 'Where you run the commands, ideally both from your laptop and from inside the same network as the server.' },
              { id: 'dns', kind: 'doc', x: 2.6, y: 0, label: 'DNS', sub: 'dig', color: 'yellow', desc: '`dig +short api.shop.com`: does the name resolve, and to the IP you expect?' },
              { id: 'fw', kind: 'firewall', x: 4.6, y: 2.6, label: 'Firewall / SG', sub: 'nc -zv :443', color: 'red', desc: 'Security group or iptables. A timeout (not “refused”) usually means a firewall is silently dropping packets.' },
              { id: 'srv', kind: 'server', x: 7.2, y: 2.6, label: 'Server', sub: 'ss -tlnp', desc: 'On the box: is the process listening, on the right port and interface (`0.0.0.0` vs `127.0.0.1`)?' },
              { id: 'tls', kind: 'lock', x: 6.4, y: 0, label: 'TLS / app', sub: 'curl -v', color: 'green', desc: '`curl -v` shows the TLS handshake, certificate errors, and the actual HTTP status.' },
            ],
            edges: [{ from: 'me', to: 'dns' }, { from: 'me', to: 'fw' }, { from: 'fw', to: 'srv' }, { from: 'me', to: 'tls', dashed: true }],
            steps: [
              { title: '1. Name resolution', text: '`dig +short api.shop.com` returns the expected IP. DNS is fine; if it returned nothing or an old IP, stop here.', focus: ['me', 'dns'], flows: [{ from: 'me', to: 'dns', label: 'dig' }, { from: 'dns', to: 'me', label: '203.0.113.10', color: 'green' }], badges: [{ node: 'dns', text: 'OK', tone: 'good' }] },
              { title: '2. Port reachable?', text: '`nc -zv 203.0.113.10 443` hangs and times out. Silence means packets are being **dropped**: suspect a firewall or security group.', focus: ['me', 'fw'], flows: [{ from: 'me', to: 'fw', label: 'SYN :443', color: 'red' }], badges: [{ node: 'fw', text: 'timeout', tone: 'bad' }] },
              { title: '3. Check the server', text: 'On the server, `ss -tlnp` shows the app listening on `127.0.0.1:443` only: it is not reachable from outside even with the firewall open.', focus: ['srv'], badges: [{ node: 'srv', text: '127.0.0.1 only', tone: 'warn' }] },
              { title: '4. Fix and retest', text: 'Open 443 in the security group and bind the app to `0.0.0.0`. Now `nc` says “succeeded”.', focus: ['me', 'fw', 'srv'], flows: [{ from: 'me', to: 'fw', label: 'SYN :443' }, { from: 'fw', to: 'srv', label: 'SYN', color: 'green' }], badges: [{ node: 'srv', text: 'listening', tone: 'good' }] },
              { title: '5. TLS and HTTP', text: '`curl -v https://api.shop.com/health` shows the certificate chain, expiry and finally `HTTP/2 200`. Every layer is now verified.', focus: ['me', 'tls'], flows: [{ from: 'me', to: 'tls', label: 'curl -v' }], badges: [{ node: 'tls', text: '200 OK', tone: 'good' }] },
            ],
          },
        },
        { type: 'h', text: 'ping, traceroute, mtr' },
        { type: 'p', text: '`ping` sends ICMP echo packets and reports round-trip time and loss: “is the host alive, how far away?” Many cloud hosts block ICMP, so no reply does not always mean down. `traceroute` lists every router hop to the destination, showing where packets stop. `mtr` combines both, continuously, with per-hop loss: the best tool to show your ISP or cloud provider *where* packets are lost.' },
        { type: 'h', text: 'dig, nslookup' },
        { type: 'p', text: '`dig` queries DNS and shows the full answer, including TTL and which server answered. `nslookup` is the older, simpler tool available on Windows too. Query a specific server with `@8.8.8.8` to compare what different resolvers see (useful during propagation).' },
        { type: 'h', text: 'curl, wget' },
        { type: 'p', text: '`curl` is the Swiss-army knife for HTTP: any method, headers, body, verbose TLS details, timing breakdown, and `--resolve` to test a server before DNS points to it. `wget` is mainly for downloading files (recursive, resumable).' },
        { type: 'h', text: 'ss / netstat' },
        { type: 'p', text: '`ss` (socket statistics) lists listening ports and connections with the owning process; `netstat` is its older predecessor with the same idea. `ss -tlnp` = **t**cp, **l**istening, **n**umeric, **p**rocess. Lots of connections in `TIME_WAIT` or `CLOSE_WAIT` point to connection-handling bugs.' },
        { type: 'h', text: 'tcpdump, Wireshark' },
        { type: 'p', text: '`tcpdump` captures raw packets on an interface, filtered by host, port or protocol: the ground truth when logs disagree. Save to a `.pcap` file and open it in **Wireshark**, a GUI that decodes every protocol layer and can follow a whole TCP stream. Great for “is the request even arriving?” and handshake problems.' },
        { type: 'h', text: 'nmap' },
        { type: 'p', text: '`nmap` scans hosts for open ports and the services behind them. Use it to verify that only the ports you intend are exposed (e.g. no database port open to the internet). Only scan machines you own or are authorised to test.' },
        { type: 'h', text: 'ip / ifconfig' },
        { type: 'p', text: '`ip` is the modern Linux tool for interfaces, addresses and routes: `ip a` (addresses), `ip r` (routes), `ip link` (interfaces up/down). `ifconfig` is the older, deprecated equivalent still found on macOS and old systems.' },
        { type: 'code', lang: 'bash', title: 'the troubleshooting toolkit', code: `
ping -c 4 api.shop.com                 # alive? latency? loss?
mtr -rwc 50 api.shop.com               # per-hop loss report
dig +short api.shop.com                # A record
dig @8.8.8.8 api.shop.com +noall +answer   # what Google DNS sees, with TTL
nslookup api.shop.com
curl -sv https://api.shop.com/health -o /dev/null      # TLS + status
curl --resolve api.shop.com:443:10.0.1.15 https://api.shop.com/   # test one server, bypass DNS
wget -c https://example.com/big.iso    # resumable download
ss -tlnp                               # what listens where (needs sudo for -p of others)
sudo tcpdump -i any -nn port 443 and host 10.0.1.15 -w cap.pcap   # capture for Wireshark
nmap -Pn -p 22,80,443,5432 203.0.113.10   # which ports are open?
ip a; ip r                             # my addresses and routes` },
        { type: 'callout', tone: 'key', text: '“Connection **refused**” = you reached the host but nothing listens on that port. “Connection **timed out**” = packets are dropped on the way (firewall, routing, wrong IP). That one distinction saves hours.' },
      ],
    },
  ],
  sde: [
    'Read error messages by layer: `NXDOMAIN` is DNS, “connection refused” means nothing is listening, a timeout means a firewall/route, “certificate has expired” is TLS, `502/504` means the proxy could not reach your app.',
    'Bind servers to `0.0.0.0` (not `127.0.0.1`) inside containers and VMs, and know which port the load balancer health check expects.',
    'Reuse connections: configure HTTP keep-alive and DB/HTTP client pools so each request does not pay TCP + TLS handshakes.',
    'Use `curl -v`, `curl --resolve` and `dig` to test a new deployment or certificate before (and right after) switching DNS; lower TTLs ahead of migrations.',
    'When designing a service, write down its ports, protocols and who must reach it; this becomes the security-group / firewall request and avoids last-minute surprises.',
    'Pick CIDR ranges for new VPCs, Docker networks and Kubernetes clusters that do not overlap existing ones, or peering and VPNs will be impossible later.',
    'Behind a reverse proxy, read the real client IP from `X-Forwarded-For` and the scheme from `X-Forwarded-Proto`, not from the socket.',
  ],
  project: 'Debug a \'site not reachable\' scenario: trace DNS, port, firewall and TLS step by step and document each command.',
  tools: 'Wireshark, dig, curl, tcpdump',
};

export default chapter;
