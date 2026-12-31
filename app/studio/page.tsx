import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import StudioWorkspace from '@/components/studio/StudioWorkspace';
import '../test1/arclight.css';
import './studio.css';

export const metadata: Metadata = {
  title: 'Studio — intCP',
  description:
    'Manim Studio: edit a scene template with your own numbers and watch it animate live in your browser.',
  robots: { index: false, follow: false },
};

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist-a1',
  display: 'swap',
});

/**
 * Live /studio: the Manim playground-style editor (code left, player
 * right, Run in the header) adapted to intCP's client-only renderer.
 * Logged-in only like /yours — guests go to /login?next=/studio and
 * return here after signing in. The Java /playground page is untouched.
 */
export default async function StudioPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect('/login?next=%2Fstudio');
  }

  return (
    <div className={geist.variable}>
      <StudioWorkspace />
    </div>
  );
}
