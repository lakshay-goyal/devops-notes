import type { ReactElement } from 'react';
import type { IsoKind } from '../types';
import { P, U, boxFaces, floorMatrix, leftFaceMatrix, rightFaceMatrix, pts, type Shades } from './geometry';

interface ShapeProps {
  kind: IsoKind;
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  sh: Shades;
}

const STROKE = 'rgba(0,0,0,0.22)';

function Box({ x, y, z, w, d, h, sh }: Omit<ShapeProps, 'kind'>) {
  const f = boxFaces(x, y, z, w, d, h);
  return (
    <g>
      <polygon points={pts(f.left)} fill={sh.left} stroke={STROKE} strokeWidth={0.8} strokeLinejoin="round" />
      <polygon points={pts(f.right)} fill={sh.right} stroke={STROKE} strokeWidth={0.8} strokeLinejoin="round" />
      <polygon points={pts(f.top)} fill={sh.top} stroke={STROKE} strokeWidth={0.8} strokeLinejoin="round" />
    </g>
  );
}

/** Vertical cylinder (db / disk). */
function Cylinder({ x, y, z, w, h, sh, bands = 0, flare = 1 }: Omit<ShapeProps, 'kind' | 'd'> & { bands?: number; flare?: number }) {
  const r = w / 2;
  const rx = r * U * 1.2247;
  const ry = r * U * 0.7071;
  const [cx, cyB] = P(x, y, z);
  const cyT = cyB - h * U;
  const rxT = rx * flare;
  const ryT = ry * flare;
  const id = `cyl-${Math.round(cx)}-${Math.round(cyB)}-${sh.base.replace(/\W/g, '')}`;
  const body = `M ${cx - rxT} ${cyT} L ${cx - rx} ${cyB} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cyB} L ${cx + rxT} ${cyT} Z`;
  const bandEls: ReactElement[] = [];
  for (let i = 1; i <= bands; i++) {
    const by = cyB - (h * U * i) / (bands + 1);
    const t = i / (bands + 1);
    const brx = rx + (rxT - rx) * t;
    const bry = ry + (ryT - ry) * t;
    bandEls.push(
      <path key={i} d={`M ${cx - brx} ${by} A ${brx} ${bry} 0 0 0 ${cx + brx} ${by}`} fill="none" stroke={sh.line} strokeOpacity={0.45} strokeWidth={1.2} />,
    );
  }
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={sh.left} />
          <stop offset="0.55" stopColor={sh.left} />
          <stop offset="1" stopColor={sh.right} />
        </linearGradient>
      </defs>
      <path d={body} fill={`url(#${id})`} stroke={STROKE} strokeWidth={0.8} />
      {bandEls}
      <ellipse cx={cx} cy={cyT} rx={rxT} ry={ryT} fill={sh.top} stroke={STROKE} strokeWidth={0.8} />
    </g>
  );
}

function TopGlyph({ x, y, z, text, color = '#fff', size = 15 }: { x: number; y: number; z: number; text: string; color?: string; size?: number }) {
  const p = P(x, y, z);
  return (
    <text transform={floorMatrix(p)} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight={700}
      fill={color} fontFamily="JetBrains Mono, monospace" style={{ pointerEvents: 'none' }}>
      {text}
    </text>
  );
}

export function Shape(props: ShapeProps): ReactElement {
  const { kind, x, y, z, w, d, h, sh } = props;
  const f = boxFaces(x, y, z, w, d, h);
  const topC = P(x, y, f.z1);

  switch (kind) {
    case 'server': {
      const lines: ReactElement[] = [];
      const n = 3;
      for (let i = 0; i < n; i++) {
        const zz = z + (h * (i + 0.5)) / n;
        const a = P(f.x0 + 0.08, f.y1, zz), b = P(f.x1 - 0.28, f.y1, zz);
        lines.push(<line key={'l' + i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={sh.line} strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />);
        const led = P(f.x1 - 0.14, f.y1, zz);
        lines.push(<circle key={'d' + i} cx={led[0]} cy={led[1]} r={2.4} fill="#7CFFB2" className="iso-led" style={{ animationDelay: `${i * 0.4}s` }} />);
        const sep = P(f.x0, f.y1, z + (h * (i + 1)) / n);
        const sep2 = P(f.x1, f.y1, z + (h * (i + 1)) / n);
        if (i < n - 1) lines.push(<line key={'s' + i} x1={sep[0]} y1={sep[1]} x2={sep2[0]} y2={sep2[1]} stroke={STROKE} strokeWidth={0.8} />);
      }
      return <g><Box {...props} />{lines}</g>;
    }
    case 'db':
      return <Cylinder x={x} y={y} z={z} w={w} h={h} sh={sh} bands={2} />;
    case 'disk':
      return <Cylinder x={x} y={y} z={z} w={w} h={h} sh={sh} bands={0} />;
    case 'bucket':
      return (
        <g>
          <Cylinder x={x} y={y} z={z} w={w * 0.8} h={h} sh={sh} bands={1} flare={1.25} />
        </g>
      );
    case 'cache': {
      // lightning bolt on top
      const bolt = [[-0.08, -0.3], [0.12, -0.04], [0.0, -0.02], [0.08, 0.3], [-0.12, 0.04], [0.0, 0.02]];
      const p = bolt.map(([u, v]) => P(x + u, y + v, f.z1));
      return <g><Box {...props} /><polygon points={pts(p)} fill="#fff" opacity={0.92} /></g>;
    }
    case 'lb': {
      const arrows = [-0.3, 0, 0.3].map((dv, i) => {
        const a = P(x - 0.32, y, f.z1), b = P(x + 0.3, y + dv, f.z1);
        return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.9} />;
      });
      const dot = P(x - 0.32, y, f.z1);
      return <g><Box {...props} />{arrows}<circle cx={dot[0]} cy={dot[1]} r={3.5} fill="#fff" /></g>;
    }
    case 'gateway':
      return <g><Box {...props} /><TopGlyph x={x} y={y} z={f.z1} text="⇄" size={22} /></g>;
    case 'queue': {
      const segs = 4;
      const sw = w / segs;
      const els: ReactElement[] = [];
      for (let i = 0; i < segs; i++) {
        const cx = x - w / 2 + sw * (i + 0.5);
        els.push(<Box key={i} x={cx} y={y} z={z} w={sw * 0.86} d={d} h={h} sh={sh} />);
      }
      return <g>{els}</g>;
    }
    case 'cdn': {
      const p = P(x, y, f.z1);
      return (
        <g>
          <Box {...props} />
          <g transform={floorMatrix(p)}>
            <circle r={U * 0.26} fill="none" stroke="#fff" strokeWidth={2} />
            <ellipse rx={U * 0.11} ry={U * 0.26} fill="none" stroke="#fff" strokeWidth={1.6} />
            <line x1={-U * 0.26} x2={U * 0.26} y1={0} y2={0} stroke="#fff" strokeWidth={1.6} />
          </g>
        </g>
      );
    }
    case 'cloud': {
      const c = P(x, y, z + h * 0.55);
      const sh2 = P(x, y, z);
      const puffs: [number, number, number][] = [[-22, 6, 18], [0, -6, 24], [22, 4, 18], [10, 12, 16], [-10, 12, 16]];
      return (
        <g>
          <ellipse cx={sh2[0]} cy={sh2[1]} rx={U * 0.7} ry={U * 0.32} fill="rgba(0,0,0,0.12)" />
          {puffs.map(([dx, dy, r], i) => (
            <circle key={i} cx={c[0] + dx} cy={c[1] + dy} r={r} fill={i === 1 ? sh.top : sh.glow} stroke={STROKE} strokeWidth={0.6} />
          ))}
        </g>
      );
    }
    case 'container': {
      const ribs: ReactElement[] = [];
      for (let i = 1; i < 5; i++) {
        const t = i / 5;
        const a = P(f.x0 + w * t, f.y1, z + 0.06), b = P(f.x0 + w * t, f.y1, f.z1 - 0.06);
        ribs.push(<line key={'a' + i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={sh.line} strokeOpacity={0.4} strokeWidth={1.4} />);
        const c = P(f.x1, f.y0 + d * t, z + 0.06), e = P(f.x1, f.y0 + d * t, f.z1 - 0.06);
        ribs.push(<line key={'b' + i} x1={c[0]} y1={c[1]} x2={e[0]} y2={e[1]} stroke={sh.line} strokeOpacity={0.4} strokeWidth={1.4} />);
      }
      return <g><Box {...props} />{ribs}</g>;
    }
    case 'k8s': {
      const p = P(x, y, f.z1);
      const spokes = Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return <line key={i} x1={0} y1={0} x2={Math.cos(a) * U * 0.26} y2={Math.sin(a) * U * 0.26} stroke="#fff" strokeWidth={2} />;
      });
      return (
        <g>
          <Box {...props} />
          <g transform={floorMatrix(p)}>
            <circle r={U * 0.22} fill="none" stroke="#fff" strokeWidth={2.2} />
            {spokes}
            <circle r={4} fill="#fff" />
          </g>
        </g>
      );
    }
    case 'gpu': {
      const p1 = P(x - 0.25, y, f.z1), p2 = P(x + 0.25, y, f.z1);
      return (
        <g>
          <Box {...props} />
          {[p1, p2].map((p, i) => (
            <g key={i} transform={floorMatrix(p)}>
              <circle r={U * 0.17} fill={sh.right} stroke="#fff" strokeWidth={1.5} />
              <g className="iso-spin" style={{ transformOrigin: '0 0' }}>
                <line x1={-U * 0.14} x2={U * 0.14} y1={0} y2={0} stroke="#fff" strokeWidth={1.5} />
                <line y1={-U * 0.14} y2={U * 0.14} x1={0} x2={0} stroke="#fff" strokeWidth={1.5} />
              </g>
            </g>
          ))}
        </g>
      );
    }
    case 'llm': {
      const p = P(x, y, f.z1);
      return (
        <g>
          <Box {...props} />
          <g transform={floorMatrix(p)}>
            <path d="M0,-15 C2,-4 4,-2 15,0 C4,2 2,4 0,15 C-2,4 -4,2 -15,0 C-4,-2 -2,-4 0,-15Z" fill="#fff" className="iso-pulse" />
          </g>
          <text transform={leftFaceMatrix(P(f.x0 + 0.1, f.y1, z + h * 0.38))} fontSize={12} fontWeight={700} fill="#fff" fontFamily="JetBrains Mono, monospace" opacity={0.9}>LLM</text>
        </g>
      );
    }
    case 'vector': {
      const layers = 3;
      const lh = h / layers;
      const els: ReactElement[] = [];
      for (let i = 0; i < layers; i++) {
        els.push(<Box key={i} x={x} y={y} z={z + i * lh} w={w} d={d} h={lh * 0.7} sh={sh} />);
      }
      const dots: ReactElement[] = [];
      [-0.25, 0, 0.25].forEach((u) => [-0.25, 0, 0.25].forEach((v) => {
        const p = P(x + u, y + v, z + (layers - 1) * lh + lh * 0.7);
        dots.push(<circle key={`${u}${v}`} cx={p[0]} cy={p[1]} r={2.2} fill="#fff" />);
      }));
      return <g>{els}{dots}</g>;
    }
    case 'agent': {
      const headW = w * 0.62;
      const antenna = P(x, y, f.z1 + 0.42 + 0.3);
      const antBase = P(x, y, f.z1 + 0.42);
      const e1 = P(x - headW / 2 + 0.12, y + headW / 2, f.z1 + 0.22);
      const e2 = P(x - headW / 2 + 0.36, y + headW / 2, f.z1 + 0.22);
      return (
        <g>
          <Box {...props} />
          <Box x={x} y={y} z={f.z1} w={headW} d={headW} h={0.42} sh={sh} />
          <line x1={antBase[0]} y1={antBase[1]} x2={antenna[0]} y2={antenna[1]} stroke={sh.line} strokeWidth={2} />
          <circle cx={antenna[0]} cy={antenna[1]} r={4} fill="#7CFFB2" className="iso-led" />
          <circle cx={e1[0]} cy={e1[1]} r={3} fill="#fff" />
          <circle cx={e2[0]} cy={e2[1]} r={3} fill="#fff" />
        </g>
      );
    }
    case 'tool':
      return <g><Box {...props} /><TopGlyph x={x} y={y} z={f.z1} text="⚙" size={20} /></g>;
    case 'firewall': {
      const rows = 4;
      const els: ReactElement[] = [];
      for (let r = 1; r < rows; r++) {
        const zz = z + (h * r) / rows;
        const a = P(f.x1, f.y0, zz), b = P(f.x1, f.y1, zz);
        els.push(<line key={'r' + r} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={sh.line} strokeOpacity={0.5} strokeWidth={1.2} />);
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 1; c < 4; c++) {
          const off = r % 2 ? 0.5 : 0;
          const t = Math.min((c + off) / 4, 0.98);
          const a = P(f.x1, f.y0 + d * t, z + (h * r) / rows), b = P(f.x1, f.y0 + d * t, z + (h * (r + 1)) / rows);
          els.push(<line key={`c${r}${c}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={sh.line} strokeOpacity={0.5} strokeWidth={1.2} />);
        }
      }
      return <g><Box {...props} />{els}</g>;
    }
    case 'lock': {
      const a = P(x, y, f.z1);
      return (
        <g>
          <Box {...props} />
          <path d={`M ${a[0] - 11} ${a[1] - 2} L ${a[0] - 11} ${a[1] - 16} A 11 11 0 0 1 ${a[0] + 11} ${a[1] - 16} L ${a[0] + 11} ${a[1] - 2}`} fill="none" stroke={sh.line} strokeWidth={4} strokeLinecap="round" />
          <circle cx={a[0]} cy={a[1]} r={4} fill={sh.line} />
        </g>
      );
    }
    case 'browser':
    case 'monitor':
    case 'code':
    case 'phone':
    case 'doc': {
      const face = f.left;
      const tl = P(f.x0, f.y1, f.z1);
      const inner: ReactElement[] = [];
      const fw = w * U * 1; // width along x in face coords (approx unit length)
      const fh = h * U;
      if (kind === 'browser') {
        inner.push(<rect key="bar" x={0} y={0} width={fw} height={9} fill={sh.line} opacity={0.6} />);
        [6, 14, 22].forEach((cx, i) => inner.push(<circle key={'d' + i} cx={cx} cy={4.5} r={2.2} fill={['#ff6b6b', '#ffd166', '#06d6a0'][i]} />));
        [18, 28, 38].forEach((yy, i) => inner.push(<rect key={'t' + i} x={6} y={yy} width={fw * (i === 2 ? 0.4 : 0.75)} height={4} rx={2} fill="#fff" opacity={0.75} />));
      } else if (kind === 'monitor') {
        const chart = [[6, fh - 10], [16, fh - 18], [26, fh - 14], [36, fh - 26], [46, fh - 20], [fw - 6, fh - 32]];
        inner.push(<polyline key="c" points={chart.map((c) => c.join(',')).join(' ')} fill="none" stroke="#7CFFB2" strokeWidth={2.2} />);
        inner.push(<rect key="b" x={6} y={6} width={fw * 0.35} height={4} rx={2} fill="#fff" opacity={0.7} />);
      } else if (kind === 'code') {
        inner.push(<text key="t" x={fw / 2} y={fh / 2 + 5} fontSize={15} fill="#fff" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight={700}>{'</>'}</text>);
      } else if (kind === 'phone') {
        inner.push(<rect key="n" x={fw / 2 - 5} y={3} width={10} height={2.5} rx={1.2} fill="#000" opacity={0.4} />);
        [12, 20, 28].forEach((yy, i) => inner.push(<rect key={'t' + i} x={4} y={yy} width={fw - 8} height={4} rx={2} fill="#fff" opacity={0.7} />));
      } else {
        [8, 16, 24, 32].forEach((yy, i) => inner.push(<rect key={'t' + i} x={5} y={yy} width={fw * (i === 3 ? 0.45 : 0.8)} height={3} rx={1.5} fill={sh.line} opacity={0.55} />));
      }
      return (
        <g>
          <Box {...props} sh={kind === 'doc' ? { ...props.sh, left: '#f5f3ee', top: '#fff', right: '#d9d6cf' } : props.sh} />
          <g transform={leftFaceMatrix(tl)}>{inner}</g>
          {face && null}
        </g>
      );
    }
    case 'cpu': {
      const pins: ReactElement[] = [];
      for (let i = 1; i < 5; i++) {
        const t = i / 5;
        const a = P(f.x0 + w * t, f.y1, z), b = P(f.x0 + w * t, f.y1 + 0.12, z);
        pins.push(<line key={'p' + i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={sh.line} strokeWidth={2} />);
        const c = P(f.x1, f.y0 + d * t, z), e = P(f.x1 + 0.12, f.y0 + d * t, z);
        pins.push(<line key={'q' + i} x1={c[0]} y1={c[1]} x2={e[0]} y2={e[1]} stroke={sh.line} strokeWidth={2} />);
      }
      return <g>{pins}<Box {...props} /><TopGlyph x={x} y={y} z={f.z1} text="CPU" size={11} /></g>;
    }
    case 'pipeline': {
      const els: ReactElement[] = [<Box key="b" {...props} />];
      [-0.5, -0.1, 0.3].forEach((u, i) => {
        const a = P(x + u - 0.08, y - 0.16, f.z1), b = P(x + u + 0.1, y, f.z1), c = P(x + u - 0.08, y + 0.16, f.z1);
        els.push(<polyline key={i} points={pts([a, b, c])} fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />);
      });
      return <g>{els}</g>;
    }
    case 'user': {
      const base = P(x, y, z);
      const bodyTop = P(x, y, z + h * 0.62);
      const head = P(x, y, z + h * 0.86);
      const bw = U * 0.3;
      return (
        <g>
          <ellipse cx={base[0]} cy={base[1]} rx={bw * 1.1} ry={bw * 0.55} fill="rgba(0,0,0,0.13)" />
          <path d={`M ${base[0] - bw} ${base[1]} L ${bodyTop[0] - bw} ${bodyTop[1] + 8} Q ${bodyTop[0]} ${bodyTop[1] - 10} ${bodyTop[0] + bw} ${bodyTop[1] + 8} L ${base[0] + bw} ${base[1]} A ${bw} ${bw * 0.5} 0 0 1 ${base[0] - bw} ${base[1]} Z`}
            fill={sh.left} stroke={STROKE} strokeWidth={0.8} />
          <path d={`M ${base[0] + bw * 0.25} ${base[1] + bw * 0.45} L ${bodyTop[0] + bw * 0.25} ${bodyTop[1] + 4} Q ${bodyTop[0] + bw * 0.8} ${bodyTop[1]} ${bodyTop[0] + bw} ${bodyTop[1] + 8} L ${base[0] + bw} ${base[1]} Z`} fill={sh.right} opacity={0.8} />
          <circle cx={head[0]} cy={head[1]} r={U * 0.2} fill="#f4c7a1" stroke={STROKE} strokeWidth={0.8} />
          <path d={`M ${head[0] - U * 0.2} ${head[1] - 2} A ${U * 0.2} ${U * 0.2} 0 0 1 ${head[0] + U * 0.2} ${head[1] - 2} Q ${head[0]} ${head[1] - 6} ${head[0] - U * 0.2} ${head[1] - 2}Z`} fill="#3b2f2a" />
        </g>
      );
    }
    default:
      return <g><Box {...props} />{kind === 'box' ? null : null}<circle cx={topC[0]} cy={topC[1]} r={0} /></g>;
  }
}

/** Unused helper kept to show face matrices are available for custom glyphs */
export const _faces = { rightFaceMatrix };
