import type { ProblemData } from '../problems';

export const zigzagEveryOtherSkipped: ProblemData = {
  slug: 'zigzag-every-other-skipped',
  title: 'Zigzag, Every Other Skipped',
  number: 3417,
  difficulty: 'Easy',
  tags: ['Array', 'Matrix', 'Simulation'],
  description: 'Walk the grid in zigzag order (right, then left, alternating) and keep only every other cell visited — the keep/skip toggle runs across the whole walk, never resetting per row.',
  leetcodeUrl: 'https://leetcode.com/problems/zigzag-grid-traversal-with-skip/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public List<Integer> zigzagTraversal(int[][] grid) {
        List<Integer> result = new ArrayList<>();
        boolean take = true;
        int m = grid.length;
        int n = grid[0].length;
        for (int i = 0; i < m; i++) {
            if (i % 2 == 0) {
                for (int j = 0; j < n; j++) {
                    if (take) {
                        result.add(grid[i][j]);
                    }
                    take = !take;
                }
            } else {
                for (int j = n - 1; j >= 0; j--) {
                    if (take) {
                        result.add(grid[i][j]);
                    }
                    take = !take;
                }
            }
        }
        return result;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    vector<int> zigzagTraversal(vector<vector<int>>& grid) {
        vector<int> result;
        bool take = true;
        int m = grid.size();
        int n = grid[0].size();
        for (int i = 0; i < m; i++) {
            if (i % 2 == 0) {
                for (int j = 0; j < n; j++) {
                    if (take) {
                        result.push_back(grid[i][j]);
                    }
                    take = !take;
                }
            } else {
                for (int j = n - 1; j >= 0; j--) {
                    if (take) {
                        result.push_back(grid[i][j]);
                    }
                    take = !take;
                }
            }
        }
        return result;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an <code>m x n</code> grid, traverse it in zigzag order: row 0 left-to-right, row 1 right-to-left, alternating until every row is visited. Skip every alternate cell during the traversal. Return the visited values in order.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[1,2],[3,4]]<br>Output: [1,4]</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[2,1],[2,1],[2,1]]<br>Output: [2,1,2]</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[1,2,3],[4,5,6],[7,8,9]]<br>Output: [1,3,5,7,9]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= m, n &lt;= 50</code></li><li><code>1 &lt;= grid[i][j] &lt;= 2500</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Two rhythms run at once. The <strong>direction rhythm</strong> flips every row: even rows go right, odd rows go left. The <strong>keep/skip rhythm</strong> flips every <em>cell</em>: take, skip, take, skip… — and crucially it does <strong>not</strong> reset at row boundaries. It is one global toggle over the whole zigzag visit order.</p><p>Once you see the walk as a single sequence of cells (1, 2, 3, 6, 5, 4, 7, 8, 9 for Example 3), the solution writes itself: walk the sequence, keep every other.</p>`,
    },
    { id: 'approach', title: 'Approach: One Toggle for the Whole Walk', content: `<ol><li>Keep a boolean <code>take</code>, initially <code>true</code> (the first cell, top-left, is always kept).</li><li>For each row: even rows iterate <code>j</code> from 0 upward, odd rows from <code>n-1</code> downward.</li><li>At every cell: if <code>take</code> is true, append the value; then flip <code>take</code> — whether the cell was kept or skipped.</li><li>Never reset <code>take</code> between rows. Return the collected values.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace Example 3. Zigzag visit order: <code>1, 2, 3, 6, 5, 4, 7, 8, 9</code>.</p><ol><li><strong>Row 0 (left→right):</strong> take=✓ keep 1, flip; skip 2, flip; keep 3, flip. Toggle now <code>false</code>.</li><li><strong>Row 1 (right→left, visiting 6, 5, 4):</strong> toggle is still false, so skip 6, flip; keep 5, flip; skip 4, flip. Toggle back to <code>true</code>.</li><li><strong>Row 2 (left→right):</strong> keep 7, skip 8, keep 9.</li></ol><p>Result: <code>[1,3,5,7,9]</code>. Example 1 (<code>[[1,2],[3,4]]</code>) visits 1, 2, 4, 3 and keeps the 1st and 3rd: <code>[1,4]</code>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(m × n)</strong> — every cell is visited exactly once.</p><p><strong>Extra space: O(1)</strong> beyond the output list — one boolean of state.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>State scope is the whole puzzle:</strong> the toggle belongs to the traversal, not the row. Resetting it per row silently changes answers on odd-width grids.</li><li><strong>Flatten first, then simplify:</strong> writing out the flat visit order (1,2,3,6,5,4,7,8,9) turns a 2D rules problem into a 1D keep-every-other exercise.</li><li><strong>Direction by parity:</strong> <code>i % 2</code> picks the loop direction; the toggle handles the rest uniformly in both branches.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Resetting <code>take</code> each row:</strong> harmless on even-width grids (each row flips it an even number of times), wrong on odd widths — Example 3 would keep 6 and 4 instead of 5.</li><li><strong>Flipping only when keeping:</strong> the toggle must flip at <em>every</em> visited cell, kept or skipped.</li><li><strong>Forgetting the reverse loop bounds:</strong> odd rows run <code>j = n-1</code> down to <code>0</code>; a forward loop there reads the row backwards.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (take) {',
    end: 'take = !take;',
    explanation: 'Keep the cell if the global toggle says so, then flip the toggle — at every cell, in every row, with no resets.',
  },
};
