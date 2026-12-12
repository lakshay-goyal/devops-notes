import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'service-mesh',
  track: 'devops',
  order: 17,
  title: 'Service mesh & advanced networking',
  why: 'Traffic control, mTLS and visibility between microservices.',
  level: 'Advanced',
  duration: '2 weeks',
  tldr:
    'Once you have dozens of microservices, every team re-implements the same network chores: encryption, retries, timeouts, canary routing, metrics. A **service mesh** moves those chores out of application code into a layer of proxies that a central control plane configures. An **API gateway** does the same job at the edge, for traffic coming in from the internet. **Service discovery** is how any of them find out where a service lives right now.',
  analogy:
    'A mesh is like giving every office in a building its own receptionist. Employees just hand over a letter addressed to “Billing”. The receptionists know where Billing sits today, seal the envelope, resend it if it gets lost, and log every delivery. The API gateway is the security desk at the front door.',
  topics: [
    {
      title: 'Service mesh concepts',
      subtopics: ['Sidecar vs sidecar-less (ambient)', 'Traffic splitting', 'Retries/timeouts at mesh level', 'mTLS everywhere'],
      blocks: [
        { type: 'p', text: 'A service mesh has two halves. The **data plane** is a set of proxies (usually Envoy, or Linkerd’s own Rust proxy) that every service-to-service request passes through. The **control plane** (e.g. `istiod`) does not touch traffic; it hands each proxy its configuration and its identity certificate. Your application keeps making plain `http://orders/...` calls; the proxies add the clever bits.' },
        {
          type: 'iso',
          scene: {
            title: 'Sidecars doing mTLS, a 90/10 split and retries',
            caption: 'The app code never changes: everything here is proxy configuration.',
            zones: [
              { id: 'pw', x: -0.6, y: 1, w: 3.6, d: 2, label: 'pod: web', color: 'slate' },
              { id: 'p1z', x: 4.2, y: -0.4, w: 4, d: 2, label: 'pod: checkout v1', color: 'blue' },
              { id: 'p2z', x: 4.2, y: 2.8, w: 4, d: 2, label: 'pod: checkout v2', color: 'purple' },
            ],
            nodes: [
              { id: 'web', kind: 'container', x: 0, y: 2, label: 'web app', desc: 'Your frontend service. It calls `http://checkout/pay` and knows nothing about TLS, retries or versions.' },
              { id: 'wp', kind: 'gateway', x: 2.4, y: 2, label: 'Envoy sidecar', color: 'teal', desc: 'A proxy injected into the same pod. iptables rules redirect all outbound traffic through it.' },
              { id: 'p1', kind: 'gateway', x: 5, y: 0.6, label: 'Envoy v1', color: 'teal', desc: 'Inbound sidecar of checkout v1. Terminates mTLS, checks the caller’s identity, forwards over localhost.' },
              { id: 'a1', kind: 'container', x: 7.4, y: 0.6, label: 'checkout v1', color: 'blue', desc: 'The stable version currently serving most traffic.' },
              { id: 'p2', kind: 'gateway', x: 5, y: 3.8, label: 'Envoy v2', color: 'teal', desc: 'Inbound sidecar of the new version.' },
              { id: 'a2', kind: 'container', x: 7.4, y: 3.8, label: 'checkout v2', color: 'purple', desc: 'The canary: a new release we want to test on a slice of real traffic.' },
              { id: 'cp', kind: 'k8s', x: 1.6, y: 5.6, label: 'istiod', sub: 'control plane', desc: 'Reads routing rules (VirtualService, DestinationRule) and pushes them to every proxy over xDS. Also acts as a certificate authority.' },
            ],
            edges: [
              { from: 'web', to: 'wp' }, { from: 'wp', to: 'p1' }, { from: 'wp', to: 'p2' }, { from: 'p1', to: 'a1' }, { from: 'p2', to: 'a2' },
              { from: 'cp', to: 'wp', dashed: true }, { from: 'cp', to: 'p2', dashed: true },
            ],
            steps: [
              { title: 'App makes a plain call', text: 'The web app sends an ordinary HTTP request. Inside the pod, iptables quietly redirects it to the sidecar proxy.', focus: ['web', 'wp'], flows: [{ from: 'web', to: 'wp', label: 'GET /pay' }] },
              { title: 'Identities handed out', text: 'istiod gives each proxy a short-lived certificate whose identity is the workload’s service account (a SPIFFE ID such as `spiffe://cluster/ns/shop/sa/web`), and rotates it every day.', focus: ['cp', 'wp', 'p1', 'p2'], flows: [{ from: 'cp', to: 'wp', label: 'cert + config' }, { from: 'cp', to: 'p2', label: 'cert' }], badges: [{ node: 'cp', text: 'CA', tone: 'info' }] },
              { title: 'mTLS between proxies', text: 'The two sidecars do a mutual TLS handshake: both sides prove who they are, and the traffic is encrypted. The app containers still talk plain HTTP over localhost.', focus: ['wp', 'p1', 'a1'], flows: [{ from: 'wp', to: 'p1', label: 'mTLS', color: 'green' }, { from: 'p1', to: 'a1', label: 'localhost' }], badges: [{ node: 'p1', text: 'caller = web ✓', tone: 'good' }] },
              { title: '90/10 traffic split', text: 'A routing rule says 90% to v1 and 10% to v2. The web sidecar picks per request, so the canary sees real users without a new load balancer.', focus: ['wp', 'p1', 'p2', 'a1', 'a2'], flows: [{ from: 'wp', to: 'p1', label: '90%' }, { from: 'wp', to: 'p2', label: '10%', color: 'purple' }], badges: [{ node: 'a2', text: 'canary', tone: 'info' }] },
              { title: 'Failure, then retry', text: 'v2 returns a 503. The sidecar retries (say 2 attempts, 300 ms per try) on another endpoint, which succeeds. The user never sees the error, but metrics record it.', down: ['a2'], focus: ['wp', 'p2', 'p1', 'a2'], flows: [{ from: 'p2', to: 'wp', label: '503', color: 'red' }, { from: 'wp', to: 'p1', label: 'retry', color: 'green' }], badges: [{ node: 'a2', text: '503', tone: 'bad' }, { node: 'a1', text: '200', tone: 'good' }] },
              { title: 'Roll back by config', text: 'Error rate on v2 is too high, so the weights are changed to 100/0. istiod pushes the new route in seconds, with no redeploy of anything.', down: ['a2'], focus: ['cp', 'wp', 'p1'], flows: [{ from: 'cp', to: 'wp', label: 'v2: 0%' }, { from: 'wp', to: 'p1', label: '100%' }] },
            ],
          },
        },
        { type: 'p', text: '**Sidecar vs sidecar-less (ambient).** The classic design puts one proxy *inside every pod*. It works, but 1,000 pods means 1,000 Envoys eating CPU and memory, and upgrading the mesh means restarting every pod. **Sidecar-less** designs move the proxy out: Istio **ambient mode** runs a small per-node proxy (`ztunnel`) that handles mTLS and L4, plus optional shared **waypoint** proxies for L7 features like HTTP routing and retries. Cilium does the L4 part in the kernel with eBPF.' },
        {
          type: 'compare',
          items: [
            { title: 'Sidecar', points: ['One proxy per pod: strong isolation', 'Full L7 features everywhere', 'Extra CPU/RAM per pod, added latency per hop', 'Mesh upgrades need pod restarts'] },
            { title: 'Ambient / sidecar-less', points: ['One shared proxy per node for mTLS + L4', 'L7 only where you add a waypoint', 'Much lower overhead, no pod restarts to join', 'Newer; shared proxy is a bigger blast radius'] },
          ],
        },
        { type: 'p', text: '**Traffic splitting** means routing a percentage of requests (or requests matching a header, like `x-beta-user: true`) to a different version. It powers canary releases, A/B tests and blue/green switches, and progressive-delivery tools such as Argo Rollouts and Flagger drive the weights automatically based on metrics.' },
        { type: 'code', lang: 'yaml', title: 'Istio: 90/10 split with retries and a timeout', code: `
apiVersion: networking.istio.io/v1
kind: VirtualService
metadata: { name: checkout }
spec:
  hosts: [checkout]
  http:
  - timeout: 2s                    # give up on the whole call after 2 s
    retries: { attempts: 2, perTryTimeout: 300ms, retryOn: 5xx,reset }
    route:
    - destination: { host: checkout, subset: v1 }
      weight: 90
    - destination: { host: checkout, subset: v2 }
      weight: 10` },
        { type: 'p', text: '**Retries and timeouts at mesh level** give every service the same, centrally configured behaviour instead of each library doing its own thing. A **timeout** caps how long a caller waits; a **retry** re-sends failed idempotent requests; **outlier detection** (circuit breaking) temporarily ejects an instance that keeps failing. Retries multiply load, so meshes support retry budgets and you should keep attempts small.' },
        { type: 'callout', tone: 'warn', text: 'Retries stack. If the app retries 3×, its sidecar retries 3×, and the next hop does the same, one user click can become 27 requests on a struggling service. Retry in **one** layer only, and only for idempotent calls.' },
        { type: 'p', text: '**mTLS everywhere.** In normal TLS only the server proves its identity. In **mutual TLS** both sides present certificates. The mesh issues every workload a certificate tied to its identity, so you get encryption in transit *and* the ability to write rules like “only `web` may call `checkout`”. That is the core of zero-trust networking: the network location of a pod no longer implies trust.' },
        { type: 'code', lang: 'yaml', title: 'require mTLS and allow only one caller', code: `
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata: { name: default, namespace: shop }
spec: { mtls: { mode: STRICT } }        # plaintext connections are refused
---
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy
metadata: { name: checkout-callers, namespace: shop }
spec:
  selector: { matchLabels: { app: checkout } }
  rules:
  - from: [{ source: { principals: ["cluster.local/ns/shop/sa/web"] } }]` },
      ],
    },
    {
      title: 'Tools',
      subtopics: ['Istio', 'Linkerd', 'Cilium service mesh', 'Consul Connect'],
      blocks: [
        { type: 'p', text: 'All meshes offer the same core trio (mTLS, traffic management, golden-signal metrics); they differ in how much they do and how much they cost to run. Pick the simplest one that meets your needs, because a mesh is one more critical system on the request path.' },
        {
          type: 'table',
          head: ['Mesh', 'Data plane', 'Strengths', 'Trade-offs'],
          rows: [
            ['**Istio**', 'Envoy sidecars or ambient (ztunnel + waypoints)', 'Most features: rich L7 routing, multi-cluster, ingress/egress gateways, authz policies', 'Most complex; many CRDs to learn'],
            ['**Linkerd**', 'Tiny Rust “micro-proxy” sidecars', 'Simple, fast, secure by default; mTLS on install', 'Fewer advanced routing knobs; stable releases come from Buoyant'],
            ['**Cilium service mesh**', 'eBPF in the kernel + per-node Envoy for L7', 'No sidecars, very low overhead; same tool as your CNI', 'Tied to Cilium as the CNI; L7 features still maturing'],
            ['**Consul Connect**', 'Envoy sidecars managed by Consul', 'Spans K8s **and** VMs/Nomad; built-in service catalog', 'Need to run Consul servers; HashiCorp licensing'],
          ],
        },
        { type: 'p', text: '**Istio** is the feature-rich default for large platforms. **Linkerd** is the choice when you mainly want mTLS and metrics with minimum fuss. **Cilium service mesh** suits teams already using Cilium as their network plugin who want to avoid sidecars entirely. **Consul Connect** fits companies with lots of workloads outside Kubernetes, because the same identity and intentions (“web may talk to db”) apply to VMs too.' },
        { type: 'code', lang: 'bash', title: 'trying a mesh in five minutes (Linkerd)', code: `
linkerd install --crds | kubectl apply -f -
linkerd install | kubectl apply -f -
kubectl annotate ns shop linkerd.io/inject=enabled   # new pods get a sidecar
kubectl rollout restart deploy -n shop
linkerd viz stat deploy -n shop     # success rate, RPS, p50/p95/p99 per service` },
        { type: 'callout', tone: 'tip', text: 'You may not need a mesh at all. If you only want mTLS, a CNI with encryption (Cilium WireGuard) may do. If you only want retries, a good client library may do. Adopt a mesh when you need several of its features across many teams.' },
      ],
    },
    {
      title: 'API gateways',
      subtopics: ['Kong', 'AWS API Gateway', 'Envoy Gateway', 'Rate limiting & auth at edge'],
      blocks: [
        { type: 'p', text: 'A mesh manages **east-west** traffic (service to service). An **API gateway** manages **north-south** traffic: requests coming from browsers, mobile apps and partners. It is the single front door that routes `/orders/*` to one service and `/users/*` to another, and enforces cross-cutting rules once instead of in every service.' },
        {
          type: 'iso',
          scene: {
            title: 'Rate limiting and auth at the edge',
            caption: 'Bad and excessive traffic is stopped at the door, before it costs your services anything.',
            zones: [{ id: 'vpc', x: 4.4, y: -0.4, w: 4.6, d: 6.2, label: 'private network', color: 'blue' }],
            nodes: [
              { id: 'app', kind: 'phone', x: 0, y: 0.4, label: 'Mobile app', desc: 'A legitimate client with a valid JWT from the login flow.' },
              { id: 'bot', kind: 'user', x: 0, y: 3, label: 'Scraper', sub: '900 req/min', color: 'red', desc: 'A client sending far more requests than allowed.' },
              { id: 'gw', kind: 'gateway', x: 2.8, y: 1.8, label: 'API gateway', sub: 'Kong / Envoy GW', color: 'teal', desc: 'Terminates TLS, validates tokens, applies rate limits and routes by path to internal services.' },
              { id: 'idp', kind: 'lock', x: 2.2, y: 5.2, label: 'IdP keys', sub: 'JWKS', desc: 'The identity provider’s public keys. The gateway caches them and verifies JWT signatures locally.' },
              { id: 'rl', kind: 'cache', x: 5.4, y: 4.4, label: 'Redis', sub: 'rate counters', desc: 'Shared counters so every gateway replica enforces the same limit, e.g. `rl:client42:minute-1407`.' },
              { id: 'ord', kind: 'server', x: 5.6, y: 0.4, label: 'orders svc', desc: 'Handles `/orders/*`. Never sees unauthenticated or over-limit traffic.' },
              { id: 'usr', kind: 'server', x: 8.6, y: 1.2, label: 'users svc', desc: 'Handles `/users/*`.' },
            ],
            edges: [
              { from: 'app', to: 'gw' }, { from: 'bot', to: 'gw' }, { from: 'gw', to: 'ord' }, { from: 'gw', to: 'usr' }, { from: 'gw', to: 'rl', dashed: true }, { from: 'gw', to: 'idp', dashed: true },
            ],
            steps: [
              { title: 'Request with a token', text: 'The mobile app calls `GET /orders/7` with `Authorization: Bearer <JWT>`.', focus: ['app', 'gw'], flows: [{ from: 'app', to: 'gw', label: 'GET /orders/7' }] },
              { title: 'Verify identity at the edge', text: 'The gateway checks the JWT signature against cached IdP keys, plus expiry and audience. No call to the auth service per request.', focus: ['gw', 'idp'], flows: [{ from: 'idp', to: 'gw', label: 'JWKS (cached)' }], badges: [{ node: 'gw', text: 'JWT ✓', tone: 'good' }] },
              { title: 'Count and route', text: 'It increments this client’s counter for the current minute (12 of 100), then routes by path to the orders service, adding `X-User-Id`.', focus: ['gw', 'rl', 'ord'], flows: [{ from: 'gw', to: 'rl', label: 'INCR' }, { from: 'gw', to: 'ord', label: '/orders/7', color: 'green' }], badges: [{ node: 'rl', text: '12 / 100', tone: 'good' }] },
              { title: 'Scraper hits the limit', text: 'The scraper has sent 100 requests this minute. Request 101 gets `429 Too Many Requests` with a `Retry-After` header, straight from the gateway.', focus: ['bot', 'gw', 'rl'], flows: [{ from: 'bot', to: 'gw', label: 'GET x900' }, { from: 'gw', to: 'bot', label: '429', color: 'red' }], badges: [{ node: 'rl', text: '100 / 100', tone: 'bad' }] },
              { title: 'Bad token', text: 'A request with an expired or forged token is rejected with `401` before any internal service wakes up.', focus: ['bot', 'gw'], flows: [{ from: 'gw', to: 'bot', label: '401', color: 'red' }], badges: [{ node: 'gw', text: 'JWT ✗', tone: 'bad' }] },
              { title: 'Services stay calm', text: 'Internal services only ever receive authenticated, within-limit traffic, so each one doesn’t need its own auth and throttling code.', focus: ['gw', 'ord', 'usr'], flows: [{ from: 'gw', to: 'ord' }, { from: 'gw', to: 'usr' }], badges: [{ node: 'usr', text: 'CPU 20%', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Gateway', 'What it is', 'Pick it when'],
          rows: [
            ['**Kong**', 'Open-source gateway built on Nginx/OpenResty with a big plugin library (auth, rate limiting, transforms)', 'You want a self-hosted, plugin-rich gateway on any platform'],
            ['**AWS API Gateway**', 'Fully managed: REST/HTTP/WebSocket APIs, Lambda integration, usage plans and API keys', 'You are on AWS, especially serverless, and want zero servers to run'],
            ['**Envoy Gateway**', 'Envoy configured through the Kubernetes **Gateway API** (`Gateway`, `HTTPRoute`)', 'You are on K8s and want the standard, portable API instead of vendor CRDs'],
          ],
        },
        { type: 'p', text: '**Rate limiting & auth at edge.** Rate limits protect you from abuse and from accidental loops; common algorithms are **token bucket** (allows short bursts) and **sliding window** counters. Limits can be per IP, per API key, per user or per route, stored in a shared store so all gateway replicas agree. Auth at the edge usually means verifying a JWT or API key, then passing a trusted identity header inward.' },
        { type: 'code', lang: 'yaml', title: 'Kong: JWT auth + 100 requests/minute per consumer', code: `
plugins:
- name: jwt                      # reject requests without a valid token
- name: rate-limiting
  config:
    minute: 100
    limit_by: consumer           # per authenticated client, not per IP
    policy: redis                # shared across all gateway replicas
    redis: { host: redis.edge.svc }` },
        { type: 'callout', tone: 'key', text: 'Edge checks are a first line, not the only line. Services should still authorise *what* a user may do (can user 42 read order 7?); the gateway only proves *who* they are.' },
      ],
    },
    {
      title: 'eBPF networking',
      optional: true,
      subtopics: ['Cilium', 'Hubble'],
      blocks: [
        { type: 'p', text: '**eBPF** lets you load small, verified programs into the Linux kernel that run on events such as “a packet arrived” or “a socket connected”. Networking tools use it to make decisions in the kernel instead of walking long `iptables` rule chains, which gets slow when a cluster has thousands of Services.' },
        { type: 'p', text: '**Cilium** is a Kubernetes network plugin (CNI) built on eBPF. It gives pods their network, replaces `kube-proxy` for Service load balancing, enforces network policies by **identity** (pod labels) rather than IP, can encrypt traffic between nodes with WireGuard, and can act as a sidecar-less mesh. **Hubble** is Cilium’s observability layer: because eBPF sees every flow, Hubble can show who talked to whom, which requests were dropped by policy, and HTTP/DNS details, without touching the apps.' },
        { type: 'code', lang: 'bash', title: 'Hubble: why can’t my pod reach the DB?', code: `
# show recent flows from the checkout pods that were DROPPED
hubble observe --namespace shop --from-label app=checkout --verdict DROPPED

# example output:
# shop/checkout-7f9 -> shop/postgres-0:5432  policy-verdict:none  DROPPED (TCP SYN)
#   -> a NetworkPolicy is missing an allow rule for port 5432` },
        { type: 'callout', tone: 'tip', text: 'Hubble’s service map (`hubble ui`) is a quick way to see the real dependency graph of a namespace, which is often different from the one in the design doc.' },
      ],
    },
    {
      title: 'Service discovery',
      subtopics: ['DNS-based', 'Consul', 'Kubernetes services'],
      blocks: [
        { type: 'p', text: 'In a cloud system, instances come and go and their IP addresses change constantly. **Service discovery** answers “where is `orders` right now?”. There are two styles: **client-side** (the caller looks up a list of instances and picks one) and **server-side** (the caller hits one stable address and something else load-balances).' },
        { type: 'p', text: '**DNS-based** discovery is the simplest and most universal: a name resolves to one or more IPs, and every language already knows how to use DNS. Its weakness is caching: clients may keep using a stale IP until the TTL expires, so keep TTLs short and avoid long-lived connections to a single resolved IP. **SRV records** can also carry the port.' },
        { type: 'p', text: '**Consul** keeps a live service catalog. Each node runs an agent that registers local services and runs **health checks**; unhealthy instances are removed from answers. Callers query it over DNS (`orders.service.consul`) or HTTP, and it works across Kubernetes, VMs and multiple datacenters.' },
        { type: 'p', text: '**Kubernetes services** give a group of pods (chosen by label selector) one stable virtual IP (ClusterIP) and DNS name. The control plane keeps an **EndpointSlice** list of ready pod IPs up to date, and `kube-proxy` (or Cilium’s eBPF) on every node translates the virtual IP into a real pod IP.' },
        {
          type: 'iso',
          scene: {
            title: 'How a pod finds “orders” in Kubernetes',
            caption: 'Stable name and virtual IP in front; a constantly updated list of pod IPs behind.',
            zones: [{ id: 'eps', x: 5.2, y: -0.4, w: 2, d: 7.4, label: 'pods app=orders', color: 'green' }],
            nodes: [
              { id: 'cl', kind: 'container', x: 0, y: 2.6, label: 'cart pod', desc: 'A client that calls `http://orders.shop.svc.cluster.local`.' },
              { id: 'dns', kind: 'server', x: 2.2, y: -0.2, label: 'CoreDNS', desc: 'Cluster DNS. Answers Service names with the Service’s ClusterIP.' },
              { id: 'svc', kind: 'lb', x: 3, y: 3, label: 'Service orders', sub: '10.96.0.12', desc: 'A virtual IP that never changes. It exists only as rules in kube-proxy/eBPF on each node.' },
              { id: 'o1', kind: 'container', x: 6.2, y: 0.6, label: 'orders-a', sub: '10.1.3.7', desc: 'A ready pod. Listed in the EndpointSlice.' },
              { id: 'o2', kind: 'container', x: 6.2, y: 3.2, label: 'orders-b', sub: '10.1.5.2', desc: 'Another ready pod.' },
              { id: 'o3', kind: 'container', x: 6.2, y: 5.8, label: 'orders-c', sub: '10.1.8.9', appear: 4, desc: 'A replacement pod with a brand-new IP. It is added only once its readiness probe passes.' },
              { id: 'api', kind: 'k8s', x: 9, y: 2.8, label: 'K8s API', sub: 'EndpointSlices', desc: 'Watches pods matching the selector and keeps the list of ready IPs current. Every node’s kube-proxy watches this list.' },
            ],
            edges: [{ from: 'cl', to: 'dns', dashed: true }, { from: 'cl', to: 'svc' }, { from: 'svc', to: 'o1' }, { from: 'svc', to: 'o2' }, { from: 'svc', to: 'o3' }, { from: 'api', to: 'svc', dashed: true }],
            steps: [
              { title: 'Resolve the name', text: 'The cart pod asks CoreDNS for `orders.shop.svc.cluster.local` and gets the stable ClusterIP `10.96.0.12`.', focus: ['cl', 'dns'], flows: [{ from: 'cl', to: 'dns', label: 'A? orders' }, { from: 'dns', to: 'cl', label: '10.96.0.12' }] },
              { title: 'Virtual IP to real pod', text: 'The packet goes to the ClusterIP. Rules on the node (iptables or eBPF) rewrite it to one of the ready pod IPs.', focus: ['cl', 'svc', 'o1', 'o2'], flows: [{ from: 'cl', to: 'svc', label: 'GET /orders' }, { from: 'svc', to: 'o1', label: '→ 10.1.3.7' }] },
              { title: 'Load spread', text: 'The next connection may land on the other pod. The client never knew either pod IP.', focus: ['svc', 'o1', 'o2'], flows: [{ from: 'svc', to: 'o2', label: '→ 10.1.5.2' }] },
              { title: 'A pod dies', text: 'orders-b crashes. Its readiness fails, the API removes it from the EndpointSlice, and nodes stop sending traffic to it within seconds.', down: ['o2'], focus: ['api', 'svc', 'o2'], flows: [{ from: 'api', to: 'svc', label: 'remove 10.1.5.2', color: 'red' }] },
              { title: 'Replacement joins', text: 'The Deployment starts orders-c with a new IP. Once ready it is added to the list. Same DNS name, same ClusterIP, no client change.', down: ['o2'], focus: ['api', 'svc', 'o3'], flows: [{ from: 'api', to: 'svc', label: 'add 10.1.8.9', color: 'green' }, { from: 'svc', to: 'o3' }], badges: [{ node: 'o3', text: 'ready', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'debugging discovery', code: `
kubectl get endpointslices -l kubernetes.io/service-name=orders -n shop   # who is behind it?
kubectl run -it dbg --rm --image=busybox -- nslookup orders.shop          # does DNS resolve?
dig @127.0.0.1 -p 8600 orders.service.consul                              # Consul DNS` },
        { type: 'callout', tone: 'sde', text: '“Connection refused” or a 503 right after deploy is often discovery: the pod is in the Service before the app is ready. A correct **readiness probe** is the fix, not a sleep in the client.' },
      ],
    },
  ],
  sde: [
    'Call other services by their Service/DNS name and keep timeouts on every outbound call; know whether the mesh or your client library owns retries so they don’t stack.',
    'When debugging a 503 between services, check mesh metrics and sidecar logs (`istioctl proxy-status`, `linkerd viz stat`) before blaming your code.',
    'Ship risky changes as a canary using a mesh or Argo Rollouts traffic split, and watch the new version’s error rate and p99 before going to 100%.',
    'Use mTLS identities in authorization policies (“only `web` may call `payments`”) instead of IP allowlists in your app.',
    'Put public API auth and rate limits in the gateway config, and return proper `429` + `Retry-After`; keep business authorization (“can this user see this order?”) in your service.',
    'Use Hubble or mesh service maps to check what your service actually depends on before writing a design doc or decommissioning something.',
    'Write accurate readiness probes so service discovery only sends traffic to pods that can really serve it.',
  ],
  project: 'Install Istio or Linkerd, enable mTLS and do traffic-split between two versions.',
  tools: 'Istio, Linkerd, Cilium, Kong',
};

export default chapter;
