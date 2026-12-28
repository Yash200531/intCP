import type { CSSProperties } from 'react';
import {
  Bell,
  Bookmark,
  Braces,
  Clapperboard,
  Code,
  FileText,
  Flag,
  FolderOpen,
  Gauge,
  Hash,
  Layers,
  Lightbulb,
  ListChecks,
  Mail,
  Search,
  Terminal,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export type PilotProblem = {
  slug: string;
  label: string;
  title: string;
  number: number;
  difficulty: string;
  statement: string;
  intuition: string;
  approachTitle: string;
  approachText: string;
  patternName: string;
  patternDesc: string;
  tags: string[];
  manimSeconds: number | null;
};

export type PilotCollection = {
  id: string;
  name: string;
  description: string;
  count: number;
  firstSlug: string | null;
};

export type SearchProblem = {
  slug: string;
  title: string;
  number: number;
  difficulty: string;
  tags: string[];
};

export const ACCENTS = [
  { id: 'ember', name: 'Ember', desc: 'Warm orange', swatch: '#f1601f' },
  { id: 'rose', name: 'Rose', desc: 'Pink and coral', swatch: '#f43f5e' },
  { id: 'sky', name: 'Sky', desc: 'Clear blue', swatch: '#0284c7' },
  { id: 'jade', name: 'Jade', desc: 'Fresh green', swatch: '#059669' },
  { id: 'graphite', name: 'Graphite', desc: 'No hue at all', swatch: '#525252' },
] as const;
export type AccentId = (typeof ACCENTS)[number]['id'];

const AVATAR_COLORS = ['#b45309', '#0369a1', '#047857', '#7c3aed', '#be123c', '#a16207', '#0e7490', '#4d7c0f'];

export function Avatar({ name, className = '', style }: { name: string; className?: string; style?: CSSProperties }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      className={`a1-avatar ${className}`}
      style={{ background: AVATAR_COLORS[hash % AVATAR_COLORS.length], ...style }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 24 18" fill="none" aria-hidden="true">
      <path d="M2.5 15.5 A9.5 9.5 0 0 1 21.5 15.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <circle cx="12" cy="15.5" r="2.6" fill="var(--a1-accent)" />
    </svg>
  );
}

export const QUOTE_LINES: Record<string, string> = {
  'two-pointers': '“Two ends walk towards each other until the answer has nowhere left to hide.”',
  'sliding-window': '“Keep a window that is always valid, and let the right edge do the asking.”',
  'linked-list': '“Pointer surgery is just disciplined rewiring — save the next node before you move.”',
  'hash-maps-counting': '“Store what you have seen, so the complement is never more than a lookup away.”',
  'stacks-queues-design': '“LIFO and FIFO are moods: know which queue your problem is standing in.”',
  'trees-traversal': '“Every tree problem is a root, two subtrees, and the patience to combine them.”',
  strings: '“Text problems reward the careful scan: filter, count, then match.”',
  'binary-search-sorting': '“Halve the space until the boundary is the only thing left to decide.”',
  'math-bits': '“Digits and bits hide arithmetic in plain sight — write the number two ways.”',
};

export type MarqueeItem = { icon: LucideIcon; label: string };

export const MARQUEE_ROWS: MarqueeItem[][] = [
  [
    { icon: Braces, label: 'Java solutions' },
    { icon: Code, label: 'C++ solutions' },
    { icon: Clapperboard, label: 'Manim scenes' },
    { icon: Terminal, label: 'Playground' },
    { icon: FolderOpen, label: 'Collections' },
    { icon: Bookmark, label: 'Saved problems' },
  ],
  [
    { icon: Mail, label: 'Support inbox' },
    { icon: FileText, label: 'Further Reading' },
    { icon: ListChecks, label: 'Dry runs' },
    { icon: Hash, label: 'Pattern tags' },
    { icon: Search, label: 'Instant search' },
    { icon: Lightbulb, label: 'Hints first' },
  ],
  [
    { icon: Gauge, label: 'Complexity notes' },
    { icon: Flag, label: 'Pitfalls' },
    { icon: Layers, label: 'Approach steps' },
    { icon: Users, label: 'Multiple approaches' },
    { icon: Bell, label: 'Opt-in reply alerts' },
    { icon: Zap, label: 'Zero video files' },
  ],
];

export type AccessCell = 'included' | 'dash' | string;
export const COMPARE_GROUPS: { label: string; rows: { feature: string; guest: AccessCell; member: AccessCell; support: AccessCell }[] }[] = [
  {
    label: 'Learning',
    rows: [
      { feature: 'Walkthroughs', guest: 'included', member: 'included', support: 'included' },
      { feature: 'Manim scenes', guest: 'included', member: 'included', support: 'included' },
      { feature: 'Java & C++ solutions', guest: 'included', member: 'included', support: 'included' },
      { feature: 'Further Reading', guest: 'included', member: 'included', support: 'included' },
    ],
  },
  {
    label: 'Practice',
    rows: [
      { feature: 'Collections & search', guest: 'included', member: 'included', support: 'included' },
      { feature: 'Saved problems in Yours', guest: 'dash', member: 'included', support: 'included' },
      { feature: 'Playground in your browser', guest: 'dash', member: 'included', support: 'included' },
    ],
  },
  {
    label: 'Account & help',
    rows: [
      { feature: 'Support inbox', guest: 'dash', member: 'included', support: 'included' },
      { feature: 'Header announcements', guest: 'dash', member: 'included', support: 'included' },
      { feature: 'Reply copy mail', guest: 'dash', member: 'Opt-in', support: 'included' },
    ],
  },
];

export const FAQS = [
  {
    q: 'Is intCP free to browse?',
    a: 'Yes. Every walkthrough, Manim scene and solution is open to guests — no account and no card. An account only adds saving problems, the playground, the support inbox and announcements.',
  },
  {
    q: 'Do I need an account to save a problem?',
    a: 'Yes — saved problems live in your Yours area, so they need an account to belong to. Browsing, reading and watching never ask you to sign in.',
  },
  {
    q: 'Why are the Manim scenes drawn in my browser?',
    a: 'So no video files are stored or sent. Each scene is recreated live on your device, which keeps pages light on the server and works the same on phone and desktop. You can browse them all on the Manim page.',
  },
  {
    q: 'Which languages are covered?',
    a: 'Every walkthrough shows Java and C++, with the reasoning attached to the approach. The playground runs full Java programs with Scanner input, right in your browser.',
  },
  {
    q: 'What changes when I sign in?',
    a: 'You can save problems to revisit, run code in the playground, write to the support inbox from Yours, and see header announcements. Learning itself never sits behind the sign-in.',
  },
  {
    q: 'How do I get help mid-problem?',
    a: 'Write from your Yours inbox or to help@intcp.online. Playground issue reports attach your code, input and output automatically, and reply copy mail is opt-in per issue — resolved mail always arrives.',
  },
];
