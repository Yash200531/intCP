import type { Metadata } from 'next';
import CoffeeAuthShell from '@/components/auth/CoffeeAuthShell';
import { SignupForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = {
  title: 'Sign up — intCP',
  description: 'Create an intCP account to save problems, track progress and learn one pattern at a time.',
};

export default function SignupPage() {
  return (
    <CoffeeAuthShell
      title="Create your account"
      description="One account for your walkthroughs, saved problems and progress across devices."
      switchPrompt="Already have an account?"
      switchHref="/login"
      switchLabel="Sign in"
    >
      <SignupForm />
    </CoffeeAuthShell>
  );
}
