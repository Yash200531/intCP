import type { ProblemData } from '../problems';

export const mostFrequentWinners: ProblemData = {
  slug: 'most-frequent-winners',
  title: 'Most-Frequent Winners',
  number: 3005,
  difficulty: 'Easy',
  tags: ['Array', 'Hash Table'],
  description: 'Find the highest frequency in the array, then add up the occurrences of every value tied at that peak.',
  leetcodeUrl: 'https://leetcode.com/problems/count-elements-with-maximum-frequency/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int maxFrequencyElements(int[] nums) {
        Map<Integer, Integer> freq = new HashMap<>();
        int maxFreq = 0;

        for (int value : nums) {
            int count = freq.getOrDefault(value, 0) + 1;
            freq.put(value, count);
            maxFreq = Math.max(maxFreq, count);
        }

        int answer = 0;
        for (int count : freq.values()) {
            if (count == maxFreq) {
                answer += count;
            }
        }
        return answer;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int maxFrequencyElements(vector<int>& nums) {
        unordered_map<int, int> freq;
        int maxFreq = 0;

        for (int value : nums) {
            int count = ++freq[value];
            maxFreq = max(maxFreq, count);
        }

        int answer = 0;
        for (auto& entry : freq) {
            if (entry.second == maxFreq) {
                answer += entry.second;
            }
        }
        return answer;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Given an array <code>nums</code> of positive integers, the <strong>frequency</strong> of a value is how many times it occurs. Find the maximum frequency in the array. Then return the <strong>total frequencies</strong> of all elements that reach that maximum — if two different values each appear twice and that is the peak, the answer adds both twos.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,2,3,1,4]<br>Output: 4<br>Explanation: 1 and 2 each appear twice, the maximum frequency, so the answer is 2 + 2 = 4.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: nums = [1,2,3,4,5]<br>Output: 5<br>Explanation: every value appears once, so all five occurrences count.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= nums.length &lt;= 100</code></li><li><code>1 &lt;= nums[i] &lt;= 100</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Counting first turns the question into a table: each distinct value with its frequency. The peak of that table is easy to read off while counting, because every increment can raise the bar.</p><p>Then a second pass over the table adds the frequency of every value sitting exactly on the peak. Ties are the whole point: the statement asks for the total occurrences of the winning values, not how many distinct winners there are.</p>` },
    { id: 'approach', title: 'Approach: Count, Find the Peak, Add the Ties', content: `<ol><li>Count frequencies in a hash map, tracking <code>maxFreq</code> as counts grow.</li><li>Walk the map's counts once more.</li><li>Whenever a count equals <code>maxFreq</code>, add that count to the answer.</li><li>Return the accumulated total.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>nums = [1,2,2,3,1,4]</code>:</p><ol><li><strong>Counting:</strong> 1 appears twice, 2 appears twice, 3 and 4 once each. maxFreq = 2.</li><li><strong>Adding ties:</strong> the count for 1 (2) equals the peak, add 2. The count for 2 (2) equals the peak, add 2 more.</li><li><strong>Skip:</strong> counts of 1 for values 3 and 4 are below the peak.</li><li><strong>Answer:</strong> 2 + 2 = 4.</li></ol>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> — One counting pass over the array and one pass over the distinct values.</p><p><strong>Extra space: O(n)</strong> — The frequency map holds one entry per distinct value.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Track the peak while counting:</strong> each increment is a candidate maximum, so no separate scan of the array is needed.</li><li><strong>Ties add their frequencies:</strong> every value on the peak contributes its full count to the answer.</li><li><strong>Distinct winners is a different question:</strong> counting winner values would give 2 here; the statement wants 4, the total occurrences.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Returning how many distinct values reach maxFreq instead of the sum of their frequencies.</li><li>Returning maxFreq itself when several values tie at the peak.</li><li>Forgetting that a new maximum can appear late in the array, so the peak must be updated on every increment.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if (count == maxFreq) {',
    end: 'answer += count;',
    explanation: 'Only values tied at the peak frequency contribute, and each one contributes its whole frequency to the total.',
  },
};
