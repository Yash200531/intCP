/**
 * Playground template imports, built from the walkthrough data.
 *
 * The full-code playground's template picker does not invent code: every
 * template is either a small starter example kept in the playground
 * component, a just-logic template from lib/logicMode (already a complete
 * runnable file: the site's imports + Solution + Main harness), or a
 * walkthrough's own Java solution wrapped so the file still runs:
 *
 * - Walkthrough solutions are demoted to a package-private `class Solution`
 *   (a file has only one public class, and that slot belongs to Main here),
 *   `import java.util.*;` is added when missing, and the standard
 *   ListNode/TreeNode helpers are appended when the solution references
 *   them without defining them.
 * - A tiny Main with a TODO call site is appended so Run works out of the
 *   box and tells the user where to hook their own call in. The Solution
 *   logic itself is inserted verbatim.
 *
 * This module is imported by the playground page on the server, so the
 * walkthrough corpus never ships as client JavaScript just for the picker.
 * The rules-based search here ranks by title/tags/description keywords;
 * embedding-powered suggestions are a separate later stage and are not
 * used here.
 */

import type { ProblemData } from './problems';
import { LOGIC_TEMPLATES } from './logicMode';

export type PlaygroundTemplateKind = 'starter' | 'runnable' | 'walkthrough';

export interface PlaygroundTemplate {
  kind: PlaygroundTemplateKind;
  /** Walkthrough slug, or a stable id for starter examples. */
  sourceId: string;
  title: string;
  /** Short comparable line shown under the title. */
  subtitle: string;
  tags: string[];
  description: string;
  code: string;
  input: string;
  /** Walkthrough path for walkthrough-derived templates. */
  href?: string;
}

const LIST_NODE_HELPER = `
class ListNode {
    int val;
    ListNode next;

    ListNode() {
    }

    ListNode(int val) {
        this.val = val;
    }

    ListNode(int val, ListNode next) {
        this.val = val;
        this.next = next;
    }
}
`;

const TREE_NODE_HELPER = `
class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;

    TreeNode() {
    }

    TreeNode(int val) {
        this.val = val;
    }

    TreeNode(int val, TreeNode left, TreeNode right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}
`;

function withUtilImport(code: string): string {
  if (/^\s*import\s+java\.util\.\*;/m.test(code)) return code;
  return `import java.util.*;\n\n${code}`;
}

function appendMissingHelpers(code: string): string {
  let out = code;
  if (/\bListNode\b/.test(out) && !/\bclass\s+ListNode\b/.test(out)) {
    out += LIST_NODE_HELPER;
  }
  if (/\bTreeNode\b/.test(out) && !/\bclass\s+TreeNode\b/.test(out)) {
    out += TREE_NODE_HELPER;
  }
  return out;
}

function buildWalkthroughRunnable(problem: ProblemData, solutionCode: string): string {
  const logic = LOGIC_TEMPLATES[problem.slug];
  if (logic) {
    // Identical assembly to just-logic mode: site imports + Solution + harness.
    return `${logic.prefix}${logic.starter}\n${logic.suffix}`;
  }

  const demoted = solutionCode.replace(/^\s*public\s+class\s+Solution\b/m, 'class Solution');
  let body = withUtilImport(demoted.trim());
  body = appendMissingHelpers(body);

  const header =
    `// Imported from the intCP walkthrough "${problem.title}" (#${problem.number}, ${problem.difficulty}).\n` +
    `// Walkthrough: /problems/${problem.slug}\n` +
    `// The Solution logic below is the walkthrough's own Java. Hook your call into Main, then press Run.\n\n`;

  const main =
    /\bclass\s+Main\b/.test(body)
      ? ''
      : `\nclass Main {\n    public static void main(String[] args) {\n        // TODO: call your Solution method here and print the result.\n        System.out.println("Imported the '${problem.title}' walkthrough logic. Add your Main call, then press Run.");\n    }\n}\n`;

  return `${header}${body}\n${main}`;
}

export function buildPlaygroundTemplates(problems: ProblemData[]): PlaygroundTemplate[] {
  const templates: PlaygroundTemplate[] = [];

  for (const problem of problems) {
    const javaSolution = problem.solutions.find((s) => s.language === 'java');
    if (!javaSolution) continue;

    const isRunnable = Boolean(LOGIC_TEMPLATES[problem.slug]);
    templates.push({
      kind: isRunnable ? 'runnable' : 'walkthrough',
      sourceId: problem.slug,
      title: problem.title,
      subtitle: `#${problem.number} · ${problem.difficulty} · ${(problem.tags ?? []).join(', ')}`,
      tags: problem.tags ?? [],
      description: problem.description,
      code: buildWalkthroughRunnable(problem, javaSolution.code),
      input: '',
      href: `/problems/${problem.slug}`,
    });
  }

  // Runnable practice first (they print real expected output as-is), then
  // walkthrough logic by problem number.
  templates.sort((a, b) => {
    const rank = (t: PlaygroundTemplate) => (t.kind === 'runnable' ? 0 : 1);
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    const num = (t: PlaygroundTemplate) => {
      const m = t.subtitle.match(/^#(\d+)/);
      return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER;
    };
    if (num(a) !== num(b)) return num(a) - num(b);
    return a.title.localeCompare(b.title);
  });

  return templates;
}

function templateHaystacks(template: PlaygroundTemplate): { title: string; slug: string; tags: string; description: string; subtitle: string } {
  return {
    title: template.title.toLowerCase(),
    slug: template.sourceId.toLowerCase().replace(/[-_]+/g, ' '),
    tags: template.tags.join(' ').toLowerCase(),
    description: template.description.toLowerCase(),
    subtitle: template.subtitle.toLowerCase(),
  };
}

function scoreTemplate(template: PlaygroundTemplate, tokens: string[]): number | null {
  const hay = templateHaystacks(template);
  let score = 0;
  for (const token of tokens) {
    let tokenScore = 0;
    if (hay.title.includes(token)) tokenScore += 6;
    if (hay.slug.includes(token)) tokenScore += 4;
    if (hay.tags.includes(token)) tokenScore += 3;
    if (hay.description.includes(token)) tokenScore += 1;
    if (hay.subtitle.includes(token)) tokenScore += 1;
    // Exact problem-number matches ("1", "#1") are decisive.
    if (token === template.subtitle.split(' ')[0]?.replace('#', '')) tokenScore += 8;
    if (tokenScore === 0) return null;
    score += tokenScore;
  }
  return score;
}

/**
 * Rules-based template search: every query token must match somewhere
 * (title, slug words, tags, description, or subtitle), ranked by where it
 * matched. An empty query returns everything in build order.
 */
export function searchPlaygroundTemplates(
  templates: PlaygroundTemplate[],
  query: string,
): PlaygroundTemplate[] {
  const tokens = query
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^#/, ''))
    .filter(Boolean);
  if (tokens.length === 0) return templates;

  const scored: { template: PlaygroundTemplate; score: number; index: number }[] = [];
  templates.forEach((template, index) => {
    const score = scoreTemplate(template, tokens);
    if (score !== null) scored.push({ template, score, index });
  });
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((s) => s.template);
}
