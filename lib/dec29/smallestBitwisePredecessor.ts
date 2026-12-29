import type { ProblemData } from '../problems';

export const smallestBitwisePredecessor: ProblemData = {
  slug: 'smallest-bitwise-predecessor',
  title: 'Smallest Bitwise Predecessor',
  number: 3314,
  difficulty: 'Easy',
  tags: ['Bit Manipulation', 'Array'],
  description: 'For each prime, scan upward from 0 for the first x with x OR (x+1) equal to it, or -1 if none exists.',
  leetcodeUrl: 'https://leetcode.com/problems/construct-the-minimum-bitwise-array-i/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int[] constructMinimumBitwiseArray(List<Integer> nums) {
        int n = nums.size();
        int[] ans = new int[n];
        for (int i = 0; i < n; i++) {
            int target = nums.get(i);
            ans[i] = -1;
            for (int x = 0; x < target; x++) {
                if ((x | (x + 1)) == target) {
                    ans[i] = x;
                    break;
                }
            }
        }
        return ans;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    vector<int> constructMinimumBitwiseArray(vector<int>& nums) {
        int n = nums.size();
        vector<int> ans(n, -1);
        for (int i = 0; i < n; i++) {
            int target = nums[i];
            for (int x = 0; x < target; x++) {
                if ((x | (x + 1)) == target) {
                    ans[i] = x;
                    break;
                }
            }
        }
        return ans;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given an array <code>nums</code> of <code>n</code> prime integers. Build <code>ans</code> so that for every index <code>i</code>, <code>ans[i] | (ans[i] + 1) == nums[i]</code>, and each <code>ans[i]</code> is as small as possible. If no such value exists, set <code>ans[i] = -1</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [2,3,5,7]<br>Output: [-1,1,4,3]<br>Explanation: 1|2=3, 4|5=5 and 3|4=7; nothing works for 2.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [11,13,31]<br>Output: [9,12,15]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 100</code></li><li><code>2 &lt;= nums[i] &lt;= 1000</code>, and <code>nums[i]</code> is prime.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>The constraints are tiny: at most 100 targets, each at most 1000. So trying every candidate <code>x</code> from 0 upward is not a fallback — it is the intended approach, and it buys the word <strong>minimum</strong> for free: the first <code>x</code> whose <code>x | (x + 1)</code> hits the target <em>is</em> the smallest possible.</p><p>Two facts make the scan safe. First, <code>x | (x + 1)</code> is always &gt; <code>x</code>, so any working <code>x</code> lies below the target and searching <code>x &lt; target</code> cannot miss it. Second, most primes (all of them except 2) end in bit 1, and <code>x | (x + 1)</code> always ends in bit 1 too because exactly one of <code>x</code>, <code>x + 1</code> is odd — so candidates exist for almost every prime, with 2 the classic exception.</p>` },
    { id: 'approach', title: 'Approach: Scan Upward, Take the First Hit', content: `<ol><li>Default every answer to <code>-1</code>.</li><li>For each target, scan <code>x = 0, 1, 2, …</code> while <code>x &lt; target</code>.</li><li>The first <code>x</code> with <code>(x | (x + 1)) == target</code> is stored and the inner scan stops — scanning upward guarantees it is the minimum.</li><li>If the scan finishes with no hit, the <code>-1</code> default stands.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [2, 3, 5, 7]</code>:</p><ol><li><strong>target 2:</strong> x=0 gives 1, x=1 gives 3. No hit before x reaches 2 → <code>-1</code>.</li><li><strong>target 3:</strong> x=0 gives 1; <strong>x=1 gives 1|2 = 3</strong> → stop, answer <code>1</code>.</li><li><strong>target 5:</strong> x=0→1, x=1→3, x=2→3, x=3→7; <strong>x=4 gives 4|5 = 5</strong> → answer <code>4</code>.</li><li><strong>target 7:</strong> x=3 gives <strong>3|4 = 7</strong> → answer <code>3</code>.</li><li><strong>Result:</strong> <code>[-1, 1, 4, 3]</code>. For 11 the first hit is x=9 (9|10 = 11); for 31 it is x=15 (15|16 = 31).</li></ol>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n × maxNum)</strong> in the worst case — at most 100 × 1000 = 100,000 OR operations, which is nothing. Most scans stop far earlier.</p><p><strong>Extra space: O(n)</strong> for the answer array (the required output).</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Small constraints invite brute force:</strong> when the search space is tiny, an upward scan proves minimality by construction — no clever bit formula needed.</li><li><strong>What <code>x | (x + 1)</code> does:</strong> adding 1 flips the trailing 1s of <code>x</code> to 0s and the next 0 to 1; OR-ing fills the trailing 1s back in, so the result is <code>x</code> with its lowest zero bit set.</li><li><strong>Extension:</strong> the follow-up problem (II) raises <code>nums[i]</code> to 10⁹, where the scan is too slow and the answer instead comes from the lowest set bit of the target — same question, one grade up.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Searching from <code>x = target</code> upward, or scanning the whole range and keeping the last hit — the minimum is the <em>first</em> hit from below.</li><li>Forgetting the <code>-1</code> default: target 2 has no predecessor, and uninitialised zeros would silently claim the wrong answer.</li><li>Overthinking the bit trick for version I: with values ≤ 1000 the scan is both simpler and provably fast enough.</li></ul>` },
  ],
  annotationTarget: {
    start: 'for (int x = 0; x < target; x++) {',
    end: 'ans[i] = x;',
    explanation: 'Scan upward from 0: the first x whose OR with x+1 hits the target is automatically the smallest such x.',
  },
};
