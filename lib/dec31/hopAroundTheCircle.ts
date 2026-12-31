import type { ProblemData } from '../problems';

export const hopAroundTheCircle: ProblemData = {
  slug: 'hop-around-the-circle',
  title: 'Hop Around the Circle',
  number: 3379,
  difficulty: 'Easy',
  tags: ['Array', 'Simulation'],
  description: 'Each value is a hop around a circular array: read the landing spot from the original array and copy that value into the result.',
  leetcodeUrl: 'https://leetcode.com/problems/transformed-array/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int[] constructTransformedArray(int[] nums) {
        int n = nums.length;
        int[] result = new int[n];
        for (int i = 0; i < n; i++) {
            int j = (i + nums[i]) % n;
            if (j < 0) {
                j += n;
            }
            result[i] = nums[j];
        }
        return result;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    vector<int> constructTransformedArray(vector<int>& nums) {
        int n = nums.size();
        vector<int> result(n);
        for (int i = 0; i < n; i++) {
            int j = (i + nums[i]) % n;
            if (j < 0) {
                j += n;
            }
            result[i] = nums[j];
        }
        return result;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>The array <code>nums</code> is circular: stepping past the last element wraps to the first, and stepping before the first wraps to the last. For each index <code>i</code>, start at <code>i</code> and hop <code>nums[i]</code> steps — right if positive, left if negative — then set <code>result[i]</code> to the value where you land. A zero hops nowhere. Return the new array <code>result</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [3,-2,1,1]<br>Output: [1,1,1,3]<br>Explanation: from 0 hop 3 right to index 3 (value 1); from 1 hop 2 left to index 3 (value 1); from 2 hop 1 right to index 3 (value 1); from 3 hop 1 right, wrapping to index 0 (value 3).</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [-1,4,-1]<br>Output: [-1,-1,4]</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 100</code></li><li><code>-100 &lt;= nums[i] &lt;= 100</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>Every index makes its <strong>own independent hop</strong> on the circle. “Independent” is the load-bearing word: each hop reads the <em>original</em> array, never a value you have already overwritten in the result.</p><p>On a circle, “where do I land?” is pure index arithmetic. Adding the hop to the start index and taking the remainder modulo <code>n</code> wraps overshoot back to the front. A leftward hop can land negative before the modulo, so one extra <code>+ n</code> pulls it back into range.</p>`,
    },
    { id: 'approach', title: 'Approach: One Modulo Hop Per Index', content: `<ol><li>Create <code>result</code> with the same length as <code>nums</code>.</li><li>For each index <code>i</code>, compute the landing spot <code>j = (i + nums[i]) % n</code>, adding <code>n</code> if <code>j</code> is negative.</li><li>Copy <code>nums[j]</code> — always from the original array — into <code>result[i]</code>.</li><li>Return <code>result</code> once every hop is done.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [3,-2,1,1]</code> (<code>n = 4</code>):</p><ol><li><strong>i = 0:</strong> <code>j = (0 + 3) % 4 = 3</code>, so <code>result[0] = nums[3] = 1</code>.</li><li><strong>i = 1:</strong> <code>j = (1 - 2) % 4 = -1</code>, add 4 → <code>j = 3</code>, so <code>result[1] = 1</code>.</li><li><strong>i = 2:</strong> <code>j = (2 + 1) % 4 = 3</code>, so <code>result[2] = 1</code>.</li><li><strong>i = 3:</strong> <code>j = (3 + 1) % 4 = 0</code> (wrapped), so <code>result[3] = nums[0] = 3</code>.</li></ol><p>Result: <code>[1,1,1,3]</code>. Example 2 (<code>[-1,4,-1]</code>) works the same way: hop left to index 2, hop 4 right wrapping to index 1, hop left to index 1 — giving <code>[-1,-1,4]</code>.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One constant-time hop per index.</p><p><strong>Extra space: O(n)</strong> — The result array (the output itself).</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Modulo is the circle:</strong> <code>(i + hop) % n</code> turns “wrap around” from a special case into ordinary arithmetic.</li><li><strong>Negative hops need one fix:</strong> in Java and C++ a negative remainder stays negative, so add <code>n</code> once to bring it home.</li><li><strong>Read the original:</strong> hops are independent, so the source of every copy is the untouched <code>nums</code>, even for indices already processed.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Writing the answer back into <code>nums</code> in place: later hops would read corrupted values and land wrong.</li><li>Forgetting the negative fix: <code>(1 - 2) % 4</code> is <code>-1</code>, not 3, until you add <code>n</code>.</li><li>Deciding the direction with a branch but forgetting that a hop can exceed one full lap — modulo already handles laps of any size.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'int j = (i + nums[i]) % n;',
    end: 'result[i] = nums[j];',
    explanation: 'The landing index: add the hop, wrap with modulo, lift a negative result back into range, then copy from the original array.',
  },
};
