import type { ProblemData } from '../problems';

export const liftBothEnds: ProblemData = {
  slug: 'lift-both-ends',
  title: 'Lift Both Ends',
  number: 2769,
  difficulty: 'Easy',
  tags: ['Math'],
  description: 'Find the largest starting x that can be moved onto num by applying at most t paired up/down steps.',
  leetcodeUrl: 'https://leetcode.com/problems/find-the-maximum-achievable-number/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int theMaximumAchievableX(int num, int t) {
        // Use every operation: x goes down by t, num goes up by t.
        // So the starting x must be (num + t) + t.
        return num + 2 * t;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int theMaximumAchievableX(int num, int t) {
        // After t best operations, num has risen by t and x has fallen by t.
        return num + 2 * t;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given integers <code>num</code> and <code>t</code>, a value <code>x</code> is achievable if, after at most <code>t</code> operations, <code>x</code> can become equal to <code>num</code>. In one operation, <code>x</code> moves up or down by 1 and, at the same time, <code>num</code> moves up or down by 1. Return the maximum possible starting value of <code>x</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: num = 4, t = 1<br>Output: 6<br>Explanation: Decrease x from 6 to 5 while increasing num from 4 to 5.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: num = 3, t = 2<br>Output: 7<br>Explanation: Decrease x twice (7 to 5) while increasing num twice (3 to 5).</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= num, t &lt;= 50</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>To make the starting <code>x</code> as large as possible, every operation should move the two numbers toward each other from the helpful sides: <code>x</code> decreases and <code>num</code> increases.</p><p>After <code>t</code> such operations, <code>num</code> has gained <code>t</code> and <code>x</code> has lost <code>t</code>. For them to meet, the starting <code>x</code> must be the final meeting value plus the <code>t</code> that was given away.</p>` },
    { id: 'approach', title: 'Approach: Use All t Operations in the Best Direction', content: `<ol><li>Let the meeting value after <code>t</code> best operations be <code>num + t</code>, because <code>num</code> increases each time.</li><li>The starting <code>x</code> decreased by <code>t</code> to reach that meeting value.</li><li>Therefore the starting <code>x</code> was <code>(num + t) + t</code>.</li><li>Simplify to <code>num + 2 * t</code> and return it.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>num = 4, t = 1</code>:</p><ol><li>Final <code>num</code> after one increase: 4 + 1 = 5.</li><li>Starting <code>x</code> must land on 5 after one decrease.</li><li>So starting <code>x</code> = 5 + 1 = 6.</li></ol><p>Trace <code>num = 3, t = 2</code>: final num is 3 + 2 = 5; starting x is 5 + 2 = 7. Both match the examples.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(1)</strong> — One arithmetic expression.</p><p><strong>Extra space: O(1)</strong> — No stored state is needed.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Work backward:</strong> The meeting point is easy to compute from <code>num</code>; the starting <code>x</code> is that point plus every decrease it made.</li><li><strong>Use all operations:</strong> Each extra best operation raises the possible starting <code>x</code> by 2, so stopping early can only lower the answer.</li><li><strong>Simultaneous moves can oppose:</strong> One step can move <code>x</code> down while <code>num</code> moves up, closing the gap by 2.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Answering <code>num + t</code> forgets that <code>x</code> also moved away from its starting value.</li><li>Moving both numbers in the same direction never helps maximize the starting <code>x</code>.</li><li>Using fewer than <code>t</code> operations gives a smaller starting <code>x</code>, because each best operation adds 2 to the reachable start.</li></ul>` },
  ],
  annotationTarget: {
    start: 'return num + 2 * t;',
    end: 'return num + 2 * t;',
    explanation: 'The answer is one step up for num and one step back for x, for each of the t operations: num + t + t.',
  },
};
