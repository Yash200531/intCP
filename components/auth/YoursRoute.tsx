'use client';

import AuthGuard from './AuthGuard';
import YoursSections from './YoursSections';

export default function YoursRoute() {
  return (
    <AuthGuard>
      {(user) => <YoursSections user={user} />}
    </AuthGuard>
  );
}
