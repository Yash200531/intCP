import type { ProblemData } from '../problems';

export const tallestOddSmallestEven: ProblemData = {
  slug: 'tallest-odd-smallest-even',
  title: 'Tallest Odd, Smallest Even',
  number: 3442,
  difficulty: 'Easy',
  tags: ['String', 'Hash Map', 'Counting'],
  description: 'Count letter frequencies, keep the biggest odd count and the smallest even count, and subtract — the two extremes are independent choices.',
  leetcodeUrl: 'https://leetcode.com/problems/maximum-difference-between-even-and-odd-frequency-i/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int maxDifference(String s) {
        int[] freq = new int[26];
        for (int i = 0; i < s.length(); i++) {
            freq[s.charAt(i) - 'a']++;
        }
        int maxOdd = 0;
        int minEven = Integer.MAX_VALUE;
        for (int f : freq) {
            if (f == 0) continue;
            if (f % 2 == 1) maxOdd = Math.max(maxOdd, f);
            else minEven = Math.min(minEven, f);
        }
        return maxOdd - minEven;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int maxDifference(string s) {
        int freq[26] = {0};
        for (char c : s) freq[c - 'a']++;
        int maxOdd = 0, minEven = INT_MAX;
        for (int f : freq) {
            if (f == 0) continue;
            if (f % 2 == 1) maxOdd = max(maxOdd, f);
            else minEven = min(minEven, f);
        }
        return maxOdd - minEven;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given a string <code>s</code> of lowercase English letters. Find the maximum difference <code>freq(a1) - freq(a2)</code> where <code>a1</code> has an odd frequency and <code>a2</code> has an even frequency. Return that maximum difference.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "aaaaabbc"<br>Output: 3<br>Explanation: 'a' occurs 5 (odd), 'b' occurs 2 (even); 5 - 2 = 3.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "abcabcab"<br>Output: 1<br>Explanation: counts are a=3, b=3, c=2; 3 - 2 = 1.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>3 &lt;= s.length &lt;= 100</code></li><li><code>s</code> consists of lowercase English letters</li><li><code>s</code> contains at least one character with odd frequency and one with even frequency</li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>The two letters in the difference are chosen independently: <code>a1</code> just needs an odd count, <code>a2</code> just needs an even count, and nothing couples them beyond that. So maximizing <code>freq(a1) - freq(a2)</code> means taking the <strong>largest odd count</strong> and subtracting the <strong>smallest even count</strong>.</p><p>Parity classes, not letters, are the whole game — sort the counts by odd/even and pick the extremes of each class.</p>`,
    },
    { id: 'approach', title: 'Approach: Track Both Extremes in One Pass', content: `<ol><li>Count frequencies of the 26 letters.</li><li>Walk the counts, skipping zeros (absent letters have no parity class).</li><li>Odd counts compete for <code>maxOdd</code>; even counts compete for <code>minEven</code>.</li><li>Return <code>maxOdd - minEven</code>. The constraints guarantee both classes exist.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>s = "aaaaabbc"</code>: counts are a=5 (odd), b=2 (even), c=1 (odd).</p><ol><li><strong>maxOdd:</strong> max(5, 1) = 5, from 'a'.</li><li><strong>minEven:</strong> 2, from 'b' — the only even count.</li><li><strong>Answer: 5 - 2 = 3.</strong></li></ol><p>Example 2 (<code>"abcabcab"</code>): counts a=3, b=3, c=2 give maxOdd=3, minEven=2, answer <strong>1</strong>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n + 26)</strong> — count the string, then scan the fixed alphabet.</p><p><strong>Extra space: O(1)</strong> — a 26-slot frequency array plus two running extremes.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Independent choices maximise separately:</strong> when the two sides of a difference don't interact, take the best of each class.</li><li><strong>Skip zero counts:</strong> a 0 frequency is neither odd-class nor even-class material — absent letters must not pollute minEven.</li><li><strong>Guarantees matter:</strong> "at least one of each" is what makes returning <code>maxOdd - minEven</code> unconditionally safe.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Initialising minEven to 0:</strong> absent letters (count 0) would set it to 0 and inflate the answer — start from a large sentinel and skip zeros.</li><li><strong>Taking maxEven instead of minEven:</strong> subtracting means the smallest even count gives the biggest difference.</li><li><strong>Pairing letters from the same class:</strong> the odd and even slots must come from different parity classes by definition.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (f % 2 == 1) maxOdd = Math.max(maxOdd, f);',
    end: 'else minEven = Math.min(minEven, f);',
    explanation: 'Odd counts chase the maximum, even counts chase the minimum — the answer is the gap between the extremes.',
  },
};
