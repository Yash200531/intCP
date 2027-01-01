import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import PlaygroundEnter from '@/components/playground/PlaygroundEnter';
import PlaygroundExpired419 from '@/components/playground/PlaygroundExpired419';
import { auth } from '@/lib/auth';
import {
  PLAYGROUND_ENTRY_COOKIE,
  PLAYGROUND_NAV_COOKIE,
} from '@/lib/playground-entry-path';
import {
  verifyPlaygroundEntry,
  verifyPlaygroundNav,
} from '@/lib/playground-entry';

export const metadata: Metadata = {
  title: 'Opening playground — intCP',
  robots: { index: false, follow: false },
};

/**
 * Enter hop between /yours/playground-entry and /playground.
 * Guests go to login (returning via the entry endpoint, which
 * mints both passes). Signed-in users need the 7-day entry pass
 * AND the fresh 120s nav pass, both bound to this user + session.
 * Anyone else — including someone typing this URL directly with
 * no fresh nav pass — gets the same styled 419, no marker set.
 * Admins get no bypass here either; admin rights stay on /admin.
 */
export default async function PlaygroundEnterPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect('/login?next=%2Fyours%2Fplayground-entry');
  }

  const cookieStore = await cookies();
  const sessionId = session.session?.id ? String(session.session.id) : '';
  const entryOk = verifyPlaygroundEntry(
    cookieStore.get(PLAYGROUND_ENTRY_COOKIE)?.value,
    session.user.id,
    sessionId,
  );
  const navOk = verifyPlaygroundNav(
    cookieStore.get(PLAYGROUND_NAV_COOKIE)?.value,
    session.user.id,
    sessionId,
  );
  if (!entryOk || !navOk) {
    return <PlaygroundExpired419 />;
  }
  return <PlaygroundEnter />;
}
