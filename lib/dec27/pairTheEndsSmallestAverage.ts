import type { ProblemData } from '../problems';

export const pairTheEndsSmallestAverage: ProblemData = {
  slug: 'pair-the-ends-smallest-average',
  title: 'Pair the Ends, Keep the Smallest Average',
  number: 3194,
  difficulty: 'Easy',
  tags: ['Array', 'Two Pointers'],
  description: 'Repeatedly pair the smallest remaining number with the largest; return the smallest of those pair averages.',
  leetcodeUrl: 'https://leetcode.com/problems/minimum-average-of-smallest-and-largest-elements/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public double minimumAverage(int[] nums) {
        Arrays.sort(nums);
        int left = 0;
        int right = nums.length - 1;
        double smallest = Double.POSITIVE_INFINITY;
        while (left < right) {
            double average = (nums[left] + nums[right]) / 2.0;
            smallest = Math.min(smallest, average);
            left++;
            right--;
        }
        return smallest;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    double minimumAverage(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        int left = 0;
        int right = nums.size() - 1;
        double smallest = 1e100;
        while (left < right) {
            double average = (nums[left] + nums[right]) / 2.0;
            smallest = min(smallest, average);
            left++;
            right--;
        }
        return smallest;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an array <code>nums</code> of even length <code>n</code>, repeat <code>n / 2</code> times: remove the smallest element and the largest element, and add their average <code>(minElement + maxElement) / 2</code> to an averages list. Return the minimum element of that averages list.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [7,8,3,4,15,13,4,1]<br>Output: 5.5<br>Explanation: the pair averages are 8, 8, 6 and 5.5 — the smallest is 5.5.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,9,8,3,10,5]<br>Output: 5.5</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,3,7,8,9]<br>Output: 5.0</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= n == nums.length &lt;= 50</code>, and <code>n</code> is even.</li><li><code>1 &lt;= nums[i] &lt;= 50</code>.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Each round removes the current smallest and the current largest. If the array were sorted once, those two are simply the first and last surviving elements — so the whole procedure is two pointers walking toward each other.</p><p>You never need to build the averages list. The answer is just the smallest average seen while the pointers meet, so keep one running minimum.</p>` },
    { id: 'approach', title: 'Approach: Sort Once, Pair From Both Ends', content: `<ol><li>Sort <code>nums</code> in ascending order.</li><li>Put <code>left</code> at 0 and <code>right</code> at the last index.</li><li>While <code>left &lt; right</code>, compute the pair average, update the running smallest, then move both pointers inward.</li><li>Return the smallest average found.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [7,8,3,4,15,13,4,1]</code>:</p><ol><li><strong>Sort:</strong> [1,3,4,4,7,8,13,15].</li><li><strong>Pair 1+15:</strong> average 8. Smallest so far 8.</li><li><strong>Pair 3+13:</strong> average 8. Smallest stays 8.</li><li><strong>Pair 4+8:</strong> average 6. Smallest becomes 6.</li><li><strong>Pair 4+7:</strong> average 5.5. Smallest becomes 5.5.</li><li><strong>Answer:</strong> 5.5.</li></ol>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n log n)</strong> — The sort dominates; the pairing scan is a single O(n) pass.</p><p><strong>Extra space: O(1)</strong> beyond the sort — the pointers and the running minimum are all we keep.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Sorting turns a repeated removal into pointer movement:</strong> after sorting, "smallest and largest left" is always the two ends.</li><li><strong>Track extrema, do not store lists:</strong> when only the minimum average is asked for, one running value replaces the whole averages array.</li><li><strong>Divide by 2.0, not 2:</strong> integer division would silently drop the .5 the answer needs.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Using integer division <code>/ 2</code> and returning a truncated average.</li><li>Removing elements from an unsorted list and re-scanning for min and max every round — correct but needlessly O(n^2), and easy to get wrong with duplicates.</li><li>Stopping one pair early: with even length the pointers meet exactly when all pairs are done, so <code>left &lt; right</code> is the right loop condition.</li></ul>` },
  ],
  annotationTarget: {
    start: 'double average = (nums[left] + nums[right]) / 2.0;',
    end: 'smallest = Math.min(smallest, average);',
    explanation: 'After sorting, the left and right pointers always hold the smallest and largest survivors, so each average here is exactly one round of the procedure.',
  },
};
