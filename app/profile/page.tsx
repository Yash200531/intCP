import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import ProfileRoute from '@/components/auth/ProfileRoute';

export const metadata: Metadata = {
  title: 'Your profile — intCP',
  description: 'Your intCP profile, security settings and session.',
  robots: { index: false, follow: false },
};

/**
 * Profile serving and the /profile redirect (server-side gate): the
 * session is verified on the server before any protected profile
 * content renders. Guests go straight to /login (next back to the
 * /@username they asked for, or /profile for the legacy path).
 * ProfileRoute's client guard remains as a second layer, and the
 * client session hook drives the profile forms.
 *
 * The profile page itself is served at /@username (next.config.ts
 * rewrites /@:routeUsername here with the handle as a query param the
 * browser URL never shows). Direct /profile visits serve no page:
 * signed-in users redirect to their own /@username only. A signed-in
 * user opening a different handle also lands on their own /@username,
 * so nobody else's private profile content is ever rendered here.
 */
export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ routeUsername?: string | string[] }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const rawHandle = (await searchParams).routeUsername;
  const routeUsername =
    typeof rawHandle === 'string' && rawHandle.trim().length > 0 ? rawHandle.trim() : null;

  if (!session?.user) {
    redirect(
      routeUsername
        ? `/login?next=${encodeURIComponent(`/@${routeUsername}`)}`
        : '/login?next=%2Fprofile',
    );
  }

  const candidate = session.user as unknown as Record<string, unknown>;
  const username = typeof candidate.username === 'string' ? candidate.username : '';
  const displayUsername =
    typeof candidate.displayUsername === 'string' ? candidate.displayUsername : '';
  const handle = displayUsername || username;

  // Accounts with no username yet keep the legacy direct page (no
  // /@handle to redirect to); every other signed-in visit resolves to
  // their own canonical /@handle.
  if (handle) {
    const mine =
      routeUsername !== null &&
      (routeUsername.toLowerCase() === handle.toLowerCase() ||
        routeUsername.toLowerCase() === username.toLowerCase());
    if (!mine) {
      redirect(`/@${encodeURIComponent(handle)}`);
    }
  }

  return <ProfileRoute />;
}
