'use client';

import { useEffect, useRef } from 'react';
import type { ProblemSection } from '@/lib/problems';

interface ProblemContentSectionsProps {
  sections: ProblemSection[];
}

/**
 * ProblemContentSections — Client Component
 * Renders problem content sections with scroll-reveal animations.
 * Each section fades in and slides up as it enters the viewport
 * using IntersectionObserver for performant scroll-triggered animations.
 */
export default function ProblemContentSections({
  sections,
}: ProblemContentSectionsProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const sectionElements = container.querySelectorAll('.problem-section');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            // Once revealed, stop observing
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: '0px 0px -10% 0px',
        threshold: 0.1,
      }
    );

    sectionElements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [sections]);

  return (
    <div ref={containerRef} className="space-y-14">
      {sections.map((section) => (
        <section
          key={section.id}
          id={section.id}
          className="problem-section scroll-mt-24 translate-y-4 opacity-0 transition-all duration-500 ease-out [&.revealed]:translate-y-0 [&.revealed]:opacity-100"
        >
          <h2 className="mb-5 text-[22px] font-semibold text-ink tracking-tight">
            {section.title}
          </h2>
          <hr className="mb-8 border-hairline" />
          <div
            className="max-w-none text-[15px] text-ink-muted-80 leading-[1.75] space-y-5 [&_p]:leading-[1.75] [&_p]:mb-0 [&_ol]:flex [&_ol]:flex-col [&_ol]:gap-3 [&_ol]:pl-5 [&_ol]:list-decimal [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-3 [&_ul]:pl-5 [&_li]:leading-[1.7] [&_li]:text-ink-muted-80 [&_strong]:text-ink [&_strong]:font-semibold [&_code]:font-fragment [&_code]:text-[0.85em] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:bg-canvas-parchment [&_code]:rounded-md [&_code]:text-ink [&_code]:mx-0.5 [&_code]:border [&_code]:border-hairline [&_table]:w-full [&_table]:text-sm [&_h3]:text-[17px] [&_h3]:font-semibold [&_h3]:text-ink [&_h3]:mt-6 [&_h3]:mb-2 [&_div[style]]:my-4"
            dangerouslySetInnerHTML={{ __html: section.content }}
          />
        </section>
      ))}
    </div>
  );
}
