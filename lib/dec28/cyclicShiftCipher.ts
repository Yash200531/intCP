import type { ProblemData } from '../problems';

export const cyclicShiftCipher: ProblemData = {
  slug: 'cyclic-shift-cipher',
  title: 'Cyclic Shift Cipher',
  number: 3210,
  difficulty: 'Easy',
  tags: ['String'],
  description: 'Replace every character with the one k places ahead in the original string, wrapping around the end.',
  leetcodeUrl: 'https://leetcode.com/problems/find-the-encrypted-string/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public String getEncryptedString(String s, int k) {
        int n = s.length();
        StringBuilder ans = new StringBuilder();
        for (int i = 0; i < n; i++) {
            ans.append(s.charAt((i + k) % n));
        }
        return ans.toString();
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    string getEncryptedString(string s, int k) {
        int n = s.size();
        string ans;
        for (int i = 0; i < n; i++) {
            ans.push_back(s[(i + k) % n]);
        }
        return ans;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given a string <code>s</code> and a non-negative integer <code>k</code>. Encrypt it: for every position <code>i</code>, the new character is the character <code>k</code> places ahead in a cyclic (wrapping) sense. Return the encrypted string. Every character is read from the <strong>original</strong> string, never from a half-updated one.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "dart", k = 3<br>Output: "tdar"<br>Explanation: index 0 takes s[3]='t', index 1 wraps to s[0]='d', then s[1]='a' and s[2]='r'.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "aaa", k = 2<br>Output: "aaa"</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= s.length &lt;= 100</code></li><li><code>1 &lt;= k &lt;= 10000</code></li><li><code>s</code> consists of lowercase English letters.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The encrypted string is just the original string read starting <code>k</code> places later, wrapping past the end back to the start. Position <code>i</code> does not move — its replacement is whatever sits at <code>(i + k) % n</code> in the original.</p><p>The modulo does two jobs at once: it wraps indices past the last character, and it shrinks a huge <code>k</code> (up to 10000, while <code>n</code> is at most 100) down to a single effective shift. Building a <em>new</em> string from the untouched original makes the "read only the original" rule automatic.</p>` },
    { id: 'approach', title: 'Approach: Read k Ahead, Wrap with Modulo', content: `<ol><li>Let <code>n</code> be the length of <code>s</code>.</li><li>For each index <code>i</code> from 0 to <code>n - 1</code>, append <code>s[(i + k) % n]</code> to the answer.</li><li>Return the built string. The original <code>s</code> is never modified, so every read sees the true starting letters.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>s = "dart", k = 3</code> (n = 4):</p><ol><li><strong>i = 0:</strong> (0 + 3) % 4 = 3, so take <code>s[3] = 't'</code>. Answer so far: "t".</li><li><strong>i = 1:</strong> (1 + 3) % 4 = 0, wrap to <code>s[0] = 'd'</code>. Answer: "td".</li><li><strong>i = 2:</strong> (2 + 3) % 4 = 1, take <code>s[1] = 'a'</code>. Answer: "tda".</li><li><strong>i = 3:</strong> (3 + 3) % 4 = 2, take <code>s[2] = 'r'</code>. Answer: "tdar".</li><li><strong>Answer:</strong> "tdar".</li></ol><p>With <code>s = "aaa", k = 2</code> every read lands on <code>'a'</code>, so the output is unchanged.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — Each position does one modulo and one character copy.</p><p><strong>Extra space: O(n)</strong> — The new encrypted string (same length as the input).</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Always read the original:</strong> building a fresh output string means a position can never accidentally read a character that was already replaced.</li><li><strong>Modulo is the wrap:</strong> <code>(i + k) % n</code> handles both wrapping past the end and oversized <code>k</code> in one expression.</li><li><strong>Rotation view:</strong> the result is the original string rotated left by <code>k % n</code> places — same letters, new starting point.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Updating the string in place, so later positions read already-encrypted letters instead of the originals.</li><li>Forgetting to reduce <code>k</code> modulo <code>n</code> and walking off the end of the string when <code>k &gt; n</code>.</li><li>Shifting the alphabet (a-&gt;d style) instead of shifting positions: here letters move places, they do not change identity.</li></ul>` },
  ],
  annotationTarget: {
    start: 'ans.append(s.charAt((i + k) % n));',
    end: 'ans.append(s.charAt((i + k) % n));',
    explanation: 'The heart of the cipher: read from the original string k places ahead, wrapping with % n, and append to a brand-new answer.',
  },
};
