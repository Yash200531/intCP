import type { ProblemData } from '../problems';

export const doubleAndMissingNumber: ProblemData = {
  slug: 'double-and-missing-number',
  title: 'Double and Missing Number',
  number: 2965,
  difficulty: 'Easy',
  tags: ['Array', 'Hash Table', 'Matrix'],
  description: 'In an n by n grid holding 1 to n squared, one value appears twice and one is missing. Find both.',
  leetcodeUrl: 'https://leetcode.com/problems/find-missing-and-repeated-values/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int[] findMissingAndRepeatedValues(int[][] grid) {
        int total = grid.length * grid.length;
        boolean[] seen = new boolean[total + 1];
        int repeated = -1;

        for (int[] row : grid) {
            for (int value : row) {
                if (seen[value]) {
                    repeated = value;
                } else {
                    seen[value] = true;
                }
            }
        }

        int missing = -1;
        for (int value = 1; value <= total; value++) {
            if (!seen[value]) {
                missing = value;
            }
        }
        return new int[]{repeated, missing};
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    vector<int> findMissingAndRepeatedValues(vector<vector<int>>& grid) {
        int total = (int)grid.size() * (int)grid.size();
        vector<bool> seen(total + 1, false);
        int repeated = -1;

        for (auto& row : grid) {
            for (int value : row) {
                if (seen[value]) {
                    repeated = value;
                } else {
                    seen[value] = true;
                }
            }
        }

        int missing = -1;
        for (int value = 1; value <= total; value++) {
            if (!seen[value]) {
                missing = value;
            }
        }
        return {repeated, missing};
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an n by n grid whose values lie in the range 1 to n squared. Every value in that range appears exactly once, except one value <code>a</code> which appears twice and one value <code>b</code> which is missing. Return <code>[a, b]</code>: the repeated value first, then the missing one.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[1,3],[2,2]]<br>Output: [2,4]<br>Explanation: 2 is repeated and 4 is missing.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: grid = [[9,1,7],[8,9,2],[3,4,6]]<br>Output: [9,5]<br>Explanation: 9 is repeated and 5 is missing.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= n == grid.length == grid[i].length &lt;= 50</code></li><li><code>1 &lt;= grid[i][j] &lt;= n * n</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Think of a checklist from 1 to n squared. Walk the grid once and tick each value off. A value ticked a second time is the repeated one. After the walk, the single unticked slot on the checklist is the missing one.</p><p>A boolean array answers both questions: <code>seen[value]</code> is true when the value already appeared. The checklist has n squared + 1 slots so that the value n squared itself has a place to be ticked.</p>` },
    { id: 'approach', title: 'Approach: Tick the Checklist', content: `<ol><li>Let <code>total = n * n</code> and create a seen array of size total + 1, all false.</li><li>Visit every cell. If its value is already seen, that value is the repeated one. Otherwise mark it seen.</li><li>Scan values 1 to total. The one still unseen is the missing one.</li><li>Return the pair as <code>[repeated, missing]</code>.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>grid = [[1,3],[2,2]]</code>, where total = 4:</p><ol><li><strong>1:</strong> unseen, so tick 1. <strong>3:</strong> unseen, so tick 3.</li><li><strong>2:</strong> unseen, so tick 2. <strong>Second 2:</strong> already ticked, so repeated = 2.</li><li><strong>Checklist scan:</strong> 1, 2 and 3 are ticked. 4 was never ticked, so missing = 4.</li><li><strong>Answer:</strong> <code>[2, 4]</code>.</li></ol>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n<sup>2</sup>)</strong> — Each of the n squared cells is visited once, and the final checklist scan is another O(n squared) pass.</p><p><strong>Extra space: O(n<sup>2</sup>)</strong> — The seen array has one slot per possible value, 1 to n squared.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>One structure, two answers:</strong> The second sighting names the repeated value, and the never-seen slot names the missing one.</li><li><strong>Size the checklist for the values:</strong> Values run 1 to n squared, so the array needs n squared + 1 slots (index 0 stays unused).</li><li><strong>Order matters in the result:</strong> The statement asks for [repeated, missing], in that order.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Returning [missing, repeated] instead of the required [repeated, missing].</li><li>Making the seen array size n squared, so the value n squared itself has no slot (an index error).</li><li>Starting the missing scan at 0, where the unused slot always looks missing.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (seen[value]) {',
    end: 'repeated = value;',
    explanation: 'A value that is already ticked when it appears again is exactly the repeated value, so it is recorded at the second sighting.',
  },
};
