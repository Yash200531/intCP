import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import JavaPlayground from '@/components/compiler/JavaPlayground';
import { getAllProblems } from '@/lib/problems';
import { buildPlaygroundTemplates } from '@/lib/playgroundTemplates';
import TextType from '@/components/reactbits/TextType';
import PlaygroundExpired419 from '@/components/playground/PlaygroundExpired419';
import PlaygroundTabGate from '@/components/playground/PlaygroundTabGate';
import { PLAYGROUND_ENTRY_COOKIE } from '@/lib/playground-entry-path';
import { verifyPlaygroundEntry } from '@/lib/playground-entry';

export const metadata: Metadata = {
  title: 'Java Playground — intCP',
  description:
    'Write, compile and run Java entirely in your browser. Full-code mode with Scanner input, plus just-logic practice inside walkthroughs. No server execution, no upload.',
  robots: { index: false, follow: false },
};

/**
 * True only for a browser-initiated document navigation with no
 * initiator: Sec-Fetch-Site "none" (typed URL, bookmark, new tab)
 * and no Referer. Fetch Metadata is a secondary navigation-context
 * signal only — it never replaces the session + entry-pass checks
 * above it, and browsers that send no Fetch Metadata fall through
 * to the client tab gate (PlaygroundTabGate) for the final call.
 * Non-navigate requests (RSC/API fetches) are never judged here.
 */
function isClearlyDirectNavigation(requestHeaders: Headers): boolean {
  const mode = requestHeaders.get('sec-fetch-mode')?.toLowerCase();
  if (mode && mode !== 'navigate') return false;
  const site = requestHeaders.get('sec-fetch-site')?.toLowerCase();
  if (site !== 'none') return false;
  return !requestHeaders.get('referer');
}

/**
 * Server-side gate, same pattern as /profile: the playground is for
 * signed-in users only. Guests go straight to login and return via
 * /yours/playground-entry after signing in (that mints the signed
 * entry pass). Signed-in users additionally need a valid entry pass
 * — minted only by clicking Playground in /yours — bound to their
 * user + session (lib/playground-entry.ts); opening this URL directly,
 * or with an expired/tampered/foreign pass, shows the 419 Page
 * Expired screen instead. The editor below is untouched. (The
 * just-logic editors inside walkthroughs stay public — this gates
 * only the full-code page.)
 */
export default async function PlaygroundPage() {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user) {
    redirect('/login?next=%2Fyours%2Fplayground-entry');
  }

  const entryToken = (await cookies()).get(PLAYGROUND_ENTRY_COOKIE)?.value;
  const sessionId = session.session?.id ? String(session.session.id) : '';
  if (!verifyPlaygroundEntry(entryToken, session.user.id, sessionId)) {
    return <PlaygroundExpired419 />;
  }
  // Tightening: a valid 7-day pass alone no longer opens direct
  // navigations. Typed/bookmark/new-tab hits (Fetch Metadata
  // "none", no Referer) get 419 right here; every other case is
  // decided per-tab by PlaygroundTabGate below (entry chain or
  // same-tab refresh/back-forward).
  if (isClearlyDirectNavigation(requestHeaders)) {
    return <PlaygroundExpired419 />;
  }
  return (
    <PlaygroundTabGate>
    <div className="mx-auto max-w-container px-6 py-12">
      <header className="mb-10">
        <h1 className="mt-2 text-[clamp(2.25rem,9vw,5rem)] font-semibold leading-[1.05] tracking-tight text-ink">
          <span className="inline-flex items-baseline">
            <span className="text-ink">int</span>
            <span className="font-bold text-primary">CP</span>
          </span>{' '}
          playground
        </h1>
        <p className="mt-5 text-[clamp(1.625rem,4vw,2.125rem)] font-semibold leading-[1.2] text-ink">
          <TextType
            prefix="We build "
            prefixColor="#8a8693"
            cursorColor="#ff5a36"
            typingSpeed={90}
            deletingSpeed={40}
            pauseDuration={1800}
            texts={[
              'full Java programs.',
              'just the logic, inside walkthroughs.',
              'entirely in your browser.',
            ]}
          />
        </p>
      </header>

      <JavaPlayground templates={buildPlaygroundTemplates(getAllProblems())} />

      <section aria-label="How the client-side Java engine stays safe" className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="docs-card h-full p-5">
          <h2 className="m-0 text-base font-semibold text-ink">How it stays safe</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted-80">
            <li>Your code runs only inside a dedicated Web Worker, never on the main page thread.</li>
            <li>Every run starts with a fresh in-memory file system. Nothing is saved between runs.</li>
            <li>A hard timeout stops runaway code and terminates its worker.</li>
            <li>Code and input sizes are capped, and output is always shown as plain text.</li>
            <li>Nothing auto-runs from a link. Code runs only when you press Run.</li>
          </ul>
        </div>
        <div className="docs-card h-full p-5">
          <h2 className="m-0 text-base font-semibold text-ink">Honest limits</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted-80">
            <li>The first engine download is heavy, especially on slow connections.</li>
            <li>Each run still pays compile + generate time in your browser.</li>
            <li>The runtime is a browser subset of Java, anchored to Java 21 APIs even though the compiler takes newer syntax.</li>
            <li>Logic-mode harness tests are visible on the walkthrough page, so use them for practice, not as an exam judge.</li>
          </ul>
        </div>
      </section>

      <p className="m-0 mt-8 text-xs leading-relaxed text-ink-muted-48">
        Java engine:{' '}
        <a
          href="https://github.com/live-codes/java"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4 hover:text-primary"
        >
          @live-codes/java-wasm
        </a>{' '}
        (Apache-2.0; javac + TeaVM fork by Live Codes), self-hosted from{' '}
        <a href="/java-wasm/LICENSE" className="underline underline-offset-4 hover:text-primary">
          /java-wasm/LICENSE
        </a>{' '}
        and{' '}
        <a
          href="/java-wasm/THIRD-PARTY-NOTICES.md"
          className="underline underline-offset-4 hover:text-primary"
        >
          THIRD-PARTY-NOTICES
        </a>
        . Prefer reading first?{' '}
        <Link href="/problems" className="underline underline-offset-4 hover:text-primary">
          Browse the walkthroughs
        </Link>
        .
      </p>
    </div>
    </PlaygroundTabGate>
  );
}
