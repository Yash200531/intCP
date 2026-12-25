'use client';

import { authClient } from '@/lib/auth-client';

/** The signed-in user shape every auth surface needs. */
export interface AuthUser {
  id: string;
  name: string;
  username: string;
  displayUsername: string | null;
  email: string;
  emailVerified: boolean;
}

export type AuthSession =
  | { status: 'loading'; user: null }
  | { status: 'unauthenticated'; user: null }
  | { status: 'authenticated'; user: AuthUser };

/**
 * Real session seam (Phase 3): wraps Better Auth's client useSession and
 * maps it to the loading / unauthenticated / authenticated shape the
 * navigation, route guard and profile page already consume.
 * Replaces the old frontend-only stub hook.
 */
export function useSession(): AuthSession {
  const { data, isPending } = authClient.useSession();

  if (isPending) {
    return { status: 'loading', user: null };
  }

  const user = data?.user;
  if (!user) {
    return { status: 'unauthenticated', user: null };
  }

  const candidate = user as unknown as Record<string, unknown>;
  const username = typeof candidate.username === 'string' ? candidate.username : '';
  const displayUsername =
    typeof candidate.displayUsername === 'string' ? candidate.displayUsername : null;

  return {
    status: 'authenticated',
    user: {
      id: user.id,
      name: user.name,
      username,
      displayUsername,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
    },
  };
}
