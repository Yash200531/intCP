import type { ProblemData } from '../problems';

export const oneStarTwoAnchors: ProblemData = {
  slug: 'one-star-two-anchors',
  title: 'One Star, Two Anchors',
  number: 3407,
  difficulty: 'Easy',
  tags: ['String', 'Pattern Matching'],
  description: 'Split the pattern at its single star into a left anchor and a right anchor: find the left part in s, then the right part at or after where the left part ends.',
  leetcodeUrl: 'https://leetcode.com/problems/substring-matching-pattern/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public boolean hasMatch(String s, String p) {
        int star = p.indexOf('*');
        String left = p.substring(0, star);
        String right = p.substring(star + 1);
        int at = s.indexOf(left);
        if (at < 0) {
            return false;
        }
        return s.indexOf(right, at + left.length()) >= 0;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    bool hasMatch(string s, string p) {
        size_t star = p.find('*');
        string left = p.substr(0, star);
        string right = p.substr(star + 1);
        size_t at = s.find(left);
        if (at == string::npos) {
            return false;
        }
        return s.find(right, at + left.length()) != string::npos;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given a string <code>s</code> and a pattern <code>p</code> containing exactly one <code>'*'</code>, return <code>true</code> if <code>p</code> can be made a substring of <code>s</code>. The star may be replaced by any sequence of zero or more characters.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "leetcode", p = "ee*e"<br>Output: true<br>Explanation: replace '*' with "tcod" and the substring "eetcode" matches.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "car", p = "c*v"<br>Output: false</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: s = "luck", p = "u*"<br>Output: true</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= s.length, p.length &lt;= 50</code></li><li><code>s</code> has lowercase letters; <code>p</code> has lowercase letters plus exactly one <code>'*'</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>The star is the only flexible part, and there is only one of it. Everything before the star is a fixed <strong>left anchor</strong>, everything after it a fixed <strong>right anchor</strong>, and the star simply stretches to cover whatever sits between the two anchors in <code>s</code> — possibly nothing.</p><p>So the question becomes purely positional: does the left anchor occur in <code>s</code>, and does the right anchor occur <strong>starting at or after</strong> the end of that occurrence? The two anchors may not share characters, because in the matched substring they occupy disjoint positions with the star's stretch (possibly empty) between them.</p>`,
    },
    { id: 'approach', title: 'Approach: Anchor, Then Anchor Again', content: `<ol><li>Split <code>p</code> at the star into <code>left</code> and <code>right</code>. Either side may be empty.</li><li>Find <code>left</code> in <code>s</code> with <code>indexOf</code>. Missing? Answer is <code>false</code>.</li><li>Search for <code>right</code> starting from <code>at + left.length()</code> — right after the left anchor ends.</li><li>Found at or after that position means the star covered the in-between characters. An empty <code>right</code> is found everywhere, including at the end, so patterns ending in <code>'*'</code> behave correctly.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace Example 1: <code>s = "leetcode"</code>, <code>p = "ee*e"</code>:</p><ol><li><strong>Split:</strong> <code>left = "ee"</code>, <code>right = "e"</code>.</li><li><strong>Left anchor:</strong> <code>"ee"</code> occurs at index 1.</li><li><strong>Right anchor:</strong> search for <code>"e"</code> from index 1 + 2 = 3; it is at index 7. The star covers <code>"tcod"</code> in between.</li><li><strong>Answer: true</strong> — the substring <code>"eetcode"</code> matches.</li></ol><p>Example 2 (<code>s = "car"</code>, <code>p = "c*v"</code>): left <code>"c"</code> is at 0, but no <code>"v"</code> exists after it — <strong>false</strong>. Example 3 (<code>"luck"</code>, <code>"u*"</code>): left <code>"u"</code> is at index 1 and the empty right side always matches — <strong>true</strong>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(|s| × |p|)</strong> worst case for the built-in substring searches, trivial at these sizes (|s|, |p| ≤ 50).</p><p><strong>Extra space: O(|p|)</strong> — the two anchor strings.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>One wildcard splits the problem in two:</strong> with exactly one star, matching is just two fixed substring searches with an ordering constraint.</li><li><strong>Anchors must not overlap:</strong> the right search starts after the left anchor <em>ends</em>, not where it starts — otherwise one character could play both roles.</li><li><strong>Empty sides are free:</strong> an empty left anchor sits at index 0 and an empty right anchor matches at the end, so star-at-an-edge patterns need no special cases.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Searching for <code>right</code> from the start of <code>left</code>:</strong> allows overlap and can invent matches, e.g. <code>s = "e"</code>, <code>p = "e*e"</code> would wrongly pass.</li><li><strong>Stopping at the first left occurrence with no fallback:</strong> actually safe here — searching <code>right</code> from the <em>earliest</em> end position gives it the most room, so the first occurrence is the best chance.</li><li><strong>Treating the star as exactly one character:</strong> it matches zero or more, so <code>p = "u*"</code> against <code>s = "luck"</code> matches the single <code>"u"</code>.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'int at = s.indexOf(left);',
    end: 'return s.indexOf(right, at + left.length()) >= 0;',
    explanation: 'Find the left anchor, then find the right anchor starting only after the left one ends — the star covers everything (or nothing) in between.',
  },
};
