import type { ProblemData } from '../problems';

export const lightsToCoverTheRoad: ProblemData = {
  slug: 'lights-to-cover-the-road',
  title: 'Lights to Cover the Road',
  number: 3964,
  difficulty: 'Medium',
  tags: ['Array', 'Greedy'],
  description: 'Mark what existing bulbs already light, then greedily add bulbs to cover the first dark stretch each time.',
  leetcodeUrl: 'https://leetcode.com/problems/minimum-lights-to-illuminate-a-road/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int minLights(int[] lights) {
        int n = lights.length;
        int[] diff = new int[n + 1];
        for (int i = 0; i < n; i++) {
            int v = lights[i];
            if (v > 0) {
                int from = Math.max(0, i - v);
                int to = Math.min(n - 1, i + v);
                diff[from]++;
                if (to + 1 < n) diff[to + 1]--;
            }
        }
        boolean[] lit = new boolean[n];
        int cover = 0;
        for (int i = 0; i < n; i++) {
            cover += diff[i];
            lit[i] = cover > 0;
        }
        int added = 0;
        int i = 0;
        while (i < n) {
            if (lit[i]) {
                i++;
                continue;
            }
            added++;
            int place = Math.min(i + 1, n - 1);
            for (int p = Math.max(0, place - 1); p <= Math.min(n - 1, place + 1); p++) {
                lit[p] = true;
            }
            i = place + 2;
        }
        return added;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int minLights(vector<int>& lights) {
        int n = lights.size();
        vector<int> diff(n + 1, 0);
        for (int i = 0; i < n; i++) {
            int v = lights[i];
            if (v > 0) {
                int from = max(0, i - v);
                int to = min(n - 1, i + v);
                diff[from]++;
                if (to + 1 < n) diff[to + 1]--;
            }
        }
        vector<char> lit(n, 0);
        int cover = 0;
        for (int i = 0; i < n; i++) {
            cover += diff[i];
            lit[i] = cover > 0;
        }
        int added = 0;
        int i = 0;
        while (i < n) {
            if (lit[i]) {
                i++;
                continue;
            }
            added++;
            int place = min(i + 1, n - 1);
            for (int p = max(0, place - 1); p <= min(n - 1, place + 1); p++) {
                lit[p] = 1;
            }
            i = place + 2;
        }
        return added;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given an array <code>lights</code> of length <code>n</code> for road positions 0 to <code>n - 1</code>. If <code>lights[i] = v &gt; 0</code>, a working bulb at <code>i</code> illuminates every position from <code>max(0, i - v)</code> to <code>min(n - 1, i + v)</code>. A position is <strong>visible</strong> if at least one bulb lights it. You may install extra bulbs anywhere; each lights its own position and one neighbour on each side. Return the minimum number of extra bulbs so every position is visible.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: lights = [0,0,0,0]<br>Output: 2<br>Explanation: bulbs at positions 1 and 3 light [0,1,2] and [2,3].</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: lights = [0,0,0,2,0]<br>Output: 1<br>Explanation: the bulb at 3 lights [1..4]; one extra bulb at 1 lights [0,1,2].</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= n == lights.length &lt;= 10⁵</code></li><li><code>0 &lt;= lights[i] &lt;= n</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Split the job in two. First, honestly mark everything the existing bulbs already light — a difference array (<code>diff[from]++</code>, <code>diff[to + 1]--</code>) does this in O(n) instead of repainting each bulb's whole reach.</p><p>Then scan from the left and meet the <strong>first dark position</strong> <code>i</code>. Some new bulb must cover <code>i</code>, and any bulb covering <code>i</code> sits at <code>i - 1</code>, <code>i</code> or <code>i + 1</code>. Placing it at <code>i + 1</code> (the farthest right option, clamped at the road's end) covers everything the other choices cover on the right side — so it can never hurt, and skipping ahead past its reach is safe. That exchange argument is the whole greedy proof, and it is also why the count is minimum.</p>` },
    { id: 'approach', title: 'Approach: Mark Existing Light, Then Greedy Cover', content: `<ol><li><strong>Mark:</strong> with a difference array added over each existing bulb's interval, prefix-sum it into a <code>lit[]</code> table.</li><li><strong>Scan:</strong> walk <code>i</code> from 0; skip every already-lit position.</li><li><strong>Place:</strong> at the first dark <code>i</code>, count one new bulb at <code>place = min(i + 1, n - 1)</code> and light <code>place - 1 .. place + 1</code> (clamped).</li><li><strong>Jump:</strong> resume at <code>place + 2</code>, the first position this bulb may not have covered, and repeat until the road ends.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>lights = [0, 0, 0, 2, 0]</code>:</p><ol><li><strong>Mark existing:</strong> the bulb at 3 with reach 2 lights [1..4]. Only position 0 is dark.</li><li><strong>First dark spot i = 0:</strong> place a bulb at <code>min(0 + 1, 4) = 1</code>, count = 1. It lights [0, 1, 2].</li><li><strong>Jump to i = 3:</strong> positions 3 and 4 are already lit, so the scan finishes.</li><li><strong>Answer: 1</strong>.</li></ol><p>Trace <code>[0, 0, 0, 0]</code>: first dark 0 → bulb at 1 lights [0,1,2], count 1, jump to 3; position 3 is dark → bulb at <code>min(4, 3) = 3</code> lights [2,3], count 2. Answer: <strong>2</strong>.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — the difference array and prefix marking are linear, and the greedy scan only moves forward; each added bulb marks at most 3 cells.</p><p><strong>Extra space: O(n)</strong> — the diff and lit arrays.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>First uncovered point:</strong> greedy covering always reasons about the leftmost uncovered position — whatever covers it must sit within reach, and the farthest-right legal spot dominates the choices.</li><li><strong>Difference arrays:</strong> adding +1 at an interval's start and −1 just after its end marks many overlapping intervals in O(n) total.</li><li><strong>Clamping is part of correctness:</strong> both existing reach and new bulbs stop at the road edges, so every interval computation needs its <code>max(0, …)</code> / <code>min(n - 1, …)</code> guard.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Placing the new bulb <em>at</em> the dark spot <code>i</code> instead of <code>i + 1</code>: it wastes the bulb's rightward reach and can overcount.</li><li>Repainting each existing bulb's interval cell by cell: with <code>n = 10⁵</code> and long reaches that is quadratic — mark intervals with a difference array.</li><li>Forgetting the right-edge clamp: at the last position, <code>place = i + 1</code> runs off the road; it must be <code>min(i + 1, n - 1)</code>, which still covers the final cell.</li><li>Resuming the scan at <code>i + 1</code> and re-checking covered cells is correct but slower in spirit — jumping to <code>place + 2</code> is the clean greedy stride.</li></ul>` },
  ],
  annotationTarget: {
    start: 'int place = Math.min(i + 1, n - 1);',
    end: 'i = place + 2;',
    explanation: 'The greedy move: cover the first dark position with a bulb as far right as possible, then jump past everything it lights.',
  },
};
