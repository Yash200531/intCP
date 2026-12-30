'use client';

import { useRef, type ReactNode } from 'react';
import { useTheme } from 'next-themes';
import PilotPillNav from '@/components/pilots/PilotPillNav';
import { useThemeShift } from '@/components/pilots/useThemeShift';

/** Error-only wrapper: reuse the exact default pill and theme transition. */
export default function ErrorPageFrame({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === 'dark';

  useThemeShift(rootRef, resolvedTheme ? dark : undefined);

  return (
    <div ref={rootRef} className="a1-root intcp-error-page" data-theme={dark ? 'dark' : 'light'}>
      <PilotPillNav />
      {children}
    </div>
  );
}
