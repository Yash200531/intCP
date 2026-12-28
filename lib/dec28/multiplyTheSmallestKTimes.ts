import type { ProblemData } from '../problems';

export const multiplyTheSmallestKTimes: ProblemData = {
  slug: 'multiply-the-smallest-k-times',
  title: 'Multiply the Smallest, K Times',
  number: 3264,
  difficulty: 'Easy',
  tags: ['Array', 'Simulation'],
  description: 'K times, find the first occurrence of the smallest element and multiply it by the multiplier; return the final array.',
  leetcodeUrl: 'https://leetcode.com/problems/final-array-state-after-k-multiplication-operations-i/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int[] getFinalState(int[] nums, int k, int multiplier) {
        for (int step = 0; step < k; step++) {
            int minIndex = 0;
            for (int i = 1; i < nums.length; i++) {
                if (nums[i] < nums[minIndex]) {
                    minIndex = i;
                }
            }
            nums[minIndex] *= multiplier;
        }
        return nums;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    vector<int> getFinalState(vector<int>& nums, int k, int multiplier) {
        for (int step = 0; step < k; step++) {
            int minIndex = 0;
            for (int i = 1; i < (int)nums.size(); i++) {
                if (nums[i] < nums[minIndex]) {
                    minIndex = i;
                }
            }
            nums[minIndex] *= multiplier;
        }
        return nums;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given an integer array <code>nums</code>, an integer <code>k</code>, and an integer <code>multiplier</code>. Repeat the following <code>k</code> times: find the smallest element in <code>nums</code> — if several elements share that minimum, pick the one with the smallest index — and multiply it by <code>multiplier</code>. Return the final array.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [2,1,3,5,6], k = 5, multiplier = 2<br>Output: [8,4,6,5,6]<br>Explanation: multiply 1 at index 1, then the first 2 at index 0, then 2 at index 1, then 3 at index 2, then the first 4 at index 0.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2], k = 3, multiplier = 4<br>Output: [16,8]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 100</code></li><li><code>1 &lt;= nums[i] &lt;= 100</code></li><li><code>1 &lt;= k &lt;= 10</code></li><li><code>1 &lt;= multiplier &lt;= 5</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The statement is already the algorithm: <code>k</code> times, find the minimum and multiply it. With <code>n &lt;= 100</code> and <code>k &lt;= 10</code>, a fresh linear scan for the minimum each round costs at most 1000 comparisons — nothing.</p><p>The one detail that matters is the tie-break: when the minimum appears several times, the <strong>first</strong> index is multiplied. A scan that updates only on a strict <code>&lt;</code> keeps the earliest minimum automatically, because later equal values never replace it.</p>` },
    { id: 'approach', title: 'Approach: Scan for the First Minimum, Multiply, Repeat', content: `<ol><li>Repeat <code>k</code> times:</li><li>Scan the array keeping <code>minIndex</code> of the smallest value, updating only when a strictly smaller value appears — this keeps the first occurrence on ties.</li><li>Multiply <code>nums[minIndex]</code> by <code>multiplier</code> in place.</li><li>Return the array after all <code>k</code> rounds.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [2,1,3,5,6], k = 5, multiplier = 2</code>:</p><ol><li><strong>Round 1:</strong> minimum 1 at index 1 becomes 2. Array: [2,2,3,5,6].</li><li><strong>Round 2:</strong> minimum 2, first at index 0 becomes 4. Array: [4,2,3,5,6].</li><li><strong>Round 3:</strong> minimum 2 at index 1 becomes 4. Array: [4,4,3,5,6].</li><li><strong>Round 4:</strong> minimum 3 at index 2 becomes 6. Array: [4,4,6,5,6].</li><li><strong>Round 5:</strong> minimum 4, first at index 0 becomes 8. Array: [8,4,6,5,6].</li><li><strong>Answer:</strong> [8,4,6,5,6].</li></ol><p>Note rounds 2 and 5: with two 4s/2s present, the leftmost one is always the one multiplied.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(k x n)</strong> — One linear minimum-scan per round; at most 10 x 100 = 1000 steps under the constraints.</p><p><strong>Extra space: O(1)</strong> — The array is updated in place; only the minimum index is tracked.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Read the constraints before optimising:</strong> <code>k &lt;= 10</code> and <code>n &lt;= 100</code> make repeated scans the intended, clearest solution — a heap would add machinery for no gain in this "I" version.</li><li><strong>Strict &lt; keeps the first minimum:</strong> updating only on a strictly smaller value is exactly how the smallest-index tie-break falls out of a plain scan.</li><li><strong>Minimum changes after multiplying:</strong> the next round's minimum is a different element, which is why the scan repeats instead of sorting once.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Using <code>&lt;=</code> in the scan, which keeps the <em>last</em> minimum on ties — the statement demands the first index.</li><li>Sorting once and multiplying the first <code>k</code> elements: multiplying changes the order, so later rounds target different positions (round 5 above hits index 0 again).</li><li>Stopping early when the array "looks sorted" — all <code>k</code> rounds always run, even if the minimum seems settled.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (nums[i] < nums[minIndex]) {',
    end: 'nums[minIndex] *= multiplier;',
    explanation: 'Strict < keeps the first minimum on ties, then that single element is multiplied — repeated k times with a fresh scan each round.',
  },
};
