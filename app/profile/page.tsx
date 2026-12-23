import type { Metadata } from 'next';
import ProfileRoute from '@/components/auth/ProfileRoute';

export const metadata: Metadata = {
  title: 'Your profile — intCP',
  description: 'Your intCP profile, security settings and session.',
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return <ProfileRoute />;
}
