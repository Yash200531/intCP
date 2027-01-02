import type { ProblemData } from '../problems';

export const evenTotalEverySplitCounts: ProblemData = {
  slug: 'even-total-every-split-counts',
  title: 'Even Total, Every Split Counts',
  number: 3432,
  difficulty: 'Easy',
  tags: ['Array', 'Math', 'Parity'],
  description: 'The difference between the two sides of a split has the same parity as the total sum — so either every split counts, or none does.',
  leetcodeUrl: 'https://leetcode.com/problems/count-partitions-with-even-sum-difference/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int countPartitions(int[] nums) {
        int total = 0;
        for (int x : nums) total += x;
        if (total % 2 != 0) return 0;
        return nums.length - 1;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int countPartitions(vector<int>& nums) {
        int total = 0;
        for (int x : nums) total += x;
        if (total % 2 != 0) return 0;
        return (int)nums.size() - 1;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given an integer array <code>nums</code> of length <code>n</code>. A partition is an index <code>i</code> (<code>0 &lt;= i &lt; n-1</code>) splitting the array into <code>[0..i]</code> and <code>[i+1..n-1]</code>. Return the number of partitions where the difference between the left and right sums is even.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [10,10,3,7,6]<br>Output: 4<br>Explanation: total = 36 (even), and all 4 splits have even difference.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,2]<br>Output: 0<br>Explanation: total = 5 (odd) — no split can work.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= n &lt;= 100</code></li><li><code>1 &lt;= nums[i] &lt;= 100</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Let the left sum be <code>L</code> and the right sum be <code>R</code>, with <code>L + R = total</code>. The difference is <code>L - R = 2L - total</code>.</p><p>Parity is all that matters: <code>2L</code> is always even, so the difference is even <strong>exactly when the total is even</strong> — and parity of the total never changes as the split moves. One check decides every split at once.</p>`,
    },
    { id: 'approach', title: 'Approach: Check the Total Parity Once', content: `<ol><li>Sum the whole array.</li><li>If the total is odd, the difference at every split is odd too — return 0.</li><li>If the total is even, every one of the <code>n - 1</code> legal split positions works — return <code>n - 1</code>.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [10,10,3,7,6]</code>, total = 36 (even):</p><ol><li><strong>Split after 10:</strong> 10 vs 26, difference -16 — even.</li><li><strong>Split after 10,10:</strong> 20 vs 16, difference 4 — even.</li><li><strong>Split after 10,10,3:</strong> 23 vs 13, difference 10 — even.</li><li><strong>Split after 10,10,3,7:</strong> 30 vs 6, difference 24 — even.</li><li><strong>Answer: 4 = n - 1.</strong> Example 2's total 5 is odd, so the answer is 0 without checking any split.</li></ol>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — one pass to sum the array.</p><p><strong>Extra space: O(1)</strong> — just the running total.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Rewrite the difference:</strong> <code>L - R = 2L - total</code> exposes that only the total's parity matters.</li><li><strong>"For every split" can collapse to one test:</strong> when a property is split-independent, counting means counting positions, not checking each.</li><li><strong>Parity questions rarely need the values:</strong> even/odd arithmetic often decides everything.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Simulating every split with prefix sums:</strong> correct but misses the one-line parity insight — and risks parity slips on negative differences.</li><li><strong>Returning n instead of n-1:</strong> split positions run <code>0..n-2</code>, both sides non-empty, so there are <code>n-1</code> of them.</li><li><strong>Checking L % 2 == R % 2 per split:</strong> equivalent, but needless work when the total already settles it.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (total % 2 != 0) return 0;',
    end: 'return nums.length - 1;',
    explanation: 'Odd total means zero valid splits; even total means all n-1 splits are valid.',
  },
};
