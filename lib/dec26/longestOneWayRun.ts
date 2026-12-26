import type { ProblemData } from '../problems';

export const longestOneWayRun: ProblemData = {
  slug: 'longest-one-way-run',
  title: 'Longest One-Way Run',
  number: 3105,
  difficulty: 'Easy',
  tags: ['Array'],
  description: 'Find the length of the longest stretch that only climbs or only falls, never staying level.',
  leetcodeUrl: 'https://leetcode.com/problems/longest-strictly-increasing-or-strictly-decreasing-subarray/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int longestMonotonicSubarray(int[] nums) {
        int increasing = 1;
        int decreasing = 1;
        int best = 1;

        for (int i = 1; i < nums.length; i++) {
            if (nums[i] > nums[i - 1]) {
                increasing++;
                decreasing = 1;
            } else if (nums[i] < nums[i - 1]) {
                decreasing++;
                increasing = 1;
            } else {
                increasing = 1;
                decreasing = 1;
            }
            best = Math.max(best, Math.max(increasing, decreasing));
        }
        return best;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int longestMonotonicSubarray(vector<int>& nums) {
        int increasing = 1;
        int decreasing = 1;
        int best = 1;

        for (int i = 1; i < (int)nums.size(); i++) {
            if (nums[i] > nums[i - 1]) {
                increasing++;
                decreasing = 1;
            } else if (nums[i] < nums[i - 1]) {
                decreasing++;
                increasing = 1;
            } else {
                increasing = 1;
                decreasing = 1;
            }
            best = max(best, max(increasing, decreasing));
        }
        return best;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an array <code>nums</code>, return the length of the longest subarray that is either <strong>strictly increasing</strong> (every step goes up) or <strong>strictly decreasing</strong> (every step goes down). A single element always counts as a subarray of length 1, and equal neighbours belong to neither kind of run.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,4,3,3,2]<br>Output: 2<br>Explanation: [1,4], [4,3] and [3,2] each have length 2, and nothing longer is one-way.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,2,1]<br>Output: 3<br>Explanation: the whole array strictly decreases: 3 &gt; 2 &gt; 1.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 50</code></li><li><code>1 &lt;= nums[i] &lt;= 50</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Only adjacent comparisons matter. Compare each new element with the one before it: going up extends an increasing run, going down extends a decreasing run, and staying equal breaks both runs at once.</p><p>So keep two counters — the length of the increasing run ending here, and the length of the decreasing run ending here. When one direction is taken, the other counter restarts at 1 (just the current element). The best length ever seen is the answer.</p>` },
    { id: 'approach', title: 'Approach: Two Run Counters, One Scan', content: `<ol><li>Start <code>increasing = decreasing = best = 1</code> (a lone first element).</li><li>For each next element, compare it with its predecessor. Up grows <code>increasing</code> and resets <code>decreasing</code> to 1; down does the mirror image.</li><li>If the two elements are equal, reset both counters to 1.</li><li>After each step, fold both counters into <code>best</code> with a maximum.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [1,4,3,3,2]</code>:</p><ol><li><strong>1 to 4 (up):</strong> increasing = 2, decreasing = 1, best = 2.</li><li><strong>4 to 3 (down):</strong> decreasing = 2, increasing = 1, best stays 2.</li><li><strong>3 to 3 (equal):</strong> both counters reset to 1.</li><li><strong>3 to 2 (down):</strong> decreasing = 2 again.</li><li><strong>Answer:</strong> 2.</li></ol><p>For <code>[3,2,1]</code> the decreasing counter climbs 1, 2, 3 with no reset, so the answer is 3.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One comparison per adjacent pair.</p><p><strong>Extra space: O(1)</strong> — Two run counters and the best length.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Strict means strict:</strong> equal neighbours are in neither an increasing nor a decreasing run, so they reset both.</li><li><strong>One direction wins at a time:</strong> taking a step up cannot extend a decreasing run, so the other counter restarts at 1.</li><li><strong>Track the best as you go:</strong> a run counter only ever describes the run ending at the current index, so the maximum must be folded in every step.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Letting equal elements extend a run (using &gt;= or &lt;=), which wrongly counts [3,3] as a run of length 2.</li><li>Forgetting to reset the opposite counter, so a peak like 1, 4, 3 keeps a stale increasing length.</li><li>Returning the final counter instead of the best length seen along the way.</li></ul>` },
  ],
  annotationTarget: {
    start: '} else {',
    end: 'decreasing = 1;',
    explanation: 'Equal neighbours are neither an increase nor a decrease, so both one-way runs restart at the current element alone.',
  },
};
