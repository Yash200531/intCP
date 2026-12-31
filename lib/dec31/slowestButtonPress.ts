import type { ProblemData } from '../problems';

export const slowestButtonPress: ProblemData = {
  slug: 'slowest-button-press',
  title: 'Slowest Button Press',
  number: 3386,
  difficulty: 'Easy',
  tags: ['Array'],
  description: 'Each press takes the gap since the previous press (the first press takes its own timestamp) — scan once and keep the champion, breaking ties by smallest button index.',
  leetcodeUrl: 'https://leetcode.com/problems/button-with-longest-push-time/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int buttonWithLongestTime(int[][] events) {
        int bestIndex = events[0][0];
        int bestTime = events[0][1];
        int prev = events[0][1];
        for (int i = 1; i < events.length; i++) {
            int took = events[i][1] - prev;
            prev = events[i][1];
            int index = events[i][0];
            if (took > bestTime || (took == bestTime && index < bestIndex)) {
                bestTime = took;
                bestIndex = index;
            }
        }
        return bestIndex;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int buttonWithLongestTime(vector<vector<int>>& events) {
        int bestIndex = events[0][0];
        int bestTime = events[0][1];
        int prev = events[0][1];
        for (int i = 1; i < (int)events.size(); i++) {
            int took = events[i][1] - prev;
            prev = events[i][1];
            int index = events[i][0];
            if (took > bestTime || (took == bestTime && index < bestIndex)) {
                bestTime = took;
                bestIndex = index;
            }
        }
        return bestIndex;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p><code>events[i] = [index, time]</code> says button <code>index</code> was pressed at <code>time</code>, and the events arrive in increasing time order. The time taken for a press is the gap since the previous press — except the first press, whose time is simply its own timestamp. Return the button index whose press took the longest; on a tie, return the smallest index.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: events = [[1,2],[2,5],[3,9],[1,15]]<br>Output: 1<br>Explanation: gaps are 2 (first press), 5-2 = 3, 9-5 = 4, 15-9 = 6 — the last press of button 1 took longest.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: events = [[10,5],[1,7]]<br>Output: 10<br>Explanation: button 10 took 5 (its timestamp), button 1 took 7-5 = 2.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= events.length &lt;= 1000</code></li><li><code>1 &lt;= index, time &lt;= 10⁵</code></li><li>Events are sorted by time.</li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>“Took the longest” is never about the timestamp itself — it is about the <strong>gap</strong> between one press and the press before it. The only special press is the first one: with nothing before it, its gap is measured from time zero, so its own timestamp <em>is</em> its gap.</p><p>Keep a single champion: the best gap seen so far and the button that set it. Each new event challenges the champion with its gap. A strictly bigger gap dethrones it; an equal gap only wins when the challenger&rsquo;s button index is <strong>smaller</strong>, because ties go to the smallest index — not to whoever pressed first.</p>`,
    },
    { id: 'approach', title: 'Approach: Track the Champion Gap', content: `<ol><li>Seed the champion with the first event: its index, and its timestamp as its gap.</li><li>Remember the previous timestamp. For each later event, <code>took = time - prev</code>, then update <code>prev</code>.</li><li>Replace the champion when <code>took</code> is larger — or equal with a smaller button index.</li><li>Return the champion&rsquo;s index.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>events = [[1,2],[2,5],[3,9],[1,15]]</code>:</p><ol><li><strong>Event 1:</strong> champion = button 1 with gap 2 (its timestamp).</li><li><strong>Event 2:</strong> gap = 5 − 2 = 3, bigger — champion becomes button 2.</li><li><strong>Event 3:</strong> gap = 9 − 5 = 4, bigger — champion becomes button 3.</li><li><strong>Event 4:</strong> gap = 15 − 9 = 6, bigger — champion becomes button 1. Answer: <strong>1</strong>.</li></ol><p>Example 2 (<code>[[10,5],[1,7]]</code>): button 10 keeps the crown at gap 5, because button 1&rsquo;s gap of 2 never beats it. Answer: <strong>10</strong>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One pass over the events.</p><p><strong>Extra space: O(1)</strong> — A champion index, a champion gap, and the previous timestamp.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>The first element is its own baseline:</strong> seeding the champion with event 0 handles the “gap from zero” rule with no special case later.</li><li><strong>Ties are a rule, not a detail:</strong> “smallest index wins” needs an explicit equality branch — a plain <code>&gt;</code> silently answers with the first-seen button instead.</li><li><strong>Compare gaps, not stamps:</strong> the largest timestamp loses to a smaller one whenever its preceding gap is shorter.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Treating the first press as gap 0: its timestamp is the gap, and Example 2 turns entirely on this.</li><li>Breaking ties by press order instead of by smallest button index.</li><li>Updating <code>prev</code> after computing the gap but forgetting the champion check for that same event — compute, compare, then move on.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (took > bestTime || (took == bestTime && index < bestIndex)) {',
    end: 'bestIndex = index;',
    explanation: 'The champion only changes for a bigger gap, or an equal gap from a smaller button index — the tie rule lives entirely in this condition.',
  },
};
