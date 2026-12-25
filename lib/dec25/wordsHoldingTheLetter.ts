import type { ProblemData } from '../problems';

export const wordsHoldingTheLetter: ProblemData = {
  slug: 'words-holding-the-letter',
  title: 'Words Holding the Letter',
  number: 2942,
  difficulty: 'Easy',
  tags: ['Array', 'String'],
  description: 'Return the indices of every word that contains the given character x.',
  leetcodeUrl: 'https://leetcode.com/problems/find-words-containing-character/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public List<Integer> findWordsContaining(String[] words, char x) {
        List<Integer> answer = new ArrayList<>();
        for (int i = 0; i < words.length; i++) {
            if (words[i].indexOf(x) >= 0) {
                answer.add(i);
            }
        }
        return answer;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    vector<int> findWordsContaining(vector<string>& words, char x) {
        vector<int> answer;
        for (int i = 0; i < (int)words.size(); i++) {
            if (words[i].find(x) != string::npos) {
                answer.push_back(i);
            }
        }
        return answer;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an array of strings <code>words</code> and a character <code>x</code>, return an array of indices representing the words that contain the character <code>x</code>. The returned indices may be in any order.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: words = ["leet","code"], x = "e"<br>Output: [0,1]<br>Explanation: "e" occurs in both words, "leet" and "code".</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: words = ["abc","bcd","aaaa","cbc"], x = "a"<br>Output: [0,2]<br>Explanation: "a" occurs in "abc" and in "aaaa".</div><p><strong>Example 3:</strong> with the same words and x = "z", the output is [] because no word contains z.</p><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= words.length &lt;= 50</code>, <code>1 &lt;= words[i].length &lt;= 50</code></li><li><code>x</code> and every word consist only of lowercase English letters.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>For each word, the only question is whether the letter hides anywhere inside it. A built-in search (<code>indexOf</code> in Java, <code>find</code> in C++) answers that in one call: a result of -1 or npos means the letter is absent, anything else means present.</p><p>The word itself never goes into the answer. Its position, the loop index i, is what the statement asks for, so a hit adds i and not the string.</p>` },
    { id: 'approach', title: 'Approach: Test Each Word, Keep Its Index', content: `<ol><li>Start with an empty answer list.</li><li>Visit the words with their index i, from 0 upward.</li><li>Search word i for the character x. If found, add i to the answer.</li><li>Return the answer after the last word.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>words = ["abc","bcd","aaaa","cbc"], x = "a"</code>:</p><ol><li><strong>Index 0, "abc": </strong>contains "a" at position 0. Add 0.</li><li><strong>Index 1, "bcd": </strong>no "a" anywhere. Skip.</li><li><strong>Index 2, "aaaa": </strong>starts with "a". Add 2 (once, even though "a" appears four times).</li><li><strong>Index 3, "cbc": </strong>no "a". Skip.</li></ol><p>The answer is [0, 2].</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n * m)</strong> — n words, each searched across up to m characters, where m is the longest word length.</p><p><strong>Extra space: O(n)</strong> — In the worst case every word matches, so the answer list holds n indices.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Indices, not words:</strong> The loop index is the payload. A hit records where the word sits, not the word itself.</li><li><strong>One search per word:</strong> <code>indexOf</code> stops at the first hit, so a word with the letter four times still contributes its index once.</li><li><strong>Absence has a sentinel:</strong> -1 in Java (npos in C++) means not found; both are the test to negate correctly.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Adding the matching word instead of its index i.</li><li>Hand-scanning letters and forgetting to break, which adds the same index once per occurrence.</li><li>Testing <code>indexOf(x) > 1</code> instead of <code>>= 0</code>, which misses a match at position 0.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (words[i].indexOf(x) >= 0) {',
    end: 'answer.add(i);',
    explanation: 'The search decides membership, and the loop index i is what gets recorded when the character is present in word i.',
  },
};
