import type { Metadata } from 'next';
import AuthShell from '@/components/auth/AuthShell';
import { SignupForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = {
  title: 'Sign up — intCP',
  description: 'Create an intCP account to save problems, track progress and learn one pattern at a time.',
};

export default function SignupPage() {
  return (
    <AuthShell
      eyebrow="// sign up"
      title="Create your account"
      description="One account for your walkthroughs, saved problems and progress across devices."
    >
      <SignupForm />
    </AuthShell>
  );
}
