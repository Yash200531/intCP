import type { ProblemData } from '../problems';

export const coinGameLastMove: ProblemData = {
  slug: 'coin-game-last-move',
  title: 'Coin Game: Who Makes the Last Move?',
  number: 3222,
  difficulty: 'Easy',
  tags: ['Math'],
  description: 'Alice and Bob spend 75-coins and 10-coins to make 115 each turn; who makes the last possible move wins.',
  leetcodeUrl: 'https://leetcode.com/problems/find-the-winning-player-in-coin-game/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public String losingPlayer(int x, int y) {
        int turns = Math.min(x, y / 4);
        return turns % 2 == 1 ? "Alice" : "Bob";
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    string losingPlayer(int x, int y) {
        int turns = min(x, y / 4);
        return turns % 2 == 1 ? "Alice" : "Bob";
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>There are two piles of coins: <code>x</code> coins worth 75 and <code>y</code> coins worth 10. Alice moves first. On each turn a player chooses coins summing to exactly <strong>115</strong> and removes them from the piles. A player who cannot make a move on their turn loses. Both play optimally — return <code>"Alice"</code> if the first player eventually wins, otherwise <code>"Bob"</code>.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: x = 2, y = 7<br>Output: "Alice"<br>Explanation: only one 115 can be formed (1x75 + 4x10), Alice makes it, Bob has nothing left.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: x = 4, y = 11<br>Output: "Bob"<br>Explanation: two moves are possible, Alice makes the first and Bob makes the last.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= x, y &lt;= 100</code></li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>First, find every way to make 115 from 75s and 10s. Writing <code>75a + 10b = 115</code> gives <code>15a + 2b = 23</code>, whose only non-negative solution is <code>a = 1, b = 4</code>. Every turn is forced: one 75-coin plus four 10-coins, no choices at all.</p><p>So the game is just a countdown. The number of moves that can happen is limited by both piles: at most <code>x</code> moves (one 75 each) and at most <code>y / 4</code> moves (four 10s each). Whichever runs out first ends the game. If that total number of turns is odd, Alice makes the last move and wins; if even (including zero), Bob makes the last move — or Alice cannot move at all — and Bob wins.</p>` },
    { id: 'approach', title: 'Approach: Count Forced Turns, Check Parity', content: `<ol><li>Note the only way to make 115 is <code>1 x 75 + 4 x 10</code>, so every turn consumes exactly one 75-coin and four 10-coins.</li><li>Compute <code>turns = min(x, y / 4)</code> using integer division for <code>y / 4</code>.</li><li>If <code>turns</code> is odd, Alice makes the last move: return <code>"Alice"</code>. Otherwise return <code>"Bob"</code>.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>x = 2, y = 7</code>:</p><ol><li><strong>Turns available:</strong> min(2, 7 / 4) = min(2, 1) = 1.</li><li><strong>Parity:</strong> 1 is odd, so Alice makes the only move and Bob is stuck.</li><li><strong>Answer:</strong> "Alice".</li></ol><p>Trace <code>x = 4, y = 11</code>: turns = min(4, 11 / 4) = min(4, 2) = 2 — even, so Bob makes the last move. Answer: "Bob". And with <code>x = 1, y = 3</code>, turns = min(1, 0) = 0: Alice cannot move at all, so Bob wins.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(1)</strong> — One division, one minimum, one parity check.</p><p><strong>Extra space: O(1)</strong> — Just the turn count.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Enumerate the move first:</strong> proving 115 has exactly one breakdown (1x75 + 4x10) removes all branching — the "game" collapses to counting.</li><li><strong>Two piles, one minimum:</strong> a repeated forced move stops when <em>either</em> resource runs out, so the count is <code>min(x, y / 4)</code>.</li><li><strong>Parity decides turn games:</strong> with forced moves and no choices, odd total turns means the first player makes the last move.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Simulating turn by turn and branching on "which coins to spend" — there is only one legal spend, so the simulation is wasted work hiding the formula.</li><li>Using <code>y / 4</code> as floating division or rounding up: leftover 10-coins that cannot form a group of four are simply unusable.</li><li>Flipping the parity: turns = 0 means Alice cannot move first, so the answer is Bob — odd turns is the only Alice case.</li></ul>` },
  ],
  annotationTarget: {
    start: 'int turns = Math.min(x, y / 4);',
    end: 'return turns % 2 == 1 ? "Alice" : "Bob";',
    explanation: 'Every move is forced (1x75 + 4x10), so the game lasts min(x, y/4) turns — odd turns means Alice makes the last one.',
  },
};
