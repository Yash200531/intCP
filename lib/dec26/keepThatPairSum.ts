import type { ProblemData } from '../problems';

export const keepThatPairSum: ProblemData = {
  slug: 'keep-that-pair-sum',
  title: 'Keep That Pair Sum',
  number: 3038,
  difficulty: 'Easy',
  tags: ['Array', 'Simulation'],
  description: 'Remove the first two numbers again and again: count how many pair sums in a row can match the first pair sum.',
  leetcodeUrl: 'https://leetcode.com/problems/maximum-number-of-operations-with-the-same-score-i/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int maxOperations(int[] nums) {
        int score = nums[0] + nums[1];
        int operations = 1;

        for (int i = 2; i + 1 < nums.length; i += 2) {
            if (nums[i] + nums[i + 1] != score) {
                break;
            }
            operations++;
        }
        return operations;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int maxOperations(vector<int>& nums) {
        int score = nums[0] + nums[1];
        int operations = 1;

        for (int i = 2; i + 1 < (int)nums.size(); i += 2) {
            if (nums[i] + nums[i + 1] != score) {
                break;
            }
            operations++;
        }
        return operations;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>One operation deletes the first two elements of <code>nums</code>, and the operation's <strong>score</strong> is the sum of those two deleted elements. Every operation must have the <strong>same score</strong> as the first one. Deleting the front pair exposes the next pair, and so on. Return the maximum number of operations you can perform before the pairs stop matching — or the array runs out of pairs.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,2,1,4,5]<br>Output: 2<br>Explanation: 3 + 2 = 5 sets the score. The next front pair is 1 + 4 = 5, still 5. Then only [5] remains.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,5,3,3,4,1,3,2,2,3]<br>Output: 2<br>Explanation: 1 + 5 = 6 and 3 + 3 = 6 match, but the next pair 4 + 1 = 5 breaks the streak.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= nums.length &lt;= 100</code></li><li><code>1 &lt;= nums[i] &lt;= 1000</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Deleting the first two elements is just moving a window two steps forward. The pairs are therefore fixed from the start: (nums[0], nums[1]), then (nums[2], nums[3]), then (nums[4], nums[5]), and so on.</p><p>The first pair is always allowed and fixes the target score. After that, the only question is how long the very next pair sums keep matching it. The first mismatch — or running out of pairs — ends the streak.</p>` },
    { id: 'approach', title: 'Approach: Score From the First Pair, Then Walk Pairs', content: `<ol><li>Set <code>score = nums[0] + nums[1]</code> and start the count at 1.</li><li>Visit the following pairs two indices at a time: (2, 3), (4, 5), and so on, while a full pair remains.</li><li>If a pair sums to anything other than score, stop at once.</li><li>Otherwise grow the count by one and continue.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [3,2,1,4,5]</code>:</p><ol><li><strong>First pair:</strong> 3 + 2 = 5. Score is 5, operations = 1. The array is now [1,4,5].</li><li><strong>Next pair:</strong> 1 + 4 = 5. It matches, so operations = 2. The array is now [5].</li><li><strong>Stop:</strong> fewer than two elements remain, so no new pair exists.</li><li><strong>Answer:</strong> 2.</li></ol><p>In Example 2 the pair 4 + 1 = 5 does not equal the score 6, so the walk stops there even though matching pairs appear later in the array.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — Each element belongs to at most one pair, and the walk may stop early.</p><p><strong>Extra space: O(1)</strong> — Only the score and the counter are kept; the pairs are read by index.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Deletion from the front is an index walk:</strong> stepping by 2 replays "remove the first two" without modifying the array.</li><li><strong>The first pair sets the target:</strong> it always counts, because there is nothing to match against yet.</li><li><strong>Streak, not total:</strong> later matching pairs do not count once one mismatch breaks the run.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Counting every pair in the array that sums to the score, instead of stopping at the first mismatch.</li><li>Starting the pair walk at index 1 and pairing (nums[1], nums[2]), which overlaps pairs that deletion can never produce.</li><li>Forgetting the final unpaired element: the loop must demand <code>i + 1 &lt; length</code>.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (nums[i] + nums[i + 1] != score) {',
    end: 'break;',
    explanation: 'The streak ends at the first pair whose sum differs from the first pair sum, so the walk breaks instead of scanning on.',
  },
};
