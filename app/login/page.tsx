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
      description="Log in to continue where you left off — walkthroughs, animations and the playground all work without an account too."
    >
      <Suspense fallback={<FormSkeleton />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
