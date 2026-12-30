import type { Metadata } from 'next';
import { Suspense } from 'react';
import CoffeeAuthShell from '@/components/auth/CoffeeAuthShell';
import AuthPageFrame from '@/components/pilots/AuthPageFrame';
import { FormSkeleton, LoginForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = {
  title: 'Log in — intCP',
  description: 'Log in to intCP to pick up walkthroughs, saved problems and your progress.',
};

/**
 * Static page: the ?next= target is resolved on the client (LoginForm for
 * the post-login redirect, CoffeeNextSwitchLink for the top-right Sign up
 * link), so /login can be prerendered and prefetched like /signup instead
 * of being server-rendered per request. Auth behaviour is unchanged.
 */
export default function LoginPage() {
  return (
    <AuthPageFrame><CoffeeAuthShell
      title="Welcome back"
      description="Log in to continue where you left off — walkthroughs and animations work without an account; signing in adds saved problems and the playground."
      switchPrompt="Don't have an account?"
      switchHref="/signup"
      switchLabel="Sign up"
      switchUsesNext
    >
      <Suspense fallback={<FormSkeleton />}>
        <LoginForm />
      </Suspense>
    </CoffeeAuthShell></AuthPageFrame>
  );
}
