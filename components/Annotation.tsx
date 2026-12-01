'use client';

import { useState } from 'react';

interface AnnotationProps {
  explanation: string;
  targetStart?: string;
  targetEnd?: string;
}

/**
 * Expandable annotation component for problem pages.
 * Displays a toggle button that reveals HTML explanation content
 * with a smooth expand/collapse transition.
 *
 * Validates: Requirements 15.1, 15.2, 15.3
 */
export default function Annotation({
  explanation,
  targetStart,
  targetEnd,
}: AnnotationProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="annotation-wrapper">
      <button
        className={`annotation-toggle${isExpanded ? ' active' : ''}`}
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        aria-label={isExpanded ? 'Hide annotation' : 'Show annotation'}
        type="button"
      >
        <span className="annotation-toggle-icon" aria-hidden="true">
          {isExpanded ? '▾' : '▸'}
        </span>
        <span className="annotation-toggle-label">
          {isExpanded ? 'Hide annotation' : 'Show annotation'}
        </span>
        {targetStart && (
          <span className="annotation-target-hint">
            {targetStart}
            {targetEnd ? ` … ${targetEnd}` : ''}
          </span>
        )}
      </button>

      <div className={`annotation-panel${isExpanded ? ' open' : ''}`}>
        <div className="annotation-panel-inner">
          <div
            className="annotation-body"
            dangerouslySetInnerHTML={{ __html: explanation }}
          />
        </div>
      </div>
    </div>
  );
}
