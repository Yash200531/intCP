'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useStubSession, type StubUser } from './useStubSession';

/** Session-loading skeleton shown by the route guard while the session resolves. */
export function SessionSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-10 sm:px-6 sm:py-14" aria-busy="true">
      <p role="status" className="sr-only">
        Checking your session…
      </p>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="docs-card flex items-center gap-4 p-6">
          <div className="h-14 w-14 shrink-0 rounded-full bg-canvas-parchment" />
          <div className="flex w-full flex-col gap-2.5">
            <div className="h-4 w-40 rounded bg-canvas-parchment" />
            <div className="h-3 w-56 rounded bg-canvas-parchment" />
          </div>
        </div>
        <div className="docs-card mt-5 flex flex-col gap-3 p-6">
          <div className="h-4 w-36 rounded bg-canvas-parchment" />
          <div className="h-11 w-full rounded-lg bg-canvas-parchment" />
          <div className="h-11 w-full rounded-lg bg-canvas-parchment" />
          <div className="h-11 w-40 rounded-pill bg-canvas-parchment" />
        </div>
      </div>
    </div>
  );
}

interface AuthGuardProps {
  /** Where guests are sent, with ?next=<current path> appended. */
  loginPath?: string;
  children: (user: StubUser) => ReactNode;
}

/**
 * Route-guard shell for protected pages.
 *
 * While the (stub) session loads, the skeleton shows. Guests are
 * redirected to /login?next=<current path>. Only an authenticated
 * session renders the protected content.
 */
export default function AuthGuard({ loginPath = '/login', children }: AuthGuardProps) {
  const session = useStubSession();
  const router = useRouter();
  const pathname = usePathname();
  const status = session.status;
  const user = session.user;

  useEffect(() => {
    if (status === 'unauthenticated') {
      const next = pathname && pathname !== '/' ? pathname : '/profile';
      router.replace(`${loginPath}?next=${encodeURIComponent(next)}`);
    }
  }, [status, loginPath, pathname, router]);

  if (status !== 'authenticated' || !user) {
    return <SessionSkeleton />;
  }

  return <>{children(user)}</>;
}
