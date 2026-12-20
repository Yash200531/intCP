'use client';

import type { LucideIcon } from 'lucide-react';

export interface EditorTool {
  id: string;
  /** Short visible label under the icon. */
  label: string;
  /** Full tooltip / accessible name. */
  title: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * Shared slim toolbar for the Java editors: a vertical icon strip beside the
 * code on wider screens, a compact row above the code on mobile. Icon-only
 * buttons carry a visible micro-label so every tool is discoverable without
 * hovering.
 */
export default function EditorSideTools({
  tools,
  label = 'Editor tools',
}: {
  tools: EditorTool[];
  label?: string;
}) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      className="flex shrink-0 flex-row flex-wrap gap-1 sm:flex-col sm:flex-nowrap"
    >
      {tools.map((tool) => {
        const Icon = tool.icon;
        return (
          <button
            key={tool.id}
            type="button"
            title={tool.title}
            aria-label={tool.title}
            disabled={tool.disabled}
            onClick={tool.onClick}
            className="inline-flex w-14 flex-col items-center gap-0.5 rounded-lg border border-hairline bg-canvas-parchment/70 px-1 py-1.5 text-ink-muted-80 transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-hairline disabled:hover:text-ink-muted-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="text-[10px] font-medium leading-none">{tool.label}</span>
          </button>
        );
      })}
    </div>
  );
}
