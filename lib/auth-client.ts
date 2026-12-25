'use client';

import { createAuthClient } from 'better-auth/react';
import { usernameClient } from 'better-auth/client/plugins';

/**
 * Browser client for Better Auth (Phase 3 wiring).
 * Calls go to /api/auth/* on this origin; cookies carry the session.
 * The plugins registered here must mirror lib/auth.ts (username).
 */
export const authClient = createAuthClient({
  plugins: [usernameClient()],
});
