'use client';

import AuthGuard from './AuthGuard';
import ProfilePageFrame from '@/components/pilots/ProfilePageFrame';
import ProfileSections from './ProfileSections';

export default function ProfileRoute() {
  return (
    <ProfilePageFrame>
      <AuthGuard>
        {(user) => <ProfileSections user={user} />}
      </AuthGuard>
    </ProfilePageFrame>
  );
}
