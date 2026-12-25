import type { ProblemData } from '../problems';

export const fourButtonsHowManyLights: ProblemData = {
  slug: 'four-buttons-how-many-lights',
  title: 'Four Buttons, How Many Lights?',
  number: 672,
  difficulty: 'Medium',
  tags: ['Math', 'Combinatorics'],
  description: 'With n bulbs all starting on and exactly presses button presses, count how many different final light patterns can appear.',
  leetcodeUrl: 'https://leetcode.com/problems/bulb-switcher-ii/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int flipLights(int n, int presses) {
        Set<String> seen = new HashSet<>();
        int limit = Math.min(n, 6);
        for (int mask = 0; mask < 16; mask++) {
            int used = Integer.bitCount(mask);
            if (used > presses) continue;
            if ((presses - used) % 2 != 0) continue;
            boolean b1 = (mask & 1) != 0;
            boolean b2 = (mask & 2) != 0;
            boolean b3 = (mask & 4) != 0;
            boolean b4 = (mask & 8) != 0;
            StringBuilder state = new StringBuilder();
            for (int bulb = 1; bulb <= limit; bulb++) {
                boolean on = true;
                if (b1) on = !on;
                if (bulb % 2 == 0 && b2) on = !on;
                if (bulb % 2 == 1 && b3) on = !on;
                if (bulb % 3 == 1 && b4) on = !on;
                state.append(on ? '1' : '0');
            }
            seen.add(state.toString());
        }
        return seen.size();
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int flipLights(int n, int presses) {
        unordered_set<string> seen;
        int limit = min(n, 6);
        for (int mask = 0; mask < 16; mask++) {
            int used = __builtin_popcount((unsigned)mask);
            if (used > presses) continue;
            if ((presses - used) % 2 != 0) continue;
            bool b1 = mask & 1;
            bool b2 = mask & 2;
            bool b3 = mask & 4;
            bool b4 = mask & 8;
            string state;
            for (int bulb = 1; bulb <= limit; bulb++) {
                bool on = true;
                if (b1) on = !on;
                if (bulb % 2 == 0 && b2) on = !on;
                if (bulb % 2 == 1 && b3) on = !on;
                if (bulb % 3 == 1 && b4) on = !on;
                state.push_back(on ? '1' : '0');
            }
            seen.insert(state);
        }
        return (int)seen.size();
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>There are <code>n</code> bulbs, numbered 1 to n, and they all start switched <strong>on</strong>. You must press the buttons exactly <code>presses</code> times in total, choosing a button each time. The four buttons flip these bulbs:</p><ol><li>all bulbs;</li><li>all even-numbered bulbs;</li><li>all odd-numbered bulbs;</li><li>bulbs 1, 4, 7, and so on (every third bulb starting from bulb 1).</li></ol><p>Return how many <strong>different</strong> final on/off patterns can appear.</p><p><strong>Examples:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">n = 1, presses = 1 → 2<br>n = 2, presses = 1 → 3<br>n = 3, presses = 1 → 4<br>n = 3, presses = 2 → 7</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= n &lt;= 1000</code></li><li><code>1 &lt;= presses &lt;= 1000</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>Pressing the same button twice cancels itself, so only the <strong>parity</strong> of each button matters: pressed an odd number of times (flip) or an even number (no effect). That gives only 2⁴ = 16 possible parity patterns, no matter how large presses is.</p><p>Two extra facts keep this small. First, leftover presses must be wasteable in pairs: if a pattern uses u presses, the remaining presses − u must be even, because wasted presses cancel in pairs. Second, the button effects repeat every 6 bulbs — even/odd alternate with period 2 and the every-third button has period 3, and lcm(2, 3) = 6 — so the first min(n, 6) bulbs already decide the whole pattern.</p>` },
    { id: 'approach', title: 'Approach: Try All 16 Parity Patterns', content: `<ol><li>For each mask from 0 to 15, read its four bits as the parity of buttons 1–4 and let <code>used</code> be the popcount.</li><li>Skip the mask if <code>used</code> exceeds <code>presses</code>, or if <code>presses - used</code> is odd — the leftover cannot be spent in canceling pairs.</li><li>Build the final state of the first min(n, 6) bulbs, starting from on and flipping bulb <code>bulb</code> when button 1 is set, or button 2 and bulb is even, or button 3 and bulb is odd, or button 4 and <code>bulb % 3 == 1</code>.</li><li>Collect each pattern in a set and return the set size.</li></ol>` },
    { id: 'walkthrough', title: 'Step-by-Step Walkthrough', content: `<p>Trace <code>n = 3, presses = 1</code>. Only patterns using exactly one effective press count, so the four single-button patterns appear:</p><ol><li>Button 1 flips all: <code>off off off</code>.</li><li>Button 2 flips the even bulb 2: <code>on off on</code>.</li><li>Button 3 flips the odd bulbs 1 and 3: <code>off on off</code>.</li><li>Button 4 flips bulb 1 (among the first three): <code>off on on</code>.</li></ol><p>All four patterns are different, so the answer is <code>4</code>.</p>` },
    { id: 'complexity', title: 'Complexity Analysis', content: `<p><strong>Time Complexity: O(1).</strong> Exactly 16 masks are tried, each building at most 6 bulb symbols.</p><p><strong>Space Complexity: O(1).</strong> At most 16 short pattern strings are stored.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Parity collapses the search:</strong> pressing a button twice is a no-op, so 4 buttons have only 16 effective states instead of an exploding press tree.</li><li><strong>Leftover presses pair up:</strong> presses − used must be even, or the exact press count cannot be spent.</li><li><strong>Patterns repeat every 6:</strong> periods 2 and 3 combine into lcm 6, so checking six bulbs is enough for any n.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Assuming bulbs start off — here they start <strong>on</strong>, unlike the sibling Bulb Switcher I.</li><li>Simulating individual press sequences, which explodes combinatorially, instead of enumerating parity masks.</li><li>Forgetting the parity condition on leftover presses, which overcounts when presses has spare presses that cannot cancel.</li><li>Building all n bulbs when the first six already determine distinctness.</li></ul>` },
  ],
  annotationTarget: {
    start: 'if ((presses - used) % 2 != 0) continue;',
    end: 'continue;',
    explanation: 'A parity pattern is reachable only when the presses it does not use can be wasted in canceling pairs — the leftover must be even.',
  },
};
