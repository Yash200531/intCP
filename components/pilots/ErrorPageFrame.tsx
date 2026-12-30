'use client';

import type { ReactNode } from 'react';
import PilotFrame from '@/components/pilots/PilotFrame';

/** Error-only wrapper: reuse the exact default pill and theme transition. */
export default function ErrorPageFrame({ children }: { children: ReactNode }) {
  return <PilotFrame className="intcp-error-page">{children}</PilotFrame>;
}
