import type { ProblemData } from '../problems';

export const nextAllOnesNumber: ProblemData = {
  slug: 'next-all-ones-number',
  title: 'Next All-Ones Number',
  number: 3370,
  difficulty: 'Easy',
  tags: ['Bit Manipulation', 'Math'],
  description: 'Find the smallest number at least n whose binary form is all ones — that is always one less than a power of two.',
  leetcodeUrl: 'https://leetcode.com/problems/smallest-number-with-all-set-bits/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int smallestNumber(int n) {
        int x = 1;
        while (x - 1 < n) {
            x <<= 1;
        }
        return x - 1;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int smallestNumber(int n) {
        int x = 1;
        while (x - 1 < n) {
            x <<= 1;
        }
        return x - 1;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given a positive integer <code>n</code>. Return the smallest number <code>x</code> greater than or equal to <code>n</code> such that the binary representation of <code>x</code> contains <strong>only set bits</strong> (only 1s).</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 5<br>Output: 7<br>Explanation: the binary representation of 7 is "111".</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 10<br>Output: 15<br>Explanation: the binary representation of 15 is "1111".</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 3<br>Output: 3<br>Explanation: the binary representation of 3 is "11".</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= n &lt;= 1000</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Numbers made only of 1 bits are rare and have a closed form: <code>1</code> (1), <code>11</code> (3), <code>111</code> (7), <code>1111</code> (15), … — each one is exactly one less than a power of two: <code>2^p - 1</code>. So the problem is really: find the smallest power of two that is <strong>strictly greater</strong> than <code>n</code>, then subtract 1.</p><p>Keeping a power of two in <code>x</code> and looking at <code>x - 1</code> lets the code speak in all-ones numbers directly: <code>x</code> starts at 1 (candidate 0), and each left shift doubles it while the candidate <code>x - 1</code> is still below <code>n</code>. The loop stops at the first candidate that reaches <code>n</code>, which by construction is the smallest all-ones number at least <code>n</code>.</p>`,
    },
    { id: 'approach', title: 'Approach: Grow a Power of Two, Subtract One', content: `<ol><li>Start with <code>x = 1</code>, a power of two; the candidate all-ones number is <code>x - 1 = 0</code>.</li><li>While <code>x - 1 &lt; n</code>, shift <code>x</code> left by one bit (<code>x &lt;&lt;= 1</code>), doubling the power of two and extending the candidate by one more 1 bit.</li><li>When <code>x - 1 &gt;= n</code>, the candidate is the answer: return <code>x - 1</code>.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>n = 10</code>:</p><ol><li><code>x = 1</code>: candidate 0 &lt; 10, shift → <code>x = 2</code>.</li><li><code>x = 2</code>: candidate 1 &lt; 10, shift → <code>x = 4</code>.</li><li><code>x = 4</code>: candidate 3 &lt; 10, shift → <code>x = 8</code>.</li><li><code>x = 8</code>: candidate 7 &lt; 10, shift → <code>x = 16</code>.</li><li><code>x = 16</code>: candidate 15 &gt;= 10, stop. Answer: <strong>15</strong> (<code>1111</code>).</li></ol><p>For <code>n = 5</code> the same climb stops at candidate 7. For <code>n = 3</code> it stops immediately at candidate 3 (<code>11</code>) — <code>n</code> itself already qualifies.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(log n)</strong> — One shift per bit of <code>n</code>; at most 10 shifts for <code>n &lt;= 1000</code>.</p><p><strong>Extra space: O(1)</strong> — One variable.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>All-ones numbers are <code>2^p - 1</code>:</strong> recognising the closed form turns a search problem into "find the next power of two".</li><li><strong>Carry the power, read the candidate:</strong> holding <code>x</code> as the power of two and testing <code>x - 1</code> keeps every intermediate value meaningful — no bit-by-bit construction needed.</li><li><strong>Strictly greater, then minus one:</strong> the power of two must exceed <code>n</code> (so that <code>x - 1 &gt;= n</code>), which is why the loop condition compares <code>x - 1</code>, not <code>x</code>, against <code>n</code>.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Looping while <code>x &lt;= n</code> and returning <code>x - 1</code>: that overshoots by one whole bit length — the test must be on the candidate <code>x - 1</code>.</li><li>Starting from <code>x = 0</code> or adding bits one at a time: shifting a power of two reaches the answer in <code>O(log n)</code> steps.</li><li>Forgetting that <code>n = 1</code> and <code>n = 3</code> already qualify: the loop must allow the candidate to equal <code>n</code>.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'while (x - 1 < n) {',
    end: 'x <<= 1;',
    explanation: 'Keep doubling the power of two while the all-ones candidate x - 1 is still below n; the first candidate that reaches n is the answer.',
  },
};
