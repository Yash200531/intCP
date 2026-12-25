import type { Metadata } from 'next';
import { Suspense } from 'react';
import AuthShell from '@/components/auth/AuthShell';
import { FormSkeleton, LoginForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = {
  title: 'Log in — intCP',
  description: 'Log in to intCP to pick up walkthroughs, saved problems and your progress.',
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="// log in"
      title="Welcome back"
      description="Log in to continue where you left off — walkthroughs and animations work without an account; signing in adds saved problems and the playground."
    >
      <Suspense fallback={<FormSkeleton />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
