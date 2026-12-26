import type { ProblemData } from './problems';

/**
 * Complexity reveal (inside-box hover effect) — rollout control.
 *
 * Yash's ask (26 Dec 2026): hovering a problem box should reveal that
 * problem's time/space complexity inside the same rectangle box.
 * Piloted on Target Pair Match, then rolled out to every problem the
 * same day at Yash's direction ("just apply the pilot changes on
 * all! problems").
 *
 * Enabled for every slug. The callers still gate rendering on
 * getProblemComplexities() returning values, so a problem whose own
 * Complexity section cannot be read renders exactly as before instead
 * of showing an empty reveal. New walkthroughs pick the effect up
 * automatically once their Complexity section follows the shapes
 * documented below.
 */
export function isComplexityRevealEnabled(slug: string): boolean {
  return Boolean(slug);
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
 * Complexity section in the problem's own data (e.g. Target Pair Match states
 * "Time Complexity: O(N)" / "Space Complexity: O(N)" there). Nothing is
 * hardcoded per-problem here, so a rollout slug can never drift from
 * what its walkthrough page already says.
 *
 * Supported shapes (all 64 current sections follow one of these):
 *   <strong>Time Complexity: O(N)</strong> — ...
 *   <strong>Time: O(n)</strong> / <strong>Extra space: O(1)</strong> — ...
 * Returns null when either value cannot be read, so the caller can
 * fall back to rendering the box exactly as before.
 */
export function getProblemComplexities(
  problem: Pick<ProblemData, 'sections'>,
): ProblemComplexities | null {
  const section = problem.sections.find((s) => s.id === 'complexity');
  if (!section) return null;
  const html = section.content;

  // Every current walkthrough states its values in one of these
  // strong-label shapes in its own Complexity section:
  //   <strong>Time Complexity: O(N)</strong> / <strong>Space Complexity: O(1)</strong>
  //   <strong>Time: O(n)</strong>          / <strong>Extra space: O(1)</strong>
  // Rollout extension (26 Dec 2026): the pilot parser read only the
  // first pair, which covered 41 of the 64 walkthroughs. Reading the
  // second pair as well (still strictly from each problem's own
  // section) is what makes the rollout cover every problem.
  const LABELS: Record<'Time' | 'Space', string[]> = {
    Time: ['Time Complexity', 'Time'],
    Space: ['Space Complexity', 'Extra space', 'Space'],
  };

  const SUPERSCRIPTS: Record<string, string> = {
    '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074',
    '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079',
    '-': '\u207b',
  };

  const plain = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

  const readValue = (kind: 'Time' | 'Space'): string | null => {
    for (const label of LABELS[kind]) {
      const strongMatch = html.match(
        new RegExp(`<strong>\\s*${label}:\\s*(.+?)</strong>`, 'i'),
      );
      if (strongMatch) {
        // Values may carry inline markup (e.g. O(n<sup>2</sup>)); flatten
        // <sup> to unicode superscript instead of dropping its meaning.
        const flattened = strongMatch[1]
          .replace(/<sup>(.*?)<\/sup>/gi, (_m, inner: string) =>
            decodeEntities(inner).replace(
              /[0-9-]/g,
              (ch) => SUPERSCRIPTS[ch] ?? ch,
            ),
          )
          .replace(/<[^>]*>/g, '');
        const value = decodeEntities(flattened);
        if (value) return value;
      }
    }

    // Fallback: plain-text "Time Complexity: O(...)" outside <strong>.
    for (const label of LABELS[kind]) {
      const plainMatch = plain.match(
        new RegExp(`${label}:\\s*(O\\([^)]*\\))`, 'i'),
      );
      if (plainMatch) {
        const value = decodeEntities(plainMatch[1]);
        if (value) return value;
      }
    }
    return null;
  };

  const time = readValue('Time');
  const space = readValue('Space');
  if (!time || !space) return null;
  return { time, space };
}
