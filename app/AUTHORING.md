# Authoring chapters

Each chapter is one TypeScript file: `src/content/<track>/<NN>-<slug>.ts` (NN = two-digit order), with
`import type { Chapter } from '../../types';` and `export default chapter;`. Files are auto-discovered.

**Read first:** `src/types.ts` (schema, comments explain every field) and the gold example
`src/content/sd/07-caching.ts`. Match its depth, tone and structure.

## Reader
A working software engineer (SDE) who knows how to code but is new to these topics. They want to
**understand concepts**, not build things. So:

- Plain, friendly English. Short sentences. Define every term the first time. Use everyday analogies.
- Explain *why it exists* and *what problem it solves* before *how*.
- Code examples are tiny (≈5–20 lines), illustrative, runnable-looking, and focused on the concept.
  Prefer Python / TypeScript / Go / bash / YAML / SQL / Dockerfile / HCL. Comments in code explain the idea.
- Tables and `compare` blocks for trade-offs. `callout` blocks: `analogy`, `key` (the one thing to remember),
  `warn` (common pitfall), `tip`, `sde` (how to use this at work).

## Coverage (strict)
- Roadmap chapters (track `devops` / `sd`): `title`, `why`, `level`, `duration`, `project`, `tools` copied from
  `../roadmap.html`. `topics` in the **same order**, with **exact** roadmap topic titles, `optional: true` where the
  roadmap marks it, and `subtopics` = the **exact** roadmap sub-topic strings. Every sub-topic must actually be
  explained in that topic's blocks (a sentence or more each; important ones get a paragraph, diagram or code).
- Each topic: ≥ 1 paragraph of prose, plus whatever blocks teach it best.
- `sde`: 5–8 concrete bullets — how an SDE uses this chapter in day-to-day work (debugging, code review,
  design docs, on-call, choosing tech, talking to DevOps/SRE).

## Isometric diagrams (the most important part)
Use `{ type: 'iso', scene: {...} }`. Each scene is a small interactive story the reader steps through.

- **4–7 steps.** Each step has a `title` and 1–3 sentence `text` saying exactly what is happening now.
- Use `flows` (animated packets, short `label` like `GET /x`, `SET`, `ACK`), `focus` (highlight the actors of this
  step), `badges` (state: `HIT`, `MISS`, `lag 2s`, `leader`, tones good/bad/warn/info), `down` (failed nodes),
  node `appear` (add things in later steps: replicas, cache, new shard) / `vanish`, and `zones` (VPC, AZ, region,
  cluster, shard, namespace) to tell the story.
- Every node gets a `desc` (1–2 sentences shown when clicked). Labels ≤ 16 chars, `sub` ≤ 20 chars.
- Grid: x and y in roughly 0..10. +x goes to screen bottom-right, +y to screen bottom-left, so a chain
  along x reads as a diagonal left-to-right flow. **Keep nodes ≥ 2.0 apart (2.4+ is best)**; validator errors < 1.5.
- Pick the right `kind` (see `IsoKind` in types.ts): user, browser, phone, server, db, cache, lb, gateway, queue,
  cdn, cloud, container, k8s, disk, bucket, gpu, llm, vector, agent, tool, firewall, lock, code, pipeline,
  monitor, doc, cpu, box. Colours: blue green teal orange purple red slate yellow pink indigo.
- Show the mechanism, not a logo wall: a failure and recovery, a request path, a before/after, scaling out.

## Strings
- Inline markup in any text: `` `code` ``, `**bold**`, `*italic*`, `[link](url)`.
- Code blocks use template literals. **Escape** backticks (`` \` ``) and `${` (`\${`) inside them.
- Prefer single-quoted strings for prose; escape apostrophes or use ’ (typographic) — e.g. `don’t`.

## Check your work
From `app/`: `node scripts/validate.mjs <your-file-substring>` (coverage + diagram checks, must be 0 errors and
ideally no overlap warnings), then `sh scripts/check.sh src/content/<track>/<file>.ts` (type-checks only your files; must pass). Ignore errors in other people’s files: several authors write in parallel.

## Screen-overlap tips
The validator also warns when a label overlaps another node or label on screen. A square grid with 2.5 spacing and
labels/subs ≤ 16 chars avoids nearly all warnings. Tall nodes (server, agent) placed diagonally below another node
need ~2.9 spacing.
