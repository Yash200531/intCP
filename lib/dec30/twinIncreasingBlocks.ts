import type { ProblemData } from '../problems';

export const twinIncreasingBlocks: ProblemData = {
  slug: 'twin-increasing-blocks',
  title: 'Twin Increasing Blocks',
  number: 3349,
  difficulty: 'Easy',
  tags: ['Array'],
  description: 'Check whether two neighbouring blocks of length k both climb strictly upward, by counting increasing runs in one pass.',
  leetcodeUrl: 'https://leetcode.com/problems/adjacent-increasing-subarrays-detection-i/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public boolean hasIncreasingSubarrays(List<Integer> nums, int k) {
        int current = 1;
        int previous = 0;
        for (int i = 1; i < nums.size(); i++) {
            if (nums.get(i) > nums.get(i - 1)) {
                current++;
            } else {
                previous = current;
                current = 1;
            }
            if (current / 2 >= k || Math.min(previous, current) >= k) {
                return true;
            }
        }
        return false;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    bool hasIncreasingSubarrays(vector<int>& nums, int k) {
        int current = 1;
        int previous = 0;
        for (int i = 1; i < (int)nums.size(); i++) {
            if (nums[i] > nums[i - 1]) {
                current++;
            } else {
                previous = current;
                current = 1;
            }
            if (current / 2 >= k || min(previous, current) >= k) {
                return true;
            }
        }
        return false;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an array <code>nums</code> of <code>n</code> integers and an integer <code>k</code>, determine whether there exist <strong>two adjacent</strong> subarrays of length <code>k</code> that are both <strong>strictly increasing</strong>. The second subarray must start immediately after the first ends: if the first starts at <code>a</code>, the second starts at <code>a + k</code>. Return <code>true</code> if such a pair exists, and <code>false</code> otherwise.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [2,5,7,8,9,2,3,4,3,1], k = 3<br>Output: true<br>Explanation: [7,8,9] starting at index 2 and [2,3,4] starting at index 5 are both strictly increasing and adjacent.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,3,4,4,4,4,5,6,7], k = 5<br>Output: false</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= nums.length &lt;= 100</code></li><li><code>1 &lt;= 2 * k &lt;= nums.length</code></li><li><code>-1000 &lt;= nums[i] &lt;= 1000</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Two adjacent blocks of length <code>k</code> are just one window of length <code>2k</code> split in the middle. That window is valid exactly when no step inside either half goes sideways or down — the step at the seam itself (between the halves) may do anything, because it belongs to neither block.</p><p>So instead of re-checking every window, count <strong>runs</strong>: a run is a maximal strictly increasing stretch. Two cases cover everything. If a single run reaches length <code>2k</code>, any <code>k</code> split inside it works (<code>current / 2 &gt;= k</code>). Otherwise the pair must straddle a run boundary: the run that just ended and the new run must <em>both</em> be at least <code>k</code> long, because we can take the last <code>k</code> elements of the old run and the first <code>k</code> of the new one — and those two blocks are adjacent by construction.</p><p>Equal neighbours break a run just like a drop does: strictly increasing means every step must be <code>&gt;</code>, never <code>&gt;=</code>.</p>`,
    },
    { id: 'approach', title: 'Approach: Count the Current and Previous Runs', content: `<ol><li>Start with <code>current = 1</code> (the first element alone is a run of length 1) and <code>previous = 0</code>.</li><li>Walk from index 1. If <code>nums[i] &gt; nums[i - 1]</code>, grow the current run; otherwise save it as <code>previous</code> and restart <code>current</code> at 1.</li><li>After each step, check the two winning shapes: <code>current / 2 &gt;= k</code> (one long run contains both blocks) or <code>Math.min(previous, current) &gt;= k</code> (the pair straddles the boundary). Either one means <code>true</code>.</li><li>If the scan ends without a hit, return <code>false</code>.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [2,5,7,8,9,2,3,4,3,1]</code>, <code>k = 3</code>:</p><ol><li><strong>2, 5, 7, 8, 9:</strong> the run grows to length 5. <code>5 / 2 = 2 &lt; 3</code>, and there is no previous run yet — keep going.</li><li><strong>drop to 2 (index 5):</strong> the run breaks. <code>previous = 5</code>, <code>current = 1</code>.</li><li><strong>3, then 4:</strong> the new run grows to 3. Now <code>Math.min(5, 3) = 3 &gt;= k</code>.</li><li>The last 3 of the old run, <code>[7,8,9]</code>, and the new run <code>[2,3,4]</code> are adjacent blocks. Answer: <strong>true</strong>.</li></ol><p>Trace Example 2 (<code>k = 5</code>): the run <code>1,2,3,4</code> stops at length 4, every <code>4</code> breaks the next run immediately, and <code>4,5,6,7</code> only reaches length 4. No run reaches 10 and no neighbouring pair both reach 5. Answer: <strong>false</strong>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One pass, constant work per element.</p><p><strong>Extra space: O(1)</strong> — Two counters.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Compress windows into runs:</strong> once you know the length of the increasing run ending at each position, every window question becomes arithmetic on two numbers.</li><li><strong>The seam step is free:</strong> adjacency only demands the second block starts where the first ends — the step across the seam is the one comparison that does not matter.</li><li><strong>Boundary pairs are the missed case:</strong> checking only <code>current &gt;= 2k</code> misses pairs that straddle a drop, which is exactly Example 1.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Using <code>&gt;=</code> to grow the run: equal neighbours are <em>not</em> strictly increasing and must break the run.</li><li>Overwriting <code>previous</code> before saving the finished run — the order is <code>previous = current</code> first, then <code>current = 1</code>.</li><li>Checking <code>current &gt;= k</code> alone: one block is not a <em>pair</em> of adjacent blocks.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (current / 2 >= k || Math.min(previous, current) >= k) {',
    end: 'return true;',
    explanation: 'The two winning shapes: one run long enough for both blocks, or the previous and current runs both at least k long across their shared boundary.',
  },
};
