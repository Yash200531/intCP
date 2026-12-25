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
 * Server-side gate (Phase 3): the session is verified on the server
 * before any protected profile content renders. Guests go straight to
 * /login?next=/profile. ProfileRoute's client guard remains as a second
 * layer, and the client session hook drives the profile forms.
 */
export default async function ProfilePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect('/login?next=%2Fprofile');
  }

  return <ProfileRoute />;
}
