import type { ProblemData } from '../problems';

export const threeSidesOneTriangle: ProblemData = {
  slug: 'three-sides-one-triangle',
  title: 'Three Sides, One Triangle',
  number: 3024,
  difficulty: 'Easy',
  tags: ['Array', 'Math'],
  description: 'Name the triangle three side lengths can (or cannot) close: equilateral, isosceles, scalene, or none.',
  leetcodeUrl: 'https://leetcode.com/problems/type-of-triangle/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public String triangleType(int[] nums) {
        int a = nums[0];
        int b = nums[1];
        int c = nums[2];

        if (a + b <= c || a + c <= b || b + c <= a) {
            return "none";
        }
        if (a == b && b == c) {
            return "equilateral";
        }
        if (a == b || b == c || a == c) {
            return "isosceles";
        }
        return "scalene";
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    string triangleType(vector<int>& nums) {
        int a = nums[0];
        int b = nums[1];
        int c = nums[2];

        if (a + b <= c || a + c <= b || b + c <= a) {
            return "none";
        }
        if (a == b && b == c) {
            return "equilateral";
        }
        if (a == b || b == c || a == c) {
            return "isosceles";
        }
        return "scalene";
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given a zero-indexed array <code>nums</code> of size 3 holding three proposed side lengths. First decide whether they can close into a triangle at all: the sum of every pair of sides must be greater than the third side. If any pair fails, return <code>"none"</code>. Otherwise an equilateral triangle has all three sides equal, an isosceles triangle has exactly two sides equal, and a scalene triangle has all sides different.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,3,3]<br>Output: "equilateral"<br>Explanation: all three sides are equal.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,4,5]<br>Output: "scalene"<br>Explanation: 3 + 4 = 7 is greater than 5, 3 + 5 = 8 is greater than 4, and 4 + 5 = 9 is greater than 3, so a triangle closes and all sides differ.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>nums.length == 3</code></li><li><code>1 &lt;= nums[i] &lt;= 100</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Two sticks can only meet the third if, together, they reach farther than it. So validity is three small additions: a + b, a + c and b + c must each beat the remaining side. Equality is not enough: sides 1, 2 and 3 lie flat in a line (1 + 2 = 3) and never close a triangle.</p><p>Only after the triangle is known to close do the equalities matter. All equal is equilateral, exactly one pair equal is isosceles, and no pair equal is scalene.</p>` },
    { id: 'approach', title: 'Approach: Validity First, Then Count Equals', content: `<ol><li>Read the three sides into <code>a</code>, <code>b</code> and <code>c</code>.</li><li>If any pair sums to the third side or less, return <code>"none"</code>.</li><li>If all three sides are equal, return <code>"equilateral"</code>.</li><li>If any one pair is equal, return <code>"isosceles"</code>.</li><li>Otherwise return <code>"scalene"</code>.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [3,4,5]</code>, so a = 3, b = 4, c = 5:</p><ol><li><strong>Validity:</strong> 3 + 4 = 7 is greater than 5, 3 + 5 = 8 is greater than 4, and 4 + 5 = 9 is greater than 3. All three checks pass, so the sides close.</li><li><strong>All equal?</strong> 3, 4 and 5 are not all equal.</li><li><strong>A pair equal?</strong> No pair among 3, 4, 5 is equal either.</li><li><strong>Answer:</strong> <code>"scalene"</code>.</li></ol><p>Try <code>[1,1,3]</code> as a contrast: two sides are equal, but 1 + 1 = 2 does not beat 3, so the answer is <code>"none"</code>, not isosceles.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(1)</strong> — Only three sides are read and a constant number of sums and comparisons are made.</p><p><strong>Extra space: O(1)</strong> — Three local variables hold the sides.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Validity before naming:</strong> A flat or impossible triple of lengths has no type at all, however equal some sides look.</li><li><strong>Strictly greater:</strong> The triangle inequality is strict. Equality (1 + 2 = 3) is a degenerate line, not a triangle.</li><li><strong>Order the equality checks:</strong> Test all-equal before any-pair-equal, or equilateral would be swallowed by isosceles.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Checking equalities before validity, so <code>[1,1,3]</code> is wrongly named isosceles instead of none.</li><li>Using <code>>=</code> instead of <code>></code>, which accepts degenerate triples such as 1, 2, 3.</li><li>Returning "isosceles" for an equilateral triangle because the any-pair test runs first.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (a + b <= c || a + c <= b || b + c <= a) {',
    end: 'return "none";',
    explanation: 'Validity is decided first: if any pair of sides fails to beat the third side, the triple cannot close a triangle and the answer is none.',
  },
};
