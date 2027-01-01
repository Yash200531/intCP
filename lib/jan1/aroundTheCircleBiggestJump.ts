import type { ProblemData } from '../problems';

export const aroundTheCircleBiggestJump: ProblemData = {
  slug: 'around-the-circle-biggest-jump',
  title: 'Around the Circle, Biggest Jump',
  number: 3423,
  difficulty: 'Easy',
  tags: ['Array'],
  description: 'Compare every adjacent pair on the circle — each element against the next, with the last wrapping back to the first — and keep the largest absolute difference.',
  leetcodeUrl: 'https://leetcode.com/problems/maximum-difference-between-adjacent-elements-in-a-circular-array/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int maxAdjacentDistance(int[] nums) {
        int best = 0;
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            int diff = Math.abs(nums[i] - nums[(i + 1) % n]);
            best = Math.max(best, diff);
        }
        return best;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int maxAdjacentDistance(vector<int>& nums) {
        int best = 0;
        int n = nums.size();
        for (int i = 0; i < n; i++) {
            int diff = abs(nums[i] - nums[(i + 1) % n]);
            best = max(best, diff);
        }
        return best;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given a circular array <code>nums</code>, find the maximum absolute difference between adjacent elements. In a circular array the first and last elements are also adjacent.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,4]<br>Output: 3<br>Explanation: |4 − 1| = 3 across the wrap-around pair nums[2] and nums[0].</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [-5,-10,-5]<br>Output: 5</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= nums.length &lt;= 100</code></li><li><code>-100 &lt;= nums[i] &lt;= 100</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>On a circle there are exactly <code>n</code> adjacent pairs for <code>n</code> elements: <code>(0,1), (1,2), …, (n-2,n-1)</code> and the wrap pair <code>(n-1, 0)</code>. The answer is simply the largest <code>|a − b|</code> over those pairs.</p><p>The modulo <code>(i + 1) % n</code> expresses “the next element” uniformly: for the last index it wraps to 0 instead of needing a special case after the loop. That single expression is the entire circle.</p>`,
    },
    { id: 'approach', title: 'Approach: n Pairs, One Modulo', content: `<ol><li>Initialise <code>best = 0</code>.</li><li>For each index <code>i</code>, compare <code>nums[i]</code> with <code>nums[(i + 1) % n]</code> and take the absolute difference.</li><li>Keep the maximum.</li><li>Return <code>best</code> after all <code>n</code> pairs, including the wrap pair.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace Example 1, <code>nums = [1,2,4]</code> (<code>n = 3</code>):</p><ol><li><strong>i = 0:</strong> |1 − 2| = 1. Best = 1.</li><li><strong>i = 1:</strong> |2 − 4| = 2. Best = 2.</li><li><strong>i = 2:</strong> next index is <code>(2 + 1) % 3 = 0</code>, so |4 − 1| = 3. Best = 3 — the wrap pair wins.</li></ol><p>Answer: <strong>3</strong>. Example 2 (<code>[-5,-10,-5]</code>) gives differences 5, 5, 0 — best <strong>5</strong>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — one constant-time comparison per element.</p><p><strong>Extra space: O(1)</strong> — a single running maximum.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Modulo makes circles ordinary:</strong> <code>(i + 1) % n</code> removes the boundary case entirely — no extra post-loop comparison to forget.</li><li><strong>Count the pairs:</strong> a circle of n elements has n adjacencies, not n − 1; the wrap pair is a first-class pair.</li><li><strong>Absolute value first:</strong> with negatives allowed, the raw difference can be negative while the jump is positive — <code>Math.abs</code> before comparing.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Forgetting the wrap pair:</strong> looping only to <code>n - 2</code> misses Example 1's answer entirely (2 instead of 3).</li><li><strong>Adding one extra comparison after a modulo loop:</strong> with <code>% n</code> the wrap is already included; checking it again is harmless but signals the loop bound was wrong.</li><li><strong>Two-element arrays:</strong> the same pair is compared twice (once each direction) — the difference is identical, so the answer stays correct.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'int diff = Math.abs(nums[i] - nums[(i + 1) % n]);',
    end: 'best = Math.max(best, diff);',
    explanation: 'The neighbour via modulo — for the last element this wraps to index 0 — then keep the largest absolute jump.',
  },
};
