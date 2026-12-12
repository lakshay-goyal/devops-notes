import type { IsoColor, IsoKind } from '../types';

/** pixels per grid unit */
export const U = 46;
const C30 = 0.8660254;

export type Pt = [number, number];

/** grid (x, y, z) -> screen point */
export function P(x: number, y: number, z = 0): Pt {
  return [(x - y) * U * C30, (x + y) * U * 0.5 - z * U];
}

export const pts = (a: Pt[]) => a.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

const BASE: Record<IsoColor, string> = {
  blue: '#4f7cff',
  green: '#2fb07a',
  teal: '#16a6ad',
  orange: '#f08a3c',
  purple: '#8b5cf6',
  red: '#e5484d',
  slate: '#64748b',
  yellow: '#e2b21f',
  pink: '#e05fa0',
  indigo: '#5b5bd6',
};

function hexToRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(h: string, target: number, amt: number) {
  const [r, g, b] = hexToRgb(h);
  const m = (c: number) => Math.round(c + (target - c) * amt);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

export interface Shades {
  base: string;
  top: string;
  left: string;
  right: string;
  line: string;
  glow: string;
}
export function shades(c: IsoColor = 'blue'): Shades {
  const base = BASE[c] ?? BASE.blue;
  return {
    base,
    top: mix(base, 255, 0.38),
    left: base,
    right: mix(base, 0, 0.28),
    line: mix(base, 0, 0.5),
    glow: mix(base, 255, 0.6),
  };
}
export const colorHex = (c: IsoColor = 'blue') => BASE[c] ?? BASE.blue;

/** Default colour + footprint/height per kind */
export const KIND_META: Record<IsoKind, { color: IsoColor; w: number; d: number; h: number }> = {
  user: { color: 'orange', w: 0.6, d: 0.6, h: 1.0 },
  browser: { color: 'slate', w: 1.0, d: 0.14, h: 0.8 },
  phone: { color: 'slate', w: 0.45, d: 0.1, h: 0.8 },
  server: { color: 'blue', w: 0.9, d: 0.9, h: 1.25 },
  db: { color: 'green', w: 0.9, d: 0.9, h: 1.0 },
  cache: { color: 'red', w: 0.85, d: 0.85, h: 0.55 },
  lb: { color: 'teal', w: 1.1, d: 1.1, h: 0.32 },
  gateway: { color: 'indigo', w: 1.0, d: 0.8, h: 0.75 },
  queue: { color: 'yellow', w: 1.7, d: 0.6, h: 0.42 },
  cdn: { color: 'teal', w: 0.8, d: 0.8, h: 0.7 },
  cloud: { color: 'slate', w: 1.4, d: 1.0, h: 0.9 },
  container: { color: 'blue', w: 0.75, d: 0.75, h: 0.65 },
  k8s: { color: 'indigo', w: 1.0, d: 1.0, h: 0.85 },
  disk: { color: 'slate', w: 0.8, d: 0.8, h: 0.35 },
  bucket: { color: 'orange', w: 0.9, d: 0.9, h: 0.8 },
  gpu: { color: 'green', w: 1.15, d: 0.85, h: 0.36 },
  llm: { color: 'purple', w: 1.0, d: 1.0, h: 1.0 },
  vector: { color: 'pink', w: 0.95, d: 0.95, h: 0.75 },
  agent: { color: 'purple', w: 0.8, d: 0.8, h: 0.75 },
  tool: { color: 'slate', w: 0.65, d: 0.65, h: 0.5 },
  firewall: { color: 'red', w: 0.3, d: 1.4, h: 0.95 },
  lock: { color: 'yellow', w: 0.7, d: 0.7, h: 0.55 },
  code: { color: 'slate', w: 0.9, d: 0.12, h: 0.85 },
  pipeline: { color: 'blue', w: 1.7, d: 0.6, h: 0.38 },
  monitor: { color: 'slate', w: 1.1, d: 0.12, h: 0.85 },
  doc: { color: 'slate', w: 0.62, d: 0.08, h: 0.8 },
  cpu: { color: 'slate', w: 0.85, d: 0.85, h: 0.2 },
  box: { color: 'slate', w: 0.9, d: 0.9, h: 0.8 },
};

/** Box faces for a footprint centred at (x, y) */
export function boxFaces(x: number, y: number, z: number, w: number, d: number, h: number) {
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2, z1 = z + h;
  return {
    top: [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
    right: [P(x1, y0, z), P(x1, y1, z), P(x1, y1, z1), P(x1, y0, z1)],
    left: [P(x0, y1, z), P(x1, y1, z), P(x1, y1, z1), P(x0, y1, z1)],
    x0, x1, y0, y1, z1,
  };
}

/** SVG matrix that lays content flat on the floor (top face) at point p. */
export const floorMatrix = (p: Pt, s = 1) =>
  `matrix(${0.866 * s},${0.5 * s},${-0.866 * s},${0.5 * s},${p[0]},${p[1]})`;
/** SVG matrix for the front-left face (plane y = const), text runs along +x. */
export const leftFaceMatrix = (p: Pt, s = 1) => `matrix(${0.866 * s},${0.5 * s},0,${s},${p[0]},${p[1]})`;
/** SVG matrix for the front-right face (plane x = const), text runs along -y. */
export const rightFaceMatrix = (p: Pt, s = 1) => `matrix(${0.866 * s},${-0.5 * s},0,${s},${p[0]},${p[1]})`;
