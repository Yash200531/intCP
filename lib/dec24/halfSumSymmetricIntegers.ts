import type { ProblemData } from '../problems';

export const halfSumSymmetricIntegers: ProblemData = {
  slug: 'half-sum-symmetric-integers',
  title: 'Half-Sum Symmetric Integers',
  number: 2843,
  difficulty: 'Easy',
  tags: ['Math', 'String'],
  description: 'Count integers in a range whose first-half digit sum equals the second-half digit sum.',
  leetcodeUrl: 'https://leetcode.com/problems/count-symmetric-integers/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int countSymmetricIntegers(int low, int high) {
        int count = 0;
        for (int x = low; x <= high; x++) {
            String s = Integer.toString(x);
            if (s.length() % 2 == 1) {
                continue;
            }
            int half = s.length() / 2;
            int leftSum = 0;
            int rightSum = 0;
            for (int i = 0; i < half; i++) {
                leftSum += s.charAt(i) - '0';
                rightSum += s.charAt(i + half) - '0';
            }
            if (leftSum == rightSum) {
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
    int countSymmetricIntegers(int low, int high) {
        int count = 0;
        for (int x = low; x <= high; x++) {
            string s = to_string(x);
            if (s.length() % 2 == 1) {
                continue;
            }
            int half = s.length() / 2;
            int leftSum = 0;
            int rightSum = 0;
            for (int i = 0; i < half; i++) {
                leftSum += s[i] - '0';
                rightSum += s[i + half] - '0';
            }
            if (leftSum == rightSum) {
                count++;
            }
        }
        return count;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given positive integers <code>low</code> and <code>high</code>, an integer with an even number of digits is symmetric when the sum of its first-half digits equals the sum of its second-half digits. Numbers with an odd number of digits are never symmetric. Return the count of symmetric integers from <code>low</code> to <code>high</code> inclusive.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: low = 1, high = 100<br>Output: 9<br>Explanation: 11, 22, 33, 44, 55, 66, 77, 88 and 99.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: low = 1200, high = 1230<br>Output: 4<br>Explanation: 1203, 1212, 1221 and 1230.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= low &lt;= high &lt;= 10^4</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>“Symmetric” here does not mean the digits read the same backward. It only compares two sums: the left half against the right half.</p><p>The range is tiny (at most 10,000), so checking every number directly is simple and fast enough. Odd-length numbers are skipped immediately because they cannot be split into equal halves.</p>` },
    { id: 'approach', title: 'Approach: Check Each Number by Halves', content: `<ol><li>Loop <code>x</code> from <code>low</code> to <code>high</code> inclusive.</li><li>Convert <code>x</code> to digits and skip it when the digit count is odd.</li><li>Let <code>half</code> be half the digit count.</li><li>Add the first <code>half</code> digits into <code>leftSum</code> and the last <code>half</code> digits into <code>rightSum</code>.</li><li>Count <code>x</code> when the two sums are equal.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace Example 2, <code>low = 1200, high = 1230</code>:</p><ol><li><strong>1203:</strong> left 1 + 2 = 3, right 0 + 3 = 3 — count.</li><li><strong>1212:</strong> left 1 + 2 = 3, right 1 + 2 = 3 — count.</li><li><strong>1221:</strong> left 1 + 2 = 3, right 2 + 1 = 3 — count.</li><li><strong>1230:</strong> left 1 + 2 = 3, right 3 + 0 = 3 — count.</li></ol><p>No other number in the range balances its halves, so the answer is 4. Notice 1203 counts even though it is not a palindrome.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O((high - low + 1) * d)</strong> — Each number contributes at most <code>d</code> digit operations, where <code>d</code> is at most 5 under the constraints.</p><p><strong>Extra space: O(d)</strong> — For the digit string of the current number.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Split before summing:</strong> Odd digit counts have no equal halves, so they are rejected before any addition.</li><li><strong>Equal sums, not equal digits:</strong> 1203 passes because 1 + 2 and 0 + 3 both equal 3.</li><li><strong>Small ranges allow direct checks:</strong> With <code>high</code> at most 10^4, a clear loop beats a clever digit formula.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Testing for a palindrome instead of equal half sums misses numbers like 1203.</li><li>Letting odd-length numbers through with integer division creates a false middle digit.</li><li>Forgetting that the range is inclusive at both ends.</li></ul>` },
  ],
  annotationTarget: {
    start: 'leftSum += s.charAt(i) - \'0\';',
    end: 'rightSum += s.charAt(i + half) - \'0\';',
    explanation: 'Each position i adds one left-half digit and its mirror partner from the right half, so the two running sums stay directly comparable.',
  },
};
