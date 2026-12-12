import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'networking',
  track: 'sd',
  order: 3,
  title: 'Networking & communication',
  why: 'Every distributed system talks over the network.',
  level: 'Beginner',
  duration: '1–2 weeks',
  tldr:
    'Every arrow in a system diagram is a network call, and every network call can be slow, lost, duplicated or reordered. This chapter walks up the stack: how packets find a machine (IP, ports, NAT), how a name becomes an address (DNS), how bytes become requests (TCP, UDP, HTTP/1.1, 2, 3, TLS), how servers push data to clients (WebSockets, SSE) and scale that to millions, how services call each other (gRPC), and the middle boxes in between (CDNs, proxies, gateways).',
  analogy:
    'The network is a postal system. IP addresses are street addresses, ports are apartment numbers, DNS is the phone book, TCP is registered mail (numbered, signed for, re-sent if lost), UDP is a postcard (cheap, no guarantee), a CDN is a local branch office holding copies of popular parcels, and a reverse proxy is the building’s front desk.',
  topics: [
    {
      title: 'Basics',
      subtopics: ['OSI & TCP/IP', 'TCP vs UDP (and UDP use cases: DNS, video, gaming)', 'IP, ports, sockets'],
      blocks: [
        { type: 'p', text: 'Networks are built in **layers**. Each layer solves one problem and relies on the layer below. The **OSI model** has 7 layers and is mostly a teaching vocabulary; the **TCP/IP model** has 4 and matches what actually runs. When someone says “an L4 load balancer” or “an L7 proxy”, they mean OSI layer numbers.' },
        {
          type: 'table',
          head: ['OSI layer', 'TCP/IP layer', 'Job', 'Examples'],
          rows: [
            ['7 Application (+6 presentation, 5 session)', 'Application', 'What the bytes mean', 'HTTP, DNS, gRPC, TLS, SMTP'],
            ['4 Transport', 'Transport', 'Process-to-process delivery, reliability', 'TCP, UDP, QUIC'],
            ['3 Network', 'Internet', 'Routing packets between networks', 'IP, ICMP'],
            ['2 Data link + 1 Physical', 'Link', 'Moving frames over one wire / Wi-Fi hop', 'Ethernet, Wi-Fi, MAC addresses'],
          ],
        },
        { type: 'p', text: '**IP, ports, sockets.** An **IP address** identifies a machine (network interface) on a network, e.g. `203.0.113.10`. A **port** (0–65535) identifies a program on that machine, e.g. 443 for HTTPS. A **socket** is one end of a connection, identified by IP + port; a TCP connection is uniquely identified by the 4-tuple (client IP, client port, server IP, server port). That is how one server port 443 can hold a million connections at once: every client side is different.' },
        { type: 'p', text: '**TCP vs UDP.** **TCP** gives you a reliable, ordered byte stream: it starts with a 3-way handshake, numbers every byte, waits for acknowledgements, re-sends lost packets, and slows down when the network is congested. **UDP** just sends individual datagrams: no handshake, no ordering, no retries. UDP wins when speed matters more than perfection or when the app handles loss itself: **DNS** (one small question, one answer; just ask again if lost), **video calls and live streaming** (a late frame is useless, skip it), **online gaming** (only the latest position matters), and QUIC/HTTP/3 (which builds its own reliability on top).' },
        {
          type: 'iso',
          scene: {
            title: 'TCP: handshake, ACKs and retransmits vs UDP: fire and forget',
            nodes: [
              { id: 'c', kind: 'browser', x: 0, y: 3, label: 'Client', sub: '10.0.0.5:51234', desc: 'The OS picks a random ephemeral source port for each new connection.' },
              { id: 'net', kind: 'cloud', x: 3.4, y: 3, label: 'Internet', sub: 'routers', desc: 'A chain of routers forwarding packets hop by hop. Packets can be dropped, delayed or reordered.' },
              { id: 's', kind: 'server', x: 6.8, y: 3, label: 'Web server', sub: ':443 (TCP)', desc: 'Listens on TCP port 443. Each accepted connection becomes its own socket.' },
              { id: 'g', kind: 'server', x: 6.8, y: 0.2, label: 'Game server', sub: ':7777 (UDP)', desc: 'Receives a stream of small UDP position updates, 30–60 per second per player.' },
            ],
            edges: [{ from: 'c', to: 'net' }, { from: 'net', to: 's' }, { from: 'net', to: 'g', dashed: true }],
            steps: [
              { title: '3-way handshake', text: 'Before any data, TCP sets up a connection: `SYN` → `SYN-ACK` → `ACK`. That costs one full round trip (e.g. 80 ms across a continent).', focus: ['c', 'net', 's'], flows: [{ from: 'c', to: 's', label: 'SYN' }, { from: 's', to: 'c', label: 'SYN-ACK' }], badges: [{ node: 's', text: '1 RTT', tone: 'info' }] },
              { title: 'Ordered data + ACKs', text: 'Data is split into numbered segments. The receiver ACKs what it got, so the sender knows what arrived and in which order.', focus: ['c', 'net', 's'], flows: [{ from: 'c', to: 's', label: 'seg 1,2,3' }, { from: 's', to: 'c', label: 'ACK 3', color: 'green' }] },
              { title: 'Loss → retransmit', text: 'Segment 4 is dropped by a busy router. No ACK arrives, so the sender re-sends it. Segments 5–6 wait in the receiver’s buffer until 4 arrives (ordering!).', focus: ['net', 's'], flows: [{ from: 'c', to: 'net', label: 'seg 4', color: 'red' }, { from: 'c', to: 's', label: 'resend 4', color: 'orange' }], badges: [{ node: 'net', text: 'dropped', tone: 'bad' }, { node: 's', text: '5,6 waiting', tone: 'warn' }] },
              { title: 'UDP: no handshake', text: 'The game client just sends datagrams to port 7777. No setup, no ACKs, no ordering: lowest possible latency.', focus: ['c', 'net', 'g'], flows: [{ from: 'c', to: 'g', label: 'pos x=10', speed: 0.8 }, { from: 'c', to: 'g', label: 'pos x=11', speed: 0.9 }] },
              { title: 'UDP loss is fine here', text: 'One update is lost. Nobody re-sends it: 16 ms later a newer position arrives anyway. Resending stale data would only add lag.', focus: ['net', 'g'], flows: [{ from: 'c', to: 'net', label: 'pos x=12', color: 'red' }, { from: 'c', to: 'g', label: 'pos x=13', color: 'green' }], badges: [{ node: 'g', text: 'skip x=12', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'TCP vs UDP sockets', code: `
import socket
# TCP: connect (handshake), then a reliable stream
t = socket.create_connection(("example.com", 80))
t.sendall(b"GET / HTTP/1.1\\r\\nHost: example.com\\r\\n\\r\\n")
print(t.recv(100))

# UDP: no connection, just send a datagram and hope
u = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
u.sendto(b"hello", ("127.0.0.1", 9999))   # no error even if nobody is listening` },
      ],
    },
    {
      title: 'Network fundamentals',
      subtopics: ['IPv4 vs IPv6', 'NAT', 'Common ports worth knowing', 'Unicast, broadcast, multicast, anycast', 'LAN, WAN, PAN, MAN', 'URL anatomy; URL vs URI vs URN'],
      blocks: [
        { type: 'p', text: '**IPv4 vs IPv6.** IPv4 addresses are 32 bits (`192.0.2.1`), about 4.3 billion in total, which ran out years ago. IPv6 addresses are 128 bits (`2001:db8::1`), enough to give every device a public address. IPv4 survives thanks to NAT; cloud providers now charge for public IPv4 addresses, which nudges new systems towards IPv6 or dual-stack (both).' },
        { type: 'p', text: '**NAT (network address translation)** lets many devices with private addresses (`10.x`, `172.16–31.x`, `192.168.x`) share one public IP. The router rewrites the source address and port of outgoing packets and remembers the mapping so replies find their way back. Side effect: outsiders cannot start a connection to a device behind NAT, which is why servers can’t “call” your laptop directly and why WebRTC needs tricks (STUN/TURN). In the cloud, a **NAT gateway** does this for private subnets.' },
        {
          type: 'iso',
          scene: {
            title: 'NAT: many private devices, one public IP',
            nodes: [
              { id: 'l1', kind: 'browser', x: 0, y: 0.6, label: 'Laptop', sub: '192.168.1.10', desc: 'Private address: meaningless outside the home/office network.' },
              { id: 'l2', kind: 'phone', x: 0, y: 4.4, label: 'Phone', sub: '192.168.1.11', desc: 'Another private device sharing the same public IP.' },
              { id: 'r', kind: 'lb', x: 2.8, y: 2.5, label: 'NAT router', sub: '203.0.113.7', desc: 'Has the only public IP. Keeps a translation table: private ip:port ↔ public port.' },
              { id: 'net', kind: 'cloud', x: 5.6, y: 2.5, label: 'Internet', desc: 'Only ever sees the public IP 203.0.113.7.' },
              { id: 'srv', kind: 'server', x: 8.4, y: 2.5, label: 'api.example.com', sub: '198.51.100.20', desc: 'Sees all requests as coming from 203.0.113.7 on different ports.' },
            ],
            zones: [{ id: 'home', x: -1, y: -0.4, w: 4.8, d: 5.8, label: 'private LAN 192.168.1.0/24', color: 'teal' }],
            edges: [{ from: 'l1', to: 'r' }, { from: 'l2', to: 'r' }, { from: 'r', to: 'net' }, { from: 'net', to: 'srv' }],
            steps: [
              { title: 'Private request', text: 'The laptop sends a packet from `192.168.1.10:5000` to the API. That source address cannot be routed on the internet.', flows: [{ from: 'l1', to: 'r', label: 'src .10:5000' }], focus: ['l1', 'r'] },
              { title: 'Rewrite source', text: 'The router replaces the source with its public IP and a free port: `203.0.113.7:40001`, and records `40001 → 192.168.1.10:5000`.', focus: ['r'], badges: [{ node: 'r', text: '40001 → .10:5000', tone: 'info' }] },
              { title: 'Out to the server', text: 'The server only sees `203.0.113.7:40001`. It replies to that address.', flows: [{ from: 'r', to: 'net', label: 'src .7:40001' }, { from: 'net', to: 'srv' }, { from: 'srv', to: 'net', label: 'reply', color: 'green' }] },
              { title: 'Translate back', text: 'The reply arrives at port 40001; the router looks up its table and forwards it to the laptop. The phone’s traffic uses a different public port, so they never mix.', flows: [{ from: 'net', to: 'r', color: 'green' }, { from: 'r', to: 'l1', label: 'to .10:5000', color: 'green' }, { from: 'l2', to: 'r', label: 'src .11:5000' }], badges: [{ node: 'r', text: '40002 → .11:5000', tone: 'info' }] },
              { title: 'Inbound is blocked', text: 'A stranger sends a packet to `203.0.113.7:6000`. There is no mapping, so it is dropped: NAT acts as an accidental firewall.', focus: ['net', 'r'], flows: [{ from: 'net', to: 'r', label: 'unsolicited', color: 'red' }], badges: [{ node: 'r', text: 'no mapping: drop', tone: 'bad' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Port', 'Protocol', 'Port', 'Protocol'],
          rows: [
            ['22', 'SSH', '443', 'HTTPS (and HTTP/3 over UDP)'],
            ['25 / 587', 'SMTP (mail sending)', '3306', 'MySQL'],
            ['53', 'DNS (UDP + TCP)', '5432', 'PostgreSQL'],
            ['80', 'HTTP', '6379', 'Redis'],
            ['123', 'NTP (time)', '9092', 'Kafka'],
            ['143 / 993', 'IMAP / IMAPS', '27017', 'MongoDB'],
          ],
        },
        { type: 'p', text: '**Unicast, broadcast, multicast, anycast** describe who receives a packet. **Unicast**: one sender → one receiver (almost all web traffic). **Broadcast**: one → everyone on the local network (DHCP “is there a server that can give me an IP?”, ARP). **Multicast**: one → everyone who joined a group (IPTV, stock-market feeds inside a datacenter). **Anycast**: the **same IP address is announced from many locations** and routers deliver each packet to the nearest one. Anycast is how `1.1.1.1`, `8.8.8.8`, root DNS servers and CDNs make one address fast everywhere and resilient to a site going down.' },
        { type: 'p', text: '**LAN, WAN, PAN, MAN** are network sizes. **PAN** (personal area network): your phone and earbuds over Bluetooth. **LAN** (local area network): one home, office or datacenter rack, very fast and low latency. **MAN** (metropolitan): a city-wide network, e.g. a campus or city fibre ring. **WAN** (wide area network): connects LANs across cities and continents; the internet is the biggest WAN. In system design, “same LAN/AZ” means sub-millisecond; “across the WAN” means tens to hundreds of milliseconds.' },
        { type: 'p', text: '**URL anatomy.** `https://user@shop.com:8443/products/42?color=red#reviews` breaks into scheme (`https`), user info, host (`shop.com`), port (`8443`), path (`/products/42`), query (`color=red`) and fragment (`#reviews`, never sent to the server). A **URI** is any identifier for a resource; a **URL** is a URI that tells you *where* and *how* to fetch it; a **URN** is a URI that names something permanently without a location, like `urn:isbn:0451450523`. Every URL is a URI; not every URI is a URL.' },
        { type: 'code', lang: 'python', title: 'parse a URL', code: `
from urllib.parse import urlparse, parse_qs
u = urlparse("https://user@shop.com:8443/products/42?color=red#reviews")
print(u.scheme, u.hostname, u.port, u.path)   # https shop.com 8443 /products/42
print(parse_qs(u.query), u.fragment)          # {'color': ['red']} reviews` },
      ],
    },
    {
      title: 'DNS',
      subtopics: ['Resolution flow', 'Record types', 'TTL & caching', 'Why DNS uses both UDP and TCP', 'Traffic routing policies: weighted, latency, geolocation, failover'],
      blocks: [
        { type: 'p', text: 'DNS (Domain Name System) is the internet’s phone book: it turns `api.shop.com` into an IP address. It is a giant, distributed, heavily cached database with no single server holding everything. Each level only knows who to ask next.' },
        {
          type: 'iso',
          scene: {
            title: 'DNS resolution: from name to IP, with caching',
            caption: 'The resolver does the legwork; every answer is cached for its TTL.',
            nodes: [
              { id: 'b', kind: 'browser', x: 0, y: 4, label: 'Browser + OS', sub: 'stub resolver', desc: 'Checks the browser cache, then the OS cache (and /etc/hosts), then asks the configured resolver.' },
              { id: 'r', kind: 'server', x: 3, y: 4, label: 'Resolver', sub: 'ISP / 1.1.1.1', desc: 'A recursive resolver: walks the hierarchy on your behalf and caches every answer.' },
              { id: 'root', kind: 'server', x: 6.4, y: 1.2, label: 'Root servers', sub: '13 names, anycast', desc: 'Know where every top-level domain’s servers are. Served by hundreds of anycast sites.' },
              { id: 'tld', kind: 'server', x: 6.4, y: 3.8, label: '.com TLD', desc: 'Knows which nameservers are authoritative for `shop.com`.' },
              { id: 'auth', kind: 'server', x: 6.4, y: 6.4, label: 'Authoritative', sub: 'ns1.shop.com', desc: 'The source of truth for `shop.com` records, e.g. Route 53 or Cloudflare DNS.' },
              { id: 'u2', kind: 'user', x: 0, y: 6.6, label: 'Another user', appear: 5, desc: 'Uses the same resolver a few minutes later.' },
            ],
            edges: [{ from: 'b', to: 'r' }, { from: 'r', to: 'root' }, { from: 'r', to: 'tld' }, { from: 'r', to: 'auth' }, { from: 'u2', to: 'r' }],
            steps: [
              { title: 'Local caches first', text: 'The browser and OS check their caches. Miss, so the OS asks its configured recursive resolver over UDP port 53.', focus: ['b', 'r'], flows: [{ from: 'b', to: 'r', label: 'api.shop.com?' }], badges: [{ node: 'b', text: 'cache MISS', tone: 'bad' }] },
              { title: 'Ask a root server', text: 'The resolver asks a root server. Root does not know the answer but replies with a **referral**: “ask the .com servers”.', focus: ['r', 'root'], flows: [{ from: 'r', to: 'root', label: '?' }, { from: 'root', to: 'r', label: 'try .com NS', color: 'orange' }] },
              { title: 'Ask the TLD', text: 'The .com servers reply with another referral: “shop.com is served by ns1.shop.com”.', focus: ['r', 'tld'], flows: [{ from: 'r', to: 'tld', label: '?' }, { from: 'tld', to: 'r', label: 'try ns1.shop.com', color: 'orange' }] },
              { title: 'Authoritative answer', text: 'The authoritative server returns the real record: `api.shop.com A 203.0.113.10 TTL 300`.', focus: ['r', 'auth'], flows: [{ from: 'r', to: 'auth', label: '?' }, { from: 'auth', to: 'r', label: 'A 203.0.113.10', color: 'green' }], badges: [{ node: 'auth', text: 'TTL 300 s', tone: 'info' }] },
              { title: 'Return and cache', text: 'The resolver caches every answer (root and TLD referrals for days, the A record for 300 s) and returns the IP to the browser, which caches it too.', focus: ['b', 'r'], flows: [{ from: 'r', to: 'b', label: '203.0.113.10', color: 'green' }], badges: [{ node: 'r', text: 'cached', tone: 'good' }] },
              { title: 'Next user: instant', text: 'Another user of the same resolver gets the answer from cache in ~1 ms; root, TLD and authoritative servers are never contacted until the TTL expires.', focus: ['u2', 'r'], flows: [{ from: 'u2', to: 'r', label: 'api.shop.com?' }, { from: 'r', to: 'u2', label: 'cached', color: 'green' }], badges: [{ node: 'r', text: 'HIT', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Record', 'Maps', 'Example'],
          rows: [
            ['A / AAAA', 'Name → IPv4 / IPv6 address', '`api.shop.com A 203.0.113.10`'],
            ['CNAME', 'Name → another name (alias)', '`www.shop.com CNAME shop.cdn.net`'],
            ['MX', 'Domain → mail server (with priority)', '`shop.com MX 10 mx1.mail.com`'],
            ['TXT', 'Free text: verification, SPF, DKIM', '`v=spf1 include:_spf.google.com ~all`'],
            ['NS', 'Which servers are authoritative', '`shop.com NS ns1.dnshost.com`'],
            ['SOA', 'Zone metadata (primary NS, serial, timers)', 'one per zone'],
            ['SRV', 'Service → host + port', '`_sip._tcp.shop.com SRV 10 5 5060 sip.shop.com`'],
            ['ALIAS / ANAME', 'CNAME-like at the zone apex (provider feature)', '`shop.com ALIAS my-lb.aws.com`'],
          ],
        },
        { type: 'p', text: '**TTL & caching.** Every record carries a TTL (time to live) in seconds, telling resolvers how long they may cache it. Long TTLs (hours) mean fewer lookups and resilience if your DNS provider has an outage; short TTLs (30–60 s) mean changes and failovers take effect quickly. Before a migration, lower the TTL a day in advance, switch, then raise it again. Some clients and old resolvers ignore TTLs, so expect a long tail of traffic to the old IP.' },
        { type: 'p', text: '**Why DNS uses both UDP and TCP.** Most queries are one small question and one small answer, so UDP avoids a handshake and is fastest. If a response is too big for a UDP packet (historically 512 bytes; larger with the EDNS extension), the server sets a “truncated” flag and the client retries over **TCP**. TCP is also used for **zone transfers** between primary and secondary DNS servers, and by DNS-over-TLS/HTTPS for privacy.' },
        { type: 'code', lang: 'bash', title: 'watch resolution yourself', code: `
dig api.github.com            # answer + TTL from your resolver
dig +trace api.github.com     # walk root -> TLD -> authoritative yourself
dig github.com MX +short      # mail servers
dig +tcp github.com           # force the query over TCP` },
        { type: 'p', text: '**Traffic routing policies.** Managed DNS (Route 53, Cloudflare, NS1) can return **different answers to different users**, turning DNS into a global load balancer. **Weighted**: send 90% to v1 and 10% to v2 (canaries, migrations). **Latency-based**: answer with the region that has the lowest measured latency from the user’s resolver. **Geolocation**: answer by the user’s country/continent (data residency, localised content). **Failover**: health checks watch the primary; if it fails, answer with the secondary.' },
        {
          type: 'iso',
          scene: {
            title: 'DNS as a global traffic router',
            nodes: [
              { id: 'eu', kind: 'user', x: 0, y: 1, label: 'User in Paris', desc: 'Resolver located in Europe.' },
              { id: 'us', kind: 'user', x: 0, y: 5.4, label: 'User in Ohio', desc: 'Resolver located in the US.' },
              { id: 'dns', kind: 'gateway', x: 3, y: 3.2, label: 'Managed DNS', sub: 'Route 53', desc: 'Evaluates routing policies and health checks for every query.' },
              { id: 'rEU', kind: 'lb', x: 6.6, y: 0.8, label: 'eu-west LB', desc: 'Load balancer in the EU region.' },
              { id: 'rUS', kind: 'lb', x: 6.6, y: 5.6, label: 'us-east LB', desc: 'Load balancer in the US region.' },
              { id: 'hc', kind: 'monitor', x: 9.2, y: 3.2, label: 'Health checks', desc: 'Probes `/healthz` in each region every 10 s from several locations.' },
            ],
            edges: [{ from: 'eu', to: 'dns' }, { from: 'us', to: 'dns' }, { from: 'dns', to: 'rEU', dashed: true }, { from: 'dns', to: 'rUS', dashed: true }, { from: 'hc', to: 'rEU', dashed: true }, { from: 'hc', to: 'rUS', dashed: true }],
            steps: [
              { title: 'Latency-based routing', text: 'Both users ask for `api.shop.com`. DNS answers each with the IP of the region closest (lowest latency) to them.', flows: [{ from: 'eu', to: 'dns', label: '?' }, { from: 'us', to: 'dns', label: '?' }, { from: 'dns', to: 'eu', label: 'EU IP', color: 'green' }, { from: 'dns', to: 'us', label: 'US IP', color: 'green' }] },
              { title: 'Traffic goes local', text: 'Paris talks to eu-west (~20 ms), Ohio to us-east (~15 ms) instead of crossing the Atlantic (~90 ms).', flows: [{ from: 'eu', to: 'rEU' }, { from: 'us', to: 'rUS' }], focus: ['eu', 'us', 'rEU', 'rUS'] },
              { title: 'Weighted canary', text: 'Weighted records can send 5% of answers to a new stack. Raise the weight as confidence grows; set it to 0 to roll back.', focus: ['dns', 'rEU', 'rUS'], badges: [{ node: 'rEU', text: 'weight 95', tone: 'info' }, { node: 'rUS', text: 'weight 5', tone: 'info' }] },
              { title: 'Region fails', text: 'eu-west’s health checks fail three times in a row. DNS marks it unhealthy.', down: ['rEU'], flows: [{ from: 'hc', to: 'rEU', label: 'GET /healthz', color: 'red' }], badges: [{ node: 'hc', text: 'EU unhealthy', tone: 'bad' }] },
              { title: 'Failover', text: 'New queries from Paris now get the US IP. Users already holding the EU IP keep failing until their cached record expires: this is why failover records use a **short TTL** (e.g. 60 s).', down: ['rEU'], flows: [{ from: 'dns', to: 'eu', label: 'US IP', color: 'orange' }, { from: 'eu', to: 'rUS', color: 'orange' }], badges: [{ node: 'rUS', text: 'serving all', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'warn', text: '“It’s always DNS.” Many outages are a bad record, an expired domain, or a TTL that kept users on a dead IP. Before a cut-over, lower TTLs ahead of time and check what `dig` returns from several resolvers.' },
      ],
    },
    {
      title: 'HTTP',
      subtopics: ['Methods & status codes', 'Important HTTP headers', 'HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC)', 'Head-of-line blocking', 'HTTPS & TLS', 'Keep-alive', 'Cookies'],
      blocks: [
        { type: 'p', text: 'HTTP is the request/response protocol of the web and of most APIs. A request has a **method**, a **path**, **headers** and an optional **body**; a response has a **status code**, headers and a body.' },
        {
          type: 'table',
          head: ['Method', 'Meaning', 'Safe?', 'Idempotent?'],
          rows: [
            ['GET', 'Read a resource', 'Yes', 'Yes'],
            ['POST', 'Create / trigger an action', 'No', 'No'],
            ['PUT', 'Replace a resource entirely', 'No', 'Yes'],
            ['PATCH', 'Partially update', 'No', 'Not necessarily'],
            ['DELETE', 'Remove', 'No', 'Yes'],
            ['HEAD / OPTIONS', 'Headers only / what is allowed (CORS preflight)', 'Yes', 'Yes'],
          ],
        },
        { type: 'p', text: 'Status codes are grouped by their first digit: **2xx** success (`200 OK`, `201 Created`, `204 No Content`), **3xx** redirect (`301` permanent, `302/307` temporary, `304 Not Modified`), **4xx** the client did something wrong (`400` bad input, `401` not authenticated, `403` not allowed, `404` not found, `409` conflict, `429` too many requests), **5xx** the server failed (`500` bug, `502` bad gateway: the proxy got a bad reply from upstream, `503` unavailable/overloaded, `504` gateway timeout).' },
        {
          type: 'table',
          head: ['Header', 'What it does'],
          rows: [
            ['`Host`', 'Which site on this IP you want (virtual hosting); required in HTTP/1.1'],
            ['`Content-Type` / `Accept`', 'Format of this body / formats the client wants (`application/json`)'],
            ['`Authorization`', 'Credentials, e.g. `Bearer <token>`'],
            ['`Cache-Control`, `ETag`, `If-None-Match`', 'Caching and conditional requests (→ `304`)'],
            ['`Cookie` / `Set-Cookie`', 'Client state sent back on every request'],
            ['`Content-Encoding` / `Accept-Encoding`', 'Compression (gzip, br)'],
            ['`X-Forwarded-For`, `traceparent`', 'Original client IP behind proxies; distributed trace ID'],
            ['`Idempotency-Key`, `Retry-After`', 'Safe retries; when to try again after 429/503'],
          ],
        },
        { type: 'p', text: '**HTTP/1.1 vs HTTP/2 vs HTTP/3.** **HTTP/1.1** (1997) is text, and one connection carries one request at a time; browsers open ~6 connections per host to get parallelism. **HTTP/2** (2015) is binary and **multiplexes** many requests as interleaved *streams* over one TCP connection, with header compression (HPACK). **HTTP/3** (2022) runs HTTP over **QUIC**, a transport built on UDP that has its own per-stream reliability and TLS 1.3 built in: faster connection setup (1 RTT, or 0 RTT on resume) and connections that survive switching from Wi-Fi to mobile data.' },
        { type: 'p', text: '**Head-of-line (HOL) blocking** is when one slow or lost item holds up everything behind it in a queue. HTTP/1.1 has it at the application level (a slow response blocks the next request on that connection). HTTP/2 fixes that but still suffers it at the **TCP** level: one lost packet stalls every stream, because TCP delivers bytes strictly in order. HTTP/3 removes it by making each QUIC stream independently reliable.' },
        {
          type: 'iso',
          scene: {
            title: 'Head-of-line blocking in HTTP/1.1, HTTP/2 and HTTP/3',
            caption: 'Each version removes one layer of “one slow thing blocks everything”.',
            nodes: [
              { id: 'b', kind: 'browser', x: 0, y: 3, label: 'Browser', desc: 'Needs index.html, app.css, app.js and hero.jpg.' },
              { id: 'tcp', kind: 'queue', x: 3.4, y: 3, label: 'TCP connection', sub: 'in-order bytes', vanish: 4, desc: 'Delivers bytes strictly in order. A missing packet blocks everything behind it.' },
              { id: 'quic', kind: 'queue', x: 3.4, y: 3, label: 'QUIC over UDP', sub: 'independent streams', appear: 4, desc: 'Each stream is reliable on its own. A lost packet only delays its own stream.' },
              { id: 's', kind: 'server', x: 6.8, y: 3, label: 'Web server', desc: 'Serves the page and its assets. One asset (hero.jpg) is large and slow to produce.' },
            ],
            edges: [{ from: 'b', to: 'tcp' }, { from: 'tcp', to: 's' }, { from: 'b', to: 'quic' }, { from: 'quic', to: 's' }],
            steps: [
              { title: 'HTTP/1.1: one at a time', text: 'On one connection, `GET app.css` must wait until the big `hero.jpg` response finishes. Browsers work around it with ~6 parallel connections (6 handshakes).', flows: [{ from: 'b', to: 'tcp', label: 'GET hero.jpg' }, { from: 'tcp', to: 's' }], badges: [{ node: 'b', text: 'css, js queued', tone: 'warn' }] },
              { title: 'HTTP/2: multiplexed streams', text: 'All four requests go out at once as streams 1, 3, 5, 7 on **one** connection. Response frames interleave, so small files are not stuck behind the big image.', flows: [{ from: 'b', to: 's', label: 'streams 1,3,5,7' }, { from: 's', to: 'b', label: 'css', color: 'green', speed: 1 }, { from: 's', to: 'b', label: 'img part', color: 'blue', speed: 1.4 }], badges: [{ node: 'tcp', text: '1 connection', tone: 'good' }] },
              { title: 'HTTP/2: TCP-level HOL', text: 'One TCP packet carrying part of the image is lost. TCP holds back **all** later bytes, including the complete CSS and JS frames, until the retransmit arrives.', flows: [{ from: 's', to: 'tcp', label: 'packet lost', color: 'red' }], badges: [{ node: 'tcp', text: 'all streams stalled', tone: 'bad' }, { node: 'b', text: 'waiting', tone: 'warn' }] },
              { title: 'Handshake cost', text: 'TCP + TLS 1.2 needs ~2–3 round trips before the first byte of HTTP. On a 100 ms mobile link that is 300 ms of nothing.', focus: ['b', 'tcp', 's'], flows: [{ from: 'b', to: 's', label: 'SYN, TLS…', color: 'orange' }], badges: [{ node: 'b', text: '2–3 RTT', tone: 'warn' }] },
              { title: 'HTTP/3: QUIC streams', text: 'Over QUIC, the same packet loss only delays the image stream. CSS and JS are delivered immediately because each stream is ordered independently.', flows: [{ from: 's', to: 'b', label: 'css ✓', color: 'green' }, { from: 's', to: 'b', label: 'js ✓', color: 'green', speed: 1.2 }, { from: 's', to: 'quic', label: 'img: resend', color: 'orange' }], badges: [{ node: 'quic', text: 'only img waits', tone: 'good' }] },
              { title: 'HTTP/3: faster setup', text: 'QUIC combines transport and TLS 1.3 handshakes: 1 RTT for new connections, 0 RTT when resuming. Connections also survive an IP change (Wi-Fi → 4G).', flows: [{ from: 'b', to: 'quic', label: '1-RTT hello', color: 'green' }, { from: 'quic', to: 's' }], badges: [{ node: 'b', text: '1 RTT', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**HTTPS & TLS.** HTTPS is HTTP inside a TLS-encrypted connection. TLS gives three things: **encryption** (eavesdroppers see gibberish), **integrity** (tampering is detected) and **authentication** (the server’s certificate, signed by a trusted certificate authority, proves you are really talking to `shop.com`). In the handshake the client and server agree on a cipher, the server presents its certificate, and both derive shared session keys using asymmetric crypto; after that, fast symmetric encryption is used. TLS 1.3 does this in one round trip. In most systems TLS terminates at the load balancer or CDN, and internal traffic may use mTLS (both sides present certificates).' },
        { type: 'p', text: '**Keep-alive.** Opening a TCP + TLS connection costs several round trips, so HTTP/1.1 keeps connections open by default (`Connection: keep-alive`) and reuses them for later requests. In service-to-service code this matters a lot: create **one** HTTP client with a connection pool and reuse it, rather than a new client per request.' },
        { type: 'p', text: '**Cookies** are small key-value pairs the server asks the browser to store (`Set-Cookie`) and the browser sends back on every matching request (`Cookie`). They carry session IDs, preferences and tracking IDs. Key attributes: `HttpOnly` (JavaScript cannot read it, protects against XSS theft), `Secure` (HTTPS only), `SameSite=Lax/Strict` (limits cross-site sending, protects against CSRF), `Max-Age`/`Expires`, `Domain` and `Path`.' },
        { type: 'code', lang: 'bash', title: 'see it all with curl', code: `
curl -v https://example.com            # TLS handshake, request + response headers
curl -I --http2 https://example.com    # HEAD request over HTTP/2
curl --http3 -I https://cloudflare.com # HTTP/3 (if your curl supports it)
# a session cookie as the server should send it:
# Set-Cookie: sid=abc123; HttpOnly; Secure; SameSite=Lax; Max-Age=86400` },
        { type: 'code', lang: 'python', title: 'keep-alive: reuse one client', code: `
import requests
session = requests.Session()          # pools and reuses TCP+TLS connections
for i in range(100):
    session.get(f"https://api.example.com/items/{i}")   # 1 handshake, not 100` },
      ],
    },
    {
      title: 'Real-time communication',
      subtopics: ['Short polling', 'Long polling', 'WebSockets', 'Server-Sent Events', 'WebRTC', 'Polling vs webhooks'],
      blocks: [
        { type: 'p', text: 'HTTP is client-driven: the server can only answer when asked. Chat, notifications, live scores and dashboards need the server to **push** data as soon as it exists. There are several ways to fake or achieve that, each with a different cost.' },
        {
          type: 'iso',
          scene: {
            title: 'Getting new messages: four ways',
            nodes: [
              { id: 'c', kind: 'browser', x: 0, y: 3, label: 'Browser', desc: 'Wants new chat messages as soon as they exist.' },
              { id: 's', kind: 'server', x: 3.6, y: 3, label: 'Chat server', desc: 'Receives new messages and must get them to the browser.' },
              { id: 'src', kind: 'queue', x: 7, y: 3, label: 'New messages', sub: 'arrive any time', desc: 'Messages from other users, arriving at unpredictable times.' },
              { id: 'p', kind: 'server', x: 7, y: 6.2, label: 'Partner server', appear: 5, desc: 'Another company’s backend that wants to know when something happens in your system.' },
            ],
            edges: [{ from: 'c', to: 's' }, { from: 'src', to: 's' }, { from: 's', to: 'p', dashed: true }],
            steps: [
              { title: 'Short polling', text: 'The browser asks “anything new?” every 2 s. Simple, works everywhere, but most responses are empty and a message can wait up to 2 s.', flows: [{ from: 'c', to: 's', label: 'GET /new', speed: 0.8 }, { from: 's', to: 'c', label: '[] empty', color: 'slate', speed: 0.8 }], badges: [{ node: 's', text: '95% empty', tone: 'warn' }] },
              { title: 'Long polling', text: 'The browser asks, and the server **holds** the request open until a message arrives (or ~30 s pass). Then the browser immediately asks again.', flows: [{ from: 'c', to: 's', label: 'GET /new (held)' }, { from: 'src', to: 's', label: 'msg' }, { from: 's', to: 'c', label: 'msg', color: 'green' }], badges: [{ node: 's', text: 'held open', tone: 'info' }] },
              { title: 'WebSocket', text: 'One HTTP request is **upgraded** to a persistent, two-way TCP connection. Either side can send small frames at any time with almost no overhead.', flows: [{ from: 'c', to: 's', label: 'Upgrade: websocket' }, { from: 's', to: 'c', label: '101 Switching', color: 'green' }], badges: [{ node: 'c', text: 'full duplex', tone: 'good' }] },
              { title: 'WebSocket: push both ways', text: 'Messages flow instantly in both directions on the same connection: typing indicators, chat, game moves.', flows: [{ from: 'src', to: 's' }, { from: 's', to: 'c', label: 'msg', color: 'green' }, { from: 'c', to: 's', label: 'typing…', color: 'blue' }] },
              { title: 'Server-Sent Events', text: 'A plain HTTP response that never ends: `Content-Type: text/event-stream`. Server → client only, auto-reconnects, works through proxies. Great for feeds, notifications, LLM token streaming.', flows: [{ from: 's', to: 'c', label: 'data: msg1', color: 'green' }, { from: 's', to: 'c', label: 'data: msg2', color: 'green', speed: 2 }], badges: [{ node: 'c', text: 'one-way', tone: 'info' }] },
              { title: 'Webhooks: server-to-server', text: 'Between backends, instead of the partner polling your API, you **POST** to their URL when an event happens (Stripe “payment succeeded”, GitHub “push”).', focus: ['s', 'p'], flows: [{ from: 's', to: 'p', label: 'POST /hooks/order', color: 'green' }, { from: 'p', to: 's', label: '200', color: 'slate' }] },
            ],
          },
        },
        { type: 'p', text: '**Short polling** is the simplest: a timer calling a normal endpoint. Fine for data that changes every few minutes, wasteful for chat. **Long polling** cuts empty responses and latency but ties up a request per client and needs care with timeouts and proxies. **WebSockets** (`ws://`, `wss://`) are the standard for two-way, low-latency traffic; the cost is stateful, long-lived connections that need special load-balancing (next topic). **Server-Sent Events (SSE)** are simpler than WebSockets when data only flows server → client and they reuse plain HTTP (and HTTP/2 multiplexing).' },
        { type: 'p', text: '**WebRTC** is for real-time audio, video and data **directly between browsers** (peer-to-peer), usually over UDP. A signalling server (often a WebSocket) helps peers exchange connection details; **STUN** servers tell each peer its public IP (because of NAT), and **TURN** servers relay media when a direct path is impossible. Used by Google Meet, Discord voice and file-sharing apps.' },
        { type: 'p', text: '**Polling vs webhooks.** Polling means “I keep asking you”; webhooks mean “you call me when something happens”. Webhooks are far more efficient and timely, but the receiver must expose a public HTTPS endpoint, verify the signature (HMAC) to know the call is genuine, respond fast (do the work async), and handle retries and duplicates idempotently. Many integrations do both: webhooks for speed, plus a periodic poll to catch anything missed.' },
        { type: 'code', lang: 'typescript', title: 'WebSocket vs SSE in the browser', code: `
// WebSocket: two-way
const ws = new WebSocket('wss://chat.example.com/ws');
ws.onmessage = (e) => render(JSON.parse(e.data));
ws.send(JSON.stringify({ type: 'msg', text: 'hi' }));

// SSE: server -> client only, auto-reconnects for you
const es = new EventSource('/notifications/stream');
es.onmessage = (e) => showToast(e.data);` },
        {
          type: 'table',
          head: ['Technique', 'Direction', 'Latency', 'Cost / complexity', 'Use for'],
          rows: [
            ['Short polling', 'Client pull', 'Up to interval', 'Many empty requests', 'Slow-changing status'],
            ['Long polling', 'Client pull (held)', 'Low', 'One held request per client', 'Fallback when WS blocked'],
            ['WebSocket', 'Both ways', 'Lowest', 'Stateful connections to scale', 'Chat, games, collaboration'],
            ['SSE', 'Server → client', 'Low', 'Plain HTTP, simple', 'Feeds, notifications, AI streaming'],
            ['WebRTC', 'Peer ↔ peer', 'Lowest (UDP)', 'Signalling + STUN/TURN', 'Voice / video calls'],
            ['Webhooks', 'Server → server', 'Low', 'Public endpoint, retries, signing', 'Integrations, payments'],
          ],
        },
      ],
    },
    {
      title: 'Scaling WebSockets',
      subtopics: ['Connection gateway servers', 'Sticky routing / connection registry', 'Pub/sub fan-out between servers', 'Heartbeats & reconnects', 'Millions of concurrent connections'],
      blocks: [
        { type: 'p', text: 'A stateless HTTP API scales by adding servers behind a load balancer. WebSockets are different: each connection is **pinned** to one server for hours. If Alice is connected to server 1 and Bob to server 2, how does Alice’s message reach Bob? The standard answer has three parts: dedicated gateway servers, a registry of who is connected where, and a pub/sub backbone between servers.' },
        { type: 'p', text: '**Connection gateway servers** do nothing but hold connections: authenticate on connect, keep the socket alive, and forward messages to/from backend services. Keeping business logic out of them means you can deploy the chat logic without dropping millions of sockets.' },
        {
          type: 'iso',
          scene: {
            title: 'Scaling WebSockets: registry + pub/sub fan-out',
            caption: 'Users on different gateway servers can still talk because servers talk to each other through pub/sub.',
            nodes: [
              { id: 'a', kind: 'phone', x: 0, y: 1.2, label: 'Alice', desc: 'Connected to gateway 1.' },
              { id: 'b', kind: 'browser', x: 0, y: 4.8, label: 'Bob', desc: 'Connected to gateway 2.' },
              { id: 'lb', kind: 'lb', x: 2.6, y: 3, label: 'Load balancer', sub: 'L4, long-lived', desc: 'Spreads new connections across gateways. Must allow very long idle timeouts.' },
              { id: 'g1', kind: 'gateway', x: 5.4, y: 1.2, label: 'Gateway 1', sub: '~500k sockets', desc: 'Holds WebSocket connections. Stateless apart from the sockets themselves.' },
              { id: 'g2', kind: 'gateway', x: 5.4, y: 5, label: 'Gateway 2', sub: '~500k sockets', desc: 'Another gateway. Any user may land on any gateway.' },
              { id: 'reg', kind: 'cache', x: 8.2, y: 0.8, label: 'Registry', sub: 'user → gateway', desc: 'Redis hash: `conn:bob = gw2`. Written on connect, deleted on disconnect, with a TTL refreshed by heartbeats.' },
              { id: 'ps', kind: 'queue', x: 8.2, y: 3.6, label: 'Pub/sub', sub: 'Redis / Kafka / NATS', desc: 'Each gateway subscribes to its own channel (`gw2`). Messages are published to the gateway that holds the recipient.' },
            ],
            zones: [{ id: 'gw', x: 4.4, y: 0, w: 2, d: 6.2, label: 'gateway tier', color: 'indigo' }],
            edges: [{ from: 'a', to: 'lb' }, { from: 'b', to: 'lb' }, { from: 'lb', to: 'g1' }, { from: 'lb', to: 'g2' }, { from: 'g1', to: 'reg' }, { from: 'g1', to: 'ps' }, { from: 'g2', to: 'ps' }],
            steps: [
              { title: 'Connect & register', text: 'Alice and Bob open WebSockets; the LB places them on different gateways. Each gateway records the user in the registry.', flows: [{ from: 'a', to: 'lb' }, { from: 'lb', to: 'g1' }, { from: 'b', to: 'lb' }, { from: 'lb', to: 'g2' }, { from: 'g1', to: 'reg', label: 'alice=gw1' }], badges: [{ node: 'reg', text: 'bob=gw2', tone: 'info' }] },
              { title: 'Alice sends', text: 'Alice sends “hi Bob” over her socket to gateway 1. Gateway 1 does not hold Bob’s connection.', focus: ['a', 'lb', 'g1'], flows: [{ from: 'a', to: 'g1', label: 'msg → bob' }] },
              { title: 'Look up & publish', text: 'Gateway 1 asks the registry where Bob is (`gw2`) and publishes the message to channel `gw2`. For a group chat it publishes once per gateway, not once per member.', focus: ['g1', 'reg', 'ps'], flows: [{ from: 'g1', to: 'reg', label: 'where is bob?' }, { from: 'g1', to: 'ps', label: 'PUBLISH gw2', color: 'purple' }] },
              { title: 'Fan-out & deliver', text: 'Gateway 2 is subscribed to `gw2`, receives the message and writes it to Bob’s socket. End-to-end: a few milliseconds.', focus: ['ps', 'g2', 'b'], flows: [{ from: 'ps', to: 'g2', label: 'msg', color: 'purple' }, { from: 'g2', to: 'b', label: 'hi Bob', color: 'green' }], badges: [{ node: 'b', text: 'delivered', tone: 'good' }] },
              { title: 'Heartbeats', text: 'Every ~30 s clients send a ping and gateways refresh the registry TTL. Silent connections (phone in a tunnel) are detected and cleaned up instead of leaking.', flows: [{ from: 'b', to: 'g2', label: 'ping', color: 'slate' }, { from: 'g2', to: 'b', label: 'pong', color: 'slate' }], badges: [{ node: 'reg', text: 'TTL refreshed', tone: 'info' }] },
              { title: 'Gateway dies → reconnect', text: 'Gateway 2 crashes. Its registry entries expire; Bob’s client reconnects **with jittered exponential backoff** (so 500k clients do not stampede at once), lands on gateway 1, re-registers and fetches missed messages.', down: ['g2'], flows: [{ from: 'b', to: 'lb', label: 'reconnect', color: 'orange' }, { from: 'lb', to: 'g1', color: 'orange' }, { from: 'g1', to: 'reg', label: 'bob=gw1' }], badges: [{ node: 'g1', text: '+Bob', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Sticky routing / connection registry.** Because a connection lives on one server, something must know “user → server”. Some systems use sticky routing (hash the user ID to pick the gateway, so the route is computable without a lookup); most keep an explicit **registry** in Redis or a similar store, which also gives you presence (“Bob is online”) for free.' },
        { type: 'p', text: '**Pub/sub fan-out between servers.** Gateways never talk to each other directly. Each subscribes to a channel (per gateway, per room or per user) on a pub/sub system: Redis pub/sub for simple cases, Kafka/NATS/Pulsar for durability and scale. A message in a 10,000-member room is published once per gateway that has members, and each gateway fans it out locally.' },
        { type: 'p', text: '**Heartbeats & reconnects.** TCP alone can take minutes to notice a dead peer, and NAT routers and load balancers silently drop idle connections. Periodic ping/pong frames keep the path warm and detect death fast. Clients must reconnect automatically with **exponential backoff and jitter**, resume from the last message ID they saw, and the server must tolerate duplicate deliveries.' },
        { type: 'code', lang: 'typescript', title: 'client reconnect with backoff + jitter', code: `
let attempt = 0;
function connect() {
  const ws = new WebSocket('wss://chat.example.com/ws?since=' + lastMsgId);
  ws.onopen = () => { attempt = 0; };
  ws.onclose = () => {
    const base = Math.min(30_000, 1000 * 2 ** attempt++);    // 1s, 2s, 4s ... max 30s
    setTimeout(connect, base / 2 + Math.random() * base / 2); // jitter spreads the herd
  };
}` },
        { type: 'p', text: '**Millions of concurrent connections.** An idle WebSocket costs mostly memory (tens of KB with tuned buffers), so one well-tuned server using an event loop (Go, Elixir/Erlang, Netty, Node) can hold hundreds of thousands to a few million. Limits you will hit: file descriptors (`ulimit -n`), ephemeral ports on the LB side, kernel socket buffers, and memory. Plan for **reconnect storms** after deploys: drain gateways slowly and stagger restarts.' },
        { type: 'callout', tone: 'sde', text: 'When designing a chat or notifications feature, draw the gateway tier separately from business services and answer three questions in the doc: where is the user → server mapping, how do messages cross servers, and what happens to clients when a gateway is redeployed?' },
      ],
    },
    {
      title: 'RPC',
      subtopics: ['gRPC & Protocol Buffers', 'Why gRPC uses HTTP/2', 'Thrift', 'RPC vs REST'],
      blocks: [
        { type: 'p', text: 'RPC (remote procedure call) makes calling another service look like calling a local function: `inventory.Reserve(item, qty)`. Generated client code (a *stub*) handles serialising the arguments, sending them over the network and decoding the result.' },
        { type: 'p', text: '**gRPC & Protocol Buffers.** gRPC is Google’s open-source RPC framework. You describe services and messages in a `.proto` file; the `protoc` compiler generates typed client and server code for Go, Java, Python, TypeScript and more. Messages are encoded with **Protocol Buffers**: a compact binary format where each field is identified by a number rather than a name, typically 3–10× smaller and much faster to parse than JSON.' },
        { type: 'code', lang: 'protobuf', title: 'inventory.proto', code: `
syntax = "proto3";

service Inventory {
  rpc Reserve(ReserveRequest) returns (ReserveReply);          // unary
  rpc WatchStock(StockQuery) returns (stream StockUpdate);     // server streaming
}

message ReserveRequest { string sku = 1; int32 qty = 2; }      // field numbers, not names, go on the wire
message ReserveReply   { bool ok = 1; string reservation_id = 2; }` },
        {
          type: 'iso',
          scene: {
            title: 'A gRPC call, end to end',
            nodes: [
              { id: 'proto', kind: 'doc', x: 3.8, y: 0.2, label: 'inventory.proto', sub: 'shared contract', desc: 'The single source of truth for the API. Both sides generate code from it.' },
              { id: 'a', kind: 'server', x: 0, y: 3, label: 'Order service', desc: 'Calls `inventory.Reserve(sku, 2)` as if it were a local function.' },
              { id: 'stub', kind: 'code', x: 2.6, y: 3, label: 'Client stub', sub: 'generated', desc: 'Serialises the request to protobuf bytes, adds deadline and metadata headers.' },
              { id: 'h2', kind: 'queue', x: 5.2, y: 3, label: 'HTTP/2 conn', sub: 'many streams', desc: 'One long-lived connection; each RPC is its own stream, so hundreds of calls run concurrently.' },
              { id: 'b', kind: 'server', x: 7.8, y: 3, label: 'Inventory svc', sub: 'server stub', desc: 'The generated server stub decodes protobuf and calls your handler.' },
            ],
            edges: [{ from: 'proto', to: 'stub', dashed: true }, { from: 'proto', to: 'b', dashed: true }, { from: 'a', to: 'stub' }, { from: 'stub', to: 'h2' }, { from: 'h2', to: 'b' }],
            steps: [
              { title: 'Contract first', text: 'Both teams generate code from the same `.proto`. Type mismatches are caught at compile time, not in production.', focus: ['proto', 'stub', 'b'], flows: [{ from: 'proto', to: 'stub', label: 'protoc' }, { from: 'proto', to: 'b', label: 'protoc' }] },
              { title: 'Call looks local', text: '`stub.Reserve({sku, qty: 2}, deadline=200ms)`. The stub encodes it to ~10 bytes of protobuf (the JSON would be ~40).', focus: ['a', 'stub'], flows: [{ from: 'a', to: 'stub', label: 'Reserve()' }], badges: [{ node: 'stub', text: '10 bytes', tone: 'good' }] },
              { title: 'Multiplexed over HTTP/2', text: 'The call becomes a `POST /Inventory/Reserve` stream on an existing HTTP/2 connection. Other calls share it in parallel: no new handshake.', focus: ['stub', 'h2', 'b'], flows: [{ from: 'stub', to: 'h2', label: 'stream 41' }, { from: 'stub', to: 'h2', label: 'stream 43', speed: 1.3 }, { from: 'h2', to: 'b' }] },
              { title: 'Reply', text: 'The server decodes, runs the handler, and replies on the same stream with a status code and protobuf body.', flows: [{ from: 'b', to: 'h2', label: 'ok=true', color: 'green' }, { from: 'h2', to: 'stub', color: 'green' }, { from: 'stub', to: 'a', color: 'green' }] },
              { title: 'Deadlines & streaming', text: 'The 200 ms deadline travels with the call; if it passes, both sides cancel work. HTTP/2 streams also allow server-streaming and bi-directional streaming RPCs.', focus: ['h2', 'b'], flows: [{ from: 'b', to: 'h2', label: 'update 1', color: 'purple' }, { from: 'b', to: 'h2', label: 'update 2', color: 'purple', speed: 2 }], badges: [{ node: 'b', text: 'deadline 200 ms', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Why gRPC uses HTTP/2.** It needs exactly what HTTP/2 provides: **multiplexing** (many concurrent calls on one connection, no per-call handshake), **binary framing** (efficient for binary protobuf), **bi-directional streaming** (long-lived streams in both directions), **header compression** (metadata like auth tokens is cheap), and **flow control** per stream. The downside: browsers cannot speak raw gRPC, so web clients use gRPC-Web or a REST/JSON gateway, and L4 load balancers balance *connections* not calls, so you need an L7-aware balancer (Envoy) or client-side balancing.' },
        { type: 'p', text: '**Thrift** is Facebook’s (now Apache) equivalent: an IDL to define services and structs, code generation for many languages, and pluggable binary protocols and transports. It predates gRPC and is still used in older large systems (and inside some databases like Cassandra’s old interface and HBase). Conceptually it is the same idea as gRPC + protobuf.' },
        {
          type: 'compare',
          items: [
            { title: 'REST (JSON over HTTP)', points: ['Resources + HTTP verbs', 'Human-readable, curl-friendly', 'Works in every browser and tool', 'Loosely typed; contracts via OpenAPI', 'Best for public APIs and web clients'] },
            { title: 'RPC (gRPC)', points: ['Actions/functions on services', 'Binary, compact, fast', 'Strong types and generated clients', 'Streaming built in', 'Best for internal service-to-service calls'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'Common pattern: **REST/JSON at the edge** (browsers, partners), **gRPC inside** (service to service). Always set a deadline on every RPC; a call without a timeout is a future outage.' },
      ],
    },
    {
      title: 'CDN',
      subtopics: ['Push vs pull CDN', 'Edge caching', 'Cache headers', 'How CDNs replicate content', 'CDN for live streaming', 'Edge compute'],
      blocks: [
        { type: 'p', text: 'A CDN (content delivery network) is a fleet of servers in hundreds of cities (*points of presence*, POPs or edges) that cache your content close to users. Light in fibre crosses the Atlantic in ~35 ms one way; no amount of code can beat that, but serving from a POP 10 ms away avoids it. CDNs also absorb traffic spikes and DDoS attacks, and terminate TLS near the user.' },
        { type: 'p', text: '**Push vs pull CDN.** With a **pull** CDN, you point the CDN at your origin; the first request for a file at each edge is a miss, the edge fetches it from the origin and caches it per its headers. Zero upload work, but the first user per edge pays the latency. With a **push** CDN, you upload content to the CDN’s storage ahead of time (e.g. at deploy). Good for large, rarely changing files (installers, video) and predictable launches, but you manage uploads and storage.' },
        {
          type: 'iso',
          scene: {
            title: 'Pull vs push CDN',
            nodes: [
              { id: 'u1', kind: 'user', x: 0, y: 1, label: 'User Mumbai', desc: 'Nearest POP is Mumbai.' },
              { id: 'u2', kind: 'user', x: 0, y: 5, label: 'User London', desc: 'Nearest POP is London.' },
              { id: 'e1', kind: 'cdn', x: 2.6, y: 1, label: 'Edge Mumbai', sub: 'POP', desc: 'CDN server in Mumbai. Cache starts empty for a new file.' },
              { id: 'e2', kind: 'cdn', x: 2.6, y: 5, label: 'Edge London', sub: 'POP', desc: 'CDN server in London.' },
              { id: 'o', kind: 'server', x: 6.4, y: 3, label: 'Origin', sub: 'us-east-1', desc: 'Your web server or S3 bucket. Far from most users.' },
              { id: 'ci', kind: 'pipeline', x: 6.4, y: 0.2, label: 'Deploy job', appear: 4, desc: 'At release time, uploads (pushes) new files to the CDN and purges old ones.' },
            ],
            edges: [{ from: 'u1', to: 'e1' }, { from: 'u2', to: 'e2' }, { from: 'e1', to: 'o' }, { from: 'e2', to: 'o' }, { from: 'ci', to: 'e1', dashed: true }, { from: 'ci', to: 'e2', dashed: true }],
            steps: [
              { title: 'Pull: first request misses', text: 'A Mumbai user asks for `/app.3f9c.js`. The Mumbai edge has never seen it: MISS. It fetches from the origin in Virginia (~200 ms).', flows: [{ from: 'u1', to: 'e1', label: 'GET app.js' }, { from: 'e1', to: 'o', label: 'MISS → fetch', color: 'orange' }], badges: [{ node: 'e1', text: 'MISS', tone: 'bad' }] },
              { title: 'Edge caches it', text: 'The origin replies with `Cache-Control: public, max-age=31536000, immutable`. The edge stores it and serves the user.', flows: [{ from: 'o', to: 'e1', label: 'max-age=1y', color: 'green' }, { from: 'e1', to: 'u1', color: 'green' }], badges: [{ node: 'e1', text: 'stored', tone: 'good' }] },
              { title: 'Next users hit', text: 'Every later Mumbai user gets it from the edge in ~15 ms. The origin never sees those requests.', focus: ['u1', 'e1'], flows: [{ from: 'u1', to: 'e1', label: 'GET' }, { from: 'e1', to: 'u1', label: 'HIT 15 ms', color: 'green' }], badges: [{ node: 'e1', text: 'HIT', tone: 'good' }] },
              { title: 'Other edges are separate', text: 'London has its own cache, so its first request also misses (pull CDNs fill each edge lazily). Many CDNs add a regional “shield” tier so only one fetch reaches the origin.', flows: [{ from: 'u2', to: 'e2', label: 'GET' }, { from: 'e2', to: 'o', label: 'MISS', color: 'orange' }], badges: [{ node: 'e2', text: 'MISS', tone: 'bad' }] },
              { title: 'Push: upload ahead', text: 'With a push CDN, the deploy job uploads new files to the CDN before release. No user ever pays the miss; you pay in upload effort and storage.', focus: ['ci', 'e1', 'e2'], flows: [{ from: 'ci', to: 'e1', label: 'upload' }, { from: 'ci', to: 'e2', label: 'upload' }], badges: [{ node: 'e2', text: 'pre-warmed', tone: 'good' }] },
              { title: 'Purge on change', text: 'For mutable URLs (e.g. `/index.html`) the deploy also calls the CDN purge API. For fingerprinted files (`app.3f9c.js`) there is nothing to purge: a new build gets a new name.', focus: ['ci', 'e1', 'e2'], flows: [{ from: 'ci', to: 'e1', label: 'PURGE /', color: 'red' }, { from: 'ci', to: 'e2', label: 'PURGE /', color: 'red' }] },
            ],
          },
        },
        { type: 'p', text: '**Edge caching** works for more than images: whole HTML pages, API responses that are the same for everyone (product listings, prices for anonymous users), even short-lived responses (cache for 1–5 s to absorb a spike). Cache keys default to the URL; adding headers or cookies to the key (via `Vary`) fragments the cache, so keep personalised data out of cached responses.' },
        {
          type: 'table',
          head: ['Header', 'Meaning'],
          rows: [
            ['`Cache-Control: public, max-age=300`', 'Anyone (browser, CDN) may cache for 300 s'],
            ['`Cache-Control: s-maxage=60`', 'Shared caches (CDN) use 60 s; browsers use `max-age`'],
            ['`Cache-Control: private, no-store`', 'Never cache in a CDN (personal data) / anywhere'],
            ['`stale-while-revalidate=30`', 'Serve stale for 30 s while refreshing in the background'],
            ['`ETag` + `If-None-Match`', 'Revalidate cheaply: `304 Not Modified` instead of the full body'],
            ['`Vary: Accept-Encoding`', 'Keep separate cached copies per compression type'],
          ],
        },
        { type: 'p', text: '**How CDNs replicate content.** Most content is replicated **lazily** (pull, per edge) through a hierarchy: edge → regional mid-tier / origin shield → origin. Popular objects naturally end up everywhere; rare ones only where requested. Routing users to the nearest POP is done with **anycast** IPs and/or **GeoDNS**. Push CDNs and storage-backed CDNs replicate eagerly to their storage tier instead.' },
        { type: 'p', text: '**CDN for live streaming.** Live video is chopped into small segments (2–6 s files) plus a playlist (HLS `.m3u8` / DASH `.mpd`). The encoder pushes segments to the origin; viewers’ players repeatedly fetch the playlist and the next segment. Because millions of viewers request the **same** segment within seconds, the CDN serves almost all of them from edge cache, and request coalescing at the edge ensures only one fetch per segment goes back to the origin. Lower latency formats use shorter, partial segments.' },
        { type: 'p', text: '**Edge compute** runs your code on the CDN’s servers (Cloudflare Workers, Lambda@Edge, Fastly Compute, Vercel Edge Functions). Useful for redirects, A/B test bucketing, auth token checks, geo-based personalisation, image resizing and serving simple APIs from cache-like stores at the edge, all without a round trip to your origin.' },
        { type: 'code', lang: 'typescript', title: 'edge function: geo redirect without touching the origin', code: `
export default {
  async fetch(req: Request): Promise<Response> {
    const country = req.headers.get('cf-ipcountry');        // set by the CDN
    if (country === 'DE') return Response.redirect('https://shop.com/de', 302);
    return fetch(req);                                       // otherwise go to cache/origin
  },
};` },
      ],
    },
    {
      title: 'Proxies',
      subtopics: ['Forward proxy', 'Reverse proxy', 'Load balancer vs reverse proxy vs API gateway'],
      blocks: [
        { type: 'p', text: 'A proxy is a server that sits in the middle and makes requests on someone else’s behalf. The difference between the two main kinds is **whose side it is on**.' },
        { type: 'p', text: 'A **forward proxy** acts for **clients**: the client is configured to send its traffic through it, and websites see the proxy’s IP, not the client’s. Uses: corporate egress filtering and logging, caching for an office, bypassing geo-blocks, and giving private servers controlled internet access (an egress proxy). A **reverse proxy** acts for **servers**: clients think they are talking to the real site, but the proxy receives the request and forwards it to one of many hidden backends. Uses: TLS termination, load balancing, caching, compression, request buffering, and shielding backends from the internet (Nginx, HAProxy, Envoy, Traefik).' },
        {
          type: 'iso',
          scene: {
            title: 'Forward proxy vs reverse proxy (vs API gateway)',
            nodes: [
              { id: 'c1', kind: 'user', x: 0, y: 0.6, label: 'Employee 1', desc: 'Inside the corporate network.' },
              { id: 'c2', kind: 'user', x: 0, y: 4.4, label: 'Employee 2', desc: 'Inside the corporate network.' },
              { id: 'fp', kind: 'gateway', x: 2.8, y: 2.5, label: 'Forward proxy', sub: 'company egress', desc: 'Every outbound request leaves through here. Can block sites, log traffic and cache.' },
              { id: 'net', kind: 'cloud', x: 5.4, y: 2.5, label: 'Internet', desc: 'Sees only the forward proxy’s IP for the employees, and only the reverse proxy’s IP for the site.' },
              { id: 'rp', kind: 'lb', x: 7.8, y: 2.6, label: 'Reverse proxy', sub: 'shop.com', desc: 'The public face of the site. Terminates TLS, picks a backend, caches, compresses.' },
              { id: 's1', kind: 'server', x: 10.4, y: 0, label: 'Backend A', desc: 'Private server, no public IP.' },
              { id: 's2', kind: 'server', x: 10.6, y: 2.6, label: 'Backend B', desc: 'Private server, no public IP.' },
            ],
            zones: [
              { id: 'corp', x: -0.9, y: -0.5, w: 4.8, d: 6, label: 'corporate network', color: 'teal' },
              { id: 'dc', x: 6.8, y: -1, w: 4.8, d: 4.8, label: 'shop.com datacenter', color: 'blue' },
            ],
            edges: [{ from: 'c1', to: 'fp' }, { from: 'c2', to: 'fp' }, { from: 'fp', to: 'net' }, { from: 'net', to: 'rp' }, { from: 'rp', to: 's1' }, { from: 'rp', to: 's2' }],
            steps: [
              { title: 'Forward proxy: hides clients', text: 'Employees’ requests all leave through the forward proxy. The internet sees one company IP; the proxy can block `gambling.com` and log everything.', focus: ['c1', 'c2', 'fp', 'net'], flows: [{ from: 'c1', to: 'fp', label: 'GET shop.com' }, { from: 'c2', to: 'fp', label: 'GET bad.site', color: 'red' }, { from: 'fp', to: 'net' }], badges: [{ node: 'fp', text: 'blocked bad.site', tone: 'warn' }] },
              { title: 'Reverse proxy: hides servers', text: 'The request reaches `shop.com`, which is really the reverse proxy. Clients never learn how many backends exist or where they are.', focus: ['net', 'rp'], flows: [{ from: 'net', to: 'rp', label: 'HTTPS' }], badges: [{ node: 'rp', text: 'TLS ends here', tone: 'info' }] },
              { title: 'Load balancing', text: 'The reverse proxy forwards to a healthy backend, spreading load. If Backend A dies, traffic quietly shifts to B.', focus: ['rp', 's1', 's2'], flows: [{ from: 'rp', to: 's2', label: 'HTTP' }], down: ['s1'], badges: [{ node: 's2', text: 'healthy', tone: 'good' }] },
              { title: 'Caching & buffering', text: 'It can answer cached pages itself, compress responses, and buffer slow clients so backends are not tied up by a slow mobile connection.', focus: ['rp'], flows: [{ from: 'rp', to: 'net', label: 'cached page', color: 'green' }], badges: [{ node: 'rp', text: 'HIT', tone: 'good' }] },
              { title: 'API gateway = smart reverse proxy', text: 'An API gateway is a reverse proxy specialised for APIs: it also authenticates tokens, rate-limits per API key, routes `/orders` vs `/users` to different services, and transforms requests.', focus: ['rp', 's1', 's2'], flows: [{ from: 'rp', to: 's1', label: '/orders' }, { from: 'rp', to: 's2', label: '/users' }], badges: [{ node: 'rp', text: 'auth · 429 · route', tone: 'info' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['', 'Load balancer', 'Reverse proxy', 'API gateway'],
          rows: [
            ['Main job', 'Spread traffic across identical servers', 'Front door for web servers', 'Front door for APIs / microservices'],
            ['Layer', 'L4 (TCP) or L7 (HTTP)', 'L7', 'L7'],
            ['Typical features', 'Health checks, algorithms', 'TLS, caching, compression, LB', 'Auth, rate limits, routing, API keys, transforms, analytics'],
            ['Examples', 'AWS NLB/ALB, HAProxy', 'Nginx, Envoy, Traefik', 'Kong, AWS API Gateway, Apigee'],
          ],
        },
        { type: 'p', text: 'In practice the categories overlap: Nginx is a reverse proxy that load-balances, AWS ALB is a load balancer with path routing, and Kong is built on Nginx. Ask “what job is this box doing here?” rather than “what is it called?”.' },
      ],
    },
    {
      title: 'Email delivery',
      optional: true,
      subtopics: ['SMTP & MX records', 'SPF, DKIM, DMARC', 'IMAP / POP3'],
      blocks: [
        { type: 'p', text: 'Your app sends password resets, receipts and alerts by email, and getting them into the inbox (not spam) is a real engineering problem. **SMTP** (Simple Mail Transfer Protocol) is how mail is sent and relayed between servers. To deliver to `bob@gmail.com`, the sending server looks up the **MX records** of `gmail.com` in DNS (which mail servers accept mail for that domain, with priorities) and connects to one on port 25. Apps usually hand mail to a provider (Amazon SES, SendGrid, Postmark) over SMTP or an HTTP API on port 587.' },
        { type: 'p', text: 'Anyone can write `From: ceo@yourbank.com`, so receivers check three DNS-based proofs. **SPF**: a TXT record listing which servers may send for your domain. **DKIM**: the sender signs each message with a private key; the public key is published in DNS so receivers can verify it was not altered. **DMARC**: a policy record telling receivers what to do when SPF/DKIM fail (`none`, `quarantine`, `reject`) and where to send reports. Missing these is the #1 reason transactional email lands in spam.' },
        { type: 'code', lang: 'bash', title: 'the DNS records behind email', code: `
dig shop.com MX +short                     # 10 inbound-smtp.us-east-1.amazonaws.com.
dig shop.com TXT +short                    # "v=spf1 include:amazonses.com -all"
dig sel1._domainkey.shop.com TXT +short    # DKIM public key
dig _dmarc.shop.com TXT +short             # "v=DMARC1; p=reject; rua=mailto:dmarc@shop.com"` },
        { type: 'p', text: '**IMAP / POP3** are how users *read* mail. **POP3** downloads messages to one device and usually deletes them from the server (old-style). **IMAP** keeps mail on the server and syncs folders and read-state across all your devices, which is what every modern mail app uses. Sending is always SMTP; reading is IMAP (or a provider’s HTTP API, like Gmail’s).' },
        { type: 'callout', tone: 'sde', text: 'Send product email from a subdomain (`mail.shop.com`) via a provider, set SPF + DKIM + DMARC on day one, and send asynchronously through a queue with retries so a slow mail API never slows down signup.' },
      ],
    },
    {
      title: 'Browser & frontend performance',
      optional: true,
      subtopics: ['How browsers render pages', 'Core Web Vitals & website performance metrics', 'Frontend performance optimisation (lazy load, bundling, compression)'],
      blocks: [
        { type: 'p', text: '**How browsers render pages.** The browser downloads HTML and parses it into the **DOM** (a tree of elements). CSS is parsed into the **CSSOM**. Together they form the **render tree**, then **layout** computes sizes and positions, **paint** fills pixels, and **composite** stacks layers on the GPU. A `<script>` without `defer`/`async` pauses HTML parsing until it downloads and runs, and CSS blocks rendering, which is why those two are called *render-blocking* resources.' },
        { type: 'p', text: '**Core Web Vitals** are Google’s user-centred metrics (they also affect search ranking): **LCP** (Largest Contentful Paint, when the main content appears; good < 2.5 s), **INP** (Interaction to Next Paint, how quickly the page responds to clicks; good < 200 ms), and **CLS** (Cumulative Layout Shift, how much things jump around; good < 0.1). Other useful metrics: **TTFB** (time to first byte, a backend + network number), FCP (first contentful paint) and total blocking time.' },
        {
          type: 'list',
          items: [
            '**Lazy load** images and components below the fold (`loading="lazy"`, dynamic `import()`), so the first screen loads first.',
            '**Bundling & code-splitting**: bundle modules to cut request count, but split per route so users only download the code for the page they are on; tree-shake unused code.',
            '**Compression**: serve text with Brotli or gzip (often 70–80% smaller); serve images as WebP/AVIF at the right size.',
            '**Caching**: fingerprinted file names + `Cache-Control: immutable`, served from a CDN.',
            '**Critical path**: inline critical CSS, `defer` scripts, `preload` the hero image and fonts, `preconnect` to API/CDN origins.',
            '**Reserve space** for images and ads (width/height) to avoid layout shift (CLS).',
          ],
        },
        { type: 'code', lang: 'html', title: 'small tags, big wins', code: `
<link rel="preconnect" href="https://cdn.shop.com">
<link rel="preload" as="image" href="/hero.avif">
<script src="/app.3f9c.js" defer></script>               <!-- does not block parsing -->
<img src="/p/42.webp" width="400" height="300" loading="lazy" alt="product">` },
        { type: 'callout', tone: 'tip', text: 'Open Chrome DevTools → Lighthouse or the Performance panel. A slow **TTFB** is a backend problem; a fast TTFB with slow LCP is a frontend problem (render-blocking assets, huge images, too much JS).' },
      ],
    },
  ],
  sde: [
    'Debug connectivity by layer: `dig` (DNS) → `nc -vz host 443` / `curl -v` (TCP + TLS) → HTTP status and headers → app logs. Most “the API is down” tickets end at one of these.',
    'Read status codes precisely in incidents: `502` means the proxy got a bad upstream response, `504` means upstream timed out, `503` means overloaded or no healthy backends; each points to a different box.',
    'Reuse HTTP clients/connection pools and set explicit timeouts and deadlines on every outbound call (REST or gRPC).',
    'Before a migration or failover drill, lower DNS TTLs a day ahead and verify answers from several resolvers.',
    'Choose the real-time technique deliberately: SSE for one-way feeds and AI token streaming, WebSockets for two-way chat/collab, webhooks for partner integrations; document reconnect and fan-out strategy for WebSockets.',
    'Set correct `Cache-Control` headers and fingerprinted asset names so the CDN does the work; never let personalised responses be cached publicly.',
    'Use gRPC with a shared `.proto` repo for internal service calls and REST/JSON (with OpenAPI) for public and browser-facing APIs.',
    'Use Chrome DevTools’ Network tab (timing breakdown: DNS, connect, TLS, TTFB, download) and Wireshark/`tcpdump` when you need to see what actually went over the wire.',
  ],
  project: 'Build a tiny chat with WebSockets and compare it to long polling.',
  tools: 'Wireshark, curl, Chrome DevTools',
};

export default chapter;
