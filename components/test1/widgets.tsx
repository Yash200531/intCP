'use client';

/* Interactive pilot widgets: workspace mock, search demo, Manim stage,
   guest-gate switches, and the three workflow cards. */

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  Clapperboard,
  Copy,
  FileText,
  Hash,
  Inbox,
  Lock,
  MessagesSquare,
  Pause,
  Pin,
  Play,
  Plus,
  Search,
  ThumbsUp,
  UserCheck,
  X,
} from 'lucide-react';
import { Avatar, type PilotCollection, type PilotProblem, type SearchProblem } from './pilotData';

/* ---------------- Workspace mock (hero) ---------------- */

export function WorkspaceMock({
  picks,
  collections,
  walkthroughCount,
  active,
  onSelect,
}: {
  picks: PilotProblem[];
  collections: PilotCollection[];
  walkthroughCount: number;
  active: number;
  onSelect: (i: number) => void;
}) {
  const p = picks[active];
  return (
    <div className="a1-mock" role="group" aria-label="intCP walkthrough workspace preview">
      <div className="a1-mock-side">
        <div className="a1-mock-ws">
          <span className="a1-mock-ws-badge">{'{ }'}</span>
          intCP
          <ChevronDown size={15} style={{ color: 'var(--a1-muted)' }} aria-hidden="true" />
        </div>
        <Link href="/problems" className="a1-mock-search" aria-label="Search problems">
          <Search size={15} aria-hidden="true" />
          <span>Search problems</span>
          <kbd>⌘K</kbd>
        </Link>
        <div className="a1-mock-navrow">
          <Inbox size={16} aria-hidden="true" /> Revision queue
          <span className="a1-mock-count">{picks.length}</span>
        </div>
        <div className="a1-mock-navrow">
          <MessagesSquare size={16} aria-hidden="true" /> Walkthroughs
          <span className="a1-mock-count">{walkthroughCount}</span>
        </div>
        <div className="a1-mock-navrow">
          <Bookmark size={16} aria-hidden="true" /> Saved
          <span className="a1-mock-count">2</span>
        </div>
        <div className="a1-mock-label">
          <span>Collections</span>
          <Link href="/collections" aria-label="See all collections"><Plus size={15} aria-hidden="true" /></Link>
        </div>
        {picks.map((pick, i) => (
          <button
            key={pick.slug}
            type="button"
            className={`a1-chan${i === active ? ' a1-on' : ''}`}
            aria-pressed={i === active}
            onClick={() => onSelect(i)}
          >
            <Hash size={15} style={{ color: 'var(--a1-muted)' }} aria-hidden="true" />
            {pick.label}
            {(i === 1 || i === 3) && <span className="a1-unread" aria-hidden="true" />}
          </button>
        ))}
        <div className="a1-mock-label"><span>Patterns</span></div>
        {collections.slice(0, 3).map((c, i) => (
          <div key={c.id} className="a1-person">
            <Avatar name={c.name} />
            <span>{c.name}</span>
            <span className={`a1-dot ${i < 2 ? 'a1-dot-on' : 'a1-dot-off'}`} aria-hidden="true" />
          </div>
        ))}
      </div>

      <div className="a1-mock-main">
        <div className="a1-mock-head">
          <Hash size={17} aria-hidden="true" />
          <div>
            <div className="a1-mock-title">{p.label}</div>
            <div className="a1-mock-subtitle">#{p.number} · {p.title} · {p.difficulty}</div>
          </div>
          <div className="a1-avatar-stack" aria-hidden="true">
            <Avatar name="Intuition" />
            <Avatar name="Dry Run" />
            <Avatar name="Approach" />
          </div>
        </div>

        <div className="a1-msg">
          <Avatar name="Problem Statement" className="a1-msg-av" />
          <div>
            <span className="a1-msg-name">Problem statement<span className="a1-msg-time">9:41</span></span>
            <p className="a1-msg-text">{p.statement}</p>
            <div className="a1-doc-chip">
              <span className="a1-doc-ic"><FileText size={15} aria-hidden="true" /></span>
              <span>
                <strong>{p.approachTitle}</strong>
                <small>Walkthrough · Java + C++ · {p.difficulty}</small>
              </span>
            </div>
          </div>
        </div>

        <div className="a1-msg">
          <Avatar name="Dry Run" className="a1-msg-av" />
          <div>
            <span className="a1-msg-name">Dry run<span className="a1-msg-time">9:44</span></span>
            <p className="a1-msg-text">{p.intuition}</p>
            <div className="a1-react-row">
              <span className="a1-react a1-hot"><ThumbsUp size={13} aria-hidden="true" /> 3</span>
              <span className="a1-react"><Check size={13} aria-hidden="true" /> 2</span>
            </div>
          </div>
        </div>

        <div className="a1-msg">
          <Avatar name="Approach" className="a1-msg-av" />
          <div>
            <span className="a1-msg-name">Approach<span className="a1-msg-time">9:46</span></span>
            <p className="a1-msg-text">{p.approachText}</p>
            <div className="a1-decided-pill">
              <Check size={14} aria-hidden="true" /> Pattern: {p.patternName}
            </div>
          </div>
        </div>

        <div className="a1-mock-input" aria-hidden="true">
          <span>Ask about this pattern…</span>
          <span><Plus size={16} /><Bell size={16} /></span>
        </div>
      </div>

      <div className="a1-mock-details">
        <h4>Details</h4>
        <div className="a1-d-label"><span>About</span></div>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--a1-muted)' }}>{p.patternDesc}</p>
        <div className="a1-d-label"><span>Pinned</span></div>
        <div className="a1-pin-row">
          <BookOpen size={16} style={{ color: 'var(--a1-muted)', flex: 'none' }} aria-hidden="true" />
          <span>
            <strong>Java + C++ solutions</strong>
            <small>#{p.number} · {p.difficulty}</small>
          </span>
        </div>
        <div className="a1-pin-row">
          <Clapperboard size={16} style={{ color: 'var(--a1-muted)', flex: 'none' }} aria-hidden="true" />
          <span>
            <strong>Manim scene</strong>
            <small>{p.manimSeconds ? `Drawn live · ${p.manimSeconds}s` : 'Drawn live in your browser'}</small>
          </span>
        </div>
        <div className="a1-d-label"><span>Patterns</span><span>{p.tags.length}</span></div>
        {p.tags.map((t) => (
          <div key={t} className="a1-tag-row">
            <Avatar name={t} />
            <span>{t}</span>
            <span className="a1-dot a1-dot-on" aria-hidden="true" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Search demo (features) ---------------- */

export function SearchDemo({ index }: { index: SearchProblem[] }) {
  const [query, setQuery] = useState('');
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return index.slice(0, 3);
    return index
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          String(p.number) === q.replace('#', '') ||
          p.tags.some((t) => t.toLowerCase().includes(q)) ||
          p.difficulty.toLowerCase() === q,
      )
      .slice(0, 5);
  }, [query, index]);

  return (
    <div>
      <div className="a1-search-input">
        <Search size={16} style={{ color: 'var(--a1-muted)', flex: 'none' }} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search number, name, pattern or tag…"
          aria-label="Try searching intCP problems"
        />
      </div>
      <div style={{ marginTop: 8 }}>
        {results.length > 0 ? (
          results.map((p) => (
            <Link key={p.slug} href={`/problems/${p.slug}`} className="a1-search-result">
              <Hash size={14} style={{ color: 'var(--a1-muted)' }} aria-hidden="true" />
              <span>#{p.number} {p.title}</span>
              <small>{p.tags[0] ?? p.difficulty}</small>
            </Link>
          ))
        ) : (
          <p style={{ margin: 0, padding: '12px 12px', color: 'var(--a1-muted)', fontSize: 14 }}>
            Nothing matched “{query}” — try a number, a pattern, or “easy”.
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------------- Manim stage demo (features) ---------------- */

const BAR_HEIGHTS = [34, 58, 26, 72, 44, 88, 38, 64];
const STAGE_STEPS = [
  'Two pointers start at both ends of the array.',
  'The left pointer asks: have I seen the complement?',
  'Not yet — store this value and move on.',
  'The right pointer checks its complement too.',
  'A stored match means the pair is complete.',
  'Return both indices — one pass, no rescanning.',
  'The pattern: remember first, look up second.',
  'Tomorrow the same idea opens a new door.',
];

export function ManimStage({ title }: { title: string }) {
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setStep((s) => (s + 1) % STAGE_STEPS.length), 900);
    return () => clearInterval(id);
  }, [playing]);

  return (
    <div className="a1-stage">
      <div className="a1-bars" aria-hidden="true">
        {BAR_HEIGHTS.map((h, i) => (
          <span
            key={i}
            className={`a1-bar${playing && i === step ? ' a1-bar-active' : ''}`}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <div className="a1-stage-controls">
        <button
          type="button"
          className="a1-play-btn"
          aria-label={playing ? 'Pause scene preview' : 'Play scene preview'}
          aria-pressed={playing}
          onClick={() => setPlaying((v) => !v)}
        >
          {playing ? <Pause size={13} fill="currentColor" aria-hidden="true" /> : <Play size={13} fill="currentColor" aria-hidden="true" />}
        </button>
        <p className="a1-stage-caption" aria-live="polite">
          <strong style={{ color: 'var(--a1-ink)' }}>{title}.</strong>{' '}
          {playing ? STAGE_STEPS[step] : 'A tiny two-pointer preview — press play.'}
        </p>
      </div>
    </div>
  );
}

/* ---------------- Guest-gate switches (features) ---------------- */

const GATES = [
  { icon: Lock, title: 'Solutions wait for your attempt', sub: 'Hints and the dry run come first' },
  { icon: Clapperboard, title: 'Manim before code', sub: 'Watch the idea move first' },
  { icon: UserCheck, title: 'Playground & saves need an account', sub: 'Guests browse everything freely' },
  { icon: Bell, title: 'Reply copy mail', sub: 'Opt-in per issue, off by default' },
];

export function GateSwitches() {
  const [on, setOn] = useState<boolean[]>([true, true, true, false]);
  return (
    <div>
      {GATES.map((g, i) => (
        <div key={g.title} className="a1-switch-row">
          <div className="a1-sw-text">
            <g.icon size={17} style={{ color: 'var(--a1-accent-ink)', flex: 'none' }} aria-hidden="true" />
            <span>
              <strong>{g.title}</strong>
              <small>{g.sub}</small>
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={on[i]}
            aria-label={g.title}
            className={`a1-switch${on[i] ? ' a1-on' : ''}`}
            onClick={() => setOn((prev) => prev.map((v, j) => (j === i ? !v : v)))}
          >
            <span />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Workflow widgets ---------------- */

export function OpenWalkthroughWidget({ pick, walkthroughCount }: { pick: PilotProblem; walkthroughCount: number }) {
  const [chips, setChips] = useState<string[]>([...pick.tags, pick.difficulty]);
  const [copied, setCopied] = useState(false);
  const url = `intcp.online/problems/${pick.slug}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`https://${url}`);
    } catch {
      /* clipboard unavailable — the label still confirms the intent */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="a1-widget-card">
      <h4>Open a walkthrough</h4>
      <p className="a1-w-sub">This is the page you land on — approach first, code second.</p>
      <div className="a1-chip-row">
        {chips.length > 0 ? (
          chips.map((c) => (
            <span key={c} className="a1-chip">
              {c}
              <button type="button" aria-label={`Remove ${c}`} onClick={() => setChips((prev) => prev.filter((x) => x !== c))}>
                <X size={13} aria-hidden="true" />
              </button>
            </span>
          ))
        ) : (
          <span style={{ color: 'var(--a1-muted)', fontSize: 13.5 }}>Add a pattern or tag…</span>
        )}
      </div>
      <div className="a1-field-row">
        <span className="a1-field-label">Access</span>
        <span style={{ fontWeight: 550 }}>Anyone — no sign-in</span>
      </div>
      <div className="a1-link-row">
        <Copy size={14} aria-hidden="true" />
        <span>{url}</span>
        <button type="button" className="a1-copy-btn" onClick={copyLink}>
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      <Link href={`/problems/${pick.slug}`} className="a1-widget-cta">
        Open walkthrough <ArrowRight size={16} aria-hidden="true" />
      </Link>
      <div className="a1-float-badge" aria-hidden="true">
        <span className="a1-avatar-stack">
          <Avatar name="Two Pointers" />
          <Avatar name="Hash Maps" />
          <Avatar name="Trees" />
        </span>
        {walkthroughCount} walkthroughs live
      </div>
    </div>
  );
}

export function OrganizeWidget({ collections }: { collections: PilotCollection[] }) {
  const max = Math.max(...collections.map((c) => c.count), 1);
  const [pinned, setPinned] = useState<Record<string, boolean>>(() => ({
    [collections[3]?.id ?? '']: true,
  }));
  const groups: { label: string; items: PilotCollection[] }[] = [
    { label: 'Collections', items: [collections[3], collections[0]].filter(Boolean) as PilotCollection[] },
    { label: 'Patterns', items: [collections[5], collections[6]].filter(Boolean) as PilotCollection[] },
  ];
  const focus = collections[3];

  return (
    <div className="a1-widget-card">
      {groups.map((g) => (
        <div key={g.label}>
          <div className="a1-group-label">{g.label}</div>
          {g.items.map((c) => (
            <div key={c.id} className="a1-list-row" style={{ paddingLeft: 6, paddingRight: 6 }}>
              <span className="a1-list-ic"><Hash size={15} aria-hidden="true" /></span>
              <span style={{ minWidth: 0 }}>
                <strong>{c.name}</strong>
                <small>{c.count} walkthroughs</small>
              </span>
              <button
                type="button"
                className={`a1-pin-btn${pinned[c.id] ? ' a1-pinned' : ''}`}
                aria-pressed={Boolean(pinned[c.id])}
                aria-label={pinned[c.id] ? `Unpin ${c.name}` : `Pin ${c.name}`}
                onClick={() => setPinned((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
              >
                <Pin size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ))}
      {focus && (
        <div style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--a1-muted)' }}>
            <span>{focus.name} progress</span>
            <span>{focus.count}/{max}</span>
          </div>
          <div className="a1-progress" role="progressbar" aria-valuenow={focus.count} aria-valuemin={0} aria-valuemax={max} aria-label={`${focus.name} walkthroughs`}>
            <span style={{ width: `${Math.round((focus.count / max) * 100)}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}

const LOCK_ITEMS = ['Name the pattern out loud', 'Write the dry run by hand', 'Then read the Java & C++'];

export function LockPatternWidget({ patternName }: { patternName: string }) {
  const [done, setDone] = useState<boolean[]>([true, true, false]);
  return (
    <div className="a1-widget-card">
      <span className="a1-decision-chip"><Check size={13} aria-hidden="true" /> Pattern locked</span>
      <h4>{patternName} — ready to recognise</h4>
      <div className="a1-owner-row">
        <Avatar name="intCP" />
        <span>
          <strong style={{ fontSize: 13.5 }}>intCP walkthrough</strong>
          <small>Due on your next revision</small>
        </span>
      </div>
      {LOCK_ITEMS.map((item, i) => (
        <button
          key={item}
          type="button"
          className={`a1-check-item${done[i] ? ' a1-done' : ''}`}
          aria-pressed={done[i]}
          onClick={() => setDone((prev) => prev.map((v, j) => (j === i ? !v : v)))}
        >
          <span className="a1-check-box">{done[i] && <Check size={13} strokeWidth={3} aria-hidden="true" />}</span>
          <span className="a1-check-text">{item}</span>
        </button>
      ))}
      <div className="a1-widget-foot">
        <span>Locked in {patternName}</span>
        <span>Review reminder set</span>
      </div>
    </div>
  );
}
