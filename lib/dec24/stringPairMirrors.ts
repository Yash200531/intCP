import type { ProblemData } from '../problems';

export const stringPairMirrors: ProblemData = {
  slug: 'string-pair-mirrors',
  title: 'String Pair Mirrors',
  number: 2744,
  difficulty: 'Easy',
  tags: ['String', 'Hash Table'],
  description: 'Count the most matching pairs of different two-letter words where one word is the reverse of the other.',
  leetcodeUrl: 'https://leetcode.com/problems/find-maximum-number-of-string-pairs/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int maximumNumberOfStringPairs(String[] words) {
        Set<String> waiting = new HashSet<>();
        int pairs = 0;
        for (String word : words) {
            String mirror = "" + word.charAt(1) + word.charAt(0);
            if (waiting.contains(mirror)) {
                pairs++;
                waiting.remove(mirror);
            } else {
                waiting.add(word);
            }
        }
        return pairs;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int maximumNumberOfStringPairs(vector<string>& words) {
        unordered_set<string> waiting;
        int pairs = 0;
        for (string word : words) {
            string mirror;
            mirror.push_back(word[1]);
            mirror.push_back(word[0]);
            if (waiting.count(mirror)) {
                pairs++;
                waiting.erase(mirror);
            } else {
                waiting.insert(word);
            }
        }
        return pairs;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an array <code>words</code> of distinct two-letter strings, pair a word with a later word when the later word is the reverse of the earlier one. Each string can be used in at most one pair. Return the maximum number of pairs that can be formed.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: words = ["cd","ac","dc","ca","zz"]<br>Output: 2<br>Explanation: "cd" pairs with "dc", and "ac" pairs with "ca".</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: words = ["ab","ba","cc"]<br>Output: 1<br>Explanation: "ab" and "ba" form the only reversed pair.</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: words = ["aa","ab"]<br>Output: 0</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= words.length &lt;= 50</code></li><li>Every word has length exactly 2 and uses lowercase English letters.</li><li>All words are distinct.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Read the words once and remember the words still waiting for their mirror image. When a new word is the reverse of a waiting word, those two form a pair and both leave the waiting set.</p><p>Because every word is distinct, a waiting word has only one possible partner: its two letters swapped. So removing the mirror when a pair is made is enough to prevent reuse.</p>` },
    { id: 'approach', title: 'Approach: Keep Words Waiting for a Mirror', content: `<ol><li>Start with an empty set named <code>waiting</code> and a pair counter at 0.</li><li>For each word, build its mirror by swapping the two characters.</li><li>If the mirror is already waiting, increase the counter and remove that mirror from the set.</li><li>Otherwise, add the current word to the waiting set.</li><li>Return the counter after the last word.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>["cd","ac","dc","ca","zz"]</code>:</p><ol><li><strong>"cd":</strong> mirror "dc" is not waiting. Waiting = {"cd"}.</li><li><strong>"ac":</strong> mirror "ca" is not waiting. Waiting = {"cd", "ac"}.</li><li><strong>"dc":</strong> mirror "cd" is waiting. Pairs = 1; remove "cd".</li><li><strong>"ca":</strong> mirror "ac" is waiting. Pairs = 2; remove "ac".</li><li><strong>"zz":</strong> mirror "zz" is not waiting. Waiting = {"zz"}.</li></ol><p>The answer is 2. The leftover "zz" never finds a different partner.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — Each word is checked once, and set lookup/remove are O(1) on average.</p><p><strong>Extra space: O(n)</strong> — In the worst case every word is waiting for a mirror that never arrives.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Build the complement:</strong> For this problem the partner of <code>ab</code> is always <code>ba</code>, so one swap gives the exact word to look for.</li><li><strong>Remove on a match:</strong> Taking the waiting mirror out of the set stops the same string from being paired twice.</li><li><strong>Distinct words simplify counting:</strong> With distinct inputs, set membership is enough; duplicate-heavy variants would need frequencies.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Counting a mirror without removing it can pair one word more than once.</li><li>Trying to pair a palindrome-like word such as "aa" with itself: the input words are distinct, and a word is added only after its mirror check.</li><li>Building the mirror in the wrong order creates the word itself instead of its reverse.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (waiting.contains(mirror)) {',
    end: 'waiting.remove(mirror);',
    explanation: 'The mirror check and removal happen together: finding the waiting partner creates one pair and retires that partner so it cannot be reused.',
  },
};
