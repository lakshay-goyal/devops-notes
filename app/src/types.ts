/* ============================================================
   Content schema. Every chapter file default-exports a Chapter.
   Inline text supports: `code`, **bold**, *italic*, [link](url)
   ============================================================ */

export type Track = 'devops' | 'sd' | 'ai';

/** Colour names available to the isometric engine. */
export type IsoColor =
  | 'blue' | 'green' | 'teal' | 'orange' | 'purple'
  | 'red' | 'slate' | 'yellow' | 'pink' | 'indigo';

/**
 * Shapes the isometric engine knows how to draw.
 * Pick the closest real-world thing; `box` is a generic fallback.
 */
export type IsoKind =
  | 'user'       // a person
  | 'browser'    // a standing screen / web client
  | 'phone'      // mobile client
  | 'server'     // rack server (app server, API, worker)
  | 'db'         // cylinder database
  | 'cache'      // fast in-memory store (Redis)
  | 'lb'         // load balancer / router
  | 'gateway'    // API gateway / ingress / proxy
  | 'queue'      // message queue / topic / log
  | 'cdn'        // edge node / CDN POP
  | 'cloud'      // the internet / a cloud provider
  | 'container'  // a container / pod
  | 'k8s'        // cluster control plane / orchestrator
  | 'disk'       // block disk / volume
  | 'bucket'     // object storage bucket (S3)
  | 'gpu'        // GPU / accelerator box
  | 'llm'        // a language model
  | 'vector'     // vector database / embeddings index
  | 'agent'      // AI agent / orchestrator brain
  | 'tool'       // a tool / external API an agent calls
  | 'firewall'   // firewall / WAF / security boundary
  | 'lock'       // secret / vault / auth / lock service
  | 'code'       // source code / repo / script
  | 'pipeline'   // CI/CD pipeline / build machine
  | 'monitor'    // dashboards / metrics / observability
  | 'doc'        // document / file / config / message
  | 'cpu'        // CPU / chip / process
  | 'box';       // generic box

export interface IsoNode {
  id: string;
  kind: IsoKind;
  /** grid position. x grows to bottom-right, y grows to bottom-left. Keep within 0..10. */
  x: number;
  y: number;
  /** height offset (stack nodes on top of others). default 0 */
  z?: number;
  label: string;
  /** small second line under the label */
  sub?: string;
  color?: IsoColor;
  /** shown in the info panel when the reader clicks the node */
  desc?: string;
  /** step index (0-based) at which this node first appears. default 0 */
  appear?: number;
  /** step index at which it disappears (exclusive). */
  vanish?: number;
  /** size multiplier, default 1 */
  scale?: number;
}

export interface IsoEdge {
  from: string;
  to: string;
  dashed?: boolean;
  label?: string;
  /** step index at which the edge appears (default: when both ends visible) */
  appear?: number;
}

/** A floor area, e.g. a VPC, region, availability zone, cluster or shard. */
export interface IsoZone {
  id: string;
  x: number;
  y: number;
  w: number; // along x
  d: number; // along y
  label: string;
  color?: IsoColor;
  appear?: number;
  vanish?: number;
}

/** Animated packet travelling between two nodes during a step. */
export interface IsoFlow {
  from: string;
  to: string;
  label?: string;
  color?: IsoColor;
  /** seconds for one trip, default 1.6 */
  speed?: number;
}

export interface IsoBadge {
  node: string;
  text: string;
  tone?: 'good' | 'bad' | 'info' | 'warn';
}

export interface IsoStep {
  title: string;
  /** 1–3 sentences explaining what happens in this step */
  text: string;
  /** nodes to highlight; everything else is dimmed */
  focus?: string[];
  /** packets that move during this step */
  flows?: IsoFlow[];
  /** small tags floating above nodes */
  badges?: IsoBadge[];
  /** nodes that are failed / down in this step (drawn red with a cross) */
  down?: string[];
}

export interface IsoScene {
  title: string;
  caption?: string;
  nodes: IsoNode[];
  edges?: IsoEdge[];
  zones?: IsoZone[];
  steps: IsoStep[];
}

export type CalloutTone = 'tip' | 'warn' | 'sde' | 'analogy' | 'key';

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'code'; lang: string; code: string; title?: string }
  | { type: 'callout'; tone: CalloutTone; title?: string; text: string }
  | { type: 'iso'; scene: IsoScene }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'compare'; items: { title: string; points: string[] }[] };

export interface Topic {
  title: string;
  optional?: boolean;
  /** the exact sub-topic names from the roadmap */
  subtopics: string[];
  blocks: Block[];
}

export interface Chapter {
  slug: string;
  track: Track;
  /** 1-based position in its track (matches roadmap phase number) */
  order: number;
  title: string;
  why: string;
  level: string;
  duration: string;
  /** 2–4 sentence plain-English summary shown at the top */
  tldr: string;
  /** optional everyday analogy for the whole chapter */
  analogy?: string;
  topics: Topic[];
  /** "How you use this as an SDE" section */
  sde: string[];
  project: string;
  tools: string;
}
