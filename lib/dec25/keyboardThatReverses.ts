import type { ProblemData } from '../problems';

export const keyboardThatReverses: ProblemData = {
  slug: 'keyboard-that-reverses',
  title: 'Keyboard That Reverses',
  number: 2810,
  difficulty: 'Easy',
  tags: ['String', 'Simulation'],
  description: 'Type a string on a keyboard where pressing i reverses everything typed so far instead of adding i.',
  leetcodeUrl: 'https://leetcode.com/problems/faulty-keyboard/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public String finalString(String s) {
        StringBuilder screen = new StringBuilder();
        for (char ch : s.toCharArray()) {
            if (ch == 'i') {
                screen.reverse();
            } else {
                screen.append(ch);
            }
        }
        return screen.toString();
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    string finalString(string s) {
        string screen;
        for (char ch : s) {
            if (ch == 'i') {
                reverse(screen.begin(), screen.end());
            } else {
                screen.push_back(ch);
            }
        }
        return screen;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>A laptop keyboard is faulty: whenever you type the character <code>'i'</code>, it reverses the string you have written so far instead of typing the i. Typing any other character works as expected. You type each character of the given string <code>s</code> in order. Return the final string on the screen.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "string"<br>Output: "rtsng"<br>Explanation: s, then st, then str. The i reverses the screen to "rts", and n then g are appended: "rtsng".</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "poiinter"<br>Output: "ponter"<br>Explanation: p, po, then i reverses to "op", the next i reverses back to "po", then n, t, e, r are appended.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= s.length &lt;= 100</code>, lowercase English letters, and <code>s[0] != 'i'</code>.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Keep a screen string and replay the keystrokes exactly as the machine behaves. A normal keystroke appends its letter. The i keystroke does something entirely different: it flips the screen over and contributes no letter of its own.</p><p>Because the flip happens at the moment i is pressed, timing matters. Letters typed after the flip land after the reversed text, and a second i flips everything back.</p>` },
    { id: 'approach', title: 'Approach: Replay the Keystrokes', content: `<ol><li>Start with an empty screen (<code>StringBuilder</code>).</li><li>Read the characters of s one by one. If the character is <code>'i'</code>, reverse the screen. Otherwise append the character.</li><li>Return the screen after the last keystroke.</li></ol>` },
    { id: 'walkthrough', title: 'Step-by-Step Walkthrough', content: `<ol><li>Keystrokes <code>s</code>, <code>t</code>, <code>r</code> append normally: screen is <code>"str"</code>.</li><li>The next keystroke is <code>i</code>: the screen reverses to <code>"rts"</code> and nothing is appended.</li><li><code>n</code> and <code>g</code> append after the reversed text: <code>"rtsn"</code>, then <code>"rtsng"</code>.</li><li>In "poiinter" the second <code>i</code> reverses again, restoring "po" before <code>n</code>, <code>t</code>, <code>e</code>, <code>r</code> append.</li></ol>` },
    { id: 'complexity', title: 'Complexity Analysis', content: `<p><strong>Time Complexity: O(n²) worst case.</strong> Each character is appended once, but every <code>i</code> reverses the whole screen, which can cost O(n) per flip.</p><p><strong>Space Complexity: O(n).</strong> The screen holds at most n characters.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Replay, do not preprocess:</strong> the effect of i depends on what is on the screen at that moment, so simulate in order rather than collecting letters first.</li><li><strong>i is a command, not a letter:</strong> it never appears in the answer, and two i presses cancel out.</li><li><strong>Use a builder:</strong> a StringBuilder (or string) makes both append and reverse natural in place.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Appending i first and reversing afterwards, which keeps the i on screen.</li><li>Reversing only once at the end instead of at every i press.</li><li>Forgetting that a second i flips back, and treating i as a one-time toggle.</li></ul>` },
  ],
  annotationTarget: {
    start: "if (ch == 'i') {",
    end: 'screen.reverse();',
    explanation: 'The i keystroke is a command: instead of appending, it reverses the whole screen as it stands right now.',
  },
};
