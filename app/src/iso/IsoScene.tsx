import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import type { IsoNode, IsoScene as Scene } from '../types';
import { KIND_META, P, U, colorHex, pts, shades, floorMatrix, type Pt } from './geometry';
import { Shape } from './shapes';
import { Inline } from '../components/Inline';

const visibleAt = (o: { appear?: number; vanish?: number }, step: number) =>
  step >= (o.appear ?? 0) && (o.vanish === undefined || step < o.vanish);

const TONE: Record<string, string> = { good: '#1f9d55', bad: '#e5484d', info: '#4f7cff', warn: '#d98a00' };

function dims(n: IsoNode) {
  const m = KIND_META[n.kind] ?? KIND_META.box;
  const s = n.scale ?? 1;
  return { w: m.w * s, d: m.d * s, h: m.h * s, color: n.color ?? m.color };
}

export default function IsoScene({ scene }: { scene: Scene }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const total = scene.steps.length;
  const cur = scene.steps[Math.min(step, total - 1)];

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (step < total - 1) setStep(step + 1);
      else setPlaying(false);
    }, 4200);
    return () => clearTimeout(t);
  }, [playing, step, total]);

  const nodeMap = useMemo(() => Object.fromEntries(scene.nodes.map((n) => [n.id, n])), [scene.nodes]);

  /* stable viewBox over all steps */
  const viewBox = useMemo(() => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const add = (p: Pt) => {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    };
    scene.nodes.forEach((n) => {
      const { w, d, h } = dims(n);
      const z = n.z ?? 0;
      [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].forEach(([a, b]) => {
        add(P(n.x + a, n.y + b, z));
        add(P(n.x + a, n.y + b, z + h + 0.9));
      });
      const lp = P(n.x, n.y, z);
      add([lp[0] - 62, lp[1] + 52]);
      add([lp[0] + 62, lp[1] + 52]);
    });
    (scene.zones ?? []).forEach((zn) => {
      add(P(zn.x, zn.y)); add(P(zn.x + zn.w, zn.y)); add(P(zn.x, zn.y + zn.d)); add(P(zn.x + zn.w, zn.y + zn.d));
    });
    const pad = 24;
    return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
  }, [scene]);

  const focus = cur.focus && cur.focus.length ? new Set(cur.focus) : null;
  const down = new Set(cur.down ?? []);

  const sorted = useMemo(
    () => [...scene.nodes].sort((a, b) => a.x + a.y - (b.x + b.y) || (a.z ?? 0) - (b.z ?? 0)),
    [scene.nodes],
  );

  const center = (n: IsoNode, frac = 0.55): Pt => {
    const { h } = dims(n);
    return P(n.x, n.y, (n.z ?? 0) + h * frac);
  };

  /* ---------- floor grid ---------- */
  const grid: ReactElement[] = [];
  {
    const xs = scene.nodes.map((n) => n.x), ys = scene.nodes.map((n) => n.y);
    const gx0 = Math.floor(Math.min(...xs)) - 1, gx1 = Math.ceil(Math.max(...xs)) + 1;
    const gy0 = Math.floor(Math.min(...ys)) - 1, gy1 = Math.ceil(Math.max(...ys)) + 1;
    for (let gx = gx0; gx <= gx1; gx++) {
      const a = P(gx, gy0), b = P(gx, gy1);
      grid.push(<line key={'gx' + gx} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />);
    }
    for (let gy = gy0; gy <= gy1; gy++) {
      const a = P(gx0, gy), b = P(gx1, gy);
      grid.push(<line key={'gy' + gy} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />);
    }
  }

  const pickedNode = picked ? nodeMap[picked] : null;

  const go = (s: number) => {
    setStep(Math.max(0, Math.min(total - 1, s)));
    setPicked(null);
  };

  return (
    <figure className="iso" ref={ref} tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(step + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(step - 1); }
      }}>
      <div className="iso-head">
        <div>
          <div className="iso-kicker">Interactive diagram · {total} steps</div>
          <div className="iso-title">{scene.title}</div>
        </div>
        <div className="iso-hint">Click objects to inspect · ← → to step</div>
      </div>

      <div className="iso-stage">
        <svg viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`} className="iso-svg" role="img" aria-label={scene.title}>
          <g className="iso-grid">{grid}</g>

          {/* zones */}
          {(scene.zones ?? []).map((zn) => {
            const vis = visibleAt(zn, step);
            const c = colorHex(zn.color ?? 'slate');
            const poly = [P(zn.x, zn.y), P(zn.x + zn.w, zn.y), P(zn.x + zn.w, zn.y + zn.d), P(zn.x, zn.y + zn.d)];
            const lp = P(zn.x + 0.15, zn.y + zn.d - 0.2);
            return (
              <g key={zn.id} className="iso-fade" style={{ opacity: vis ? 1 : 0 }}>
                <polygon points={pts(poly)} fill={c} fillOpacity={0.09} stroke={c} strokeOpacity={0.6} strokeWidth={1.4} strokeDasharray="6 4" />
                <text x={lp[0]} y={lp[1]} fill={c} fontSize={12} fontWeight={700} transform={`rotate(-30 ${lp[0]} ${lp[1]})`}
                  fontFamily="Inter, sans-serif" letterSpacing="0.06em">{zn.label.toUpperCase()}</text>
              </g>
            );
          })}

          {/* edges */}
          {(scene.edges ?? []).map((e, i) => {
            const a = nodeMap[e.from], b = nodeMap[e.to];
            if (!a || !b) return null;
            const vis = visibleAt(a, step) && visibleAt(b, step) && step >= (e.appear ?? 0);
            const pa = P(a.x, a.y, (a.z ?? 0) + 0.02), pb = P(b.x, b.y, (b.z ?? 0) + 0.02);
            const dim = focus && !(focus.has(e.from) && focus.has(e.to));
            return (
              <g key={i} className="iso-fade" style={{ opacity: vis ? (dim ? 0.25 : 1) : 0 }}>
                <line x1={pa[0]} y1={pa[1]} x2={pb[0]} y2={pb[1]} className="iso-edge" strokeDasharray={e.dashed ? '5 5' : undefined} />
                {e.label && (
                  <text x={(pa[0] + pb[0]) / 2} y={(pa[1] + pb[1]) / 2 - 6} className="iso-edge-label" textAnchor="middle">{e.label}</text>
                )}
              </g>
            );
          })}

          {/* nodes */}
          {sorted.map((n) => {
            const vis = visibleAt(n, step);
            const { w, d, h, color } = dims(n);
            const sh = shades(color);
            const isDown = down.has(n.id);
            const dim = focus ? !focus.has(n.id) : false;
            const lp = P(n.x, n.y, n.z ?? 0);
            const tp = P(n.x, n.y, (n.z ?? 0) + h);
            const focused = focus?.has(n.id);
            return (
              <g key={n.id} className={`iso-node iso-fade ${picked === n.id ? 'picked' : ''}`}
                style={{ opacity: vis ? (dim ? 0.28 : 1) : 0, transform: vis ? 'translateY(0)' : 'translateY(-18px)', pointerEvents: vis ? 'auto' : 'none' }}
                onClick={() => setPicked(picked === n.id ? null : n.id)}>
                {focused && (
                  <g transform={floorMatrix(lp)}>
                    <circle r={U * Math.max(w, d) * 0.62} className="iso-focus-ring" stroke={sh.base} />
                  </g>
                )}
                <g style={isDown ? { filter: 'grayscale(0.85) brightness(0.9)' } : undefined}>
                  <Shape kind={n.kind} x={n.x} y={n.y} z={n.z ?? 0} w={w} d={d} h={h} sh={sh} />
                </g>
                {isDown && (
                  <g>
                    <circle cx={tp[0]} cy={tp[1] - 8} r={11} fill="#e5484d" />
                    <path d={`M ${tp[0] - 5} ${tp[1] - 13} L ${tp[0] + 5} ${tp[1] - 3} M ${tp[0] + 5} ${tp[1] - 13} L ${tp[0] - 5} ${tp[1] - 3}`} stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
                  </g>
                )}
                <g className="iso-label">
                  <text x={lp[0]} y={lp[1] + 26} textAnchor="middle" className="iso-label-main">{n.label}</text>
                  {n.sub && <text x={lp[0]} y={lp[1] + 40} textAnchor="middle" className="iso-label-sub">{n.sub}</text>}
                </g>
              </g>
            );
          })}

          {/* badges */}
          {(cur.badges ?? []).map((b, i) => {
            const n = nodeMap[b.node];
            if (!n || !visibleAt(n, step)) return null;
            const { h } = dims(n);
            const p = P(n.x, n.y, (n.z ?? 0) + h + 0.45);
            const wpx = Math.max(36, b.text.length * 6.6 + 16);
            return (
              <g key={`${step}-b${i}`} className="iso-badge">
                <rect x={p[0] - wpx / 2} y={p[1] - 12} width={wpx} height={22} rx={11} fill={TONE[b.tone ?? 'info']} />
                <path d={`M ${p[0] - 5} ${p[1] + 9} L ${p[0]} ${p[1] + 15} L ${p[0] + 5} ${p[1] + 9}Z`} fill={TONE[b.tone ?? 'info']} />
                <text x={p[0]} y={p[1] + 3} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="#fff" fontFamily="Inter, sans-serif">{b.text}</text>
              </g>
            );
          })}

          {/* flows (animated packets) */}
          {(cur.flows ?? []).map((fl, i) => {
            const a = nodeMap[fl.from], b = nodeMap[fl.to];
            if (!a || !b) return null;
            const pa = center(a), pb = center(b);
            const dur = fl.speed ?? 1.6;
            const c = colorHex(fl.color ?? 'orange');
            const path = `M ${pa[0]} ${pa[1]} L ${pb[0]} ${pb[1]}`;
            const delay = (i % 4) * 0.25;
            return (
              <g key={`${step}-f${i}`}>
                <path d={path} className="iso-flow-track" stroke={c} />
                <g>
                  <animateMotion dur={`${dur}s`} repeatCount="indefinite" path={path} begin={`${delay}s`} />
                  <circle r={10} fill={c} opacity={0.25} />
                  <circle r={6} fill={c} stroke="#fff" strokeWidth={1.6} />
                  {fl.label && (
                    <g>
                      <rect x={8} y={-22} width={fl.label.length * 6.4 + 12} height={18} rx={5} fill={c} />
                      <text x={14} y={-9} fontSize={11} fontWeight={600} fill="#fff" fontFamily="JetBrains Mono, monospace">{fl.label}</text>
                    </g>
                  )}
                </g>
              </g>
            );
          })}
        </svg>

        {pickedNode && (
          <div className="iso-info">
            <button className="iso-info-x" onClick={() => setPicked(null)} aria-label="Close">×</button>
            <div className="iso-info-kind">{pickedNode.kind}</div>
            <div className="iso-info-title">{pickedNode.label}</div>
            <div className="iso-info-text"><Inline text={pickedNode.desc ?? pickedNode.sub ?? 'A component in this system.'} /></div>
          </div>
        )}
      </div>

      <div className="iso-caption">
        <div className="iso-step-num">Step {step + 1} / {total}</div>
        <div className="iso-step-title">{cur.title}</div>
        <p className="iso-step-text"><Inline text={cur.text} /></p>
      </div>

      <div className="iso-controls">
        <button className="iso-btn" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Previous step">← Prev</button>
        <div className="iso-dots">
          {scene.steps.map((s, i) => (
            <button key={i} className={`iso-dot ${i === step ? 'on' : ''} ${i < step ? 'past' : ''}`} onClick={() => go(i)} title={s.title} aria-label={`Step ${i + 1}: ${s.title}`} />
          ))}
        </div>
        <button className="iso-btn" onClick={() => { if (step === total - 1) go(0); setPlaying(!playing); }}>
          {playing ? '❚❚ Pause' : step === total - 1 ? '↺ Replay' : '▶ Play'}
        </button>
        <button className="iso-btn primary" onClick={() => go(step + 1)} disabled={step === total - 1} aria-label="Next step">Next →</button>
      </div>
      {scene.caption && <figcaption className="iso-figcap"><Inline text={scene.caption} /></figcaption>}
    </figure>
  );
}
