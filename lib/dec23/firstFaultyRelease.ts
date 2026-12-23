import type { ProblemData } from '../problems';

export const firstFaultyRelease: ProblemData = {
  slug: 'first-faulty-release',
  title: 'First Faulty Release',
  number: 278,
  difficulty: 'Easy',
  tags: ['Binary Search', 'Interactive'],
  description: 'Find the first bad version using the fewest API calls, knowing every later version is also bad.',
  leetcodeUrl: 'https://leetcode.com/problems/first-bad-version/',
  solutions: [
    { language: 'java', code: `public class Solution extends VersionControl {
    public int firstBadVersion(int n) {
        int lo = 1;
        int hi = n;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (isBadVersion(mid)) {
                hi = mid;
            } else {
                lo = mid + 1;
            }
        }
        return lo;
    }
}` },
    { language: 'cpp', code: `class Solution {
public:
    int firstBadVersion(int n) {
        int lo = 1;
        int hi = n;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (isBadVersion(mid)) {
                hi = mid;
            } else {
                lo = mid + 1;
            }
        }
        return lo;
    }
};` },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Versions are numbered 1 to <code>n</code>. Once a version is bad, every later version is bad too. You can test any version with the provided <code>isBadVersion(version)</code> API, which returns <code>true</code> for bad versions. Find the <strong>first</strong> bad version, using as few API calls as possible.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 5, bad = 4<br>Output: 4<br>Explanation: 1, 2, 3 are good; 4 and 5 are bad.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 1, bad = 1<br>Output: 1</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 <= bad <= n <= 2^31 - 1</code>.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The versions form two blocks: some good ones, then all bad ones. That single boundary is the answer, and every test tells us which side of the boundary the tested version sits on.</p><p>Testing the middle version therefore discards half the range: if it is bad, the boundary is at or before it; if it is good, the boundary is strictly after it. Repeat until the range shrinks to one version.</p>` },
    { id: 'approach', title: 'Approach: Binary Search the Boundary', content: `<ol><li>Keep the candidate range <code>[lo, hi]</code>, initially <code>[1, n]</code>. The first bad version is always inside it.</li><li>While <code>lo < hi</code>, test the middle version <code>mid</code>. Compute it as <code>lo + (hi - lo) / 2</code> so large ranges cannot overflow.</li><li>If <code>mid</code> is bad, the boundary is at or before <code>mid</code>: set <code>hi = mid</code>.</li><li>If <code>mid</code> is good, the boundary is after <code>mid</code>: set <code>lo = mid + 1</code>.</li><li>When <code>lo == hi</code>, that single version is the first bad one.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>n = 5</code> with the first bad version equal to 4:</p><ol><li><strong>Range [1, 5]:</strong> mid = 3. Version 3 is good, so the boundary is after 3: range becomes [4, 5].</li><li><strong>Range [4, 5]:</strong> mid = 4. Version 4 is bad, so the boundary is at or before 4: range becomes [4, 4].</li><li><strong>Range [4, 4]:</strong> the loop ends. Return <strong>4</strong> after only 2 API calls.</li></ol>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(log n)</strong> — Each test halves the range, and there are <code>O(log n)</code> tests.</p><p><strong>Extra space: O(1)</strong> — Only the range endpoints and the middle version are stored.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Monotone answers invite binary search:</strong> good, good, good, bad, bad has one boundary, and each test halves the search space.</li><li><strong>Keep the invariant explicit:</strong> the first bad version always stays inside <code>[lo, hi]</code>.</li><li><strong>Safe middle:</strong> <code>lo + (hi - lo) / 2</code> avoids overflow when <code>n</code> is near the 32-bit limit.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Testing versions one by one from 1 wastes calls: it needs <code>O(n)</code> tests instead of <code>O(log n)</code>.</li><li>Setting <code>hi = mid - 1</code> on a bad test can skip the boundary itself; the middle version may be the first bad one.</li><li>Using <code>(lo + hi) / 2</code> can overflow for very large <code>n</code>.</li></ul>` },
  ],
  annotationTarget: { start: 'int mid = lo + (hi - lo) / 2;', end: 'lo = mid + 1;', explanation: 'Each test discards half of the range. A bad middle keeps the boundary at or before mid, while a good middle moves the search strictly past mid.' },
};
