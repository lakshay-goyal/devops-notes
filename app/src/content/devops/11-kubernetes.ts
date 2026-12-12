import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'kubernetes',
  track: 'devops',
  order: 11,
  title: 'Kubernetes',
  why: 'Industry standard for running containers at scale.',
  level: 'Intermediate → Advanced',
  duration: '8 weeks',
  tldr:
    'Kubernetes (K8s) is a system that runs your containers across a fleet of machines and keeps them running. You do not tell it *how* to do things step by step; you hand it a YAML file describing *what you want* (“3 copies of my API, reachable on port 80”), and a set of control loops work non-stop to make reality match. Almost everything in this chapter is a variation of that one idea: **desired state in, reconciliation loop out**.',
  analogy:
    'Kubernetes is a thermostat for software. You set the target (“21°C” / “3 replicas”). The thermostat keeps measuring the room and turns the heater on or off until the room matches. You never say “turn the heater on for 4 minutes”; you only say what you want, and the loop handles the rest, including when someone opens a window (a node dies).',
  topics: [
    {
      title: 'Architecture',
      subtopics: ['Control plane: API server, etcd, scheduler, controller manager', 'Nodes: kubelet, kube-proxy, container runtime', 'Declarative model & reconciliation'],
      blocks: [
        { type: 'p', text: 'A Kubernetes **cluster** has two halves. The **control plane** is the brain: it stores what you asked for and decides what should run where. The **nodes** (worker machines, usually VMs) are the muscle: they actually run your containers. On a managed service like EKS or GKE the cloud provider runs the control plane for you and you only see the nodes.' },
        {
          type: 'table',
          head: ['Component', 'Lives on', 'What it does', 'Analogy'],
          rows: [
            ['**API server** (`kube-apiserver`)', 'Control plane', 'The only front door. Every read/write (from you, `kubectl`, or other components) is a REST call to it. Checks who you are, whether you are allowed, and validates the object.', 'Reception desk'],
            ['**etcd**', 'Control plane', 'A small, strongly-consistent key-value database (uses Raft). Holds the whole cluster state: every Deployment, Pod, Secret. Only the API server talks to it.', 'The ledger'],
            ['**Scheduler**', 'Control plane', 'Watches for Pods with no node assigned and picks the best node for each one, based on free CPU/memory and rules.', 'Seating host at a restaurant'],
            ['**Controller manager**', 'Control plane', 'Runs dozens of control loops (Deployment, ReplicaSet, Node, Job controllers…). Each one compares desired vs actual and fixes the difference.', 'Shift supervisors'],
            ['**kubelet**', 'Every node', 'An agent that watches for Pods assigned to its node, tells the runtime to start them, runs health probes, and reports status back.', 'Floor manager'],
            ['**kube-proxy**', 'Every node', 'Programs iptables/IPVS rules so that traffic to a Service’s virtual IP gets forwarded to a real Pod IP.', 'Switchboard operator'],
            ['**Container runtime**', 'Every node', 'The thing that actually pulls images and starts containers (containerd or CRI-O) via the Container Runtime Interface (CRI).', 'The kitchen stove'],
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'From `kubectl apply` to a running Pod',
            caption: 'Nobody calls anybody directly: every component watches the API server and reacts to changes.',
            zones: [
              { id: 'cp', x: 1.8, y: -0.7, w: 5, d: 5.6, label: 'control plane', color: 'indigo' },
              { id: 'n1', x: 7.7, y: 0.5, w: 1.9, d: 4.6, label: 'node-1', color: 'green' },
            ],
            nodes: [
              { id: 'kc', kind: 'code', x: 0, y: 1.5, label: 'kubectl', sub: 'deploy.yaml', desc: 'Your CLI. `kubectl apply -f deploy.yaml` turns the YAML into an HTTPS request to the API server. That is all kubectl does.' },
              { id: 'api', kind: 'k8s', x: 2.6, y: 1.5, label: 'API server', color: 'blue', desc: 'Authenticates you, checks RBAC, runs admission controllers, validates the object, then saves it to etcd. Also serves the “watch” streams every other component listens on.' },
              { id: 'etcd', kind: 'db', x: 2.6, y: 4.1, label: 'etcd', sub: 'cluster state', color: 'purple', desc: 'Key-value store holding every object. If etcd is lost without a backup, the cluster forgets everything it was running.' },
              { id: 'sched', kind: 'cpu', x: 5.2, y: 0.2, label: 'Scheduler', color: 'orange', desc: 'Watches for Pods whose `nodeName` is empty, filters nodes that cannot fit them, scores the rest, and writes the chosen node back (a “binding”).' },
              { id: 'cm', kind: 'k8s', x: 5.6, y: 3.2, label: 'Controllers', sub: 'controller-manager', color: 'teal', desc: 'The Deployment controller creates a ReplicaSet; the ReplicaSet controller creates Pod objects. Each is a loop: observe → diff → act.' },
              { id: 'kl', kind: 'server', x: 8.6, y: 1.5, label: 'kubelet', sub: 'node agent', color: 'green', desc: 'Watches the API server for Pods bound to its node and asks containerd to pull the image and start the containers.' },
              { id: 'pod', kind: 'container', x: 8.6, y: 4.1, label: 'Pod', sub: 'api:v1', color: 'blue', appear: 4, desc: 'The running container(s). Its IP, status and readiness are reported back to the API server by the kubelet.' },
            ],
            edges: [
              { from: 'kc', to: 'api' }, { from: 'api', to: 'etcd' }, { from: 'api', to: 'sched', dashed: true }, { from: 'api', to: 'cm', dashed: true }, { from: 'api', to: 'kl', dashed: true }, { from: 'kl', to: 'pod' },
            ],
            steps: [
              { title: 'You declare what you want', text: '`kubectl apply` sends a Deployment (“3 replicas of `api:v1`”) to the API server. It checks your identity, your permissions and the object’s shape.', focus: ['kc', 'api'], flows: [{ from: 'kc', to: 'api', label: 'POST Deployment' }] },
              { title: 'Stored in etcd', text: 'The API server writes the object to etcd and answers “created”. **Nothing is running yet**: you have only recorded a wish.', focus: ['api', 'etcd'], flows: [{ from: 'api', to: 'etcd', label: 'PUT' }], badges: [{ node: 'etcd', text: 'desired: 3', tone: 'info' }] },
              { title: 'Controllers react', text: 'The Deployment controller is *watching* for new Deployments. It creates a ReplicaSet, whose controller creates 3 Pod objects with no node assigned yet.', focus: ['api', 'cm'], flows: [{ from: 'api', to: 'cm', label: 'watch event' }, { from: 'cm', to: 'api', label: 'create Pods', color: 'teal' }], badges: [{ node: 'cm', text: 'Pods: Pending', tone: 'warn' }] },
              { title: 'Scheduler picks a node', text: 'The scheduler sees unscheduled Pods, finds nodes with enough free CPU/memory, and writes `nodeName: node-1` back through the API server.', focus: ['api', 'sched'], flows: [{ from: 'api', to: 'sched', label: 'unscheduled' }, { from: 'sched', to: 'api', label: 'bind → node-1', color: 'orange' }] },
              { title: 'kubelet starts it', text: 'The kubelet on node-1 sees a Pod bound to it, tells containerd to pull `api:v1`, and starts the container.', focus: ['api', 'kl', 'pod'], flows: [{ from: 'api', to: 'kl', label: 'Pod spec' }, { from: 'kl', to: 'pod', label: 'start' }], badges: [{ node: 'pod', text: 'Running', tone: 'good' }] },
              { title: 'Status flows back', text: 'The kubelet reports the Pod’s IP and status. The API server saves it to etcd, so `kubectl get pods` now shows it Running.', focus: ['kl', 'api', 'etcd'], flows: [{ from: 'kl', to: 'api', label: 'status' }, { from: 'api', to: 'etcd', label: 'PUT' }], badges: [{ node: 'etcd', text: 'actual: 3', tone: 'good' }] },
            ],
          },
        },
        { type: 'h', text: 'Declarative model & reconciliation' },
        { type: 'p', text: '**Imperative** means giving orders: “start container X on machine 7”. **Declarative** means describing the end state: “there should be 3 copies of X”. Kubernetes is declarative. Every object has a `spec` (what you want) and a `status` (what is true right now). Controllers run a **reconciliation loop**: observe actual state, compare to desired, take one small action to close the gap, repeat forever. Because the loop never stops, Kubernetes is **self-healing**: if a node dies, the gap reappears and the loop closes it again.' },
        { type: 'code', lang: 'python', title: 'every controller is this loop', code: `
while True:
    desired = api.get("deployment/api").spec.replicas      # what you asked for
    actual  = len(api.list("pods", label="app=api", phase="Running"))
    if actual < desired:
        api.create_pod(template)          # close the gap by one step
    elif actual > desired:
        api.delete_pod(pick_one())
    wait_for_next_change()                # driven by "watch" events, not polling` },
        { type: 'callout', tone: 'key', text: 'You never “run” anything in Kubernetes. You **write down a desired state**, and controllers make it true. If something looks wrong, ask: *what is the desired state, what is the actual state, and which controller should be closing the gap?*' },
      ],
    },
    {
      title: 'Workloads',
      subtopics: ['Pods', 'ReplicaSets & Deployments', 'StatefulSets', 'DaemonSets', 'Jobs & CronJobs', 'Init & sidecar containers'],
      blocks: [
        { type: 'p', text: 'A **workload** is something that runs. The smallest unit is a **Pod**: one or more containers that share a network IP, `localhost`, and optionally volumes, always scheduled together on the same node. Pods are **disposable**: they get a new IP every time they are recreated, and you almost never create them by hand. Instead you create a higher-level object that manages Pods for you.' },
        { type: 'p', text: 'A **ReplicaSet** keeps N identical Pods running. A **Deployment** manages ReplicaSets so you can change the version safely: when you update the image, it creates a new ReplicaSet and gradually shifts Pods from the old one to the new one (a rolling update). You use Deployments for almost every stateless service: web apps, APIs, workers.' },
        { type: 'code', lang: 'yaml', title: 'a Deployment: 3 copies of an API', code: `
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3                     # desired state
  selector:
    matchLabels: { app: api }     # "the Pods I own have this label"
  template:                       # the Pod to stamp out
    metadata:
      labels: { app: api }
    spec:
      containers:
        - name: api
          image: ghcr.io/acme/api:1.4.2
          ports: [{ containerPort: 8080 }]` },
        {
          type: 'iso',
          scene: {
            title: 'Self-healing: a Pod dies, the ReplicaSet replaces it',
            zones: [
              { id: 'n1', x: 4.3, y: -0.5, w: 1.8, d: 4.2, label: 'node-1', color: 'green' },
              { id: 'n2', x: 7.1, y: -0.5, w: 1.8, d: 4.2, label: 'node-2', color: 'teal' },
            ],
            nodes: [
              { id: 'dep', kind: 'doc', x: 0, y: 1.6, label: 'Deployment', sub: 'replicas: 3', color: 'blue', desc: 'Your declared intent: 3 copies of `api:1.4.2`. It owns a ReplicaSet.' },
              { id: 'rs', kind: 'k8s', x: 2.5, y: 1.6, label: 'ReplicaSet', sub: 'controller loop', color: 'teal', desc: 'Counts Pods matching its label selector and creates or deletes Pods until the count matches.' },
              { id: 'p1', kind: 'container', x: 5.2, y: 0.2, label: 'api-7f9-a', color: 'blue', desc: 'A Pod on node-1.' },
              { id: 'p2', kind: 'container', x: 5.2, y: 2.8, label: 'api-7f9-b', color: 'blue', desc: 'A Pod on node-1.' },
              { id: 'p3', kind: 'container', x: 8, y: 0.2, label: 'api-7f9-c', color: 'blue', desc: 'A Pod on node-2. It will crash (or its node will be drained) in step 2.' },
              { id: 'p4', kind: 'container', x: 8, y: 2.8, label: 'api-7f9-d', color: 'green', appear: 2, desc: 'A brand-new replacement Pod with a new name and a new IP. Nothing points at Pod IPs directly, so nobody cares.' },
            ],
            edges: [{ from: 'dep', to: 'rs' }, { from: 'rs', to: 'p1', dashed: true }, { from: 'rs', to: 'p2', dashed: true }, { from: 'rs', to: 'p3', dashed: true }, { from: 'rs', to: 'p4', dashed: true }],
            steps: [
              { title: 'Desired = actual', text: 'The Deployment asks for 3 replicas; the ReplicaSet counts 3 Running Pods. The loop has nothing to do.', badges: [{ node: 'rs', text: '3 / 3', tone: 'good' }] },
              { title: 'A Pod dies', text: 'The container on node-2 is OOM-killed, or someone runs `kubectl delete pod`. Actual drops to 2.', down: ['p3'], focus: ['rs', 'p3'], badges: [{ node: 'rs', text: '2 / 3', tone: 'bad' }] },
              { title: 'The loop notices', text: 'The ReplicaSet controller gets a watch event, sees 2 ≠ 3, and creates one new Pod object from the template. The scheduler places it on node-2.', down: ['p3'], focus: ['rs', 'p4'], flows: [{ from: 'rs', to: 'p4', label: 'create', color: 'green' }], badges: [{ node: 'p4', text: 'ContainerCreating', tone: 'warn' }] },
              { title: 'Healed', text: 'The new Pod starts and becomes Ready. No human was paged. This is why you never run important things as bare Pods: nothing would recreate them.', focus: ['rs', 'p1', 'p2', 'p4'], badges: [{ node: 'rs', text: '3 / 3', tone: 'good' }, { node: 'p4', text: 'Running', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: 'Not every app is a stateless web server, so Kubernetes has other workload types:' },
        {
          type: 'table',
          head: ['Workload', 'Use it for', 'What is special'],
          rows: [
            ['**StatefulSet**', 'Databases, Kafka, ZooKeeper, anything with identity', 'Pods get **stable names** (`db-0`, `db-1`), start in order, and each keeps its **own disk** (PVC) across restarts. Paired with a headless Service for stable DNS (`db-0.db`).'],
            ['**DaemonSet**', 'Log shippers, metrics agents, CNI plugins', 'Runs **exactly one Pod on every node** (or every matching node). New node joins → it gets one automatically.'],
            ['**Job**', 'One-off tasks: DB migration, batch report', 'Runs Pods **until they succeed** (exit 0), with retries (`backoffLimit`), then stops.'],
            ['**CronJob**', 'Nightly cleanup, hourly sync', 'Creates a Job on a cron schedule (`"0 2 * * *"`).'],
          ],
        },
        { type: 'h', text: 'Init & sidecar containers' },
        { type: 'p', text: 'A Pod can hold more than your app container. **Init containers** run *before* the app starts, one after another, and must finish successfully: e.g. wait for the database, run migrations, download config. **Sidecar containers** run *alongside* the app for its whole life, sharing its network and volumes: e.g. an Envoy proxy (service mesh), a log forwarder, or a secrets refresher. Since Kubernetes 1.29, native sidecars are declared as init containers with `restartPolicy: Always`, so they start first and stop last.' },
        { type: 'code', lang: 'yaml', title: 'init container + sidecar in one Pod', code: `
spec:
  initContainers:
    - name: wait-for-db                     # runs first, must exit 0
      image: busybox
      command: ["sh", "-c", "until nc -z postgres 5432; do sleep 1; done"]
    - name: log-shipper                     # native sidecar (K8s 1.29+)
      image: fluent/fluent-bit
      restartPolicy: Always                 # keeps running next to the app
  containers:
    - name: app
      image: ghcr.io/acme/api:1.4.2` },
        { type: 'callout', tone: 'analogy', text: 'A Pod is a shared apartment: roommates (containers) share the address (IP) and the kitchen (volumes). An init container is the cleaner who must finish before anyone moves in; a sidecar is the roommate who handles the mail for everyone.' },
      ],
    },
    {
      title: 'Networking',
      subtopics: ['Services: ClusterIP, NodePort, LoadBalancer', 'Ingress & ingress controllers', 'Gateway API', 'CoreDNS', 'CNI (Calico, Cilium, Flannel)', 'NetworkPolicies'],
      blocks: [
        { type: 'p', text: 'Kubernetes networking has one simple rule: **every Pod gets its own IP, and every Pod can reach every other Pod without NAT**. The problem is that Pod IPs change every time a Pod is recreated. So you never talk to Pods directly; you talk to a **Service**, a stable virtual IP and DNS name that load-balances across whichever Pods currently match its label selector.' },
        {
          type: 'table',
          head: ['Service type', 'Reachable from', 'How', 'Typical use'],
          rows: [
            ['**ClusterIP** (default)', 'Inside the cluster only', 'A virtual IP; kube-proxy rewrites packets to a Pod IP', 'Service-to-service calls'],
            ['**NodePort**', 'Outside, via any node’s IP', 'Opens the same port (30000–32767) on every node', 'Demos, bare-metal, behind your own LB'],
            ['**LoadBalancer**', 'The internet', 'Asks the cloud for a real load balancer (an AWS NLB) pointing at the nodes', 'Exposing one service directly'],
          ],
        },
        { type: 'p', text: 'One cloud load balancer per service gets expensive. An **Ingress** is an HTTP routing rulebook (“`shop.com/api` → api Service, `shop.com/` → web Service”), and an **ingress controller** (NGINX, Traefik, AWS Load Balancer Controller) is the actual proxy Pod that reads those rules and routes traffic. One LoadBalancer in front of the ingress controller serves many apps, and it is also where TLS is usually terminated. The newer **Gateway API** is the successor to Ingress: it splits the job into `GatewayClass` / `Gateway` (owned by platform teams: which proxy, which ports, which certs) and `HTTPRoute` (owned by app teams: which paths go where), and supports header matching, traffic splitting and TCP/gRPC natively instead of through vendor annotations.' },
        {
          type: 'iso',
          scene: {
            title: 'How a request finds a Pod',
            caption: 'Ingress routes by host/path, Services pick a healthy Pod, CoreDNS turns names into Service IPs.',
            zones: [{ id: 'cl', x: 1.6, y: -0.6, w: 7.2, d: 7.6, label: 'cluster', color: 'indigo' }],
            nodes: [
              { id: 'u', kind: 'browser', x: -0.6, y: 3, label: 'User', sub: 'shop.com', desc: 'A browser making HTTPS requests to `shop.com`. DNS points at the cloud load balancer in front of the ingress controller.' },
              { id: 'ing', kind: 'gateway', x: 2.4, y: 3, label: 'Ingress ctrl', sub: 'NGINX · TLS', color: 'orange', desc: 'A proxy Pod that terminates TLS and routes by host and path according to Ingress (or HTTPRoute) objects.' },
              { id: 'sw', kind: 'lb', x: 4.8, y: 1.2, label: 'svc/web', sub: 'ClusterIP', color: 'teal', desc: 'A stable virtual IP for all Pods labelled `app=web`. kube-proxy spreads connections across them.' },
              { id: 'sa', kind: 'lb', x: 4.8, y: 4.8, label: 'svc/api', sub: 'ClusterIP', color: 'teal', desc: 'A stable virtual IP for Pods labelled `app=api`. Its DNS name is `api.default.svc.cluster.local`.' },
              { id: 'w1', kind: 'container', x: 7.4, y: 0, label: 'web-1', color: 'blue', desc: 'A web Pod. Its IP may change; the Service tracks it through an EndpointSlice.' },
              { id: 'w2', kind: 'container', x: 7.4, y: 2.4, label: 'web-2', color: 'blue', desc: 'Another web Pod. It calls the API by name, not by IP.' },
              { id: 'a1', kind: 'container', x: 7.4, y: 5, label: 'api-1', color: 'purple', desc: 'An API Pod behind `svc/api`.' },
              { id: 'dns', kind: 'server', x: 2.4, y: 6, label: 'CoreDNS', color: 'slate', desc: 'The cluster DNS server. Answers `api` / `api.default.svc.cluster.local` with the Service’s ClusterIP.' },
            ],
            edges: [
              { from: 'u', to: 'ing' }, { from: 'ing', to: 'sw' }, { from: 'ing', to: 'sa' }, { from: 'sw', to: 'w1' }, { from: 'sw', to: 'w2' }, { from: 'sa', to: 'a1' }, { from: 'w2', to: 'dns', dashed: true },
            ],
            steps: [
              { title: 'Into the cluster', text: 'The user hits `https://shop.com/`. The cloud LB forwards to the ingress controller, which decrypts TLS.', focus: ['u', 'ing'], flows: [{ from: 'u', to: 'ing', label: 'GET /' }] },
              { title: 'Path-based routing', text: 'The Ingress rule says `/` → `svc/web`. The Service picks one of its ready Pods.', focus: ['ing', 'sw', 'w1', 'w2'], flows: [{ from: 'ing', to: 'sw', label: '/' }, { from: 'sw', to: 'w1' }], badges: [{ node: 'w1', text: 'picked', tone: 'good' }] },
              { title: 'Same host, different path', text: '`/api/cart` matches a different rule and goes to `svc/api`. One public IP, many apps.', focus: ['ing', 'sa', 'a1'], flows: [{ from: 'ing', to: 'sa', label: '/api' }, { from: 'sa', to: 'a1' }] },
              { title: 'Service discovery by DNS', text: 'Inside the cluster, `web-2` calls `http://api/cart`. CoreDNS resolves `api` to the ClusterIP of `svc/api`.', focus: ['w2', 'dns'], flows: [{ from: 'w2', to: 'dns', label: 'A? api' }, { from: 'dns', to: 'w2', label: '10.96.4.12', color: 'green' }] },
              { title: 'Pod-to-pod over the CNI', text: 'kube-proxy rules turn the ClusterIP into `api-1`’s real Pod IP; the CNI plugin carries the packet between nodes.', focus: ['w2', 'sa', 'a1'], flows: [{ from: 'w2', to: 'sa', label: 'GET /cart' }, { from: 'sa', to: 'a1' }], badges: [{ node: 'sa', text: '→ 10.244.2.7', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**CoreDNS** runs as a Deployment in `kube-system` and every Pod’s `/etc/resolv.conf` points at it. A Service named `api` in namespace `shop` is reachable as `api` (same namespace), `api.shop`, or the full `api.shop.svc.cluster.local`.' },
        { type: 'p', text: '**CNI** (Container Network Interface) is the plugin that actually gives Pods IPs and wires up routes between nodes. Kubernetes itself does not ship one. **Flannel** is the simplest (an overlay network, no policy support). **Calico** routes with BGP or overlays and enforces NetworkPolicies. **Cilium** uses eBPF in the Linux kernel for fast routing, NetworkPolicies at L3–L7, and deep visibility (Hubble); it can even replace kube-proxy. Managed clouds have their own (AWS VPC CNI gives Pods real VPC IPs).' },
        { type: 'p', text: '**NetworkPolicies** are firewall rules for Pods, written with labels. By default every Pod can talk to every Pod, which means one compromised Pod can reach your database. A policy selects Pods and lists who may connect to them; once any policy selects a Pod, all other traffic to it is denied. They only work if your CNI enforces them (Calico, Cilium: yes; Flannel: no). The Security topic below shows one in action.' },
        { type: 'code', lang: 'yaml', title: 'only the API may talk to Postgres', code: `
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: db-allow-api }
spec:
  podSelector: { matchLabels: { app: postgres } }   # protect these Pods
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: api } } }]
      ports: [{ port: 5432 }]                         # everything else: denied` },
        { type: 'callout', tone: 'sde', text: 'When your service “can’t reach” another one, check in order: does the Service’s selector match the Pod labels (`kubectl get endpoints api`)? Does DNS resolve (`nslookup api` from a debug Pod)? Is a NetworkPolicy blocking it? Most “networking bugs” are a typo in a label.' },
      ],
    },
    {
      title: 'Config & storage',
      subtopics: ['ConfigMaps & Secrets', 'Volumes, PV, PVC', 'StorageClasses & CSI', 'Dynamic provisioning'],
      blocks: [
        { type: 'p', text: 'Containers should be the same image in dev, staging and prod; only configuration differs. A **ConfigMap** holds non-secret config (feature flags, URLs) and a **Secret** holds sensitive values (passwords, API keys). Both can be injected as environment variables or mounted as files. Important: Secrets are only **base64-encoded**, not encrypted, unless the cluster enables encryption at rest; treat RBAC access to Secrets as access to the passwords.' },
        { type: 'code', lang: 'yaml', title: 'config in, as env vars', code: `
apiVersion: v1
kind: ConfigMap
metadata: { name: api-config }
data:
  LOG_LEVEL: info
  PAYMENTS_URL: http://payments
---
# in the Pod spec:
envFrom:
  - configMapRef: { name: api-config }
  - secretRef:    { name: api-secrets }   # DB_PASSWORD etc.` },
        { type: 'p', text: 'A container’s filesystem is thrown away when it restarts. A **volume** is a directory that outlives the container (and, for some types, the Pod). An `emptyDir` lives as long as the Pod; a **PersistentVolume (PV)** is a real piece of storage (an EBS disk, an NFS share) that lives independently. A Pod does not ask for a specific disk; it files a **PersistentVolumeClaim (PVC)**: “I need 10 GiB, ReadWriteOnce”. Kubernetes **binds** the claim to a matching PV. This split lets developers request storage without knowing the cloud details.' },
        { type: 'p', text: 'A **StorageClass** describes a *kind* of storage (“fast SSD, gp3, encrypted, delete when released”). The actual work of creating and attaching disks is done by a **CSI driver** (Container Storage Interface), a plugin from the storage vendor, e.g. the AWS EBS CSI driver. **Dynamic provisioning** ties it together: when a PVC names a StorageClass and no PV exists, the CSI driver creates a brand-new disk on demand.' },
        {
          type: 'iso',
          scene: {
            title: 'Dynamic provisioning: a claim becomes a real disk',
            nodes: [
              { id: 'pod', kind: 'container', x: 0, y: 1.8, label: 'postgres-0', sub: 'needs /data', color: 'blue', desc: 'A Pod that mounts a volume from the claim `data-postgres-0`.' },
              { id: 'pvc', kind: 'doc', x: 2.5, y: 1.8, label: 'PVC', sub: '10Gi · RWO', color: 'teal', desc: 'The request: “10 GiB, mountable read-write by one node, class `gp3`”.' },
              { id: 'sc', kind: 'doc', x: 5, y: 0, label: 'StorageClass', sub: 'gp3', color: 'purple', desc: 'A template for disks: which provisioner (`ebs.csi.aws.com`), type, encryption, reclaim policy.' },
              { id: 'csi', kind: 'tool', x: 5, y: 3.2, label: 'CSI driver', sub: 'ebs.csi.aws.com', color: 'orange', desc: 'Vendor plugin that calls the cloud API to create, attach and mount disks.' },
              { id: 'pv', kind: 'doc', x: 7.6, y: 0, label: 'PV', sub: 'pvc-8d2…', color: 'green', appear: 3, desc: 'The Kubernetes object representing the actual disk, now bound 1:1 to the claim.' },
              { id: 'disk', kind: 'disk', x: 7.6, y: 3.2, label: 'EBS volume', sub: 'vol-0a1…', color: 'slate', appear: 2, desc: 'A real cloud disk. It survives Pod restarts and rescheduling.' },
            ],
            edges: [{ from: 'pod', to: 'pvc' }, { from: 'pvc', to: 'sc' }, { from: 'sc', to: 'csi', dashed: true }, { from: 'csi', to: 'disk' }, { from: 'pv', to: 'disk', dashed: true }, { from: 'pvc', to: 'pv' }],
            steps: [
              { title: 'Pod asks for storage', text: 'The Pod mounts claim `data-postgres-0`. It does not know or care which cloud it runs on.', focus: ['pod', 'pvc'], flows: [{ from: 'pod', to: 'pvc', label: 'mount' }] },
              { title: 'No disk yet', text: 'No PV matches, but the claim names `storageClassName: gp3`. The PVC (and the Pod) sit in **Pending**.', focus: ['pvc', 'sc'], flows: [{ from: 'pvc', to: 'sc', label: 'class gp3' }], badges: [{ node: 'pvc', text: 'Pending', tone: 'warn' }] },
              { title: 'CSI creates a disk', text: 'The CSI provisioner sees the pending claim and calls the cloud API: create a 10 GiB gp3 volume.', focus: ['sc', 'csi', 'disk'], flows: [{ from: 'csi', to: 'disk', label: 'CreateVolume' }] },
              { title: 'PV bound to PVC', text: 'A PV object representing the new disk is created and bound to the claim.', focus: ['pvc', 'pv', 'disk'], flows: [{ from: 'pvc', to: 'pv', label: 'bind' }], badges: [{ node: 'pvc', text: 'Bound', tone: 'good' }] },
              { title: 'Attached & mounted', text: 'The disk is attached to the Pod’s node and mounted at `/data`. If the Pod moves, the disk is detached and follows it.', focus: ['pod', 'pvc', 'pv', 'disk'], flows: [{ from: 'disk', to: 'pod', label: 'attach + mount', color: 'green' }], badges: [{ node: 'pod', text: 'Running', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'warn', text: 'Most StorageClasses default to `reclaimPolicy: Delete`: delete the PVC and the cloud disk (and your data) is gone. For anything precious, use `Retain` and real backups.' },
      ],
    },
    {
      title: 'Scheduling & resources',
      subtopics: ['Requests & limits', 'QoS classes', 'Taints & tolerations', 'Node/pod affinity', 'Pod disruption budgets', 'Priority classes'],
      blocks: [
        { type: 'p', text: 'Every container should say how much CPU and memory it needs. A **request** is a reservation: the scheduler only places the Pod on a node with that much unreserved capacity. A **limit** is a ceiling: go over the CPU limit and you get **throttled** (slowed down); go over the memory limit and the kernel **OOM-kills** the container. CPU is measured in millicores (`500m` = half a core), memory in bytes (`512Mi`).' },
        { type: 'code', lang: 'yaml', title: 'requests & limits', code: `
resources:
  requests: { cpu: 250m, memory: 256Mi }   # used for scheduling
  limits:   { memory: 512Mi }              # hard cap; OOMKilled above it
# Many teams set no CPU limit (throttling hurts latency) but always set a memory limit.` },
        { type: 'p', text: 'From requests and limits, Kubernetes assigns each Pod a **QoS class**, which decides who gets evicted first when a node runs out of memory. **Guaranteed** (requests = limits for every container) is evicted last. **Burstable** (some requests set) is in the middle. **BestEffort** (nothing set) goes first.' },
        { type: 'p', text: 'The scheduler then filters and scores nodes using extra rules. A **taint** on a node repels Pods (“GPU node, keep out”); only Pods with a matching **toleration** may land there. **Node affinity** attracts a Pod to nodes with certain labels (“only `zone=eu-west-1a`”, “prefer `instance-type=c7g`”). **Pod affinity / anti-affinity** places Pods relative to other Pods: anti-affinity is how you say “don’t put two replicas of the API on the same node”, so one node failure can’t take them all out.' },
        {
          type: 'iso',
          scene: {
            title: 'How the scheduler picks a node',
            nodes: [
              { id: 'pod', kind: 'container', x: 0, y: 2.6, label: 'New Pod', sub: 'req 500m / 512Mi', color: 'blue', desc: 'A Pod requesting half a core and 512 MiB, with no tolerations.' },
              { id: 'sch', kind: 'cpu', x: 2.6, y: 2.6, label: 'Scheduler', color: 'orange', desc: 'Runs two phases: **filter** (which nodes are possible) and **score** (which possible node is best).' },
              { id: 'na', kind: 'server', x: 5.4, y: 0.2, label: 'node-a', sub: 'gpu=true:NoSchedule', color: 'purple', desc: 'A GPU node tainted so that only GPU workloads with a matching toleration land here.' },
              { id: 'nb', kind: 'server', x: 5.4, y: 2.6, label: 'node-b', sub: '200m CPU free', color: 'slate', desc: 'A busy node: other Pods have already reserved almost all its CPU.' },
              { id: 'nc', kind: 'server', x: 5.4, y: 5, label: 'node-c', sub: '2 cores free', color: 'green', desc: 'Has room and no taints. Wins the scoring.' },
            ],
            edges: [{ from: 'pod', to: 'sch' }, { from: 'sch', to: 'na', dashed: true }, { from: 'sch', to: 'nb', dashed: true }, { from: 'sch', to: 'nc', dashed: true }],
            steps: [
              { title: 'A Pod needs a home', text: 'The new Pod requests 500m CPU and 512Mi. Requests, not actual usage, are what the scheduler counts.', focus: ['pod', 'sch'], flows: [{ from: 'pod', to: 'sch', label: 'schedule me' }], badges: [{ node: 'pod', text: 'Pending', tone: 'warn' }] },
              { title: 'Filter: taint', text: 'node-a has taint `gpu=true:NoSchedule` and the Pod has no toleration, so node-a is filtered out.', focus: ['sch', 'na'], flows: [{ from: 'sch', to: 'na', label: 'fits?' }], badges: [{ node: 'na', text: 'taint ✗', tone: 'bad' }] },
              { title: 'Filter: resources', text: 'node-b only has 200m CPU unreserved; 500m does not fit. Filtered out.', focus: ['sch', 'nb'], flows: [{ from: 'sch', to: 'nb', label: 'fits?' }], badges: [{ node: 'nb', text: 'Insufficient cpu', tone: 'bad' }] },
              { title: 'Score & bind', text: 'node-c passes every filter. Scoring (spread, affinity, image already cached) picks it, and the Pod is bound to node-c.', focus: ['sch', 'nc', 'pod'], flows: [{ from: 'sch', to: 'nc', label: 'bind', color: 'green' }], badges: [{ node: 'nc', text: 'selected', tone: 'good' }] },
              { title: 'If nothing fits', text: 'If every node is filtered out, the Pod stays **Pending** and `kubectl describe pod` shows `0/3 nodes are available: 1 node(s) had untolerated taint, 1 Insufficient cpu…`. A cluster autoscaler can then add a node.', focus: ['pod'], badges: [{ node: 'pod', text: '0/3 nodes available', tone: 'bad' }] },
            ],
          },
        },
        { type: 'p', text: 'A **PodDisruptionBudget (PDB)** protects you from *voluntary* disruptions, like a node being drained for an upgrade: “at least 2 Pods of `api` must stay up”. `kubectl drain` will wait rather than evict below that number. **PriorityClasses** rank Pods: when the cluster is full, the scheduler can **preempt** (evict) lower-priority Pods to make room for higher-priority ones, so your checkout service beats a batch job.' },
        { type: 'code', lang: 'yaml', title: 'keep 2 API Pods up during node maintenance', code: `
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata: { name: api-pdb }
spec:
  minAvailable: 2
  selector: { matchLabels: { app: api } }` },
        { type: 'callout', tone: 'sde', text: 'Set requests from real usage (look at p95 in your metrics), not guesses. Requests too high waste money; too low cause noisy-neighbour slowdowns and OOM kills. `OOMKilled` in `kubectl describe` almost always means your memory limit is below what the app actually uses.' },
      ],
    },
    {
      title: 'Scaling',
      subtopics: ['HPA', 'VPA', 'Cluster Autoscaler', 'Karpenter', 'KEDA (event-driven)'],
      blocks: [
        { type: 'p', text: 'There are two layers of scaling. **Pod scaling** changes how many Pods (or how big) your app has. **Node scaling** changes how many machines the cluster has, so those Pods have somewhere to run. They work together: Pod autoscalers create demand, node autoscalers supply capacity.' },
        {
          type: 'list',
          items: [
            '**HPA (Horizontal Pod Autoscaler)**: adds/removes *replicas* based on a metric, usually CPU utilisation vs request. Formula: `desired = ceil(current × currentMetric / target)`. 2 Pods at 90% CPU with a 50% target → `ceil(2 × 90/50) = 4`.',
            '**VPA (Vertical Pod Autoscaler)**: adjusts a Pod’s *requests/limits* based on observed usage (right-sizing). Often run in “recommend only” mode, since applying changes restarts Pods. Do not use it together with HPA on the same CPU metric.',
            '**Cluster Autoscaler**: watches for Pods stuck Pending because no node fits, and grows the cloud node group (e.g. an AWS Auto Scaling Group). Also removes under-used nodes.',
            '**Karpenter**: a newer node autoscaler (from AWS, now multi-cloud). Instead of fixed node groups, it looks at the pending Pods and launches the *cheapest instance type that fits them* directly, often in under a minute, and consolidates nodes to save cost.',
            '**KEDA (Kubernetes Event-Driven Autoscaling)**: scales on external signals such as queue length, Kafka lag or a Prometheus query, and can scale to **zero** when there is no work. Perfect for queue workers.',
          ],
        },
        {
          type: 'iso',
          scene: {
            title: 'HPA scales out, Cluster Autoscaler adds a node',
            zones: [
              { id: 'n1', x: 2.2, y: -0.6, w: 1.6, d: 4.2, label: 'node-1', color: 'green' },
              { id: 'n2', x: 4.8, y: -0.6, w: 1.6, d: 4.2, label: 'node-2', color: 'teal' },
              { id: 'n3', x: 7.4, y: 0.4, w: 1.6, d: 2.4, label: 'node-3 (new)', color: 'yellow', appear: 4 },
            ],
            nodes: [
              { id: 'hpa', kind: 'k8s', x: -0.4, y: 0.8, label: 'HPA', sub: 'target CPU 50%', color: 'blue', desc: 'Every 15 s it reads metrics and sets the Deployment’s `replicas` field. It never starts Pods itself; the ReplicaSet does.' },
              { id: 'ms', kind: 'monitor', x: -0.4, y: 3.6, label: 'metrics-server', color: 'slate', desc: 'Collects CPU/memory usage from every kubelet and serves it through the metrics API.' },
              { id: 'p1', kind: 'container', x: 3, y: 0.2, label: 'api-1', color: 'blue', desc: 'Existing replica.' },
              { id: 'p2', kind: 'container', x: 3, y: 2.6, label: 'api-2', color: 'blue', desc: 'Existing replica.' },
              { id: 'p3', kind: 'container', x: 5.6, y: 0.2, label: 'api-3', color: 'green', appear: 1, desc: 'Added by the HPA.' },
              { id: 'p4', kind: 'container', x: 5.6, y: 2.6, label: 'api-4', color: 'green', appear: 1, desc: 'Added by the HPA. node-2 is now full.' },
              { id: 'p5', kind: 'container', x: 8.2, y: 1.6, label: 'api-5', color: 'yellow', appear: 2, desc: 'Wanted by the HPA, but no node has room for its request, so it waits in Pending.' },
              { id: 'ca', kind: 'k8s', x: 5.6, y: 5.4, label: 'Cluster Autoscaler', color: 'orange', appear: 3, desc: 'Notices unschedulable Pods and asks the cloud to grow the node group. Karpenter would do the same job by launching a best-fit instance directly.' },
              { id: 'cloud', kind: 'cloud', x: 9, y: 5.4, label: 'Cloud API', sub: 'ASG / EC2', color: 'slate', appear: 3, desc: 'Launches a new VM which boots, joins the cluster, and becomes a node.' },
            ],
            edges: [{ from: 'ms', to: 'hpa' }, { from: 'ca', to: 'cloud' }],
            steps: [
              { title: 'Traffic spike', text: 'Two Pods run at 90% CPU against a 50% target. metrics-server reports this to the HPA.', focus: ['hpa', 'ms', 'p1', 'p2'], flows: [{ from: 'p1', to: 'ms', label: 'cpu 90%' }, { from: 'p2', to: 'ms', label: 'cpu 90%' }, { from: 'ms', to: 'hpa' }], badges: [{ node: 'p1', text: '90%', tone: 'bad' }, { node: 'p2', text: '90%', tone: 'bad' }] },
              { title: 'HPA: 2 → 4', text: '`ceil(2 × 90 / 50) = 4`. The HPA sets `replicas: 4`; the new Pods land on node-2 and load per Pod drops.', focus: ['hpa', 'p3', 'p4'], flows: [{ from: 'hpa', to: 'p3', label: 'replicas=4' }, { from: 'hpa', to: 'p4' }], badges: [{ node: 'p3', text: 'new', tone: 'good' }, { node: 'p4', text: 'new', tone: 'good' }] },
              { title: 'Out of room', text: 'Traffic keeps growing and the HPA asks for a 5th Pod. Both nodes are fully reserved, so `api-5` is **Pending**.', focus: ['hpa', 'p5'], flows: [{ from: 'hpa', to: 'p5', label: 'replicas=5' }], badges: [{ node: 'p5', text: 'Pending', tone: 'warn' }] },
              { title: 'Cluster Autoscaler', text: 'The Cluster Autoscaler sees an unschedulable Pod and asks the cloud to add one node to the group.', focus: ['ca', 'cloud', 'p5'], flows: [{ from: 'p5', to: 'ca', label: 'unschedulable' }, { from: 'ca', to: 'cloud', label: 'desired +1' }] },
              { title: 'New node joins', text: 'About a minute later node-3 registers, the scheduler places `api-5` on it, and it starts serving. When traffic drops, both autoscalers scale back down.', focus: ['p5', 'cloud'], flows: [{ from: 'cloud', to: 'p5', label: 'node-3 ready', color: 'green' }], badges: [{ node: 'p5', text: 'Running', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'an HPA in 10 lines', code: `
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: api }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: api }
  minReplicas: 2
  maxReplicas: 20
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 50 } }` },
        { type: 'callout', tone: 'warn', text: 'HPA percentages are relative to the **request**. No CPU request → the HPA cannot compute utilisation and does nothing. And autoscaling only helps if your app is stateless and starts fast.' },
      ],
    },
    {
      title: 'Health & lifecycle',
      subtopics: ['Liveness, readiness, startup probes', 'Rolling updates & rollbacks', 'Graceful shutdown'],
      blocks: [
        { type: 'p', text: 'The kubelet checks your containers with **probes** (an HTTP GET, a TCP connect, or a command). They answer three different questions, and mixing them up causes outages:' },
        {
          type: 'table',
          head: ['Probe', 'Question', 'On failure', 'Typical check'],
          rows: [
            ['**Startup**', 'Has the app finished booting?', 'Keep waiting (other probes are paused); kill only after the deadline', '`/healthz` with a generous `failureThreshold`'],
            ['**Readiness**', 'Should this Pod receive traffic *right now*?', 'Removed from Service endpoints (no restart)', '`/ready`: can I reach my DB, are caches warm?'],
            ['**Liveness**', 'Is the process stuck beyond repair?', 'Container is **restarted**', '`/healthz`: cheap, checks only the process itself'],
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Never make a **liveness** probe depend on a downstream service (DB, another API). If the DB blips, every Pod fails liveness and Kubernetes restarts your whole fleet at once, turning a small hiccup into an outage. Dependencies belong in readiness, if anywhere.' },
        { type: 'p', text: 'A **rolling update** replaces Pods a few at a time so the service never goes down. `maxSurge` controls how many extra new Pods may exist during the rollout, `maxUnavailable` how many old ones may be missing. The readiness probe is the gate: an old Pod is only removed once a new one reports Ready. If the new version never becomes ready, the rollout simply stalls with old Pods still serving. A **rollback** (`kubectl rollout undo`) just scales the previous ReplicaSet back up, because Deployments keep old ReplicaSets around as history.' },
        {
          type: 'iso',
          scene: {
            title: 'Rolling update gated by readiness',
            caption: 'maxSurge 1, maxUnavailable 0: capacity never drops below 3.',
            nodes: [
              { id: 'svc', kind: 'lb', x: 0, y: 2.4, label: 'Service', sub: 'app=api', color: 'teal', desc: 'Only sends traffic to Pods whose readiness probe passes.' },
              { id: 'a', kind: 'container', x: 3, y: 0, label: 'api v1 · a', color: 'slate', vanish: 3, desc: 'Old version Pod.' },
              { id: 'b', kind: 'container', x: 3, y: 2.4, label: 'api v1 · b', color: 'slate', vanish: 4, desc: 'Old version Pod.' },
              { id: 'c', kind: 'container', x: 3, y: 4.8, label: 'api v1 · c', color: 'slate', vanish: 5, desc: 'Old version Pod.' },
              { id: 'd', kind: 'container', x: 6, y: 0, label: 'api v2 · d', color: 'green', appear: 1, desc: 'New version Pod. Receives traffic only after its readiness probe passes.' },
              { id: 'e', kind: 'container', x: 6, y: 2.4, label: 'api v2 · e', color: 'green', appear: 3, desc: 'Second new Pod.' },
              { id: 'f', kind: 'container', x: 6, y: 4.8, label: 'api v2 · f', color: 'green', appear: 4, desc: 'Third new Pod.' },
            ],
            edges: [{ from: 'svc', to: 'a' }, { from: 'svc', to: 'b' }, { from: 'svc', to: 'c' }, { from: 'svc', to: 'd', dashed: true }, { from: 'svc', to: 'e', dashed: true }, { from: 'svc', to: 'f', dashed: true }],
            steps: [
              { title: 'v1 serving', text: 'Three v1 Pods are Ready and in the Service’s endpoints. You run `kubectl set image deploy/api api=api:v2`.', flows: [{ from: 'svc', to: 'a' }, { from: 'svc', to: 'b' }, { from: 'svc', to: 'c' }] },
              { title: 'Surge one new Pod', text: 'A v2 Pod starts. Its readiness probe is still failing (warming caches), so it gets **no traffic** yet.', focus: ['svc', 'd'], flows: [{ from: 'svc', to: 'a' }, { from: 'svc', to: 'b' }, { from: 'svc', to: 'c' }], badges: [{ node: 'd', text: 'ready ✗', tone: 'warn' }] },
              { title: 'Ready → swap one', text: 'v2·d passes readiness and joins the endpoints. Only now does v1·a get `SIGTERM`, leave the endpoints and drain.', focus: ['d', 'a'], flows: [{ from: 'svc', to: 'd', color: 'green' }, { from: 'svc', to: 'b' }, { from: 'svc', to: 'c' }], badges: [{ node: 'd', text: 'ready ✓', tone: 'good' }, { node: 'a', text: 'SIGTERM', tone: 'warn' }] },
              { title: 'Repeat', text: 'v2·e comes up and becomes Ready; v1·b is terminated. At every moment at least 3 Pods are serving.', focus: ['e', 'b'], flows: [{ from: 'svc', to: 'd' }, { from: 'svc', to: 'e', color: 'green' }, { from: 'svc', to: 'c' }], badges: [{ node: 'e', text: 'ready ✓', tone: 'good' }, { node: 'b', text: 'SIGTERM', tone: 'warn' }] },
              { title: 'Last one', text: 'v2·f becomes Ready; v1·c drains and exits.', focus: ['f', 'c'], flows: [{ from: 'svc', to: 'd' }, { from: 'svc', to: 'e' }, { from: 'svc', to: 'f', color: 'green' }], badges: [{ node: 'c', text: 'SIGTERM', tone: 'warn' }] },
              { title: 'Done (and undo-able)', text: 'All traffic is on v2. The old ReplicaSet is kept at 0 replicas, so `kubectl rollout undo deploy/api` brings v1 back in seconds.', flows: [{ from: 'svc', to: 'd' }, { from: 'svc', to: 'e' }, { from: 'svc', to: 'f' }], badges: [{ node: 'svc', text: 'revision 2', tone: 'info' }] },
            ],
          },
        },
        { type: 'h', text: 'Graceful shutdown' },
        { type: 'p', text: 'When a Pod is deleted, Kubernetes does two things *in parallel*: removes it from Service endpoints, and sends the container `SIGTERM`. After `terminationGracePeriodSeconds` (default 30 s) it sends `SIGKILL`. A well-behaved app catches `SIGTERM`, stops accepting new requests, finishes in-flight ones, closes DB connections, then exits. Because endpoint removal takes a moment to reach every node, many teams add a short `preStop` sleep so no new requests arrive at a Pod that is already shutting down.' },
        { type: 'code', lang: 'typescript', title: 'graceful shutdown in Node.js', code: `
const server = app.listen(8080);

process.on("SIGTERM", () => {
  console.log("SIGTERM: draining");
  server.close(async () => {        // stop accepting, wait for in-flight requests
    await db.end();                 // close pools cleanly
    process.exit(0);
  });
});` },
      ],
    },
    {
      title: 'Security',
      subtopics: ['RBAC, ServiceAccounts', 'Pod Security Standards', 'Security contexts', 'Secrets encryption', 'Admission controllers'],
      blocks: [
        { type: 'p', text: 'Every request to the API server goes through three gates: **authentication** (who are you? a user via OIDC/cloud IAM, or a Pod via its ServiceAccount token), **authorization** (are you allowed to do this?), and **admission** (is this object acceptable?). **RBAC** (Role-Based Access Control) is the authorization layer. A **Role** lists allowed verbs on resources in one namespace (`get, list` on `pods`); a **ClusterRole** does the same cluster-wide. A **RoleBinding** grants a Role to a user, group, or **ServiceAccount**, the identity a Pod uses when it talks to the API.' },
        { type: 'code', lang: 'yaml', title: 'read-only access to Pods in one namespace', code: `
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { namespace: shop, name: pod-reader }
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]          # no "secrets", no "delete"
---
kind: RoleBinding
apiVersion: rbac.authorization.k8s.io/v1
metadata: { namespace: shop, name: alice-reads-pods }
subjects: [{ kind: User, name: alice@acme.com }]
roleRef: { kind: Role, name: pod-reader, apiGroup: rbac.authorization.k8s.io }` },
        {
          type: 'iso',
          scene: {
            title: 'RBAC stops a user, NetworkPolicy stops a Pod',
            zones: [
              { id: 'web', x: -0.8, y: 3.2, w: 1.6, d: 1.8, label: 'ns: web', color: 'blue' },
              { id: 'api', x: 2, y: 3.2, w: 1.6, d: 1.8, label: 'ns: api', color: 'purple' },
              { id: 'data', x: 4.8, y: 3.2, w: 1.6, d: 1.8, label: 'ns: data', color: 'green' },
            ],
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 0.2, label: 'alice', sub: 'role: pod-reader', desc: 'A developer authenticated through the company SSO (OIDC). Bound to the `pod-reader` Role in namespace `shop`.' },
              { id: 'apis', kind: 'k8s', x: 2.8, y: 0.2, label: 'API server', color: 'blue', desc: 'Authenticates the request, then asks the RBAC authorizer: is this user allowed this verb on this resource in this namespace?' },
              { id: 'rbac', kind: 'lock', x: 5.6, y: 0.2, label: 'RBAC', sub: 'Roles + Bindings', color: 'yellow', desc: 'Evaluates Roles/ClusterRoles bound to the user. RBAC is allow-only: anything not granted is denied.' },
              { id: 'fe', kind: 'container', x: 0, y: 4.1, label: 'frontend', color: 'blue', desc: 'A public-facing Pod, the most likely to be compromised.' },
              { id: 'be', kind: 'container', x: 2.8, y: 4.1, label: 'backend', color: 'purple', desc: 'The API Pod that legitimately needs the database.' },
              { id: 'db', kind: 'db', x: 5.6, y: 4.1, label: 'postgres', color: 'green', desc: 'The database Pod. Protected by a NetworkPolicy from step 3 onward.' },
              { id: 'np', kind: 'firewall', x: 4.2, y: 6.8, label: 'NetworkPolicy', sub: 'allow api → db', color: 'red', appear: 3, desc: 'Selects `app=postgres` and only allows ingress from Pods in namespace `api` on port 5432. Enforced by the CNI (Calico/Cilium).' },
            ],
            edges: [{ from: 'dev', to: 'apis' }, { from: 'apis', to: 'rbac' }, { from: 'fe', to: 'be' }, { from: 'be', to: 'db' }, { from: 'np', to: 'db', dashed: true }],
            steps: [
              { title: 'Allowed: list pods', text: '`kubectl get pods -n shop`: RBAC finds the `pod-reader` binding, so the request succeeds.', focus: ['dev', 'apis', 'rbac'], flows: [{ from: 'dev', to: 'apis', label: 'get pods' }, { from: 'apis', to: 'rbac', label: 'allowed?' }], badges: [{ node: 'rbac', text: 'ALLOW', tone: 'good' }] },
              { title: 'Denied: read secrets', text: '`kubectl get secrets -n shop`: no Role grants `secrets`, so the API server returns **403 Forbidden**. Nothing is read from etcd.', focus: ['dev', 'apis', 'rbac'], flows: [{ from: 'dev', to: 'apis', label: 'get secrets' }, { from: 'apis', to: 'dev', label: '403', color: 'red' }], badges: [{ node: 'rbac', text: 'DENY', tone: 'bad' }] },
              { title: 'Flat network by default', text: 'Without policies, any Pod can reach any Pod. A compromised frontend can connect straight to Postgres.', focus: ['fe', 'db'], flows: [{ from: 'fe', to: 'db', label: ':5432', color: 'red' }], badges: [{ node: 'fe', text: 'compromised', tone: 'bad' }] },
              { title: 'Policy applied', text: 'A NetworkPolicy now protects Postgres: only Pods from namespace `api` may connect on 5432. The frontend’s packets are dropped.', focus: ['fe', 'db', 'np'], flows: [{ from: 'fe', to: 'db', label: ':5432', color: 'red' }], badges: [{ node: 'np', text: 'DROP', tone: 'bad' }] },
              { title: 'Legit traffic still flows', text: 'The backend Pod matches the allow rule, so its queries go through. Least privilege, enforced by the network.', focus: ['be', 'db', 'np'], flows: [{ from: 'be', to: 'db', label: 'SELECT', color: 'green' }], badges: [{ node: 'db', text: 'allowed', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Pod Security Standards** are three built-in profiles for how locked-down a Pod must be: **Privileged** (anything goes), **Baseline** (blocks obvious escalations like host networking or privileged containers), and **Restricted** (must run as non-root, drop all Linux capabilities, etc.). They are enforced per namespace by the built-in Pod Security Admission controller with a label like `pod-security.kubernetes.io/enforce: restricted`.' },
        { type: 'p', text: 'A **security context** is where a Pod meets those rules: settings like `runAsNonRoot`, `readOnlyRootFilesystem`, `allowPrivilegeEscalation: false` and `capabilities.drop: [ALL]`. Together they mean that even if an attacker gets code execution inside your container, they are an unprivileged user on a read-only filesystem.' },
        { type: 'code', lang: 'yaml', title: 'a hardened container', code: `
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  capabilities: { drop: ["ALL"] }` },
        { type: 'p', text: '**Secrets encryption**: by default Secrets sit in etcd only base64-encoded, so anyone with an etcd backup can read them. Enabling **encryption at rest** (an `EncryptionConfiguration`, ideally with a cloud KMS key, which EKS/GKE offer as a checkbox) makes the API server encrypt them before writing to etcd. Many teams go further and keep secrets in Vault or a cloud secret manager (see the DevSecOps chapter).' },
        { type: 'p', text: '**Admission controllers** are plugins that inspect (and can modify or reject) every object after authorization but before it is saved. *Mutating* admission can inject defaults or sidecars; *validating* admission can enforce rules like “images must come from our registry” or “every Pod needs resource limits”. Pod Security Admission is one; policy engines like Kyverno and OPA Gatekeeper plug in through admission webhooks.' },
      ],
    },
    {
      title: 'Packaging',
      subtopics: ['Helm (charts, values, templating)', 'Kustomize (bases, overlays)'],
      blocks: [
        { type: 'p', text: 'A real app is a dozen YAML files (Deployment, Service, Ingress, HPA, ConfigMap…) and you need slightly different versions for dev, staging and prod. Copy-pasting them is a recipe for drift. Two tools solve this in different ways.' },
        { type: 'p', text: '**Helm** is a package manager. A **chart** is a folder of YAML **templates** written with Go templating (`{{ .Values.replicas }}`), plus a `values.yaml` of defaults. You install a chart with your own values and Helm renders the final YAML, applies it, and tracks it as a **release** you can upgrade or roll back. Public charts exist for almost everything (Postgres, Prometheus, ingress-nginx).' },
        { type: 'code', lang: 'yaml', title: 'Helm: template + values', code: `
# templates/deployment.yaml
spec:
  replicas: {{ .Values.replicas }}
  template:
    spec:
      containers:
        - name: api
          image: "{{ .Values.image.repo }}:{{ .Values.image.tag }}"
---
# values-prod.yaml
replicas: 6
image: { repo: ghcr.io/acme/api, tag: "1.4.2" }

# helm upgrade --install api ./chart -f values-prod.yaml` },
        { type: 'p', text: '**Kustomize** takes the opposite approach: no templates. You write plain, valid YAML as a **base**, then **overlays** per environment that *patch* it (“in prod, replicas = 6 and add this label”). It is built into kubectl (`kubectl apply -k`).' },
        { type: 'code', lang: 'yaml', title: 'Kustomize: base + prod overlay', code: `
# overlays/prod/kustomization.yaml
resources: [../../base]             # plain YAML, no templating
images:
  - name: ghcr.io/acme/api
    newTag: "1.4.2"
patches:
  - target: { kind: Deployment, name: api }
    patch: |
      - op: replace
        path: /spec/replicas
        value: 6` },
        {
          type: 'compare',
          items: [
            { title: 'Helm', points: ['Templates + values → YAML', 'Releases with history & rollback', 'Huge ecosystem of public charts', 'Templates can become hard to read'] },
            { title: 'Kustomize', points: ['Plain YAML + patches', 'No new language to learn', 'Great for your own apps per env', 'No packaging/versioning of releases'] },
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Common combo: install third-party software with Helm charts, manage your own services with Kustomize overlays (or a small in-house Helm chart). GitOps tools like Argo CD understand both.' },
      ],
    },
    {
      title: 'Extending K8s',
      optional: true,
      subtopics: ['CRDs', 'Operators & controllers', 'Operator SDK / Kubebuilder'],
      blocks: [
        { type: 'p', text: 'Kubernetes is really a database of objects plus loops that act on them, and you can add your own of both. A **CRD (CustomResourceDefinition)** teaches the API server a new object type, say `kind: PostgresCluster`. After that, `kubectl get postgresclusters` works and the objects are stored in etcd like any built-in one.' },
        { type: 'p', text: 'A CRD on its own does nothing. A **controller** is a program (usually running as a Pod) that watches those objects and reconciles reality to match, exactly like the built-in Deployment controller. An **operator** is a controller that encodes a human operator’s knowledge for one piece of software: how to deploy a Postgres cluster, fail over, take backups, upgrade versions. cert-manager, Prometheus Operator and CloudNativePG are all operators.' },
        { type: 'code', lang: 'yaml', title: 'using an operator: declare a database, get a database', code: `
apiVersion: postgresql.cnpg.io/v1
kind: Cluster                 # a custom resource, defined by a CRD
metadata: { name: orders-db }
spec:
  instances: 3                # operator creates primary + 2 replicas
  storage: { size: 20Gi }
  backup:
    barmanObjectStore: { destinationPath: s3://acme-backups/orders }` },
        { type: 'p', text: '**Kubebuilder** and the **Operator SDK** (which builds on it) are Go frameworks that generate the boilerplate: CRD schemas from Go structs, the watch/queue machinery, and a `Reconcile()` function stub you fill in. Your job is just “given this object, make the world match it, and be safe to run again”.' },
        { type: 'code', lang: 'go', title: 'the heart of every operator', code: `
func (r *CacheReconciler) Reconcile(ctx context.Context, req ctrl.Request) (ctrl.Result, error) {
    var c cachev1.Cache
    if err := r.Get(ctx, req.NamespacedName, &c); err != nil {
        return ctrl.Result{}, client.IgnoreNotFound(err)
    }
    // desired: a Deployment with c.Spec.Size replicas
    dep := buildDeployment(c)
    if err := r.createOrUpdate(ctx, dep); err != nil {
        return ctrl.Result{}, err             // retried with backoff
    }
    return ctrl.Result{}, nil                 // idempotent: safe to run again
}` },
      ],
    },
    {
      title: 'Running clusters',
      subtopics: ['Local: kind, minikube, k3s', 'Managed: EKS, AKS, GKE', 'kubeadm & cluster upgrades', 'etcd backup / restore', 'Multi-cluster'],
      blocks: [
        { type: 'p', text: 'For learning and testing, run Kubernetes on your laptop. **kind** (“Kubernetes in Docker”) runs each node as a Docker container and starts in seconds: ideal for CI. **minikube** runs a single-node cluster in a VM or container with handy add-ons (dashboard, ingress). **k3s** is a tiny, production-capable distribution (single binary, SQLite instead of etcd by default) popular on edge devices and Raspberry Pis.' },
        { type: 'code', lang: 'bash', title: 'a throwaway cluster in 30 seconds', code: `
kind create cluster --name dev
kubectl get nodes                 # dev-control-plane   Ready
kubectl create deployment hello --image=nginx --replicas=2
kind delete cluster --name dev` },
        { type: 'p', text: 'In production most teams use a **managed** service: **EKS** (AWS), **AKS** (Azure) or **GKE** (Google). The provider runs, patches and backs up the control plane (API server, etcd) and you manage the worker nodes, often as managed node groups. GKE Autopilot and EKS Fargate go further and hide the nodes entirely. The cost is less control and some cloud-specific glue (IAM integration, load balancer controllers).' },
        { type: 'p', text: 'If you run it yourself, **kubeadm** is the official tool to bootstrap a cluster (`kubeadm init` on the first control-plane node, `kubeadm join` on the rest). **Upgrades** go one minor version at a time (1.29 → 1.30 → 1.31): upgrade the control plane first, then drain each worker node (respecting PDBs), upgrade its kubelet, and uncordon it. Kubernetes releases about three minor versions a year and supports each for roughly 14 months, so upgrades are a regular chore, even on managed services.' },
        { type: 'p', text: '**etcd backup / restore**: etcd *is* the cluster’s memory. On self-managed clusters you snapshot it regularly (`etcdctl snapshot save`) and store the file off-cluster; restoring the snapshot rebuilds the control plane’s state. Managed services do this for you. Note that etcd backups contain object definitions, not the data in your Pods’ volumes (that needs a tool like Velero, see the SRE chapter).' },
        { type: 'code', lang: 'bash', title: 'etcd snapshot (self-managed clusters)', code: `
ETCDCTL_API=3 etcdctl snapshot save /backup/etcd-$(date +%F).db \\
  --endpoints=https://127.0.0.1:2379 \\
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \\
  --cert=/etc/kubernetes/pki/etcd/server.crt \\
  --key=/etc/kubernetes/pki/etcd/server.key` },
        { type: 'p', text: '**Multi-cluster**: big organisations run many clusters, per region (latency, data residency), per environment (prod isolated from dev), or per team, because one giant cluster is one giant blast radius. The hard parts are deploying to all of them consistently (GitOps with Argo CD ApplicationSets), routing traffic between them (global load balancers, multi-cluster service meshes), and seeing them all in one place.' },
      ],
    },
    {
      title: 'Troubleshooting',
      subtopics: ['kubectl describe / logs / events', 'CrashLoopBackOff, ImagePullBackOff, Pending', 'k9s', 'Debug containers'],
      blocks: [
        { type: 'p', text: 'Almost every Kubernetes problem is solved with three commands. `kubectl describe` shows an object’s full spec, status, and the **events** at the bottom (scheduling decisions, image pulls, probe failures, OOM kills). `kubectl logs` shows a container’s stdout/stderr; add `--previous` to see the logs of the *crashed* instance before the restart. `kubectl get events` shows recent cluster-wide happenings in time order.' },
        { type: 'code', lang: 'bash', title: 'the debugging loop', code: `
kubectl get pods -n shop                          # what state is it in?
kubectl describe pod api-7f9-c -n shop            # read the Events at the bottom
kubectl logs api-7f9-c -n shop --previous         # logs from the crashed container
kubectl get events -n shop --sort-by=.lastTimestamp
kubectl rollout status deploy/api -n shop         # is a rollout stuck?` },
        {
          type: 'table',
          head: ['Status', 'What it means', 'Usual causes', 'Where to look'],
          rows: [
            ['**CrashLoopBackOff**', 'The container starts, exits, and Kubernetes waits longer and longer before restarting it', 'App crashes on boot (missing env var, bad config, cannot reach DB), liveness probe failing, OOMKilled', '`logs --previous`, `describe` (Last State, Exit Code 137 = OOM)'],
            ['**ImagePullBackOff**', 'The node cannot download the image', 'Typo in image name/tag, tag does not exist, private registry without `imagePullSecrets`, rate limiting', '`describe` events: “manifest unknown”, “unauthorized”'],
            ['**Pending**', 'The Pod has not been placed on a node', 'Not enough CPU/memory, taints, affinity rules, PVC not bound', '`describe` events: “0/5 nodes are available: …”'],
            ['**Running but not Ready**', 'Up, but failing readiness', 'Dependency down, wrong probe path/port', '`describe` (Readiness probe failed), `get endpoints`'],
          ],
        },
        { type: 'p', text: '**k9s** is a terminal UI for Kubernetes: a live, keyboard-driven view of Pods, logs, events and resources across namespaces. Press `l` for logs, `d` to describe, `s` for a shell. Many engineers live in it instead of typing kubectl commands.' },
        { type: 'p', text: '**Debug containers**: production images are often “distroless” with no shell, `curl` or `nslookup`. `kubectl debug` attaches a temporary **ephemeral container** with your favourite tools to a running Pod, sharing its network (and optionally its process namespace), so you can poke around without rebuilding the image.' },
        { type: 'code', lang: 'bash', title: 'debug a shell-less Pod', code: `
# attach a busybox shell that shares the Pod's network and sees its processes
kubectl debug -it api-7f9-c --image=busybox --target=api -- sh
/ # wget -qO- localhost:8080/healthz
/ # nslookup payments` },
        { type: 'callout', tone: 'key', text: 'Read the **Events**. Nine times out of ten, `kubectl describe` already tells you exactly what is wrong in plain English at the bottom of the output.' },
      ],
    },
    {
      title: 'Certifications',
      optional: true,
      subtopics: ['CKAD', 'CKA', 'CKS'],
      blocks: [
        { type: 'p', text: 'The CNCF offers three hands-on Kubernetes exams. There are no multiple-choice questions: you get a terminal and real clusters, and must fix and build things within two hours. They are well respected precisely because you cannot pass by memorising.' },
        {
          type: 'table',
          head: ['Exam', 'For', 'Focus'],
          rows: [
            ['**CKAD** (Certified Kubernetes Application Developer)', 'Developers', 'Deploying apps: Pods, Deployments, Services, ConfigMaps/Secrets, probes, Jobs, Helm basics. The best fit for an SDE.'],
            ['**CKA** (Certified Kubernetes Administrator)', 'Ops / platform engineers', 'Running clusters: kubeadm install & upgrade, etcd backup/restore, networking, storage, troubleshooting nodes.'],
            ['**CKS** (Certified Kubernetes Security Specialist)', 'Security-minded ops', 'Hardening: RBAC, NetworkPolicies, Pod Security, image scanning, runtime security (Falco), supply chain. Requires an active CKA.'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Speed matters in these exams: practise imperative shortcuts (`kubectl create deploy … --dry-run=client -o yaml > d.yaml`) and get fluent with `kubectl explain` instead of searching docs.' },
      ],
    },
  ],
  sde: [
    'Write and review your service’s Deployment YAML: correct labels/selectors, resource requests from real usage, and separate liveness vs readiness endpoints in your code (`/healthz` vs `/ready`).',
    'Handle `SIGTERM` in every service so rolling deploys and autoscaling never drop in-flight requests; add a short `preStop` sleep if you see 502s during deploys.',
    'Debug your own incidents: `kubectl get pods` → `describe` (events) → `logs --previous`. Recognise CrashLoopBackOff, ImagePullBackOff, OOMKilled and Pending on sight instead of waiting for the platform team.',
    'Call other services by Service DNS name (`http://payments.billing`), never by Pod IP, and know to check `kubectl get endpoints` when a call fails.',
    'Read config from env vars / mounted files so the same image runs in every environment; never bake secrets into images.',
    'In design docs, state how the service scales (HPA metric and target, min/max replicas), whether it is stateless, and what PodDisruptionBudget it needs.',
    'Use kind or k3s locally to reproduce a deploy or test a Helm chart / Kustomize overlay before opening a PR to the infra repo.',
  ],
  project: 'Deploy a microservice app to a kind/EKS cluster with Helm, Ingress + TLS (cert-manager), HPA and NetworkPolicies.',
  tools: 'kubectl, Helm, Kustomize, k9s, kind, Lens',
};

export default chapter;
