import type { Metadata } from 'next';
import CoffeeAuthShell from '@/components/auth/CoffeeAuthShell';
import AuthPageFrame from '@/components/pilots/AuthPageFrame';
import { ForgotPasswordForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = {
  title: 'Forgot password — intCP',
  description: 'Request a password reset link for your intCP account.',
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthPageFrame><CoffeeAuthShell
      title="Reset your password"
      description="Enter your account email and we'll send a link to choose a new password."
      switchPrompt="Remembered it?"
      switchHref="/login"
      switchLabel="Log in"
    >
      <ForgotPasswordForm />
    </CoffeeAuthShell></AuthPageFrame>
  );
}
