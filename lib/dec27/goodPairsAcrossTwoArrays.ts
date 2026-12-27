import type { ProblemData } from '../problems';

export const goodPairsAcrossTwoArrays: ProblemData = {
  slug: 'good-pairs-across-two-arrays',
  title: 'Good Pairs Across Two Arrays',
  number: 3162,
  difficulty: 'Easy',
  tags: ['Array', 'Math'],
  description: 'Count index pairs (i, j) where nums1[i] is divisible by nums2[j] times k.',
  leetcodeUrl: 'https://leetcode.com/problems/find-the-number-of-good-pairs-i/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int numberOfPairs(int[] nums1, int[] nums2, int k) {
        int good = 0;
        for (int a : nums1) {
            for (int b : nums2) {
                if (a % (b * k) == 0) {
                    good++;
                }
            }
        }
        return good;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int numberOfPairs(vector<int>& nums1, vector<int>& nums2, int k) {
        int good = 0;
        for (int a : nums1) {
            for (int b : nums2) {
                if (a % (b * k) == 0) {
                    good++;
                }
            }
        }
        return good;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given two integer arrays <code>nums1</code> and <code>nums2</code> of lengths <code>n</code> and <code>m</code>, and a positive integer <code>k</code>, a pair <code>(i, j)</code> is called good if <code>nums1[i]</code> is divisible by <code>nums2[j] * k</code>. Return the total number of good pairs.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums1 = [1,3,4], nums2 = [1,3,4], k = 1<br>Output: 5<br>Explanation: the good pairs are (0,0), (1,0), (1,1), (2,0) and (2,2).</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums1 = [1,2,4,12], nums2 = [2,4], k = 3<br>Output: 2<br>Explanation: the divisors are 2*3 = 6 and 4*3 = 12; only 12 is divisible by both.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= n, m &lt;= 50</code></li><li><code>1 &lt;= nums1[i], nums2[j] &lt;= 50</code></li><li><code>1 &lt;= k &lt;= 50</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The definition is already an algorithm: a pair is good when <code>nums1[i] % (nums2[j] * k) == 0</code>. There are at most 50 × 50 = 2500 index pairs, so checking every pair is cheap and completely safe.</p><p>Duplicates count separately because the problem counts index pairs, not distinct values — a nested loop over both arrays counts each index pair exactly once, duplicates included, with no bookkeeping.</p>` },
    { id: 'approach', title: 'Approach: Check Every Pair', content: `<ol><li>For each value <code>a</code> in <code>nums1</code>, scan every value <code>b</code> in <code>nums2</code>.</li><li>Form the divisor <code>b * k</code> and test <code>a % (b * k) == 0</code>.</li><li>Increment the good count for every pair that passes.</li><li>Return the count.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums1 = [1,3,4]</code>, <code>nums2 = [1,3,4]</code>, <code>k = 1</code>:</p><ol><li><strong>a = 1:</strong> divisible by 1 only. Good = 1.</li><li><strong>a = 3:</strong> divisible by 1 and by 3. Good = 3.</li><li><strong>a = 4:</strong> divisible by 1 and by 4. Good = 5.</li><li><strong>Answer:</strong> 5 pairs: (0,0), (1,0), (1,1), (2,0), (2,2).</li></ol><p>With <code>k = 3</code> in Example 2 the divisors grow to 6 and 12, and only <code>a = 12</code> passes both tests, giving 2.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n × m)</strong> — Every index pair is tested once; at most 2500 tests under the constraints.</p><p><strong>Extra space: O(1)</strong> — Only the running count is kept.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Read the constraints before optimising:</strong> n, m ≤ 50 means the straightforward double loop is the intended solution.</li><li><strong>Index pairs, not values:</strong> duplicate values each form their own pairs, and a nested loop over indices handles that for free.</li><li><strong>The divisor is <code>nums2[j] * k</code>:</strong> multiplying by k first is the whole twist compared with plain divisibility between the arrays.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Testing <code>a % b == 0</code> and forgetting the factor <code>k</code> in the divisor.</li><li>Deduplicating values with a set — repeated values must each be counted.</li><li>Swapping the roles and testing whether <code>nums2[j]</code> is divisible by <code>nums1[i] * k</code>; the dividend comes from <code>nums1</code>.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (a % (b * k) == 0) {',
    end: 'good++;',
    explanation: 'This is the good-pair test exactly as defined: nums1 value divisible by nums2 value times k.',
  },
};
