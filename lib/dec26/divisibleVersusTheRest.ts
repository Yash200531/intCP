import type { ProblemData } from '../problems';

export const divisibleVersusTheRest: ProblemData = {
  slug: 'divisible-versus-the-rest',
  title: 'Divisible Versus the Rest',
  number: 2894,
  difficulty: 'Easy',
  tags: ['Math'],
  description: 'Split 1 to n into multiples of m and the rest, then return the rest minus the multiples.',
  leetcodeUrl: 'https://leetcode.com/problems/divisible-and-non-divisible-sums-difference/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int differenceOfSums(int n, int m) {
        int total = n * (n + 1) / 2;
        int k = n / m;
        int divisible = m * k * (k + 1) / 2;
        int notDivisible = total - divisible;
        return notDivisible - divisible;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int differenceOfSums(int n, int m) {
        int total = n * (n + 1) / 2;
        int k = n / m;
        int divisible = m * k * (k + 1) / 2;
        int notDivisible = total - divisible;
        return notDivisible - divisible;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given positive integers <code>n</code> and <code>m</code>, split every integer from 1 to n into two groups. <code>num1</code> is the sum of the numbers that are <strong>not</strong> divisible by <code>m</code>, and <code>num2</code> is the sum of the numbers that <strong>are</strong> divisible by <code>m</code>. Return <code>num1 - num2</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 10, m = 3<br>Output: 19<br>Explanation: not divisible by 3: 1+2+4+5+7+8+10 = 37. divisible by 3: 3+6+9 = 18. 37 - 18 = 19.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 5, m = 1<br>Output: -15<br>Explanation: every number is divisible by 1, so num1 = 0 and num2 = 1+2+3+4+5 = 15. 0 - 15 = -15.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= n, m &lt;= 1000</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The whole range 1 to n has one known sum: n(n + 1) / 2. If you can find the divisible group's sum, the other group is just what is left over.</p><p>The multiples of m up to n are simply m, 2m, 3m, up to km, where k = n / m (integer division). Factor the m out and that sum is m × (1 + 2 + ... + k), another triangular formula. No loop over the range is needed at all.</p>` },
    { id: 'approach', title: 'Approach: Two Triangular Sums', content: `<ol><li>Let <code>total = n * (n + 1) / 2</code>, the sum of 1 to n.</li><li>Let <code>k = n / m</code>: how many multiples of m fit inside the range.</li><li>The divisible sum is <code>m * k * (k + 1) / 2</code> — m times the sum 1 to k.</li><li>The not-divisible sum is <code>total - divisible</code>. Return it minus the divisible sum.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>n = 10, m = 3</code>:</p><ol><li><strong>total:</strong> 10 × 11 / 2 = 55.</li><li><strong>k:</strong> 10 / 3 = 3, so the multiples are 3, 6 and 9.</li><li><strong>divisible:</strong> 3 × 3 × 4 / 2 = 18. Check: 3 + 6 + 9 = 18.</li><li><strong>notDivisible:</strong> 55 - 18 = 37.</li><li><strong>Answer:</strong> 37 - 18 = 19.</li></ol>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(1)</strong> — Two formulas and a subtraction. No loop runs.</p><p><strong>Extra space: O(1)</strong> — A few local integers.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Split, then subtract:</strong> find one group's sum and the other group is total minus it.</li><li><strong>Multiples factor out:</strong> m + 2m + ... + km is m × (1 + ... + k), so the triangular formula applies.</li><li><strong>Integer division counts:</strong> n / m floors to exactly the number of multiples that fit.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Swapping the subtraction order: the answer is not-divisible minus divisible, so it can go negative (for example n = 5, m = 1 gives -15).</li><li>Forgetting that k can be 0 when m is bigger than n, making the divisible sum 0.</li><li>Writing <code>m * k * (k + 1) / 2</code> in the wrong order with floating division, instead of all-integer arithmetic.</li></ul>` },
  ],
  annotationTarget: {
    start: 'int k = n / m;',
    end: 'int divisible = m * k * (k + 1) / 2;',
    explanation: 'Integer division counts the multiples of m up to n, and factoring m out turns their sum into one triangular formula.',
  },
};
