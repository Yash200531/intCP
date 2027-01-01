import type { ProblemData } from '../problems';

export const whenProductMeetsLcm: ProblemData = {
  slug: 'when-product-meets-lcm',
  title: 'When Product Meets LCM',
  number: 3411,
  difficulty: 'Easy',
  tags: ['Array', 'Math', 'Number Theory'],
  description: 'Try every subarray (n is at most 100): track its product, gcd and lcm together, and stop growing a subarray once its product passes the largest value lcm × gcd can ever reach.',
  leetcodeUrl: 'https://leetcode.com/problems/maximum-subarray-with-equal-products/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int maxLength(int[] nums) {
        int best = 0;
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            long prod = 1;
            int g = 0;
            int l = 1;
            for (int j = i; j < n; j++) {
                prod *= nums[j];
                g = gcd(g, nums[j]);
                l = l / gcd(l, nums[j]) * nums[j];
                if (prod > 25200) {
                    break;
                }
                if (prod == (long) l * g) {
                    best = Math.max(best, j - i + 1);
                }
            }
        }
        return best;
    }

    private int gcd(int a, int b) {
        while (b != 0) {
            int t = a % b;
            a = b;
            b = t;
        }
        return a;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int maxLength(vector<int>& nums) {
        int best = 0;
        int n = nums.size();
        for (int i = 0; i < n; i++) {
            long long prod = 1;
            int g = 0;
            int l = 1;
            for (int j = i; j < n; j++) {
                prod *= nums[j];
                g = std::gcd(g, nums[j]);
                l = l / std::gcd(l, nums[j]) * nums[j];
                if (prod > 25200) {
                    break;
                }
                if (prod == 1LL * l * g) {
                    best = max(best, j - i + 1);
                }
            }
        }
        return best;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>An array <code>arr</code> is <strong>product equivalent</strong> if <code>prod(arr) == lcm(arr) × gcd(arr)</code>. Given positive integers <code>nums</code>, return the length of the longest product-equivalent subarray.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,1,2,1,1,1]<br>Output: 5<br>Explanation: [1,2,1,1,1] has prod 2, gcd 1, lcm 2 — and 2 == 2 × 1.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [2,3,4,5,6]<br>Output: 3<br>Explanation: [3,4,5] has prod 60, gcd 1, lcm 60.</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,3,1,4,5,1]<br>Output: 5</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= nums.length &lt;= 100</code></li><li><code>1 &lt;= nums[i] &lt;= 10</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Two facts make this small. First, <code>n ≤ 100</code>, so trying every subarray costs at most about 5,000 windows — brute force is genuinely fine. Second, every value is between 1 and 10, so the lcm of any subarray divides <code>lcm(1..10) = 2520</code> and the gcd is at most 10: the right-hand side <code>lcm × gcd</code> can never exceed <strong>25,200</strong>.</p><p>That gives a safe early exit: once a growing subarray's product passes 25,200 it can never come back (values are ≥ 1, so the product never shrinks, while <code>lcm × gcd</code> is capped). It also shows why 1s are free passengers — multiplying by 1 changes neither the product, the gcd, nor the lcm, so they extend valid subarrays for free.</p>`,
    },
    { id: 'approach', title: 'Approach: Grow, Track Three Numbers, Cap Early', content: `<ol><li>For each start <code>i</code>, grow the subarray one element at a time, maintaining <code>prod</code>, <code>g</code> (gcd, starting from 0 so the first element seeds it) and <code>l</code> (lcm, computed as <code>l / gcd(l, x) × x</code> to keep it small).</li><li>If <code>prod &gt; 25200</code>, break — no extension can ever satisfy the equality.</li><li>If <code>prod == l × g</code>, record the length <code>j - i + 1</code>.</li><li>Return the best length seen. Any pair always works (for two numbers, lcm × gcd = product), so with n ≥ 2 the answer is at least 2.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace Example 2, <code>nums = [2,3,4,5,6]</code>, start <code>i = 1</code> (value 3):</p><ol><li><strong>[3]:</strong> prod 3, gcd 3, lcm 3 → 3 == 3 × 3? No (3 ≠ 9). Wait — a single element has prod = x, lcm × gcd = x × x, so length-1 subarrays only pass when x = 1.</li><li><strong>[3,4]:</strong> prod 12, gcd 1, lcm 12 → 12 == 12. Valid, length 2.</li><li><strong>[3,4,5]:</strong> prod 60, gcd 1, lcm 60 → 60 == 60. Valid, length 3.</li><li><strong>[3,4,5,6]:</strong> prod 360, gcd 1, lcm 60 → 360 ≠ 60. The 6 shares factors 2 and 3 with 4 and 3, so the product outruns the lcm.</li></ol><p>Best overall: <strong>3</strong>. Example 1's winner [1,2,1,1,1] rides the free 1s: prod 2, gcd 1, lcm 2, length 5.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n²)</strong> — every subarray is grown once, with O(1) gcd/lcm updates; n ≤ 100 keeps this tiny, and the product cap prunes most long windows.</p><p><strong>Extra space: O(1)</strong> — three running numbers plus the answer.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Read the constraints before optimising:</strong> n ≤ 100 and values ≤ 10 turn an intimidating condition into a few thousand cheap checks.</li><li><strong>Cap the product, not the search:</strong> 25,200 (= 2520 × 10) is a hard ceiling for lcm × gcd here, so exceeding it is a proof, not a heuristic.</li><li><strong>Divide before multiplying in lcm:</strong> <code>l / gcd(l, x) × x</code> keeps intermediate values inside int range.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li><strong>Product overflow:</strong> one hundred 10s overflow any integer — the 25,200 break must come before the product explodes, using a <code>long</code> accumulator.</li><li><strong>Breaking on <code>prod != l × g</code>:</strong> a mismatch now can heal later (e.g. [3] fails, [3,4] passes), so only the hard cap may break the loop.</li><li><strong>Seeding gcd with the first element twice:</strong> starting <code>g = 0</code> and folding every element through <code>gcd(g, x)</code> seeds it correctly in one line.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (prod > 25200) {',
    end: 'break;',
    explanation: 'The safe early exit: lcm × gcd can never exceed 2520 × 10 here, and a product above that only grows — this window is dead.',
  },
};
