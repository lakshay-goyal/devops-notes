import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ALL, TRACKS, byTrack, cachedChapter, find, loadChapter, loadDone, saveDone, topicKey, type Meta } from './content';
import type { Chapter, Track } from './types';
import { Blocks } from './components/Blocks';
import { Inline } from './components/Inline';
import { PLAN } from './plan';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function useDone() {
  const [done, setDone] = useState(loadDone);
  const toggle = (k: string) => {
    const n = { ...done };
    if (n[k]) delete n[k]; else n[k] = 1;
    setDone(n); saveDone(n);
  };
  return { done, toggle };
}

function useTheme() {
  const [theme, setTheme] = useState<string | null>(() => {
    try { return localStorage.getItem('notes-theme'); } catch { return null; }
  });
  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme;
    else delete document.documentElement.dataset.theme;
  }, [theme]);
  const flip = () => {
    const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const next = dark ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('notes-theme', next); } catch { /* ignore */ }
  };
  return flip;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

/* ------------------------------------------------------------------ */

export default function App() {
  const flip = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const progress = useDone();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !(e.target as HTMLElement)?.closest('input,textarea'))) {
        e.preventDefault(); setSearchOpen(true);
      }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <ScrollTop />
      <header className="site-head">
        <div className="site-head-in">
          <Link to="/" className="brand"><span className="brand-mark">◆</span> Field Notes</Link>
          <nav className="site-nav">
            {TRACKS.map((t) => <NavLink key={t.id} to={`/t/${t.id}`} className={({ isActive }) => `nav-a ${t.id} ${isActive ? 'on' : ''}`}>{t.short}</NavLink>)}
            <NavLink to="/plan" className={({ isActive }) => `nav-a ${isActive ? 'on' : ''}`}>Roadmap</NavLink>
          </nav>
          <div className="head-actions">
            <button className="icon-btn search-btn" onClick={() => setSearchOpen(true)} aria-label="Search">⌕ <span className="kbd">/</span></button>
            <button className="icon-btn" onClick={flip} aria-label="Toggle theme">◐</button>
          </div>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home done={progress.done} />} />
          <Route path="/t/:track" element={<TrackPage done={progress.done} />} />
          <Route path="/t/:track/:slug" element={<ChapterPage {...progress} />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="*" element={<Home done={progress.done} />} />
        </Routes>
      </main>
      <footer className="site-foot">
        Notes generated from your DevOps &amp; System Design roadmap · progress is stored in this browser only
      </footer>
      {searchOpen && <Search onClose={() => setSearchOpen(false)} />}
    </>
  );
}

/* ------------------------------------------------------------------ */

function chapterProgress(c: Meta, done: Record<string, 1>) {
  const n = c.topics.length;
  const d = c.topics.filter((_, i) => done[topicKey(c, i)]).length;
  return { n, d, pct: n ? Math.round((d * 100) / n) : 0 };
}

function PostCard({ c, done }: { c: Meta; done: Record<string, 1> }) {
  const p = chapterProgress(c, done);
  return (
    <Link to={`/t/${c.track}/${c.slug}`} className={`post-card ${c.track}`}>
      <div className="post-num">{String(c.order).padStart(2, '0')}</div>
      <div className="post-body">
        <div className="post-meta"><span className="pill">{c.level}</span><span>{c.duration}</span><span>{c.topics.length} topics</span></div>
        <h3>{c.title}</h3>
        <p>{c.why}</p>
        <div className="mini-bar"><i style={{ width: `${p.pct}%` }} /></div>
      </div>
    </Link>
  );
}

function Home({ done }: { done: Record<string, 1> }) {
  const total = ALL.reduce((a, c) => a + c.topics.length, 0);
  const read = ALL.reduce((a, c) => a + chapterProgress(c, done).d, 0);
  return (
    <div className="page">
      <section className="hero">
        <div className="hero-kicker">A learning blog for working engineers</div>
        <h1>DevOps, System Design &amp; AI Systems, explained simply.</h1>
        <p className="hero-lede">
          Every phase of the roadmap as a readable post: plain-English explanations, tiny code examples, step-by-step
          isometric diagrams you can click through, and a section on how to use each idea in your day job as an SDE.
        </p>
        <div className="hero-stats">
          <div><b>{ALL.length}</b><span>chapters</span></div>
          <div><b>{total}</b><span>topics</span></div>
          <div><b>{total ? Math.round((read * 100) / total) : 0}%</b><span>understood</span></div>
        </div>
      </section>
      {TRACKS.map((t) => {
        const list = byTrack(t.id);
        if (!list.length) return null;
        return (
          <section key={t.id} className="home-track">
            <div className="home-track-head">
              <div>
                <h2 className={`track-title ${t.id}`}>{t.name}</h2>
                <p>{t.blurb}</p>
              </div>
              <Link to={`/t/${t.id}`} className="more">All {list.length} chapters →</Link>
            </div>
            <div className="post-grid">{list.slice(0, 6).map((c) => <PostCard key={c.slug} c={c} done={done} />)}</div>
          </section>
        );
      })}
    </div>
  );
}

function TrackPage({ done }: { done: Record<string, 1> }) {
  const { track } = useParams();
  const t = TRACKS.find((x) => x.id === track) ?? TRACKS[0];
  const list = byTrack(t.id as Track);
  return (
    <div className="page">
      <section className="track-hero">
        <div className="hero-kicker">Track</div>
        <h1 className={`track-title ${t.id}`}>{t.name}</h1>
        <p className="hero-lede">{t.blurb}</p>
      </section>
      <div className="post-list">{list.map((c) => <PostCard key={c.slug} c={c} done={done} />)}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ChapterPage({ done, toggle }: { done: Record<string, 1>; toggle: (k: string) => void }) {
  const { track, slug } = useParams();
  const meta = find(track ?? '', slug ?? '');
  const [full, setFull] = useState<Chapter | undefined>(() => (meta ? cachedChapter(meta) : undefined));
  useEffect(() => {
    if (!meta) return;
    const hit = cachedChapter(meta);
    if (hit) { setFull(hit); return; }
    setFull(undefined);
    let live = true;
    loadChapter(meta).then((ch) => { if (live) setFull(ch); });
    return () => { live = false; };
  }, [meta]);
  const [readPct, setReadPct] = useState(0);
  const [active, setActive] = useState<string>('');
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      setReadPct(Math.min(100, (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100));
      const heads = Array.from(document.querySelectorAll<HTMLElement>('.topic-sec'));
      let cur = '';
      for (const el of heads) if (el.getBoundingClientRect().top < 140) cur = el.id;
      setActive(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [slug, full]);

  if (!meta) return <div className="page"><h1>Not found</h1><Link to="/">Home</Link></div>;
  if (!full || full.slug !== meta.slug) return <div className="page loading">Loading chapter…</div>;
  const c = full;
  const list = byTrack(c.track);
  const idx = list.findIndex((x) => x.slug === c.slug);
  const prev = list[idx - 1], next = list[idx + 1];
  const tr = TRACKS.find((t) => t.id === c.track)!;
  const p = chapterProgress(meta, done);

  return (
    <div className={`reader ${c.track}`}>
      <div className="read-bar"><i style={{ width: `${readPct}%` }} /></div>

      <aside className={`side-nav ${navOpen ? 'open' : ''}`}>
        <button className="side-toggle" onClick={() => setNavOpen(!navOpen)}>{navOpen ? 'Close' : `☰ ${tr.name} chapters`}</button>
        <div className="side-list">
          <div className="side-h">{tr.name}</div>
          {list.map((x) => {
            const xp = chapterProgress(x, done);
            return (
              <Link key={x.slug} to={`/t/${x.track}/${x.slug}`} className={`side-a ${x.slug === c.slug ? 'on' : ''}`} onClick={() => setNavOpen(false)}>
                <span className="side-n">{x.order}</span>
                <span className="side-t">{x.title}</span>
                {xp.pct === 100 && <span className="side-check">✓</span>}
              </Link>
            );
          })}
        </div>
      </aside>

      <article className="article">
        <div className="crumbs"><Link to={`/t/${c.track}`}>{tr.name}</Link> / Chapter {c.order}</div>
        <h1 className="art-title">{c.title}</h1>
        <p className="art-why">{c.why}</p>
        <div className="art-meta">
          <span className="pill">{c.level}</span><span>{c.duration}</span><span>{c.topics.length} topics</span>
          <span>{p.d}/{p.n} understood</span>
        </div>

        <section className="tldr">
          <div className="tldr-label">TL;DR</div>
          <p><Inline text={c.tldr} /></p>
          {c.analogy && <p className="tldr-analogy"><b>Analogy · </b><Inline text={c.analogy} /></p>}
        </section>

        {c.topics.map((t, i) => {
          const k = topicKey(c, i);
          return (
            <section key={i} id={slugify(t.title)} className="topic-sec">
              <div className="topic-head">
                <span className="topic-idx">{c.order}.{i + 1}</span>
                <h2>{t.title}{t.optional && <span className="opt">optional</span>}</h2>
              </div>
              <div className="subtopics">{t.subtopics.map((s, j) => <span key={j} className="chip">{s}</span>)}</div>
              <Blocks blocks={t.blocks} />
              <label className={`understood ${done[k] ? 'yes' : ''}`}>
                <input type="checkbox" checked={!!done[k]} onChange={() => toggle(k)} />
                {done[k] ? 'Understood ✓' : 'Mark as understood'}
              </label>
            </section>
          );
        })}

        <section className="sde-box" id="as-an-sde">
          <div className="sde-label">Using this as an SDE</div>
          <h2>How this shows up in your day-to-day work</h2>
          <ul>{c.sde.map((s, i) => <li key={i}><Inline text={s} /></li>)}</ul>
        </section>

        <div className="extras">
          <div className="extra"><b>Hands-on project</b><Inline text={c.project} /></div>
          <div className="extra"><b>Tools / reading</b><Inline text={c.tools} /></div>
        </div>

        <nav className="pager">
          {prev ? <Link to={`/t/${prev.track}/${prev.slug}`} className="pager-a"><span>← Previous</span>{prev.title}</Link> : <span />}
          {next ? <Link to={`/t/${next.track}/${next.slug}`} className="pager-a right"><span>Next →</span>{next.title}</Link> : <span />}
        </nav>
      </article>

      <aside className="toc">
        <div className="toc-h">On this page</div>
        {c.topics.map((t, i) => (
          <a key={i} href={`#${slugify(t.title)}`} className={`toc-a ${active === slugify(t.title) ? 'on' : ''} ${done[topicKey(c, i)] ? 'done' : ''}`}
            onClick={(e) => { e.preventDefault(); document.getElementById(slugify(t.title))?.scrollIntoView({ behavior: 'smooth' }); }}>
            {t.title}
          </a>
        ))}
        <a href="#as-an-sde" className="toc-a sde" onClick={(e) => { e.preventDefault(); document.getElementById('as-an-sde')?.scrollIntoView({ behavior: 'smooth' }); }}>Using this as an SDE</a>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Search({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out: { c: Meta; topic?: string; hit: string }[] = [];
    for (const c of ALL) {
      if (c.title.toLowerCase().includes(s)) out.push({ c, hit: c.why });
      c.topics.forEach((t) => {
        const sub = t.subtopics.find((x) => x.toLowerCase().includes(s));
        if (t.title.toLowerCase().includes(s) || sub) out.push({ c, topic: t.title, hit: sub ?? t.subtopics.slice(0, 3).join(' · ') });
      });
      if (out.length > 40) break;
    }
    return out.slice(0, 40);
  }, [q]);
  return (
    <div className="search-overlay" onClick={onClose}>
      <div className="search-box" onClick={(e) => e.stopPropagation()}>
        <input autoFocus placeholder="Search topics: kafka, sharding, terraform, RAG…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="search-results">
          {results.map((r, i) => (
            <button key={i} className="search-r" onClick={() => {
              onClose();
              nav(`/t/${r.c.track}/${r.c.slug}`);
              if (r.topic) setTimeout(() => document.getElementById(slugify(r.topic!))?.scrollIntoView(), 120);
            }}>
              <span className={`search-track ${r.c.track}`}>{TRACKS.find((t) => t.id === r.c.track)?.short}</span>
              <span className="search-main">{r.c.title}{r.topic ? ` › ${r.topic}` : ''}</span>
              <span className="search-hit">{r.hit}</span>
            </button>
          ))}
          {q.length >= 2 && !results.length && <div className="search-empty">No matches.</div>}
        </div>
      </div>
    </div>
  );
}

function PlanPage() {
  return (
    <div className="page plan">
      <section className="track-hero">
        <div className="hero-kicker">How to combine the tracks</div>
        <h1>Roadmap &amp; resources</h1>
        <p className="hero-lede">{PLAN.intro}</p>
      </section>
      <h2>Suggested order (~12–14 months part-time)</h2>
      <ol className="plan-steps">{PLAN.flow.map((f, i) => <li key={i}>{f}</li>)}</ol>
      <h2>Overlap map: learn once, use in both</h2>
      <div className="chips-row">{PLAN.overlap.map((o) => <span key={o} className="chip big">{o}</span>)}</div>
      {PLAN.links.map(([h, items]) => (
        <section key={h}>
          <h2>{h}</h2>
          <ul>{items.map(([t, u]) => <li key={t}>{u ? <a href={u} target="_blank" rel="noopener noreferrer">{t}</a> : t}</li>)}</ul>
        </section>
      ))}
    </div>
  );
}
