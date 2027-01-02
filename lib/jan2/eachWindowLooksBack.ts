import type { ProblemData } from '../problems';

export const eachWindowLooksBack: ProblemData = {
  slug: 'each-window-looks-back',
  title: 'Each Window Looks Back',
  number: 3427,
  difficulty: 'Easy',
  tags: ['Array', 'Prefix Sum'],
  description: 'For every index, look back nums[i] places (never before 0) and add up that window — the value at i decides how far back its own window reaches.',
  leetcodeUrl: 'https://leetcode.com/problems/sum-of-variable-length-subarrays/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int subarraySum(int[] nums) {
        int n = nums.length;
        int[] pref = new int[n + 1];
        for (int i = 0; i < n; i++) {
            pref[i + 1] = pref[i] + nums[i];
        }
        int total = 0;
        for (int i = 0; i < n; i++) {
            int start = Math.max(0, i - nums[i]);
            total += pref[i + 1] - pref[start];
        }
        return total;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int subarraySum(vector<int>& nums) {
        int n = nums.size();
        vector<int> pref(n + 1, 0);
        for (int i = 0; i < n; i++) pref[i + 1] = pref[i] + nums[i];
        int total = 0;
        for (int i = 0; i < n; i++) {
            int start = max(0, i - nums[i]);
            total += pref[i + 1] - pref[start];
        }
        return total;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given an integer array <code>nums</code> of size <code>n</code>. For each index <code>i</code>, define a subarray <code>nums[start ... i]</code> where <code>start = max(0, i - nums[i])</code>. Return the total sum of all elements from the subarray defined for each index.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [2,3,1]<br>Output: 11<br>Explanation: i=0 gives [2]=2; i=1 gives [2,3]=5; i=2 (start=max(0,2-1)=1) gives [3,1]=4; total 11.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,1,1,2]<br>Output: 13</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= n &lt;= 100</code></li><li><code>1 &lt;= nums[i] &lt;= 1000</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Every index <code>i</code> owns a window that <em>ends</em> at <code>i</code> and starts <code>nums[i]</code> places earlier — clamped at 0, so a big value near the front simply reaches the array start. Windows vary in length, but they all end at their index.</p><p>That ending point is the key: a prefix-sum array turns "sum of <code>nums[start..i]</code>" into one subtraction, <code>pref[i+1] - pref[start]</code>, no matter how long the window is.</p>`,
    },
    { id: 'approach', title: 'Approach: Prefix Sums, Then Clamp the Start', content: `<ol><li>Build prefix sums: <code>pref[i+1] = pref[i] + nums[i]</code>, so any range sum is a difference of two entries.</li><li>For each <code>i</code>, compute <code>start = max(0, i - nums[i])</code> — the clamp stops the window sliding off the left edge.</li><li>Add <code>pref[i+1] - pref[start]</code> to the answer.</li><li>Return the accumulated total.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [2,3,1]</code>. Prefix sums: <code>[0, 2, 5, 6]</code>.</p><ol><li><strong>i=0:</strong> start = max(0, 0-2) = 0; sum = pref[1]-pref[0] = 2.</li><li><strong>i=1:</strong> start = max(0, 1-3) = 0; sum = pref[2]-pref[0] = 5.</li><li><strong>i=2:</strong> start = max(0, 2-1) = 1; sum = pref[3]-pref[1] = 6-2 = 4.</li><li><strong>Total: 2 + 5 + 4 = 11.</strong></li></ol>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — one pass for prefix sums, one for the windows.</p><p><strong>Extra space: O(n)</strong> — the prefix array. (At n &lt;= 100 even brute force passes, but prefix sums keep the idea reusable.)</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Windows ending at i love prefix sums:</strong> any <code>[start..i]</code> sum becomes one subtraction.</li><li><strong>Clamp with max(0, ...):</strong> a look-back larger than the index just means "from the beginning".</li><li><strong>The look-back value lives at the right edge:</strong> <code>nums[i]</code> itself decides the window, not the cells inside it.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Forgetting the clamp:</strong> <code>i - nums[i]</code> goes negative whenever the value exceeds its index.</li><li><strong>Off-by-one in pref:</strong> the sum ending at <code>i</code> is <code>pref[i+1]</code>, because <code>pref[k]</code> sums the first k elements.</li><li><strong>Starting the window at i - nums[i] + 1:</strong> the definition is exactly <code>max(0, i - nums[i])</code>, inclusive — follow it literally.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'int start = Math.max(0, i - nums[i]);',
    end: 'total += pref[i + 1] - pref[start];',
    explanation: 'Clamp the look-back at 0, then take the window sum from prefix sums in O(1).',
  },
};
