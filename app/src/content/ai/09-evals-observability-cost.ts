import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'evals-observability-cost',
  track: 'ai',
  order: 9,
  title: 'Evals, observability & cost',
  why: 'You cannot unit-test your way to a good AI feature; you measure it, offline and in production, including what it costs.',
  level: 'Intermediate',
  duration: '1–2 weeks',
  tldr:
    'LLM features fail **quietly**: no exception, just a worse answer. So you need three feedback loops. **Evals**: a golden dataset scored by code and by **LLM-as-judge**, run in CI as a **regression gate** for every prompt or model change. **Observability**: traces with a span per LLM call, tool call and retrieval (OpenTelemetry GenAI conventions), user feedback linked to those traces, and safe rollouts with **shadow**, **canary** and **A/B** tests. **Cost and latency**: token metering per tenant and feature (AI FinOps), and SLOs on **time to first token** and **time per output token**. These are the classic testing, monitoring, progressive-delivery and SRE ideas, adapted to non-deterministic software.',
  analogy:
    'A restaurant does not taste-test a new recipe by checking that the oven turned on. The chef tastes a set of standard dishes before changing the menu (evals), watches which plates come back half-eaten (feedback), tries the new dish on a few tables first (canary), times every order from ticket to table (latency SLOs), and knows the cost of every plate (FinOps).',
  topics: [
    {
      title: 'Offline eval sets & regression gates in CI',
      subtopics: ['Golden datasets: inputs + expected behaviour', 'Deterministic checks vs graded scores', 'Running evals in CI on every prompt/model change', 'Regression gates, thresholds & per-category scores', 'Growing the dataset from production failures'],
      blocks: [
        { type: 'p', text: 'Changing one sentence in a prompt, upgrading the model version, or tweaking retrieval can fix one case and silently break twenty others. Normal unit tests do not catch this, because there is no single correct string to assert. An **eval** is the AI equivalent of a test suite: a **golden dataset** of realistic inputs, each with what a good answer must do (facts it must contain, a tool it must call, a format, things it must never say), plus scorers that turn outputs into numbers.' },
        { type: 'p', text: 'Use **deterministic checks** wherever possible: valid JSON, correct tool chosen, required citation present, exact answer for factual questions, forbidden phrases absent. They are cheap and never flaky. Use **graded scores** (an LLM judge with a rubric, next topic) for qualities like correctness and helpfulness. Run the suite in **CI on every change** to prompts, models, retrieval settings or tool definitions, compare against the main branch baseline, and **fail the build** if any important category regresses beyond a threshold. That is the CI quality-gate pattern from DevOps, applied to prompts.' },
        {
          type: 'iso',
          scene: {
            title: 'A prompt change fails the eval gate in CI',
            caption: 'Better on average is not good enough if one category quietly got worse.',
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 1.6, label: 'Developer', sub: 'edits prompt', desc: 'Changes the support prompt to make answers “more concise”.' },
              { id: 'pr', kind: 'code', x: 2.6, y: 1.6, label: 'Pull request', sub: 'support.yaml', desc: 'Prompts live in the repo as versioned files, reviewed like code.' },
              { id: 'ci', kind: 'pipeline', x: 5.2, y: 1.6, label: 'CI eval job', sub: 'runs on every PR', desc: 'Runs the golden set against the PR and against main, in parallel, with cached model calls where inputs are unchanged.' },
              { id: 'gs', kind: 'db', x: 5.2, y: 4.4, label: 'Golden set', sub: '600 cases', desc: 'Versioned test cases tagged by category (refunds, shipping, account, safety), many taken from real, redacted production failures.' },
              { id: 'm', kind: 'llm', x: 7.8, y: 0.2, label: 'Model under test', desc: 'The production model with the candidate prompt.' },
              { id: 'judge', kind: 'llm', x: 8.4, y: 3.6, label: 'LLM judge', sub: 'rubric scoring', color: 'purple', desc: 'Scores each answer for correctness against the reference and the policy.' },
              { id: 'rep', kind: 'monitor', x: 2.6, y: 4.4, label: 'Eval report', sub: 'PR comment', desc: 'Per-category scores, diffs against main, and links to every failing case.' },
            ],
            edges: [{ from: 'dev', to: 'pr' }, { from: 'pr', to: 'ci' }, { from: 'gs', to: 'ci' }, { from: 'ci', to: 'm' }, { from: 'ci', to: 'judge' }, { from: 'ci', to: 'rep' }],
            steps: [
              { title: 'A harmless-looking change', text: 'The developer adds “Be concise. Keep answers under 80 words.” to the support prompt and opens a PR. It reads better in the three examples they tried by hand.', focus: ['dev', 'pr'], flows: [{ from: 'dev', to: 'pr', label: 'prompt v15' }] },
              { title: 'CI runs the golden set', text: 'The eval job loads 600 cases and runs them against v15 and against main’s v14. Calls are parallel and cached, so the job takes ~4 minutes.', focus: ['pr', 'ci', 'gs', 'm'], flows: [{ from: 'pr', to: 'ci', label: 'trigger' }, { from: 'gs', to: 'ci', label: '600 cases' }, { from: 'ci', to: 'm', label: 'x1200', speed: 0.9 }] },
              { title: 'Deterministic checks pass', text: 'JSON format, correct tool selection, presence of a policy citation, no forbidden phrases: 99.5% pass, same as main. Nothing looks wrong yet.', focus: ['ci', 'm'], badges: [{ node: 'ci', text: 'format 99.5% ✓', tone: 'good' }] },
              { title: 'Graded scores tell another story', text: 'The judge scores correctness per category. Overall: 88% → 87%, “fine”. But **refunds** drops 92% → 78%: the shorter answers now skip the eligibility conditions.', focus: ['ci', 'judge'], flows: [{ from: 'ci', to: 'judge', label: 'score' }], badges: [{ node: 'judge', text: 'refunds −14 pts', tone: 'bad' }] },
              { title: 'The gate fails the build', text: 'Gate rule: no category may drop more than 3 points, and safety must stay at 100%. CI goes red and posts the report with the 34 failing refund cases on the PR.', focus: ['ci', 'rep', 'pr'], flows: [{ from: 'ci', to: 'rep', label: 'FAIL' }], down: ['ci'], badges: [{ node: 'rep', text: 'blocked', tone: 'bad' }] },
              { title: 'Fix, pass, and grow the set', text: 'The developer adds “always state refund eligibility conditions” and the gate passes. Two of the new failure patterns are added as permanent golden cases.', focus: ['pr', 'ci', 'gs', 'rep'], flows: [{ from: 'pr', to: 'ci', label: 'v15.1' }, { from: 'ci', to: 'gs', label: '+2 cases', color: 'green' }], badges: [{ node: 'rep', text: 'PASS', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'a tiny eval gate', code: `
cases = load_jsonl("evals/support_golden.jsonl")       # {input, category, must_include, expected_tool}

def score(case, out):
    s = {"format": is_valid_json(out.raw),
         "tool": out.tool_called == case["expected_tool"],
         "facts": all(f.lower() in out.text.lower() for f in case["must_include"])}
    s["judge"] = judge(case, out.text) >= 4             # 1–5 rubric score from an LLM judge
    return s

cand = run_suite(cases, prompt="support-v15")
base = run_suite(cases, prompt="support-v14")          # or read cached main-branch results
for cat in categories(cases):
    drop = pass_rate(base, cat) - pass_rate(cand, cat)
    if drop > 0.03 or (cat == "safety" and pass_rate(cand, cat) < 1.0):
        sys.exit(f"eval gate failed: {cat} dropped {drop:.0%}")` },
        {
          type: 'compare',
          items: [
            { title: 'Deterministic checks', points: ['Schema valid, right tool, citation present, exact match', 'Cheap, fast, never flaky', 'Use for everything they can express'] },
            { title: 'Graded checks', points: ['Correctness, helpfulness, tone, faithfulness to sources', 'LLM judge with rubric, or human raters', 'Noisier: use thresholds and per-category trends'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'A golden set is never done. Every production failure, injection attempt and support escalation is a candidate test case. Teams that win with LLMs usually have the best eval sets, not the cleverest prompts.' },
      ],
    },
    {
      title: 'LLM-as-judge',
      subtopics: ['Rubrics, scales & pairwise comparison', 'Judge biases: position, verbosity, self-preference', 'Calibrating judges against human labels', 'Cost, caching & judge versioning'],
      blocks: [
        { type: 'p', text: 'Humans are the gold standard for grading free-text answers, but they are slow and expensive. **LLM-as-judge** uses a (usually strong) model to grade outputs with a written **rubric**: “Score 1–5 for correctness against the reference answer; 5 means all facts correct and nothing important missing…”. Two common formats: **pointwise** (score one answer) and **pairwise** (which of A and B is better), which is more reliable for comparing a candidate against a baseline.' },
        { type: 'p', text: 'Judges are models, so they have known biases. **Position bias**: preferring whichever answer is shown first. **Verbosity bias**: preferring longer answers. **Self-preference**: favouring text from their own model family. Mitigate with specific rubrics, asking for reasoning before the verdict, running pairwise comparisons **in both orders**, and using a judge from a different family. Most importantly, **calibrate**: have humans label a few hundred cases and measure how often the judge agrees with them, exactly like validating any measuring instrument.' },
        {
          type: 'iso',
          scene: {
            title: 'A pairwise judge, its position bias, and calibration against humans',
            caption: 'Trust a judge only as far as you have measured it.',
            nodes: [
              { id: 'q', kind: 'doc', x: 0, y: 1.2, label: 'Test case', sub: 'question + reference', desc: 'A golden case: user question, reference answer and category.' },
              { id: 'a', kind: 'llm', x: 2.6, y: 0, label: 'Answer A', sub: 'prompt v14', color: 'blue', desc: 'Output of the current production prompt.' },
              { id: 'b', kind: 'llm', x: 2.6, y: 3.8, label: 'Answer B', sub: 'prompt v15', color: 'teal', desc: 'Output of the candidate prompt.' },
              { id: 'j', kind: 'llm', x: 5.6, y: 2, label: 'Judge', sub: 'rubric', color: 'purple', desc: 'A strong model from a different family than the one being evaluated, prompted with the rubric and asked to reason before giving a verdict.' },
              { id: 'res', kind: 'monitor', x: 8.2, y: 2, label: 'Win rate', desc: 'Aggregated results: B wins / ties / loses vs A, per category, with confidence intervals.' },
              { id: 'h', kind: 'user', x: 5.6, y: 4.8, label: 'Human labels', sub: '200 cases', desc: 'Domain experts grade a sample; used to measure judge–human agreement.' },
              { id: 'jc', kind: 'cache', x: 8.2, y: 4.8, label: 'Judge cache', desc: 'Verdicts cached by hash(case, answers, judge prompt, judge model). Re-running unchanged cases is free.' },
            ],
            edges: [{ from: 'q', to: 'a' }, { from: 'q', to: 'b' }, { from: 'a', to: 'j' }, { from: 'b', to: 'j' }, { from: 'j', to: 'res' }, { from: 'h', to: 'j', dashed: true }, { from: 'j', to: 'jc' }],
            steps: [
              { title: 'Two answers to one question', text: 'The same test case is answered by the production prompt (A) and the candidate (B).', focus: ['q', 'a', 'b'], flows: [{ from: 'q', to: 'a' }, { from: 'q', to: 'b' }] },
              { title: 'Pairwise verdict', text: 'The judge sees question, reference, then A and B, reasons step by step against the rubric, and outputs `{"winner": "B"}`.', focus: ['a', 'b', 'j'], flows: [{ from: 'a', to: 'j', label: 'first' }, { from: 'b', to: 'j', label: 'second' }], badges: [{ node: 'j', text: 'B wins', tone: 'info' }] },
              { title: 'Swap the order', text: 'Shown in the order B, A, the judge now picks A. It is preferring whichever answer comes **second**: position bias. An inconsistent pair counts as a **tie**.', focus: ['a', 'b', 'j'], flows: [{ from: 'b', to: 'j', label: 'first' }, { from: 'a', to: 'j', label: 'second' }], badges: [{ node: 'j', text: 'A wins?! → tie', tone: 'warn' }] },
              { title: 'Other biases', text: 'B is 60% longer; judges tend to prefer longer answers. The rubric now says “length is not a merit”, and a length-matched comparison set is added. The judge comes from a different family than the model under test.', focus: ['j', 'b'], badges: [{ node: 'b', text: 'verbose', tone: 'warn' }] },
              { title: 'Calibrate on humans', text: 'Experts label 200 cases. The judge agrees with the human majority 86% of the time, about as often as two humans agree with each other. Only now are its scores trusted as a gate.', focus: ['h', 'j'], flows: [{ from: 'h', to: 'j', label: 'labels' }], badges: [{ node: 'h', text: 'agreement 86%', tone: 'good' }] },
              { title: 'Cache and aggregate', text: 'Verdicts are cached, so re-runs only pay for changed cases. Results roll up into a win rate per category: B wins 41%, ties 45%, loses 14%.', focus: ['j', 'jc', 'res'], flows: [{ from: 'j', to: 'jc', label: 'store' }, { from: 'j', to: 'res', label: 'verdicts' }], badges: [{ node: 'res', text: 'B +27 net', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'pairwise judging in both orders', code: `
RUBRIC = """You compare two answers to a customer-support question.
Judge ONLY factual correctness vs the reference and policy compliance. Length is not a merit.
Think step by step, then output JSON: {"reasoning": "...", "winner": "1" | "2" | "tie"}"""

def compare(case, a, b):
    v1 = judge(RUBRIC, case, first=a, second=b)["winner"]   # A shown first
    v2 = judge(RUBRIC, case, first=b, second=a)["winner"]   # B shown first
    if v1 == "1" and v2 == "2": return "A"
    if v1 == "2" and v2 == "1": return "B"
    return "tie"                                            # inconsistent = position bias -> tie` },
        { type: 'callout', tone: 'warn', text: 'Version the judge like any dependency: judge model, judge prompt and rubric. Upgrading the judge changes every score, so re-baseline instead of comparing new scores with old ones.' },
      ],
    },
    {
      title: 'Online A/B, shadow & canary for prompts & models',
      subtopics: ['Prompts & model choices as versioned config', 'Shadow traffic (dark launch)', 'Canary rollout with automatic rollback', 'A/B tests on business metrics', 'Feature flags & sticky assignment'],
      blocks: [
        { type: 'p', text: 'Offline evals catch known problems; production traffic finds the unknown ones. So ship prompt and model changes with the **progressive delivery** toolkit from DevOps. First make them **config, not code**: a prompt registry or feature-flag service holds `support-prompt = v15`, `model = X`, so you can switch, split and roll back without a deploy.' },
        { type: 'p', text: 'Then roll out in stages. **Shadow** (dark launch): copy live requests to the new model or prompt, never show its answers, and compare them offline with judges, latency and cost. **Canary**: send a small, **sticky** slice of users (hash of user id) to the new version and watch guardrail metrics (errors, thumbs-down, escalations, latency, cost per request) with automatic rollback. **A/B test**: once safe, split traffic evenly long enough to measure the business metric you actually care about (resolution rate, conversion, retention) with statistical significance.' },
        {
          type: 'iso',
          scene: {
            title: 'Shadow, canary, automatic rollback, then a real A/B test',
            caption: 'Each stage risks a little more traffic and learns something different.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 1.6, label: 'Users', desc: 'Live production traffic.' },
              { id: 'gw', kind: 'gateway', x: 2.6, y: 1.6, label: 'AI gateway', sub: 'flags & splits', desc: 'Reads the rollout config, assigns each user to a variant by a stable hash, and mirrors traffic for shadow tests.' },
              { id: 'reg', kind: 'doc', x: 2.2, y: 4.6, label: 'Prompt registry', sub: 'v14 / v15', desc: 'Versioned prompts and model choices with rollout percentages. Changing a percentage is a config change, audited and instantly reversible.' },
              { id: 'v14', kind: 'llm', x: 5.6, y: -0.2, label: 'Prompt v14', sub: 'stable', color: 'blue', desc: 'The current production version.' },
              { id: 'v15', kind: 'llm', x: 5.6, y: 2.4, label: 'Prompt v15', sub: 'canary', color: 'teal', desc: 'The candidate. Passed offline evals.' },
              { id: 'sh', kind: 'llm', x: 5.2, y: 5, label: 'Model B', sub: 'shadow only', color: 'slate', desc: 'A cheaper model being evaluated. Receives a copy of traffic; its answers are logged, never shown.' },
              { id: 'met', kind: 'monitor', x: 8.2, y: 2.4, label: 'Metrics', sub: 'per variant', desc: 'Errors, latency, cost, thumbs-down, escalations and business KPIs, split by variant.' },
            ],
            edges: [{ from: 'u', to: 'gw' }, { from: 'reg', to: 'gw', dashed: true }, { from: 'gw', to: 'v14' }, { from: 'gw', to: 'v15' }, { from: 'gw', to: 'sh', dashed: true }, { from: 'v14', to: 'met' }, { from: 'v15', to: 'met' }, { from: 'sh', to: 'met' }],
            steps: [
              { title: 'Config, not code', text: 'The registry says: v14 = 100%, v15 = 0%, shadow Model B = 10% mirror. The gateway reloads it within seconds; no deploy needed.', focus: ['reg', 'gw'], flows: [{ from: 'reg', to: 'gw', label: 'rollout config' }] },
              { title: 'Shadow traffic', text: 'For 10% of requests the gateway also sends a copy to Model B (async, off the user’s critical path). Users see only v14. A judge compares the two answers offline; Model B is 60% cheaper and wins or ties 93% of the time.', focus: ['u', 'gw', 'v14', 'sh', 'met'], flows: [{ from: 'u', to: 'gw' }, { from: 'gw', to: 'v14', label: 'serve' }, { from: 'gw', to: 'sh', label: 'mirror', color: 'slate' }, { from: 'sh', to: 'met', label: 'log only' }], badges: [{ node: 'sh', text: 'not shown', tone: 'info' }] },
              { title: 'Canary 5%, sticky', text: 'v15 goes to 5% of users, chosen by `hash(user_id) % 100 < 5`, so a user does not flip between versions mid-conversation.', focus: ['gw', 'v14', 'v15'], flows: [{ from: 'gw', to: 'v14', label: '95%' }, { from: 'gw', to: 'v15', label: '5%' }], badges: [{ node: 'v15', text: 'canary 5%', tone: 'info' }] },
              { title: 'Guardrail metrics trip', text: 'After an hour, v15’s escalation-to-human rate is 40% above v14’s and cost per request is up 25% (longer answers). The canary analysis marks it as failed.', focus: ['v15', 'met'], flows: [{ from: 'v15', to: 'met' }], badges: [{ node: 'met', text: 'escalations +40%', tone: 'bad' }] },
              { title: 'Automatic rollback', text: 'The rollout controller sets v15 back to 0%. All users are on v14 within seconds. Total exposure: 5% of users for one hour.', focus: ['gw', 'v15', 'reg'], down: ['v15'], flows: [{ from: 'reg', to: 'gw', label: 'v15 = 0%', color: 'orange' }], badges: [{ node: 'gw', text: 'rolled back', tone: 'good' }] },
              { title: 'A/B test the fixed version', text: 'v15.2 passes the canary. Now a 50/50 test runs for two weeks on the business metric, tickets resolved without a human. Result: +3.1 points, statistically significant. Ship it.', focus: ['gw', 'v14', 'v15', 'met'], flows: [{ from: 'gw', to: 'v14', label: '50%' }, { from: 'gw', to: 'v15', label: '50%' }], badges: [{ node: 'met', text: 'resolution +3.1', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'sticky assignment and shadow mirroring at the gateway', code: `
function pickVariant(userId: string, rollout: { v15: number }): "v14" | "v15" {
  const bucket = murmur3(userId) % 100;          // same user -> same bucket, every time
  return bucket < rollout.v15 ? "v15" : "v14";
}

async function handle(req: ChatRequest) {
  const variant = pickVariant(req.userId, config.rollout);
  if (Math.random() < config.shadowRate) {
    void callModel("model-b", req).then((r) => logShadow(req.id, r));  // fire-and-forget, never shown
  }
  const res = await callPrompt(variant, req);
  metrics.record({ variant, latencyMs: res.latencyMs, costUsd: res.costUsd });
  return res;
}` },
        {
          type: 'table',
          head: ['Stage', 'Users see new version?', 'Answers the question', 'Typical duration'],
          rows: [
            ['Offline eval', 'No', 'Does it pass known cases?', 'Minutes (CI)'],
            ['Shadow', 'No', 'How does it behave on real, messy traffic? Cost? Latency?', 'Hours–days'],
            ['Canary', 'Small %', 'Does it break anything for real users?', 'Hours'],
            ['A/B test', '50%', 'Does it improve the business metric?', 'Days–weeks'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Shadowing doubles the model cost for the mirrored slice, and must never trigger side effects: mirror only read-only flows, or stub write tools in the shadow path.' },
      ],
    },
    {
      title: 'Tracing agent runs',
      subtopics: ['A span per LLM call, tool call & retrieval', 'OpenTelemetry GenAI semantic conventions', 'What to record: model, tokens, cost, finish reason', 'Sampling & privacy for prompt content', 'Debugging with a trace waterfall'],
      blocks: [
        { type: 'p', text: 'An agent run is a small distributed system: several LLM calls, tool calls to other services, retrievals, retries, maybe sub-agents. When a user says “it took 14 seconds and gave the wrong answer”, logs alone cannot tell you why. **Distributed tracing** can: one **trace** per run, one **span** per step, with parent–child links and timings, visualised as a **waterfall**.' },
        { type: 'p', text: 'OpenTelemetry defines **GenAI semantic conventions** (still evolving, so pin a version) so every tool and vendor names things the same way: operations like `chat`, `embeddings`, `execute_tool` and `invoke_agent`; attributes such as `gen_ai.request.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.response.finish_reasons` and `gen_ai.tool.name`. Add your own: tenant, feature, prompt version, cost. Prompt and completion **content** is sensitive and large, so record it only when needed, redacted, and with a shorter retention than metadata.' },
        {
          type: 'iso',
          scene: {
            title: 'Trace waterfall of a slow agent run',
            caption: 'The model was not the problem. The trace shows exactly where 14 seconds went.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2.4, label: 'User', desc: '“Where is my order and can I change the address?”' },
              { id: 'ag', kind: 'agent', x: 2.4, y: 2.4, label: 'Agent run', sub: 'root span', desc: 'Root span `invoke_agent support-agent`. Its trace id is propagated (W3C `traceparent`) into every downstream call.' },
              { id: 'l1', kind: 'llm', x: 5, y: 0, label: 'LLM: plan', desc: 'Span `chat <model>`: decides to call two tools. Attributes: model, input/output tokens, finish reason `tool_calls`.' },
              { id: 't1', kind: 'tool', x: 5, y: 2.4, label: 'search_kb', sub: 'vector search', desc: 'Span `execute_tool search_kb` with a child span for the vector DB query.' },
              { id: 't2', kind: 'tool', x: 5, y: 4.8, label: 'get_order', sub: 'orders service', desc: 'Span `execute_tool get_order`, with child HTTP spans from the orders service (auto-instrumented).' },
              { id: 'l2', kind: 'llm', x: 7.6, y: 2.4, label: 'LLM: answer', desc: 'Second `chat` span: composes the final answer from the tool results.' },
              { id: 'col', kind: 'monitor', x: 7.6, y: 5, label: 'Trace backend', sub: 'waterfall view', desc: 'An OpenTelemetry Collector forwards spans to a tracing backend (Jaeger, Tempo, or an LLM-observability tool) that draws the waterfall.' },
            ],
            edges: [{ from: 'u', to: 'ag' }, { from: 'ag', to: 'l1' }, { from: 'ag', to: 't1' }, { from: 'ag', to: 't2' }, { from: 'ag', to: 'l2' }, { from: 't2', to: 'col', dashed: true }],
            steps: [
              { title: 'Root span', text: 'The run starts a trace: root span `invoke_agent`, tagged with tenant, user (hashed), prompt version. Its context travels with every call the agent makes.', focus: ['u', 'ag'], flows: [{ from: 'u', to: 'ag', label: 'message' }], badges: [{ node: 'ag', text: 'trace 4bf9…', tone: 'info' }] },
              { title: 'LLM span: plan', text: '`chat` span: 3,100 input tokens, 120 output, 1.1 s, finish reason `tool_calls`, cost $0.004. The model asks for `search_kb` and `get_order` in parallel.', focus: ['ag', 'l1'], flows: [{ from: 'ag', to: 'l1', label: 'chat' }], badges: [{ node: 'l1', text: '1.1 s', tone: 'good' }] },
              { title: 'Tool spans in parallel', text: '`search_kb` returns in 180 ms. `get_order` is still running: its child spans show the orders service returned `503` twice and was retried with backoff.', focus: ['ag', 't1', 't2'], flows: [{ from: 'ag', to: 't1' }, { from: 'ag', to: 't2' }], badges: [{ node: 't1', text: '0.18 s', tone: 'good' }, { node: 't2', text: '503 → retry ×2', tone: 'bad' }] },
              { title: 'LLM span: answer', text: 'With both results in, the second `chat` span takes 1.9 s (4,800 tokens in, 350 out) and streams the answer.', focus: ['ag', 'l2'], flows: [{ from: 'ag', to: 'l2', label: 'chat' }], badges: [{ node: 'l2', text: '1.9 s', tone: 'good' }] },
              { title: 'Read the waterfall', text: 'Total 13.4 s. `get_order` alone took 9.8 s (73%) because of retries against a struggling service. The LLM calls were 3 s. Fix the orders service and add a tighter tool timeout, not a faster model.', focus: ['t2', 'col'], flows: [{ from: 't2', to: 'col', label: 'spans' }], badges: [{ node: 'col', text: 'get_order 73%', tone: 'warn' }] },
              { title: 'Sample smartly, store safely', text: 'Tail-based sampling keeps 100% of errored or slow traces and 5% of the rest. Prompt and completion text is captured redacted and kept 14 days; span metadata (tokens, cost, timings) is kept for months.', focus: ['col'], badges: [{ node: 'col', text: 'errors 100% · ok 5%', tone: 'info' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'an LLM span with GenAI attributes (OpenTelemetry)', code: `
tracer = trace.get_tracer("support-agent")

def chat(model, messages, **kw):
    with tracer.start_as_current_span(f"chat {model}") as span:
        span.set_attribute("gen_ai.operation.name", "chat")
        span.set_attribute("gen_ai.request.model", model)
        span.set_attribute("app.prompt_version", kw.get("prompt_version", "unknown"))
        resp = client.chat(model=model, messages=messages, **kw)
        span.set_attribute("gen_ai.usage.input_tokens", resp.usage.input_tokens)
        span.set_attribute("gen_ai.usage.output_tokens", resp.usage.output_tokens)
        span.set_attribute("gen_ai.response.finish_reasons", [resp.finish_reason])
        span.set_attribute("app.cost_usd", price(model, resp.usage))   # your own attribute
        return resp` },
        { type: 'callout', tone: 'sde', text: 'Put the **trace id** in every API response header and in the UI’s “report a problem” button. Support tickets then arrive with a direct link to the exact run, instead of “it was slow yesterday afternoon”.' },
      ],
    },
    {
      title: 'User feedback loops',
      subtopics: ['Explicit feedback: thumbs, ratings, edits', 'Implicit signals: regenerate, copy, abandon, escalate', 'Linking feedback to traces & versions', 'Turning feedback into eval cases', 'Closing the loop safely (privacy, bias)'],
      blocks: [
        { type: 'p', text: 'Your users run more test cases in an hour than your golden set holds. **Explicit feedback** (thumbs up/down, a 1–5 rating, a correction typed by the user) is rare but rich. **Implicit signals** are plentiful: did the user regenerate, copy the answer, heavily edit a draft before sending, abandon the session, or ask for a human? Each one is a noisy label on a specific output.' },
        { type: 'p', text: 'Feedback is only useful if you can see **what was being judged**. Record every feedback event with the **trace id**, prompt version, model and feature, then join it to the trace: inputs, retrieved documents, tool calls. Triage the negative ones, cluster them into failure patterns, and turn the important ones into redacted **golden eval cases**. That is the loop: production → feedback → eval set → CI gate → safer production. In data-system terms it is an event pipeline feeding a labelled dataset.' },
        {
          type: 'iso',
          scene: {
            title: 'From a thumbs-down to a permanent regression test',
            caption: 'Feedback only helps if it is linked to the trace and ends up in the eval set.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 1.6, label: 'User', desc: 'Gets an answer about the refund policy that is out of date.' },
              { id: 'ui', kind: 'browser', x: 2.6, y: 1.6, label: 'Chat UI', sub: 'thumbs, edits', desc: 'Sends explicit feedback and implicit events (regenerate, copy, escalate) with the message’s trace id.' },
              { id: 'fq', kind: 'queue', x: 5.2, y: 1.6, label: 'Feedback events', desc: 'A stream of feedback events: `{trace_id, type, value, comment, prompt_version, model}`.' },
              { id: 'tr', kind: 'monitor', x: 5.2, y: 4.4, label: 'Trace store', desc: 'Full context for each run: prompt, retrieved chunks, tool calls, outputs (redacted).' },
              { id: 'rev', kind: 'user', x: 7.8, y: 1.6, label: 'Reviewer', sub: 'labels failures', desc: 'A product or domain expert who triages negative feedback, groups it into patterns and writes the expected behaviour.' },
              { id: 'gs', kind: 'db', x: 7.8, y: 4.4, label: 'Golden set', desc: 'The eval dataset from the first topic, now with a new case.' },
              { id: 'ci', kind: 'pipeline', x: 10.4, y: 3.2, label: 'CI eval gate', desc: 'Runs every golden case on every change.' },
            ],
            edges: [{ from: 'u', to: 'ui' }, { from: 'ui', to: 'fq' }, { from: 'fq', to: 'tr', dashed: true }, { from: 'fq', to: 'rev' }, { from: 'rev', to: 'gs' }, { from: 'gs', to: 'ci' }],
            steps: [
              { title: 'Explicit feedback', text: 'The user clicks 👎 and writes “that’s the old 14-day policy, it’s 30 days now”. The event carries trace id, prompt version and model.', focus: ['u', 'ui', 'fq'], flows: [{ from: 'u', to: 'ui', label: '👎 + comment' }, { from: 'ui', to: 'fq', label: 'feedback' }], badges: [{ node: 'ui', text: 'thumbs down', tone: 'bad' }] },
              { title: 'Implicit signals too', text: 'Across the day, 300 other sessions on refund questions show regenerate clicks and escalations to humans. Nobody clicked a thumb, but the signal is the same.', focus: ['ui', 'fq'], flows: [{ from: 'ui', to: 'fq', label: 'regenerate ×300', speed: 0.9 }], badges: [{ node: 'fq', text: 'refund topic ↑', tone: 'warn' }] },
              { title: 'Join with the trace', text: 'Feedback joined to traces shows the cause: retrieval returned an outdated policy PDF that was never removed from the index. The model did exactly what it was told.', focus: ['fq', 'tr'], flows: [{ from: 'fq', to: 'tr', label: 'trace_id' }], badges: [{ node: 'tr', text: 'stale doc v2021', tone: 'bad' }] },
              { title: 'Triage and label', text: 'A reviewer groups the cases into one pattern, “stale policy retrieved”, fixes the index, and writes the expected behaviour: cite the 30-day policy.', focus: ['fq', 'rev'], flows: [{ from: 'fq', to: 'rev', label: 'negative cases' }], badges: [{ node: 'rev', text: '1 pattern, 301 cases', tone: 'info' }] },
              { title: 'Becomes a golden case', text: 'Five redacted examples go into the golden set, tagged `refunds` / `freshness`.', focus: ['rev', 'gs'], flows: [{ from: 'rev', to: 'gs', label: '+5 cases', color: 'green' }] },
              { title: 'Guarded forever', text: 'Every future prompt, model or retrieval change runs these cases in CI. If someone re-indexes the old PDF, the gate fails before users notice.', focus: ['gs', 'ci'], flows: [{ from: 'gs', to: 'ci' }], badges: [{ node: 'ci', text: 'regression test', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Signal', 'Volume', 'Reliability', 'Notes'],
          rows: [
            ['Thumbs / rating', 'Low (1–5% of messages)', 'Medium', 'Skewed towards angry users'],
            ['User correction / edit distance', 'Medium', 'High', 'Great for drafting features (emails, code)'],
            ['Regenerate', 'High', 'Medium', 'Strong hint the first answer was not useful'],
            ['Escalation to human', 'Medium', 'High', 'Directly tied to cost and resolution rate'],
            ['Copy / accept suggestion', 'High', 'Medium', 'Positive signal; acceptance rate is a key metric for coding assistants'],
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Feedback contains user data. Redact before it enters eval sets, respect retention and consent rules, and remember the loudest users are not a random sample.' },
      ],
    },
    {
      title: 'Cost tracking per tenant & feature (AI FinOps)',
      subtopics: ['Token metering at the gateway', 'Attributing cost by tenant, feature & model', 'Budgets, alerts & hard caps', 'Cost levers: caching, smaller models, batching, prompt trimming', 'Unit economics: cost per successful task'],
      blocks: [
        { type: 'p', text: 'In classic SaaS the marginal cost of a request is close to zero. With LLMs it is not: a single agent run can cost cents to dollars, and a power user or a buggy loop can cost more than they pay you. **AI FinOps** applies cloud cost management to tokens: **meter** every call, **attribute** it to tenant, feature and model, set **budgets** with alerts and caps, and track **unit economics** (cost per resolved ticket, per generated report), not just a monthly total.' },
        { type: 'p', text: 'The AI gateway is the natural meter because every call passes through it. It knows input, output and cached tokens per call, and with a price table it can compute cost. Emit that as a **usage event** to a stream and land it in a warehouse, off the hot path. Then pull the levers that actually move cost: **prompt caching** of stable prefixes, **routing** easy requests to smaller models, **batch APIs** for non-urgent work (chapter 6), trimming bloated prompts and retrieved context, and capping `max_tokens` and agent steps.' },
        {
          type: 'iso',
          scene: {
            title: 'Metering tokens, catching a runaway feature, and pulling cost levers',
            caption: 'You cannot cut what you cannot attribute.',
            nodes: [
              { id: 'f1', kind: 'server', x: 0, y: 0.4, label: 'Chat feature', desc: 'Interactive assistant; tags each call with `feature=chat`.' },
              { id: 'f2', kind: 'server', x: 0, y: 3.6, label: 'Summaries job', desc: 'Nightly job that summarises every document change; tags `feature=summaries`.' },
              { id: 'gw', kind: 'gateway', x: 2.6, y: 2, label: 'AI gateway', sub: 'meters tokens', desc: 'Records tenant, feature, model, input / output / cached tokens and computed cost for every call.' },
              { id: 'big', kind: 'llm', x: 5.2, y: 0.4, label: 'Frontier model', desc: 'Most capable, most expensive per token.' },
              { id: 'small', kind: 'llm', x: 5.6, y: 4, label: 'Small model', color: 'teal', appear: 4, desc: 'A much cheaper model that is good enough for summarising and classification.' },
              { id: 'uq', kind: 'queue', x: 2.2, y: 5, label: 'Usage events', desc: 'Async stream of metering events, so cost tracking never slows a request.' },
              { id: 'wh', kind: 'db', x: 5.6, y: 6.8, label: 'Cost warehouse', desc: 'Usage joined with price tables and tenant plans. Source for dashboards, invoices and budgets.' },
              { id: 'dash', kind: 'monitor', x: 8.2, y: 4.2, label: 'FinOps dashboard', desc: 'Cost by tenant, feature, model and per successful task, with trends and anomaly alerts.' },
              { id: 'bud', kind: 'lock', x: 8.2, y: 1.4, label: 'Budget guard', desc: 'Per-tenant and per-feature budgets enforced at the gateway: alert at 80%, degrade or cap at 100%.' },
            ],
            edges: [{ from: 'f1', to: 'gw' }, { from: 'f2', to: 'gw' }, { from: 'gw', to: 'big' }, { from: 'gw', to: 'small' }, { from: 'gw', to: 'uq' }, { from: 'uq', to: 'wh' }, { from: 'wh', to: 'dash' }, { from: 'bud', to: 'gw', dashed: true }],
            steps: [
              { title: 'Meter every call', text: 'Each call is tagged with tenant, feature and model. The gateway records 3,000 input (2,000 cached), 300 output tokens and computes $0.006 from the price table.', focus: ['f1', 'f2', 'gw', 'big'], flows: [{ from: 'f1', to: 'gw', label: 'feature=chat' }, { from: 'f2', to: 'gw', label: 'feature=summaries' }, { from: 'gw', to: 'big' }], badges: [{ node: 'gw', text: '$0.006 / call', tone: 'info' }] },
              { title: 'Usage events, off the hot path', text: 'Metering emits events to a stream; a consumer loads them into the warehouse every minute. Requests never wait on cost accounting.', focus: ['gw', 'uq', 'wh'], flows: [{ from: 'gw', to: 'uq', label: 'usage' }, { from: 'uq', to: 'wh', label: 'load' }] },
              { title: 'Attribution finds the surprise', text: 'The dashboard shows the nightly summaries job is **60% of total spend** but drives under 5% of user engagement. It re-summarises unchanged documents and uses the frontier model.', focus: ['wh', 'dash'], flows: [{ from: 'wh', to: 'dash' }], badges: [{ node: 'dash', text: 'summaries = 60%', tone: 'bad' }] },
              { title: 'Budgets and caps', text: 'Tenant Acme hits 90% of its monthly AI budget on day 18 (a script calling the API in a loop). The budget guard alerts their admin; at 100% it degrades them to the small model rather than cutting service off.', focus: ['bud', 'gw', 'dash'], flows: [{ from: 'bud', to: 'gw', label: 'acme: 90%' }], badges: [{ node: 'bud', text: 'alert @ 90%', tone: 'warn' }] },
              { title: 'Pull the levers', text: 'Summaries move to the small model through the batch API, skip unchanged documents (content-hash cache), and keep the stable prefix cached. Chat gets a tighter `max_tokens`.', focus: ['gw', 'small', 'f2'], flows: [{ from: 'f2', to: 'gw', label: 'batch' }, { from: 'gw', to: 'small', label: 'summaries', color: 'green' }], badges: [{ node: 'small', text: '−20× $/token', tone: 'good' }] },
              { title: 'Unit economics', text: 'Total spend falls 55%. The number leadership watches is now **cost per resolved conversation**: $0.04, against $0.90 of revenue per conversation.', focus: ['dash', 'wh'], badges: [{ node: 'dash', text: '$0.04 / resolution', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'sql', title: 'cost per tenant and feature, this month', code: `
SELECT tenant_id,
       feature,
       model,
       SUM(input_tokens)  AS input_tokens,
       SUM(output_tokens) AS output_tokens,
       ROUND(SUM(cost_usd), 2) AS cost_usd,
       ROUND(SUM(cost_usd) / NULLIF(COUNT(DISTINCT task_id) FILTER (WHERE task_success), 0), 4)
         AS cost_per_successful_task
FROM llm_usage
WHERE ts >= date_trunc('month', now())
GROUP BY 1, 2, 3
ORDER BY cost_usd DESC
LIMIT 20;` },
        {
          type: 'table',
          head: ['Lever', 'Typical saving', 'Trade-off'],
          rows: [
            ['Prompt / prefix caching', 'Large on input tokens for long stable prompts', 'Prompt must keep a stable prefix'],
            ['Route easy requests to a smaller model', 'Often 5–20× per request', 'Needs a router and evals per route'],
            ['Batch API for non-urgent work', '≈50%', 'Hours of latency'],
            ['Trim context (fewer, better chunks)', '20–60% of input tokens', 'Must not hurt answer quality'],
            ['Cap `max_tokens` and agent steps', 'Prevents runaway costs', 'Rarely truncates good answers'],
            ['Semantic / exact response cache', 'Big for repeated questions', 'Staleness, per-tenant isolation'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'Add `tenant`, `feature` and `task_id` to every LLM call from day one. Retro-fitting cost attribution after the first surprising invoice is painful and always incomplete.' },
      ],
    },
    {
      title: 'Latency SLOs (TTFT, time per output token)',
      subtopics: ['TTFT, TPOT / inter-token latency & end-to-end latency', 'Why averages lie: p50, p95, p99', 'Defining SLOs & error budgets for AI features', 'Goodput: throughput that meets the SLO', 'Burn-rate alerting'],
      blocks: [
        { type: 'p', text: 'For streaming AI features, one latency number is not enough. **Time to first token (TTFT)** is how long until text starts appearing: users perceive it as responsiveness. **Time per output token (TPOT)**, or inter-token latency, is how fast the text then flows: below roughly reading speed it feels sluggish. **End-to-end latency** matters for non-streamed calls and agent runs. Measure all three at the **gateway**, where you see what users experience, not only inside the model server.' },
        { type: 'p', text: 'Then apply SRE practice unchanged. Use **percentiles** (p95, p99), because averages hide the users having a terrible time. Define an **SLO** such as “99% of interactive requests have TTFT < 1.5 s over 28 days”, which gives an **error budget** of 1%. Alert on **burn rate** (how fast you are spending the budget) instead of on every spike. And track **goodput**: requests per second that met the SLO. A server doing 100 req/s with half of them too slow has a goodput of 50.' },
        {
          type: 'iso',
          scene: {
            title: 'A TTFT SLO under load: histograms, burn rate, mitigation',
            caption: 'Measure at the edge, alert on budget burn, act on the cause.',
            nodes: [
              { id: 'u', kind: 'user', x: 0, y: 2, label: 'Users', desc: 'Interactive chat traffic.' },
              { id: 'gw', kind: 'gateway', x: 2.4, y: 2, label: 'AI gateway', sub: 'measures TTFT', desc: 'Records TTFT, TPOT and total latency per request into Prometheus histograms, labelled by model and feature.' },
              { id: 'srv', kind: 'gpu', x: 5, y: 2, label: 'Model servers', desc: 'The GPU fleet from chapter 7 (or a provider API).' },
              { id: 'prom', kind: 'monitor', x: 5, y: 4.6, label: 'Prometheus', sub: 'histograms', desc: 'Stores latency histograms so any percentile can be computed later.' },
              { id: 'slo', kind: 'monitor', x: 7.6, y: 4.6, label: 'SLO & burn rate', desc: 'Computes the share of “good” requests (TTFT < 1.5 s) and how fast the error budget is being spent.' },
              { id: 'oc', kind: 'user', x: 7.6, y: 2, label: 'On-call', desc: 'Paged only when the burn rate threatens the SLO, not for every blip.' },
            ],
            edges: [{ from: 'u', to: 'gw' }, { from: 'gw', to: 'srv' }, { from: 'gw', to: 'prom' }, { from: 'prom', to: 'slo' }, { from: 'slo', to: 'oc' }],
            steps: [
              { title: 'Measure where users feel it', text: 'The gateway timestamps the request arrival, the first streamed token and the last one, and records TTFT, TPOT and total latency into histograms.', focus: ['u', 'gw', 'srv', 'prom'], flows: [{ from: 'u', to: 'gw' }, { from: 'gw', to: 'srv' }, { from: 'gw', to: 'prom', label: 'observe()' }] },
              { title: 'Percentiles, not averages', text: 'Average TTFT is 420 ms and looks great. p99 is 2.6 s: one in a hundred users waits over two seconds for anything to appear. Long prompts and queueing live in the tail.', focus: ['prom'], badges: [{ node: 'prom', text: 'avg 0.4s · p99 2.6s', tone: 'warn' }] },
              { title: 'Set the SLO', text: 'SLO: 99% of interactive requests TTFT < 1.5 s over 28 days, and TPOT p95 < 60 ms. Error budget: 1% of requests may be slow.', focus: ['slo'], badges: [{ node: 'slo', text: 'SLO 99% < 1.5s', tone: 'info' }] },
              { title: 'A spike burns the budget', text: 'A traffic spike fills the KV caches; 8% of requests now exceed 1.5 s. That is a **burn rate of 8×**: at this pace the month’s budget is gone in 3.5 days. The fast-burn alert pages on-call.', focus: ['srv', 'prom', 'slo', 'oc'], flows: [{ from: 'prom', to: 'slo' }, { from: 'slo', to: 'oc', label: 'page', color: 'red' }], badges: [{ node: 'slo', text: 'burn 8×', tone: 'bad' }, { node: 'srv', text: 'KV 98%', tone: 'bad' }] },
              { title: 'Mitigate the cause', text: 'On-call follows the runbook: confirm queueing on the servers, scale out (chapter 7), shed batch-lane traffic (chapter 6), and temporarily route a share of chat to a fallback model.', focus: ['oc', 'gw', 'srv'], flows: [{ from: 'oc', to: 'gw', label: 'shed batch' }, { from: 'gw', to: 'srv', label: 'less load', color: 'green' }], badges: [{ node: 'gw', text: 'shedding', tone: 'warn' }] },
              { title: 'Goodput recovers', text: 'Slow requests drop to 0.5%; burn rate falls below 1×. The post-incident review records budget spent (12%) and adds an earlier scale-out trigger.', focus: ['slo', 'prom'], badges: [{ node: 'slo', text: 'goodput 99.5%', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: 'SLI and multi-window burn-rate alert (Prometheus)', code: `
groups:
  - name: chat-ttft-slo
    rules:
      # fraction of requests with TTFT under 1.5 s, over 5 minutes
      - record: sli:ttft_good:ratio_rate5m
        expr: |
          sum(rate(llm_ttft_seconds_bucket{feature="chat", le="1.5"}[5m]))
          / sum(rate(llm_ttft_seconds_count{feature="chat"}[5m]))
      # page when burning the 1% budget 14.4x too fast over 1h AND still burning over 5m
      - alert: ChatTTFTFastBurn
        expr: |
          (1 - avg_over_time(sli:ttft_good:ratio_rate5m[1h])) > 14.4 * 0.01
          and (1 - sli:ttft_good:ratio_rate5m) > 14.4 * 0.01
        labels: { severity: page }` },
        {
          type: 'table',
          head: ['Metric', 'Users feel it as', 'Mostly driven by'],
          rows: [
            ['TTFT', '“Did it start answering?”', 'Queueing, prompt length (prefill), network, guardrail checks'],
            ['TPOT / ITL', '“Is the text flowing smoothly?”', 'Decode speed, batch size, model size'],
            ['End-to-end', '“How long until done?”', 'Output length, number of agent steps and tool calls'],
            ['Goodput', '(business view)', 'Capacity vs load, under the SLO'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'Set separate SLOs for interactive and batch work, and for TTFT and TPOT. A single “latency” number for an AI product hides the very trade-offs (batching, prompt length, model size) you need to tune.' },
      ],
    },
  ],
  sde: [
    'Keep prompts, model choices and retrieval settings in version control, and run a golden-set eval in CI that blocks merges on per-category regressions.',
    'Use LLM-as-judge for graded qualities, but run pairwise judgments in both orders, use a different model family, and measure agreement with human labels before trusting it as a gate.',
    'Ship prompt and model changes like code: config flags, shadow traffic, a sticky canary with automatic rollback, then an A/B test on a business metric.',
    'Instrument every LLM call, tool call and retrieval as OpenTelemetry spans with GenAI attributes, and expose the trace id to users and support.',
    'Log feedback (explicit and implicit) with trace id and prompt/model version, and turn recurring failures into permanent eval cases.',
    'Tag every LLM call with tenant, feature and task id; build a cost-per-successful-task dashboard and per-tenant budgets before launch, not after the first big invoice.',
    'Define SLOs on TTFT and TPOT measured at the gateway, alert on burn rate, and track goodput when capacity planning.',
  ],
  project: 'For a small RAG chatbot: build a 100-case golden set, a pytest/promptfoo eval with deterministic checks and a calibrated pairwise judge, wire it as a GitHub Actions gate, add OpenTelemetry GenAI spans exported to Jaeger or Grafana Tempo, log thumbs-up/down with trace ids, and build a Grafana dashboard with TTFT/TPOT percentiles and cost per tenant.',
  tools: 'promptfoo, DeepEval, Ragas, OpenAI Evals-style harnesses, Langfuse / Arize Phoenix / LangSmith, OpenTelemetry + GenAI semantic conventions, Jaeger / Grafana Tempo, Prometheus + Grafana, LaunchDarkly / Unleash / Flagger / Argo Rollouts, BigQuery / Snowflake / ClickHouse for usage data',
};

export default chapter;
