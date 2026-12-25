import type { Metadata } from 'next';
import { Suspense } from 'react';
import CoffeeAuthShell from '@/components/auth/CoffeeAuthShell';
import { FormSkeleton, LoginForm } from '@/components/auth/AuthForms';
import { safeNextPath } from '@/components/auth/auth-validation';

export const metadata: Metadata = {
  title: 'Log in — intCP',
  description: 'Log in to intCP to pick up walkthroughs, saved problems and your progress.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next: nextParam } = await searchParams;
  const validatedNext = safeNextPath(nextParam);
  // Mirror LoginForm: a default landing (home or profile) needs no ?next=.
  const next =
    validatedNext === '/profile' && nextParam !== '/profile' ? '/' : validatedNext;
  const signupHref =
    next === '/' || next === '/profile' ? '/signup' : `/signup?next=${encodeURIComponent(next)}`;

  return (
    <CoffeeAuthShell
      title="Welcome back"
      description="Log in to continue where you left off — walkthroughs and animations work without an account; signing in adds saved problems and the playground."
      switchPrompt="Don't have an account?"
      switchHref={signupHref}
      switchLabel="Sign up"
    >
      <Suspense fallback={<FormSkeleton />}>
        <LoginForm />
      </Suspense>
    </CoffeeAuthShell>
  );
}
