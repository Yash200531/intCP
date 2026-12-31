import type { ProblemData } from '../problems';

export const distinctLayersDownToK: ProblemData = {
  slug: 'distinct-layers-down-to-k',
  title: 'Distinct Layers Down to K',
  number: 3375,
  difficulty: 'Easy',
  tags: ['Hash Table', 'Counting'],
  description: 'Peel one distinct value layer at a time down to k: the answer is how many distinct values sit above k — unless one sits below it.',
  leetcodeUrl: 'https://leetcode.com/problems/minimum-operations-to-make-array-values-equal-to-k/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int minOperations(int[] nums, int k) {
        Set<Integer> seen = new HashSet<>();
        for (int x : nums) {
            if (x < k) {
                return -1;
            }
            if (x > k) {
                seen.add(x);
            }
        }
        return seen.size();
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int minOperations(vector<int>& nums, int k) {
        unordered_set<int> seen;
        for (int x : nums) {
            if (x < k) {
                return -1;
            }
            if (x > k) {
                seen.insert(x);
            }
        }
        return (int)seen.size();
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>An integer <code>h</code> is <strong>valid</strong> if every value in <code>nums</code> that is strictly greater than <code>h</code> is identical. In one operation, choose a valid <code>h</code> and set every element greater than <code>h</code> down to <code>h</code>. Given <code>nums</code> and <code>k</code>, return the minimum operations to make every element equal to <code>k</code>, or <code>-1</code> if it is impossible.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [5,2,5,4,5], k = 2<br>Output: 2<br>Explanation: use h = 4, then h = 2.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [2,1,2], k = 2<br>Output: -1<br>Explanation: the 1 can never rise to 2, because operations only lower values.</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [9,7,5,3], k = 1<br>Output: 4<br>Explanation: use h = 7, 5, 3, then 1.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 100</code></li><li><code>1 &lt;= nums[i] &lt;= 100</code></li><li><code>1 &lt;= k &lt;= 100</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Validity is the whole trick. If two different values both sit above <code>h</code>, then lowering “everything above <code>h</code>” would be illegal — so one operation can only peel <strong>one distinct layer</strong>: the topmost distinct value drops onto the next one.</p><p>That means every distinct value above <code>k</code> needs its own operation, no matter how many copies of it exist. Copies always travel together. And a value <strong>below</strong> <code>k</code> can never climb, because operations only decrease — one such value makes the whole answer <code>-1</code>.</p><p>So the problem collapses to counting: distinct values greater than <code>k</code>, with an early exit for anything smaller.</p>`,
    },
    { id: 'approach', title: 'Approach: Count Distinct Values Above K', content: `<ol><li>Walk the array once, collecting values into a set.</li><li>If any value is <code>&lt; k</code>, return <code>-1</code> immediately — it can never be raised.</li><li>If a value is <code>&gt; k</code>, add it to the set of layers; values equal to <code>k</code> are already done.</li><li>Return the set size: one operation per distinct layer.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [5,2,5,4,5]</code>, <code>k = 2</code>:</p><ol><li><strong>Scan:</strong> 5 goes into the set, 2 equals <code>k</code> (already fine), the second 5 is a duplicate, 4 joins the set, the last 5 is a duplicate.</li><li><strong>Set:</strong> <code>{5, 4}</code> — two distinct layers above 2.</li><li><strong>Operations:</strong> peel 5 down to 4, then peel everything down to 2. Answer: <strong>2</strong>.</li></ol><p>Trace Example 2 (<code>[2,1,2]</code>, <code>k = 2</code>): the 1 is below <code>k</code>, so the answer is <code>-1</code> before any counting matters. Example 3 (<code>[9,7,5,3]</code>, <code>k = 1</code>) has four distinct layers above 1, matching the four operations 7, 5, 3, 1.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One pass with hash-set operations.</p><p><strong>Extra space: O(n)</strong> — The set holds at most one entry per distinct value.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Equal values move together:</strong> an operation lowers every copy of the current top layer at once, so copies never multiply the work.</li><li><strong>Check impossibility first:</strong> a single value below <code>k</code> voids everything, and it is free to spot during the same pass.</li><li><strong>Count layers, not elements:</strong> Example 1 has four elements above <code>k</code> but only two operations.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Counting elements above <code>k</code> instead of <em>distinct</em> values: duplicates share their layer's operation.</li><li>Forgetting the <code>x &lt; k</code> case and returning a count anyway — Example 2 exists to catch exactly this.</li><li>Returning <code>0</code> nervously when everything already equals <code>k</code>: an empty set correctly returns 0.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (x < k) {',
    end: 'return -1;',
    explanation: 'The impossibility check comes first: an operation can only lower values, so anything already below k can never reach it.',
  },
};
