'use client';

import AuthGuard from './AuthGuard';
import ProfileSections from './ProfileSections';

export default function ProfileRoute() {
  return (
    <AuthGuard>
      {(user) => <ProfileSections user={user} />}
    </AuthGuard>
  );
}
