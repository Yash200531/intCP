import type { ProblemData } from '../problems';

export const liftEachColumnIntoOrder: ProblemData = {
  slug: 'lift-each-column-into-order',
  title: 'Lift Each Column Into Order',
  number: 3402,
  difficulty: 'Easy',
  tags: ['Array', 'Matrix', 'Greedy'],
  description: 'Scan each column top to bottom: any cell that does not beat the cell above it gets lifted to exactly one more, and the lift joins the answer.',
  leetcodeUrl: 'https://leetcode.com/problems/minimum-operations-to-make-columns-strictly-increasing/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int minOperations(int[][] grid) {
        int ops = 0;
        int m = grid.length;
        int n = grid[0].length;
        for (int j = 0; j < n; j++) {
            for (int i = 1; i < m; i++) {
                if (grid[i][j] <= grid[i - 1][j]) {
                    int need = grid[i - 1][j] + 1 - grid[i][j];
                    ops += need;
                    grid[i][j] += need;
                }
            }
        }
        return ops;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int minOperations(vector<vector<int>>& grid) {
        int ops = 0;
        int m = grid.size();
        int n = grid[0].size();
        for (int j = 0; j < n; j++) {
            for (int i = 1; i < m; i++) {
                if (grid[i][j] <= grid[i - 1][j]) {
                    int need = grid[i - 1][j] + 1 - grid[i][j];
                    ops += need;
                    grid[i][j] += need;
                }
            }
        }
        return ops;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given an <code>m x n</code> matrix <code>grid</code> of non-negative integers. In one operation, increment any cell by 1. Return the minimum operations needed to make every column strictly increasing from top to bottom.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[3,2],[1,3],[3,4],[0,1]]<br>Output: 15<br>Explanation: column 0 costs 3 + 2 + 6 = 11 (1 becomes 4, 3 becomes 5, 0 becomes 6); column 1 costs 4 (the last 1 becomes 5).</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[3,2,1],[2,1,0],[1,2,3]]<br>Output: 12</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= m, n &lt;= 50</code></li><li><code>0 &lt;= grid[i][j] &lt; 2500</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Only increments are allowed, so a cell can never move down to meet its neighbour — it can only be lifted. And lifting a cell more than necessary is wasted work, because the only demand on it is to be <strong>strictly greater</strong> than the (already lifted) cell above it.</p><p>Columns never interact: each column must climb on its own. So the whole problem is one independent climb per column: walk down, and whenever a cell fails to beat the one above, lift it to exactly one more and charge the difference.</p>`,
    },
    { id: 'approach', title: 'Approach: Lift Only When Needed', content: `<ol><li>For each column, start at the second row — the top cell needs no lift.</li><li>If <code>grid[i][j] &lt;= grid[i-1][j]</code>, the smallest legal value is <code>grid[i-1][j] + 1</code>. Add the gap to the answer and write the lifted value back.</li><li>Writing it back matters: the next cell must beat the <em>lifted</em> value, not the original.</li><li>Return the total operations across all columns.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace column 0 of Example 1, <code>[3, 1, 3, 0]</code>:</p><ol><li><strong>3 stays.</strong> Top cell, nothing above it.</li><li><strong>1 &lt;= 3:</strong> lift to 4, charge 3. Column so far: <code>[3, 4]</code>.</li><li><strong>3 &lt;= 4:</strong> lift to 5, charge 2. Column: <code>[3, 4, 5]</code>.</li><li><strong>0 &lt;= 5:</strong> lift to 6, charge 6. Column 0 costs 11.</li></ol><p>Column 1, <code>[2, 3, 4, 1]</code>, is already climbing until the last cell: 1 must reach 5, charge 4. Total: <strong>15</strong>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(m × n)</strong> — every cell is visited once.</p><p><strong>Extra space: O(1)</strong> — the grid is lifted in place; only the counter is extra.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Greedy is forced here:</strong> increments only, and the cheapest legal value for a cell is its neighbour plus one — anything higher only raises the floor for cells below.</li><li><strong>Update in place:</strong> the lifted value is the new floor for the next row, so the grid itself carries the state.</li><li><strong>Columns are independent:</strong> no operation ever helps two columns at once, so the answer is a plain sum.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Forgetting to write the lift back:</strong> comparing against the original smaller value under-lifts every cell below.</li><li><strong>Using &lt; instead of &lt;=:</strong> equal neighbours are not <em>strictly</em> increasing, so they still need a lift of at least 1.</li><li><strong>Lifting in the wrong direction:</strong> rows are processed top to bottom; bottom-up would fight the dependency chain.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (grid[i][j] <= grid[i - 1][j]) {',
    end: 'grid[i][j] += need;',
    explanation: 'The lift: a cell that does not beat the cell above is raised to exactly one more, charged to the answer, and written back as the new floor.',
  },
};
