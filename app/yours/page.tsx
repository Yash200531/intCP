import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import YoursRoute from '@/components/auth/YoursRoute';

export const metadata: Metadata = {
  title: 'Yours — intCP',
  description: 'Your saved walkthroughs and the playground, signed in to your intCP account.',
  robots: { index: false, follow: false },
};

/**
 * Server-side gate, same pattern as /profile: the session is verified on
 * the server before any Yours content renders. Guests go straight to
 * /login?next=/yours and return here after signing in. YoursRoute's
 * client guard remains as a second layer.
 */
export default async function YoursPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect('/login?next=%2Fyours');
  }

  return <YoursRoute />;
}
