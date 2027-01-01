'use client';

import type { ReactNode } from 'react';
import PilotFrame from '@/components/pilots/PilotFrame';

/**
 * Profile-page wrapper: the shared PilotFrame (default black pill as
 * the only header, floating theme toggle, smooth theme shift, soft
 * holo backdrop) over the account forms, so /profile and /@username
 * read as new-UI pages like the auth routes. The forms and session
 * guard inside keep their exact behaviour; route-level CSS in
 * app/test1/arclight.css (.intcp-profile-page) retokenizes fonts,
 * cards, links and dark-mode fields to the pilot tokens. The layout
 * Navigation is hidden on profile paths (SiteChrome), so the pill
 * never doubles with the old header; the site footer stays.
 */
export default function ProfilePageFrame({ children }: { children: ReactNode }) {
  return (
    <PilotFrame className="intcp-profile-page" backdrop>
      {children}
    </PilotFrame>
  );
}
