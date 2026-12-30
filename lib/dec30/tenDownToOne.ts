import type { ProblemData } from '../problems';

export const tenDownToOne: ProblemData = {
  slug: 'ten-down-to-one',
  title: 'Ten Down to One',
  number: 3360,
  difficulty: 'Easy',
  tags: ['Math', 'Simulation'],
  description: 'Alice must take 10, Bob 9, Alice 8, and so on down to 1: simulate the countdown and see who gets stuck.',
  leetcodeUrl: 'https://leetcode.com/problems/stone-removal-game/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public boolean canAliceWin(int n) {
        int take = 10;
        boolean aliceTurn = true;
        while (n >= take) {
            n -= take;
            take--;
            aliceTurn = !aliceTurn;
        }
        return !aliceTurn;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    bool canAliceWin(int n) {
        int take = 10;
        bool aliceTurn = true;
        while (n >= take) {
            n -= take;
            take--;
            aliceTurn = !aliceTurn;
        }
        return !aliceTurn;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>Alice and Bob take turns removing stones from a pile, Alice first. Alice must remove <strong>exactly 10</strong> stones on her first turn. On every later turn, the player removes exactly <strong>1 fewer</strong> stone than the previous opponent did: 10, then 9, then 8, and so on. A player who cannot remove the required number of stones loses. Given a positive integer <code>n</code>, return <code>true</code> if Alice wins and <code>false</code> otherwise.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 12<br>Output: true<br>Explanation: Alice removes 10, leaving 2. Bob cannot remove 9, so Alice wins.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 1<br>Output: false<br>Explanation: Alice cannot remove 10 stones, so she loses immediately.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>1 &lt;= n &lt;= 50</code></li></ul>`,
    },
    { id: 'intuition', title: 'Intuition', content: `<p>There is no strategy here at all: every move size is fixed in advance — 10, 9, 8, 7, … — so nobody ever <em>chooses</em> anything. The only question is whether the pile is big enough to cover each required take until somebody cannot pay.</p><p>So just play the game out loud. Keep the next required take and whose turn it is. Subtract while the pile can cover the take. The loop stops on the player who is stuck — and Alice wins exactly when that stuck player is Bob. Note that emptying the pile is not required to win: <code>n = 10</code> also wins, because after Alice takes the last stone, Bob faces an empty pile and still cannot take 9.</p>`,
    },
    { id: 'approach', title: 'Approach: Simulate the Fixed Countdown', content: `<ol><li>Set <code>take = 10</code> and <code>aliceTurn = true</code>.</li><li>While the pile still covers the take (<code>n &gt;= take</code>): subtract <code>take</code> from <code>n</code>, decrease <code>take</code> by 1, and flip the turn.</li><li>When the loop ends, <code>aliceTurn</code> names the player who cannot move. Alice wins exactly when that is Bob, so return <code>!aliceTurn</code>.</li></ol>`,
    },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>n = 12</code>:</p><ol><li><strong>take 10, Alice:</strong> 12 &gt;= 10, pile becomes 2, next take 9, turn flips to Bob.</li><li><strong>take 9, Bob:</strong> 2 &lt; 9 — Bob cannot move and loses.</li><li>The loop ends with <code>aliceTurn = false</code>, so the answer is <code>!false</code> = <strong>true</strong>.</li></ol><p>Trace <code>n = 1</code>: take 10, Alice to move, 1 &lt; 10 immediately. <code>aliceTurn</code> is still <code>true</code>, so the answer is <strong>false</strong>. For <code>n = 50</code> the takes 10+9+8+7+6+5+4 = 49 all fit, leaving 1 for a take of 3 on Bob's turn — Alice wins again.</p>`,
    },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(1)</strong> — At most 10 simulated takes (10 down to 1), whatever <code>n</code> is.</p><p><strong>Extra space: O(1)</strong> — Two variables.</p>`,
    },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>Not every game is a strategy problem:</strong> when the moves are forced, simulation replaces minimax — the only unknown is who runs out of pile first.</li><li><strong>The stuck player is the loser:</strong> after the loop, the turn flag points at the player who cannot move; reading it backwards (<code>!aliceTurn</code>) gives Alice's result.</li><li><strong>Winning ranges have a shape:</strong> Alice wins for <code>n</code> in 10–18, 27–33, 40–44 and 49–50 — the gaps between ranges are the piles where Bob's take exactly fits and Alice's next one does not.</li></ul>`,
    },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Letting a player take <em>fewer</em> stones than required: the take is exact, so a pile of 8 against a required 9 is a loss, not a partial move.</li><li>Returning <code>aliceTurn</code> instead of its negation — after the loop it names the stuck player, who lost.</li><li>Assuming the game ends only at an empty pile: it ends as soon as the pile is too small for the next take.</li></ul>`,
    },
  ],
  annotationTarget: {
    start: 'while (n >= take) {',
    end: 'aliceTurn = !aliceTurn;',
    explanation: 'Play the forced moves out loud: while the pile covers the required take, remove it, drop the take by one, and hand the turn over.',
  },
};
