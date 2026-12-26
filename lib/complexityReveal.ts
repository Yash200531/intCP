import type { ProblemData } from './problems';

/**
 * Complexity reveal (inside-box hover effect) — pilot rollout control.
 *
 * Yash's ask (26 Dec 2026): hovering a problem box should reveal that
 * problem's time/space complexity inside the same rectangle box.
 * Pilot scope is deliberately ONE problem only: Target Pair Match.
 *
 * Rollout to more/all problem boxes is a one-change edit here: add the
 * slug(s) to this set (or replace it with every slug). No component
 * changes are needed — the listing card and the walkthrough header
 * both consult this set, and a problem whose set entry is absent
 * renders exactly as before.
 */
export const COMPLEXITY_REVEAL_SLUGS: ReadonlySet<string> = new Set([
  'target-pair-match',
]);

export function isComplexityRevealEnabled(slug: string): boolean {
  return COMPLEXITY_REVEAL_SLUGS.has(slug);
}

export interface ProblemComplexities {
  time: string;
  space: string;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

/**
 * Source of truth for the revealed values: the problem's own existing
 * Complexity section in lib/problems.ts (e.g. Target Pair Match states
 * "Time Complexity: O(N)" / "Space Complexity: O(N)" there). Nothing is
 * hardcoded per-problem here, so a rollout slug can never drift from
 * what its walkthrough page already says.
 *
 * Supported shapes (all current sections follow one of these):
 *   <strong>Time Complexity: O(N)</strong> — ...
 * Returns null when either value cannot be read, so the caller can
 * fall back to rendering the box exactly as before.
 */
export function getProblemComplexities(
  problem: Pick<ProblemData, 'sections'>,
): ProblemComplexities | null {
  const section = problem.sections.find((s) => s.id === 'complexity');
  if (!section) return null;
  const html = section.content;

  const readValue = (label: 'Time' | 'Space'): string | null => {
    const strongMatch = html.match(
      new RegExp(
        `<strong>\\s*${label} Complexity:\\s*([^<]+)</strong>`,
        'i',
      ),
    );
    if (strongMatch) return decodeEntities(strongMatch[1]);

    // Fallback: plain-text "Time Complexity: O(...)" outside <strong>.
    const plain = html
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ');
    const plainMatch = plain.match(
      new RegExp(`${label} Complexity:\\s*(O\\([^)]*\\))`, 'i'),
    );
    return plainMatch ? decodeEntities(plainMatch[1]) : null;
  };

  const time = readValue('Time');
  const space = readValue('Space');
  if (!time || !space) return null;
  return { time, space };
}
