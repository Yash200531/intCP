import type { ProblemData } from '../problems';

export const evenOddDigitBalance: ProblemData = {
  slug: 'even-odd-digit-balance',
  title: 'Even-Odd Digit Balance',
  number: 3340,
  difficulty: 'Easy',
  tags: ['String', 'Math'],
  description: 'Add the digits at even indices and at odd indices separately, then compare the two sums.',
  leetcodeUrl: 'https://leetcode.com/problems/check-balanced-string/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public boolean isBalanced(String num) {
        int evenSum = 0;
        int oddSum = 0;
        for (int i = 0; i < num.length(); i++) {
            int digit = num.charAt(i) - '0';
            if (i % 2 == 0) {
                evenSum += digit;
            } else {
                oddSum += digit;
            }
        }
        return evenSum == oddSum;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    bool isBalanced(string num) {
        int evenSum = 0;
        int oddSum = 0;
        for (int i = 0; i < (int)num.size(); i++) {
            int digit = num[i] - '0';
            if (i % 2 == 0) {
                evenSum += digit;
            } else {
                oddSum += digit;
            }
        }
        return evenSum == oddSum;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given a string <code>num</code> consisting of digits only. The string is <strong>balanced</strong> if the sum of the digits at even indices equals the sum of the digits at odd indices. Indices start at 0. Return <code>true</code> if balanced, otherwise <code>false</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: num = "1234"<br>Output: false<br>Explanation: even indices 1+3 = 4, odd indices 2+4 = 6; 4 is not equal to 6.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: num = "24123"<br>Output: true<br>Explanation: even indices 2+1+3 = 6, odd indices 4+2 = 6.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= num.length &lt;= 100</code></li><li><code>num</code> consists of digits only.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>There is nothing to search or optimise: the definition names two piles, so build both piles in one pass. Odd positions disappear into one running total, even positions into another, and at the end the two totals are simply compared.</p><p>Converting each character with <code>ch - '0'</code> turns a digit character into its numeric value without any parsing library. The parity of the index (<code>i % 2</code>) routes each digit to the right pile — that one test is the entire algorithm.</p>` },
    { id: 'approach', title: 'Approach: Two Sums in One Pass', content: `<ol><li>Initialise <code>evenSum = 0</code> and <code>oddSum = 0</code> (index 0 counts as even).</li><li>Walk the string once: convert each character to its digit value.</li><li>Add the digit to <code>evenSum</code> when <code>i % 2 == 0</code>, otherwise to <code>oddSum</code>.</li><li>Return <code>evenSum == oddSum</code>.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>num = "24123"</code>:</p><ol><li><strong>i=0, digit 2 (even):</strong> evenSum = 2.</li><li><strong>i=1, digit 4 (odd):</strong> oddSum = 4.</li><li><strong>i=2, digit 1 (even):</strong> evenSum = 3.</li><li><strong>i=3, digit 2 (odd):</strong> oddSum = 6.</li><li><strong>i=4, digit 3 (even):</strong> evenSum = 6. Compare: 6 == 6 → <strong>true</strong>.</li></ol><p>Trace <code>"1234"</code>: evenSum = 1+3 = 4, oddSum = 2+4 = 6 → <strong>false</strong>.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One pass over the string, constant work per character.</p><p><strong>Extra space: O(1)</strong> — Two integer accumulators.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Definition first:</strong> when a problem defines two groups, accumulate both in a single pass and compare at the end — no second scan needed.</li><li><strong><code>ch - '0'</code>:</strong> the standard way to turn a digit character into a number, valid because digit characters sit consecutively in the encoding.</li><li><strong>Index parity routing:</strong> <code>i % 2</code> splits any sequence into alternating teams; the same trick powers alternating-sum checks everywhere.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Taking index 1 as the first ("even") position: indices start at 0, so the first character belongs to the even sum.</li><li>Adding the character codes directly instead of <code>ch - '0'</code> — that sums ASCII values, not digits.</li><li>Comparing a difference <code>Math.abs(evenSum - oddSum) == 0</code> is equivalent but needless: the two sums can be compared head-on.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (i % 2 == 0) {',
    end: 'evenSum += digit;',
    explanation: 'Index parity routes each digit: even indices feed evenSum, the rest feed oddSum, and the two sums are compared at the end.',
  },
};
