import type { ProblemData } from '../problems';

export const kthLonelyString: ProblemData = {
  slug: 'kth-lonely-string',
  title: 'The Kth Lonely String',
  number: 2053,
  difficulty: 'Easy',
  tags: ['Hash Table', 'String', 'Counting'],
  description: 'Count how often each string appears, then walk the array again and pick the kth string that appears exactly once.',
  leetcodeUrl: 'https://leetcode.com/problems/kth-distinct-string-in-an-array/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public String kthDistinct(String[] arr, int k) {
        Map<String, Integer> freq = new HashMap<>();
        for (String s : arr) {
            freq.put(s, freq.getOrDefault(s, 0) + 1);
        }
        for (String s : arr) {
            if (freq.get(s) == 1) {
                k--;
                if (k == 0) {
                    return s;
                }
            }
        }
        return "";
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    string kthDistinct(vector<string>& arr, int k) {
        unordered_map<string, int> freq;
        for (string& s : arr) {
            freq[s]++;
        }
        for (string& s : arr) {
            if (freq[s] == 1) {
                k--;
                if (k == 0) {
                    return s;
                }
            }
        }
        return "";
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>A <strong>distinct string</strong> is a string that appears exactly once in the array. Given an array of strings <code>arr</code> and an integer <code>k</code>, return the <code>k</code>th distinct string in <code>arr</code>, considering strings in the order they appear. If there are fewer than <code>k</code> distinct strings, return an empty string <code>""</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: arr = ["d","b","c","b","c","a"], k = 2<br>Output: "a"<br>Explanation: the only distinct strings are "d" (1st) and "a" (2nd).</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: arr = ["aaa","aa","a"], k = 1<br>Output: "aaa"</div><p><strong>Example 3:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: arr = ["a","b","a"], k = 3<br>Output: ""<br>Explanation: the only distinct string is "b", fewer than 3.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= k &lt;= arr.length &lt;= 1000</code></li><li><code>1 &lt;= arr[i].length &lt;= 5</code>, lowercase English letters.</li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>"Appears exactly once" is a property you cannot judge from a single position — when you first see <code>"b"</code> you do not yet know it will come back. So the global fact has to be collected first: count every string with a hash map.</p><p>Order, though, is preserved by the array itself. After counting, one more left-to-right walk visits the strings in exactly the order the statement ranks them, and the walk only needs to know whether the count is 1. The <code>k</code>th time that test passes, that string is the answer — no sorting, no reordering.</p>`,
    },
    { id: 'approach', title: 'Approach: Count First, Then Scan in Order', content: `<ol><li>Build <code>freq</code>: for each string, increment its count in the hash map.</li><li>Walk <code>arr</code> from left to right again. Whenever <code>freq</code> says the count is exactly 1, decrement <code>k</code>.</li><li>The moment <code>k</code> reaches 0, the current string is the <code>k</code>th distinct one — return it.</li><li>If the walk ends first, there were fewer than the original <code>k</code> distinct strings: return <code>""</code>.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>arr = ["d","b","c","b","c","a"]</code>, <code>k = 2</code>:</p><ol><li><strong>Counting:</strong> d → 1, b → 2, c → 2, a → 1.</li><li><strong>Second walk:</strong> <code>"d"</code> has count 1 → <code>k</code> drops to 1 (1st distinct). <code>"b"</code> and <code>"c"</code> have count 2 — skipped. <code>"a"</code> has count 1 → <code>k</code> drops to 0.</li><li>Answer: <strong>"a"</strong>.</li></ol><p>For Example 3, <code>["a","b","a"]</code> with <code>k = 3</code>:</p><ol><li>Counts: a → 2, b → 1. Only <code>"b"</code> passes the count-1 test, so <code>k</code> only falls to 2.</li><li>The walk ends with <code>k</code> still positive. Answer: <strong>""</strong>.</li></ol>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n)</strong> average — Two linear walks with hash-map operations.</p><p><strong>Extra space: O(n)</strong> — The frequency map holds one entry per distinct string.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Count before you rank:</strong> "exactly once" is global knowledge, so it is collected in a first pass; ranking then becomes a plain order-preserving scan.</li><li><strong>Order lives in the array:</strong> scanning <code>arr</code> itself (not the map) is what keeps distinct strings in first-appearance order — hash maps do not promise iteration order.</li><li><strong>Reuse k as the countdown:</strong> decrementing <code>k</code> at each distinct string and returning at 0 handles both the found case and the not-enough case with one variable.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Iterating the frequency map to find the kth distinct string: map order is not array order, so the ranking would be wrong.</li><li>Treating "distinct" as "first seen": a string seen twice is not distinct, even at its first position.</li><li>Returning <code>null</code> when there are not enough distinct strings: the statement asks for the empty string <code>""</code>.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'if (freq.get(s) == 1) {',
    end: 'return s;',
    explanation: 'Second walk in array order: every string whose total count is exactly one spends one k, and the one that spends the last k is the answer.',
  },
};
