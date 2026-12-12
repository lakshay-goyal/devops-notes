import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'web-servers',
  track: 'devops',
  order: 6,
  title: 'Web servers, proxies & build tools',
  why: 'How apps are served, packaged and stored.',
  level: 'Beginner',
  duration: '2 weeks',
  tldr:
    'Your code does not talk to the internet directly. A **web server / reverse proxy** (Nginx, HAProxy, Envoy) sits in front: it terminates HTTPS, routes `/api` to one app and `/` to another, balances load and serves static files. Behind the scenes, **build tools** turn source into a runnable artifact, and **artifact repositories** store those artifacts with versions so the exact same thing can be deployed again and again.',
  analogy:
    'Think of a hotel. The reverse proxy is the front desk: every guest arrives there, shows ID (TLS), and is sent to the right floor (routing). The build tool is the kitchen turning raw ingredients into a dish, and the artifact repository is the labelled freezer where every batch is stored with a date so you can serve exactly that batch again.',
  topics: [
    {
      title: 'Web servers',
      subtopics: ['Nginx (server blocks, location, upstream)', 'Apache httpd', 'Caddy'],
      blocks: [
        { type: 'p', text: 'A **web server** is a program that listens on a port (usually 80 for HTTP, 443 for HTTPS), reads HTTP requests and sends back responses. It can serve files from disk directly (HTML, JS, images) or pass the request on to your application, in which case it is acting as a **reverse proxy**. Most real setups use it for both: static files from disk, dynamic requests forwarded to an app.' },
        { type: 'p', text: '**Nginx** is the most common one. Its config has three ideas you will see everywhere. A **server block** is one virtual site, chosen by the hostname in the request (`server_name shop.example.com`). Inside it, **location** blocks match URL paths (`location /api/`) and decide what to do. An **upstream** block is a named group of backend servers that Nginx load-balances across. Nginx uses an event loop (like Node or Redis), so one worker process can juggle thousands of idle connections cheaply.' },
        {
          type: 'iso',
          scene: {
            title: 'Nginx: TLS termination and path-based routing',
            caption: 'One public entry point, many apps behind it.',
            zones: [
              { id: 'pub', x: -0.8, y: 0.6, w: 2.6, d: 2.8, label: 'Internet', color: 'slate' },
              { id: 'priv', x: 4.4, y: -1.4, w: 5.8, d: 5.6, label: 'Private network', color: 'blue' },
            ],
            nodes: [
              { id: 'u', kind: 'browser', x: 0.4, y: 2, label: 'Browser', sub: 'https://shop.com', desc: 'A user visiting the site. It only ever talks to the public Nginx address on port 443.' },
              { id: 'ng', kind: 'gateway', x: 3, y: 2, label: 'Nginx', sub: ':443 server block', color: 'green', desc: 'Holds the TLS certificate, decrypts traffic, then picks a `location` by URL path and forwards to the right upstream.' },
              { id: 'static', kind: 'disk', x: 5.4, y: -0.6, label: '/var/www', sub: 'static files', desc: 'Built JS/CSS/images served straight from disk by Nginx with no app involved: very fast.' },
              { id: 'web', kind: 'server', x: 6, y: 2.2, label: 'Frontend app', sub: 'upstream web', desc: 'A Next.js or similar server rendering pages on port 3000.' },
              { id: 'api1', kind: 'server', x: 9, y: 0.2, label: 'API #1', sub: 'upstream api', desc: 'One instance of the backend API on port 8080.' },
              { id: 'api2', kind: 'server', x: 9, y: 3, label: 'API #2', sub: 'upstream api', desc: 'A second API instance. Nginx round-robins between #1 and #2.' },
            ],
            edges: [
              { from: 'u', to: 'ng', label: 'HTTPS' }, { from: 'ng', to: 'static' }, { from: 'ng', to: 'web' }, { from: 'ng', to: 'api1' }, { from: 'ng', to: 'api2' },
            ],
            steps: [
              { title: 'Encrypted request arrives', text: 'The browser opens a TLS connection to port 443. Nginx presents the certificate for `shop.com` and decrypts the request. This is **TLS termination**.', focus: ['u', 'ng'], flows: [{ from: 'u', to: 'ng', label: 'TLS', color: 'green' }], badges: [{ node: 'ng', text: 'decrypt', tone: 'info' }] },
              { title: 'Static file', text: '`GET /assets/app.js` matches `location /assets/`. Nginx reads the file from disk and replies; no app code runs.', focus: ['ng', 'static'], flows: [{ from: 'ng', to: 'static', label: '/assets/app.js' }], badges: [{ node: 'static', text: 'sendfile', tone: 'good' }] },
              { title: 'Page request', text: '`GET /products` matches `location /`, so Nginx forwards plain HTTP to the frontend upstream and streams the HTML back.', focus: ['ng', 'web'], flows: [{ from: 'ng', to: 'web', label: 'GET /products' }] },
              { title: 'API request, load-balanced', text: '`POST /api/cart` matches `location /api/`. Nginx picks one server from the `api` upstream: round-robin by default.', focus: ['ng', 'api1', 'api2'], flows: [{ from: 'ng', to: 'api1', label: '/api/cart' }, { from: 'ng', to: 'api2', label: '/api/cart' }] },
              { title: 'A backend dies', text: 'API #2 crashes. Requests to it fail, so Nginx marks it unavailable (`max_fails`) and sends everything to API #1 for a while.', focus: ['ng', 'api1', 'api2'], down: ['api2'], flows: [{ from: 'ng', to: 'api1', label: '/api/*' }], badges: [{ node: 'api1', text: '100% traffic', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'nginx', title: 'server block, locations, upstream', code: `
upstream api {                 # a pool of backends
    server 10.0.1.10:8080;
    server 10.0.1.11:8080;
}

server {
    listen 443 ssl;
    server_name shop.example.com;          # which site this block serves
    ssl_certificate     /etc/letsencrypt/live/shop/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/shop/privkey.pem;
    gzip on;                               # compress text responses

    location /assets/ { root /var/www; }   # static files from disk
    location /api/    { proxy_pass http://api; }            # to the pool
    location /        { proxy_pass http://127.0.0.1:3000; } # frontend app
}` },
        {
          type: 'compare',
          items: [
            { title: 'Nginx', points: ['Event-driven, tiny memory per connection', 'Reverse proxy + static files + LB in one', 'Config reload with zero downtime (`nginx -s reload`)', 'Default choice in most companies'] },
            { title: 'Apache httpd', points: ['The original (1995) web server', 'Modules (`mod_php`, `mod_rewrite`) and per-directory `.htaccess` files', 'Process/thread per connection (prefork/worker) or event MPM', 'Still common for PHP and legacy apps'] },
            { title: 'Caddy', points: ['Written in Go, very small config (Caddyfile)', '**Automatic HTTPS**: gets and renews certificates by itself', 'Great for side projects and internal tools', 'Smaller ecosystem than Nginx'] },
          ],
        },
        { type: 'code', lang: 'text', title: 'the same site in Caddy (HTTPS is automatic)', code: `
shop.example.com {
    handle /api/* { reverse_proxy 10.0.1.10:8080 10.0.1.11:8080 }
    handle        { reverse_proxy 127.0.0.1:3000 }
}` },
        { type: 'callout', tone: 'sde', text: 'When you get a `502 Bad Gateway`, the proxy is fine but **your app behind it** is down or crashed. `504 Gateway Timeout` means your app was too slow (check `proxy_read_timeout`). `413` means the body was larger than `client_max_body_size`. Knowing this saves an hour of guessing.' },
      ],
    },
    {
      title: 'Reverse proxies & LBs',
      subtopics: ['HAProxy', 'Traefik', 'Envoy'],
      blocks: [
        { type: 'p', text: 'A **forward proxy** acts on behalf of clients (a corporate proxy that all laptops go through). A **reverse proxy** acts on behalf of servers: clients think they are talking to one machine, but the proxy spreads requests across many. A **load balancer** is a reverse proxy whose main job is spreading load and removing unhealthy servers. They work at **Layer 4** (TCP: just forwards bytes, very fast, cannot see URLs) or **Layer 7** (HTTP: can route by path, header, cookie, and retry).' },
        {
          type: 'iso',
          scene: {
            title: 'Health checks: a load balancer routes around failure',
            nodes: [
              { id: 'c', kind: 'user', x: 0, y: 2, label: 'Clients', desc: 'Thousands of users sending requests to one public address.' },
              { id: 'lb', kind: 'lb', x: 2.8, y: 2, label: 'HAProxy', sub: 'L7 balancer', color: 'teal', desc: 'Spreads requests across backends and probes each one with `GET /healthz` every few seconds.' },
              { id: 's1', kind: 'server', x: 6, y: -0.2, label: 'App 1', desc: 'Healthy backend.' },
              { id: 's2', kind: 'server', x: 6, y: 2, label: 'App 2', desc: 'This one will start failing its health checks.' },
              { id: 's3', kind: 'server', x: 6, y: 4.4, label: 'App 3', desc: 'Healthy backend.' },
              { id: 's4', kind: 'server', x: 8.6, y: 2, label: 'App 4', sub: 'new instance', appear: 4, desc: 'A replacement started by autoscaling or an operator. Added to the pool once its health check passes.' },
            ],
            edges: [{ from: 'c', to: 'lb' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }, { from: 'lb', to: 's4' }],
            steps: [
              { title: 'Round-robin', text: 'Requests are spread evenly: 1 → 2 → 3 → 1 ... Each backend gets about a third of the traffic.', flows: [{ from: 'c', to: 'lb' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's2' }, { from: 'lb', to: 's3' }] },
              { title: 'Health checks', text: 'Separately, HAProxy calls `/healthz` on each backend every 2 s. A `200` means "keep sending me traffic".', focus: ['lb', 's1', 's2', 's3'], flows: [{ from: 'lb', to: 's1', label: '/healthz', color: 'teal' }, { from: 'lb', to: 's2', label: '/healthz', color: 'teal' }, { from: 'lb', to: 's3', label: '/healthz', color: 'teal' }], badges: [{ node: 's1', text: '200', tone: 'good' }, { node: 's2', text: '200', tone: 'good' }, { node: 's3', text: '200', tone: 'good' }] },
              { title: 'App 2 fails', text: 'App 2 runs out of memory. Three checks in a row fail (`fall 3`), so it is marked **DOWN** and removed from rotation.', down: ['s2'], badges: [{ node: 's2', text: 'DOWN', tone: 'bad' }], focus: ['lb', 's2'] },
              { title: 'Traffic avoids it', text: 'Users see no errors: requests now go only to App 1 and App 3, which each take half the load.', flows: [{ from: 'c', to: 'lb' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's3' }], down: ['s2'], badges: [{ node: 's1', text: '50%', tone: 'warn' }, { node: 's3', text: '50%', tone: 'warn' }] },
              { title: 'Replacement joins', text: 'A new App 4 boots. After two passing checks (`rise 2`) it joins the pool and load evens out again.', down: ['s2'], flows: [{ from: 'lb', to: 's4', label: '/healthz', color: 'green' }, { from: 'lb', to: 's1' }, { from: 'lb', to: 's3' }], badges: [{ node: 's4', text: 'UP', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Tool', 'What it is best at', 'Where you meet it'],
          rows: [
            ['**HAProxy**', 'Extremely fast, battle-tested L4/L7 load balancing; rich health checks and stats page', 'In front of databases, on-prem LBs, high-traffic sites'],
            ['**Traefik**', 'Auto-discovers services from Docker labels / Kubernetes and configures itself; built-in Let’s Encrypt', 'Docker Compose setups, small K8s clusters, homelabs'],
            ['**Envoy**', 'Modern L7 proxy with an API for dynamic config, retries, circuit breaking, gRPC, rich metrics', 'Service meshes (Istio), API gateways, AWS App Mesh'],
          ],
        },
        { type: 'code', lang: 'text', title: 'HAProxy: pool with health checks', code: `
frontend web
    bind *:80
    default_backend app

backend app
    balance roundrobin                       # or leastconn
    option httpchk GET /healthz              # probe this URL
    server app1 10.0.1.10:8080 check fall 3 rise 2
    server app2 10.0.1.11:8080 check fall 3 rise 2` },
        { type: 'callout', tone: 'tip', text: 'A good `/healthz` checks that the process can serve requests (and maybe its DB connection), but stays cheap. If it calls five downstream services, one slow dependency can make the LB mark **every** instance down at once.' },
      ],
    },
    {
      title: 'TLS certificates',
      subtopics: ['Certificate chain & CA', "Let's Encrypt / certbot", 'TLS termination', 'mTLS'],
      blocks: [
        { type: 'p', text: 'HTTPS = HTTP inside a **TLS** tunnel. TLS gives two things: **encryption** (nobody in the middle can read traffic) and **identity** (you are really talking to `bank.com`). Identity comes from a **certificate**: a file containing the site’s public key and name, digitally signed by a **Certificate Authority (CA)** that browsers already trust.' },
        { type: 'p', text: 'Browsers do not trust your site’s certificate directly. They trust about 150 **root CAs** shipped with the OS. Roots rarely sign sites themselves; they sign **intermediate** certificates, which sign your **leaf** certificate. The server must send leaf + intermediate (the `fullchain.pem`), and the browser walks the chain up to a root it knows. A missing intermediate is a classic bug: works in Chrome (which can fetch it), fails in `curl` and mobile apps.' },
        {
          type: 'iso',
          scene: {
            title: 'Certificate chain and Let’s Encrypt issuance',
            nodes: [
              { id: 'root', kind: 'lock', x: 0, y: 0, label: 'Root CA', sub: 'in OS trust store', color: 'purple', desc: 'A self-signed certificate pre-installed in browsers and operating systems. Kept offline; it only signs intermediates.' },
              { id: 'int', kind: 'doc', x: 2.6, y: 0, label: 'Intermediate', sub: 'Let’s Encrypt R11', color: 'indigo', desc: 'Signed by the root. This is what actually signs millions of site certificates every day.' },
              { id: 'leaf', kind: 'doc', x: 5.2, y: 0, label: 'Leaf cert', sub: 'shop.com, 90 days', color: 'green', appear: 3, desc: 'Your certificate: domain name + your public key, signed by the intermediate. Valid for 90 days with Let’s Encrypt.' },
              { id: 'cb', kind: 'server', x: 5.2, y: 3, label: 'Your server', sub: 'certbot + Nginx', desc: 'Runs certbot, which proves you control the domain and installs the certificate for Nginx.' },
              { id: 'le', kind: 'cloud', x: 2.6, y: 3, label: 'Let’s Encrypt', sub: 'ACME API', desc: 'A free, automated CA. It issues a certificate only after you prove control of the domain.' },
              { id: 'br', kind: 'browser', x: 8, y: 1.4, label: 'Browser', desc: 'Receives leaf + intermediate, checks signatures up to a trusted root, checks the name and dates.' },
            ],
            edges: [{ from: 'root', to: 'int', label: 'signs' }, { from: 'int', to: 'leaf', label: 'signs' }, { from: 'cb', to: 'le' }, { from: 'cb', to: 'br' }],
            steps: [
              { title: 'Ask for a certificate', text: 'certbot generates a key pair and asks Let’s Encrypt: "please issue a cert for `shop.com`".', focus: ['cb', 'le'], flows: [{ from: 'cb', to: 'le', label: 'order shop.com' }] },
              { title: 'Prove you own the domain', text: 'Let’s Encrypt replies with a random token. certbot puts it at `http://shop.com/.well-known/acme-challenge/<token>` (HTTP-01 challenge) and LE fetches it.', focus: ['cb', 'le'], flows: [{ from: 'le', to: 'cb', label: 'GET token', color: 'orange' }], badges: [{ node: 'cb', text: 'challenge', tone: 'info' }] },
              { title: 'Validated', text: 'The token matches, so only someone controlling `shop.com` could have placed it. The domain is verified.', focus: ['le'], badges: [{ node: 'le', text: 'valid', tone: 'good' }] },
              { title: 'Chain is signed', text: 'The intermediate signs your leaf certificate. Root → intermediate → leaf forms the **chain of trust**.', focus: ['root', 'int', 'leaf'], flows: [{ from: 'root', to: 'int' }, { from: 'int', to: 'leaf', label: 'sign' }] },
              { title: 'Browser verifies', text: 'On each visit Nginx sends leaf + intermediate. The browser checks each signature up to a root it already trusts, plus hostname and expiry.', focus: ['cb', 'br', 'leaf', 'int', 'root'], flows: [{ from: 'cb', to: 'br', label: 'fullchain' }], badges: [{ node: 'br', text: 'padlock', tone: 'good' }] },
              { title: 'Auto-renew', text: 'Certificates last 90 days. A cron/systemd timer runs `certbot renew` twice a day and renews when < 30 days remain.', focus: ['cb', 'le'], flows: [{ from: 'cb', to: 'le', label: 'renew' }], badges: [{ node: 'leaf', text: 'expires 90d', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: "Let's Encrypt with certbot and checking a chain", code: `
# get a cert and let certbot edit the nginx config for you
sudo certbot --nginx -d shop.example.com

# test renewal (it is normally run by a timer)
sudo certbot renew --dry-run

# see what a server actually sends: subject, issuer, expiry
openssl s_client -connect shop.example.com:443 -showcerts </dev/null \\
  | openssl x509 -noout -subject -issuer -dates` },
        { type: 'p', text: '**TLS termination** means the proxy decrypts HTTPS and talks plain HTTP (or new TLS) to the backends. Benefits: one place to manage certificates, the proxy can read paths and headers to route, and apps do not spend CPU on crypto. The cost: traffic inside your network is unencrypted unless you **re-encrypt** to the backend. The proxy passes the original client info in headers like `X-Forwarded-For` and `X-Forwarded-Proto`, which your app should read to know the real client IP and that the request was HTTPS.' },
        { type: 'p', text: '**mTLS (mutual TLS)**: normally only the server shows a certificate. In mTLS the **client also presents one**, and the server checks it against a CA it trusts. That proves *which service* is calling, not just that the line is encrypted. It is used between microservices (service meshes do it automatically), for B2B APIs and for IoT devices.' },
        {
          type: 'compare',
          items: [
            { title: 'Normal TLS', points: ['Server proves identity to client', 'Client is anonymous (uses passwords/tokens at app level)', 'Browsers on the public web'] },
            { title: 'mTLS', points: ['Both sides show certificates', 'Server knows exactly which client/service called', 'Service-to-service, zero-trust networks, partner APIs', 'Hard part: issuing and rotating many client certs'] },
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Expired certificates cause real outages at big companies every year. Always automate renewal **and** alert on "certificate expires in < 14 days".' },
      ],
    },
    {
      title: 'Build tools',
      subtopics: ['Make', 'npm / yarn / pnpm', 'Maven / Gradle', 'pip / poetry', 'go build'],
      blocks: [
        { type: 'p', text: 'A **build tool** turns source code into something you can run or ship: it downloads dependencies, compiles, runs tests and packages the result (a JAR, a binary, a wheel, a `dist/` folder). Every language has its own, but they all solve the same problems: **reproducible dependency versions** (via a lockfile), **one command to build**, and **skipping work that is already done**.' },
        { type: 'p', text: '**Make** is the oldest and language-agnostic: a `Makefile` lists *targets*, their *dependencies* and the shell commands to build them. Make only rebuilds a target if its inputs changed (by file timestamps). Many teams use it simply as a menu of project commands (`make test`, `make run`) so nobody has to remember the long versions.' },
        { type: 'code', lang: 'makefile', title: 'Makefile as a project command menu', code: `
.PHONY: test build run          # these are commands, not files

test:
\tgo test ./...

build: test                     # build depends on test passing
\tgo build -o bin/app ./cmd/app

run: build
\t./bin/app` },
        {
          type: 'table',
          head: ['Ecosystem', 'Tool', 'Manifest / lockfile', 'Output'],
          rows: [
            ['JavaScript', '**npm** (default), **yarn** (faster, workspaces), **pnpm** (shared store, saves disk, strict)', '`package.json` / `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`', '`node_modules`, bundled `dist/`'],
            ['Java / Kotlin', '**Maven** (XML, fixed lifecycle: compile → test → package), **Gradle** (Groovy/Kotlin scripts, incremental + build cache, faster)', '`pom.xml` / `build.gradle.kts`', '`.jar` / `.war`'],
            ['Python', '**pip** (installs packages), **poetry** (dependency resolution + lockfile + packaging in one; `uv` is a fast newer option)', '`requirements.txt` / `pyproject.toml` + `poetry.lock`', 'wheel (`.whl`), virtualenv'],
            ['Go', '**go build** (built into the language, modules)', '`go.mod` / `go.sum`', 'One static binary'],
          ],
        },
        { type: 'code', lang: 'bash', title: 'reproducible installs in CI', code: `
npm ci                       # installs EXACTLY package-lock.json (not npm install)
pnpm install --frozen-lockfile
poetry install --no-root     # uses poetry.lock
mvn -B package               # compile, test, produce target/app.jar
CGO_ENABLED=0 go build -o app .   # static binary, perfect for tiny containers` },
        { type: 'callout', tone: 'key', text: 'Always commit the **lockfile** and use the "frozen" install command in CI (`npm ci`, `--frozen-lockfile`). Otherwise CI may silently pick a newer dependency than your laptop did, and "works on my machine" begins.' },
      ],
    },
    {
      title: 'Artifact management',
      subtopics: ['Nexus', 'JFrog Artifactory', 'Container registries (Docker Hub, ECR, GHCR, Harbor)', 'Versioning artifacts'],
      blocks: [
        { type: 'p', text: 'An **artifact** is the output of a build: a JAR, an npm package, a Python wheel, a Docker image. An **artifact repository** stores them with versions so you can deploy, roll back, and share libraries between teams. It also acts as a **proxy/cache** for public registries (npmjs, Maven Central, PyPI): builds stay fast and keep working when the public site is down or a package is deleted.' },
        {
          type: 'iso',
          scene: {
            title: 'Build once, store, deploy the same artifact everywhere',
            zones: [{ id: 'envs', x: 6.6, y: -0.8, w: 2.8, d: 6.4, label: 'Environments', color: 'green' }],
            nodes: [
              { id: 'pub', kind: 'cloud', x: 0, y: 4, label: 'Public registries', sub: 'npm, Maven, PyPI', desc: 'The internet’s package sources. Slow, rate-limited, and packages can disappear.' },
              { id: 'ci', kind: 'pipeline', x: 0.6, y: 0.8, label: 'CI build', sub: 'commit a1b2c3', desc: 'Compiles and tests the code, then produces one versioned artifact.' },
              { id: 'repo', kind: 'bucket', x: 4, y: 2, label: 'Artifactory', sub: 'Nexus / ECR', color: 'orange', desc: 'Stores your artifacts with versions and caches public dependencies for every build.' },
              { id: 'dev', kind: 'server', x: 8, y: 0, label: 'Staging', desc: 'Pulls `app:1.4.0` and runs tests against it.' },
              { id: 'prod', kind: 'server', x: 8, y: 3.4, label: 'Production', desc: 'Pulls the very same `app:1.4.0`: byte-for-byte what was tested.' },
            ],
            edges: [{ from: 'pub', to: 'repo', dashed: true }, { from: 'ci', to: 'repo' }, { from: 'repo', to: 'dev' }, { from: 'repo', to: 'prod' }],
            steps: [
              { title: 'Dependencies via proxy', text: 'CI asks the internal repo for `lodash`. The repo fetches it once from the public registry and caches it for every later build.', focus: ['ci', 'repo', 'pub'], flows: [{ from: 'pub', to: 'repo', label: 'lodash@4' }, { from: 'repo', to: 'ci', label: 'cached' }] },
              { title: 'Publish the artifact', text: 'The build outputs `app-1.4.0.jar` (or image `app:1.4.0`) and uploads it with metadata: commit SHA, build number, date.', focus: ['ci', 'repo'], flows: [{ from: 'ci', to: 'repo', label: 'upload 1.4.0', color: 'orange' }], badges: [{ node: 'repo', text: 'app 1.4.0', tone: 'info' }] },
              { title: 'Deploy to staging', text: 'Staging downloads exactly `1.4.0`. Tests pass.', focus: ['repo', 'dev'], flows: [{ from: 'repo', to: 'dev', label: 'pull 1.4.0' }], badges: [{ node: 'dev', text: 'tests pass', tone: 'good' }] },
              { title: 'Promote to prod', text: 'Production pulls the **same** artifact. Nothing is rebuilt, so what you tested is what you ship.', focus: ['repo', 'prod'], flows: [{ from: 'repo', to: 'prod', label: 'pull 1.4.0' }], badges: [{ node: 'prod', text: '1.4.0', tone: 'good' }] },
              { title: 'Rollback is easy', text: 'If 1.4.0 misbehaves, redeploy `1.3.2`, which is still in the repo. No rebuild, no guessing which commit it was.', focus: ['repo', 'prod'], flows: [{ from: 'repo', to: 'prod', label: 'pull 1.3.2', color: 'yellow' }], badges: [{ node: 'prod', text: 'rolled back', tone: 'warn' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Tool', 'What it stores', 'Notes'],
          rows: [
            ['**Nexus** (Sonatype)', 'Maven, npm, PyPI, Docker, raw files', 'Popular open-source edition; self-hosted'],
            ['**JFrog Artifactory**', 'Almost every package type', 'Enterprise favourite; adds Xray scanning, replication across sites'],
            ['**Docker Hub**', 'Container images', 'Public default; pull rate limits for anonymous users'],
            ['**ECR** (AWS) / **GHCR** (GitHub)', 'Container images', 'Integrated with cloud IAM / GitHub permissions'],
            ['**Harbor**', 'Container images', 'Open-source, self-hosted, built-in scanning and signing'],
          ],
        },
        { type: 'p', text: '**Versioning artifacts**: most libraries use **Semantic Versioning** `MAJOR.MINOR.PATCH`: bump PATCH for bug fixes, MINOR for new backward-compatible features, MAJOR for breaking changes. Services often add build metadata, e.g. `1.4.0+a1b2c3` or a Docker tag of the git SHA. Two rules: a released version is **immutable** (never overwrite `1.4.0`), and Maven-style `-SNAPSHOT` versions are for in-progress builds only.' },
        { type: 'callout', tone: 'sde', text: 'If an npm/pip install in CI suddenly fails with 403/404, check the company’s `.npmrc` / `pip.conf`: CI usually pulls from the internal Nexus/Artifactory proxy, not the public registry, and needs a token.' },
      ],
    },
    {
      title: 'App servers & runtimes',
      optional: true,
      subtopics: ['Gunicorn / uWSGI', 'Node.js / PM2', 'Tomcat'],
      blocks: [
        { type: 'p', text: 'Between Nginx and your code there is often one more layer: the **application server**, which actually runs your code, manages worker processes and speaks a protocol your framework understands. Nginx handles slow clients and TLS; the app server handles running Python/JS/Java efficiently.' },
        {
          type: 'list',
          items: [
            '**Gunicorn / uWSGI** (Python): Python frameworks like Flask and Django speak **WSGI**, a standard interface, not raw HTTP. Gunicorn starts a master process and several **worker processes** (because of Python’s GIL, one process uses one core well). A common rule is `2 × CPU cores + 1` workers. uWSGI does the same with many more knobs. For async frameworks (FastAPI) you use **Uvicorn** workers (ASGI).',
            '**Node.js / PM2**: Node itself is the HTTP server, but one Node process uses one core. **PM2** is a process manager: it runs one process per core (cluster mode), restarts crashed processes, rotates logs and reloads with zero downtime. In containers, people usually skip PM2 and let Docker/Kubernetes do the restarting.',
            '**Tomcat** (Java): a **servlet container**. You deploy a `.war` file into it and Tomcat runs it with a thread pool. Modern Spring Boot apps embed Tomcat inside a runnable `.jar`, so you just run `java -jar app.jar`.',
          ],
        },
        { type: 'code', lang: 'bash', title: 'running each runtime in production mode', code: `
gunicorn -w 4 -b 127.0.0.1:8000 myapp:app        # Python: 4 worker processes
pm2 start server.js -i max                       # Node: one process per CPU core
java -Xmx512m -jar app.jar                       # Spring Boot with embedded Tomcat` },
        { type: 'callout', tone: 'warn', text: 'Never expose `python app.py` / `flask run` (the dev server) to real traffic: it is single-threaded and not hardened. Put Gunicorn behind Nginx.' },
      ],
    },
  ],
  sde: [
    'Decode proxy errors fast in on-call: **502** = app down/crashed, **504** = app too slow, **413** = body too large, **499** (Nginx) = the client gave up waiting.',
    'Read the real client IP and scheme from `X-Forwarded-For` / `X-Forwarded-Proto` in your app (and configure trusted proxies) so logs, rate limits and redirects are correct behind a load balancer.',
    'Write a cheap, honest `/healthz` (and separate `/readyz`) endpoint for every service; it is what the LB and Kubernetes use to decide whether to send you traffic.',
    'Debug TLS with `openssl s_client -showcerts` and `curl -v`: check expiry, hostname and that the intermediate certificate is sent.',
    'Commit lockfiles and use `npm ci` / `--frozen-lockfile` / `poetry install` in CI; when a build breaks after "no changes", look for a dependency that floated.',
    'Use semantic versions and immutable artifact/image tags so every deploy and rollback points to an exact, already-tested build.',
    'Run Python apps under Gunicorn/Uvicorn and Node with a process manager or container restarts, never the dev server.',
  ],
  project: "Serve two apps behind Nginx with HTTPS (Let's Encrypt), path-based routing and gzip.",
  tools: 'Nginx, HAProxy, certbot, Nexus',
};

export default chapter;
