import type { ProblemData } from '../problems';

export const setBitIndexSum: ProblemData = {
  slug: 'set-bit-index-sum',
  title: 'Set-Bit Index Sum',
  number: 2859,
  difficulty: 'Easy',
  tags: ['Array', 'Bit Manipulation'],
  description: 'Sum the values whose zero-based indices have exactly k one-bits in binary.',
  leetcodeUrl: 'https://leetcode.com/problems/sum-of-values-at-indices-with-k-set-bits/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int sumIndicesWithKSetBits(int[] nums, int k) {
        int sum = 0;
        for (int i = 0; i < nums.length; i++) {
            if (Integer.bitCount(i) == k) {
                sum += nums[i];
            }
        }
        return sum;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int sumIndicesWithKSetBits(vector<int>& nums, int k) {
        int sum = 0;
        for (int i = 0; i < (int)nums.size(); i++) {
            int x = i;
            int bits = 0;
            while (x > 0) {
                bits += x & 1;
                x >>= 1;
            }
            if (bits == k) {
                sum += nums[i];
            }
        }
        return sum;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given a zero-indexed array <code>nums</code> and an integer <code>k</code>, return the sum of the elements whose indices have exactly <code>k</code> set bits. A set bit is a <code>1</code> in the binary representation; for example, 21 is <code>10101</code> and has 3 set bits.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [5,10,1,5,2], k = 1<br>Output: 13<br>Explanation: Indices 1 (1), 2 (10) and 4 (100) each have one set bit: 10 + 1 + 2 = 13.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [4,3,2,1], k = 2<br>Output: 1<br>Explanation: Only index 3 (binary 11) has two set bits.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 1000</code></li><li><code>1 &lt;= nums[i] &lt;= 10^5</code></li><li><code>0 &lt;= k &lt;= 10</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The filter is on the index, not on the value. Write each position in binary and count its ones; keep the array value only when that count equals <code>k</code>.</p><p>Index 0 is the special case to remember: binary 0 has zero set bits, so it is kept exactly when <code>k</code> is 0.</p>` },
    { id: 'approach', title: 'Approach: Count Set Bits in the Index', content: `<ol><li>Start the answer sum at 0.</li><li>Visit indices <code>i</code> from 0 to <code>nums.length - 1</code>.</li><li>Count the set bits in <code>i</code> (for example with <code>Integer.bitCount(i)</code> in Java).</li><li>If the count equals <code>k</code>, add <code>nums[i]</code> to the sum.</li><li>Return the sum.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [5,10,1,5,2], k = 1</code>:</p><ol><li><strong>i = 0 (0):</strong> 0 set bits — skip.</li><li><strong>i = 1 (1):</strong> 1 set bit — add 10.</li><li><strong>i = 2 (10):</strong> 1 set bit — add 1.</li><li><strong>i = 3 (11):</strong> 2 set bits — skip.</li><li><strong>i = 4 (100):</strong> 1 set bit — add 2.</li></ol><p>The sum is 10 + 1 + 2 = 13.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n log n)</strong> with an explicit bit loop, because counting bits in an index shifts through its binary digits; with a built-in popcount this is effectively O(n).</p><p><strong>Extra space: O(1)</strong> — Only the running sum and bit counter are stored.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Filter the index, sum the value:</strong> The binary test looks at <code>i</code>, but the accumulation uses <code>nums[i]</code>.</li><li><strong>Zero has zero set bits:</strong> The <code>k = 0</code> case keeps only index 0.</li><li><strong>Popcount is a standard tool:</strong> Java calls it <code>Integer.bitCount</code>; in C++ the loop <code>bits += x &amp; 1; x &gt;&gt;= 1;</code> shows the same idea.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Counting set bits in <code>nums[i]</code> instead of in the index <code>i</code>.</li><li>Skipping index 0 when <code>k</code> is 0, even though 0 has exactly zero set bits.</li><li>Using 1-based positions mentally while the array is zero-indexed.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (Integer.bitCount(i) == k) {',
    end: 'sum += nums[i];',
    explanation: 'The index supplies the binary test, and only a passing index contributes its array value to the sum.',
  },
};
