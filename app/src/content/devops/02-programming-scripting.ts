import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'programming-scripting',
  track: 'devops',
  order: 2,
  title: 'Programming & scripting',
  why: 'Automation is the core of DevOps. Learn one scripting language well.',
  level: 'Beginner',
  duration: '3–4 weeks',
  tldr:
    'DevOps runs on small programs that glue systems together: a Bash script that rotates logs, a Python script that calls a cloud API, a Go CLI that talks to Kubernetes. **Bash** is the language of the shell and of every CI job; **Python** is the go-to for anything with logic, HTTP calls or data; **Go** is what most cloud-native tools are written in. Add the data formats these tools speak (JSON, YAML) and a little regex, and you can automate almost any chore.',
  analogy:
    'Bash is duct tape: perfect for quickly sticking existing tools together, terrible for building a house. Python is a well-stocked toolbox for real repairs. Go is the factory that makes the power tools everyone else uses.',
  topics: [
    {
      title: 'Bash scripting',
      subtopics: ['Variables, loops, conditionals', 'Functions & exit codes', 'Pipes & redirection', 'Here-docs', 'set -euo pipefail', 'Cron jobs'],
      blocks: [
        { type: 'p', text: '**Bash** is the default shell on most Linux servers and CI runners. A **shell** reads commands you type (or that a script contains) and runs programs. A Bash script is just those commands saved in a file, plus variables, `if`, loops and functions. Its superpower is combining existing command-line tools; its weakness is that anything with complex data or logic gets ugly fast.' },
        { type: 'h', text: 'Variables, loops, conditionals' },
        { type: 'p', text: 'Variables are untyped strings: `name=value` with **no spaces** around `=`. Read them with `$name`, and almost always quote them (`"$name"`) so spaces in values do not split into multiple words. `if` tests a command’s success; `[[ ... ]]` is the built-in test syntax for comparing strings, numbers and checking files.' },
        { type: 'code', lang: 'bash', title: 'variables, if, for, while', code: `
#!/usr/bin/env bash
env="prod"                     # no spaces around =
count=0
host="$(hostname)"             # command substitution: capture output

if [[ "$env" == "prod" ]]; then
  echo "careful: running on $host"
elif [[ -f /tmp/debug ]]; then  # -f: file exists
  echo "debug mode"
fi

for svc in api worker web; do  # loop over words
  echo "restarting $svc"; count=$((count + 1))
done

while read -r line; do         # loop over lines of a file
  echo "server: $line"
done < servers.txt` },
        { type: 'h', text: 'Functions & exit codes' },
        { type: 'p', text: 'Every program ends with an **exit code**: `0` means success, anything `1–255` means failure. This is how scripts and CI know whether a step worked: a pipeline step fails exactly when its command exits non-zero. `$?` holds the last exit code. Bash functions are mini-commands: they receive arguments as `$1`, `$2`…, `echo` their output, and `return` an exit code (not a value).' },
        { type: 'code', lang: 'bash', title: 'functions return exit codes, not values', code: `
is_up() {
  local url="$1"                         # local: don't leak into the global scope
  curl -fs --max-time 3 "$url" > /dev/null   # -f: exit non-zero on HTTP 4xx/5xx
}

if is_up "https://api.example.com/health"; then
  echo "healthy"
else
  echo "down (exit code $?)" >&2
  exit 1                                 # tell the caller (CI, cron) we failed
fi` },
        { type: 'h', text: 'Pipes & redirection' },
        { type: 'p', text: 'Every process has three standard streams: **stdin** (0, input), **stdout** (1, normal output) and **stderr** (2, errors). A **pipe** `|` connects one program’s stdout to the next program’s stdin, so small tools that each do one thing can be chained. **Redirection** sends a stream to a file instead: `>` overwrites, `>>` appends, `2>` redirects errors, `2>&1` merges errors into stdout, `<` reads a file as stdin.' },
        {
          type: 'iso',
          scene: {
            title: 'A pipeline: top 3 IPs hitting your server',
            caption: '`cat access.log | grep " 500 " | awk \'{print $1}\' | sort | uniq -c | sort -rn | head -3`',
            nodes: [
              { id: 'log', kind: 'doc', x: 0, y: 1.5, label: 'access.log', sub: '2 million lines', desc: 'The web server’s access log. One line per request: IP, time, path, status code.' },
              { id: 'grep', kind: 'cpu', x: 2.4, y: 1.5, label: 'grep " 500 "', desc: 'Filters lines: only keeps requests that returned HTTP 500.' },
              { id: 'awk', kind: 'cpu', x: 4.8, y: 1.5, label: 'awk $1', desc: 'Splits each line on spaces and prints only the first column: the client IP.' },
              { id: 'sort', kind: 'cpu', x: 7.2, y: 1.5, label: 'sort | uniq -c', desc: '`uniq -c` counts adjacent duplicates, so the input must be sorted first.' },
              { id: 'out', kind: 'browser', x: 9.6, y: 1.5, label: 'Terminal', sub: 'stdout', desc: 'Final output after `sort -rn | head -3`: the three noisiest IPs with counts.' },
              { id: 'err', kind: 'doc', x: 4.8, y: 4.4, label: 'errors.txt', sub: '2> stderr', color: 'red', appear: 4, desc: 'Error messages go to stderr, which a pipe does not carry. `2> errors.txt` saves them separately.' },
            ],
            edges: [{ from: 'log', to: 'grep' }, { from: 'grep', to: 'awk' }, { from: 'awk', to: 'sort' }, { from: 'sort', to: 'out' }, { from: 'grep', to: 'err', dashed: true }],
            steps: [
              { title: 'stdin: lines go in', text: 'The log file is streamed line by line into `grep`’s stdin. Nothing is loaded fully into memory.', focus: ['log', 'grep'], flows: [{ from: 'log', to: 'grep', label: 'lines' }] },
              { title: 'Filter', text: '`grep` writes only matching lines to its stdout. The pipe connects that stdout to `awk`’s stdin.', focus: ['grep', 'awk'], flows: [{ from: 'grep', to: 'awk', label: '500s only' }], badges: [{ node: 'grep', text: '2M → 3k', tone: 'info' }] },
              { title: 'Transform', text: '`awk` extracts the IP column. All tools in the pipe run **at the same time**, each processing lines as they arrive.', focus: ['awk', 'sort'], flows: [{ from: 'awk', to: 'sort', label: 'IPs' }] },
              { title: 'Aggregate and print', text: '`sort | uniq -c | sort -rn | head -3` counts and ranks. Only the final result reaches the terminal.', focus: ['sort', 'out'], flows: [{ from: 'sort', to: 'out', label: 'top 3', color: 'green' }], badges: [{ node: 'out', text: '812 10.0.4.7', tone: 'good' }] },
              { title: 'stderr is separate', text: 'If `grep` hits an unreadable file, its error goes to stderr, not down the pipe. Redirect with `2> errors.txt`, or `2>&1` to merge.', focus: ['grep', 'err'], flows: [{ from: 'grep', to: 'err', label: 'stderr', color: 'red' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'redirection cheat sheet', code: `
cmd > out.txt          # stdout to file (overwrite)
cmd >> out.txt         # append
cmd 2> err.txt         # stderr to file
cmd > all.txt 2>&1     # both into one file (order matters!)
cmd < input.txt        # file as stdin
cmd > /dev/null 2>&1   # throw everything away (quiet cron jobs)
cmd | tee out.txt      # show on screen AND save` },
        { type: 'h', text: 'Here-docs' },
        { type: 'p', text: 'A **here-doc** feeds a multi-line block of text into a command’s stdin, right inside the script. It is how scripts write config files or send multi-line input. Quoting the marker (`<<\'EOF\'`) disables variable expansion, which is what you want for literal templates.' },
        { type: 'code', lang: 'bash', title: 'writing a config file with a here-doc', code: `
port=8080
cat > /etc/myapp.conf <<EOF
# generated by deploy.sh, do not edit
listen_port = $port
log_level   = info
EOF

# quoted marker: $HOME stays literally "$HOME" in the output
cat <<'EOF' > run.sh
echo "home is $HOME"
EOF` },
        { type: 'h', text: 'set -euo pipefail' },
        { type: 'p', text: 'By default Bash is dangerously forgiving: if a command fails, it prints an error and **keeps going**. Picture `cd /app/build` failing and the next line `rm -rf *` running in the wrong directory. Put this line at the top of every script to make Bash strict:' },
        {
          type: 'table',
          head: ['Flag', 'Meaning', 'Prevents'],
          rows: [
            ['`-e`', 'Exit immediately if any command fails', 'Continuing after a failed step'],
            ['`-u`', 'Treat unset variables as errors', '`rm -rf "$DIR/"` with an empty `DIR` becoming `rm -rf /`'],
            ['`-o pipefail`', 'A pipe fails if **any** stage fails, not just the last', '`curl bad-url | jq .` looking successful'],
          ],
        },
        { type: 'code', lang: 'bash', title: 'the safe script header', code: `
#!/usr/bin/env bash
set -euo pipefail
trap 'echo "failed at line $LINENO" >&2' ERR   # say where it broke

backup_dir="$1"            # -u: script stops if no argument was given
tar czf "$backup_dir/db.tgz" /var/lib/db
echo "backup ok"` },
        { type: 'h', text: 'Cron jobs' },
        { type: 'p', text: '**cron** is the Linux scheduler: a background service that runs commands at fixed times. Each line in a **crontab** has five time fields (minute, hour, day of month, month, day of week) and a command. Cron runs with a minimal environment (short `PATH`, no shell profile), so use absolute paths and redirect output to a log; otherwise failures vanish silently.' },
        { type: 'code', lang: 'bash', title: 'crontab -e', code: `
# ┌ min  ┌ hour ┌ day-of-month ┌ month ┌ day-of-week
# │      │      │              │       │
  */5    *      *              *       *    /opt/scripts/check_health.sh >> /var/log/health.log 2>&1
  0      3      *              *       *    /opt/scripts/backup.sh        # every day at 03:00
  0      9      *              *       1    /opt/scripts/weekly_report.sh # Mondays 09:00` },
        {
          type: 'iso',
          scene: {
            title: 'Cron + script: a disk alert pipeline',
            caption: 'The chapter project: check resources every 5 minutes, alert Slack when a threshold is crossed.',
            nodes: [
              { id: 'cron', kind: 'box', x: 0, y: 1.5, label: 'cron', sub: '*/5 * * * *', color: 'slate', desc: 'The scheduler daemon. Every 5 minutes it starts the script as a fresh process.' },
              { id: 'sh', kind: 'code', x: 2.6, y: 1.5, label: 'check.sh', sub: 'set -euo pipefail', desc: 'The Bash script. Reads metrics, compares them to thresholds, decides whether to alert.' },
              { id: 'disk', kind: 'disk', x: 5.2, y: 0, label: 'df / free', sub: 'disk & memory', desc: 'Standard tools that report disk usage and memory. The script parses their output.' },
              { id: 'cpu', kind: 'cpu', x: 5.2, y: 3.2, label: '/proc/loadavg', sub: 'CPU load', desc: 'A virtual file the kernel fills with live load averages.' },
              { id: 'slack', kind: 'tool', x: 8, y: 1.5, label: 'Slack webhook', sub: 'HTTPS POST', color: 'purple', desc: 'An incoming-webhook URL. A JSON POST to it shows up as a message in a channel.' },
              { id: 'log', kind: 'doc', x: 2.6, y: 4.4, label: 'health.log', sub: '>> 2>&1', appear: 4, desc: 'Where cron output goes. Without it, a broken script fails silently forever.' },
            ],
            edges: [{ from: 'cron', to: 'sh' }, { from: 'sh', to: 'disk' }, { from: 'sh', to: 'cpu' }, { from: 'sh', to: 'slack' }, { from: 'sh', to: 'log', dashed: true }],
            steps: [
              { title: 'Cron fires', text: 'At 10:05 cron starts `check.sh` with a minimal environment.', focus: ['cron', 'sh'], flows: [{ from: 'cron', to: 'sh', label: 'exec' }], badges: [{ node: 'cron', text: '10:05', tone: 'info' }] },
              { title: 'Collect metrics', text: 'The script runs `df`, `free` and reads `/proc/loadavg`, then extracts numbers with `awk`.', focus: ['sh', 'disk', 'cpu'], flows: [{ from: 'disk', to: 'sh', label: 'disk 72%' }, { from: 'cpu', to: 'sh', label: 'load 0.8' }] },
              { title: 'Under threshold: exit 0', text: 'Everything is below 90%. The script exits `0` and sends nothing. Silence means healthy.', focus: ['sh'], badges: [{ node: 'sh', text: 'exit 0', tone: 'good' }] },
              { title: 'Threshold crossed', text: 'Later, a runaway log fills the disk to 94%. The script `curl`s a JSON message to the Slack webhook.', focus: ['sh', 'disk', 'slack'], flows: [{ from: 'disk', to: 'sh', label: 'disk 94%', color: 'red' }, { from: 'sh', to: 'slack', label: 'POST alert', color: 'red' }], badges: [{ node: 'disk', text: '94%', tone: 'bad' }] },
              { title: 'Log everything', text: 'Output and errors are appended to `health.log`, so if the webhook ever fails you can see why.', focus: ['sh', 'log'], flows: [{ from: 'sh', to: 'log', label: 'stdout+stderr' }] },
            ],
          },
        },
        { type: 'code', lang: 'bash', title: 'check.sh (core of the project)', code: `
#!/usr/bin/env bash
set -euo pipefail
THRESHOLD=90
WEBHOOK="$SLACK_WEBHOOK_URL"          # set in the crontab, never hard-coded

usage=$(df --output=pcent / | tail -1 | tr -dc '0-9')   # "72%" -> 72
if (( usage > THRESHOLD )); then
  curl -fsS -X POST -H 'Content-Type: application/json' \\
       -d "{\\"text\\": \\"Disk on $(hostname) at \${usage}%\\"}" "$WEBHOOK"
fi` },
        { type: 'callout', tone: 'warn', text: 'If a Bash script grows past ~100 lines, needs arrays of objects, JSON parsing or retries, rewrite it in Python. Long Bash scripts are where bugs hide.' },
      ],
    },
    {
      title: 'Python (or Go)',
      subtopics: ['Data types, functions, modules', 'File & JSON/YAML handling', 'requests / HTTP APIs', 'subprocess, os, pathlib', 'boto3 / cloud SDKs', 'Virtualenv & pip'],
      blocks: [
        { type: 'p', text: 'Python is the most common general-purpose language in DevOps because it reads like pseudocode, comes preinstalled on most Linux machines, and has a library for everything (cloud SDKs, Kubernetes, Ansible itself). Use it when a script needs real data structures, error handling, HTTP calls or tests.' },
        { type: 'h', text: 'Data types, functions, modules' },
        { type: 'p', text: 'The core types you will use constantly: `str`, `int`, `float`, `bool`, `list` (ordered, `[1, 2]`), `dict` (key → value, `{"env": "prod"}`), `set` (unique items) and `None`. **Functions** are defined with `def` and can have default and keyword arguments. A **module** is any `.py` file; `import` loads it. The standard library (`os`, `json`, `pathlib`, `subprocess`, `logging`, `argparse`) covers most scripting needs.' },
        { type: 'code', lang: 'python', title: 'types, functions, modules', code: `
import logging                        # a standard-library module
log = logging.getLogger(__name__)

servers = ["web-1", "web-2", "db-1"]          # list
ports = {"web": 443, "db": 5432}              # dict
roles = {s.split("-")[0] for s in servers}    # set comprehension -> {"web", "db"}

def port_for(name: str, default: int = 80) -> int:
    role = name.split("-")[0]
    return ports.get(role, default)            # dict lookup with fallback

for s in servers:
    log.warning("%s listens on %d", s, port_for(s))` },
        { type: 'h', text: 'File & JSON/YAML handling' },
        { type: 'p', text: 'Most DevOps data is config files and API responses. Use `with open(...)` so files are always closed. The built-in `json` module turns JSON text into dicts/lists and back. YAML needs the `PyYAML` package; always use `yaml.safe_load`, because plain `yaml.load` can execute arbitrary code from a malicious file.' },
        { type: 'code', lang: 'python', title: 'read YAML, modify, write JSON', code: `
import json, yaml                      # pip install pyyaml

with open("deploy.yaml") as f:
    cfg = yaml.safe_load(f)            # -> dict
cfg["replicas"] = cfg.get("replicas", 1) * 2

with open("deploy.json", "w") as f:
    json.dump(cfg, f, indent=2)        # dict -> pretty JSON` },
        { type: 'h', text: 'requests / HTTP APIs' },
        { type: 'p', text: 'Nearly every system (GitHub, Slack, PagerDuty, your own services) exposes an **HTTP API**. The `requests` library makes calling them one line. Always set a `timeout` (the default is to wait forever), check the status with `raise_for_status()`, and read secrets like tokens from environment variables.' },
        { type: 'code', lang: 'python', title: 'calling an API safely', code: `
import os, requests

resp = requests.get(
    "https://api.github.com/repos/org/app/pulls",
    headers={"Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}"},
    params={"state": "open"},
    timeout=10,                        # never hang a cron job forever
)
resp.raise_for_status()                # raise on 4xx/5xx
for pr in resp.json():
    print(pr["number"], pr["title"])` },
        { type: 'h', text: 'subprocess, os, pathlib' },
        { type: 'p', text: '`subprocess` runs other programs (like `git`, `kubectl`) from Python and captures their output. Pass the command as a **list** (not a string with `shell=True`) to avoid shell-injection bugs, and use `check=True` so a non-zero exit code raises an exception. `os` gives access to environment variables and process info. `pathlib` treats file paths as objects, which is cleaner than gluing strings.' },
        { type: 'code', lang: 'python', title: 'run commands and handle paths', code: `
import os, subprocess
from pathlib import Path

sha = subprocess.run(["git", "rev-parse", "--short", "HEAD"],
                     capture_output=True, text=True, check=True).stdout.strip()

env = os.environ.get("ENV", "dev")          # env var with default
logs = Path("/var/log/myapp")
old = [p for p in logs.glob("*.log") if p.stat().st_size > 100_000_000]
for p in old:
    p.rename(p.with_suffix(f".{sha}.bak"))    # /var/log/myapp/app.<sha>.bak` },
        { type: 'h', text: 'boto3 / cloud SDKs' },
        { type: 'p', text: 'Cloud providers publish **SDKs** (software development kits): libraries that wrap their HTTP APIs. **boto3** is AWS’s Python SDK; Azure and GCP have `azure-*` and `google-cloud-*` packages. The SDK finds credentials automatically (environment variables, `~/.aws/credentials`, or the IAM role of the machine it runs on), signs requests, and handles retries and pagination.' },
        {
          type: 'iso',
          scene: {
            title: 'A Python script finds unused EBS volumes',
            nodes: [
              { id: 'py', kind: 'code', x: 0, y: 2, label: 'cleanup.py', sub: 'boto3', desc: 'Your script. It never builds HTTP requests by hand; boto3 does that.' },
              { id: 'cred', kind: 'lock', x: 2.4, y: 4.4, label: 'Credentials', sub: 'env / IAM role', desc: 'boto3 searches env vars, `~/.aws/credentials`, then the instance’s IAM role, in that order.' },
              { id: 'sdk', kind: 'box', x: 2.6, y: 0.8, label: 'boto3 client', sub: 'signs + retries', color: 'orange', desc: 'Signs each request (SigV4), retries throttled calls with backoff, and pages through long results.' },
              { id: 'api', kind: 'cloud', x: 5.6, y: 1.4, label: 'AWS EC2 API', sub: 'HTTPS', color: 'orange', desc: 'The real AWS endpoint, e.g. `ec2.eu-west-1.amazonaws.com`.' },
              { id: 'out', kind: 'doc', x: 8, y: 2.8, label: 'report.json', desc: 'The script’s output: volumes nobody is using, with their monthly cost.' },
            ],
            edges: [{ from: 'py', to: 'sdk' }, { from: 'sdk', to: 'cred', dashed: true }, { from: 'sdk', to: 'api' }, { from: 'py', to: 'out' }],
            steps: [
              { title: 'Create a client', text: '`boto3.client("ec2")` looks up credentials and region automatically.', focus: ['py', 'sdk', 'cred'], flows: [{ from: 'py', to: 'sdk' }, { from: 'cred', to: 'sdk', label: 'keys' }] },
              { title: 'Signed API call', text: 'The SDK turns `describe_volumes(...)` into a signed HTTPS request.', focus: ['sdk', 'api'], flows: [{ from: 'sdk', to: 'api', label: 'DescribeVolumes' }] },
              { title: 'Pagination', text: 'AWS returns results in pages. A **paginator** keeps asking for the next page until there are none.', focus: ['sdk', 'api'], flows: [{ from: 'api', to: 'sdk', label: 'page 1..n', color: 'green' }], badges: [{ node: 'sdk', text: 'NextToken', tone: 'info' }] },
              { title: 'Throttled? Retry', text: 'If AWS says “slow down” (HTTP 429/Throttling), the SDK waits and retries with exponential backoff.', focus: ['sdk', 'api'], badges: [{ node: 'api', text: 'Throttling', tone: 'warn' }], flows: [{ from: 'sdk', to: 'api', label: 'retry', color: 'yellow' }] },
              { title: 'Plain dicts back', text: 'Your code gets normal Python dicts, filters them, and writes a report.', focus: ['py', 'out'], flows: [{ from: 'py', to: 'out', label: 'write' }], badges: [{ node: 'out', text: '14 unused', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'unused EBS volumes in 8 lines', code: `
import boto3
ec2 = boto3.client("ec2", region_name="eu-west-1")
pages = ec2.get_paginator("describe_volumes").paginate(
    Filters=[{"Name": "status", "Values": ["available"]}]   # = not attached
)
for page in pages:
    for v in page["Volumes"]:
        print(v["VolumeId"], v["Size"], "GiB")` },
        { type: 'h', text: 'Virtualenv & pip' },
        { type: 'p', text: '**pip** installs packages from PyPI. If you install everything globally, two projects needing different versions of the same library clash. A **virtual environment** (venv) is a private folder of packages per project. Pin exact versions in `requirements.txt` so the script behaves the same on your laptop, CI and the server.' },
        { type: 'code', lang: 'bash', title: 'the standard routine', code: `
python3 -m venv .venv              # create an isolated env in ./.venv
source .venv/bin/activate          # use it in this shell
pip install requests pyyaml boto3
pip freeze > requirements.txt      # pin exact versions
# elsewhere: pip install -r requirements.txt` },
        { type: 'callout', tone: 'tip', text: 'Newer tools like `uv` and `poetry` do the same job faster and with lock files. The concept is identical: one isolated, pinned set of dependencies per project.' },
      ],
    },
    {
      title: 'Go basics',
      optional: true,
      subtopics: ['Why Go for cloud tooling', 'Goroutines', 'Building CLIs', 'Reading K8s / Terraform source'],
      blocks: [
        { type: 'p', text: 'Go (or Golang) is a compiled language from Google, designed for networked servers and tools. You do not need it to start in DevOps, but it is the language of the cloud-native world: Docker, Kubernetes, Terraform, Prometheus, Helm and most operators are written in Go.' },
        { type: 'h', text: 'Why Go for cloud tooling' },
        {
          type: 'list',
          items: [
            '**Single static binary**: `go build` produces one file with no runtime to install. Copy it to any Linux box or a tiny container image and it runs.',
            '**Easy cross-compiling**: `GOOS=linux GOARCH=arm64 go build` builds for another OS/CPU from your laptop.',
            '**Built-in concurrency**: goroutines and channels make “talk to 500 servers at once” natural.',
            '**Fast and simple**: compiles in seconds, small language, strong standard library (HTTP, JSON, crypto).',
          ],
        },
        { type: 'h', text: 'Goroutines' },
        { type: 'p', text: 'A **goroutine** is a very lightweight thread managed by the Go runtime: start one by putting `go` before a function call. You can run thousands at once. **Channels** are typed pipes goroutines use to send results to each other safely, and a `sync.WaitGroup` waits for a group of goroutines to finish.' },
        {
          type: 'iso',
          scene: {
            title: 'Health-checking 3 services concurrently',
            nodes: [
              { id: 'main', kind: 'cpu', x: 0, y: 2.2, label: 'main()', desc: 'The main goroutine. It starts workers and then waits on the channel.' },
              { id: 'g1', kind: 'container', x: 3, y: 0, label: 'goroutine 1', desc: 'Checks `api`. Takes 300 ms.' },
              { id: 'g2', kind: 'container', x: 3, y: 2.2, label: 'goroutine 2', desc: 'Checks `web`. Takes 100 ms.' },
              { id: 'g3', kind: 'container', x: 3, y: 4.4, label: 'goroutine 3', desc: 'Checks `auth`. Times out after 2 s.' },
              { id: 'ch', kind: 'queue', x: 6.2, y: 2.2, label: 'results chan', desc: 'A channel. Each goroutine sends one result; main receives three.' },
            ],
            edges: [{ from: 'main', to: 'g1' }, { from: 'main', to: 'g2' }, { from: 'main', to: 'g3' }, { from: 'g1', to: 'ch' }, { from: 'g2', to: 'ch' }, { from: 'g3', to: 'ch' }],
            steps: [
              { title: 'Spawn', text: '`go check(url, ch)` three times. Each call returns immediately; the checks run in parallel.', focus: ['main', 'g1', 'g2', 'g3'], flows: [{ from: 'main', to: 'g1', label: 'go' }, { from: 'main', to: 'g2', label: 'go' }, { from: 'main', to: 'g3', label: 'go' }] },
              { title: 'Fastest finishes first', text: '`web` answers in 100 ms and sends its result into the channel.', focus: ['g2', 'ch'], flows: [{ from: 'g2', to: 'ch', label: 'web ok', color: 'green' }] },
              { title: 'Next one', text: '`api` answers at 300 ms. Total time so far is the slowest check, not the sum.', focus: ['g1', 'ch'], flows: [{ from: 'g1', to: 'ch', label: 'api ok', color: 'green' }] },
              { title: 'Timeout', text: '`auth` does not answer within 2 s; its HTTP client times out and it reports failure instead of hanging forever.', focus: ['g3', 'ch'], down: ['g3'], flows: [{ from: 'g3', to: 'ch', label: 'auth timeout', color: 'red' }] },
              { title: 'Collect', text: 'main reads 3 results from the channel and prints a summary. Total ≈ 2 s instead of 2.4 s, and with 500 services the gain is huge.', focus: ['ch', 'main'], flows: [{ from: 'ch', to: 'main', label: '3 results' }], badges: [{ node: 'main', text: '2/3 healthy', tone: 'warn' }] },
            ],
          },
        },
        { type: 'code', lang: 'go', title: 'fan out with goroutines and a channel', code: `
func check(url string, ch chan<- string) {
    c := http.Client{Timeout: 2 * time.Second}
    if _, err := c.Get(url); err != nil {
        ch <- url + " DOWN"
        return
    }
    ch <- url + " ok"
}

func main() {
    urls := []string{"https://api/health", "https://web/health", "https://auth/health"}
    ch := make(chan string)
    for _, u := range urls { go check(u, ch) }   // all start at once
    for range urls { fmt.Println(<-ch) }         // receive one result per URL
}` },
        { type: 'h', text: 'Building CLIs' },
        { type: 'p', text: 'Most DevOps tools are **CLIs** (command-line interfaces) with subcommands and flags: `kubectl get pods -n prod`. In Go, the standard `flag` package handles simple flags; the **Cobra** library (used by `kubectl`, `helm`, `gh`) handles subcommands, help text and shell completion.' },
        { type: 'code', lang: 'go', title: 'a tiny CLI with flags', code: `
func main() {
    env := flag.String("env", "dev", "target environment")
    dry := flag.Bool("dry-run", false, "print actions only")
    flag.Parse()
    fmt.Printf("deploying to %s (dry-run=%v)\\n", *env, *dry)
}
// $ go build -o deployer && ./deployer -env prod -dry-run` },
        { type: 'h', text: 'Reading K8s / Terraform source' },
        { type: 'p', text: 'Because the tools are open-source Go, the code is often the best documentation. When a Terraform provider behaves oddly or a Kubernetes field is undocumented, search the repo on GitHub: look for the struct that defines the field (e.g. `type PodSpec struct` in `k8s.io/api`) or the provider’s `resource_*.go` file. You only need to *read* Go for this: structs, functions, `if err != nil` error handling.' },
        { type: 'callout', tone: 'tip', text: 'Reading tip: in Go, `if err != nil { return err }` appears everywhere. Skim past it and follow the happy path first.' },
      ],
    },
    {
      title: 'Data formats',
      subtopics: ['JSON', 'YAML', 'TOML', 'INI', 'XML basics', 'jq / yq'],
      blocks: [
        { type: 'p', text: 'DevOps is mostly configuration, and configuration lives in a handful of text formats. They all describe the same things (key–value pairs, lists, nested objects), just with different syntax. Knowing which tool uses which format, and their gotchas, saves hours.' },
        {
          type: 'table',
          head: ['Format', 'Looks like', 'Used by', 'Gotcha'],
          rows: [
            ['**JSON**', '`{"replicas": 3}`', 'APIs, `package.json`, AWS policies, Terraform state', 'No comments, no trailing commas'],
            ['**YAML**', '`replicas: 3`', 'Kubernetes, Ansible, GitHub Actions, Compose', 'Indentation matters; `no` / `on` may become booleans'],
            ['**TOML**', '`replicas = 3` under `[deploy]`', '`pyproject.toml`, `Cargo.toml`, Hugo', 'Less common; nested tables can get verbose'],
            ['**INI**', '`[db]` then `port=5432`', '`.gitconfig`, `php.ini`, `~/.aws/config`', 'No standard spec; only one level of nesting'],
            ['**XML**', '`<replicas>3</replicas>`', 'Maven `pom.xml`, Jenkins, older SOAP APIs', 'Verbose; attributes vs elements'],
          ],
        },
        { type: 'p', text: '**JSON** (JavaScript Object Notation) is strict and machine-friendly: objects in `{}`, arrays in `[]`, strings in double quotes. **YAML** is a superset of JSON that is easier for humans: indentation instead of braces, `-` for list items, `#` comments, and anchors to reuse blocks. **TOML** looks like INI but has real types and nesting. **INI** is the oldest: `[sections]` with `key=value` lines. **XML** uses opening/closing tags and attributes, and you will still meet it in Java builds and Jenkins configs.' },
        { type: 'code', lang: 'yaml', title: 'the same config in YAML (with gotchas)', code: `
service: api
replicas: 3
ports:            # a list
  - 80
  - 443
country: NO       # gotcha: YAML 1.1 parsers read this as false! quote it: "NO"
version: 1.10     # gotcha: becomes the number 1.1; quote it: "1.10"
env: &common      # anchor: define once...
  LOG_LEVEL: info
worker_env: *common   # ...reuse here` },
        { type: 'code', lang: 'toml', title: 'TOML and INI side by side', code: `
# TOML (pyproject.toml)
[project]
name = "deployer"
dependencies = ["requests>=2.31", "pyyaml"]

# INI (~/.aws/config)
[profile prod]
region = eu-west-1
output = json` },
        { type: 'code', lang: 'xml', title: 'XML basics', code: `
<!-- element with an attribute and child elements -->
<dependency scope="test">
  <groupId>junit</groupId>
  <artifactId>junit</artifactId>
  <version>4.13.2</version>
</dependency>` },
        { type: 'h', text: 'jq / yq' },
        { type: 'p', text: '**jq** is a command-line JSON processor: it lets you filter, extract and reshape JSON in a pipe, which is perfect for API responses and `kubectl -o json` output. **yq** does the same for YAML (and can convert between YAML and JSON). Think of them as `grep`/`awk` that understand structure.' },
        { type: 'code', lang: 'bash', title: 'jq and yq in action', code: `
# names of all running EC2 instances
aws ec2 describe-instances | jq -r '.Reservations[].Instances[]
  | select(.State.Name=="running") | .Tags[] | select(.Key=="Name") | .Value'

# pods that are not Running
kubectl get pods -o json | jq -r '.items[] | select(.status.phase!="Running") | .metadata.name'

# bump the image tag in a k8s manifest, in place
yq -i '.spec.template.spec.containers[0].image = "api:v1.4.2"' deploy.yaml` },
        { type: 'callout', tone: 'key', text: 'YAML is the language of config, JSON is the language of APIs. Learn `jq` well: it turns any API into a one-line query.' },
      ],
    },
    {
      title: 'Regular expressions',
      subtopics: ['Basic regex', 'grep -E patterns', 'Regex in Python'],
      blocks: [
        { type: 'p', text: 'A **regular expression** (regex) is a tiny pattern language for matching text. Logs, config files and command output are all text, so regex is how you find “every line with an IP address and a 5xx status” without reading millions of lines. Keep patterns simple; a regex nobody can read is a bug waiting to happen.' },
        { type: 'h', text: 'Basic regex' },
        {
          type: 'table',
          head: ['Pattern', 'Matches', 'Example'],
          rows: [
            ['`.`', 'any single character', '`a.c` → abc, a-c'],
            ['`*` `+` `?`', '0 or more, 1 or more, 0 or 1 of the previous item', '`ab+` → ab, abbb'],
            ['`[abc]` `[0-9]`', 'one character from a set / range', '`[0-9]` → any digit'],
            ['`^` `$`', 'start / end of line', '`^ERROR` → lines starting with ERROR'],
            ['`\\d` `\\w` `\\s`', 'digit, word char, whitespace', '`\\d+` → 404'],
            ['`{n,m}`', 'between n and m repeats', '`\\d{1,3}` → 1 to 3 digits'],
            ['`(a|b)`', 'group and alternatives', '`(GET|POST)`'],
          ],
        },
        { type: 'h', text: 'grep -E patterns' },
        { type: 'p', text: 'Plain `grep` uses “basic” regex, where `+`, `?`, `|` and `()` must be backslash-escaped. `grep -E` (extended regex) makes them work as you would expect, so use `-E` by default. Note that `\\d` is not supported by classic grep; use `[0-9]` instead (or `grep -P` for Perl-style regex).' },
        { type: 'code', lang: 'bash', title: 'grep -E in practice', code: `
grep -E ' (500|502|503) ' access.log                 # 5xx responses
grep -E -c '^ERROR' app.log                          # count lines starting with ERROR
grep -E -o '([0-9]{1,3}\\.){3}[0-9]{1,3}' auth.log | sort -u   # every IPv4 address
grep -E -v '^\\s*(#|$)' nginx.conf                    # hide comments and blank lines
grep -rEn 'password\\s*=' ./config                     # recursive, with line numbers` },
        { type: 'h', text: 'Regex in Python' },
        { type: 'p', text: 'Python’s `re` module adds **named groups**, which turn a log line into a dict of fields. Write patterns as raw strings (`r"..."`) so backslashes are not eaten by Python, and compile them once if you use them in a loop.' },
        { type: 'code', lang: 'python', title: 'parse an access-log line', code: `
import re
LINE = re.compile(r'(?P<ip>\\d+\\.\\d+\\.\\d+\\.\\d+) .* "(?P<method>GET|POST) (?P<path>\\S+) .*" (?P<status>\\d{3})')

m = LINE.search('10.0.4.7 - - [12/Dec/2026] "GET /cart HTTP/1.1" 502 120')
if m:
    print(m["ip"], m["path"], m["status"])     # 10.0.4.7 /cart 502` },
        { type: 'callout', tone: 'warn', text: 'Never parse JSON, YAML or HTML with regex. Use `jq`, `yq` or a real parser. Regex is for flat text like log lines.' },
      ],
    },
  ],
  sde: [
    'Start every Bash script with `set -euo pipefail` and quote every variable; reject PRs with unquoted `$VARS` in `rm`, `cp` or `mv` lines.',
    'Use pipes like `grep | awk | sort | uniq -c | sort -rn` to answer on-call questions (“which endpoint is throwing 500s?”) in seconds without a log platform.',
    'Pipe API and `kubectl -o json` output through `jq` to pull out exactly the fields you need instead of scrolling through raw JSON.',
    'Write repeatable chores (cleanup, data backfills, release notes) as small Python scripts with `requests`/`boto3`, a venv and a pinned `requirements.txt`, and commit them to the repo.',
    'When a CI step “fails mysteriously”, check its exit code and stderr first; when a cron job “never ran”, check that its output is redirected to a log.',
    'Quote risky YAML values (`"NO"`, `"1.10"`, `"on"`) in Kubernetes, Compose and GitHub Actions files to avoid silent type conversions.',
    'Read the Go source of Terraform providers or Kubernetes types when documentation is unclear: search for the struct or `resource_*.go` file on GitHub.',
  ],
  project: 'Script that checks disk/CPU/memory and posts an alert to Slack when a threshold is crossed.',
  tools: 'Bash, Python, Go, jq, yq',
};

export default chapter;
