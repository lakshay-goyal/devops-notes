# Field Notes — DevOps, System Design & AI Systems

A React blog-style notes app generated from `../roadmap.html`.

- **DevOps** (21 chapters) and **System Design** (19 chapters) follow the roadmap phase by phase.
- **AI System Design** (10 chapters) applies system-design concepts to production LLM apps and agents.
- Every chapter: TL;DR + analogy, each roadmap topic explained simply, tiny code examples,
  **interactive isometric diagrams** (step through with Prev/Next/Play or ← →, click objects to inspect),
  and a "Using this as an SDE" section.
- Progress ("Mark as understood") and theme are stored in your browser.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/ (open with `npm run preview`)
```

## Structure

```
src/types.ts              content schema (Chapter, Topic, Block, IsoScene)
src/content/<track>/*.ts  one file per chapter, auto-discovered
src/iso/                  isometric SVG engine (geometry, shapes, IsoScene player)
src/components/           blocks renderer, code highlighting, inline markup
scripts/validate.mjs      checks chapters against the roadmap + diagram sanity (overlaps, ids)
AUTHORING.md              how to write or extend a chapter
```
