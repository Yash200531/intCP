import type { ProblemData } from '../problems';

export const tallestTriangleYouCanBuild: ProblemData = {
  slug: 'tallest-triangle-you-can-build',
  title: 'Tallest Triangle You Can Build',
  number: 3200,
  difficulty: 'Easy',
  tags: ['Math', 'Simulation'],
  description: 'Stack rows of 1, 2, 3, ... balls with alternating row colors; try each starting color and keep the tallest build.',
  leetcodeUrl: 'https://leetcode.com/problems/maximum-height-of-a-triangle/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    private int build(int first, int second) {
        int height = 0;
        int row = 1;
        while (true) {
            int need = (row % 2 == 1) ? first : second;
            if (need < row) {
                break;
            }
            if (row % 2 == 1) {
                first -= row;
            } else {
                second -= row;
            }
            height++;
            row++;
        }
        return height;
    }

    public int maxHeightOfTriangle(int red, int blue) {
        return Math.max(build(red, blue), build(blue, red));
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
private:
    int build(int first, int second) {
        int height = 0;
        int row = 1;
        while (true) {
            int need = (row % 2 == 1) ? first : second;
            if (need < row) {
                break;
            }
            if (row % 2 == 1) {
                first -= row;
            } else {
                second -= row;
            }
            height++;
            row++;
        }
        return height;
    }

public:
    int maxHeightOfTriangle(int red, int blue) {
        return max(build(red, blue), build(blue, red));
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You have <code>red</code> red balls and <code>blue</code> blue balls. Build a triangle by stacking rows: the first row has 1 ball, the second row has 2 balls, the third row has 3 balls, and so on. Rows alternate in color (one row all red, the next all blue, and so on), and you may choose which color the first row is. Return the maximum height of a triangle you can build.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: red = 2, blue = 4<br>Output: 3<br>Explanation: start blue: rows need 1 blue, 2 red, 3 blue — exactly the 4 blue and 2 red available.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: red = 2, blue = 1<br>Output: 1</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= red, blue &lt;= 100</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Height is not decided by the total ball count alone, because the rows <em>alternate</em> colors: odd rows spend one pile, even rows spend the other. Which color starts therefore matters — starting with the scarcer color wastes the expensive large rows on the pile you have least of.</p><p>There are only two possibilities for the first row, so simulate both. In each simulation, rows grow 1, 2, 3, ... and each row is paid for from its own color's pile; the build stops at the first row a pile cannot afford. The answer is the taller of the two heights.</p>` },
    { id: 'approach', title: 'Approach: Simulate Both Starting Colors', content: `<ol><li>Write a helper <code>build(first, second)</code> that tries a build where odd rows use the <code>first</code> pile and even rows use the <code>second</code> pile.</li><li>For row = 1, 2, 3, ... check whether that row's pile holds at least <code>row</code> balls. If not, stop and return the height so far.</li><li>If it can pay, subtract <code>row</code> from its pile, count the row, and continue.</li><li>Return the maximum of <code>build(red, blue)</code> and <code>build(blue, red)</code>.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>red = 2, blue = 4</code>:</p><ol><li><strong>Start red:</strong> row 1 needs 1 red (left 1), row 2 needs 2 blue (left 2), row 3 needs 3 red but only 1 remains. Height = 2.</li><li><strong>Start blue:</strong> row 1 needs 1 blue (left 3), row 2 needs 2 red (left 0), row 3 needs 3 blue (left 0). Height = 3.</li><li><strong>Answer:</strong> max(2, 3) = <strong>3</strong>.</li></ol><p>With <code>red = 2, blue = 1</code>: starting red reaches row 2 needing 2 blue with only 1 available (height 1); starting blue reaches row 2 needing 2 red (height 1). Answer: 1.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(sqrt(n))</strong> — Rows cost 1 + 2 + ... + h balls, so with at most 100 balls per pile the loop runs only a handful of rows; two simulations double a tiny constant.</p><p><strong>Extra space: O(1)</strong> — Just the two remaining counts, the row number and the height.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Two cases, both simulated:</strong> when a problem says "you may choose the starting color", the honest solution tries each choice — there are only two.</li><li><strong>Rows pay from separate piles:</strong> alternating colors means feasibility is checked per pile, not against the combined total.</li><li><strong>Helper with swapped arguments:</strong> <code>build(a, b)</code> and <code>build(b, a)</code> reuse one simulation instead of copy-pasting two loops.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Checking only the total balls (1 + 2 + ... + h &lt;= red + blue) and ignoring the color split — a height can fit in total yet be unbuildable in either color order.</li><li>Forgetting the second starting color: with <code>red = 2, blue = 4</code> the red-start build only reaches height 2, missing the answer 3.</li><li>Alternating colors <em>within</em> each row instead of per row: here each whole row is one color, and rows strictly alternate.</li></ul>` },
  ],
  annotationTarget: {
    start: 'int need = (row % 2 == 1) ? first : second;',
    end: 'if (need < row) {',
    explanation: 'Each row is paid from its own pile: odd rows from the first pile, even rows from the second. The build stops at the first row its pile cannot afford.',
  },
};
