import type { ProblemData } from '../problems';

export const smallestDigitsKey: ProblemData = {
  slug: 'smallest-digits-key',
  title: 'Smallest Digits Make the Key',
  number: 3270,
  difficulty: 'Easy',
  tags: ['Math'],
  description: 'Pad each number to four digits, then take the smallest digit in each of the four places.',
  leetcodeUrl: 'https://leetcode.com/problems/find-the-key-of-the-numbers/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int generateKey(int num1, int num2, int num3) {
        int ans = 0;
        for (int place = 1000; place >= 1; place /= 10) {
            int a = (num1 / place) % 10;
            int b = (num2 / place) % 10;
            int c = (num3 / place) % 10;
            int digit = Math.min(a, Math.min(b, c));
            ans += digit * place;
        }
        return ans;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int generateKey(int num1, int num2, int num3) {
        int ans = 0;
        for (int place = 1000; place >= 1; place /= 10) {
            int a = (num1 / place) % 10;
            int b = (num2 / place) % 10;
            int c = (num3 / place) % 10;
            int digit = min(a, min(b, c));
            ans += digit * place;
        }
        return ans;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given three positive integers <code>num1</code>, <code>num2</code> and <code>num3</code>. Pad each one with leading zeroes until it has four digits. The <code>key</code> is the four-digit number whose digit in each place is the smallest digit among the three numbers at that same place. Return the key as a number, without leading zeroes.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: num1 = 1, num2 = 10, num3 = 1000<br>Output: 0<br>Explanation: padded numbers are 0001, 0010 and 1000; every column minimum is 0.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: num1 = 987, num2 = 879, num3 = 798<br>Output: 777</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= num1, num2, num3 &lt;= 9999</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The four places never talk to each other: the key's thousands digit only depends on the three thousands digits, and so on. So the whole problem is four independent <code>min</code> picks.</p><p>Padding is the trap and the gift — after padding, a short number like <code>1</code> contributes a real <code>0</code> digit in the thousands place, which wins almost every minimum. Reading digits by place value (<code>(num / place) % 10</code> for <code>place</code> = 1000, 100, 10, 1) makes padding automatic: higher places of a short number simply read as 0. Building the answer numerically (<code>ans += digit * place</code>) drops any leading zeroes for free.</p>` },
    { id: 'approach', title: 'Approach: Minimum Digit per Place Value', content: `<ol><li>Start with <code>ans = 0</code> and <code>place = 1000</code>.</li><li>For each place (1000, then 100, 10, 1): read the digit of each number at that place with <code>(num / place) % 10</code>.</li><li>Take the smallest of the three digits and add <code>digit * place</code> into the answer.</li><li>Drop the place by 10 and repeat. After 4 rounds, return <code>ans</code>.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>num1 = 1, num2 = 10, num3 = 1000</code> (padded: 0001, 0010, 1000):</p><ol><li><strong>place 1000:</strong> digits 0, 0, 1 → min 0. Answer: 0.</li><li><strong>place 100:</strong> digits 0, 0, 0 → min 0. Answer: 0.</li><li><strong>place 10:</strong> digits 0, 1, 0 → min 0. Answer: 0.</li><li><strong>place 1:</strong> digits 1, 0, 0 → min 0. Answer: <strong>0</strong>.</li></ol><p>Trace <code>987, 879, 798</code>: thousands digits (padded) 0, 0, 0 → 0; hundreds 9, 8, 7 → 7; tens 8, 7, 9 → 7; ones 7, 9, 8 → 7. Answer: <strong>777</strong>.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(1)</strong> — Exactly four rounds, regardless of the input values (numbers have at most four digits).</p><p><strong>Extra space: O(1)</strong> — One answer variable and the place counter.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Place-value extraction:</strong> <code>(num / place) % 10</code> pulls the digit at one place and stays in integer arithmetic — no string conversion needed.</li><li><strong>Padding participates:</strong> leading zeroes are genuine digits and usually force the key's leading digit to 0.</li><li><strong>Build numerically:</strong> adding <code>digit * place</code> means leading zeroes vanish from the result automatically, exactly as the statement asks.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Forgetting to pad: treating <code>1</code> as having thousands digit 1 instead of 0 flips Example 1 from 0 to 100.</li><li>Reading digits from the right on one number and the left on another — all three must be compared at the same place value.</li><li>Returning the string <code>"0000"</code> style answer: the key is returned as a number, so leading zeroes must go.</li></ul>` },
  ],
  annotationTarget: {
    start: 'int digit = Math.min(a, Math.min(b, c));',
    end: 'ans += digit * place;',
    explanation: 'The heart of the key: at each place value, take the smallest of the three digits and add it back at that same place.',
  },
};
