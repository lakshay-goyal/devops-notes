// Validate chapter content against the roadmap + isometric scene sanity checks.
// Usage: node scripts/validate.mjs [file-or-glob-substring ...]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(here, '..');
const roadmap = fs.readFileSync(path.resolve(appDir, '../roadmap.html'), 'utf8');
const dataSrc = roadmap.slice(roadmap.indexOf('const DEVOPS ='), roadmap.indexOf('/* ---------- STATE'));
const ctx = {};
vm.runInNewContext(dataSrc + '\nthis.DEVOPS = DEVOPS; this.SD = SD;', ctx);
const ROAD = { devops: ctx.DEVOPS, sd: ctx.SD };

const filters = process.argv.slice(2);
const files = [];
for (const t of ['devops', 'sd', 'ai']) {
  const dir = path.join(appDir, 'src/content', t);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.ts')) files.push(path.join(dir, f));
}
const selected = filters.length ? files.filter((f) => filters.some((q) => f.includes(q))) : files;

let errors = 0, warnings = 0;
const err = (f, m) => { errors++; console.log(`  ✗ ${m}`); };
const warn = (f, m) => { warnings++; console.log(`  ! ${m}`); };

const KINDS = new Set(['user','browser','phone','server','db','cache','lb','gateway','queue','cdn','cloud','container','k8s','disk','bucket','gpu','llm','vector','agent','tool','firewall','lock','code','pipeline','monitor','doc','cpu','box']);
const COLORS = new Set(['blue','green','teal','orange','purple','red','slate','yellow','pink','indigo']);
const BLOCKS = new Set(['p','h','list','code','callout','iso','table','compare']);

function checkScene(f, sc, where) {
  const ids = new Set();
  if (!sc.title) err(f, `${where}: scene missing title`);
  if (!Array.isArray(sc.nodes) || sc.nodes.length < 2) err(f, `${where}: scene needs ≥2 nodes`);
  for (const n of sc.nodes ?? []) {
    if (ids.has(n.id)) err(f, `${where}: duplicate node id ${n.id}`);
    ids.add(n.id);
    if (!KINDS.has(n.kind)) err(f, `${where}: node ${n.id} has unknown kind '${n.kind}'`);
    if (n.color && !COLORS.has(n.color)) err(f, `${where}: node ${n.id} unknown color '${n.color}'`);
    if (typeof n.x !== 'number' || typeof n.y !== 'number') err(f, `${where}: node ${n.id} missing x/y`);
    if (n.x < -1 || n.x > 12 || n.y < -1 || n.y > 12) warn(f, `${where}: node ${n.id} far outside 0..10 grid`);
    if (!n.desc) warn(f, `${where}: node ${n.id} has no desc`);
    if (n.label && n.label.length > 18) warn(f, `${where}: node ${n.id} label long (${n.label.length} chars)`);
  }
  const ns = sc.nodes ?? [];
  const steps = sc.steps ?? [];
  const visible = (n, s) => s >= (n.appear ?? 0) && (n.vanish === undefined || s < n.vanish);
  for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) {
    const a = ns[i], b = ns[j];
    if ((a.z ?? 0) !== (b.z ?? 0)) continue;
    const together = steps.some((_, s) => visible(a, s) && visible(b, s));
    if (!together) continue;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < 1.5) err(f, `${where}: nodes ${a.id} & ${b.id} overlap (distance ${d.toFixed(2)} < 1.5)`);
    else if (d < 1.9) warn(f, `${where}: nodes ${a.id} & ${b.id} close (distance ${d.toFixed(2)}); labels may collide`);
  }
  // screen-space overlap: label rectangles vs other nodes' shapes and labels
  const U = 46, META = {user:[.6,.6,1],browser:[1,.14,.8],phone:[.45,.1,.8],server:[.9,.9,1.25],db:[.9,.9,1],cache:[.85,.85,.55],lb:[1.1,1.1,.32],gateway:[1,.8,.75],queue:[1.7,.6,.42],cdn:[.8,.8,.7],cloud:[1.4,1,.9],container:[.75,.75,.65],k8s:[1,1,.85],disk:[.8,.8,.35],bucket:[.9,.9,.8],gpu:[1.15,.85,.36],llm:[1,1,1],vector:[.95,.95,.75],agent:[.8,.8,1.2],tool:[.65,.65,.5],firewall:[.3,1.4,.95],lock:[.7,.7,.8],code:[.9,.12,.85],pipeline:[1.7,.6,.38],monitor:[1.1,.12,.85],doc:[.62,.08,.8],cpu:[.85,.85,.2],box:[.9,.9,.8]};
  const geo = (n) => {
    const m = META[n.kind] ?? META.box, s = n.scale ?? 1, z = n.z ?? 0;
    const w = m[0] * s, d = m[1] * s, h = m[2] * s;
    const sx = (n.x - n.y) * U * 0.866, sy = (n.x + n.y) * U * 0.5 - z * U;
    const hw = ((w + d) / 2) * U * 0.866, hd = ((w + d) / 2) * U * 0.5;
    const lw = Math.max((n.label ?? '').length * 3.7, (n.sub ?? '').length * 3.1);
    return {
      shape: [sx - hw, sy - h * U - hd, sx + hw, sy + hd],
      label: [sx - lw, sy + 15, sx + lw, sy + (n.sub ? 44 : 31)],
    };
  };
  const inter = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  for (let i = 0; i < ns.length; i++) for (let j = 0; j < ns.length; j++) {
    if (i === j) continue;
    const a = ns[i], b = ns[j];
    if (!steps.some((_, s) => visible(a, s) && visible(b, s))) continue;
    const ga = geo(a), gb = geo(b);
    if (inter(ga.label, gb.shape) > 60) warn(f, `${where}: label of ${a.id} overlaps node ${b.id} on screen; move them apart`);
    if (i < j && inter(ga.label, gb.label) > 30) warn(f, `${where}: labels of ${a.id} & ${b.id} overlap on screen; move them apart`);
  }
  for (const e of sc.edges ?? []) {
    if (!ids.has(e.from) || !ids.has(e.to)) err(f, `${where}: edge ${e.from}->${e.to} references unknown node`);
  }
  const zids = new Set();
  for (const z of sc.zones ?? []) { if (zids.has(z.id)) err(f, `${where}: duplicate zone id`); zids.add(z.id); }
  if (steps.length < 3) warn(f, `${where}: only ${steps.length} steps (aim for 4–7)`);
  steps.forEach((s, si) => {
    if (!s.title || !s.text) err(f, `${where}: step ${si + 1} missing title/text`);
    for (const id of s.focus ?? []) if (!ids.has(id)) err(f, `${where}: step ${si + 1} focus unknown '${id}'`);
    for (const id of s.down ?? []) if (!ids.has(id)) err(f, `${where}: step ${si + 1} down unknown '${id}'`);
    for (const b of s.badges ?? []) if (!ids.has(b.node)) err(f, `${where}: step ${si + 1} badge unknown '${b.node}'`);
    for (const fl of s.flows ?? []) {
      if (!ids.has(fl.from) || !ids.has(fl.to)) err(f, `${where}: step ${si + 1} flow ${fl.from}->${fl.to} unknown node`);
      else {
        const a = ns.find((n) => n.id === fl.from), b = ns.find((n) => n.id === fl.to);
        if (!visible(a, si) || !visible(b, si)) warn(f, `${where}: step ${si + 1} flow ${fl.from}->${fl.to} uses a node not visible yet`);
      }
      if (fl.color && !COLORS.has(fl.color)) err(f, `${where}: flow color '${fl.color}'`);
    }
  });
}

let totalIso = 0;
for (const file of selected) {
  const rel = path.relative(appDir, file);
  console.log(`\n${rel}`);
  let ch;
  try {
    ch = (await import(pathToFileURL(file).href + `?t=${Date.now()}`)).default;
  } catch (e) {
    err(rel, `failed to import: ${e.message}`);
    continue;
  }
  if (!ch) { err(rel, 'no default export'); continue; }
  for (const k of ['slug', 'track', 'order', 'title', 'why', 'level', 'duration', 'tldr', 'topics', 'sde', 'project', 'tools']) {
    if (ch[k] === undefined || ch[k] === '') err(rel, `missing field ${k}`);
  }
  const phase = ROAD[ch.track]?.[ch.order - 1];
  if (ROAD[ch.track] && !phase) err(rel, `no roadmap phase ${ch.track} #${ch.order}`);
  if (phase) {
    if (phase.t !== ch.title) warn(rel, `title differs from roadmap: '${phase.t}'`);
    const want = phase.topics;
    if (want.length !== ch.topics.length) err(rel, `topic count ${ch.topics.length} ≠ roadmap ${want.length}`);
    want.forEach(([name, subs, opt], i) => {
      const t = ch.topics[i];
      if (!t) return;
      if (t.title !== name) err(rel, `topic ${i + 1} title '${t.title}' ≠ '${name}'`);
      if (!!t.optional !== !!opt) warn(rel, `topic '${name}' optional flag mismatch`);
      const missing = subs.filter((s) => !t.subtopics.includes(s));
      if (missing.length) err(rel, `topic '${name}' missing subtopics: ${missing.join(' | ')}`);
    });
  }
  let iso = 0, code = 0;
  ch.topics.forEach((t, ti) => {
    if (!t.blocks?.length) err(rel, `topic '${t.title}' has no blocks`);
    let words = 0;
    (t.blocks ?? []).forEach((b, bi) => {
      if (!BLOCKS.has(b.type)) err(rel, `topic '${t.title}' block ${bi} unknown type '${b.type}'`);
      if (b.type === 'iso') { iso++; checkScene(rel, b.scene, `'${t.title}' iso#${bi}`); }
      if (b.type === 'code') { code++; if (b.code.includes('${') && /\$\{[a-z_]+\}/i.test(b.code) === false) { /* ok */ } }
      if (b.type === 'p' || b.type === 'callout') words += b.text.split(/\s+/).length;
      if (b.type === 'list') words += b.items.join(' ').split(/\s+/).length;
    });
    if (words < 40) warn(rel, `topic '${t.title}' has little prose (${words} words in paragraphs)`);
  });
  totalIso += iso;
  if ((ch.sde ?? []).length < 4) warn(rel, `sde has ${(ch.sde ?? []).length} items (aim 5–8)`);
  console.log(`  topics ${ch.topics.length} · iso ${iso} · code ${code}`);
}
console.log(`\n${selected.length} files · ${totalIso} iso scenes · ${errors} errors · ${warnings} warnings`);
process.exit(errors ? 1 : 0);
