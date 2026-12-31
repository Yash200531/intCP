import type { ProblemData } from '../problems';

export const middleCountsDouble: ProblemData = {
  slug: 'middle-counts-double',
  title: 'The Middle Counts Double',
  number: 3392,
  difficulty: 'Easy',
  tags: ['Array', 'Sliding Window'],
  description: 'Slide a fixed window of three along the array: the window counts when its two ends add up to exactly half of its middle.',
  leetcodeUrl: 'https://leetcode.com/problems/count-subarrays-of-length-three-with-a-condition/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int countSubarrays(int[] nums) {
        int count = 0;
        for (int i = 1; i + 1 < nums.length; i++) {
            if (2 * (nums[i - 1] + nums[i + 1]) == nums[i]) {
                count++;
            }
        }
        return count;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int countSubarrays(vector<int>& nums) {
        int count = 0;
        for (int i = 1; i + 1 < (int)nums.size(); i++) {
            if (2 * (nums[i - 1] + nums[i + 1]) == nums[i]) {
                count++;
            }
        }
        return count;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an integer array <code>nums</code>, return the number of subarrays of length 3 such that the sum of the first and third numbers equals exactly half of the second number.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,1,4,1]<br>Output: 1<br>Explanation: only [1,4,1] qualifies — its ends sum to 2, which is half of 4.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,1,1]<br>Output: 0<br>Explanation: the only window is [1,1,1]; its ends sum to 2, not half of 1.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>3 &lt;= nums.length &lt;= 100</code></li><li><code>-100 &lt;= nums[i] &lt;= 100</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>The window size is fixed at three, so there is no growing or shrinking to think about — just a frame that slides one step at a time. The condition only ever looks at the <strong>middle</strong> element and its two neighbours.</p><p>Written the safe way, the condition is <code>2 × (left + right) == middle</code>: doubling the ends avoids dividing the middle at all. That matters because division would lie — an odd middle like 3 halved by integer division becomes 1, and an ends-sum of 1 would wrongly pass. Doubled ends keep the test exact for negatives too.</p>`,
    },
    { id: 'approach', title: 'Approach: Slide the Centre', content: `<ol><li>Start the centre at index 1 — every window needs a left neighbour.</li><li>Stop when <code>i + 1</code> would run past the end, so the centre always has a right neighbour too.</li><li>Test <code>2 * (nums[i-1] + nums[i+1]) == nums[i]</code> and count the hits.</li><li>Return the count.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [1,2,1,4,1]</code>:</p><ol><li><strong>Centre 2 (window [1,2,1]):</strong> ends sum to 2, doubled is 4 — not 2. No.</li><li><strong>Centre 1 (window [2,1,4]):</strong> ends sum to 6, doubled is 12 — not 1. No.</li><li><strong>Centre 4 (window [1,4,1]):</strong> ends sum to 2, doubled is 4 — equal to the middle. Yes, count 1.</li></ol><p>Answer: <strong>1</strong>. Example 2 (<code>[1,1,1]</code>) doubles its ends to 4 against a middle of 1, so the single window fails and the answer is 0.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One constant-time test per centre position.</p><p><strong>Extra space: O(1)</strong> — Just the counter.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Multiply instead of dividing:</strong> <code>2 * ends == middle</code> is exact where <code>ends == middle / 2</code> silently rounds odd middles.</li><li><strong>A fixed window is a sliding window:</strong> even at size 3, thinking “centre plus neighbours” beats enumerating subarrays.</li><li><strong>Bounds are the problem:</strong> the loop runs from 1 to <code>n - 2</code> inclusive, because a centre needs both neighbours to exist.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Writing <code>nums[i] / 2</code>: integer division rounds, so a middle of 3 would accept an ends-sum of 1.</li><li>Testing the whole window sum instead of ends-against-middle — the condition never involves all three added together.</li><li>Starting the loop at 0 or <code>n - 1</code>, reading a neighbour that does not exist.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (2 * (nums[i - 1] + nums[i + 1]) == nums[i]) {',
    end: 'count++;',
    explanation: 'The exact condition, doubled instead of divided: twice the sum of the ends must equal the middle element.',
  },
};
