import type { Metadata } from 'next';
import AuthShell from '@/components/auth/AuthShell';
import { ForgotPasswordForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = {
  title: 'Forgot password — intCP',
  description: 'Request a password reset link for your intCP account.',
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="// forgot password"
      title="Reset your password"
      description="Enter your account email and we'll send a link to choose a new password."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
