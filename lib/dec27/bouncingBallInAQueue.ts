import type { ProblemData } from '../problems';

export const bouncingBallInAQueue: ProblemData = {
  slug: 'bouncing-ball-in-a-queue',
  title: 'Bouncing Ball in a Queue',
  number: 3178,
  difficulty: 'Easy',
  tags: ['Math', 'Simulation'],
  description: 'A ball starts at child 0 and bounces between the ends of a queue; find who holds it after k seconds.',
  leetcodeUrl: 'https://leetcode.com/problems/find-the-child-who-has-the-ball-after-k-seconds/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int numberOfChild(int n, int k) {
        int period = 2 * (n - 1);
        int step = k % period;
        if (step < n) {
            return step;
        }
        return period - step;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int numberOfChild(int n, int k) {
        int period = 2 * (n - 1);
        int step = k % period;
        if (step < n) {
            return step;
        }
        return period - step;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>There are <code>n</code> children numbered <code>0</code> to <code>n - 1</code> in a queue. Initially child 0 holds a ball and the passing direction is to the right. After each second, the holder passes the ball to the next child. Once the ball reaches either end — child 0 or child <code>n - 1</code> — the direction reverses. Return the number of the child who receives the ball after <code>k</code> seconds.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 3, k = 5<br>Output: 1<br>Explanation: the ball visits 0, 1, 2, 1, 0, 1 — after 5 seconds child 1 holds it.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 5, k = 6<br>Output: 2</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 4, k = 2<br>Output: 2</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= n &lt;= 50</code></li><li><code>1 &lt;= k &lt;= 50</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The ball walks right from 0 to <code>n - 1</code>, then walks back to 0, then repeats. One full round trip takes <code>2 × (n - 1)</code> seconds and ends exactly where it started, with the same direction — so only <code>k</code> modulo that period matters.</p><p>Within one period, the first <code>n</code> steps (0 to <code>n - 1</code>) are the trip right, where the step equals the child. After that, the trip left mirrors it: child = period − step.</p>` },
    { id: 'approach', title: 'Approach: Reduce by the Round-Trip Period', content: `<ol><li>Compute the period <code>2 * (n - 1)</code>.</li><li>Reduce <code>step = k % period</code>.</li><li>If <code>step &lt; n</code>, we are still on the rightward trip: return <code>step</code>.</li><li>Otherwise we are on the leftward trip: return <code>period - step</code>.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>n = 3, k = 5</code> (period = 4):</p><ol><li><strong>step = 5 % 4 = 1:</strong> on the rightward trip.</li><li><strong>Return step 1.</strong> Check by hand: 0 → 1 → 2 → 1 → 0 → 1 after 5 passes.</li></ol><p>Trace <code>n = 5, k = 6</code> (period = 8): step = 6, which is past the right edge (5 children), so the answer is 8 − 6 = 2 — the ball went 0,1,2,3,4,3,2.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(1)</strong> — One modulo and one comparison, however large <code>k</code> grows.</p><p><strong>Extra space: O(1)</strong> — Just the period and the reduced step.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Bouncing motion is periodic:</strong> a full round trip restores both position and direction, so modulo by the period collapses arbitrarily large k.</li><li><strong>The return trip is a mirror:</strong> on the way back, child = period − step — no second simulation needed.</li><li><strong>Ends are visited once per trip:</strong> the period is <code>2 × (n − 1)</code>, not <code>2 × n</code>, because each end child appears only once in a round trip.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Using period <code>2 * n</code> — the ball spends exactly one second at each end per visit, so a round trip is <code>2 × (n − 1)</code> passes.</li><li>Simulating all k passes with a direction flag and flipping it a second too early or late at the ends; the modulo form avoids that off-by-one entirely.</li><li>Returning <code>step</code> on the leftward trip instead of mirroring it with <code>period - step</code>.</li></ul>` },
  ],
  annotationTarget: {
    start: 'int step = k % period;',
    end: 'return period - step;',
    explanation: 'One full round trip takes 2 × (n − 1) seconds and restores the start, so only the reduced step matters; past the right edge, mirror it back.',
  },
};
