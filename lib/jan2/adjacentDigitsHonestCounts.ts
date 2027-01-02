import type { ProblemData } from '../problems';

export const adjacentDigitsHonestCounts: ProblemData = {
  slug: 'adjacent-digits-honest-counts',
  title: 'Adjacent Digits, Honest Counts',
  number: 3438,
  difficulty: 'Easy',
  tags: ['String', 'Hash Map', 'Counting'],
  description: 'Count every digit first, then walk left to right: the first neighbouring pair of different digits whose counts both equal their own values wins.',
  leetcodeUrl: 'https://leetcode.com/problems/find-valid-pair-of-adjacent-digits-in-string/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public String findValidPair(String s) {
        int[] freq = new int[10];
        for (int i = 0; i < s.length(); i++) {
            freq[s.charAt(i) - '0']++;
        }
        for (int i = 0; i + 1 < s.length(); i++) {
            int a = s.charAt(i) - '0';
            int b = s.charAt(i + 1) - '0';
            if (a != b && freq[a] == a && freq[b] == b) {
                return s.substring(i, i + 2);
            }
        }
        return "";
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    string findValidPair(string s) {
        int freq[10] = {0};
        for (char c : s) freq[c - '0']++;
        for (int i = 0; i + 1 < (int)s.size(); i++) {
            int a = s[i] - '0', b = s[i + 1] - '0';
            if (a != b && freq[a] == a && freq[b] == b) {
                return s.substr(i, 2);
            }
        }
        return "";
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given a string <code>s</code> of digits. A valid pair is two adjacent digits such that the first digit differs from the second, and each digit appears in <code>s</code> exactly as many times as its numeric value. Return the first valid pair found scanning left to right, or an empty string if none exists.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "2523533"<br>Output: "23"<br>Explanation: '2' appears 2 times and '3' appears 3 times; "23" is the first valid adjacent pair.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "221"<br>Output: "21"</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "22"<br>Output: ""</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= s.length &lt;= 100</code></li><li><code>s</code> consists of digits <code>'1'</code> to <code>'9'</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>The validity of a pair depends on <strong>whole-string counts</strong>, not on the neighbourhood: digit <code>d</code> is "honest" if it occurs exactly <code>d</code> times in <code>s</code>. That is a global fact, settled by one counting pass.</p><p>After counting, the problem is a pure left-to-right scan: the first adjacent pair of <em>different</em> honest digits is the answer.</p>`,
    },
    { id: 'approach', title: 'Approach: Count First, Then Scan Adjacent Pairs', content: `<ol><li>Count frequencies into a size-10 array (<code>s.charAt(i) - '0'</code> converts a digit character to its value).</li><li>Scan pairs <code>(i, i+1)</code> from the left.</li><li>A pair qualifies when the digits differ and each digit's count equals its own value.</li><li>Return the first qualifying pair as a two-character substring; if the scan ends, return <code>""</code>.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>s = "2523533"</code>. Counts: 2 appears 2 times (honest), 5 appears 2 times (dishonest), 3 appears 3 times (honest).</p><ol><li><strong>Pair "25":</strong> digits differ, but 5 is dishonest — skip.</li><li><strong>Pair "52":</strong> 5 dishonest — skip.</li><li><strong>Pair "23":</strong> differ, 2 honest and 3 honest — <strong>return "23"</strong>.</li></ol><p>Example 3 (<code>"22"</code>): the only pair has equal digits, so the scan finds nothing and returns <code>""</code>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — one counting pass plus one scan.</p><p><strong>Extra space: O(1)</strong> — a fixed 10-slot frequency array.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Separate global facts from local order:</strong> counts first (global), then the left-to-right rule (local).</li><li><strong>Digit characters to values:</strong> <code>c - '0'</code> is the standard conversion; digits 1–9 also make direct indexing safe.</li><li><strong>Different-digits is its own condition:</strong> equal digits can both be honest (e.g. "22" with two 2s) yet still not form a valid pair.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Counting on the fly while scanning:</strong> a pair early in the string must be judged against total counts, including digits that appear later.</li><li><strong>Forgetting a != b:</strong> "11" in a string with one '1' is honest on both sides but the digits must differ.</li><li><strong>Returning the pair built from ints:</strong> return the original two characters via substring so nothing gets reformatted.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: "if (a != b && freq[a] == a && freq[b] == b) {",
    end: 'return s.substring(i, i + 2);',
    explanation: 'First pair of different digits that are both honest — count equals value — is the answer.',
  },
};
