// Builds src/meta.json (lightweight chapter index for home, lists and search).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = [];
for (const t of ['devops', 'sd', 'ai']) {
  const dir = path.join(appDir, 'src/content', t);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).sort()) {
    const c = (await import(pathToFileURL(path.join(dir, f)).href)).default;
    out.push({
      file: `./content/${t}/${f}`, slug: c.slug, track: c.track, order: c.order, title: c.title, why: c.why,
      level: c.level, duration: c.duration,
      topics: c.topics.map((x) => ({ title: x.title, optional: !!x.optional, subtopics: x.subtopics })),
    });
  }
}
out.sort((a, b) => (a.track === b.track ? a.order - b.order : 0));
fs.writeFileSync(path.join(appDir, 'src/meta.json'), JSON.stringify(out));
console.log(`meta.json: ${out.length} chapters`);
