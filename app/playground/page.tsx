import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import JavaPlayground from '@/components/compiler/JavaPlayground';
import LogicPlayground from '@/components/compiler/LogicPlayground';
import { buildYoursLogicTemplate } from '@/lib/yoursLogicTemplates';
import { getAllProblems } from '@/lib/problems';
import { buildPlaygroundTemplates } from '@/lib/playgroundTemplates';
import TextType from '@/components/reactbits/TextType';

export const metadata: Metadata = {
  title: 'Java Playground — intCP',
  description:
    'Write, compile and run Java entirely in your browser. Full-code mode with Scanner input, plus just-logic practice inside walkthroughs. No server execution, no upload.',
  robots: { index: false, follow: false },
};

/**
 * Server-side gate, same pattern as /profile: the playground is for
 * signed-in users only. Guests go straight to /login?next=/playground
 * and return here after signing in. (The just-logic editors inside
 * walkthroughs stay public — this gates only the full-code page.)
 */
export default async function PlaygroundPage({
  searchParams,
}: {
  searchParams: Promise<{ problem?: string; from?: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const { problem, from } = await searchParams;
  const syncedSlug = typeof problem === 'string' && problem.trim() ? problem.trim() : undefined;

  if (!session?.user) {
    const next = syncedSlug ? `/playground?problem=${encodeURIComponent(syncedSlug)}${from === 'yours' ? '&from=yours' : ''}` : '/playground';
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  const yoursProblem = from === 'yours' && syncedSlug
    ? getAllProblems().find((item) => item.slug === syncedSlug)
    : undefined;
  const yoursLogicTemplate = yoursProblem ? buildYoursLogicTemplate(yoursProblem) : null;

  if (from === 'yours') {
    if (!yoursProblem || !yoursLogicTemplate) {
      return (
        <div className="mx-auto max-w-container px-6 py-12">
          <section className="docs-card p-6">
            <h1 className="m-0 text-2xl font-semibold text-ink">Logic practice unavailable</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted-80">This problem does not yet have a verified method-only test harness. No full-code editor or untested run-save path was opened.</p>
            <Link href="/yours" className="mt-4 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white">Back to Yours</Link>
          </section>
        </div>
      );
    }
    return (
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
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link href="/yours" className="inline-flex items-center rounded-full border border-hairline bg-[var(--surface-pearl)] px-3 py-1.5 text-xs font-medium text-ink-muted-80 transition-colors hover:border-primary/50 hover:text-primary">← Back to Yours</Link>
            <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">Logic only · {yoursProblem.title}</span>
          </div>
        </header>

        <LogicPlayground template={yoursLogicTemplate} syncScope={session.user.id} />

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
      </div>
    );
  }

  return (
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

      <JavaPlayground templates={buildPlaygroundTemplates(getAllProblems())} syncedSlug={syncedSlug} syncScope={session.user.id} />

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
  );
}
