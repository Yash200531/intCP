import type { ProblemData } from '../problems';

export const oneStepToDivisibleByThree: ProblemData = {
  slug: 'one-step-to-divisible-by-three',
  title: 'One Step to Divisible by Three',
  number: 3190,
  difficulty: 'Easy',
  tags: ['Array', 'Math'],
  description: 'Add or subtract 1 from any element per operation; count the minimum operations to make every element divisible by 3.',
  leetcodeUrl: 'https://leetcode.com/problems/find-minimum-operations-to-make-all-elements-divisible-by-three/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int minimumOperations(int[] nums) {
        int operations = 0;
        for (int x : nums) {
            int remainder = x % 3;
            if (remainder == 1) {
                operations++; // step down to the multiple below
            } else if (remainder == 2) {
                operations++; // step up to the multiple above
            }
        }
        return operations;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int minimumOperations(vector<int>& nums) {
        int operations = 0;
        for (int x : nums) {
            int remainder = x % 3;
            if (remainder == 1) {
                operations++; // step down to the multiple below
            } else if (remainder == 2) {
                operations++; // step up to the multiple above
            }
        }
        return operations;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an integer array <code>nums</code>, in one operation you can add or subtract 1 from any element. Return the minimum number of operations to make all elements of <code>nums</code> divisible by 3.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,3,4]<br>Output: 3<br>Explanation: subtract 1 from 1, add 1 to 2, and subtract 1 from 4.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,6,9]<br>Output: 0</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 50</code></li><li><code>1 &lt;= nums[i] &lt;= 50</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Elements never interact: each one must reach a multiple of 3 on its own, so the total cost is the sum of the per-element costs. And a single number's cost depends only on its remainder when divided by 3.</p><p>Remainder 0 is already divisible. Remainder 1 is one step down from the next lower multiple. Remainder 2 is one step up from the next higher multiple. Every non-multiple is therefore exactly <strong>one</strong> operation away — in the short direction.</p>` },
    { id: 'approach', title: 'Approach: One Operation per Non-Multiple', content: `<ol><li>For each <code>x</code>, compute <code>remainder = x % 3</code>.</li><li>If the remainder is 1, one step down fixes it: add 1.</li><li>If the remainder is 2, one step up fixes it: add 1.</li><li>If the remainder is 0, add nothing. Return the total.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [1,2,3,4]</code>:</p><ol><li><strong>1 % 3 = 1:</strong> step down to 0. Operations = 1.</li><li><strong>2 % 3 = 2:</strong> step up to 3. Operations = 2.</li><li><strong>3 % 3 = 0:</strong> already divisible. Operations stays 2.</li><li><strong>4 % 3 = 1:</strong> step down to 3. Operations = 3.</li><li><strong>Answer:</strong> 3.</li></ol><p>With <code>[3,6,9]</code> every remainder is 0, so the answer is 0.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One remainder check per element.</p><p><strong>Extra space: O(1)</strong> — Only the running operation count is kept.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Remainder decides:</strong> for divisibility by 3, only <code>x % 3</code> matters — 0, 1 or 2.</li><li><strong>Both directions are allowed:</strong> remainder 1 goes down, remainder 2 goes up, and each costs exactly 1, which is <code>min(x % 3, 3 - x % 3)</code>.</li><li><strong>Independent elements, additive costs:</strong> when operations on one element never help another, solve each element alone and sum.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Charging 2 for remainder 2, as if you could only step down — stepping up from 2 reaches 3 in one operation.</li><li>Charging the remainder itself (<code>x % 3</code>) instead of the shorter direction; remainder 2 would become 2 instead of 1.</li><li>Forgetting remainder 1 can step down to a multiple (for example 4 to 3), not only up.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (remainder == 1) {',
    end: 'operations++; // step up to the multiple above',
    explanation: 'Remainder 1 steps down and remainder 2 steps up — each non-multiple is exactly one operation from a multiple of 3.',
  },
};
