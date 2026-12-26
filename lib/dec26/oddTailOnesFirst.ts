import type { ProblemData } from '../problems';

export const oddTailOnesFirst: ProblemData = {
  slug: 'odd-tail-ones-first',
  title: 'Odd Tail, Ones First',
  number: 2864,
  difficulty: 'Easy',
  tags: ['String', 'Greedy'],
  description: 'Rearrange a binary string into the largest odd number: save one 1 for the end, put every other 1 first.',
  leetcodeUrl: 'https://leetcode.com/problems/maximum-odd-binary-number/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public String maximumOddBinaryNumber(String s) {
        int ones = 0;
        for (char ch : s.toCharArray()) {
            if (ch == '1') {
                ones++;
            }
        }
        int zeros = s.length() - ones;

        StringBuilder answer = new StringBuilder();
        for (int i = 1; i < ones; i++) {
            answer.append('1');
        }
        for (int i = 0; i < zeros; i++) {
            answer.append('0');
        }
        answer.append('1');
        return answer.toString();
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    string maximumOddBinaryNumber(string s) {
        int ones = 0;
        for (char ch : s) {
            if (ch == '1') {
                ones++;
            }
        }
        int zeros = (int)s.length() - ones;

        string answer;
        for (int i = 1; i < ones; i++) {
            answer.push_back('1');
        }
        for (int i = 0; i < zeros; i++) {
            answer.push_back('0');
        }
        answer.push_back('1');
        return answer;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given a binary string <code>s</code> that contains at least one <code>'1'</code>, rearrange its bits so the resulting binary number is the <strong>maximum odd</strong> one you can build from the same bits. Leading zeros are allowed in the result.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "010"<br>Output: "001"<br>Explanation: there is just one '1', and an odd number must end in 1, so it goes last.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "0101"<br>Output: "1001"<br>Explanation: one '1' must stay last for oddness, and the biggest arrangement of the rest ("100") goes in front.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= s.length &lt;= 100</code></li><li><code>s</code> consists only of <code>'0'</code> and <code>'1'</code>, and contains at least one <code>'1'</code>.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Two demands fight over the string. A binary number is odd exactly when its last bit is 1, so one 1 is reserved for the final position. And the number is largest when the most significant bits are as large as possible, which means every remaining 1 should sit as far left as it can.</p><p>So the recipe is forced: one 1 at the very end, then all the other 1s up front, then all the 0s in the middle. Counting the 1s is the only work — the zeros are whatever is left.</p>` },
    { id: 'approach', title: 'Approach: Reserve the Last 1, Front the Rest', content: `<ol><li>Count the ones in s; the zeros are the remaining length.</li><li>Append <code>ones - 1</code> copies of <code>'1'</code> (every 1 except the reserved one).</li><li>Append all the zeros.</li><li>Append the reserved final <code>'1'</code> and return the string.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>s = "0101"</code>:</p><ol><li><strong>Count:</strong> ones = 2, zeros = 2.</li><li><strong>Front ones:</strong> ones - 1 = 1 copy of '1' goes first.</li><li><strong>Zeros:</strong> both 0s follow it.</li><li><strong>Tail:</strong> the reserved '1' ends the string.</li><li><strong>Answer:</strong> "1001" — odd, and the largest arrangement with that tail.</li></ol><p>With <code>s = "010"</code> there is a single 1, so the front loop adds nothing and the result is just "00" plus the tail: "001".</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One counting scan and one building pass over the output length.</p><p><strong>Extra space: O(n)</strong> — The answer string is as long as the input.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Odd means last bit 1:</strong> in binary, the least significant bit decides oddness, so one 1 must be saved for the end.</li><li><strong>Largest means 1s left:</strong> after reserving the tail, every spare 1 goes to the front to maximise the value.</li><li><strong>Only the counts matter:</strong> rearrangement problems over a two-symbol alphabet collapse to counting each symbol.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Putting all the 1s first and forgetting the reserved tail, which can produce an even number ending in 0.</li><li>Using all ones in front plus a borrowed final 1, which invents one extra bit and breaks the length.</li><li>Rejecting leading zeros — the statement allows them, and the single-1 case needs them.</li></ul>` },
  ],
  annotationTarget: {
    start: 'for (int i = 1; i < ones; i++) {',
    end: 'answer.append(\'1\');',
    explanation: 'The front loop writes every 1 except the reserved one; that reserved 1 is appended after the zeros so the number stays odd.',
  },
};
