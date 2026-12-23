import type { ProblemData } from '../problems';

export const commonWordsSmallestSum: ProblemData = {
  slug: 'common-words-smallest-index-sum',
  title: 'Common Words, Smallest Index Sum',
  number: 599,
  difficulty: 'Easy',
  tags: ['Array', 'Hash Table', 'String'],
  description: 'Find every word that appears in both lists with the smallest possible sum of its two indices.',
  leetcodeUrl: 'https://leetcode.com/problems/minimum-index-sum-of-two-lists/',
  solutions: [
    { language: 'java', code: `class Solution {
    public String[] findRestaurant(String[] list1, String[] list2) {
        Map<String, Integer> indexInFirst = new HashMap<>();
        for (int i = 0; i < list1.length; i++) {
            indexInFirst.put(list1[i], i);
        }
        int bestSum = Integer.MAX_VALUE;
        List<String> answer = new ArrayList<>();
        for (int j = 0; j < list2.length; j++) {
            Integer i = indexInFirst.get(list2[j]);
            if (i == null) {
                continue;
            }
            int sum = i + j;
            if (sum < bestSum) {
                bestSum = sum;
                answer.clear();
                answer.add(list2[j]);
            } else if (sum == bestSum) {
                answer.add(list2[j]);
            }
        }
        return answer.toArray(new String[0]);
    }
}` },
    { language: 'cpp', code: `class Solution {
public:
    vector<string> findRestaurant(vector<string>& list1, vector<string>& list2) {
        unordered_map<string, int> indexInFirst;
        for (int i = 0; i < (int)list1.size(); i++) {
            indexInFirst[list1[i]] = i;
        }
        int bestSum = INT_MAX;
        vector<string> answer;
        for (int j = 0; j < (int)list2.size(); j++) {
            auto found = indexInFirst.find(list2[j]);
            if (found == indexInFirst.end()) {
                continue;
            }
            int sum = found->second + j;
            if (sum < bestSum) {
                bestSum = sum;
                answer.clear();
                answer.push_back(list2[j]);
            } else if (sum == bestSum) {
                answer.push_back(list2[j]);
            }
        }
        return answer;
    }
};` },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Two lists hold restaurant names. Within each list every name is distinct. Find the names that appear in <strong>both</strong> lists and whose index sum (<code>index in list1 + index in list2</code>) is smallest. If several names tie for that smallest sum, return all of them, in any order.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: list1 = ["Shogun","Tapioca Express","Burger King","KFC"], list2 = ["Piatti","The Grill at Torrey Pines","Hungry Hunter Steakhouse","Shogun"]<br>Output: ["Shogun"]<br>Explanation: Shogun is the only common name: 0 + 3 = 3.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: list1 = ["Shogun","Tapioca Express","Burger King","KFC"], list2 = ["KFC","Shogun","Burger King"]<br>Output: ["Shogun"]<br>Explanation: Shogun sums to 0 + 1 = 1; KFC sums to 3 and Burger King to 4.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 <= list1.length, list2.length <= 1000</code>.</li><li><code>1 <= list1[i].length, list2[i].length <= 30</code>.</li><li>Names contain lowercase letters and spaces; names inside one list are distinct.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>For a matching word we need two numbers: where it sits in each list. Put every word of the first list into a hash map from name to index, and the second list becomes a sequence of one-step lookups.</p><p>Each lookup gives a candidate index sum. Keep the smallest sum seen so far, and collect every word that ties with it.</p>` },
    { id: 'approach', title: 'Approach: Index One List, Scan the Other', content: `<ol><li>Build a map from each name in <code>list1</code> to its index.</li><li>Walk <code>list2</code> with index <code>j</code>. If the name is not in the map, skip it.</li><li>Otherwise compute <code>sum = i + j</code>.</li><li>If <code>sum</code> beats the best sum, clear the answer and store just this name. If it ties the best sum, add the name.</li><li>Return all names kept for the best sum.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace Example 2. The map is Shogun to 0, Tapioca Express to 1, Burger King to 2, KFC to 3.</p><ol><li><strong>KFC (j = 0):</strong> sum = 3 + 0 = 3. Best = 3, answer = [KFC].</li><li><strong>Shogun (j = 1):</strong> sum = 0 + 1 = 1. Beats 3, so clear and set answer = [Shogun], best = 1.</li><li><strong>Burger King (j = 2):</strong> sum = 2 + 2 = 4. Worse than 1, ignore.</li><li><strong>Answer:</strong> ["Shogun"].</li></ol>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(n + m)</strong> — Build the map once, then one lookup per word in the second list.</p><p><strong>Extra space: O(n)</strong> — The map holds one entry per word of the first list, plus the answer list.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Index once, look up many times:</strong> The map turns a nested search into single lookups.</li><li><strong>Reset on a new best:</strong> A smaller sum replaces the old answers; only a tie adds to them.</li><li><strong>Ties are part of the answer:</strong> The problem asks for every word sharing the minimum sum, not just the first one found.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Comparing only the word strings without indices cannot produce the index sum.</li><li>Forgetting to clear the answer when a new best sum appears keeps stale, worse words.</li><li>Names are distinct only within one list; the same name in both lists is exactly the match we want.</li></ul>` },
  ],
  annotationTarget: { start: 'int sum = i + j;', end: 'answer.add(list2[j]);', explanation: 'The map supplies the first index and j is the second. A smaller sum replaces the kept answers, while an equal sum joins them as a tied best.' },
};
