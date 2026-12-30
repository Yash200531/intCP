import type { ProblemData } from '../problems';

export const bouncingZeroCounter: ProblemData = {
  slug: 'bouncing-zero-counter',
  title: 'The Bouncing Zero Counter',
  number: 3354,
  difficulty: 'Easy',
  tags: ['Array', 'Prefix Sum'],
  description: 'A ball starts on a zero and bounces off positive cells; count the starts whose left and right totals balance.',
  leetcodeUrl: 'https://leetcode.com/problems/make-array-elements-equal-to-zero/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int countValidSelections(int[] nums) {
        int total = 0;
        for (int x : nums) {
            total += x;
        }
        int left = 0;
        int ans = 0;
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] == 0) {
                int right = total - left;
                if (left == right) {
                    ans += 2;
                } else if (Math.abs(left - right) == 1) {
                    ans += 1;
                }
            }
            left += nums[i];
        }
        return ans;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int countValidSelections(vector<int>& nums) {
        int total = 0;
        for (int x : nums) {
            total += x;
        }
        int left = 0;
        int ans = 0;
        for (int i = 0; i < (int)nums.size(); i++) {
            if (nums[i] == 0) {
                int right = total - left;
                if (left == right) {
                    ans += 2;
                } else if (abs(left - right) == 1) {
                    ans += 1;
                }
            }
            left += nums[i];
        }
        return ans;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given an integer array <code>nums</code>. Pick a starting position <code>curr</code> where <code>nums[curr] == 0</code> and a direction, left or right, then repeat: if <code>curr</code> leaves the array, the process ends; if <code>nums[curr] == 0</code>, step one cell in the current direction; if <code>nums[curr] &gt; 0</code>, decrement it by 1, reverse direction, and step in the new direction. A starting choice is <strong>valid</strong> if every element becomes 0 by the end. Return the number of valid choices (start, direction) pairs.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,0,2,0,3]<br>Output: 2<br>Explanation: only starting at index 3 works, in both directions.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [2,3,4,0,4,1,0]<br>Output: 0</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 100</code></li><li><code>0 &lt;= nums[i] &lt;= 100</code></li><li>At least one element is 0.</li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Think of the total on each side of the starting zero as work the ball must pay off. Every visit to a positive cell spends exactly 1 from that cell and turns the ball around, so the ball can only finish when the left pot and the right pot have been drained in an almost perfectly alternating rhythm.</p><p>That rhythm exists only when the two pots are nearly equal. If they are <strong>exactly equal</strong>, the ball can start either way and still drain both sides — 2 valid choices. If they differ by <strong>exactly 1</strong>, only starting toward the bigger side works — 1 valid choice. Any bigger gap strands leftover work on one side while the ball has already exited the other, so 0 choices.</p><p>So the whole process collapses to one question per zero: compare the sum strictly to its left with the sum strictly to its right.</p>`,
    },
    { id: 'approach', title: 'Approach: Compare Left and Right Sums at Each Zero', content: `<ol><li>Compute <code>total</code>, the sum of the whole array.</li><li>Sweep left to right carrying <code>left</code>, the sum of everything strictly before the current index.</li><li>At every zero, the right sum is <code>right = total - left</code>. If <code>left == right</code>, add 2; else if <code>Math.abs(left - right) == 1</code>, add 1.</li><li>After checking, add <code>nums[i]</code> into <code>left</code> (a zero adds nothing) and continue.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [1,0,2,0,3]</code>. Total = 6.</p><ol><li><strong>index 1 (zero):</strong> <code>left = 1</code>, <code>right = 6 - 1 = 5</code>. Difference 4 — no choices here.</li><li><strong>index 3 (zero):</strong> after adding the 2, <code>left = 3</code>, <code>right = 3</code>. Exactly equal — both directions work, add 2.</li><li>Answer: <strong>2</strong>.</li></ol><p>Trace Example 2, <code>[2,3,4,0,4,1,0]</code>, total = 14: at index 3, left = 9 and right = 5 (difference 4); at index 6, left = 14 and right = 0 (difference 14). Answer: <strong>0</strong>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One pass for the total, one pass for the sweep.</p><p><strong>Extra space: O(1)</strong> — A running left sum and the answer.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Simulate small, then compress:</strong> with <code>n &lt;= 100</code> you could bounce the ball for every start, but watching <em>why</em> valid starts succeed reveals the left-versus-right balance rule — and the rule is one pass.</li><li><strong>Prefix sums answer side queries:</strong> <code>right = total - left</code> turns "sum of the other side" into subtraction, no second array needed.</li><li><strong>Count choices, not starts:</strong> each zero can contribute 0, 1 or 2 depending on the gap — direction is part of the choice.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Counting a side sum that includes the zero itself wrongly: a zero adds 0, so including it is harmless — but the left sum must be taken <em>before</em> adding <code>nums[i]</code> at non-zero cells.</li><li>Forgetting the off-by-one case: a difference of exactly 1 still allows one direction (toward the larger side).</li><li>Adding 2 for equal sides at <em>every</em> index instead of only at zeros: starts are only allowed on zero cells.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'int right = total - left;',
    end: 'ans += 1;',
    explanation: 'At a zero, the right side is whatever the total is not: equal sides allow both directions, a gap of one allows only the direction toward the larger side.',
  },
};
