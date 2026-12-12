import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'docker',
  track: 'devops',
  order: 7,
  title: 'Containers (Docker)',
  why: 'Standard unit of packaging and shipping software.',
  level: 'Intermediate',
  duration: '3 weeks',
  tldr:
    'A **container** is a normal Linux process that the kernel fences off so it sees its own files, network and process list, with limits on CPU and memory. A **container image** is a read-only, layered snapshot of everything the app needs (OS libraries, runtime, code). Docker made it easy to build images from a `Dockerfile`, ship them through a **registry**, and run the exact same thing on a laptop, a CI runner or a production server.',
  analogy:
    'Before shipping containers, every cargo item (sacks, barrels, crates) was loaded by hand in a different way. The steel shipping container standardised the box, so any crane, ship or truck can move it without caring what is inside. A Docker image is that standard box for software.',
  topics: [
    {
      title: 'Container concepts',
      subtopics: ['VMs vs containers', 'Namespaces & cgroups', 'Union / overlay filesystem', 'OCI image & runtime spec'],
      blocks: [
        { type: 'p', text: 'A **virtual machine (VM)** pretends to be a whole computer: a **hypervisor** splits real hardware into virtual hardware, and each VM boots its own full operating system with its own kernel. A **container** does not virtualise hardware at all. It is just a process on the host, sharing the host’s Linux kernel, but wrapped so it *thinks* it is alone. That is why containers start in milliseconds and weigh megabytes, while VMs take tens of seconds and gigabytes.' },
        { type: 'p', text: 'Two kernel features do the wrapping. **Namespaces** control what a process can *see*: the PID namespace gives it its own process list (your app is PID 1), the network namespace its own IP and ports, the mount namespace its own filesystem, plus UTS (hostname), IPC and user namespaces. **cgroups** (control groups) control what it can *use*: CPU shares, memory limit, disk I/O. Exceed the memory cgroup and the kernel kills the process (OOM kill).' },
        {
          type: 'iso',
          scene: {
            title: 'VMs vs containers on the same hardware',
            zones: [
              { id: 'vmz', x: -0.8, y: -1.2, w: 7.6, d: 4.4, label: 'Virtual machines', color: 'purple' },
              { id: 'ctz', x: -0.8, y: 4.4, w: 10.4, d: 4.2, label: 'Containers', color: 'teal' },
            ],
            nodes: [
              { id: 'hw1', kind: 'cpu', x: 0, y: 1, label: 'Hardware', sub: 'host A', desc: 'A physical server: CPUs, RAM, disks, NICs.' },
              { id: 'hyp', kind: 'box', x: 2.4, y: 1, label: 'Hypervisor', sub: 'KVM / ESXi', color: 'purple', desc: 'Software that slices real hardware into virtual CPUs, RAM and disks for each VM.' },
              { id: 'vm1', kind: 'server', x: 5.4, y: -0.4, label: 'VM 1', sub: 'own kernel + OS', color: 'purple', desc: 'A complete guest OS (kernel, systemd, libraries) plus your app. Strong isolation, but heavy.' },
              { id: 'vm2', kind: 'server', x: 5.4, y: 2, label: 'VM 2', sub: 'own kernel + OS', color: 'purple', desc: 'Another full guest OS. Each VM pays the memory and boot cost of a whole operating system.' },
              { id: 'hw2', kind: 'cpu', x: 0, y: 6.4, label: 'Hardware', sub: 'host B', desc: 'Same kind of physical server.' },
              { id: 'kern', kind: 'box', x: 2.4, y: 6.4, label: 'Host kernel', sub: 'Linux + runtime', color: 'teal', desc: 'One Linux kernel shared by every container. The container runtime asks it to create namespaces and cgroups.' },
              { id: 'c1', kind: 'container', x: 5.6, y: 5.2, label: 'api', sub: 'process', color: 'teal', desc: 'A container: really just a process (or a few) with its own namespaces and cgroup limits.' },
              { id: 'c2', kind: 'container', x: 5.6, y: 7.6, label: 'worker', sub: 'process', color: 'teal', desc: 'Another isolated process on the same kernel.' },
              { id: 'c3', kind: 'container', x: 8.6, y: 6.4, label: 'cron', sub: 'mem limit 512M', color: 'teal', desc: 'A third container, with a cgroup memory limit of 512 MB.' },
            ],
            edges: [{ from: 'hw1', to: 'hyp' }, { from: 'hyp', to: 'vm1' }, { from: 'hyp', to: 'vm2' }, { from: 'hw2', to: 'kern' }, { from: 'kern', to: 'c1' }, { from: 'kern', to: 'c2' }, { from: 'kern', to: 'c3' }],
            steps: [
              { title: 'Two ways to share a server', text: 'Top: hardware split into VMs by a hypervisor. Bottom: one kernel running isolated processes. Both let several apps share one machine safely.' },
              { title: 'VMs boot a whole OS', text: 'Each VM gets virtual hardware and boots a full kernel and OS. Strong walls, but each costs GBs of RAM and 30–60 s to start.', focus: ['hw1', 'hyp', 'vm1', 'vm2'], flows: [{ from: 'hyp', to: 'vm1', label: 'boot OS' }, { from: 'hyp', to: 'vm2', label: 'boot OS' }], badges: [{ node: 'vm1', text: '2 GB · 40 s', tone: 'warn' }] },
              { title: 'Containers are processes', text: 'The runtime asks the shared kernel to start a process inside new namespaces. No OS to boot, so it starts in ~100 ms and uses only what the app uses.', focus: ['hw2', 'kern', 'c1', 'c2', 'c3'], flows: [{ from: 'kern', to: 'c1', label: 'clone()' }, { from: 'kern', to: 'c2' }, { from: 'kern', to: 'c3' }], badges: [{ node: 'c1', text: '30 MB · 0.1 s', tone: 'good' }] },
              { title: 'Namespaces: what it sees', text: 'Inside `api`, `ps` shows only its own processes (it is PID 1), it has its own IP and its own root filesystem. It cannot see `worker` at all.', focus: ['c1', 'c2', 'c3'], badges: [{ node: 'c1', text: 'PID ns', tone: 'info' }, { node: 'c2', text: 'net ns', tone: 'info' }, { node: 'c3', text: 'mount ns', tone: 'info' }] },
              { title: 'cgroups: what it can use', text: '`cron` leaks memory and passes its 512 MB cgroup limit. The kernel OOM-kills it; the other containers are unaffected.', focus: ['kern', 'c3'], down: ['c3'], badges: [{ node: 'c3', text: 'OOMKilled', tone: 'bad' }, { node: 'c1', text: 'fine', tone: 'good' }] },
              { title: 'The trade-off', text: 'Containers share one kernel, so a kernel bug can affect all of them; VMs each have their own. Clouds often run containers **inside** VMs to get both.', focus: ['kern', 'vm1', 'vm2'], badges: [{ node: 'kern', text: 'shared kernel', tone: 'warn' }, { node: 'vm1', text: 'own kernel', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'see that a container is just a process', code: `
docker run -d --name web --memory 256m nginx
ps aux | grep nginx              # on the host: nginx is a normal process!
docker exec web ps aux           # inside: it only sees its own processes, PID 1
cat /sys/fs/cgroup/system.slice/docker-*.scope/memory.max   # 268435456 = 256 MB` },
        { type: 'p', text: '**Union / overlay filesystem**: an image is a stack of read-only **layers**, each recording the files one Dockerfile step added or changed. OverlayFS merges them into one view, and puts a thin **writable layer** on top for each running container. Writes use **copy-on-write**: modifying a file from a lower layer copies it up into the writable layer first. So 50 containers from the same 200 MB image share those 200 MB on disk, and anything a container writes disappears when the container is deleted (use volumes for data you want to keep).' },
        { type: 'p', text: '**OCI (Open Container Initiative)** is the open standard that made containers bigger than Docker. The **image spec** defines the format of an image (a manifest listing layer tarballs + a config JSON). The **runtime spec** defines how to run one (a `config.json` + root filesystem handed to a runtime like `runc`). Because of OCI, an image built by Docker runs on Podman, containerd, Kubernetes or AWS Fargate unchanged.' },
        { type: 'callout', tone: 'key', text: 'A container is **a process with blinkers (namespaces) and a leash (cgroups)**, started from a **layered, read-only image**. Everything else in Docker is tooling around that.' },
      ],
    },
    {
      title: 'Docker basics',
      subtopics: ['Images, containers, layers', 'docker run / exec / logs', 'Port mapping', 'Environment variables'],
      blocks: [
        { type: 'p', text: 'An **image** is the template (like a class); a **container** is a running instance of it (like an object). You can start many containers from one image. Each image is made of **layers**, identified by content hashes, which are downloaded once and shared. The **Docker daemon** (`dockerd`) does the real work; the `docker` CLI just sends it API calls.' },
        {
          type: 'iso',
          scene: {
            title: 'docker run: pull, create, map ports, inspect',
            nodes: [
              { id: 'you', kind: 'user', x: 0, y: 2, label: 'You', sub: 'docker CLI', desc: 'Typing `docker` commands. The CLI talks to the daemon over a Unix socket.' },
              { id: 'd', kind: 'server', x: 2.8, y: 2, label: 'Docker daemon', sub: 'dockerd', color: 'blue', desc: 'Pulls images, creates namespaces/cgroups via containerd + runc, wires up networking and logging.' },
              { id: 'hub', kind: 'bucket', x: 2.8, y: -0.6, label: 'Docker Hub', sub: 'registry', desc: 'Where public images like `nginx` and `postgres` live.' },
              { id: 'c', kind: 'container', x: 5.6, y: 2, label: 'web', sub: 'listens on :80', color: 'teal', appear: 1, desc: 'The container. Inside its own network namespace it listens on port 80, invisible to the outside until a port is published.' },
              { id: 'br', kind: 'browser', x: 5.6, y: 4.6, label: 'Browser', sub: 'localhost:8080', desc: 'Your browser on the host. It can reach the container only through the published port.' },
            ],
            edges: [{ from: 'you', to: 'd' }, { from: 'hub', to: 'd' }, { from: 'd', to: 'c' }, { from: 'br', to: 'c', label: '8080→80' }],
            steps: [
              { title: 'Pull the image', text: '`docker run -p 8080:80 -e MODE=prod nginx:1.27`. The daemon does not have the image, so it pulls each missing layer from the registry.', focus: ['you', 'd', 'hub'], flows: [{ from: 'you', to: 'd', label: 'run' }, { from: 'hub', to: 'd', label: 'layers' }] },
              { title: 'Create the container', text: 'Daemon creates namespaces and cgroups, mounts the image layers + a writable layer, sets env var `MODE=prod`, then starts the image’s command as PID 1.', focus: ['d', 'c'], flows: [{ from: 'd', to: 'c', label: 'start' }], badges: [{ node: 'c', text: 'MODE=prod', tone: 'info' }] },
              { title: 'Port mapping', text: 'Port 80 inside the container is private. `-p 8080:80` adds a NAT rule so traffic to host port 8080 is forwarded to container port 80.', focus: ['br', 'c'], flows: [{ from: 'br', to: 'c', label: 'GET :8080' }], badges: [{ node: 'c', text: '8080 → 80', tone: 'good' }] },
              { title: 'docker logs', text: 'Whatever the app writes to stdout/stderr is captured by the daemon. `docker logs -f web` streams it back to you.', focus: ['you', 'd', 'c'], flows: [{ from: 'c', to: 'd', label: 'stdout' }, { from: 'd', to: 'you', label: 'logs' }] },
              { title: 'docker exec', text: '`docker exec -it web sh` starts a **second** process inside the same namespaces, giving you a shell to poke around in the running container.', focus: ['you', 'c'], flows: [{ from: 'you', to: 'c', label: 'exec sh', color: 'orange' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'the daily commands', code: `
docker run -d --name web -p 8080:80 -e MODE=prod nginx:1.27   # start in background
docker ps                       # running containers
docker logs -f web              # follow stdout/stderr
docker exec -it web sh          # shell inside the running container
docker stop web && docker rm web
docker images                   # local images
docker history nginx:1.27       # see the layers and their sizes` },
        { type: 'p', text: '**Environment variables** are the standard way to configure a container: the same image runs in dev and prod with different `-e DB_URL=...` values (the 12-factor app idea: build once, configure at runtime). Use `--env-file .env` for many values. Never bake secrets into the image itself: anyone who can pull the image can read them with `docker history` or by unpacking the layers.' },
        { type: 'callout', tone: 'tip', text: 'If your app inside the container listens on `127.0.0.1`, port mapping will not work: that is the container’s own loopback. Make the app listen on `0.0.0.0`.' },
      ],
    },
    {
      title: 'Dockerfile',
      subtopics: ['FROM, RUN, COPY, CMD, ENTRYPOINT', 'Multi-stage builds', 'Layer caching', 'Small images (alpine, distroless)', '.dockerignore', 'Non-root user'],
      blocks: [
        { type: 'p', text: 'A `Dockerfile` is a recipe. Each instruction runs in order and most create a new layer. The core instructions: **FROM** picks the base image to start from. **RUN** executes a command at build time (install packages) and saves the result as a layer. **COPY** copies files from your build context into the image. **CMD** is the default command when a container starts (easy to override). **ENTRYPOINT** is the fixed executable; `CMD` then supplies its default arguments. Others you will see: `WORKDIR`, `ENV`, `EXPOSE` (documentation only), `ARG`, `USER`.' },
        { type: 'p', text: '**Layer caching**: Docker reuses a layer if the instruction and its inputs have not changed. Once one layer changes, every layer after it is rebuilt. So order matters: put things that rarely change (base image, dependency install) **before** things that change constantly (your source code). Copy the dependency manifest first, install, then copy the rest.' },
        {
          type: 'iso',
          scene: {
            title: 'Multi-stage build with layer caching',
            caption: 'Build in a fat image, ship only the result in a tiny one.',
            zones: [
              { id: 's1', x: 1.8, y: -0.4, w: 5, d: 6, label: 'Stage 1: build', color: 'orange' },
              { id: 's2', x: 7.2, y: 0.6, w: 2.4, d: 2.8, label: 'Stage 2: runtime', color: 'green', appear: 3 },
            ],
            nodes: [
              { id: 'src', kind: 'code', x: 0, y: 2, label: 'Source', sub: 'go.mod + *.go', desc: 'Your build context: everything in the folder not excluded by `.dockerignore`.' },
              { id: 'b', kind: 'container', x: 3, y: 2, label: 'Builder', sub: 'golang:1.23 · 900MB', color: 'orange', vanish: 4, desc: 'Has the full Go compiler and tools. Great for building, far too big (and too much attack surface) to ship.' },
              { id: 'deps', kind: 'disk', x: 3, y: 4.6, label: 'Deps layer', sub: 'go mod download', vanish: 4, desc: 'A layer containing downloaded modules. It depends only on `go.mod`/`go.sum`, so it is reused until those change.' },
              { id: 'bin', kind: 'doc', x: 5.6, y: 2, label: 'app binary', sub: '12 MB', desc: 'The compiled, static executable: the only thing production needs.' },
              { id: 'fin', kind: 'container', x: 8.2, y: 2, label: 'Final image', sub: 'distroless · 20MB', color: 'green', appear: 3, desc: 'Base image with no shell or package manager, plus your binary, running as a non-root user.' },
            ],
            edges: [{ from: 'src', to: 'b' }, { from: 'b', to: 'deps' }, { from: 'b', to: 'bin' }, { from: 'bin', to: 'fin' }],
            steps: [
              { title: 'Dependencies first', text: '`COPY go.mod go.sum ./` then `RUN go mod download`. This layer depends only on the two manifest files.', focus: ['src', 'b', 'deps'], flows: [{ from: 'src', to: 'b', label: 'go.mod' }, { from: 'b', to: 'deps', label: 'download' }] },
              { title: 'Then the code', text: '`COPY . .` and `RUN go build -o app`. The compiler produces one binary.', focus: ['src', 'b', 'bin'], flows: [{ from: 'src', to: 'b', label: 'COPY . .' }, { from: 'b', to: 'bin', label: 'go build' }] },
              { title: 'Rebuild after a code change', text: 'You edit `main.go`. The deps layer’s inputs did not change, so Docker reuses it from cache; only `COPY . .` and the build rerun.', focus: ['b', 'deps', 'bin'], flows: [{ from: 'src', to: 'b', label: 'main.go' }], badges: [{ node: 'deps', text: 'CACHED', tone: 'good' }, { node: 'b', text: '8 s not 90 s', tone: 'good' }] },
              { title: 'Second stage', text: '`FROM gcr.io/distroless/static` starts a fresh, tiny image. `COPY --from=build /app /app` takes just the binary.', focus: ['bin', 'fin'], flows: [{ from: 'bin', to: 'fin', label: 'COPY --from' }] },
              { title: 'Builder is discarded', text: 'Only the last stage becomes the image. The compiler, source and caches never ship: 900 MB became 20 MB, with almost nothing for an attacker to use.', focus: ['fin'], badges: [{ node: 'fin', text: '20 MB · non-root', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'dockerfile', title: 'multi-stage, cache-friendly, small, non-root', code: `
# ---- stage 1: build ----
FROM golang:1.23 AS build
WORKDIR /src
COPY go.mod go.sum ./            # rarely changes -> cached layer
RUN go mod download
COPY . .                         # changes every commit
RUN CGO_ENABLED=0 go build -o /app ./cmd/api

# ---- stage 2: runtime ----
FROM gcr.io/distroless/static:nonroot
COPY --from=build /app /app
USER nonroot                     # do not run as root
EXPOSE 8080
ENTRYPOINT ["/app"]              # fixed executable
CMD ["--port=8080"]              # default args, overridable` },
        {
          type: 'compare',
          items: [
            { title: 'Full (debian, ubuntu)', points: ['~80–120 MB base', 'Has shell, apt, everything', 'Easy to debug, more CVEs'] },
            { title: 'alpine', points: ['~5 MB base, has a shell and `apk`', 'Uses **musl** libc instead of glibc: some Python/Node native modules misbehave or build slowly', 'Good general-purpose small base'] },
            { title: 'distroless / scratch', points: ['Only runtime libs (distroless) or nothing (scratch)', 'No shell, no package manager: tiny attack surface', 'Debugging needs `docker debug` or an ephemeral debug container'] },
          ],
        },
        { type: 'p', text: '**.dockerignore** works like `.gitignore` for the build context. Without it, `COPY . .` sends `node_modules`, `.git`, local `.env` files and build output to the daemon: builds get slow, caches break on irrelevant changes, and secrets can leak into the image.' },
        { type: 'code', lang: 'text', title: '.dockerignore', code: `
.git
node_modules
dist
*.log
.env
Dockerfile` },
        { type: 'p', text: '**Non-root user**: by default the process inside a container runs as `root` (UID 0). If an attacker breaks out of the app, being root makes escaping to the host far easier. Add `USER` with a non-zero UID (`USER 10001` or the `nonroot` user in distroless). Kubernetes can enforce this with `runAsNonRoot: true`.' },
        { type: 'callout', tone: 'warn', text: 'Each `RUN` is a layer. Deleting a file in a later layer does **not** shrink the image; the file is still in the earlier layer. Install and clean up in the **same** `RUN` (`apt-get install ... && rm -rf /var/lib/apt/lists/*`), or use multi-stage.' },
      ],
    },
    {
      title: 'Storage & networking',
      subtopics: ['Volumes vs bind mounts', 'Bridge, host, overlay networks', 'Container DNS'],
      blocks: [
        { type: 'p', text: 'A container’s writable layer dies with the container. For data that must survive (a database’s files, uploads), mount storage from outside. A **volume** is storage managed by Docker (lives under `/var/lib/docker/volumes`), portable and the right choice for databases. A **bind mount** maps a specific host folder into the container: perfect in development to live-edit code, but it ties the container to the host’s folder layout and permissions. A **tmpfs** mount lives only in RAM.' },
        { type: 'code', lang: 'bash', title: 'volume vs bind mount', code: `
docker volume create pgdata
docker run -d -v pgdata:/var/lib/postgresql/data postgres:16   # named volume: survives rm
docker run -d -v "$(pwd)/src:/app/src" my-dev-image             # bind mount: live code edits` },
        {
          type: 'table',
          head: ['Network driver', 'How it works', 'Use it for'],
          rows: [
            ['**bridge** (default)', 'A private virtual switch on the host (`docker0`); containers get private IPs (172.17.x.x) and reach the outside through NAT', 'Single-host apps, Compose'],
            ['**host**', 'No network namespace: the container uses the host’s network directly; no port mapping needed', 'Max performance, network tools; less isolation'],
            ['**overlay**', 'A virtual network spanning several hosts (VXLAN tunnels)', 'Docker Swarm; Kubernetes uses its own CNI plugins for the same idea'],
            ['**none**', 'Only loopback', 'Batch jobs that must not touch the network'],
          ],
        },
        { type: 'p', text: '**Container DNS**: on a user-defined network (any network you create, including the one Compose creates), Docker runs an embedded DNS server at `127.0.0.11`. Each container can reach the others **by name**: the API connects to `postgres://db:5432`, never to a hard-coded IP that changes on every restart. (The legacy default `bridge` network does not do this, which is why you should always create your own network.)' },
        { type: 'callout', tone: 'analogy', text: 'The bridge network is an office LAN with one shared internet router (NAT). Port mapping is the receptionist forwarding outside calls on extension 8080 to desk 80. Container DNS is the internal phone book: you call "db", not a number.' },
      ],
    },
    {
      title: 'Docker Compose',
      subtopics: ['Multi-container apps', 'depends_on, healthchecks', 'Env files'],
      blocks: [
        { type: 'p', text: 'Real apps are several containers: frontend, API, database, cache. **Docker Compose** describes them all in one `compose.yaml` and starts them with one command (`docker compose up`). It creates a private network for the project, named volumes, and starts services in the right order. It is the standard way to run a full stack on a laptop or in CI.' },
        {
          type: 'iso',
          scene: {
            title: 'Compose: one network, DNS by service name, healthy start order',
            zones: [{ id: 'net', x: 1.6, y: -0.8, w: 8, d: 5.4, label: 'network: shop_default', color: 'blue' }],
            nodes: [
              { id: 'br', kind: 'browser', x: -0.6, y: 1.8, label: 'Browser', sub: 'localhost:3000', desc: 'Your browser on the host. Only `web` publishes a port, so it is the only service reachable from outside.' },
              { id: 'web', kind: 'container', x: 2.8, y: 1.8, label: 'web', sub: 'ports 3000:3000', color: 'teal', desc: 'The frontend container. It calls the API at `http://api:8080` using container DNS.' },
              { id: 'api', kind: 'container', x: 5.4, y: 1.8, label: 'api', sub: 'depends_on: db', color: 'blue', desc: 'The API. It waits for the database to be healthy before Compose starts it.' },
              { id: 'db', kind: 'db', x: 8.2, y: 0.4, label: 'db', sub: 'postgres:16', color: 'indigo', desc: 'Postgres with a healthcheck (`pg_isready`). Not published to the host at all.' },
              { id: 'vol', kind: 'disk', x: 8.2, y: 3.2, label: 'pgdata', sub: 'named volume', desc: 'Docker-managed volume mounted at the Postgres data directory. It outlives the container.' },
            ],
            edges: [{ from: 'br', to: 'web' }, { from: 'web', to: 'api' }, { from: 'api', to: 'db' }, { from: 'db', to: 'vol', dashed: true }],
            steps: [
              { title: 'db starts first', text: '`docker compose up`. Compose creates the network and volume, then starts `db`. Its healthcheck runs `pg_isready` every 5 s.', focus: ['db', 'vol'], flows: [{ from: 'db', to: 'vol', label: 'mount' }], badges: [{ node: 'db', text: 'starting', tone: 'warn' }] },
              { title: 'api waits for healthy', text: '`depends_on: db: condition: service_healthy` holds `api` back until the check passes. Without it, the API would boot, fail to connect and crash.', focus: ['api', 'db'], badges: [{ node: 'db', text: 'healthy', tone: 'good' }, { node: 'api', text: 'starting', tone: 'info' }] },
              { title: 'DNS by service name', text: 'The API connects to `db:5432`. Docker’s embedded DNS resolves `db` to the db container’s current IP.', focus: ['api', 'db'], flows: [{ from: 'api', to: 'db', label: 'db:5432' }] },
              { title: 'Request from the host', text: 'Only `web` publishes a port. The browser hits `localhost:3000`, web calls `http://api:8080` inside the network.', focus: ['br', 'web', 'api'], flows: [{ from: 'br', to: 'web', label: ':3000' }, { from: 'web', to: 'api', label: 'api:8080' }] },
              { title: 'db container replaced', text: '`docker compose up` after a version bump recreates `db`. The container is new, but the data in the `pgdata` volume is untouched.', focus: ['db', 'vol'], down: ['db'], badges: [{ node: 'vol', text: 'data kept', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'compose.yaml for a 3-tier app', code: `
services:
  web:
    build: ./web
    ports: ["3000:3000"]          # only this one is reachable from the host
    depends_on: [api]
  api:
    build: ./api
    env_file: .env                # DB_PASSWORD etc. kept out of the file
    environment:
      DATABASE_URL: postgres://app:\${DB_PASSWORD}@db:5432/shop
    depends_on:
      db: { condition: service_healthy }
  db:
    image: postgres:16
    environment: { POSTGRES_PASSWORD: "\${DB_PASSWORD}" }
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "postgres"]
      interval: 5s
      retries: 10
volumes:
  pgdata:` },
        { type: 'p', text: '**Env files**: Compose automatically reads a `.env` file next to `compose.yaml` and substitutes `\${VAR}` in the file. Separately, `env_file:` injects every line of a file into a container’s environment. Commit a `.env.example` with dummy values, keep the real `.env` in `.gitignore`.' },
        { type: 'callout', tone: 'sde', text: 'A `compose.yaml` in the repo lets a new teammate run the whole stack with one command, and lets CI run integration tests against real Postgres/Redis instead of mocks.' },
      ],
    },
    {
      title: 'Registries',
      subtopics: ['Push/pull', 'Tagging strategy', 'Private registries'],
      blocks: [
        { type: 'p', text: 'A **registry** is a server that stores images; a **repository** in it holds all versions of one image; a **tag** is a human-friendly label pointing at one version. An image’s full name is `registry/repository:tag`, e.g. `123456.dkr.ecr.eu-west-1.amazonaws.com/shop-api:1.4.0`. `docker push` uploads only the layers the registry does not already have; `docker pull` downloads only the layers you do not have.' },
        { type: 'code', lang: 'bash', title: 'tag and push', code: `
docker build -t shop-api .
docker tag shop-api ghcr.io/acme/shop-api:1.4.0
docker tag shop-api ghcr.io/acme/shop-api:sha-a1b2c3d
docker push ghcr.io/acme/shop-api:1.4.0
docker push ghcr.io/acme/shop-api:sha-a1b2c3d
# pin by digest: immutable, even if someone moves the tag
docker pull ghcr.io/acme/shop-api@sha256:9f86d08...` },
        { type: 'p', text: '**Tagging strategy**: tags are **mutable** pointers, so anyone can push a different image under `1.4.0` unless the registry forbids it. Good practice: tag every build with the **git SHA** (traceable to the exact commit), add a **semver** tag on releases, enable **tag immutability** in the registry, and deploy by tag or, even safer, by **digest** (`@sha256:...`, the content hash that can never change). Avoid deploying `:latest`: it tells you nothing about what is running and changes under you.' },
        { type: 'p', text: '**Private registries** keep company images away from the public: **ECR** (AWS, IAM auth), **GCR/Artifact Registry** (GCP), **ACR** (Azure), **GHCR** (GitHub), or self-hosted **Harbor**. Servers authenticate with short-lived tokens (`aws ecr get-login-password | docker login ...`). Many companies also mirror Docker Hub images into their private registry to avoid Hub’s pull rate limits and outages.' },
        { type: 'callout', tone: 'key', text: 'Tag with the git SHA, never overwrite a release tag, and know that `:latest` is just a default label, not "the newest".' },
      ],
    },
    {
      title: 'Image security',
      subtopics: ['Image scanning (Trivy, Grype)', 'Signing (cosign)', 'Minimal base images'],
      blocks: [
        { type: 'p', text: 'An image contains hundreds of OS packages and libraries you did not write. Any of them can have a known vulnerability (**CVE**). Image security means: know what is inside, fail builds with critical known holes, prove who built the image, and ship as little as possible.' },
        {
          type: 'iso',
          scene: {
            title: 'Scan, sign, push, verify',
            nodes: [
              { id: 'ci', kind: 'pipeline', x: 0, y: 2, label: 'CI build', sub: 'docker build', desc: 'Builds `shop-api:sha-a1b2c3d` on every merge.' },
              { id: 'scan', kind: 'firewall', x: 2.8, y: 2, label: 'Trivy scan', color: 'orange', desc: 'Lists every package in the image (an SBOM) and matches versions against CVE databases. Fails the job on HIGH/CRITICAL.' },
              { id: 'sign', kind: 'lock', x: 5.2, y: 2, label: 'cosign sign', color: 'purple', desc: 'Signs the image digest with a key (or keyless via OIDC identity) and stores the signature in the registry.' },
              { id: 'reg', kind: 'bucket', x: 7.6, y: 2, label: 'Registry', sub: 'ECR / GHCR', desc: 'Stores the image and its signature side by side.' },
              { id: 'prod', kind: 'server', x: 7.6, y: 4.6, label: 'Prod cluster', sub: 'admission policy', desc: 'Before running an image it checks the signature: unsigned or tampered images are refused.' },
            ],
            edges: [{ from: 'ci', to: 'scan' }, { from: 'scan', to: 'sign' }, { from: 'sign', to: 'reg' }, { from: 'reg', to: 'prod' }],
            steps: [
              { title: 'Scan finds a CVE', text: 'Trivy finds `openssl` with a CRITICAL CVE in the `debian` base image. The pipeline stops: nothing is pushed.', focus: ['ci', 'scan'], flows: [{ from: 'ci', to: 'scan', label: 'image' }], badges: [{ node: 'scan', text: '1 CRITICAL', tone: 'bad' }] },
              { title: 'Fix: smaller base', text: 'Switch to a distroless base and rebuild. Fewer packages means fewer CVEs: the scan is clean.', focus: ['ci', 'scan'], flows: [{ from: 'ci', to: 'scan', label: 'rebuilt' }], badges: [{ node: 'scan', text: '0 HIGH+', tone: 'good' }] },
              { title: 'Sign the digest', text: '`cosign sign` signs the image’s `sha256` digest, proving "our CI built exactly this".', focus: ['scan', 'sign'], flows: [{ from: 'scan', to: 'sign', label: 'digest' }], badges: [{ node: 'sign', text: 'signed', tone: 'good' }] },
              { title: 'Push image + signature', text: 'Both go to the registry.', focus: ['sign', 'reg'], flows: [{ from: 'sign', to: 'reg', label: 'push' }] },
              { title: 'Verify before running', text: 'The cluster verifies the signature on pull. An image pushed by someone else, or altered after signing, fails verification and is rejected.', focus: ['reg', 'prod'], flows: [{ from: 'reg', to: 'prod', label: 'pull + verify' }], badges: [{ node: 'prod', text: 'verified', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'Trivy, Grype and cosign', code: `
trivy image --severity HIGH,CRITICAL --exit-code 1 shop-api:latest  # fail CI on findings
grype shop-api:latest                                               # alternative scanner
cosign sign   ghcr.io/acme/shop-api@sha256:9f86...                  # keyless with OIDC in CI
cosign verify ghcr.io/acme/shop-api@sha256:9f86... \\
  --certificate-identity-regexp 'github.com/acme' --certificate-oidc-issuer https://token.actions.githubusercontent.com` },
        { type: 'p', text: '**Trivy** and **Grype** are free scanners: they build a software bill of materials (SBOM) and compare it to vulnerability databases. **cosign** (from the Sigstore project) signs images; "keyless" mode signs using the CI job’s identity so there is no private key to leak. **Minimal base images** (distroless, alpine, Chainguard/Wolfi) are the biggest single win: a package that is not there cannot be vulnerable or used by an attacker.' },
        { type: 'callout', tone: 'tip', text: 'Images age: a clean image today will have CVEs next month. Rebuild regularly (e.g. weekly) to pick up patched base images, and scan the registry continuously, not just at build time.' },
      ],
    },
    {
      title: 'Alternatives',
      optional: true,
      subtopics: ['Podman', 'Buildah / Kaniko', 'containerd / CRI-O'],
      blocks: [
        { type: 'p', text: 'Thanks to the OCI standards, Docker is one tool among several. They build or run the same images, but differ in architecture and where they fit.' },
        {
          type: 'table',
          head: ['Tool', 'What it is', 'Why people use it'],
          rows: [
            ['**Podman**', 'Docker-compatible CLI (`alias docker=podman`) with **no daemon**; runs **rootless** by default', 'Better security (no root daemon), default on Red Hat/Fedora; supports pods'],
            ['**Buildah**', 'Builds OCI images without a daemon, from a Dockerfile or a script', 'Scriptable builds; what Podman uses under the hood'],
            ['**Kaniko**', 'Builds images from a Dockerfile **inside a container**, no Docker daemon or privileges needed', 'Building images in Kubernetes CI where mounting the Docker socket is unsafe (BuildKit rootless is a newer option)'],
            ['**containerd**', 'The core container runtime Docker itself uses; manages images and runs containers via `runc`', 'Default runtime in Kubernetes (since dockershim was removed in 1.24)'],
            ['**CRI-O**', 'A lightweight runtime built only for Kubernetes’ Container Runtime Interface', 'Used by OpenShift; minimal, K8s-focused'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'When Kubernetes "dropped Docker", nothing changed for your images: they are OCI images and containerd runs them. You still build with Docker locally.' },
      ],
    },
  ],
  sde: [
    'Write cache-friendly Dockerfiles: copy lockfiles and install deps before `COPY . .`, so a code change rebuilds in seconds, not minutes.',
    'Use multi-stage builds, a slim/distroless base, `.dockerignore` and a non-root `USER`; reviewers should push back on 1 GB images running as root.',
    'Debug a broken container with `docker logs`, `docker exec -it <c> sh`, `docker inspect` (env, mounts, IP) and `docker stats` (CPU/memory vs limits). Exit code 137 = OOM-killed.',
    'Keep a `compose.yaml` so anyone can run the full stack (app + Postgres + Redis) locally and in CI integration tests; use healthchecks instead of `sleep 10`.',
    'Configure services with environment variables and inject secrets at runtime; never `COPY .env` or bake keys into an image.',
    'Tag images with the git SHA and deploy by tag or digest, so "what is running in prod?" always maps to one commit.',
    'Treat scanner findings like failing tests: bump the base image or dependency, rebuild, rescan.',
  ],
  project: 'Containerise a 3-tier app (frontend, API, Postgres) with Compose; get the image under 100 MB.',
  tools: 'Docker, Compose, Trivy, Podman',
};

export default chapter;
