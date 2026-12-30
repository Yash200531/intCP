'use client';

import type { ReactNode } from 'react';
import PilotFrame from '@/components/pilots/PilotFrame';

/**
 * Auth-only wrapper: the shared PilotFrame (default pill as the only
 * header, floating theme toggle, smooth theme shift) over the soft
 * holo backdrop, so /login, /signup, /forgot-password,
 * /reset-password and /verify-email read as new-UI pages. The forms
 * and shells inside keep their exact behaviour; route-level CSS in
 * app/test1/arclight.css (.intcp-auth-page) retokenizes fonts, the
 * brand panel and focus rings to the pilot tokens.
 */
export default function AuthPageFrame({ children }: { children: ReactNode }) {
  return (
    <PilotFrame className="intcp-auth-page" backdrop>
      {children}
    </PilotFrame>
  );
}
