import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'ai-in-devops',
  track: 'devops',
  order: 20,
  title: 'AI in DevOps: MLOps, LLMOps & AIOps',
  why: 'Running AI workloads and using AI for operations.',
  level: 'Advanced',
  duration: '3 weeks',
  tldr:
    'AI touches DevOps from two directions. **AI for ops**: assistants that write Terraform and scripts, LLMs that summarise logs and incidents, and **AIOps** systems that detect anomalies, group alerts and even fix known problems. **Ops for AI**: **MLOps** (getting trained models reliably from notebook to production and keeping them accurate) and **LLM infrastructure** (GPUs on Kubernetes, model servers like vLLM, vector databases, gateways that control cost, and evaluation). Same DevOps ideas, new and very expensive workloads.',
  analogy:
    'Think of a hospital. AIOps is the smart monitor that groups ten beeping alarms into “patient in bed 4 has low oxygen”. MLOps is the pharmacy process that makes sure every medicine is tested, labelled with a batch number and recalled if it goes bad. LLM infrastructure is the expensive MRI machine: you schedule it carefully, keep it busy, and track every minute it runs.',
  topics: [
    {
      title: 'AI-assisted DevOps',
      subtopics: ['AI coding assistants for IaC & scripts', 'LLMs for log analysis & incident summaries', 'Reviewing AI-generated infra safely'],
      blocks: [
        { type: 'p', text: '**AI coding assistants for IaC & scripts.** Tools like Claude Code, GitHub Copilot and Cursor are very good at the boilerplate-heavy parts of DevOps: a Terraform module for an S3 bucket with encryption, a GitHub Actions workflow, a Helm chart, a bash script to rotate logs, a `jq` filter, a PromQL query. They work best when you give them context (existing modules, naming conventions, the provider version) and ask for small, reviewable pieces. They are weakest on things they can’t see: your account’s real state, org policies, and the latest provider changes.' },
        { type: 'p', text: '**LLMs for log analysis & incident summaries.** Logs and incident channels are mountains of text, which is exactly what LLMs digest well. Common uses: “explain this stack trace”, cluster thousands of error lines into a few patterns, draft a timeline from a Slack incident channel, write the first version of a post-mortem, or translate a question into a log query (“5xx from checkout in the last hour by pod”). Always send the model a **filtered** slice (errors around the incident window) and **redact secrets and personal data** first.' },
        { type: 'code', lang: 'python', title: 'summarise an incident window with an LLM', code: `
import re

def redact(line: str) -> str:
    line = re.sub(r"\\b[\\w.]+@[\\w.]+\\b", "<email>", line)          # personal data
    return re.sub(r"(?i)(token|password|key)=\\S+", r"\\1=<redacted>", line)

errors = [redact(l) for l in open("checkout.log") if " ERROR " in l][-300:]
prompt = (
    "You are an SRE. From these logs, list the top 3 distinct errors, "
    "when each started, and the most likely root cause. Say if unsure.\\n\\n"
    + "\\n".join(errors)
)
summary = llm.complete(prompt)        # any LLM client
post_to_incident_channel(summary)     # a draft for humans, not a verdict` },
        { type: 'p', text: '**Reviewing AI-generated infra safely.** AI-written infrastructure looks confident and plausible even when it is wrong: an overly broad IAM policy (`"Action": "*"`), a security group open to `0.0.0.0/0`, a deprecated argument, or a resource that silently forces replacement (destroying a database). The fix is to treat it exactly like a junior engineer’s PR: run it through the same automated gates, read the **plan**, not just the code, and never let an assistant apply to production with your credentials unattended.' },
        {
          type: 'iso',
          scene: {
            title: 'AI writes the Terraform; the pipeline and a human decide',
            caption: 'The assistant is fast; the guardrails are what make it safe.',
            nodes: [
              { id: 'ai', kind: 'agent', x: 0, y: 2.4, label: 'AI assistant', color: 'purple', desc: 'Drafts a Terraform change from a prompt like “add an S3 bucket for invoices with lifecycle rules”.' },
              { id: 'pr', kind: 'code', x: 2.6, y: 2.4, label: 'Pull request', desc: 'The change lands as a normal PR. The assistant never gets production credentials.' },
              { id: 'plan', kind: 'pipeline', x: 5.2, y: 0.6, label: 'terraform plan', desc: 'Shows exactly what will be created, changed or destroyed. “1 to destroy” on a database is a red flag.' },
              { id: 'pol', kind: 'firewall', x: 5.2, y: 4.2, label: 'Policy checks', sub: 'Checkov · OPA', desc: 'Static checks: no public buckets, no wildcard IAM, encryption on, required tags present.' },
              { id: 'rev', kind: 'user', x: 8, y: 2.4, label: 'Reviewer', desc: 'A human who understands the system reads the plan and the policy results before approving.' },
              { id: 'cloud', kind: 'cloud', x: 9, y: 5.8, label: 'AWS', appear: 4, desc: 'Applied by the CD pipeline’s scoped role, only after approval.' },
            ],
            edges: [{ from: 'ai', to: 'pr' }, { from: 'pr', to: 'plan' }, { from: 'pr', to: 'pol' }, { from: 'plan', to: 'rev' }, { from: 'pol', to: 'rev' }, { from: 'rev', to: 'cloud', dashed: true }],
            steps: [
              { title: 'Draft', text: 'The assistant writes the bucket, policy and lifecycle rules in seconds and opens a PR.', focus: ['ai', 'pr'], flows: [{ from: 'ai', to: 'pr', label: 'main.tf' }] },
              { title: 'Policy gate', text: 'Checkov flags that the bucket policy allows `s3:*` to `*`. The AI produced a working but dangerous default.', focus: ['pr', 'pol'], flows: [{ from: 'pr', to: 'pol' }], badges: [{ node: 'pol', text: 'wildcard IAM ✗', tone: 'bad' }] },
              { title: 'Read the plan', text: 'The plan also shows an existing bucket will be **replaced** because a name changed. That would delete data.', focus: ['pr', 'plan'], flows: [{ from: 'pr', to: 'plan' }], badges: [{ node: 'plan', text: '1 to destroy', tone: 'bad' }] },
              { title: 'Fix and re-run', text: 'The reviewer asks the assistant to scope the policy and add a `moved` block. Checks pass, plan shows only additions.', focus: ['rev', 'ai', 'pol', 'plan'], flows: [{ from: 'rev', to: 'ai', label: 'fix it' }, { from: 'ai', to: 'pr', label: 'v2' }], badges: [{ node: 'pol', text: 'pass', tone: 'good' }, { node: 'plan', text: '+3 0 ~ 0 −', tone: 'good' }] },
              { title: 'Apply through CD', text: 'After human approval, the pipeline applies with its own least-privilege role.', focus: ['rev', 'cloud'], flows: [{ from: 'rev', to: 'cloud', label: 'approve → apply', color: 'green' }] },
            ],
          },
        },
        { type: 'callout', tone: 'warn', text: 'Never paste secrets, customer data or private keys into an assistant, and check your company’s rules on which AI tools may see which code. Assume anything you paste may be logged.' },
      ],
    },
    {
      title: 'AIOps',
      subtopics: ['Anomaly detection', 'Alert correlation & noise reduction', 'Automated remediation'],
      blocks: [
        { type: 'p', text: '**AIOps** means applying statistics and machine learning to operations data (metrics, logs, traces, events, alerts) to find problems faster and with less noise. It is built into tools like Datadog Watchdog, Dynatrace Davis, New Relic AI, BigPanda and PagerDuty AIOps.' },
        { type: 'p', text: '**Anomaly detection** replaces fixed thresholds (“alert if latency > 500 ms”) with learned baselines: the system learns what normal looks like for this metric at this hour on this weekday, including seasonality, and alerts when the value moves far outside the expected band. This catches problems that static thresholds miss (traffic dropping to zero at 2 p.m.) and avoids false alarms for expected peaks (Monday 9 a.m.).' },
        { type: 'code', lang: 'python', title: 'the core idea of anomaly detection', code: `
import statistics as st

def is_anomaly(history: list[float], value: float, k: float = 3.0) -> bool:
    """history = the same metric at the same hour on previous weeks."""
    mean, sd = st.mean(history), st.pstdev(history) or 1e-9
    z = (value - mean) / sd          # how many standard deviations away?
    return abs(z) > k

latency_mon_10am = [120, 118, 131, 125, 122]   # ms, last 5 Mondays
print(is_anomaly(latency_mon_10am, 128))  # False: normal Monday
print(is_anomaly(latency_mon_10am, 410))  # True: page someone` },
        { type: 'p', text: '**Alert correlation & noise reduction.** One root cause usually fires dozens of alerts: the database slows down, so the API times out, so the queue backs up, so pods restart. Correlation groups alerts that happen close in time *and* are related in the service topology into **one incident**, deduplicates repeats, and suppresses known-noisy alerts. On-call gets one page with context instead of 200.' },
        { type: 'p', text: '**Automated remediation** runs a known fix automatically when a well-understood problem is detected: restart a stuck pod, scale out a queue consumer, clear a full disk of old logs, fail over a database, roll back a deploy whose error rate spiked. Start with fixes that are safe to repeat, rate-limit them, log every action, and keep a human in the loop for anything destructive.' },
        {
          type: 'iso',
          scene: {
            title: 'AIOps: from an alert storm to one incident and an auto-fix',
            caption: 'Detect, correlate, explain, act.',
            zones: [{ id: 'src', x: -0.8, y: -0.6, w: 1.8, d: 8.2, label: 'alert sources', color: 'red' }],
            nodes: [
              { id: 'a1', kind: 'monitor', x: 0, y: 0.2, label: 'DB latency', desc: 'Database p99 query time.' },
              { id: 'a2', kind: 'monitor', x: 0, y: 2.6, label: 'API 5xx', desc: 'Error rate of the checkout API.' },
              { id: 'a3', kind: 'monitor', x: 0, y: 5, label: 'Queue lag', desc: 'Kafka consumer lag of the order processor.' },
              { id: 'a4', kind: 'monitor', x: 0, y: 7.2, label: 'Pod restarts', desc: 'Liveness probe failures causing restarts.' },
              { id: 'eng', kind: 'agent', x: 3.4, y: 3.6, label: 'AIOps engine', color: 'purple', desc: 'Learns baselines, groups related alerts by time and topology, and ranks the likely root cause.' },
              { id: 'topo', kind: 'doc', x: 3.4, y: 0.4, label: 'Service map', desc: 'Dependency graph from traces/service catalog: checkout → orders → Postgres.' },
              { id: 'inc', kind: 'doc', x: 6.6, y: 2.2, label: 'Incident #812', sub: 'root: Postgres', desc: 'One incident containing all related alerts, a probable cause, recent changes and suggested runbook.' },
              { id: 'oc', kind: 'user', x: 9.2, y: 2.2, label: 'On-call', desc: 'Gets one page with context instead of a flood.' },
              { id: 'fix', kind: 'tool', x: 6.6, y: 5.6, label: 'Runbook bot', sub: 'auto-remediate', desc: 'Executes an approved runbook: here, kill idle-in-transaction sessions and recycle the connection pool.' },
            ],
            edges: [
              { from: 'a1', to: 'eng' }, { from: 'a2', to: 'eng' }, { from: 'a3', to: 'eng' }, { from: 'a4', to: 'eng' },
              { from: 'topo', to: 'eng', dashed: true }, { from: 'eng', to: 'inc' }, { from: 'inc', to: 'oc' }, { from: 'eng', to: 'fix' },
            ],
            steps: [
              { title: 'Alert storm', text: 'A database problem triggers 214 alerts across four systems in three minutes.', focus: ['a1', 'a2', 'a3', 'a4', 'eng'], flows: [{ from: 'a1', to: 'eng', label: 'x12' }, { from: 'a2', to: 'eng', label: 'x90' }, { from: 'a3', to: 'eng', label: 'x40' }, { from: 'a4', to: 'eng', label: 'x72' }], badges: [{ node: 'eng', text: '214 alerts', tone: 'bad' }] },
              { title: 'Anomaly detection', text: 'DB latency is 6 standard deviations above its normal Tuesday 10 a.m. baseline, and it started first.', focus: ['a1', 'eng'], badges: [{ node: 'a1', text: '6σ · first', tone: 'warn' }] },
              { title: 'Correlate with topology', text: 'The service map shows the API and queue depend on that database, and the alerts started within 90 seconds. They are one problem.', focus: ['topo', 'eng'], flows: [{ from: 'topo', to: 'eng', label: 'depends on' }] },
              { title: 'One incident', text: 'The engine opens a single incident with the probable root cause, related alerts attached, and the deploy that happened 5 minutes earlier.', focus: ['eng', 'inc'], flows: [{ from: 'eng', to: 'inc', label: '214 → 1' }], badges: [{ node: 'inc', text: '1 incident', tone: 'good' }] },
              { title: 'Known fix, applied', text: 'This pattern (idle-in-transaction connections exhausting the pool) has an approved runbook, so the bot runs it automatically and records what it did.', focus: ['eng', 'fix'], flows: [{ from: 'eng', to: 'fix', label: 'runbook #17' }], badges: [{ node: 'fix', text: 'pool recycled', tone: 'good' }] },
              { title: 'Human informed', text: 'On-call gets one page: what happened, what was done, and a link to verify. They decide whether to roll back the suspicious deploy.', focus: ['inc', 'oc'], flows: [{ from: 'inc', to: 'oc', label: 'page + context' }], badges: [{ node: 'a1', text: 'normal', tone: 'good' }] },
            ],
          },
        },
        { type: 'callout', tone: 'key', text: 'AIOps is only as good as the data it gets: consistent service tags, a service catalog and traces make correlation work. Without them, it is just another noisy tool.' },
      ],
    },
    {
      title: 'MLOps',
      subtopics: ['ML lifecycle', 'MLflow', 'Kubeflow', 'Feature stores', 'Model registry & versioning'],
      blocks: [
        { type: 'p', text: 'A machine-learning model is code **plus data plus trained weights**, and its quality decays as the world changes. **MLOps** is DevOps for that: reproducible training, versioned models, automated deployment, and monitoring that catches when predictions get worse.' },
        { type: 'p', text: '**The ML lifecycle**: collect and prepare data → engineer features → train and evaluate many experiments → register the best model → deploy it behind an API or in a batch job → monitor its inputs and outputs for **drift** (the live data no longer looks like the training data) → retrain. Unlike normal software, a model can “break” without any code change, just because users behave differently.' },
        {
          type: 'iso',
          scene: {
            title: 'The ML lifecycle: train → registry → serve → monitor drift',
            caption: 'A loop, not a line: drift sends you back to training.',
            nodes: [
              { id: 'data', kind: 'bucket', x: 0, y: 0.6, label: 'Training data', sub: 'versioned', desc: 'Historical labelled data, versioned (e.g. by snapshot date or DVC) so training can be reproduced.' },
              { id: 'fs', kind: 'db', x: 0, y: 3.6, label: 'Feature store', sub: 'Feast', color: 'teal', desc: 'Stores feature definitions and values once, serving the same features to training (offline) and to the live model (online).' },
              { id: 'train', kind: 'gpu', x: 2.8, y: 2, label: 'Training job', sub: 'Kubeflow pipeline', color: 'purple', desc: 'A pipeline step running on GPU nodes: load data, train, evaluate on a held-out set.' },
              { id: 'mlf', kind: 'monitor', x: 2.8, y: 5.2, label: 'MLflow', sub: 'experiments', desc: 'Records each run’s parameters, metrics, code version and model artifact so you can compare and reproduce.' },
              { id: 'reg', kind: 'doc', x: 5.6, y: 2, label: 'Model registry', sub: 'fraud v7', color: 'indigo', desc: 'The catalog of model versions with stages/aliases (staging, production) and lineage back to the run and data.' },
              { id: 'srv', kind: 'server', x: 8.4, y: 2, label: 'KServe', sub: 'fraud-model', color: 'green', desc: 'Serves the production version as an HTTP endpoint with autoscaling and canary rollouts.' },
              { id: 'drift', kind: 'monitor', x: 6.4, y: 5.4, label: 'Drift monitor', sub: 'Evidently', color: 'orange', desc: 'Compares live input/prediction distributions with training data and tracks accuracy once labels arrive.' },
            ],
            edges: [
              { from: 'data', to: 'train' }, { from: 'fs', to: 'train' }, { from: 'train', to: 'mlf' }, { from: 'train', to: 'reg' }, { from: 'reg', to: 'srv' }, { from: 'fs', to: 'srv', dashed: true }, { from: 'srv', to: 'drift' }, { from: 'drift', to: 'train', dashed: true },
            ],
            steps: [
              { title: 'Train on data + features', text: 'A Kubeflow pipeline pulls a versioned dataset and features from the feature store and trains several candidate models on GPUs.', focus: ['data', 'fs', 'train'], flows: [{ from: 'data', to: 'train', label: 'snapshot 2026-03' }, { from: 'fs', to: 'train', label: 'features' }] },
              { title: 'Track experiments', text: 'Every run logs parameters, metrics (AUC, precision) and the model file to MLflow, so you can compare runs and reproduce the winner.', focus: ['train', 'mlf'], flows: [{ from: 'train', to: 'mlf', label: 'params, AUC' }], badges: [{ node: 'mlf', text: 'best AUC 0.94', tone: 'good' }] },
              { title: 'Register a version', text: 'The best run is registered as `fraud v7` with a link to its run, code commit and data snapshot. It gets the `staging` alias for testing.', focus: ['train', 'reg'], flows: [{ from: 'train', to: 'reg', label: 'register v7' }], badges: [{ node: 'reg', text: 'v7 → staging', tone: 'info' }] },
              { title: 'Promote and serve', text: 'After checks pass, the `production` alias moves to v7. KServe loads it and serves predictions, fetching live features from the online store.', focus: ['reg', 'srv', 'fs'], flows: [{ from: 'reg', to: 'srv', label: 'v7 = prod' }, { from: 'fs', to: 'srv', label: 'online features' }], badges: [{ node: 'srv', text: 'v7 live', tone: 'good' }] },
              { title: 'Drift appears', text: 'Months later, shopping behaviour changes. Input distributions shift and accuracy drops, with no code change at all.', focus: ['srv', 'drift'], flows: [{ from: 'srv', to: 'drift', label: 'inputs + preds' }], badges: [{ node: 'drift', text: 'drift: PSI 0.31', tone: 'bad' }] },
              { title: 'Retrain the loop', text: 'The drift alert triggers the pipeline on fresh data. v8 goes through the same registry and canary path; if it is worse, move the alias back to v7.', focus: ['drift', 'train', 'reg'], flows: [{ from: 'drift', to: 'train', label: 'retrain', color: 'orange' }, { from: 'train', to: 'reg', label: 'v8' }] },
            ],
          },
        },
        { type: 'p', text: '**MLflow** is the most common open-source MLOps tool. It has *tracking* (log params, metrics and artifacts for each run), a *model registry*, a standard model packaging format, and simple serving. Data scientists add a few lines to their training script; operators run the tracking server with a database and an artifact bucket.' },
        { type: 'code', lang: 'python', title: 'MLflow: track a run and register the model', code: `
import mlflow
from sklearn.ensemble import RandomForestClassifier

with mlflow.start_run():
    mlflow.log_param("n_estimators", 200)
    model = RandomForestClassifier(n_estimators=200).fit(X_train, y_train)
    mlflow.log_metric("auc", auc(model, X_test, y_test))
    mlflow.sklearn.log_model(model, "model", registered_model_name="fraud")  # -> new version

# later, promote by moving an alias (no redeploy of code needed)
mlflow.MlflowClient().set_registered_model_alias("fraud", "production", version=7)` },
        { type: 'p', text: '**Kubeflow** is a Kubernetes-native ML platform. Its best-known pieces are **Kubeflow Pipelines** (each step is a container, the whole thing a DAG you can rerun and schedule), notebooks for data scientists, **Katib** for hyperparameter tuning, training operators for distributed jobs (PyTorchJob), and KServe for serving. It is powerful but heavy; many teams use only Pipelines or KServe.' },
        { type: 'p', text: '**Feature stores** (Feast, Tecton, Databricks/SageMaker feature stores) solve **training/serving skew**: the classic bug where a feature like “orders in the last 7 days” is computed one way in the training SQL and another way in the live service, so the model sees different numbers in production. The feature store defines each feature once, writes historical values to an *offline* store (warehouse) for training with point-in-time correctness, and the latest values to an *online* store (Redis, DynamoDB) for millisecond lookups.' },
        { type: 'p', text: '**Model registry & versioning.** Every deployed model must be traceable: which version is live, which data and code produced it, who approved it, and what to roll back to. A registry (MLflow, SageMaker, Vertex AI) stores versions with metadata and **aliases/stages**; serving loads `models:/fraud@production`, so promotion and rollback are just moving a pointer, just like a Git tag or container image tag.' },
        { type: 'callout', tone: 'analogy', text: 'The model registry is to models what a container registry is to images: immutable versions, human-friendly tags, and deploy-by-reference.' },
      ],
    },
    {
      title: 'LLM infrastructure',
      subtopics: ['GPU scheduling on K8s', 'Model serving (vLLM, KServe, Triton)', 'Vector databases', 'LLM gateways, cost & rate limits', 'Evaluation & monitoring of LLM apps'],
      blocks: [
        { type: 'p', text: '**GPU scheduling on K8s.** GPUs are not shared like CPU by default. The NVIDIA **device plugin** (installed with the GPU Operator) advertises `nvidia.com/gpu` as a resource on each GPU node, and a pod requests whole GPUs. GPU nodes get a **taint** so ordinary pods don’t land on them, and GPU pods carry a matching toleration. For small models you can share one GPU with **MIG** (hardware partitions on A100/H100) or time-slicing. Because GPUs are scarce and pricey, teams add queueing (Kueue) and scale node pools to zero when idle.' },
        { type: 'code', lang: 'yaml', title: 'a vLLM pod that needs one GPU', code: `
apiVersion: apps/v1
kind: Deployment
metadata: { name: llama-8b }
spec:
  replicas: 1
  template:
    spec:
      tolerations: [{ key: nvidia.com/gpu, operator: Exists, effect: NoSchedule }]
      containers:
      - name: vllm
        image: vllm/vllm-openai:v0.8.5
        args: ["--model", "meta-llama/Llama-3.1-8B-Instruct", "--max-model-len", "8192"]
        resources: { limits: { nvidia.com/gpu: 1 } }   # scheduler finds a node with a free GPU
        ports: [{ containerPort: 8000 }]                # OpenAI-compatible API` },
        { type: 'p', text: '**Model serving (vLLM, KServe, Triton).** Serving an LLM efficiently is hard because generation is token by token and GPU memory is the bottleneck. **vLLM** is the popular open-source LLM server: **PagedAttention** manages the attention cache (KV cache) in pages like OS virtual memory, and **continuous batching** adds new requests to the running batch every step, giving many times the throughput of naive serving. It exposes an OpenAI-compatible API. **KServe** is the Kubernetes layer above servers: an `InferenceService` resource with autoscaling (including to zero), canary rollouts and standard protocols, which can run vLLM, Triton or others underneath. **NVIDIA Triton** is a general inference server for many frameworks (PyTorch, TensorRT, ONNX), strong for classic models and multi-model GPU sharing.' },
        {
          type: 'iso',
          scene: {
            title: 'vLLM on GPU nodes, autoscaling on demand',
            caption: 'Scale on queue depth and latency, not CPU: the GPU is the real bottleneck.',
            zones: [{ id: 'gpu', x: 4.6, y: -0.4, w: 2.2, d: 6.2, label: 'GPU node pool', color: 'green' }],
            nodes: [
              { id: 'app', kind: 'browser', x: 0, y: 2.4, label: 'Chat app', desc: 'Your product calling the model through the internal gateway with a team API key.' },
              { id: 'gw', kind: 'gateway', x: 2.6, y: 2.4, label: 'LLM gateway', sub: 'LiteLLM', color: 'teal', desc: 'Single entry point for all model calls: auth, per-team budgets and rate limits, routing, fallbacks, logging of tokens and cost.' },
              { id: 'v1', kind: 'llm', x: 5.6, y: 0.8, label: 'vLLM pod 1', sub: '1× H100', color: 'green', desc: 'Serves the open model with continuous batching. Exposes metrics like running/waiting requests and time to first token.' },
              { id: 'v2', kind: 'llm', x: 6, y: 4.6, label: 'vLLM pod 2', sub: 'new GPU node', color: 'green', appear: 3, desc: 'Added by the autoscaler. Needs a new GPU node and ~1–3 minutes to pull and load weights.' },
              { id: 'prom', kind: 'monitor', x: 8.6, y: 0.8, label: 'Prometheus', sub: 'tokens/s · TTFT', desc: 'Scrapes vLLM metrics: `num_requests_waiting`, time to first token, tokens per second, GPU cache usage.' },
              { id: 'keda', kind: 'k8s', x: 8.6, y: 4, label: 'KEDA', sub: '+ node autoscaler', desc: 'Scales the vLLM Deployment on queue depth; the cluster autoscaler/Karpenter adds GPU nodes for pending pods.' },
              { id: 'ext', kind: 'cloud', x: 2.4, y: 5.6, label: 'Hosted API', sub: 'fallback', appear: 5, desc: 'A hosted model provider used as an overflow or fallback route by the gateway.' },
            ],
            edges: [
              { from: 'app', to: 'gw' }, { from: 'gw', to: 'v1' }, { from: 'gw', to: 'v2' }, { from: 'v1', to: 'prom', dashed: true }, { from: 'prom', to: 'keda', dashed: true }, { from: 'keda', to: 'v2' }, { from: 'gw', to: 'ext', dashed: true },
            ],
            steps: [
              { title: 'Through the gateway', text: 'The app sends a chat request. The gateway checks the team’s key, budget and rate limit, then routes to the self-hosted model.', focus: ['app', 'gw', 'v1'], flows: [{ from: 'app', to: 'gw', label: 'POST /chat' }, { from: 'gw', to: 'v1', label: 'route' }], badges: [{ node: 'gw', text: 'budget 41% used', tone: 'info' }] },
              { title: 'Continuous batching', text: 'vLLM batches dozens of conversations on one GPU, adding new ones between token steps. Metrics flow to Prometheus.', focus: ['v1', 'prom'], flows: [{ from: 'v1', to: 'prom', label: 'metrics' }], badges: [{ node: 'v1', text: '32 running', tone: 'good' }] },
              { title: 'Demand spikes', text: 'A launch triples traffic. Requests start waiting and time to first token climbs from 300 ms to 3 s.', focus: ['app', 'gw', 'v1', 'prom'], flows: [{ from: 'app', to: 'gw', label: 'x3' }, { from: 'gw', to: 'v1' }], badges: [{ node: 'v1', text: '40 waiting', tone: 'bad' }, { node: 'prom', text: 'TTFT p95 3 s', tone: 'warn' }] },
              { title: 'Scale out', text: 'KEDA sees `num_requests_waiting` above target and adds a replica. The pod is pending until a new GPU node joins, then loads the weights.', focus: ['prom', 'keda', 'v2'], flows: [{ from: 'prom', to: 'keda', label: 'waiting > 10' }, { from: 'keda', to: 'v2', label: 'replicas 2' }], badges: [{ node: 'v2', text: 'loading weights', tone: 'warn' }] },
              { title: 'Load balanced', text: 'The gateway spreads traffic across both replicas; latency is back under target. At night the extra replica and node scale back down.', focus: ['gw', 'v1', 'v2'], flows: [{ from: 'gw', to: 'v1' }, { from: 'gw', to: 'v2' }], badges: [{ node: 'prom', text: 'TTFT p95 400 ms', tone: 'good' }] },
              { title: 'Budget and fallback', text: 'One team blows its daily token budget and gets `429`. When GPUs are saturated, the gateway can overflow to a hosted API, with the cost logged per team.', focus: ['gw', 'ext', 'app'], flows: [{ from: 'gw', to: 'app', label: '429 budget', color: 'red' }, { from: 'gw', to: 'ext', label: 'overflow' }] },
            ],
          },
        },
        { type: 'p', text: '**Vector databases** store **embeddings** (lists of numbers that capture the meaning of a text or image) and answer “what are the nearest vectors to this one?” fast, using approximate indexes like HNSW. They power RAG (retrieval-augmented generation): find the most relevant document chunks for a question and paste them into the prompt. Options: pgvector (an extension to Postgres you already run), Qdrant, Weaviate, Milvus, Pinecone (managed). Operators care about memory (indexes live in RAM), re-indexing time, backups, and keeping embeddings in sync when source documents change.' },
        { type: 'code', lang: 'sql', title: 'pgvector: semantic search inside Postgres', code: `
CREATE EXTENSION vector;
CREATE TABLE chunks (id bigserial, body text, embedding vector(1024));
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);  -- approximate NN index

-- 5 chunks most similar to the question's embedding
SELECT body FROM chunks ORDER BY embedding <=> $1 LIMIT 5;` },
        { type: 'p', text: '**LLM gateways, cost & rate limits.** When many teams call many models (self-hosted and hosted), put an **LLM gateway** (LiteLLM, Portkey, Kong AI Gateway, Envoy AI Gateway, cloud equivalents) in front. It gives one API and one set of keys, enforces **per-team budgets and token-per-minute limits**, routes to the cheapest model that is good enough, retries and falls back between providers, caches repeated prompts, and logs tokens and cost per request for showback. LLM cost scales with **tokens**, so long prompts and big context windows are the main cost driver.' },
        { type: 'code', lang: 'yaml', title: 'LiteLLM: one gateway, two backends, budgets', code: `
model_list:
- model_name: chat-default
  litellm_params: { model: openai/llama-8b, api_base: http://llama-8b.ai.svc:8000/v1 }  # self-hosted vLLM
- model_name: chat-default
  litellm_params: { model: anthropic/claude-sonnet-4-5 }                                 # fallback
router_settings: { routing_strategy: least-busy, num_retries: 2 }
general_settings: { max_budget: 2000, budget_duration: 30d }   # per key/team budgets via API` },
        { type: 'p', text: '**Evaluation & monitoring of LLM apps.** LLM output is non-deterministic and “correct” is fuzzy, so normal unit tests aren’t enough. **Offline evaluation** runs a fixed set of test questions on every prompt or model change and scores the answers (exact checks, similarity, or an LLM-as-judge with a rubric), just like a regression test suite in CI. **Online monitoring** tracks latency (time to first token, tokens/s), error rate, tokens and cost per request, plus quality signals: user thumbs up/down, hallucination or safety flags, and retrieval hit rates. Tools: Langfuse, Arize Phoenix, OpenTelemetry GenAI conventions, promptfoo.' },
        { type: 'code', lang: 'python', title: 'a tiny LLM eval that can run in CI', code: `
CASES = [
    {"q": "What is our refund window?", "must_include": "30 days"},
    {"q": "Can I get a refund after 90 days?", "must_include": "no"},
]

def run_evals(answer_fn) -> float:
    passed = sum(c["must_include"].lower() in answer_fn(c["q"]).lower() for c in CASES)
    return passed / len(CASES)

score = run_evals(my_rag_app.answer)
assert score >= 0.9, f"eval score dropped to {score:.0%}"   # block the deploy` },
        { type: 'callout', tone: 'sde', text: 'Treat prompts and model versions like code: version them, run evals in CI on every change, and roll out new models behind a flag or canary while watching quality and cost per request.' },
      ],
    },
  ],
  sde: [
    'Use AI assistants to draft Terraform, CI workflows, Helm values and scripts, then review the **plan** and policy results yourself before approving; never give an assistant unattended prod credentials.',
    'Feed an LLM a redacted, filtered slice of logs during debugging to get a first hypothesis and a draft incident timeline, then verify against metrics and traces.',
    'Tag services consistently and keep the service catalog current, so AIOps correlation and alert grouping actually point at your service correctly.',
    'When shipping an ML model, register it with lineage (data, code, metrics) and deploy by alias, so rollback is moving a pointer rather than an emergency rebuild.',
    'Call LLMs through the company gateway with your team’s key; log tokens and cost per request, and set timeouts and fallbacks like any other dependency.',
    'Add an eval set and run it in CI for every prompt, retrieval or model change; track time to first token, tokens per request and cost per user action in dashboards.',
    'For self-hosted models, request GPUs explicitly, scale on queue depth/latency rather than CPU, and plan for minutes-long cold starts when pods need a new GPU node.',
  ],
  project: 'Deploy an open-source model with vLLM on K8s with autoscaling and token/latency dashboards.',
  tools: 'MLflow, Kubeflow, vLLM, KServe',
};

export default chapter;
