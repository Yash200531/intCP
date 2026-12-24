import type { ProblemData } from '../problems';

export const targetHoursTally: ProblemData = {
  slug: 'target-hours-tally',
  title: 'Target Hours Tally',
  number: 2798,
  difficulty: 'Easy',
  tags: ['Array'],
  description: 'Count how many employees worked at least the target number of hours.',
  leetcodeUrl: 'https://leetcode.com/problems/number-of-employees-who-met-the-target/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int numberOfEmployeesWhoMetTarget(int[] hours, int target) {
        int count = 0;
        for (int hour : hours) {
            if (hour >= target) {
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
    int numberOfEmployeesWhoMetTarget(vector<int>& hours, int target) {
        int count = 0;
        for (int hour : hours) {
            if (hour >= target) {
                count++;
            }
        }
        return count;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>There are <code>n</code> employees. Employee <code>i</code> has worked for <code>hours[i]</code> hours, and the company requires at least <code>target</code> hours. Return how many employees met the target.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: hours = [0,1,2,3,4], target = 2<br>Output: 3<br>Explanation: The hours 2, 3 and 4 are at least 2.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: hours = [5,1,4,2,2], target = 6<br>Output: 0</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= hours.length &lt;= 50</code></li><li><code>0 &lt;= hours[i], target &lt;= 10^5</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>There is no ordering trick here: every employee is judged independently against the same target. One pass with a running counter is the whole solution.</p><p>The only detail that matters is the boundary: “at least” means <code>hour &gt;= target</code>, so an employee exactly on the target counts.</p>` },
    { id: 'approach', title: 'Approach: One Scan, Count the Passes', content: `<ol><li>Start a counter at 0.</li><li>Visit each value in <code>hours</code>.</li><li>If the value is greater than or equal to <code>target</code>, increase the counter by 1.</li><li>Return the counter after the scan.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>hours = [0,1,2,3,4], target = 2</code>:</p><ol><li><strong>0:</strong> below 2, count stays 0.</li><li><strong>1:</strong> below 2, count stays 0.</li><li><strong>2:</strong> meets the target exactly, count = 1.</li><li><strong>3:</strong> above target, count = 2.</li><li><strong>4:</strong> above target, count = 3.</li></ol><p>The answer is 3. In Example 2 every value is below 6, so the counter never moves.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — Each hour value is compared once.</p><p><strong>Extra space: O(1)</strong> — Only the counter is stored.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>At least means &gt;=:</strong> Boundary values are the whole trap in counting problems like this.</li><li><strong>Sorting is wasted work:</strong> A sorted array plus binary search would add O(n log n) preprocessing for the same answer.</li><li><strong>Independent checks stay linear:</strong> When each element is judged on its own, one pass is enough.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Using <code>hour &gt; target</code> misses employees who worked exactly the target hours.</li><li>Returning the index of the last passing employee instead of the number of passing employees.</li><li>Assuming the array is sorted; the statement gives no order guarantee and none is needed.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (hour >= target) {',
    end: 'count++;',
    explanation: 'The >= test is the entire rule: equal to the target still counts as meeting it.',
  },
};
