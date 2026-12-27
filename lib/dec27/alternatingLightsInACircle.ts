import type { ProblemData } from '../problems';

export const alternatingLightsInACircle: ProblemData = {
  slug: 'alternating-lights-in-a-circle',
  title: 'Alternating Lights in a Circle',
  number: 3206,
  difficulty: 'Easy',
  tags: ['Array', 'Simulation'],
  description: 'Count groups of three consecutive tiles around a circle where the middle tile differs from both neighbours.',
  leetcodeUrl: 'https://leetcode.com/problems/alternating-groups-i/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int numberOfAlternatingGroups(int[] colors) {
        int n = colors.length;
        int count = 0;
        for (int i = 0; i < n; i++) {
            int first = colors[i];
            int second = colors[(i + 1) % n];
            int third = colors[(i + 2) % n];
            if (first != second && second != third) {
                count++;
            }
        }
        return count;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int numberOfAlternatingGroups(vector<int>& colors) {
        int n = colors.size();
        int count = 0;
        for (int i = 0; i < n; i++) {
            int first = colors[i];
            int second = colors[(i + 1) % n];
            int third = colors[(i + 2) % n];
            if (first != second && second != third) {
                count++;
            }
        }
        return count;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>There is a circle of red and blue tiles. <code>colors[i] == 0</code> is red and <code>colors[i] == 1</code> is blue. Every 3 contiguous tiles in the circle with alternating colors — the middle tile has a different color from its left and right tiles — is called an alternating group. Return the number of alternating groups. Since the tiles form a circle, the first and the last tiles are next to each other.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: colors = [1,1,1]<br>Output: 0</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: colors = [0,1,0,0,1]<br>Output: 3<br>Explanation: the alternating groups are (0,1,0), (0,1,0) wrapping past the end, and (1,0,1) wrapping back to the start.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>3 &lt;= colors.length &lt;= 100</code></li><li><code>colors[i]</code> is <code>0</code> or <code>1</code>.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>There is nothing to search for and nothing to optimise: the answer is a direct count of positions whose left and right neighbours both differ from them. On a circle every tile has two neighbours, so every index is a candidate middle — including index 0 and the last index.</p><p>Because there are only two colours, "middle differs from both neighbours" is the same as "first != second and second != third" for the triple starting anywhere. The only real idea is the circle: indices wrap with <code>% n</code>.</p>` },
    { id: 'approach', title: 'Approach: Check Every Triple, Wrap with Modulo', content: `<ol><li>Let <code>n</code> be the number of tiles.</li><li>For each starting index <code>i</code>, read the triple <code>colors[i]</code>, <code>colors[(i + 1) % n]</code> and <code>colors[(i + 2) % n]</code>.</li><li>If the first differs from the second and the second differs from the third, count one group.</li><li>Return the count after all <code>n</code> triples.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>colors = [0,1,0,0,1]</code> triple by triple:</p><ol><li><strong>Start 0:</strong> (0,1,0) — differs, differs. Count = 1.</li><li><strong>Start 1:</strong> (1,0,0) — second step is equal. No.</li><li><strong>Start 2:</strong> (0,0,1) — first step is equal. No.</li><li><strong>Start 3:</strong> (0,1,0) using wrap to index 0. Count = 2.</li><li><strong>Start 4:</strong> (1,0,1) wrapping through the start. Count = 3.</li><li><strong>Answer:</strong> 3.</li></ol><p>With <code>[1,1,1]</code> no step ever differs, so the count stays 0.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — Each tile starts exactly one constant-size triple check.</p><p><strong>Extra space: O(1)</strong> — Only the count and the loop index are kept.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>A circle has no ends:</strong> every index can be a middle, and neighbours past the last tile wrap to index 0.</li><li><strong>Modulo is the wrap:</strong> <code>(i + 1) % n</code> and <code>(i + 2) % n</code> replace special-case code for the boundary.</li><li><strong>Two colours simplify the test:</strong> with only 0 and 1, "differs from both neighbours" is exactly two inequality checks.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Stopping at <code>n - 2</code> like a straight array and missing the two groups that wrap around the end.</li><li>Counting distinct triples by hand on a fully alternating even circle — on a circle of even length every middle differs from both neighbours, so the answer is <code>n</code> there, not <code>n - 2</code>.</li><li>Using <code>!=</code> on only one side of the middle; both neighbours must differ.</li></ul>` },
  ],
  annotationTarget: {
    start: 'int second = colors[(i + 1) % n];',
    end: 'if (first != second && second != third) {',
    explanation: 'The modulo wraps the triple around the end of the circle, so the last starts are checked exactly like every other start.',
  },
};
