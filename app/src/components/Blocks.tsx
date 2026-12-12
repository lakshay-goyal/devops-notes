import { lazy, Suspense } from 'react';
import type { Block } from '../types';
import { Inline } from './Inline';
import CodeBlock from './CodeBlock';

const IsoScene = lazy(() => import('../iso/IsoScene'));

const CALLOUT_LABEL: Record<string, string> = {
  tip: 'Tip',
  warn: 'Watch out',
  sde: 'As an SDE',
  analogy: 'Think of it like',
  key: 'Key idea',
};

export function BlockView({ b }: { b: Block }) {
  switch (b.type) {
    case 'p':
      return <p><Inline text={b.text} /></p>;
    case 'h':
      return <h4 className="sub-h"><Inline text={b.text} /></h4>;
    case 'list': {
      const items = b.items.map((it, i) => <li key={i}><Inline text={it} /></li>);
      return b.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case 'code':
      return <CodeBlock code={b.code} lang={b.lang} title={b.title} />;
    case 'callout':
      return (
        <aside className={`callout ${b.tone}`}>
          <div className="callout-label">{b.title ?? CALLOUT_LABEL[b.tone]}</div>
          <div><Inline text={b.text} /></div>
        </aside>
      );
    case 'iso':
      return (
        <Suspense fallback={<div className="iso iso-loading">Loading diagram…</div>}>
          <IsoScene scene={b.scene} />
        </Suspense>
      );
    case 'table':
      return (
        <div className="table-wrap">
          <table>
            <thead><tr>{b.head.map((h, i) => <th key={i}><Inline text={h} /></th>)}</tr></thead>
            <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Inline text={c} /></td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    case 'compare':
      return (
        <div className="compare">
          {b.items.map((it, i) => (
            <div className="compare-col" key={i}>
              <div className="compare-title"><Inline text={it.title} /></div>
              <ul>{it.points.map((p, j) => <li key={j}><Inline text={p} /></li>)}</ul>
            </div>
          ))}
        </div>
      );
    default:
      return null;
  }
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return <>{blocks.map((b, i) => <BlockView key={i} b={b} />)}</>;
}
