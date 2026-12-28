import type { ProblemData } from '../problems';

export const snakeThroughTheMatrix: ProblemData = {
  slug: 'snake-through-the-matrix',
  title: 'Snake Through the Matrix',
  number: 3248,
  difficulty: 'Easy',
  tags: ['Array', 'Matrix', 'Simulation'],
  description: 'Walk a snake through an n x n grid following UP, RIGHT, DOWN and LEFT commands; return the final cell value.',
  leetcodeUrl: 'https://leetcode.com/problems/snake-in-matrix/',
  solutions: [
    {
      language: 'java',
      code: `class Solution {
    public int finalPositionOfSnake(int n, List<String> commands) {
        int row = 0;
        int col = 0;
        for (String command : commands) {
            if (command.equals("UP")) {
                row--;
            } else if (command.equals("RIGHT")) {
                col++;
            } else if (command.equals("DOWN")) {
                row++;
            } else {
                col--;
            }
        }
        return row * n + col;
    }
}`,
    },
    {
      language: 'cpp',
      code: `class Solution {
public:
    int finalPositionOfSnake(int n, vector<string>& commands) {
        int row = 0;
        int col = 0;
        for (string& command : commands) {
            if (command == "UP") {
                row--;
            } else if (command == "RIGHT") {
                col++;
            } else if (command == "DOWN") {
                row++;
            } else {
                col--;
            }
        }
        return row * n + col;
    }
};`,
    },
  ],
  sections: [
    { id: 'problem', title: 'Problem Statement', content: `<p>You are given a positive integer <code>n</code> and a list of commands. An <code>n x n</code> grid holds the numbers <code>0</code> through <code>n² - 1</code> in row-major order (row 0 is <code>0..n-1</code>, row 1 is <code>n..2n-1</code>, and so on). A snake starts at the top-left cell (value 0) and follows the commands <code>UP</code>, <code>RIGHT</code>, <code>DOWN</code> and <code>LEFT</code> one cell at a time; every command is guaranteed to stay inside the grid. Return the value of the cell the snake ends on.</p><p><strong>Example 1:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 2, commands = ["RIGHT","DOWN"]<br>Output: 3<br>Explanation: (0,0) -&gt; (0,1) -&gt; (1,1); the grid is [[0,1],[2,3]], so the final value is 3.</div><p><strong>Example 2:</strong></p><div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:12px 16px;margin:8px 0;font-family:var(--font-mono);font-size:13px;">Input: n = 3, commands = ["DOWN","RIGHT","UP"]<br>Output: 1<br>Explanation: (0,0) -&gt; (1,0) -&gt; (1,1) -&gt; (0,1), and 0*3 + 1 = 1.</div><p><strong>Constraints:</strong></p><ul style="list-style:disc;padding-left:20px;"><li><code>2 &lt;= n &lt;= 10</code></li><li><code>1 &lt;= commands.length &lt;= 100</code></li><li>Each command is one of <code>"UP"</code>, <code>"RIGHT"</code>, <code>"DOWN"</code>, <code>"LEFT"</code> and keeps the snake inside the grid.</li></ul>` },
    { id: 'intuition', title: 'Intuition', content: `<p>There is no grid to build and nothing to search: the snake's whole state is its <code>(row, col)</code> position, and each command nudges exactly one coordinate by one.</p><p>The cell value needs no stored matrix either. In row-major order, cell <code>(row, col)</code> always holds <code>row * n + col</code>, because each earlier row contributes <code>n</code> cells. Track the two coordinates through the commands, then convert once at the end.</p>` },
    { id: 'approach', title: 'Approach: Track (row, col), Convert at the End', content: `<ol><li>Start at <code>row = 0, col = 0</code>.</li><li>For each command: <code>UP</code> decrements row, <code>DOWN</code> increments row, <code>RIGHT</code> increments col, <code>LEFT</code> decrements col. Bounds need no checking — the statement guarantees every move stays inside.</li><li>Return <code>row * n + col</code>, the row-major index of the final cell.</li></ol>` },
    { id: 'walkthrough', title: 'Dry Run / Walkthrough', content: `<p>Trace <code>n = 2, commands = ["RIGHT", "DOWN"]</code>:</p><ol><li><strong>Start:</strong> (0, 0), value 0*2 + 0 = 0.</li><li><strong>RIGHT:</strong> col becomes 1, now at (0, 1).</li><li><strong>DOWN:</strong> row becomes 1, now at (1, 1).</li><li><strong>Answer:</strong> 1*2 + 1 = <strong>3</strong>.</li></ol><p>Trace <code>n = 3, commands = ["DOWN", "RIGHT", "UP"]</code>: (0,0) -&gt; (1,0) -&gt; (1,1) -&gt; (0,1), and 0*3 + 1 = 1.</p>` },
    { id: 'complexity', title: 'Complexity', content: `<p><strong>Time: O(m)</strong> — One constant update per command, where <code>m</code> is the number of commands.</p><p><strong>Extra space: O(1)</strong> — Just the row and column. The grid itself never needs to be built.</p>` },
    { id: 'learnings', title: 'Key Learnings', content: `<ul><li><strong>State, not simulation of the board:</strong> when objects only move, tracking their coordinates is the whole simulation — no matrix needs to exist.</li><li><strong>Row-major index formula:</strong> value at <code>(row, col)</code> in an <code>n</code>-wide row-major grid is always <code>row * n + col</code>.</li><li><strong>Guarantees are free gifts:</strong> "commands stay inside the grid" means no bounds checks — read the statement for what you may assume.</li></ul>` },
    { id: 'pitfalls', title: 'Common Pitfalls', content: `<ul><li>Swapping row and column updates (UP changing col instead of row) — row moves vertically, col horizontally.</li><li>Building the full grid when the formula <code>row * n + col</code> answers directly; harmless here, but it hides the intended insight.</li><li>Adding bounds checks that clamp or reject moves — the statement guarantees validity, so clamping would only corrupt correct paths.</li></ul>` },
  ],
  annotationTarget: {
    start: 'return row * n + col;',
    end: 'return row * n + col;',
    explanation: 'In row-major order each finished row holds n cells, so the final cell value is row * n + col — no grid was ever built.',
  },
};
