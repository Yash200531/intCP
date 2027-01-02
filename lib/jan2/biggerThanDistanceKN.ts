import type { ProblemData } from '../problems';

export const biggerThanDistanceKN: ProblemData = {
  slug: 'bigger-than-distance-k-neighbours',
  title: 'Bigger Than Distance-k Neighbours',
  number: 3452,
  difficulty: 'Easy',
  tags: ['Array', 'Simulation'],
  description: 'An element is good when it beats both elements k places away — where those neighbours exist; near the edges, missing neighbours simply ask nothing.',
  leetcodeUrl: 'https://leetcode.com/problems/sum-of-good-numbers/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int sumGoodNumbers(int[] nums, int k) {
        int n = nums.length;
        int total = 0;
        for (int i = 0; i < n; i++) {
            boolean good = true;
            if (i - k >= 0 && nums[i] <= nums[i - k]) good = false;
            if (i + k < n && nums[i] <= nums[i + k]) good = false;
            if (good) total += nums[i];
        }
        return total;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int sumGoodNumbers(vector<int>& nums, int k) {
        int n = nums.size();
        int total = 0;
        for (int i = 0; i < n; i++) {
            bool good = true;
            if (i - k >= 0 && nums[i] <= nums[i - k]) good = false;
            if (i + k < n && nums[i] <= nums[i + k]) good = false;
            if (good) total += nums[i];
        }
        return total;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an array <code>nums</code> and an integer <code>k</code>, an element <code>nums[i]</code> is good if it is strictly greater than the elements at indices <code>i - k</code> and <code>i + k</code> (if those indices exist). If neither exists, the element is still good. Return the sum of all good elements.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,3,2,1,5,4], k = 2<br>Output: 12<br>Explanation: good elements are 3 (idx 1), 5 (idx 4) and 4 (idx 5); 3+5+4 = 12.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [2,1], k = 1<br>Output: 2</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= nums.length &lt;= 100</code></li><li><code>1 &lt;= nums[i] &lt;= 1000</code></li><li><code>1 &lt;= k &lt;= floor(nums.length / 2)</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Goodness is a purely local test with a twist: the neighbours that matter sit exactly <code>k</code> away, not one step away, and a neighbour outside the array simply does not vote. So edge elements face fewer tests — an element with <em>no</em> existing <code>k</code>-neighbours passes by default.</p><p>That means one pass, two guarded comparisons per index, and strict inequality throughout: equal neighbours disqualify.</p>`,
    },
    { id: 'approach', title: 'Approach: Two Guarded Comparisons per Index', content: `<ol><li>For each index <code>i</code>, start optimistic: <code>good = true</code>.</li><li>If <code>i - k</code> is in bounds and <code>nums[i] &lt;= nums[i-k]</code>, mark not good.</li><li>If <code>i + k</code> is in bounds and <code>nums[i] &lt;= nums[i+k]</code>, mark not good.</li><li>Add <code>nums[i]</code> to the total when it survives both tests.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [1,3,2,1,5,4]</code>, <code>k = 2</code>:</p><ol><li><strong>i=0 (1):</strong> no i-2; i+2 holds 2; 1 &lt;= 2 — not good.</li><li><strong>i=1 (3):</strong> no i-2; i+2 holds 1; 3 &gt; 1 — good, add 3.</li><li><strong>i=2 (2):</strong> beats nothing — 2 &gt; 1 on the left but 2 &lt;= 5 on the right — not good.</li><li><strong>i=3 (1):</strong> left neighbour 3 beats it — not good.</li><li><strong>i=4 (5):</strong> beats 2 (left) and 4 (right) — good, add 5.</li><li><strong>i=5 (4):</strong> no i+2; beats 1 — good, add 4. <strong>Total: 12.</strong></li></ol>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — a constant number of comparisons per index.</p><p><strong>Extra space: O(1)</strong> — only the running total.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Missing neighbours are neutral, not fatal:</strong> guard each comparison with its bounds check and let absent neighbours abstain.</li><li><strong>Strictly greater means &lt;= disqualifies:</strong> equal values at distance k break goodness.</li><li><strong>Distance-k is still local:</strong> each element only ever looks at two fixed offset positions.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Using &gt;= as "good":</strong> ties fail — the test is strictly greater than <em>both</em> existing neighbours.</li><li><strong>Forgetting one side:</strong> checking only <code>i-k</code> or only <code>i+k</code> passes elements the other neighbour should have rejected.</li><li><strong>Treating out-of-bounds as automatic failure:</strong> the statement says missing neighbours ask nothing — edge elements can absolutely be good.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (i - k >= 0 && nums[i] <= nums[i - k]) good = false;',
    end: 'if (good) total += nums[i];',
    explanation: 'Beat every existing distance-k neighbour strictly — missing neighbours abstain — and collect the survivors.',
  },
};
