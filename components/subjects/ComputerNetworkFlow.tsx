'use client';

/**
 * ComputerNetworkFlow — the Computer Network landing, designed as a live
 * packet graph you can step through:
 *  - an ambient constellation field with packets travelling the edges,
 *  - "one request, end to end": a steppable journey (type → DNS → TCP
 *    handshake → TLS → HTTP GET → response) with the packet moving hop by hop,
 *  - a clickable layer stack and a TCP vs UDP comparison toggle,
 *  - the 9 planned topics as hops on a route, each openable in place.
 * Lessons stay honestly "Planned". No teaching content is claimed finished.
 */

import { useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  Lock,
  Monitor,
  Network,
  RotateCcw,
  Server,
  ShieldCheck,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Subject } from '@/lib/subjects';
import styles from './ComputerNetworkFlow.module.css';

const GITHUB_ISSUES_URL = 'https://github.com/Yash200531/intCP/issues';
const focusClass =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2';

const btn =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-pill px-4 text-sm font-medium transition-transform active:scale-95';

/* ------------------------------------------------------------------ */
/* One-request journey                                                 */
/* ------------------------------------------------------------------ */

interface JourneyStep {
  node: number; // 0 browser, 1 DNS, 2 internet, 3 server
  packetLeft: string;
  layer: string;
  title: string;
  body: string;
  bytes: string;
}

const NODE_LABELS = ['Your browser', 'DNS resolver', 'The internet', 'Server'];
const NODE_ICONS: LucideIcon[] = [Monitor, Globe, Network, Server];

const STEPS: JourneyStep[] = [
  {
    node: 0,
    packetLeft: '6%',
    layer: 'Application',
    title: 'You type intcp.online and press Enter',
    body: 'The browser hears a name, not an address. Before anything can travel, that name has to become an IP — and a reliable path has to exist for the bytes.',
    bytes: 'a hostname · port 443 for HTTPS',
  },
  {
    node: 1,
    packetLeft: '31%',
    layer: 'DNS — the helper',
    title: 'DNS resolves the name to an IP',
    body: 'The browser asks its resolver: “who is intcp.online?” Caches answer first; otherwise the query climbs from a recursive resolver to authoritative servers until an address (here, a documentation-range example) comes back.',
    bytes: 'query: intcp.online → 203.0.113.10',
  },
  {
    node: 2,
    packetLeft: '58%',
    layer: 'Transport · TCP',
    title: 'TCP handshake: SYN → SYN-ACK → ACK',
    body: 'Three short segments agree on starting sequence numbers and confirm both sides can hear each other. From here the connection is ordered and reliable — TCP will retransmit anything lost.',
    bytes: 'segments: SYN · SYN-ACK · ACK',
  },
  {
    node: 3,
    packetLeft: '88%',
    layer: 'Security · TLS',
    title: 'TLS handshake: prove identity, agree secrets',
    body: 'The server presents its certificate; the two sides negotiate encryption and derive session keys that never cross the wire in plain form. Now everything after this is sealed.',
    bytes: 'certificate + key exchange · encrypted tunnel ready',
  },
  {
    node: 3,
    packetLeft: '88%',
    layer: 'Application · HTTP',
    title: 'The HTTP GET travels — inside the tunnel',
    body: '“GET / HTTP/1.1” leaves the browser, wrapped by TLS, then TCP, then IP, then a link-layer frame. Each layer adds its own header and peels it off at the other end — encapsulation in action.',
    bytes: 'GET / · Host: intcp.online',
  },
  {
    node: 0,
    packetLeft: '10%',
    layer: 'Response',
    title: 'The page comes back, layer by layer in reverse',
    body: 'The server answers 200 OK with the HTML. Frames unwrap, TCP reorders and acknowledges, TLS decrypts — and the browser renders. Pressing Enter felt instant; this is what it paid for.',
    bytes: '200 OK · text/html',
  },
];

/* ------------------------------------------------------------------ */
/* Layer stack + transport compare                                     */
/* ------------------------------------------------------------------ */

const LAYERS = [
  { name: 'Application', protocol: 'HTTP · DNS', job: 'What the user meant: requests, names, pages.', unit: 'data' },
  { name: 'Transport', protocol: 'TCP · UDP', job: 'Host-to-host delivery with ports, order and reliability (TCP) or speed (UDP).', unit: 'segments / datagrams' },
  { name: 'Network', protocol: 'IP', job: 'Addressing and routing: choosing the next hop, all the way across networks.', unit: 'packets' },
  { name: 'Link', protocol: 'Ethernet · Wi-Fi', job: 'Frames between neighbours: MAC addresses, switching, error detection.', unit: 'frames' },
  { name: 'Physical', protocol: 'signals', job: 'Bits on copper, fibre or air — voltages and light, no opinions attached.', unit: 'bits' },
];

const TRANSPORT_ROWS = [
  { label: 'Reliable delivery (retransmits loss)', tcp: true, udp: false },
  { label: 'Preserves sending order', tcp: true, udp: false },
  { label: 'Connection handshake before data', tcp: true, udp: false },
  { label: 'Lower setup cost — fire and forget', tcp: false, udp: true },
  { label: 'Good when a late packet is useless (live media, games)', tcp: false, udp: true },
];

/* ------------------------------------------------------------------ */

export default function ComputerNetworkFlow({ subject }: { subject: Subject }) {
  const [step, setStep] = useState(0);
  const [layer, setLayer] = useState(2);
  const [transport, setTransport] = useState<'TCP' | 'UDP'>('TCP');
  const [activeTopic, setActiveTopic] = useState(0);

  const current = STEPS[step];
  const ActiveIcon = NODE_ICONS[current.node];
  const topic = subject.topics[activeTopic];
  const layerInfo = LAYERS[layer];

  return (
    <div className="mx-auto max-w-wide px-4 py-10 sm:px-6 sm:py-12">
      {/* ------------------------------------------------ hero / graph field */}
      <div className={`relative overflow-hidden rounded-[28px] border border-hairline ${styles.field}`}>
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${styles.graphLines}`} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[58%] hidden h-0.5 sm:block">
          <span className={`${styles.packet}`} />
          <span className={`${styles.packet} ${styles.packetSlow}`} />
          <span className={`absolute inset-x-[4%] top-1/2 h-0.5 -translate-y-1/2 ${styles.dashTrack}`} />
        </div>

        <div className="relative px-5 py-10 sm:px-10 sm:py-14">
          <header className="max-w-[720px]">
            <p className="text-sm text-ink-muted-80">
              <Link href="/collections" className={`font-medium text-primary no-underline underline-offset-4 hover:underline ${focusClass}`}>
                ← Collections
              </Link>
            </p>
            <p className="mt-4 font-mono text-sm text-ink-muted-48">{subject.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-5xl">{subject.name}</h1>
            <p className="mt-2 text-[17px] leading-[1.47] text-ink">{subject.tagline}</p>
            {subject.intro.map((paragraph) => (
              <p key={paragraph.slice(0, 32)} className="mt-3 text-[15px] leading-relaxed text-ink-muted-80">
                {paragraph}
              </p>
            ))}
            <div className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-canvas-parchment px-4 py-3">
              <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-primary" />
              <p className="m-0 text-sm text-ink-muted-80">
                <span className="font-medium text-ink">Roadmap · lessons not published yet.</span> Below is this
                subject&rsquo;s live graph: step one request across it before the lessons land.
              </p>
            </div>
          </header>

          {/* node strip */}
          <div className="relative mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Route a request follows">
            {NODE_LABELS.map((label, i) => {
              const Icon = NODE_ICONS[i];
              const active = current.node === i;
              return (
                <div
                  key={label}
                  className={`rounded-2xl border bg-canvas p-4 text-center transition-colors ${
                    active ? 'border-primary' : 'border-hairline'
                  } ${active ? styles.nodePulse : ''}`}
                >
                  <Icon aria-hidden="true" className={`mx-auto h-6 w-6 ${active ? 'text-primary' : 'text-ink-muted-48'}`} />
                  <p className={`mt-2 text-sm font-semibold ${active ? 'text-ink' : 'text-ink-muted-80'}`}>{label}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-muted-48">
                    {['intcp.online', '203.0.113.10', 'hop by hop', 'port 443'][i]}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ journey explorer */}
      <section aria-labelledby="journey-heading" className="mt-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">Step the journey</p>
        <h2 id="journey-heading" className="mt-2 text-xl font-semibold text-ink sm:text-2xl">
          One request, end to end
        </h2>
        <p className="mt-2 max-w-[640px] text-sm leading-relaxed text-ink-muted-80">
          The running example for this whole subject. Step forward and watch the packet — and the layer
          responsible — move with it.
        </p>

        <div className="mt-6 overflow-hidden rounded-2xl border border-hairline bg-canvas">
          <div className="flex items-center gap-2 border-b border-hairline bg-canvas-parchment px-4 py-2.5">
            <ActiveIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
            <p className="m-0 font-mono text-xs text-ink-muted-80 sm:text-sm">
              step {step + 1}/{STEPS.length} · {current.layer}
            </p>
            <span className="ml-auto hidden rounded-pill border border-hairline bg-canvas px-2.5 py-1 font-mono text-[11px] text-ink-muted-80 sm:inline-block">
              {current.bytes}
            </span>
          </div>

          {/* packet track */}
          <div className="relative mx-5 mt-6 h-10" aria-hidden="true">
            <span className={`absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 ${styles.dashTrack}`} />
            <span
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_0_6px_color-mix(in_srgb,var(--primary)_20%,transparent)] transition-all duration-500"
              style={{ left: current.packetLeft }}
            />
            {NODE_LABELS.map((label, i) => (
              <span
                key={label}
                className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas ${
                  current.node === i ? 'bg-primary' : 'bg-ink-muted-48'
                }`}
                style={{ left: ['8%', '32%', '58%', '88%'][i] }}
              />
            ))}
          </div>

          <div key={step} className={`px-5 pb-2 pt-2 sm:px-6 ${styles.stepIn}`} aria-live="polite">
            <h3 className="text-base font-semibold text-ink sm:text-lg">{current.title}</h3>
            <p className="mt-2 max-w-[720px] text-sm leading-relaxed text-ink-muted-80 sm:text-[15px]">{current.body}</p>
            <p className="mt-3 font-mono text-xs text-ink-muted-48 sm:hidden">on the wire: {current.bytes}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 px-5 py-4 sm:px-6">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className={`${btn} border border-hairline bg-canvas text-ink disabled:cursor-not-allowed disabled:opacity-40 ${focusClass}`}
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" /> Previous hop
            </button>
            <button
              type="button"
              disabled={step === STEPS.length - 1}
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className={`${btn} bg-primary text-white disabled:cursor-not-allowed disabled:opacity-40 ${focusClass}`}
            >
              Next hop <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setStep(0)}
              className={`${btn} text-ink-muted-80 underline-offset-4 hover:underline ${focusClass}`}
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" /> Restart
            </button>
            <div className="ml-auto flex gap-1.5" role="group" aria-label="Jump to a hop">
              {STEPS.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`Hop ${i + 1}: ${s.layer}`}
                  aria-current={i === step ? 'step' : undefined}
                  onClick={() => setStep(i)}
                  className={`min-h-[44px] min-w-[44px] rounded-full font-mono text-xs transition-colors ${
                    i === step ? 'bg-primary text-white' : 'border border-hairline bg-canvas-parchment text-ink-muted-80 hover:text-ink'
                  } ${focusClass}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ layers + transport */}
      <section aria-labelledby="layers-heading" className="mt-14 grid gap-6 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">The stack</p>
          <h2 id="layers-heading" className="mt-2 text-xl font-semibold text-ink">
            Five layers, five jobs
          </h2>
          <div className="mt-4 flex flex-col gap-2" role="group" aria-label="Protocol layers">
            {LAYERS.map((l, i) => (
              <button
                key={l.name}
                type="button"
                aria-pressed={layer === i}
                onClick={() => setLayer(i)}
                className={`flex min-h-[44px] items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors ${
                  layer === i ? 'border-primary bg-canvas-parchment' : 'border-hairline bg-canvas hover:border-primary/50'
                } ${focusClass}`}
              >
                <span className="font-mono text-xs font-medium text-primary">L{5 - i}</span>
                <span className="text-sm font-semibold text-ink">{l.name}</span>
                <span className="ml-auto font-mono text-[11px] text-ink-muted-48">{l.protocol}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-hairline bg-canvas-parchment p-4" aria-live="polite">
            <p className="m-0 text-sm leading-relaxed text-ink-muted-80">
              <span className="font-semibold text-ink">{layerInfo.name}</span> carries <span className="font-mono text-xs">{layerInfo.unit}</span> —{' '}
              {layerInfo.job}
            </p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">Transport trade-off</p>
          <h2 className="mt-2 text-xl font-semibold text-ink">TCP guarantees, UDP doesn&rsquo;t</h2>
          <div className="mt-4 flex gap-2" role="group" aria-label="Choose a transport protocol">
            {(['TCP', 'UDP'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={transport === t}
                onClick={() => setTransport(t)}
                className={`${btn} ${transport === t ? 'bg-primary text-white' : 'border border-hairline bg-canvas text-ink'} ${focusClass}`}
              >
                {t === 'TCP' ? <ShieldCheck aria-hidden="true" className="h-4 w-4" /> : <Zap aria-hidden="true" className="h-4 w-4" />}
                {t}
              </button>
            ))}
          </div>
          <ul className="mt-3 space-y-2" aria-live="polite">
            {TRANSPORT_ROWS.map((row) => {
              const yes = transport === 'TCP' ? row.tcp : row.udp;
              return (
                <li key={row.label} className="flex items-center gap-3 rounded-xl border border-hairline bg-canvas px-4 py-2.5">
                  <span
                    aria-hidden="true"
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      yes ? 'bg-primary text-white' : 'border border-hairline text-ink-muted-48'
                    }`}
                  >
                    {yes ? '✓' : '—'}
                  </span>
                  <span className="text-sm text-ink-muted-80">{row.label}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-ink-muted-48">
            {transport === 'TCP'
              ? 'Choose TCP when every byte matters: web pages, files, APIs.'
              : 'Choose UDP when a late packet is worse than a lost one: live streams, games, DNS lookups.'}
          </p>
        </div>
      </section>

      {/* ------------------------------------------------ hop roadmap */}
      <section aria-labelledby="roadmap-heading" className="mt-14">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">Route map</p>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="roadmap-heading" className="mt-2 text-xl font-semibold text-ink sm:text-2xl">
            The route, hop by hop
          </h2>
          <p className="text-sm text-ink-muted-48">{subject.topics.length} planned topics · open any hop</p>
        </div>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[1fr_380px]">
          <ol className="relative m-0 min-w-0 space-y-2 p-0">
            <span aria-hidden="true" className="absolute bottom-3 left-[21px] top-3 w-0.5 bg-hairline" />
            {subject.topics.map((t, i) => (
              <li key={t.title} className="relative min-w-0">
                <button
                  type="button"
                  aria-pressed={activeTopic === i}
                  onClick={() => setActiveTopic(i)}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    activeTopic === i ? 'border-primary bg-canvas-parchment' : 'border-transparent hover:border-hairline hover:bg-canvas'
                  } ${focusClass}`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                      activeTopic === i ? 'bg-primary text-white' : 'border border-hairline bg-canvas text-ink-muted-80'
                    }`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{t.title}</span>
                    <span className="block truncate text-xs text-ink-muted-48">{t.keyIdeas.join(' · ')}</span>
                  </span>
                  <span className="ml-auto shrink-0 rounded border border-hairline bg-canvas-parchment px-2 py-0.5 text-[11px] font-medium text-ink-muted-80">
                    Planned
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <div className="h-fit min-w-0 rounded-2xl border border-hairline bg-canvas p-5 lg:sticky lg:top-6" aria-live="polite">
            <p className="font-mono text-xs text-primary">hop {String(activeTopic + 1).padStart(2, '0')} · planned</p>
            <h3 className="mt-1.5 text-base font-semibold text-ink">{topic.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted-80">{topic.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {topic.keyIdeas.map((idea) => (
                <span key={idea} className="rounded-pill border border-hairline bg-canvas-parchment px-2.5 py-1 text-xs text-ink-muted-80">
                  {idea}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ why / teach */}
      <section aria-labelledby="why-heading" className="mt-14 grid gap-6 lg:grid-cols-2">
        <div className="docs-card p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">Why this subject</p>
          <h2 id="why-heading" className="mt-2 text-xl font-semibold text-ink">
            {subject.whyTitle}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted-80">{subject.whyText}</p>
          <h3 className="mt-5 text-[15px] font-semibold text-ink">By the end of this roadmap, you should be able to</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-[1.8] text-ink-muted-80 marker:text-primary">
            {subject.outcomes.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
        <div className="docs-card p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">How intCP will teach it</p>
          <h2 className="mt-2 text-xl font-semibold text-ink">Same rhythm as the walkthroughs</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted-80">{subject.teachNote}</p>
          <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-ink-muted-80">
            <Lock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            While Computer Network lessons are being built, the pattern collections stay the place for DSA
            practice — subject pages join from Collections, not the main menu.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/collections" className={`${btn} bg-primary text-white no-underline ${focusClass}`}>
              Back to Collections
            </Link>
            <Link href="/problems" className={`${btn} border border-hairline bg-canvas text-ink no-underline hover:border-primary hover:text-primary ${focusClass}`}>
              Browse walkthroughs
            </Link>
          </div>
          <p className="mt-5 text-sm text-ink-muted-80">
            Want a hop reordered, or a topic added?{' '}
            <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer" className={`font-medium text-primary underline-offset-4 hover:underline ${focusClass}`}>
              Suggest it on GitHub ↗
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
